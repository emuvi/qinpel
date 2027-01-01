package br.com.pointel.qin_sunset.mig;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.DriverManager;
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
import br.com.pointel.qin_sunset.ords.OrdersMig;
import br.com.pointel.qin_sunset.swap.MigDowngradeReq;
import br.com.pointel.qin_sunset.swap.MigExportDefinitionMeta;
import br.com.pointel.qin_sunset.swap.MigExportManifest;
import br.com.pointel.qin_sunset.swap.MigExportState;
import br.com.pointel.qin_sunset.swap.MigRegisterReq;
import br.com.pointel.qin_sunset.swap.MigRepairReq;
import br.com.pointel.qin_sunset.swap.MigUpgradeReq;
import br.com.pointel.qin_sunset.work.MigEngine;
import br.com.pointel.qin_sunset.work.MigException;
import br.com.pointel.wiz_jarch.data.Based;
import br.com.pointel.wiz_jarch.data.BasedLink;
import br.com.pointel.wiz_jarch.data.BasedWays;
import br.com.pointel.wiz_jarch.data.Bases;

public class MigExporterTest {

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

    private MigRegisterReq reg(String base, String version, String name, String upSql, String downSql) {
        var req = new MigRegisterReq();
        req.base = base;
        req.version = version;
        req.name = name;
        req.upSql = upSql;
        req.downSql = downSql;
        return req;
    }

    private MigUpgradeReq up(String base, String toVersion) {
        var req = new MigUpgradeReq();
        req.base = base;
        req.toVersion = toVersion;
        return req;
    }

    @Test
    void sqliteExportsFullLifecycleIncrementallyAndPreservesUnrelatedFiles() throws Exception {
        var dbPath = tempDir.resolve("mig_export.sdb").toAbsolutePath().toString();
        var way = newWayToRun(new BasedWays(new BasedLink("sqlite_mig", Based.SQLiteLocal, dbPath), 0, 0, 5));
        var actor = masterUser(way);
        var engine = new MigEngine();
        var exportDir = tempDir.resolve("exported_mig");

        engine.init(way, actor, "sqlite_mig");
        engine.register(way, actor, reg("sqlite_mig", "001", "create_users",
                "CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT NOT NULL);",
                "DROP TABLE users;"));
        engine.register(way, actor, reg("sqlite_mig", "002", "create_audit",
                "CREATE TABLE audit_log (id INTEGER PRIMARY KEY, msg TEXT);",
                null));
        engine.upgrade(way, actor, up("sqlite_mig", "latest"));

        var dg = new MigDowngradeReq();
        dg.base = "sqlite_mig";
        dg.steps = 1;
        dg.confirmDestructive = true;
        dg.reason = "verify downgrade log";
        // First revert 002 fails? No, 002 is non-reversible, so register 003 reversible to downgrade
        engine.register(way, actor, reg("sqlite_mig", "003", "create_notes",
                "CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT);",
                "DROP TABLE notes;"));
        engine.upgrade(way, actor, up("sqlite_mig", "latest"));
        engine.downgrade(way, actor, dg);
        engine.upgrade(way, actor, up("sqlite_mig", "latest"));

        // Export 1
        var res1 = OrdersMig.export(way, "sqlite_mig", exportDir);
        assertEquals("sqlite_mig", res1.base);
        assertEquals("SQLITE", res1.dialect);
        assertEquals("HEALTHY", res1.state);
        assertEquals("003", res1.currentVersion);
        assertEquals(3, res1.definitionsCount);
        assertEquals(3, res1.appliedCount);
        assertEquals(0, res1.pendingCount);
        assertEquals(0, res1.dirtyCount);
        assertTrue(res1.runsCount >= 5);
        assertTrue(res1.updatedFiles.isEmpty());
        assertTrue(res1.unchangedFiles.isEmpty());
        assertTrue(res1.removedFiles.isEmpty());

        assertTrue(Files.isRegularFile(exportDir.resolve("manifest.json")));
        assertTrue(Files.isRegularFile(exportDir.resolve("state.json")));
        assertTrue(Files.isRegularFile(exportDir.resolve("definitions/001__create_users/meta.json")));
        assertTrue(Files.isRegularFile(exportDir.resolve("definitions/001__create_users/up.sql")));
        assertTrue(Files.isRegularFile(exportDir.resolve("definitions/001__create_users/down.sql")));
        assertTrue(Files.isRegularFile(exportDir.resolve("definitions/002__create_audit/meta.json")));
        assertTrue(Files.isRegularFile(exportDir.resolve("definitions/002__create_audit/up.sql")));
        assertFalse(Files.exists(exportDir.resolve("definitions/002__create_audit/down.sql")));
        assertTrue(Files.isRegularFile(exportDir.resolve("definitions/003__create_notes/down.sql")));
        assertTrue(Files.isRegularFile(exportDir.resolve("history/log.jsonl")));

        var state = MigExportState.fromChars(
                Files.readString(exportDir.resolve("state.json"), StandardCharsets.UTF_8));
        assertEquals("HEALTHY", state.state);
        assertEquals(3, state.appliedCount);
        assertEquals(0, state.pendingCount);

        var meta001 = MigExportDefinitionMeta.fromChars(
                Files.readString(exportDir.resolve("definitions/001__create_users/meta.json"), StandardCharsets.UTF_8));
        assertEquals("001", meta001.version);
        assertTrue(meta001.reversible);
        assertNotNull(meta001.downFile);
        assertNotNull(meta001.appliedState);

        var meta002 = MigExportDefinitionMeta.fromChars(
                Files.readString(exportDir.resolve("definitions/002__create_audit/meta.json"), StandardCharsets.UTF_8));
        assertFalse(meta002.reversible);
        assertNull(meta002.downFile);

        var jsonlLines = Files.readAllLines(exportDir.resolve("history/log.jsonl"), StandardCharsets.UTF_8)
                .stream().filter(l -> !l.isBlank()).toList();
        assertEquals(res1.logCount.intValue(), jsonlLines.size());

        try (var stream = Files.list(exportDir.resolve("history/runs"))) {
            assertEquals(res1.runsCount.longValue(), stream.count());
        }

        var manifest = MigExportManifest.fromChars(
                Files.readString(exportDir.resolve("manifest.json"), StandardCharsets.UTF_8));
        assertEquals(1, manifest.formatVersion);
        assertEquals(res1.files.size(), manifest.files.size());

        // Export 2 unchanged -> all unchanged
        var res2 = OrdersMig.export(way, "sqlite_mig", exportDir);
        assertTrue(res2.createdFiles.isEmpty());
        assertTrue(res2.updatedFiles.isEmpty());
        assertTrue(res2.removedFiles.isEmpty());
        assertEquals(res1.files.size(), res2.unchangedFiles.size());

        // Place unrelated files that must be preserved (e.g., actual/ structure export)
        var keepActual = exportDir.resolve("actual/07_tables/keep.sql");
        Files.createDirectories(keepActual.getParent());
        Files.writeString(keepActual, "SELECT 1;\n", StandardCharsets.UTF_8);
        var keepNotes = exportDir.resolve("notes.txt");
        Files.writeString(keepNotes, "do not delete", StandardCharsets.UTF_8);

        // Register & apply 004 -> re-export incrementally
        engine.register(way, actor, reg("sqlite_mig", "004", "create_tags",
                "CREATE TABLE tags (id INTEGER PRIMARY KEY, label TEXT);",
                "DROP TABLE tags;"));
        engine.upgrade(way, actor, up("sqlite_mig", "latest"));

        var res3 = OrdersMig.export(way, "sqlite_mig", exportDir);
        assertTrue(res3.createdFiles.contains("definitions/004__create_tags/meta.json"));
        assertTrue(res3.createdFiles.contains("definitions/004__create_tags/up.sql"));
        assertTrue(res3.createdFiles.contains("definitions/004__create_tags/down.sql"));
        assertEquals(4, res3.createdFiles.size()); // 3 def files + 1 new run file
        assertEquals(List.of("state.json", "history/log.jsonl"), res3.updatedFiles);
        assertTrue(res3.unchangedFiles.contains("definitions/001__create_users/up.sql"));
        assertTrue(res3.removedFiles.isEmpty());
        assertTrue(Files.isRegularFile(keepActual));
        assertTrue(Files.isRegularFile(keepNotes));
    }

    @Test
    void hsqldbExportsDirtyStateAndUpdatesAfterRepair() throws Exception {
        String memName = "migexp_" + UUID.randomUUID().toString().replace("-", "");
        var way = newWayToRun(new BasedWays(new BasedLink("hsql_mig", Based.HSQLDBMemory, null, null, memName), 1, 5, 5));
        var actor = masterUser(way);
        var engine = new MigEngine();
        var exportDir = tempDir.resolve("exported_hsql");

        engine.init(way, actor, "hsql_mig");
        engine.register(way, actor, reg("hsql_mig", "001", "partial_fail",
                "CREATE TABLE t_ok (id INTEGER PRIMARY KEY); INVALID SQL STATEMENT;",
                "DROP TABLE t_ok;"));

        assertThrows(MigException.class, () -> engine.upgrade(way, actor, up("hsql_mig", "latest")));

        var dirtyRes = OrdersMig.export(way, "hsql_mig", exportDir);
        assertEquals("DIRTY", dirtyRes.state);
        assertEquals(1, dirtyRes.dirtyCount);
        var dirtyState = MigExportState.fromChars(
                Files.readString(exportDir.resolve("state.json"), StandardCharsets.UTF_8));
        assertEquals("DIRTY", dirtyState.state);
        assertEquals(1, dirtyState.dirty.size());

        var repair = new MigRepairReq();
        repair.base = "hsql_mig";
        repair.version = "001";
        repair.action = "REMOVE";
        repair.reason = "cleaned up partial DDL";
        engine.repair(way, actor, repair);

        var healthyRes = OrdersMig.export(way, "hsql_mig", exportDir);
        assertEquals("HEALTHY", healthyRes.state);
        assertEquals(0, healthyRes.dirtyCount);
        assertEquals(1, healthyRes.pendingCount);
        assertTrue(healthyRes.updatedFiles.contains("state.json"));
        assertTrue(healthyRes.updatedFiles.contains("history/log.jsonl"));
        assertEquals(1, healthyRes.createdFiles.size());
        assertTrue(healthyRes.createdFiles.get(0).contains("REPAIR"));
    }

    @Test
    void derbyExportsClobDefinitionsAndHistory() throws Exception {
        System.setProperty("derby.stream.error.field", MigExporterTest.class.getName() + ".NULL_DERBY_STREAM");
        var derbyPath = tempDir.resolve("derby_mig_exp").toAbsolutePath().toString();
        var way = newWayToRun(new BasedWays(new BasedLink("derby_mig", Based.DerbyInner, derbyPath), 0, 0, 4));
        var actor = masterUser(way);
        var engine = new MigEngine();
        var exportDir = tempDir.resolve("exported_derby");

        try {
            engine.init(way, actor, "derby_mig");
            engine.register(way, actor, reg("derby_mig", "001", "create_widgets",
                    "CREATE TABLE widgets (id INT PRIMARY KEY, name VARCHAR(80) NOT NULL);",
                    "DROP TABLE widgets;"));
            engine.upgrade(way, actor, up("derby_mig", "latest"));

            var res = OrdersMig.export(way, "derby_mig", exportDir);
            assertEquals("DERBY", res.dialect);
            assertEquals("HEALTHY", res.state);
            assertEquals(1, res.definitionsCount);
            assertEquals(1, res.appliedCount);

            var upSql = Files.readString(exportDir.resolve("definitions/001__create_widgets/up.sql"), StandardCharsets.UTF_8);
            assertTrue(upSql.contains("CREATE TABLE widgets"));
            var downSql = Files.readString(exportDir.resolve("definitions/001__create_widgets/down.sql"), StandardCharsets.UTF_8);
            assertTrue(downSql.contains("DROP TABLE widgets"));
            assertTrue(Files.isRegularFile(exportDir.resolve("history/log.jsonl")));
        } finally {
            way.stores.closeAll();
            try {
                DriverManager.getConnection("jdbc:derby:" + derbyPath + ";shutdown=true");
            } catch (Exception ignore) {
            }
        }
    }

    @Test
    void validatesErrorsAndResolvesRelativeFolder() throws Exception {
        var dbPath = tempDir.resolve("uninit.sdb").toAbsolutePath().toString();
        var way = newWayToRun(new BasedWays(new BasedLink("uninit_db", Based.SQLiteLocal, dbPath), 0, 0, 5));

        var notInit = assertThrows(MigException.class, () -> OrdersMig.export(way, "uninit_db", tempDir.resolve("out")));
        assertEquals(409, notInit.httpStatus);
        assertEquals("SCHEMA_NOT_INITIALIZED", notInit.errorCode);

        var notFound = assertThrows(MigException.class, () -> OrdersMig.export(way, "missing", tempDir.resolve("out")));
        assertEquals(404, notFound.httpStatus);
        assertEquals("BASE_NOT_FOUND", notFound.errorCode);

        assertEquals(400, assertThrows(MigException.class, () -> OrdersMig.export(way, " ", tempDir.resolve("out"))).httpStatus);
        assertEquals(400, assertThrows(MigException.class, () -> OrdersMig.export(way, "uninit_db", " ")).httpStatus);

        var fileInsteadOfDir = tempDir.resolve("not_a_dir.txt");
        Files.writeString(fileInsteadOfDir, "x", StandardCharsets.UTF_8);
        assertEquals(400, assertThrows(MigException.class, () -> OrdersMig.export(way, "uninit_db", fileInsteadOfDir)).httpStatus);

        new MigEngine().init(way, masterUser(way), "uninit_db");
        var relRes = OrdersMig.export(way, "uninit_db", "rel_mig_export");
        assertEquals(tempDir.resolve("rel_mig_export").toAbsolutePath().normalize().toString(), relRes.targetDir);
        assertTrue(Files.isRegularFile(tempDir.resolve("rel_mig_export/manifest.json")));
    }

}
