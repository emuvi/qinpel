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

    public ReentrantLock getJvmLock(String base) {
        return jvmLocks.computeIfAbsent(base, k -> new ReentrantLock());
    }

    public JvmLockHandle acquireJvmOnly(String base) throws MigException {
        var jvmLock = getJvmLock(base);
        if (!jvmLock.tryLock()) {
            throw new MigException(409, "LOCK_CONFLICT",
                    "Another migration operation is already in progress on base '" + base + "'", base);
        }
        return new JvmLockHandle(jvmLock);
    }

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
