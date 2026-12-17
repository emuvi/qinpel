package br.com.pointel.qin_sunset.mig;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.File;
import java.io.OutputStream;
import java.nio.file.Path;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import br.com.pointel.qin_sunset.core.AirWays;
import br.com.pointel.qin_sunset.core.Authed;
import br.com.pointel.qin_sunset.core.Groups;
import br.com.pointel.qin_sunset.core.Setup;
import br.com.pointel.qin_sunset.core.User;
import br.com.pointel.qin_sunset.core.Users;
import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.swap.MigBaselineReq;
import br.com.pointel.qin_sunset.swap.MigDowngradeReq;
import br.com.pointel.qin_sunset.swap.MigHistoryReq;
import br.com.pointel.qin_sunset.swap.MigPlanReq;
import br.com.pointel.qin_sunset.swap.MigRegisterReq;
import br.com.pointel.qin_sunset.swap.MigRepairReq;
import br.com.pointel.qin_sunset.swap.MigUnlockReq;
import br.com.pointel.qin_sunset.swap.MigUpgradeReq;
import br.com.pointel.qin_sunset.work.MigDialect;
import br.com.pointel.qin_sunset.work.MigEngine;
import br.com.pointel.qin_sunset.work.MigException;
import br.com.pointel.qin_sunset.work.MigLockManager;
import br.com.pointel.wiz_jarch.data.Based;
import br.com.pointel.wiz_jarch.data.BasedLink;
import br.com.pointel.wiz_jarch.data.BasedWays;
import br.com.pointel.wiz_jarch.data.Bases;

public class MigEngineTest {

    public static final OutputStream NULL_DERBY_STREAM = OutputStream.nullOutputStream();

    @TempDir
    Path tempDir;

    private WayToRun newWayToRun(BasedWays... baseConfigs) throws Exception {
        var setup = new Setup();
        setup.serverFolder = tempDir.toString();
        setup.servesBas = true;
        setup.servesMig = true;
        setup.fixNullsAndEnvs();

        var bases = new Bases();
        for (var cfg : baseConfigs) {
            bases.add(cfg);
        }

        var airWays = new AirWays(
                setup, tempDir.resolve("setup.json").toFile(),
                bases, tempDir.resolve("bases.json").toFile(),
                new Users(), tempDir.resolve("users.json").toFile(),
                new Groups(), tempDir.resolve("groups.json").toFile());
        return new WayToRun(airWays);
    }

    private Authed masterUser(WayToRun wayToRun) throws Exception {
        var user = new User();
        user.name = "root";
        user.pass = "secret";
        user.home = tempDir.resolve("home_root").toString();
        user.master = true;
        user.fixNulls();
        return new Authed(user, null, wayToRun);
    }

    private BasedWays sqliteBase(String name) {
        String dbPath = tempDir.resolve(name + ".sdb").toAbsolutePath().toString();
        var link = new BasedLink(name, Based.SQLiteLocal, dbPath);
        return new BasedWays(link, 0, 0, 5);
    }

    private BasedWays hsqlBase(String name) {
        String memName = "mem_" + UUID.randomUUID().toString().replace("-", "");
        var link = new BasedLink(name, Based.HSQLDBMemory, null, null, memName);
        return new BasedWays(link, 1, 5, 5);
    }

    private MigRegisterReq reg(String base, String version, String name, String upSql, String downSql) {
        var req = new MigRegisterReq();
        req.base = base;
        req.version = version;
        req.name = name;
        req.upSql = upSql;
        req.downSql = downSql;
        return req;
    }

    @Test
    void initIsIdempotentAndStatusReflectsInitialization() throws Exception {
        var way = newWayToRun(sqliteBase("main_db"));
        var actor = masterUser(way);
        var engine = new MigEngine();

        var before = engine.status(way, "main_db");
        assertFalse(before.initialized);
        assertEquals("NOT_INITIALIZED", before.state);
        assertEquals("SQLITE", before.dialect);

        var init1 = engine.init(way, actor, "main_db");
        assertTrue(init1.initialized);
        assertEquals(4, init1.createdTables.size());
        assertTrue(init1.createdTables.contains("qinpel_mig_definitions"));
        assertTrue(init1.createdTables.contains("qinpel_mig_state"));
        assertTrue(init1.createdTables.contains("qinpel_mig_log"));
        assertTrue(init1.createdTables.contains("qinpel_mig_lock"));
        assertTrue(init1.existingTables.isEmpty());

        var init2 = engine.init(way, actor, "main_db");
        assertTrue(init2.createdTables.isEmpty());
        assertEquals(4, init2.existingTables.size());

        var after = engine.status(way, "main_db");
        assertTrue(after.initialized);
        assertEquals("HEALTHY", after.state);
        assertEquals(0, after.appliedCount);
        assertNotNull(after.lastLog);
        assertEquals("INIT", after.lastLog.direction);
    }

    @Test
    void registerEnforcesIdempotencyConflictAndReversibilityContracts() throws Exception {
        var way = newWayToRun(sqliteBase("reg_db"));
        var actor = masterUser(way);
        var engine = new MigEngine();
        engine.init(way, actor, "reg_db");

        var r1 = engine.register(way, actor, reg("reg_db", "001", "create_users",
                "CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT NOT NULL);\n",
                "DROP TABLE users;\n"));
        assertFalse(r1.alreadyExisted);
        assertTrue(r1.reversible);
        assertFalse(r1.destructiveUp);
        assertTrue(r1.destructiveDown);
        assertTrue(r1.detectedRisks.contains("DROP_TABLE"));

        var r1Repeat = engine.register(way, actor, reg("reg_db", "001", "create_users",
                "CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT NOT NULL);\r\n",
                "DROP TABLE users;\r\n"));
        assertTrue(r1Repeat.alreadyExisted);
        assertEquals(r1.upChecksum, r1Repeat.upChecksum);

        var conflict = assertThrows(MigException.class, () -> engine.register(way, actor,
                reg("reg_db", "001", "create_users",
                        "CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT);",
                        "DROP TABLE users;")));
        assertEquals(409, conflict.httpStatus);
        assertEquals("DEFINITION_CONFLICT", conflict.errorCode);

        var badRev = reg("reg_db", "002", "irreversible_without_down",
                "CREATE TABLE cfg (k TEXT PRIMARY KEY);", null);
        badRev.reversible = true;
        var invalidRev = assertThrows(MigException.class, () -> engine.register(way, actor, badRev));
        assertEquals(400, invalidRev.httpStatus);

        var irrev = reg("reg_db", "002", "seed_cfg",
                "CREATE TABLE cfg (k TEXT PRIMARY KEY);", null);
        var r2 = engine.register(way, actor, irrev);
        assertFalse(r2.reversible);
        assertNull(r2.downChecksum);
    }

    @Test
    void fullUpgradePlanDowngradeValidateAndHistoryFlowOnSqlite() throws Exception {
        var way = newWayToRun(sqliteBase("flow_db"));
        var actor = masterUser(way);
        var engine = new MigEngine();
        engine.init(way, actor, "flow_db");

        engine.register(way, actor, reg("flow_db", "001", "create_users",
                "CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT NOT NULL);",
                "DROP TABLE users;"));
        engine.register(way, actor, reg("flow_db", "002", "create_orders",
                "CREATE TABLE orders (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL);"
                        + "CREATE INDEX idx_orders_user ON orders (user_id);",
                "DROP INDEX idx_orders_user; DROP TABLE orders;"));

        var planUp = engine.plan(way, new MigPlanReq("flow_db", "UPGRADE", "002", null));
        assertTrue(planUp.canExecute);
        assertEquals(2, planUp.items.size());
        assertEquals("002", planUp.toVersion);

        // Verify dry-run did not mutate tables
        try (var conn = way.stores.getLink("flow_db")) {
            assertFalse(MigDialect.SQLITE.tableExists(conn, "users"));
        }

        // Partial upgrade to 001
        var up1Req = new MigUpgradeReq();
        up1Req.base = "flow_db";
        up1Req.toVersion = "001";
        var up1 = engine.upgrade(way, actor, up1Req);
        assertEquals(List.of("001"), up1.versions);
        assertEquals("001", up1.toVersion);

        // Upgrade remaining to latest
        var up2Req = new MigUpgradeReq();
        up2Req.base = "flow_db";
        up2Req.toVersion = "latest";
        var up2 = engine.upgrade(way, actor, up2Req);
        assertEquals(List.of("002"), up2.versions);
        assertEquals("002", up2.toVersion);

        try (var conn = way.stores.getLink("flow_db")) {
            assertTrue(MigDialect.SQLITE.tableExists(conn, "users"));
            assertTrue(MigDialect.SQLITE.tableExists(conn, "orders"));
        }

        var valOk = engine.validate(way, "flow_db");
        assertTrue(valOk.valid);
        assertEquals("HEALTHY", valOk.state);

        // Invalid downgrade target combinations rejected with 400
        var dgBoth = new MigDowngradeReq();
        dgBoth.base = "flow_db";
        dgBoth.steps = 1;
        dgBoth.toVersion = "001";
        assertEquals(400, assertThrows(MigException.class, () -> engine.downgrade(way, actor, dgBoth)).httpStatus);

        var dgNeither = new MigDowngradeReq();
        dgNeither.base = "flow_db";
        assertEquals(400, assertThrows(MigException.class, () -> engine.downgrade(way, actor, dgNeither)).httpStatus);

        // Destructive downgrade blocked without confirmDestructive=true
        var dgUnconfirmed = new MigDowngradeReq();
        dgUnconfirmed.base = "flow_db";
        dgUnconfirmed.steps = 1;
        dgUnconfirmed.confirmDestructive = false;
        var blocked = assertThrows(MigException.class, () -> engine.downgrade(way, actor, dgUnconfirmed));
        assertEquals(422, blocked.httpStatus);
        assertEquals("DESTRUCTIVE_NOT_CONFIRMED", blocked.errorCode);

        // Downgrade 1 step with confirmDestructive=true
        var dgConfirmed = new MigDowngradeReq();
        dgConfirmed.base = "flow_db";
        dgConfirmed.steps = 1;
        dgConfirmed.confirmDestructive = true;
        dgConfirmed.reason = "rollback orders";
        var dgRes = engine.downgrade(way, actor, dgConfirmed);
        assertEquals(List.of("002"), dgRes.versions);
        assertEquals("001", dgRes.toVersion);

        try (var conn = way.stores.getLink("flow_db")) {
            assertTrue(MigDialect.SQLITE.tableExists(conn, "users"));
            assertFalse(MigDialect.SQLITE.tableExists(conn, "orders"));
        }

        // Status reflects 001 applied and 002 pending again
        var status = engine.status(way, "flow_db");
        assertEquals("001", status.currentVersion);
        assertEquals(1, status.appliedCount);
        assertEquals(1, status.pendingCount);

        // History preserves all UP and DOWN executions
        var histDown = new MigHistoryReq();
        histDown.base = "flow_db";
        histDown.version = "002";
        histDown.direction = "DOWN";
        var histDownRes = engine.history(way, histDown);
        assertEquals(2L, histDownRes.total);
        assertEquals(2, histDownRes.items.size());

        // Pagination check
        var histPage = new MigHistoryReq();
        histPage.base = "flow_db";
        histPage.limit = 2;
        histPage.offset = 1;
        var histPageRes = engine.history(way, histPage);
        assertTrue(histPageRes.total >= 5L);
        assertEquals(2, histPageRes.items.size());

        // Downgrade toVersion = "001" from "002" (first re-apply 002)
        var upRe = new MigUpgradeReq();
        upRe.base = "flow_db";
        upRe.toVersion = "002";
        engine.upgrade(way, actor, upRe);

        var dgToVer = new MigDowngradeReq();
        dgToVer.base = "flow_db";
        dgToVer.toVersion = "001";
        dgToVer.confirmDestructive = true;
        var dgToVerRes = engine.downgrade(way, actor, dgToVer);
        assertEquals(List.of("002"), dgToVerRes.versions);
        assertEquals("001", dgToVerRes.toVersion);

        // Irreversible migration blocks downgrade
        engine.register(way, actor, reg("flow_db", "003", "non_rev",
                "CREATE TABLE permanent_data (id INT);", null));
        var up3 = new MigUpgradeReq();
        up3.base = "flow_db";
        up3.toVersion = "003";
        engine.upgrade(way, actor, up3);

        var dgIrrev = new MigDowngradeReq();
        dgIrrev.base = "flow_db";
        dgIrrev.steps = 1;
        dgIrrev.confirmDestructive = true;
        var errIrrev = assertThrows(MigException.class, () -> engine.downgrade(way, actor, dgIrrev));
        assertEquals(422, errIrrev.httpStatus);
        assertEquals("NOT_REVERSIBLE", errIrrev.errorCode);
    }

    @Test
    void derbyDialectInitRegisterUpgradeHistoryAndDowngrade() throws Exception {
        String prevDerbyField = System.getProperty("derby.stream.error.field");
        System.setProperty("derby.stream.error.field", MigEngineTest.class.getName() + ".NULL_DERBY_STREAM");
        String derbyPath = tempDir.resolve("derby_db").toAbsolutePath().toString().replace('\\', '/');
        var derbyCfg = new BasedWays(new BasedLink("derby_db", Based.DerbyInner, derbyPath), 0, 0, 4);
        var way = newWayToRun(derbyCfg);
        var actor = masterUser(way);
        var engine = new MigEngine();

        try {
            var initRes = engine.init(way, actor, "derby_db");
            assertEquals("DERBY", initRes.dialect);
            assertEquals(4, initRes.createdTables.size());
            assertTrue(engine.init(way, actor, "derby_db").createdTables.isEmpty());

            engine.register(way, actor, reg("derby_db", "001", "create_ledger",
                    "CREATE TABLE ledger (id INTEGER PRIMARY KEY, note VARCHAR(100) NOT NULL)",
                    "DROP TABLE ledger"));
            var upReq = new MigUpgradeReq();
            upReq.base = "derby_db";
            var upRes = engine.upgrade(way, actor, upReq);
            assertEquals(List.of("001"), upRes.versions);

            var histReq = new MigHistoryReq();
            histReq.base = "derby_db";
            histReq.limit = 10;
            histReq.offset = 0;
            var hist = engine.history(way, histReq);
            assertEquals(3L, hist.total);
            assertEquals(3, hist.items.size());

            var dgReq = new MigDowngradeReq();
            dgReq.base = "derby_db";
            dgReq.steps = 1;
            dgReq.confirmDestructive = true;
            var dgRes = engine.downgrade(way, actor, dgReq);
            assertEquals(List.of("001"), dgRes.versions);
        } finally {
            try {
                DriverManager.getConnection("jdbc:derby:" + derbyPath + ";shutdown=true");
            } catch (SQLException ignore) {
            }
            if (prevDerbyField == null) {
                System.clearProperty("derby.stream.error.field");
            } else {
                System.setProperty("derby.stream.error.field", prevDerbyField);
            }
        }
    }

    @Test
    void transactionalFailureRollsBackAndLogsFailedAndRolledBackEntries() throws Exception {
        var way = newWayToRun(sqliteBase("tx_fail_db"));
        var actor = masterUser(way);
        var engine = new MigEngine();
        engine.init(way, actor, "tx_fail_db");

        engine.register(way, actor, reg("tx_fail_db", "001", "broken_tx",
                "CREATE TABLE should_rollback (id INT PRIMARY KEY); INVALID SQL SYNTAX HERE;",
                "DROP TABLE should_rollback;"));

        var up = new MigUpgradeReq();
        up.base = "tx_fail_db";
        var err = assertThrows(MigException.class, () -> engine.upgrade(way, actor, up));
        assertEquals(500, err.httpStatus);
        assertEquals("EXECUTION_FAILED", err.errorCode);
        assertEquals("001", err.failedVersion);
        assertEquals(2, err.statementOrder);
        assertEquals(Boolean.FALSE, err.dirty);
        assertNotNull(err.runId);

        // Table must NOT exist due to rollback
        try (var conn = way.stores.getLink("tx_fail_db")) {
            assertFalse(MigDialect.SQLITE.tableExists(conn, "should_rollback"));
        }

        var status = engine.status(way, "tx_fail_db");
        assertEquals("HEALTHY", status.state);
        assertEquals(0, status.appliedCount);
        assertEquals(1, status.pendingCount);

        var hReq = new MigHistoryReq();
        hReq.base = "tx_fail_db";
        hReq.runId = err.runId;
        var hist = engine.history(way, hReq);
        assertEquals(2L, hist.total);
        assertTrue(hist.items.stream().anyMatch(e -> "FAILED".equals(e.status) && e.statementOrder == 2));
        assertTrue(hist.items.stream().anyMatch(e -> "ROLLED_BACK".equals(e.status) && e.statementOrder == 1));
    }

    @Test
    void validateDetectsTamperedDefinitionAndBlocksUpgrade() throws Exception {
        var way = newWayToRun(sqliteBase("tamper_db"));
        var actor = masterUser(way);
        var engine = new MigEngine();
        engine.init(way, actor, "tamper_db");

        engine.register(way, actor, reg("tamper_db", "001", "v1",
                "CREATE TABLE items (id INT PRIMARY KEY);", "DROP TABLE items;"));
        var up = new MigUpgradeReq();
        up.base = "tamper_db";
        engine.upgrade(way, actor, up);

        // Tamper directly in DB
        try (var conn = way.stores.getLink("tamper_db");
             PreparedStatement ps = conn.prepareStatement(
                     "UPDATE qinpel_mig_definitions SET up_sql = ? WHERE version = '001'")) {
            ps.setString(1, "CREATE TABLE items (id INT PRIMARY KEY, hacked INT);");
            ps.executeUpdate();
        }

        var val = engine.validate(way, "tamper_db");
        assertFalse(val.valid);
        assertTrue(val.issues.stream().anyMatch(i -> "DEFINITION_TAMPERED".equals(i.code)));

        engine.register(way, actor, reg("tamper_db", "002", "v2",
                "CREATE TABLE extra (id INT PRIMARY KEY);", "DROP TABLE extra;"));
        var up2 = new MigUpgradeReq();
        up2.base = "tamper_db";
        var blocked = assertThrows(MigException.class, () -> engine.upgrade(way, actor, up2));
        assertEquals(409, blocked.httpStatus);
        assertEquals("CHECKSUM_MISMATCH", blocked.errorCode);
    }

    @Test
    void baselineMarksLegacyDatabaseWithoutRunningDdl() throws Exception {
        var way = newWayToRun(sqliteBase("legacy_db"));
        var actor = masterUser(way);
        var engine = new MigEngine();
        engine.init(way, actor, "legacy_db");

        engine.register(way, actor, reg("legacy_db", "001", "legacy_init",
                "CREATE TABLE legacy_tbl (id INT PRIMARY KEY);", "DROP TABLE legacy_tbl;"));
        engine.register(way, actor, reg("legacy_db", "002", "new_tbl",
                "CREATE TABLE future_tbl (id INT PRIMARY KEY);", "DROP TABLE future_tbl;"));

        var baseRes = engine.baseline(way, actor, new MigBaselineReq("legacy_db", "001", "existing prod DB"));
        assertEquals("BASELINE", baseRes.direction);
        assertEquals(List.of("001"), baseRes.versions);

        // Verify DDL for 001 was NOT executed
        try (var conn = way.stores.getLink("legacy_db")) {
            assertFalse(MigDialect.SQLITE.tableExists(conn, "legacy_tbl"));
        }

        // Second baseline rejected with 409
        var again = assertThrows(MigException.class, () ->
                engine.baseline(way, actor, new MigBaselineReq("legacy_db", "002", "retry")));
        assertEquals(409, again.httpStatus);
        assertEquals("BASELINE_NOT_ALLOWED", again.errorCode);
    }

    @Test
    void nonTransactionalFailureInHsqldbMarksDirtyAndRepairRestoresHealthy() throws Exception {
        var way = newWayToRun(hsqlBase("hsql_db"));
        var actor = masterUser(way);
        var engine = new MigEngine();
        engine.init(way, actor, "hsql_db");

        engine.register(way, actor, reg("hsql_db", "001", "partial_fail",
                "CREATE TABLE kept_table (id INTEGER PRIMARY KEY); THIS_IS_BAD_SQL;",
                "DROP TABLE kept_table;"));
        engine.register(way, actor, reg("hsql_db", "002", "next_mig",
                "CREATE TABLE next_table (id INTEGER PRIMARY KEY);",
                "DROP TABLE next_table;"));

        var up = new MigUpgradeReq();
        up.base = "hsql_db";
        var err = assertThrows(MigException.class, () -> engine.upgrade(way, actor, up));
        assertEquals(500, err.httpStatus);
        assertEquals(Boolean.TRUE, err.dirty);
        assertEquals("001", err.failedVersion);
        assertEquals(2, err.statementOrder);

        var dirtyStatus = engine.status(way, "hsql_db");
        assertEquals("DIRTY", dirtyStatus.state);
        assertEquals(1, dirtyStatus.dirtyCount);

        // Subsequent upgrades blocked with 409 DIRTY_STATE
        var blocked = assertThrows(MigException.class, () -> engine.upgrade(way, actor, up));
        assertEquals(409, blocked.httpStatus);
        assertEquals("DIRTY_STATE", blocked.errorCode);

        // Repair with MARK_APPLIED restores HEALTHY and allows 002
        var repRes = engine.repair(way, actor, new MigRepairReq(
                "hsql_db", "001", "MARK_APPLIED", "Fixed missing part manually"));
        assertEquals("REPAIR", repRes.direction);
        assertEquals("SUCCEEDED", repRes.status);

        assertEquals("HEALTHY", engine.status(way, "hsql_db").state);

        var upAfter = engine.upgrade(way, actor, up);
        assertEquals(List.of("002"), upAfter.versions);

        // Now test repair REMOVE on a second partial failure
        engine.register(way, actor, reg("hsql_db", "003", "partial_fail_remove",
                "CREATE TABLE temp_kept (id INTEGER PRIMARY KEY); INVALID_SQL_STMT;",
                "DROP TABLE temp_kept;"));
        assertThrows(MigException.class, () -> engine.upgrade(way, actor, up));
        assertEquals("DIRTY", engine.status(way, "hsql_db").state);

        var remRes = engine.repair(way, actor, new MigRepairReq(
                "hsql_db", "003", "REMOVE", "Rolled back partial table manually"));
        assertEquals("REPAIR", remRes.direction);
        var afterRemove = engine.status(way, "hsql_db");
        assertEquals("HEALTHY", afterRemove.state);
        assertEquals(1, afterRemove.pendingCount);
        assertEquals("003", afterRemove.pending.get(0).version);
    }

    @Test
    void lockingBlocksActiveLeaseCleansExpiredLeaseAndForceUnlocks() throws Exception {
        var way = newWayToRun(sqliteBase("lock_db"));
        var actor = masterUser(way);
        var engine = new MigEngine();
        engine.init(way, actor, "lock_db");

        engine.register(way, actor, reg("lock_db", "001", "v1",
                "CREATE TABLE t1 (id INT PRIMARY KEY);", "DROP TABLE t1;"));

        // Insert active non-expired lease
        try (var conn = way.stores.getLink("lock_db");
             PreparedStatement ps = conn.prepareStatement(
                     "INSERT INTO qinpel_mig_lock (lock_key, owner_token, run_id, acquired_by, acquired_at, expires_at)"
                             + " VALUES ('MIGRATION_LOCK', ?, ?, 'other-runner', ?, ?)")) {
            ps.setString(1, UUID.randomUUID().toString());
            ps.setString(2, UUID.randomUUID().toString());
            ps.setString(3, MigLockManager.nowUtc());
            ps.setString(4, MigLockManager.utcPlusSeconds(120));
            ps.executeUpdate();
        }

        var up = new MigUpgradeReq();
        up.base = "lock_db";
        var conflict = assertThrows(MigException.class, () -> engine.upgrade(way, actor, up));
        assertEquals(409, conflict.httpStatus);
        assertEquals("LOCK_CONFLICT", conflict.errorCode);

        // Unlock without force=true refuses active lock
        var unlockNoForce = assertThrows(MigException.class, () ->
                engine.unlock(way, actor, new MigUnlockReq("lock_db", false, "try soft unlock")));
        assertEquals(409, unlockNoForce.httpStatus);
        assertEquals("LOCK_ACTIVE", unlockNoForce.errorCode);

        // Force unlock clears it and logs UNLOCK
        var unlocked = engine.unlock(way, actor, new MigUnlockReq("lock_db", true, "clear stuck lock"));
        assertTrue(unlocked.unlocked);
        assertNotNull(unlocked.previousLock);

        // Now insert an expired lease and verify upgrade cleans it up automatically
        try (var conn = way.stores.getLink("lock_db");
             PreparedStatement ps = conn.prepareStatement(
                     "INSERT INTO qinpel_mig_lock (lock_key, owner_token, run_id, acquired_by, acquired_at, expires_at)"
                             + " VALUES ('MIGRATION_LOCK', ?, ?, 'crashed-runner', '2020-01-01T00:00:00.000Z', '2020-01-01T00:05:00.000Z')")) {
            ps.setString(1, UUID.randomUUID().toString());
            ps.setString(2, UUID.randomUUID().toString());
            ps.executeUpdate();
        }

        var upRes = engine.upgrade(way, actor, up);
        assertEquals(List.of("001"), upRes.versions);

        var hReq = new MigHistoryReq();
        hReq.base = "lock_db";
        hReq.direction = "UNLOCK";
        assertEquals(1L, engine.history(way, hReq).total);
    }

    @Test
    void multipleBasesStayIsolated() throws Exception {
        var way = newWayToRun(sqliteBase("base_a"), sqliteBase("base_b"));
        var actor = masterUser(way);
        var engine = new MigEngine();

        engine.init(way, actor, "base_a");
        engine.init(way, actor, "base_b");

        engine.register(way, actor, reg("base_a", "001", "table_a",
                "CREATE TABLE only_in_a (id INT PRIMARY KEY);", "DROP TABLE only_in_a;"));
        var upA = new MigUpgradeReq();
        upA.base = "base_a";
        engine.upgrade(way, actor, upA);

        var statusA = engine.status(way, "base_a");
        var statusB = engine.status(way, "base_b");

        assertEquals(1, statusA.appliedCount);
        assertEquals("001", statusA.currentVersion);
        assertEquals(0, statusB.appliedCount);
        assertNull(statusB.currentVersion);

        try (var connB = way.stores.getLink("base_b")) {
            assertFalse(MigDialect.SQLITE.tableExists(connB, "only_in_a"));
        }
    }

}
