package br.com.pointel.qin_sunset.work;

import java.sql.Clob;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Types;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.regex.Pattern;

import br.com.pointel.qin_sunset.core.Authed;
import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.swap.MigAppliedInfo;
import br.com.pointel.qin_sunset.swap.MigBaselineReq;
import br.com.pointel.qin_sunset.swap.MigDefinitionInfo;
import br.com.pointel.qin_sunset.swap.MigDefinitionsRes;
import br.com.pointel.qin_sunset.swap.MigDowngradeReq;
import br.com.pointel.qin_sunset.swap.MigExecRes;
import br.com.pointel.qin_sunset.swap.MigHistoryReq;
import br.com.pointel.qin_sunset.swap.MigHistoryRes;
import br.com.pointel.qin_sunset.swap.MigInitRes;
import br.com.pointel.qin_sunset.swap.MigLogEntry;
import br.com.pointel.qin_sunset.swap.MigPlanItem;
import br.com.pointel.qin_sunset.swap.MigPlanReq;
import br.com.pointel.qin_sunset.swap.MigPlanRes;
import br.com.pointel.qin_sunset.swap.MigRegisterReq;
import br.com.pointel.qin_sunset.swap.MigRepairReq;
import br.com.pointel.qin_sunset.swap.MigStatusRes;
import br.com.pointel.qin_sunset.swap.MigUnlockReq;
import br.com.pointel.qin_sunset.swap.MigUnlockRes;
import br.com.pointel.qin_sunset.swap.MigUpgradeReq;
import br.com.pointel.qin_sunset.swap.MigValidateIssue;
import br.com.pointel.qin_sunset.swap.MigValidateRes;
import br.com.pointel.wiz_jarch.data.BasedWays;

/**
 * Coordinates migration initialization, definition management, planning,
 * execution, validation, history, and repair for configured bases.
 *
 * <p>Mutating operations may modify the database and migration history.
 * Authorization is the caller's responsibility.</p>
 */
public class MigEngine {

    private static final Pattern VERSION_PATTERN = Pattern.compile("^[A-Za-z0-9._-]+$");

    private final MigLockManager lockManager;

    /** Creates an engine with its own lock manager. */
    public MigEngine() {
        this(new MigLockManager());
    }

    /**
     * Creates an engine using the supplied lock manager.
     *
     * @param lockManager lock manager shared with the caller
     */
    public MigEngine(MigLockManager lockManager) {
        this.lockManager = lockManager;
    }

    /** Initializes missing migration tables and indexes and records an initialization event. */
    public MigInitRes init(WayToRun wayToRun, Authed authed, String base) throws Exception {
        var basedWays = resolveBase(wayToRun, base);
        var actor = actorName(authed);
        var runId = UUID.randomUUID().toString();

        try (var jvmLock = lockManager.acquireJvmOnly(base);
             var conn = wayToRun.stores.getLink(base)) {
            conn.setAutoCommit(true);
            var dialect = MigDialect.detect(basedWays, conn);

            var createdTables = new ArrayList<String>();
            var existingTables = new ArrayList<String>();

            createTableIfMissing(conn, dialect, MigDialect.TABLE_DEFINITIONS, dialect.ddlCreateDefinitions(), createdTables, existingTables);
            createTableIfMissing(conn, dialect, MigDialect.TABLE_STATE, dialect.ddlCreateState(), createdTables, existingTables);
            createTableIfMissing(conn, dialect, MigDialect.TABLE_LOG, dialect.ddlCreateLog(), createdTables, existingTables);
            createTableIfMissing(conn, dialect, MigDialect.TABLE_LOCK, dialect.ddlCreateLock(), createdTables, existingTables);

            for (var indexDef : dialect.logIndexes()) {
                if (!dialect.indexExists(conn, MigDialect.TABLE_LOG, indexDef.name())) {
                    try (Statement stmt = conn.createStatement()) {
                        stmt.execute(indexDef.ddl());
                    }
                }
            }

            insertLog(conn, runId, null, "INIT", null,
                    "INIT SCHEMA (" + dialect.name() + ")", null,
                    "SUCCESS", null, 0, null, actor, MigLockManager.nowUtc());

            var res = new MigInitRes();
            res.base = base;
            res.dialect = dialect.name();
            res.initialized = true;
            res.createdTables = createdTables;
            res.existingTables = existingTables;
            res.runId = runId;
            return res;
        }
    }

    /**
     * Validates and registers a definition, or returns an existing version
     * when its SQL checksums and reversibility match.
     */
    public MigDefinitionInfo register(WayToRun wayToRun, Authed authed, MigRegisterReq req) throws Exception {
        if (req == null) {
            throw new MigException(400, "INVALID_REQUEST", "Request body must not be empty");
        }
        var basedWays = resolveBase(wayToRun, req.base);
        var base = req.base;
        var actor = actorName(authed);

        var version = req.version != null ? req.version.trim() : "";
        if (version.isEmpty() || version.length() > 64 || !VERSION_PATTERN.matcher(version).matches()) {
            throw new MigException(400, "INVALID_VERSION",
                    "Migration version is required, max 64 chars, and must match [A-Za-z0-9._-]+", base);
        }

        var name = req.name != null ? req.name.trim() : "";
        if (name.isEmpty() || name.length() > 160) {
            throw new MigException(400, "INVALID_NAME",
                    "Migration name is required and must be at most 160 characters", base);
        }

        var upSql = MigSqlSplitter.normalizeSql(req.upSql);
        var upStatements = MigSqlSplitter.split(upSql);
        if (upStatements.isEmpty()) {
            throw new MigException(400, "INVALID_UP_SQL",
                    "upSql must contain at least one executable SQL statement", base);
        }

        String downSql = null;
        if (req.downSql != null && !req.downSql.isBlank()) {
            downSql = MigSqlSplitter.normalizeSql(req.downSql);
            var downStatements = MigSqlSplitter.split(downSql);
            if (downStatements.isEmpty()) {
                throw new MigException(400, "INVALID_DOWN_SQL",
                        "downSql was provided but contains no executable SQL statements", base);
            }
        }

        boolean reversible = req.reversible != null ? req.reversible : (downSql != null);
        if (reversible && downSql == null) {
            throw new MigException(400, "INVALID_MIGRATION",
                    "reversible=true requires non-empty downSql", base);
        }

        boolean transactional = req.transactional != null ? req.transactional : true;

        var upRisks = MigRiskAnalyzer.analyze(upSql);
        var downRisks = downSql != null ? MigRiskAnalyzer.analyze(downSql) : List.<String>of();
        var detectedRisks = new ArrayList<>(new LinkedHashSet<String>() {{
            addAll(upRisks);
            addAll(downRisks);
        }});

        boolean destructiveUp = req.destructiveUp != null ? req.destructiveUp : MigRiskAnalyzer.isDestructive(upRisks);
        boolean destructiveDown = req.destructiveDown != null ? req.destructiveDown : MigRiskAnalyzer.isDestructive(downRisks);

        var upChecksum = MigSqlSplitter.sha256(upSql);
        var downChecksum = downSql != null ? MigSqlSplitter.sha256(downSql) : null;
        var author = (req.author != null && !req.author.isBlank()) ? req.author.trim() : actor;
        if (author.length() > 120) {
            author = author.substring(0, 120);
        }

        try (var conn = wayToRun.stores.getLink(base)) {
            conn.setAutoCommit(true);
            var dialect = MigDialect.detect(basedWays, conn);
            requireInitialized(conn, dialect, base);

            var existing = loadDefinitionByVersion(conn, version, true);
            if (existing != null) {
                if (Objects.equals(existing.upChecksum, upChecksum)
                        && Objects.equals(existing.downChecksum, downChecksum)
                        && Objects.equals(existing.reversible, reversible)) {
                    existing.alreadyExisted = true;
                    existing.detectedRisks = detectedRisks;
                    return existing;
                }
                throw new MigException(409, "DEFINITION_CONFLICT",
                        "Migration version '" + version + "' is already registered with different content/checksum",
                        base);
            }

            var registeredAt = MigLockManager.nowUtc();
            try (PreparedStatement stmt = conn.prepareStatement(
                    "INSERT INTO " + MigDialect.TABLE_DEFINITIONS
                            + " (version, name, description, author, transactional, reversible, destructive_up, destructive_down,"
                            + " up_sql, down_sql, up_checksum, down_checksum, registered_by, registered_at)"
                            + " VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")) {
                stmt.setString(1, version);
                stmt.setString(2, name);
                stmt.setString(3, req.description);
                stmt.setString(4, author);
                stmt.setInt(5, transactional ? 1 : 0);
                stmt.setInt(6, reversible ? 1 : 0);
                stmt.setInt(7, destructiveUp ? 1 : 0);
                stmt.setInt(8, destructiveDown ? 1 : 0);
                stmt.setString(9, upSql);
                stmt.setString(10, downSql);
                stmt.setString(11, upChecksum);
                stmt.setString(12, downChecksum);
                stmt.setString(13, actor);
                stmt.setString(14, registeredAt);
                stmt.executeUpdate();
            }

            var info = new MigDefinitionInfo();
            info.version = version;
            info.name = name;
            info.description = req.description;
            info.author = author;
            info.transactional = transactional;
            info.reversible = reversible;
            info.destructiveUp = destructiveUp;
            info.destructiveDown = destructiveDown;
            info.upChecksum = upChecksum;
            info.downChecksum = downChecksum;
            info.upSql = upSql;
            info.downSql = downSql;
            info.registeredBy = actor;
            info.registeredAt = registeredAt;
            info.alreadyExisted = false;
            info.detectedRisks = detectedRisks;
            return info;
        }
    }

    /** Lists registered definitions, optionally including SQL. */
    public MigDefinitionsRes listDefinitions(WayToRun wayToRun, String base, boolean includeSql) throws Exception {
        var basedWays = resolveBase(wayToRun, base);
        try (var conn = wayToRun.stores.getLink(base)) {
            conn.setAutoCommit(true);
            var dialect = MigDialect.detect(basedWays, conn);
            requireInitialized(conn, dialect, base);

            var defs = loadAllDefinitions(conn, includeSql);
            var res = new MigDefinitionsRes();
            res.base = base;
            res.count = defs.size();
            res.definitions = defs;
            return res;
        }
    }

    /** Reads migration status, version information, and any lease. */
    public MigStatusRes status(WayToRun wayToRun, String base) throws Exception {
        var basedWays = resolveBase(wayToRun, base);
        try (var conn = wayToRun.stores.getLink(base)) {
            conn.setAutoCommit(true);
            var dialect = MigDialect.detect(basedWays, conn);

            var res = new MigStatusRes();
            res.base = base;
            res.dialect = dialect.name();

            if (!isInitialized(conn, dialect)) {
                res.initialized = false;
                res.state = "NOT_INITIALIZED";
                res.appliedCount = 0;
                res.pendingCount = 0;
                res.dirtyCount = 0;
                return res;
            }

            res.initialized = true;
            var defs = loadAllDefinitions(conn, false);
            var stateRows = loadAllState(conn);
            var appliedByVersion = indexStateByVersion(stateRows);

            var applied = new ArrayList<MigAppliedInfo>();
            var dirty = new ArrayList<MigAppliedInfo>();
            for (var st : stateRows) {
                if ("DIRTY".equalsIgnoreCase(st.status)) {
                    dirty.add(st);
                } else {
                    applied.add(st);
                }
            }

            var pending = new ArrayList<MigDefinitionInfo>();
            for (var def : defs) {
                if (!appliedByVersion.containsKey(def.version)) {
                    pending.add(def);
                }
            }

            var lock = MigLockManager.readActiveLock(conn, MigLockManager.nowUtc());
            var lastLog = loadLastLog(conn, dialect);

            res.applied = applied;
            res.dirty = dirty;
            res.pending = pending;
            res.appliedCount = applied.size();
            res.pendingCount = pending.size();
            res.dirtyCount = dirty.size();
            res.currentVersion = applied.isEmpty() ? null : applied.get(applied.size() - 1).version;
            res.lock = lock;
            res.lastLog = lastLog;

            if (!dirty.isEmpty()) {
                res.state = "DIRTY";
            } else if (lock != null && !Boolean.TRUE.equals(lock.expired)) {
                res.state = "LOCKED";
            } else {
                res.state = "HEALTHY";
            }
            return res;
        }
    }

    /** Validates migration definitions and state without executing migrations. */
    public MigValidateRes validate(WayToRun wayToRun, String base) throws Exception {
        var basedWays = resolveBase(wayToRun, base);
        try (var conn = wayToRun.stores.getLink(base)) {
            conn.setAutoCommit(true);
            var dialect = MigDialect.detect(basedWays, conn);
            requireInitialized(conn, dialect, base);

            var defs = loadAllDefinitions(conn, true);
            var stateRows = loadAllState(conn);
            return buildValidationResult(base, defs, stateRows);
        }
    }

    /** Builds a migration plan without executing it. */
    public MigPlanRes plan(WayToRun wayToRun, MigPlanReq req) throws Exception {
        if (req == null) {
            throw new MigException(400, "INVALID_REQUEST", "Request body must not be empty");
        }
        var basedWays = resolveBase(wayToRun, req.base);
        var base = req.base;
        var direction = normalizePlanDirection(req.direction, base);

        try (var conn = wayToRun.stores.getLink(base)) {
            conn.setAutoCommit(true);
            var dialect = MigDialect.detect(basedWays, conn);
            requireInitialized(conn, dialect, base);

            var defs = loadAllDefinitions(conn, true);
            var stateRows = loadAllState(conn);

            var validation = buildValidationResult(base, defs, stateRows);
            var blockedReasons = new ArrayList<String>();
            if (!Boolean.TRUE.equals(validation.valid)) {
                for (var issue : validation.issues) {
                    blockedReasons.add(issue.code + ": " + issue.message);
                }
            }

            if ("UPGRADE".equals(direction)) {
                return computeUpgradePlan(base, dialect, defs, stateRows, req.toVersion, blockedReasons);
            } else {
                return computeDowngradePlan(base, dialect, defs, stateRows, req.steps, req.toVersion, blockedReasons);
            }
        }
    }

    /** Plans and executes an upgrade under the migration lock. */
    public MigExecRes upgrade(WayToRun wayToRun, Authed authed, MigUpgradeReq req) throws Exception {
        if (req == null) {
            throw new MigException(400, "INVALID_REQUEST", "Request body must not be empty");
        }
        var basedWays = resolveBase(wayToRun, req.base);
        var base = req.base;
        var actor = actorName(authed);
        var runId = UUID.randomUUID().toString();

        MigDialect dialect;
        try (var checkConn = wayToRun.stores.getLink(base)) {
            checkConn.setAutoCommit(true);
            dialect = MigDialect.detect(basedWays, checkConn);
            requireInitialized(checkConn, dialect, base);
        }

        try (var lockHandle = lockManager.acquire(wayToRun, base, dialect, runId, actor)) {
            List<MigDefinitionInfo> defs;
            List<MigAppliedInfo> stateRows;
            try (var readConn = wayToRun.stores.getLink(base)) {
                readConn.setAutoCommit(true);
                defs = loadAllDefinitions(readConn, true);
                stateRows = loadAllState(readConn);
            }

            enforceValidationOrThrow(base, defs, stateRows);
            var plan = computeUpgradePlan(base, dialect, defs, stateRows, req.toVersion, new ArrayList<>());
            if (!Boolean.TRUE.equals(plan.canExecute)) {
                throwBlockedPlanException(base, plan);
            }

            for (var item : plan.items) {
                if (Boolean.TRUE.equals(item.destructive) && !Boolean.TRUE.equals(req.allowDestructive)) {
                    throw new MigException(422, "DESTRUCTIVE_NOT_CONFIRMED",
                            "Migration '" + item.version + "' contains destructive UP operations ("
                                    + String.join(", ", item.risks) + "). Pass allowDestructive=true to execute.",
                            base);
                }
            }

            if (plan.items.isEmpty()) {
                var res = new MigExecRes();
                res.runId = runId;
                res.base = base;
                res.direction = "UP";
                res.status = "NOOP";
                res.fromVersion = plan.fromVersion;
                res.toVersion = plan.fromVersion;
                res.executionMs = 0;
                return res;
            }

            return executePlanItems(
                    wayToRun,
                    base,
                    dialect,
                    lockHandle,
                    runId,
                    "UP",
                    plan.fromVersion,
                    plan.items,
                    stateRows,
                    req.lockTimeoutMs,
                    req.statementTimeoutMs,
                    req.reason,
                    actor);
        }
    }

    /** Plans and executes a downgrade under the migration lock. */
    public MigExecRes downgrade(WayToRun wayToRun, Authed authed, MigDowngradeReq req) throws Exception {
        if (req == null) {
            throw new MigException(400, "INVALID_REQUEST", "Request body must not be empty");
        }
        var basedWays = resolveBase(wayToRun, req.base);
        var base = req.base;
        var actor = actorName(authed);

        if ((req.steps == null && req.toVersion == null) || (req.steps != null && req.toVersion != null)) {
            throw new MigException(400, "INVALID_DOWNGRADE_TARGET",
                    "Provide either 'steps' or 'toVersion' (never both or neither)", base);
        }
        if (req.steps != null && req.steps <= 0) {
            throw new MigException(400, "INVALID_DOWNGRADE_TARGET",
                    "'steps' must be greater than zero", base);
        }

        var runId = UUID.randomUUID().toString();
        MigDialect dialect;
        try (var checkConn = wayToRun.stores.getLink(base)) {
            checkConn.setAutoCommit(true);
            dialect = MigDialect.detect(basedWays, checkConn);
            requireInitialized(checkConn, dialect, base);
        }

        try (var lockHandle = lockManager.acquire(wayToRun, base, dialect, runId, actor)) {
            List<MigDefinitionInfo> defs;
            List<MigAppliedInfo> stateRows;
            try (var readConn = wayToRun.stores.getLink(base)) {
                readConn.setAutoCommit(true);
                defs = loadAllDefinitions(readConn, true);
                stateRows = loadAllState(readConn);
            }

            enforceValidationOrThrow(base, defs, stateRows);
            var plan = computeDowngradePlan(base, dialect, defs, stateRows, req.steps, req.toVersion, new ArrayList<>());
            if (!Boolean.TRUE.equals(plan.canExecute)) {
                throwBlockedPlanException(base, plan);
            }

            for (var item : plan.items) {
                if (!Boolean.TRUE.equals(item.reversible)) {
                    throw new MigException(422, "NOT_REVERSIBLE",
                            "Migration '" + item.version + "' is marked as not reversible", base);
                }
                if (Boolean.TRUE.equals(item.destructive) && !Boolean.TRUE.equals(req.confirmDestructive)) {
                    throw new MigException(422, "DESTRUCTIVE_NOT_CONFIRMED",
                            "Downgrade of '" + item.version + "' contains destructive DOWN operations ("
                                    + String.join(", ", item.risks) + "). Pass confirmDestructive=true to execute.",
                            base);
                }
            }

            if (plan.items.isEmpty()) {
                var res = new MigExecRes();
                res.runId = runId;
                res.base = base;
                res.direction = "DOWN";
                res.status = "NOOP";
                res.fromVersion = plan.fromVersion;
                res.toVersion = plan.fromVersion;
                res.executionMs = 0;
                return res;
            }

            return executePlanItems(
                    wayToRun,
                    base,
                    dialect,
                    lockHandle,
                    runId,
                    "DOWN",
                    plan.fromVersion,
                    plan.items,
                    stateRows,
                    req.lockTimeoutMs,
                    req.statementTimeoutMs,
                    req.reason,
                    actor);
        }
    }

    /** Returns filtered and paginated migration log entries. */
    public MigHistoryRes history(WayToRun wayToRun, MigHistoryReq req) throws Exception {
        if (req == null) {
            throw new MigException(400, "INVALID_REQUEST", "Request body must not be empty");
        }
        var basedWays = resolveBase(wayToRun, req.base);
        var base = req.base;

        int limit = req.limit != null ? req.limit : 100;
        if (limit < 1) {
            limit = 1;
        } else if (limit > 1000) {
            limit = 1000;
        }
        int offset = req.offset != null ? Math.max(0, req.offset) : 0;

        try (var conn = wayToRun.stores.getLink(base)) {
            conn.setAutoCommit(true);
            var dialect = MigDialect.detect(basedWays, conn);
            requireInitialized(conn, dialect, base);

            var whereSql = new StringBuilder();
            var whereParams = new ArrayList<Object>();
            appendWhereFilter(whereSql, whereParams, "version", "=", req.version);
            appendWhereFilter(whereSql, whereParams, "direction", "=",
                    req.direction != null && !req.direction.isBlank() ? req.direction.trim().toUpperCase(Locale.ROOT) : null);
            appendWhereFilter(whereSql, whereParams, "status", "=",
                    req.status != null && !req.status.isBlank() ? req.status.trim().toUpperCase(Locale.ROOT) : null);
            appendWhereFilter(whereSql, whereParams, "run_id", "=", req.runId);
            appendWhereFilter(whereSql, whereParams, "executed_by", "=", req.executedBy);
            appendWhereFilter(whereSql, whereParams, "executed_at", ">=", req.from);
            appendWhereFilter(whereSql, whereParams, "executed_at", "<=", req.to);

            long total = 0L;
            var countSql = "SELECT COUNT(*) FROM " + MigDialect.TABLE_LOG + whereSql;
            try (PreparedStatement stmt = conn.prepareStatement(countSql)) {
                bindParams(stmt, whereParams);
                try (ResultSet rs = stmt.executeQuery()) {
                    if (rs.next()) {
                        total = rs.getLong(1);
                    }
                }
            }

            var querySql = new StringBuilder(
                    "SELECT id, run_id, version, direction, statement_order, sql_executed, sql_checksum,"
                            + " status, error_message, execution_ms, reason, executed_by, executed_at FROM "
                            + MigDialect.TABLE_LOG)
                    .append(whereSql)
                    .append(" ORDER BY id DESC");
            var queryParams = new ArrayList<Object>(whereParams);
            dialect.appendPagination(querySql, queryParams, limit, offset);

            var items = new ArrayList<MigLogEntry>();
            try (PreparedStatement stmt = conn.prepareStatement(querySql.toString())) {
                bindParams(stmt, queryParams);
                try (ResultSet rs = stmt.executeQuery()) {
                    while (rs.next()) {
                        items.add(readLogRow(rs));
                    }
                }
            }

            var res = new MigHistoryRes();
            res.base = base;
            res.total = total;
            res.limit = limit;
            res.offset = offset;
            res.items = items;
            return res;
        }
    }

    /** Records a baseline for registered definitions without executing their SQL. */
    public MigExecRes baseline(WayToRun wayToRun, Authed authed, MigBaselineReq req) throws Exception {
        if (req == null) {
            throw new MigException(400, "INVALID_REQUEST", "Request body must not be empty");
        }
        var basedWays = resolveBase(wayToRun, req.base);
        var base = req.base;
        var actor = actorName(authed);
        var toVersion = req.toVersion != null ? req.toVersion.trim() : "";
        if (toVersion.isEmpty()) {
            throw new MigException(400, "MISSING_TARGET_VERSION", "toVersion is required for baseline", base);
        }

        var runId = UUID.randomUUID().toString();
        MigDialect dialect;
        try (var checkConn = wayToRun.stores.getLink(base)) {
            checkConn.setAutoCommit(true);
            dialect = MigDialect.detect(basedWays, checkConn);
            requireInitialized(checkConn, dialect, base);
        }

        try (var lockHandle = lockManager.acquire(wayToRun, base, dialect, runId, actor);
             var conn = wayToRun.stores.getLink(base)) {
            conn.setAutoCommit(true);
            var stateRows = loadAllState(conn);
            if (!stateRows.isEmpty()) {
                throw new MigException(409, "BASELINE_NOT_ALLOWED",
                        "Baseline is only allowed when no migrations are currently recorded in " + MigDialect.TABLE_STATE,
                        base);
            }

            var defs = loadAllDefinitions(conn, true);
            var defByVersion = indexDefinitionsByVersion(defs);
            if (!defByVersion.containsKey(toVersion)) {
                throw new MigException(422, "TARGET_VERSION_NOT_FOUND",
                        "Target version '" + toVersion + "' is not registered in " + MigDialect.TABLE_DEFINITIONS,
                        base);
            }

            var toBaseline = new ArrayList<MigDefinitionInfo>();
            for (var def : defs) {
                if (def.version.compareTo(toVersion) <= 0) {
                    toBaseline.add(def);
                }
            }

            long order = 0L;
            var versions = new ArrayList<String>();
            conn.setAutoCommit(false);
            try {
                for (var def : toBaseline) {
                    order++;
                    var now = MigLockManager.nowUtc();
                    insertState(conn, def.version, def.name, def.upChecksum, order, 0, actor, now, "APPLIED");
                    insertLog(conn, runId, def.version, "BASELINE", null,
                            "BASELINE " + def.version, null, "SUCCESS", null, 0, req.reason, actor, now);
                    versions.add(def.version);
                }
                conn.commit();
            } catch (Throwable t) {
                rollbackQuietly(conn);
                throw t;
            } finally {
                resetAutoCommitQuietly(conn);
            }

            var res = new MigExecRes();
            res.runId = runId;
            res.base = base;
            res.direction = "BASELINE";
            res.status = "SUCCEEDED";
            res.fromVersion = null;
            res.toVersion = versions.isEmpty() ? null : versions.get(versions.size() - 1);
            res.versions = versions;
            res.executionMs = 0;
            return res;
        }
    }

    /** Repairs migration state according to the requested action. */
    public MigExecRes repair(WayToRun wayToRun, Authed authed, MigRepairReq req) throws Exception {
        if (req == null) {
            throw new MigException(400, "INVALID_REQUEST", "Request body must not be empty");
        }
        var basedWays = resolveBase(wayToRun, req.base);
        var base = req.base;
        var actor = actorName(authed);
        var version = req.version != null ? req.version.trim() : "";
        if (version.isEmpty()) {
            throw new MigException(400, "MISSING_VERSION", "version is required for repair", base);
        }
        var action = req.action != null ? req.action.trim().toUpperCase(Locale.ROOT) : "";
        if (!"REMOVE".equals(action) && !"MARK_APPLIED".equals(action)) {
            throw new MigException(400, "INVALID_ACTION",
                    "action must be 'REMOVE' or 'MARK_APPLIED'", base);
        }
        if (req.reason == null || req.reason.isBlank()) {
            throw new MigException(400, "MISSING_REASON", "reason is required for repair", base);
        }

        var runId = UUID.randomUUID().toString();
        MigDialect dialect;
        try (var checkConn = wayToRun.stores.getLink(base)) {
            checkConn.setAutoCommit(true);
            dialect = MigDialect.detect(basedWays, checkConn);
            requireInitialized(checkConn, dialect, base);
        }

        try (var lockHandle = lockManager.acquire(wayToRun, base, dialect, runId, actor);
             var conn = wayToRun.stores.getLink(base)) {
            conn.setAutoCommit(true);
            var stateRows = loadAllState(conn);
            var stateByVersion = indexStateByVersion(stateRows);
            var target = stateByVersion.get(version);
            if (target == null || !"DIRTY".equalsIgnoreCase(target.status)) {
                throw new MigException(409, "NOT_DIRTY",
                        "Version '" + version + "' is not in DIRTY state on base '" + base + "'", base);
            }

            conn.setAutoCommit(false);
            try {
                if ("REMOVE".equals(action)) {
                    deleteState(conn, version);
                } else {
                    updateStateStatus(conn, version, "APPLIED");
                }
                insertLog(conn, runId, version, "REPAIR", null,
                        "REPAIR " + action + " " + version, null,
                        "SUCCESS", null, 0, req.reason.trim(), actor, MigLockManager.nowUtc());
                conn.commit();
            } catch (Throwable t) {
                rollbackQuietly(conn);
                throw t;
            } finally {
                resetAutoCommitQuietly(conn);
            }

            var res = new MigExecRes();
            res.runId = runId;
            res.base = base;
            res.direction = "REPAIR";
            res.status = "SUCCEEDED";
            res.toVersion = version;
            res.versions = List.of(version);
            res.executionMs = 0;
            return res;
        }
    }

    /** Removes an expired or explicitly forced migration lease. */
    public MigUnlockRes unlock(WayToRun wayToRun, Authed authed, MigUnlockReq req) throws Exception {
        if (req == null) {
            throw new MigException(400, "INVALID_REQUEST", "Request body must not be empty");
        }
        var basedWays = resolveBase(wayToRun, req.base);
        var base = req.base;
        var actor = actorName(authed);

        MigDialect dialect;
        try (var checkConn = wayToRun.stores.getLink(base)) {
            checkConn.setAutoCommit(true);
            dialect = MigDialect.detect(basedWays, checkConn);
            requireInitialized(checkConn, dialect, base);
        }

        return lockManager.forceUnlock(wayToRun, base, dialect, Boolean.TRUE.equals(req.force), actor, req.reason);
    }

    private MigExecRes executePlanItems(
            WayToRun wayToRun,
            String base,
            MigDialect dialect,
            MigLockManager.MigLockHandle lockHandle,
            String runId,
            String direction,
            String fromVersion,
            List<MigPlanItem> planItems,
            List<MigAppliedInfo> existingState,
            Integer lockTimeoutMs,
            Integer statementTimeoutMs,
            String reason,
            String actor) throws Exception {
        long totalStart = System.currentTimeMillis();
        long nextOrder = 0L;
        for (var st : existingState) {
            if (st.appliedOrder != null && st.appliedOrder > nextOrder) {
                nextOrder = st.appliedOrder;
            }
        }

        var executedVersions = new ArrayList<String>();
        for (var item : planItems) {
            boolean useTx = Boolean.TRUE.equals(item.transactional) && dialect.supportsTransactionalDdl();
            long migStart = System.currentTimeMillis();
            var statements = item.statements;
            var auditConn = lockHandle.getAuditConnection();

            try (var execConn = wayToRun.stores.getLink(base)) {
                execConn.setAutoCommit(true);
                try {
                    dialect.applyTimeouts(execConn, lockTimeoutMs, statementTimeoutMs);
                    if (useTx) {
                        var completedInTx = new ArrayList<StmtExecRecord>();
                        execConn.setAutoCommit(false);
                        for (int idx = 0; idx < statements.size(); idx++) {
                            int order = idx + 1;
                            String sql = statements.get(idx);
                            String sqlChecksum = MigSqlSplitter.sha256(sql);
                            long stmtStart = System.currentTimeMillis();
                            try {
                                executeSqlStatement(execConn, sql, statementTimeoutMs);
                                int stmtMs = (int) (System.currentTimeMillis() - stmtStart);
                                completedInTx.add(new StmtExecRecord(order, sql, sqlChecksum, stmtMs));
                            } catch (Exception stmtErr) {
                                int failMs = (int) (System.currentTimeMillis() - stmtStart);
                                rollbackQuietly(execConn);
                                resetAutoCommitQuietly(execConn);
                                dialect.resetTimeouts(execConn);
                                var logConn = auditConn != null ? auditConn : execConn;
                                for (var prev : completedInTx) {
                                    insertLogQuietly(logConn, runId, item.version, direction, prev.order, prev.sql,
                                            prev.checksum, "ROLLED_BACK", null, prev.ms, reason, actor);
                                }
                                var errMsg = rootErrorMessage(stmtErr);
                                insertLogQuietly(logConn, runId, item.version, direction, order, sql,
                                        sqlChecksum, "FAILED", errMsg, failMs, reason, actor);
                                throw new MigException(
                                        500,
                                        "EXECUTION_FAILED",
                                        "Migration '" + item.version + "' (" + direction + ") failed at statement "
                                                + order + " and was rolled back: " + errMsg,
                                        base,
                                        runId,
                                        item.version,
                                        order,
                                        false,
                                        List.of(errMsg),
                                        stmtErr);
                            }
                        }

                        int migMs = (int) (System.currentTimeMillis() - migStart);
                        if ("UP".equals(direction)) {
                            nextOrder++;
                            insertState(execConn, item.version, item.name, item.checksum, nextOrder, migMs, actor,
                                    MigLockManager.nowUtc(), "APPLIED");
                        } else {
                            deleteState(execConn, item.version);
                        }
                        execConn.commit();
                        execConn.setAutoCommit(true);

                        var logConn = auditConn != null ? auditConn : execConn;
                        for (var rec : completedInTx) {
                            insertLog(logConn, runId, item.version, direction, rec.order, rec.sql, rec.checksum,
                                    "SUCCESS", null, rec.ms, reason, actor, MigLockManager.nowUtc());
                        }
                    } else {
                        execConn.setAutoCommit(true);
                        var logConn = auditConn != null ? auditConn : execConn;
                        for (int idx = 0; idx < statements.size(); idx++) {
                            int order = idx + 1;
                            String sql = statements.get(idx);
                            String sqlChecksum = MigSqlSplitter.sha256(sql);
                            long stmtStart = System.currentTimeMillis();
                            try {
                                executeSqlStatement(execConn, sql, statementTimeoutMs);
                                int stmtMs = (int) (System.currentTimeMillis() - stmtStart);
                                insertLog(logConn, runId, item.version, direction, order, sql, sqlChecksum,
                                        "SUCCESS", null, stmtMs, reason, actor, MigLockManager.nowUtc());
                            } catch (Exception stmtErr) {
                                int failMs = (int) (System.currentTimeMillis() - stmtStart);
                                var errMsg = rootErrorMessage(stmtErr);
                                insertLogQuietly(logConn, runId, item.version, direction, order, sql, sqlChecksum,
                                        "FAILED", errMsg, failMs, reason, actor);
                                boolean becameDirty = order > 1;
                                if (becameDirty) {
                                    int migMs = (int) (System.currentTimeMillis() - migStart);
                                    if ("UP".equals(direction)) {
                                        nextOrder++;
                                        upsertDirtyStateQuietly(execConn, item.version, item.name, item.checksum,
                                                nextOrder, migMs, actor);
                                    } else {
                                        updateStateStatusQuietly(execConn, item.version, "DIRTY");
                                    }
                                }
                                throw new MigException(
                                        500,
                                        "EXECUTION_FAILED",
                                        "Non-transactional migration '" + item.version + "' (" + direction
                                                + ") failed at statement " + order
                                                + (becameDirty ? " (marked DIRTY)" : "") + ": " + errMsg,
                                        base,
                                        runId,
                                        item.version,
                                        order,
                                        becameDirty,
                                        List.of(errMsg),
                                        stmtErr);
                            }
                        }

                        int migMs = (int) (System.currentTimeMillis() - migStart);
                        if ("UP".equals(direction)) {
                            nextOrder++;
                            insertState(execConn, item.version, item.name, item.checksum, nextOrder, migMs, actor,
                                    MigLockManager.nowUtc(), "APPLIED");
                        } else {
                            deleteState(execConn, item.version);
                        }
                    }
                } finally {
                    dialect.resetTimeouts(execConn);
                    resetAutoCommitQuietly(execConn);
                }
            }
            executedVersions.add(item.version);
        }

        String finalVersion = computeFinalVersion(direction, existingState, executedVersions);
        var res = new MigExecRes();
        res.runId = runId;
        res.base = base;
        res.direction = direction;
        res.status = "SUCCEEDED";
        res.fromVersion = fromVersion;
        res.toVersion = finalVersion;
        res.versions = executedVersions;
        res.executionMs = (int) (System.currentTimeMillis() - totalStart);
        return res;
    }

    private static String computeFinalVersion(
            String direction,
            List<MigAppliedInfo> existingState,
            List<String> executedVersions) {
        if ("UP".equals(direction)) {
            return executedVersions.isEmpty() ? null : executedVersions.get(executedVersions.size() - 1);
        }
        int remaining = existingState.size() - executedVersions.size();
        if (remaining <= 0) {
            return null;
        }
        return existingState.get(remaining - 1).version;
    }

    private static void executeSqlStatement(Connection conn, String sql, Integer statementTimeoutMs) throws SQLException {
        try (Statement stmt = conn.createStatement()) {
            if (statementTimeoutMs != null && statementTimeoutMs > 0) {
                int queryTimeoutSec = Math.max(1, (statementTimeoutMs + 999) / 1000);
                try {
                    stmt.setQueryTimeout(queryTimeoutSec);
                } catch (Throwable ignore) {
                }
            }
            stmt.execute(sql);
        }
    }

    private static MigPlanRes computeUpgradePlan(
            String base,
            MigDialect dialect,
            List<MigDefinitionInfo> defs,
            List<MigAppliedInfo> stateRows,
            String toVersion,
            List<String> blockedReasons) {
        var appliedByVersion = indexStateByVersion(stateRows);
        var defByVersion = indexDefinitionsByVersion(defs);
        String currentVersion = currentVersionFromState(stateRows);

        String target = (toVersion == null || toVersion.isBlank() || "latest".equalsIgnoreCase(toVersion.trim()))
                ? null
                : toVersion.trim();

        if (target != null && !defByVersion.containsKey(target)) {
            blockedReasons.add("TARGET_VERSION_NOT_FOUND: Target version '" + target + "' is not registered");
        }

        var selected = new ArrayList<MigDefinitionInfo>();
        for (var def : defs) {
            if (!appliedByVersion.containsKey(def.version)) {
                if (target == null || def.version.compareTo(target) <= 0) {
                    selected.add(def);
                }
            }
        }

        var warnings = new ArrayList<String>();
        var items = new ArrayList<MigPlanItem>();
        for (var def : selected) {
            if (currentVersion != null && def.version.compareTo(currentVersion) < 0) {
                warnings.add("Out-of-order pending migration: " + def.version + " < currentVersion " + currentVersion);
            }
            if (!Boolean.TRUE.equals(def.transactional) || !dialect.supportsTransactionalDdl()) {
                warnings.add("Migration '" + def.version + "' will execute without DDL transaction on " + dialect.name());
            }
            var item = new MigPlanItem();
            item.version = def.version;
            item.name = def.name;
            item.direction = "UP";
            item.checksum = def.upChecksum;
            item.transactional = def.transactional;
            item.reversible = def.reversible;
            item.destructive = def.destructiveUp;
            item.statements = MigSqlSplitter.split(def.upSql);
            item.risks = MigRiskAnalyzer.analyze(def.upSql);
            items.add(item);
        }

        var plan = new MigPlanRes();
        plan.base = base;
        plan.dialect = dialect.name();
        plan.direction = "UPGRADE";
        plan.fromVersion = currentVersion;
        plan.toVersion = items.isEmpty() ? currentVersion : items.get(items.size() - 1).version;
        plan.canExecute = blockedReasons.isEmpty();
        plan.blockedReasons = blockedReasons;
        plan.warnings = warnings;
        plan.items = items;
        return plan;
    }

    private static MigPlanRes computeDowngradePlan(
            String base,
            MigDialect dialect,
            List<MigDefinitionInfo> defs,
            List<MigAppliedInfo> stateRows,
            Integer steps,
            String toVersion,
            List<String> blockedReasons) {
        var defByVersion = indexDefinitionsByVersion(defs);
        String currentVersion = currentVersionFromState(stateRows);

        var appliedDesc = new ArrayList<MigAppliedInfo>();
        for (int i = stateRows.size() - 1; i >= 0; i--) {
            appliedDesc.add(stateRows.get(i));
        }

        var selectedState = new ArrayList<MigAppliedInfo>();
        if (steps != null && toVersion != null) {
            blockedReasons.add("INVALID_DOWNGRADE_TARGET: Provide either 'steps' or 'toVersion', not both");
        } else if (steps == null && toVersion == null) {
            blockedReasons.add("INVALID_DOWNGRADE_TARGET: Provide either 'steps' or 'toVersion'");
        } else if (steps != null) {
            if (steps <= 0) {
                blockedReasons.add("INVALID_DOWNGRADE_TARGET: 'steps' must be greater than zero");
            } else if (steps > appliedDesc.size()) {
                blockedReasons.add("INVALID_STEPS: Requested steps (" + steps
                        + ") exceeds applied migrations (" + appliedDesc.size() + ")");
            } else {
                selectedState.addAll(appliedDesc.subList(0, steps));
            }
        } else {
            String target = toVersion.trim();
            if (target.isEmpty()) {
                selectedState.addAll(appliedDesc);
            } else {
                int targetIdx = -1;
                for (int i = 0; i < appliedDesc.size(); i++) {
                    if (Objects.equals(appliedDesc.get(i).version, target)) {
                        targetIdx = i;
                        break;
                    }
                }
                if (targetIdx < 0) {
                    blockedReasons.add("TARGET_VERSION_NOT_APPLIED: Target version '" + target
                            + "' is not currently applied");
                } else {
                    selectedState.addAll(appliedDesc.subList(0, targetIdx));
                }
            }
        }

        var warnings = new ArrayList<String>();
        var items = new ArrayList<MigPlanItem>();
        for (var st : selectedState) {
            var def = defByVersion.get(st.version);
            if (def == null) {
                blockedReasons.add("MISSING_DEFINITION: Definition for applied version '" + st.version + "' is missing");
                continue;
            }
            if (!Boolean.TRUE.equals(def.reversible) || def.downSql == null || def.downSql.isBlank()) {
                blockedReasons.add("NOT_REVERSIBLE: Migration '" + def.version + "' is not reversible");
            }
            if (!Boolean.TRUE.equals(def.transactional) || !dialect.supportsTransactionalDdl()) {
                warnings.add("Migration '" + def.version + "' will execute without DDL transaction on " + dialect.name());
            }
            var item = new MigPlanItem();
            item.version = def.version;
            item.name = def.name;
            item.direction = "DOWN";
            item.checksum = def.downChecksum;
            item.transactional = def.transactional;
            item.reversible = def.reversible;
            item.destructive = def.destructiveDown;
            item.statements = def.downSql != null ? MigSqlSplitter.split(def.downSql) : new ArrayList<>();
            item.risks = def.downSql != null ? MigRiskAnalyzer.analyze(def.downSql) : new ArrayList<>();
            items.add(item);
        }

        String targetResultVersion = null;
        if (blockedReasons.isEmpty() || selectedState.size() <= appliedDesc.size()) {
            int remaining = appliedDesc.size() - selectedState.size();
            if (remaining > 0 && remaining <= appliedDesc.size()) {
                targetResultVersion = appliedDesc.get(selectedState.size()).version;
            }
        }

        var plan = new MigPlanRes();
        plan.base = base;
        plan.dialect = dialect.name();
        plan.direction = "DOWNGRADE";
        plan.fromVersion = currentVersion;
        plan.toVersion = targetResultVersion;
        plan.canExecute = blockedReasons.isEmpty();
        plan.blockedReasons = blockedReasons;
        plan.warnings = warnings;
        plan.items = items;
        return plan;
    }

    private static void throwBlockedPlanException(String base, MigPlanRes plan) throws MigException {
        var first = plan.blockedReasons.isEmpty() ? "PLAN_BLOCKED" : plan.blockedReasons.get(0);
        int colon = first.indexOf(':');
        String code = colon > 0 ? first.substring(0, colon).trim() : "PLAN_BLOCKED";
        String msg = colon > 0 ? first.substring(colon + 1).trim() : first;
        int status = switch (code) {
            case "INVALID_DOWNGRADE_TARGET" -> 400;
            case "DIRTY_VERSION", "MISSING_DEFINITION", "STATE_CHECKSUM_MISMATCH",
                    "DEFINITION_TAMPERED", "DOWN_DEFINITION_TAMPERED" -> 409;
            default -> 422;
        };
        throw new MigException(status, code, msg, base, plan.blockedReasons);
    }

    private static MigValidateRes buildValidationResult(
            String base,
            List<MigDefinitionInfo> defs,
            List<MigAppliedInfo> stateRows) {
        var defByVersion = indexDefinitionsByVersion(defs);
        var issues = new ArrayList<MigValidateIssue>();
        boolean hasDirty = false;

        for (var st : stateRows) {
            if ("DIRTY".equalsIgnoreCase(st.status)) {
                hasDirty = true;
                issues.add(new MigValidateIssue(
                        "DIRTY_VERSION",
                        st.version,
                        "Migration '" + st.version + "' is in DIRTY state and requires repair before new executions",
                        null,
                        null));
            }
            var def = defByVersion.get(st.version);
            if (def == null) {
                issues.add(new MigValidateIssue(
                        "MISSING_DEFINITION",
                        st.version,
                        "Applied migration '" + st.version + "' has no definition in " + MigDialect.TABLE_DEFINITIONS,
                        st.checksum,
                        null));
            } else if (!Objects.equals(st.checksum, def.upChecksum)) {
                issues.add(new MigValidateIssue(
                        "STATE_CHECKSUM_MISMATCH",
                        st.version,
                        "Applied checksum differs from registered definition checksum for version '" + st.version + "'",
                        st.checksum,
                        def.upChecksum));
            }
        }

        for (var def : defs) {
            String actualUp = MigSqlSplitter.sha256(def.upSql);
            if (!Objects.equals(actualUp, def.upChecksum)) {
                issues.add(new MigValidateIssue(
                        "DEFINITION_TAMPERED",
                        def.version,
                        "Registered up_sql checksum mismatch for version '" + def.version + "'",
                        def.upChecksum,
                        actualUp));
            }
            if (def.downSql != null && !def.downSql.isBlank()) {
                String actualDown = MigSqlSplitter.sha256(def.downSql);
                if (!Objects.equals(actualDown, def.downChecksum)) {
                    issues.add(new MigValidateIssue(
                            "DOWN_DEFINITION_TAMPERED",
                            def.version,
                            "Registered down_sql checksum mismatch for version '" + def.version + "'",
                            def.downChecksum,
                            actualDown));
                }
            }
        }

        var res = new MigValidateRes();
        res.base = base;
        res.valid = issues.isEmpty();
        res.state = hasDirty ? "DIRTY" : (issues.isEmpty() ? "HEALTHY" : "INVALID");
        res.checkedCount = defs.size();
        res.issues = issues;
        return res;
    }

    private static void enforceValidationOrThrow(
            String base,
            List<MigDefinitionInfo> defs,
            List<MigAppliedInfo> stateRows) throws MigException {
        var val = buildValidationResult(base, defs, stateRows);
        if (Boolean.TRUE.equals(val.valid)) {
            return;
        }
        var details = new ArrayList<String>();
        boolean dirty = false;
        for (var issue : val.issues) {
            if ("DIRTY_VERSION".equals(issue.code)) {
                dirty = true;
            }
            details.add(issue.code + " (" + issue.version + "): " + issue.message);
        }
        if (dirty) {
            throw new MigException(
                    409,
                    "DIRTY_STATE",
                    "Database base '" + base + "' is in DIRTY state; run /mig/repair before continuing",
                    base,
                    null,
                    null,
                    null,
                    true,
                    details,
                    null);
        }
        throw new MigException(
                409,
                "CHECKSUM_MISMATCH",
                "Migration integrity validation failed on base '" + base + "'",
                base,
                details);
    }

    private static String normalizePlanDirection(String raw, String base) throws MigException {
        if (raw == null || raw.isBlank()) {
            throw new MigException(400, "INVALID_DIRECTION",
                    "direction must be 'UPGRADE'/'UP' or 'DOWNGRADE'/'DOWN'", base);
        }
        var norm = raw.trim().toUpperCase(Locale.ROOT);
        if ("UP".equals(norm) || "UPGRADE".equals(norm)) {
            return "UPGRADE";
        }
        if ("DOWN".equals(norm) || "DOWNGRADE".equals(norm)) {
            return "DOWNGRADE";
        }
        throw new MigException(400, "INVALID_DIRECTION",
                "Invalid direction '" + raw + "'. Use 'UPGRADE' or 'DOWNGRADE'", base);
    }

    static BasedWays resolveBase(WayToRun wayToRun, String base) throws MigException {
        if (wayToRun == null || wayToRun.airWays == null || wayToRun.airWays.bases == null) {
            throw new MigException(500, "SERVER_MISCONFIGURED", "Server bases configuration is not available");
        }
        if (base == null || base.isBlank()) {
            throw new MigException(400, "MISSING_BASE", "You must provide a base name");
        }
        var basedWays = wayToRun.airWays.bases.getFromName(base);
        if (basedWays == null) {
            throw new MigException(404, "BASE_NOT_FOUND",
                    "Database base '" + base + "' not found in qin_sunset", base);
        }
        return basedWays;
    }

    private static String actorName(Authed authed) {
        if (authed != null && authed.getUserName() != null && !authed.getUserName().isBlank()) {
            return authed.getUserName();
        }
        return "system";
    }

    static boolean isInitialized(Connection conn, MigDialect dialect) throws SQLException {
        for (var tbl : dialect.allTableNames()) {
            if (!dialect.tableExists(conn, tbl)) {
                return false;
            }
        }
        return true;
    }

    static void requireInitialized(Connection conn, MigDialect dialect, String base)
            throws SQLException, MigException {
        if (!isInitialized(conn, dialect)) {
            throw new MigException(409, "SCHEMA_NOT_INITIALIZED",
                    "Migration schema is not initialized on base '" + base + "'. Call POST /mig/init first.",
                    base);
        }
    }

    private static void createTableIfMissing(
            Connection conn,
            MigDialect dialect,
            String tableName,
            String ddl,
            List<String> created,
            List<String> existing) throws SQLException {
        if (dialect.tableExists(conn, tableName)) {
            existing.add(tableName);
        } else {
            try (Statement stmt = conn.createStatement()) {
                stmt.execute(ddl);
            }
            created.add(tableName);
        }
    }

    private static MigDefinitionInfo loadDefinitionByVersion(Connection conn, String version, boolean includeSql)
            throws SQLException {
        try (PreparedStatement stmt = conn.prepareStatement(
                "SELECT version, name, description, author, transactional, reversible, destructive_up, destructive_down,"
                        + " up_sql, down_sql, up_checksum, down_checksum, registered_by, registered_at FROM "
                        + MigDialect.TABLE_DEFINITIONS + " WHERE version = ?")) {
            stmt.setString(1, version);
            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) {
                    return readDefinitionRow(rs, includeSql);
                }
                return null;
            }
        }
    }

    static List<MigDefinitionInfo> loadAllDefinitions(Connection conn, boolean includeSql) throws SQLException {
        var list = new ArrayList<MigDefinitionInfo>();
        try (PreparedStatement stmt = conn.prepareStatement(
                "SELECT version, name, description, author, transactional, reversible, destructive_up, destructive_down,"
                        + " up_sql, down_sql, up_checksum, down_checksum, registered_by, registered_at FROM "
                        + MigDialect.TABLE_DEFINITIONS + " ORDER BY version ASC");
             ResultSet rs = stmt.executeQuery()) {
            while (rs.next()) {
                list.add(readDefinitionRow(rs, includeSql));
            }
        }
        return list;
    }

    private static MigDefinitionInfo readDefinitionRow(ResultSet rs, boolean includeSql) throws SQLException {
        var info = new MigDefinitionInfo();
        info.version = rs.getString("version");
        info.name = rs.getString("name");
        info.description = getText(rs, "description");
        info.author = rs.getString("author");
        info.transactional = rs.getInt("transactional") != 0;
        info.reversible = rs.getInt("reversible") != 0;
        info.destructiveUp = rs.getInt("destructive_up") != 0;
        info.destructiveDown = rs.getInt("destructive_down") != 0;
        info.upChecksum = rs.getString("up_checksum");
        info.downChecksum = rs.getString("down_checksum");
        if (includeSql) {
            info.upSql = getText(rs, "up_sql");
            info.downSql = getText(rs, "down_sql");
        }
        info.registeredBy = rs.getString("registered_by");
        info.registeredAt = rs.getString("registered_at");
        return info;
    }

    static List<MigAppliedInfo> loadAllState(Connection conn) throws SQLException {
        var list = new ArrayList<MigAppliedInfo>();
        try (PreparedStatement stmt = conn.prepareStatement(
                "SELECT version, name, checksum, applied_order, execution_ms, applied_by, applied_at, status FROM "
                        + MigDialect.TABLE_STATE + " ORDER BY applied_order ASC");
             ResultSet rs = stmt.executeQuery()) {
            while (rs.next()) {
                var info = new MigAppliedInfo();
                info.version = rs.getString("version");
                info.name = rs.getString("name");
                info.checksum = rs.getString("checksum");
                info.appliedOrder = rs.getLong("applied_order");
                info.executionMs = rs.getInt("execution_ms");
                info.appliedBy = rs.getString("applied_by");
                info.appliedAt = rs.getString("applied_at");
                info.status = rs.getString("status");
                list.add(info);
            }
        }
        return list;
    }

    static List<MigLogEntry> loadAllLogs(Connection conn) throws SQLException {
        var list = new ArrayList<MigLogEntry>();
        try (PreparedStatement stmt = conn.prepareStatement(
                "SELECT id, run_id, version, direction, statement_order, sql_executed, sql_checksum,"
                        + " status, error_message, execution_ms, reason, executed_by, executed_at FROM "
                        + MigDialect.TABLE_LOG + " ORDER BY id ASC");
             ResultSet rs = stmt.executeQuery()) {
            while (rs.next()) {
                list.add(readLogRow(rs));
            }
        }
        return list;
    }

    private static MigLogEntry loadLastLog(Connection conn, MigDialect dialect) throws SQLException {
        var sql = new StringBuilder(
                "SELECT id, run_id, version, direction, statement_order, sql_executed, sql_checksum,"
                        + " status, error_message, execution_ms, reason, executed_by, executed_at FROM "
                        + MigDialect.TABLE_LOG + " ORDER BY id DESC");
        var params = new ArrayList<Object>();
        dialect.appendPagination(sql, params, 1, 0);
        try (PreparedStatement stmt = conn.prepareStatement(sql.toString())) {
            bindParams(stmt, params);
            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) {
                    return readLogRow(rs);
                }
                return null;
            }
        }
    }

    private static MigLogEntry readLogRow(ResultSet rs) throws SQLException {
        var entry = new MigLogEntry();
        entry.id = rs.getLong("id");
        entry.runId = rs.getString("run_id");
        entry.version = rs.getString("version");
        entry.direction = rs.getString("direction");
        int ord = rs.getInt("statement_order");
        entry.statementOrder = rs.wasNull() ? null : ord;
        entry.sqlExecuted = getText(rs, "sql_executed");
        entry.sqlChecksum = rs.getString("sql_checksum");
        entry.status = rs.getString("status");
        entry.errorMessage = getText(rs, "error_message");
        entry.executionMs = rs.getInt("execution_ms");
        entry.reason = getText(rs, "reason");
        entry.executedBy = rs.getString("executed_by");
        entry.executedAt = rs.getString("executed_at");
        return entry;
    }

    private static void insertState(
            Connection conn,
            String version,
            String name,
            String checksum,
            long appliedOrder,
            int executionMs,
            String appliedBy,
            String appliedAt,
            String status) throws SQLException {
        try (PreparedStatement stmt = conn.prepareStatement(
                "INSERT INTO " + MigDialect.TABLE_STATE
                        + " (version, name, checksum, applied_order, execution_ms, applied_by, applied_at, status)"
                        + " VALUES (?, ?, ?, ?, ?, ?, ?, ?)")) {
            stmt.setString(1, version);
            stmt.setString(2, name);
            stmt.setString(3, checksum);
            stmt.setLong(4, appliedOrder);
            stmt.setInt(5, executionMs);
            stmt.setString(6, appliedBy);
            stmt.setString(7, appliedAt);
            stmt.setString(8, status);
            stmt.executeUpdate();
        }
    }

    private static void updateStateStatus(Connection conn, String version, String status) throws SQLException {
        try (PreparedStatement stmt = conn.prepareStatement(
                "UPDATE " + MigDialect.TABLE_STATE + " SET status = ? WHERE version = ?")) {
            stmt.setString(1, status);
            stmt.setString(2, version);
            stmt.executeUpdate();
        }
    }

    private static void deleteState(Connection conn, String version) throws SQLException {
        try (PreparedStatement stmt = conn.prepareStatement(
                "DELETE FROM " + MigDialect.TABLE_STATE + " WHERE version = ?")) {
            stmt.setString(1, version);
            stmt.executeUpdate();
        }
    }

    private static void upsertDirtyStateQuietly(
            Connection conn,
            String version,
            String name,
            String checksum,
            long appliedOrder,
            int executionMs,
            String actor) {
        try {
            int updated;
            try (PreparedStatement upd = conn.prepareStatement(
                    "UPDATE " + MigDialect.TABLE_STATE + " SET status = 'DIRTY', execution_ms = ? WHERE version = ?")) {
                upd.setInt(1, executionMs);
                upd.setString(2, version);
                updated = upd.executeUpdate();
            }
            if (updated == 0) {
                insertState(conn, version, name, checksum, appliedOrder, executionMs, actor,
                        MigLockManager.nowUtc(), "DIRTY");
            }
        } catch (Throwable ignore) {
        }
    }

    private static void updateStateStatusQuietly(Connection conn, String version, String status) {
        try {
            updateStateStatus(conn, version, status);
        } catch (Throwable ignore) {
        }
    }

    static void insertLog(
            Connection conn,
            String runId,
            String version,
            String direction,
            Integer statementOrder,
            String sqlExecuted,
            String sqlChecksum,
            String status,
            String errorMessage,
            int executionMs,
            String reason,
            String executedBy,
            String executedAt) throws SQLException {
        try (PreparedStatement stmt = conn.prepareStatement(
                "INSERT INTO " + MigDialect.TABLE_LOG
                        + " (run_id, version, direction, statement_order, sql_executed, sql_checksum,"
                        + " status, error_message, execution_ms, reason, executed_by, executed_at)"
                        + " VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")) {
            stmt.setString(1, runId);
            stmt.setString(2, version);
            stmt.setString(3, direction);
            if (statementOrder != null) {
                stmt.setInt(4, statementOrder);
            } else {
                stmt.setNull(4, Types.INTEGER);
            }
            stmt.setString(5, sqlExecuted);
            stmt.setString(6, sqlChecksum);
            stmt.setString(7, status);
            stmt.setString(8, errorMessage);
            stmt.setInt(9, executionMs);
            stmt.setString(10, (reason != null && !reason.isBlank()) ? reason : null);
            stmt.setString(11, executedBy);
            stmt.setString(12, executedAt);
            stmt.executeUpdate();
        }
    }

    private static void insertLogQuietly(
            Connection conn,
            String runId,
            String version,
            String direction,
            Integer statementOrder,
            String sqlExecuted,
            String sqlChecksum,
            String status,
            String errorMessage,
            int executionMs,
            String reason,
            String executedBy) {
        try {
            insertLog(conn, runId, version, direction, statementOrder, sqlExecuted, sqlChecksum,
                    status, errorMessage, executionMs, reason, executedBy, MigLockManager.nowUtc());
        } catch (Throwable ignore) {
        }
    }

    private static Map<String, MigAppliedInfo> indexStateByVersion(List<MigAppliedInfo> rows) {
        var map = new LinkedHashMap<String, MigAppliedInfo>();
        for (var row : rows) {
            map.put(row.version, row);
        }
        return map;
    }

    private static Map<String, MigDefinitionInfo> indexDefinitionsByVersion(List<MigDefinitionInfo> defs) {
        var map = new LinkedHashMap<String, MigDefinitionInfo>();
        for (var def : defs) {
            map.put(def.version, def);
        }
        return map;
    }

    private static String currentVersionFromState(List<MigAppliedInfo> stateRows) {
        String current = null;
        for (var st : stateRows) {
            if ("APPLIED".equalsIgnoreCase(st.status)) {
                current = st.version;
            }
        }
        return current;
    }

    private static void appendWhereFilter(
            StringBuilder whereSql,
            List<Object> params,
            String column,
            String operator,
            String value) {
        if (value == null || value.isBlank()) {
            return;
        }
        whereSql.append(params.isEmpty() ? " WHERE " : " AND ")
                .append(column).append(' ').append(operator).append(" ?");
        params.add(value.trim());
    }

    private static void bindParams(PreparedStatement stmt, List<Object> params) throws SQLException {
        for (int i = 0; i < params.size(); i++) {
            Object val = params.get(i);
            int idx = i + 1;
            if (val instanceof Integer iv) {
                stmt.setInt(idx, iv);
            } else if (val instanceof Long lv) {
                stmt.setLong(idx, lv);
            } else if (val == null) {
                stmt.setNull(idx, Types.VARCHAR);
            } else {
                stmt.setString(idx, val.toString());
            }
        }
    }

    private static String getText(ResultSet rs, String col) throws SQLException {
        Object obj = rs.getObject(col);
        if (obj == null) {
            return null;
        }
        if (obj instanceof String s) {
            return s;
        }
        if (obj instanceof Clob clob) {
            long len = clob.length();
            if (len == 0) {
                return "";
            }
            return clob.getSubString(1, (int) Math.min(len, Integer.MAX_VALUE));
        }
        return obj.toString();
    }

    private static String rootErrorMessage(Throwable err) {
        Throwable cur = err;
        while (cur.getCause() != null && cur.getCause() != cur) {
            cur = cur.getCause();
        }
        var msg = cur.getMessage();
        if (msg == null || msg.isBlank()) {
            msg = err.getMessage();
        }
        return msg != null ? msg : cur.getClass().getName();
    }

    private static void rollbackQuietly(Connection conn) {
        if (conn != null) {
            try {
                conn.rollback();
            } catch (Throwable ignore) {
            }
        }
    }

    private static void resetAutoCommitQuietly(Connection conn) {
        if (conn != null) {
            try {
                if (!conn.getAutoCommit()) {
                    conn.setAutoCommit(true);
                }
            } catch (Throwable ignore) {
            }
        }
    }

    private record StmtExecRecord(int order, String sql, String checksum, int ms) {
    }

}
