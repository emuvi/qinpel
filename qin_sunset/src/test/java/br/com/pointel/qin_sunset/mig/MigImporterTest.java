package br.com.pointel.qin_sunset.mig;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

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
import br.com.pointel.qin_sunset.swap.MigRegisterReq;
import br.com.pointel.qin_sunset.swap.MigUpgradeReq;
import br.com.pointel.qin_sunset.work.MigEngine;
import br.com.pointel.qin_sunset.work.MigException;
import br.com.pointel.wiz_jarch.data.Based;
import br.com.pointel.wiz_jarch.data.BasedLink;
import br.com.pointel.wiz_jarch.data.BasedWays;
import br.com.pointel.wiz_jarch.data.Bases;

public class MigImporterTest {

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
        return new BasedWays(new BasedLink(name, Based.SQLiteLocal, dbPath), 0, 0, 5);
    }

    @Test
    void roundTripExportImportAndUpgradePreservesChecksumsAndComments() throws Exception {
        var way = newWayToRun(sqliteBase("src_db"), sqliteBase("dst_db"));
        var actor = masterUser(way);
        var engine = new MigEngine();
        var exportDir = tempDir.resolve("export_root");

        engine.init(way, actor, "src_db");
        engine.init(way, actor, "dst_db");

        var r1 = new MigRegisterReq();
        r1.base = "src_db";
        r1.version = "001";
        r1.name = "create_users";
        r1.description = "Creates users table";
        r1.author = "platform";
        r1.transactional = true;
        r1.upSql = "-- User comment kept intact\nCREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT NOT NULL);";
        r1.downSql = "DROP TABLE users;";
        var def1 = engine.register(way, actor, r1);

        var r2 = new MigRegisterReq();
        r2.base = "src_db";
        r2.version = "002";
        r2.name = "create_audit";
        r2.upSql = "CREATE TABLE audit_log (id INTEGER PRIMARY KEY, msg TEXT);";
        var def2 = engine.register(way, actor, r2);

        OrdersMig.export(way, "src_db", exportDir);

        // Import full export root folder into dst_db with checksum verification
        var imp1 = OrdersMig.importFromFolder(way, actor, "dst_db", exportDir, true);
        assertEquals("dst_db", imp1.base);
        assertEquals("SQLITE", imp1.dialect);
        assertEquals(2, imp1.totalFound);
        assertEquals(2, imp1.importedCount);
        assertEquals(0, imp1.alreadyExistedCount);
        assertEquals("IMPORTED", imp1.items.get(0).status);
        assertEquals(def1.upChecksum, imp1.items.get(0).upChecksum);
        assertEquals(def1.downChecksum, imp1.items.get(0).downChecksum);
        assertTrue(imp1.items.get(0).reversible);
        assertEquals(def2.upChecksum, imp1.items.get(1).upChecksum);
        assertFalse(imp1.items.get(1).reversible);

        // Verify user SQL comment preserved & export headers stripped
        var dstDefs = engine.listDefinitions(way, "dst_db", true);
        assertEquals(2, dstDefs.count);
        var dstDef1 = dstDefs.definitions.get(0);
        assertTrue(dstDef1.upSql.contains("-- User comment kept intact"));
        assertFalse(dstDef1.upSql.contains("-- Dialect:"));
        assertEquals("Creates users table", dstDef1.description);
        assertEquals("platform", dstDef1.author);

        // Idempotent re-import into both src_db and dst_db
        var reimpSrc = OrdersMig.importFromFolder(way, actor, "src_db", exportDir, true);
        assertEquals(0, reimpSrc.importedCount);
        assertEquals(2, reimpSrc.alreadyExistedCount);
        assertEquals("ALREADY_EXISTED", reimpSrc.items.get(0).status);

        var reimpDst = OrdersMig.importFromFolder(way, actor, "dst_db", exportDir, true);
        assertEquals(0, reimpDst.importedCount);
        assertEquals(2, reimpDst.alreadyExistedCount);

        // Upgrade dst_db using imported migrations
        var up = new MigUpgradeReq();
        up.base = "dst_db";
        up.toVersion = "latest";
        var exec = engine.upgrade(way, actor, up);
        assertEquals(List.of("001", "002"), exec.versions);
        assertTrue(engine.validate(way, "dst_db").valid);
    }

    @Test
    void supportsSingleFolderDefinitionsFolderAndHandAuthoredWithoutMeta() throws Exception {
        var way = newWayToRun(sqliteBase("src_db"), sqliteBase("dst_single"), sqliteBase("dst_defs"), sqliteBase("dst_manual"));
        var actor = masterUser(way);
        var engine = new MigEngine();

        engine.init(way, actor, "src_db");
        var r1 = new MigRegisterReq();
        r1.base = "src_db";
        r1.version = "001";
        r1.name = "create_a";
        r1.upSql = "CREATE TABLE a (id INTEGER PRIMARY KEY);";
        r1.downSql = "DROP TABLE a;";
        engine.register(way, actor, r1);
        var r2 = new MigRegisterReq();
        r2.base = "src_db";
        r2.version = "002";
        r2.name = "create_b";
        r2.upSql = "CREATE TABLE b (id INTEGER PRIMARY KEY);";
        engine.register(way, actor, r2);

        var exportDir = tempDir.resolve("exp_layouts");
        OrdersMig.export(way, "src_db", exportDir);

        // 1. Single definition folder
        engine.init(way, actor, "dst_single");
        var impSingle = OrdersMig.importFromFolder(way, actor, "dst_single",
                exportDir.resolve("definitions/001__create_a"), true);
        assertEquals(1, impSingle.totalFound);
        assertEquals(1, impSingle.importedCount);
        assertEquals("001", impSingle.items.get(0).version);

        // 2. definitions/ folder directly
        engine.init(way, actor, "dst_defs");
        var impDefs = OrdersMig.importFromFolder(way, actor, "dst_defs",
                exportDir.resolve("definitions"), true);
        assertEquals(2, impDefs.totalFound);
        assertEquals(2, impDefs.importedCount);

        // 3. Hand-authored folder without meta.json
        var manualDir = tempDir.resolve("manual_migs/005__add_orders");
        Files.createDirectories(manualDir);
        Files.writeString(manualDir.resolve("up.sql"),
                "CREATE TABLE orders (id INTEGER PRIMARY KEY, total REAL NOT NULL);\n",
                StandardCharsets.UTF_8);
        Files.writeString(manualDir.resolve("down.sql"),
                "DROP TABLE orders;\n",
                StandardCharsets.UTF_8);

        engine.init(way, actor, "dst_manual");
        var impManual = OrdersMig.importFromFolder(way, actor, "dst_manual", manualDir, false);
        assertEquals(1, impManual.importedCount);
        assertEquals("005", impManual.items.get(0).version);
        assertEquals("add_orders", impManual.items.get(0).name);
        assertTrue(impManual.items.get(0).reversible);
    }

    @Test
    void enforcesChecksumVerificationConflictsAndErrors() throws Exception {
        var way = newWayToRun(sqliteBase("src_db"), sqliteBase("dst_db"), sqliteBase("uninit_db"));
        var actor = masterUser(way);
        var engine = new MigEngine();

        engine.init(way, actor, "src_db");
        engine.init(way, actor, "dst_db");

        var r1 = new MigRegisterReq();
        r1.base = "src_db";
        r1.version = "001";
        r1.name = "create_items";
        r1.upSql = "CREATE TABLE items (id INTEGER PRIMARY KEY);";
        engine.register(way, actor, r1);

        var exportDir = tempDir.resolve("exp_tamper");
        OrdersMig.export(way, "src_db", exportDir);

        // Tamper up.sql
        var upFile = exportDir.resolve("definitions/001__create_items/up.sql");
        Files.writeString(upFile, "CREATE TABLE items (id INTEGER PRIMARY KEY, extra TEXT);\n", StandardCharsets.UTF_8);

        // verifyChecksums = true -> 409 CHECKSUM_MISMATCH
        var mismatch = assertThrows(MigException.class,
                () -> OrdersMig.importFromFolder(way, actor, "dst_db", exportDir, true));
        assertEquals(409, mismatch.httpStatus);
        assertEquals("CHECKSUM_MISMATCH", mismatch.errorCode);

        // verifyChecksums = false against src_db where 001 already exists with different SQL -> 409 DEFINITION_CONFLICT
        var conflict = assertThrows(MigException.class,
                () -> OrdersMig.importFromFolder(way, actor, "src_db", exportDir, false));
        assertEquals(409, conflict.httpStatus);
        assertEquals("DEFINITION_CONFLICT", conflict.errorCode);

        // Uninitialized -> 409
        var uninit = assertThrows(MigException.class,
                () -> OrdersMig.importFromFolder(way, actor, "uninit_db", exportDir, false));
        assertEquals(409, uninit.httpStatus);
        assertEquals("SCHEMA_NOT_INITIALIZED", uninit.errorCode);

        // Unknown base -> 404
        assertEquals(404, assertThrows(MigException.class,
                () -> OrdersMig.importFromFolder(way, actor, "missing", exportDir, false)).httpStatus);

        // Missing folder -> 404
        var notFound = assertThrows(MigException.class,
                () -> OrdersMig.importFromFolder(way, actor, "dst_db", tempDir.resolve("nope"), false));
        assertEquals(404, notFound.httpStatus);
        assertEquals("FOLDER_NOT_FOUND", notFound.errorCode);

        // Empty folder -> 400 NO_MIGRATIONS_FOUND
        var emptyDir = tempDir.resolve("empty_dir");
        Files.createDirectories(emptyDir);
        var noMig = assertThrows(MigException.class,
                () -> OrdersMig.importFromFolder(way, actor, "dst_db", emptyDir, false));
        assertEquals(400, noMig.httpStatus);
        assertEquals("NO_MIGRATIONS_FOUND", noMig.errorCode);

        // Folder with meta.json but missing up.sql -> 400 INVALID_IMPORT_FOLDER
        var brokenDir = tempDir.resolve("broken_mig/001__broken");
        Files.createDirectories(brokenDir);
        Files.writeString(brokenDir.resolve("meta.json"), "{\"version\":\"001\",\"name\":\"broken\"}", StandardCharsets.UTF_8);
        var broken = assertThrows(MigException.class,
                () -> OrdersMig.importFromFolder(way, actor, "dst_db", brokenDir, false));
        assertEquals(400, broken.httpStatus);
        assertEquals("INVALID_IMPORT_FOLDER", broken.errorCode);

        // Blank base / folder -> 400
        assertEquals(400, assertThrows(MigException.class,
                () -> OrdersMig.importFromFolder(way, actor, " ", "x", false)).httpStatus);
        assertEquals(400, assertThrows(MigException.class,
                () -> OrdersMig.importFromFolder(way, actor, "dst_db", " ", false)).httpStatus);

        // Relative path resolves against setup.serverFolder
        var relImp = OrdersMig.importFromFolder(way, actor, "dst_db", "exp_tamper", false);
        assertEquals(1, relImp.importedCount);
        assertNotNull(relImp.sourceDir);
    }

}
