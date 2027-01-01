package br.com.pointel.qin_sunset.work;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.locks.ReentrantLock;

import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.swap.MigLockInfo;
import br.com.pointel.qin_sunset.swap.MigUnlockRes;

/**
 * Coordinates per-base JVM locks with database leases and, where supported,
 * database advisory locks. Handles must be closed by the acquiring thread.
 */
public class MigLockManager {

    public static final String LOCK_KEY = "MIGRATION_LOCK";
    public static final long DEFAULT_LEASE_SECONDS = 300L;

    private static final DateTimeFormatter UTC_FMT = DateTimeFormatter
            .ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'")
            .withZone(ZoneOffset.UTC);

    private final ConcurrentHashMap<String, ReentrantLock> jvmLocks = new ConcurrentHashMap<>();

    public static String nowUtc() {
        return UTC_FMT.format(Instant.now());
    }

    public static String utcPlusSeconds(long seconds) {
        return UTC_FMT.format(Instant.now().plusSeconds(seconds));
    }

    /**
     * Gets this manager's reentrant lock for a base.
     *
     * @param base base name
     * @return per-base lock
     */
    public ReentrantLock getJvmLock(String base) {
        return jvmLocks.computeIfAbsent(base, k -> new ReentrantLock());
    }

    /**
     * Acquires the per-base JVM lock without waiting.
     *
     * @param base base name
     * @return handle to close on the acquiring thread
     * @throws MigException if another thread holds the lock
     */
    public JvmLockHandle acquireJvmOnly(String base) throws MigException {
        var jvmLock = getJvmLock(base);
        if (!jvmLock.tryLock()) {
            throw new MigException(409, "LOCK_CONFLICT",
                    "Another migration operation is already in progress on base '" + base + "'", base);
        }
        return new JvmLockHandle(jvmLock);
    }

    /**
     * Acquires a JVM lock, database lease, and supported advisory lock.
     *
     * @param wayToRun server runtime
     * @param base base name
     * @param dialect database dialect
     * @param runId migration run identifier
     * @param actor actor recorded with the lease
     * @return handle to close on the acquiring thread
     * @throws Exception if a lock cannot be acquired or database access fails
     */
    public MigLockHandle acquire(WayToRun wayToRun, String base, MigDialect dialect, String runId, String actor)
            throws Exception {
        var jvmLock = getJvmLock(base);
        if (!jvmLock.tryLock()) {
            throw new MigException(409, "LOCK_CONFLICT",
                    "Another migration operation is already in progress on base '" + base + "'", base);
        }

        Connection advisoryConn = null;
        try {
            if (dialect.supportsAdvisoryLock()) {
                advisoryConn = wayToRun.stores.getLink(base);
                advisoryConn.setAutoCommit(true);
                if (!dialect.tryAdvisoryLock(advisoryConn, base)) {
                    closeQuietly(advisoryConn);
                    advisoryConn = null;
                    throw new MigException(409, "LOCK_CONFLICT",
                            "Advisory lock is currently held by another process for base '" + base + "'", base);
                }
            }

            var ownerToken = UUID.randomUUID().toString();
            var acquiredAt = nowUtc();
            var expiresAt = utcPlusSeconds(DEFAULT_LEASE_SECONDS);

            if (advisoryConn != null) {
                acquireLease(advisoryConn, base, ownerToken, runId, actor, acquiredAt, expiresAt);
            } else {
                try (var leaseConn = wayToRun.stores.getLink(base)) {
                    leaseConn.setAutoCommit(true);
                    acquireLease(leaseConn, base, ownerToken, runId, actor, acquiredAt, expiresAt);
                }
            }

            return new MigLockHandle(wayToRun, base, dialect, ownerToken, advisoryConn, jvmLock);
        } catch (Throwable t) {
            if (advisoryConn != null) {
                dialect.releaseAdvisoryLock(advisoryConn, base);
                closeQuietly(advisoryConn);
            }
            jvmLock.unlock();
            if (t instanceof Exception e) {
                throw e;
            }
            throw new RuntimeException(t);
        }
    }

    private void acquireLease(
            Connection conn,
            String base,
            String ownerToken,
            String runId,
            String actor,
            String acquiredAt,
            String expiresAt) throws Exception {
        try (PreparedStatement delStmt = conn.prepareStatement(
                "DELETE FROM " + MigDialect.TABLE_LOCK + " WHERE lock_key = ? AND expires_at <= ?")) {
            delStmt.setString(1, LOCK_KEY);
            delStmt.setString(2, acquiredAt);
            delStmt.executeUpdate();
        }

        try (PreparedStatement insStmt = conn.prepareStatement(
                "INSERT INTO " + MigDialect.TABLE_LOCK
                        + " (lock_key, owner_token, run_id, acquired_by, acquired_at, expires_at)"
                        + " VALUES (?, ?, ?, ?, ?, ?)")) {
            insStmt.setString(1, LOCK_KEY);
            insStmt.setString(2, ownerToken);
            if (runId != null) {
                insStmt.setString(3, runId);
            } else {
                insStmt.setNull(3, Types.VARCHAR);
            }
            insStmt.setString(4, actor);
            insStmt.setString(5, acquiredAt);
            insStmt.setString(6, expiresAt);
            insStmt.executeUpdate();
        } catch (SQLException e) {
            var existing = readActiveLockSafe(conn, acquiredAt);
            if (existing != null) {
                throw new MigException(409, "LOCK_CONFLICT",
                        "Migration lock is currently held by '" + existing.acquiredBy
                                + "' (runId=" + existing.runId + ", expiresAt=" + existing.expiresAt + ")",
                        base);
            }
            throw new MigException(409, "LOCK_CONFLICT",
                    "Could not acquire migration lock on base '" + base + "': " + e.getMessage(),
                    base);
        }
    }

    /**
     * Reads the lease row, including expired leases, and marks its expiration.
     *
     * @param conn open JDBC connection
     * @param nowIso current UTC time in the lease timestamp format
     * @return lease information, or null if no row exists
     * @throws SQLException if the query fails
     */
    public static MigLockInfo readActiveLock(Connection conn, String nowIso) throws SQLException {
        try (PreparedStatement stmt = conn.prepareStatement(
                "SELECT lock_key, owner_token, run_id, acquired_by, acquired_at, expires_at FROM "
                        + MigDialect.TABLE_LOCK + " WHERE lock_key = ?")) {
            stmt.setString(1, LOCK_KEY);
            try (ResultSet rs = stmt.executeQuery()) {
                if (!rs.next()) {
                    return null;
                }
                var info = new MigLockInfo();
                info.lockKey = rs.getString("lock_key");
                info.ownerToken = rs.getString("owner_token");
                info.runId = rs.getString("run_id");
                info.acquiredBy = rs.getString("acquired_by");
                info.acquiredAt = rs.getString("acquired_at");
                info.expiresAt = rs.getString("expires_at");
                info.expired = info.expiresAt != null && info.expiresAt.compareTo(nowIso) <= 0;
                return info;
            }
        }
    }

    private static MigLockInfo readActiveLockSafe(Connection conn, String nowIso) {
        try {
            return readActiveLock(conn, nowIso);
        } catch (SQLException ignore) {
            return null;
        }
    }

    /**
     * Removes an expired lease or, when forced, an active lease and logs the
     * removal. An absent lease is reported without modification.
     *
     * @param wayToRun server runtime
     * @param base base name
     * @param dialect database dialect
     * @param force whether an unexpired lease may be removed
     * @param actor actor recorded in the log
     * @param reason reason recorded in the log
     * @return unlock outcome and previous lease when present
     * @throws Exception if locking or database access fails
     */
    public MigUnlockRes forceUnlock(WayToRun wayToRun, String base, MigDialect dialect, boolean force, String actor, String reason)
            throws Exception {
        try (var jvmHandle = acquireJvmOnly(base);
             var conn = wayToRun.stores.getLink(base)) {
            conn.setAutoCommit(true);
            var nowIso = nowUtc();
            var previous = readActiveLock(conn, nowIso);
            if (previous == null) {
                var res = new MigUnlockRes();
                res.base = base;
                res.unlocked = false;
                return res;
            }
            if (!Boolean.TRUE.equals(previous.expired) && !force) {
                throw new MigException(409, "LOCK_ACTIVE",
                        "Migration lock is active and not expired (acquiredBy='" + previous.acquiredBy
                                + "', expiresAt=" + previous.expiresAt + "). Use force=true to override.",
                        base);
            }
            try (PreparedStatement delStmt = conn.prepareStatement(
                    "DELETE FROM " + MigDialect.TABLE_LOCK + " WHERE lock_key = ?")) {
                delStmt.setString(1, LOCK_KEY);
                delStmt.executeUpdate();
            }
            var runId = UUID.randomUUID().toString();
            MigEngine.insertLog(
                    conn,
                    runId,
                    null,
                    "UNLOCK",
                    null,
                    "UNLOCK " + (force ? "FORCE" : "EXPIRED") + " owner=" + previous.ownerToken,
                    null,
                    "SUCCESS",
                    null,
                    0,
                    reason,
                    actor,
                    nowIso);
            var res = new MigUnlockRes();
            res.base = base;
            res.unlocked = true;
            res.runId = runId;
            res.previousLock = previous;
            return res;
        }
    }

    private static void closeQuietly(Connection conn) {
        if (conn != null) {
            try {
                conn.close();
            } catch (Throwable ignore) {
            }
        }
    }

    /** Idempotent close handle for a JVM lock, bound to its acquiring thread. */
    public static final class JvmLockHandle implements AutoCloseable {
        private final ReentrantLock jvmLock;
        private boolean closed = false;

        private JvmLockHandle(ReentrantLock jvmLock) {
            this.jvmLock = jvmLock;
        }

        @Override
        public void close() {
            if (!closed) {
                closed = true;
                jvmLock.unlock();
            }
        }
    }

    /** Close handle that attempts lease and advisory-lock cleanup and releases the JVM lock. */
    public static final class MigLockHandle implements AutoCloseable {
        private final WayToRun wayToRun;
        private final String base;
        private final MigDialect dialect;
        private final String ownerToken;
        private final Connection advisoryConn;
        private final ReentrantLock jvmLock;
        private boolean closed = false;

        private MigLockHandle(
                WayToRun wayToRun,
                String base,
                MigDialect dialect,
                String ownerToken,
                Connection advisoryConn,
                ReentrantLock jvmLock) {
            this.wayToRun = wayToRun;
            this.base = base;
            this.dialect = dialect;
            this.ownerToken = ownerToken;
            this.advisoryConn = advisoryConn;
            this.jvmLock = jvmLock;
        }

        /**
         * Returns the connection held for the advisory lock, if any.
         *
         * @return advisory connection, or null for dialects without one
         */
        public Connection getAuditConnection() {
            return advisoryConn;
        }

        @Override
        public void close() {
            if (closed) {
                return;
            }
            closed = true;
            try {
                if (advisoryConn != null) {
                    deleteLeaseQuietly(advisoryConn);
                    dialect.releaseAdvisoryLock(advisoryConn, base);
                    closeQuietly(advisoryConn);
                } else {
                    try (var conn = wayToRun.stores.getLink(base)) {
                        conn.setAutoCommit(true);
                        deleteLeaseQuietly(conn);
                    } catch (Throwable ignore) {
                    }
                }
            } finally {
                jvmLock.unlock();
            }
        }

        private void deleteLeaseQuietly(Connection conn) {
            try (PreparedStatement stmt = conn.prepareStatement(
                    "DELETE FROM " + MigDialect.TABLE_LOCK + " WHERE lock_key = ? AND owner_token = ?")) {
                stmt.setString(1, LOCK_KEY);
                stmt.setString(2, ownerToken);
                stmt.executeUpdate();
            } catch (Throwable ignore) {
            }
        }
    }

}
