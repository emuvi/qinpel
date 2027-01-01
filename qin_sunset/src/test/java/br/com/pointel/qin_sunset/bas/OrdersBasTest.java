package br.com.pointel.qin_sunset.bas;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import br.com.pointel.qin_sunset.core.AirWays;
import br.com.pointel.qin_sunset.core.Groups;
import br.com.pointel.qin_sunset.core.Setup;
import br.com.pointel.qin_sunset.core.Users;
import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.ords.OrdersBas;
import br.com.pointel.qin_sunset.work.BasException;
import br.com.pointel.wiz_jarch.data.Based;
import br.com.pointel.wiz_jarch.data.BasedJdbc;
import br.com.pointel.wiz_jarch.data.BasedLink;
import br.com.pointel.wiz_jarch.data.BasedWays;
import br.com.pointel.wiz_jarch.data.Bases;

public class OrdersBasTest {

    @TempDir
    Path tempDir;

    private final List<WayToRun> createdWays = new ArrayList<>();

    @AfterEach
    void cleanupStores() {
        for (var way : createdWays) {
            way.stores.closeAll();
        }
        createdWays.clear();
    }

    private WayToRun newWayToRun(Path basesPath, Bases initialBases) throws Exception {
        var setup = new Setup();
        setup.serverFolder = tempDir.toString();
        setup.servesBas = true;
        setup.fixNullsAndEnvs();

        var bases = initialBases != null ? initialBases : new Bases();
        bases.fixNulls();
        bases.fixEnvs();

        var airWays = new AirWays(
                setup, tempDir.resolve("setup.json").toFile(),
                bases, basesPath.toFile(),
                new Users(), tempDir.resolve("users.json").toFile(),
                new Groups(), tempDir.resolve("groups.json").toFile());
        var way = new WayToRun(airWays);
        createdWays.add(way);
        return way;
    }

    @Test
    void fullCrudLifecycleWithBothLinkAndJdbcAndAtomicDiskPersistence() throws Exception {
        var basesFile = tempDir.resolve("bases.json");
        var way = newWayToRun(basesFile, null);

        // Create dataLink base
        var dbLink = new BasedWays(
                new BasedLink("alpha", Based.SQLiteLocal, tempDir.resolve("alpha.sdb").toString()),
                1, 4, 8);
        var createdAlpha = OrdersBas.create(way, dbLink);
        assertEquals("alpha", createdAlpha.getName());
        assertEquals(Based.SQLiteLocal, createdAlpha.dataLink.base);

        assertTrue(Files.exists(basesFile));
        assertNoTempFiles(basesFile.getParent());
        var onDisk1 = Bases.fromChars(Files.readString(basesFile, StandardCharsets.UTF_8));
        assertEquals(1, onDisk1.size());
        assertNotNull(onDisk1.getFromName("alpha"));

        // Create dataJdbc base with omitted pool fields -> defaults applied
        var dbJdbc = new BasedWays(new BasedJdbc("beta", "jdbc:sqlite:" + tempDir.resolve("beta.sdb")));
        dbJdbc.poolMinIdle = null;
        dbJdbc.poolMaxIdle = null;
        dbJdbc.poolMaxTotal = null;
        var createdBeta = OrdersBas.create(way, dbJdbc);
        assertEquals("beta", createdBeta.getName());
        assertEquals(1, createdBeta.poolMinIdle);
        assertEquals(5, createdBeta.poolMaxIdle);
        assertEquals(10, createdBeta.poolMaxTotal);
        assertNoTempFiles(basesFile.getParent());

        // Read get & getAll
        var all = OrdersBas.getAll(way);
        assertEquals(2, all.size());
        assertEquals("alpha", OrdersBas.get(way, "alpha").getName());
        assertEquals("beta", OrdersBas.get(way, "beta").getName());

        // Update alpha from dataLink to dataJdbc and rename to alpha_jdbc
        var alphaUpdated = new BasedWays(
                new BasedJdbc("alpha_jdbc", "jdbc:sqlite:" + tempDir.resolve("alpha2.sdb"), "u", "p"),
                0, 2, 6);
        var updated = OrdersBas.update(way, "alpha", alphaUpdated);
        assertEquals("alpha_jdbc", updated.getName());
        assertNotNull(updated.dataJdbc);
        assertNull(updated.dataLink);
        assertNoTempFiles(basesFile.getParent());

        assertThrows(BasException.class, () -> OrdersBas.get(way, "alpha"));
        assertEquals(0, OrdersBas.get(way, "alpha_jdbc").poolMinIdle);
        assertNull(way.airWays.bases.getFromName("alpha"));
        assertNotNull(way.airWays.bases.getFromName("alpha_jdbc"));

        var onDisk2 = Bases.fromChars(Files.readString(basesFile, StandardCharsets.UTF_8));
        assertEquals(2, onDisk2.size());
        assertNull(onDisk2.getFromName("alpha"));
        assertNotNull(onDisk2.getFromName("alpha_jdbc"));
        assertNotNull(onDisk2.getFromName("beta"));

        // Delete beta
        var removed = OrdersBas.delete(way, "beta");
        assertEquals("beta", removed.getName());
        assertNoTempFiles(basesFile.getParent());

        var onDisk3 = Bases.fromChars(Files.readString(basesFile, StandardCharsets.UTF_8));
        assertEquals(1, onDisk3.size());
        assertNotNull(onDisk3.getFromName("alpha_jdbc"));
        assertNull(onDisk3.getFromName("beta"));
        assertNull(way.airWays.bases.getFromName("beta"));
    }

    @Test
    void reloadFromDiskSurvivesRestartAndConnectsToSqlite() throws Exception {
        var basesFile = tempDir.resolve("bases.json");
        var way1 = newWayToRun(basesFile, null);

        var dbPath = tempDir.resolve("persisted.sdb").toAbsolutePath().toString();
        OrdersBas.create(way1, new BasedWays(new BasedLink("persisted_db", Based.SQLiteLocal, dbPath), 0, 2, 4));
        try (var conn = way1.stores.getLink("persisted_db");
             Statement st = conn.createStatement()) {
            st.executeUpdate("CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT)");
            st.executeUpdate("INSERT INTO notes (id, body) VALUES (1, 'hello')");
        }
        way1.stores.closeAll();

        // Simulate fresh server restart reading bases.json from disk
        var reloadedBases = Bases.fromChars(Files.readString(basesFile, StandardCharsets.UTF_8));
        var way2 = newWayToRun(basesFile, reloadedBases);
        assertEquals(1, way2.airWays.bases.size());
        try (var conn = way2.stores.getLink("persisted_db");
             Statement st = conn.createStatement();
             var rs = st.executeQuery("SELECT body FROM notes WHERE id = 1")) {
            assertTrue(rs.next());
            assertEquals("hello", rs.getString(1));
        }
    }

    @Test
    void preservesEnvPlaceholdersOnDiskWhileResolvingInRuntimeMemory() throws Exception {
        var envEntry = System.getenv().entrySet().stream()
                .filter(e -> e.getKey() != null && !e.getKey().isBlank()
                        && !e.getKey().contains("}") && !e.getKey().contains(":")
                        && e.getValue() != null && !e.getValue().isEmpty())
                .findFirst()
                .orElseThrow();
        var envName = envEntry.getKey();
        var envValue = envEntry.getValue();
        var envPlaceholder = "${env:" + envName + "}";
        var unsetPlaceholder = "${env:QIN_TEST_UNSET_VAR_XYZ}";

        var basesFile = tempDir.resolve("bases.json");
        var initial = new Bases();
        initial.add(new BasedWays(
                new BasedLink("existing_env", Based.PostgreClient, "localhost", 5432, "appdb",
                        unsetPlaceholder, envPlaceholder),
                1, 5, 10));
        OrdersBas.persistBases(basesFile.toFile(), initial);

        var loadedBases = Bases.fromChars(Files.readString(basesFile, StandardCharsets.UTF_8));
        var way = newWayToRun(basesFile, loadedBases);

        // Runtime bases should have resolved env placeholders
        assertEquals(envValue, way.airWays.bases.getFromName("existing_env").getPass());
        assertEquals("", way.airWays.bases.getFromName("existing_env").getUser());

        // Create a new base that also uses an env placeholder
        var newWithEnv = new BasedWays(
                new BasedJdbc("new_env_jdbc", "jdbc:sqlite:" + tempDir.resolve("new_env.sdb"),
                        unsetPlaceholder, envPlaceholder),
                1, 5, 10);
        var created = OrdersBas.create(way, newWithEnv);
        assertEquals(envPlaceholder, created.getPass());
        assertEquals(envValue, way.airWays.bases.getFromName("new_env_jdbc").getPass());

        // Update another dummy base and delete it
        OrdersBas.create(way, new BasedWays(new BasedLink("temp_db", Based.SQLiteMemory), 0, 1, 2));
        OrdersBas.update(way, "temp_db", new BasedWays(new BasedLink("temp_db", Based.SQLiteMemory), 0, 2, 3));
        OrdersBas.delete(way, "temp_db");

        // Verify disk & get/getAll still preserve raw placeholders on both existing_env and new_env_jdbc
        var rawDiskText = Files.readString(basesFile, StandardCharsets.UTF_8);
        assertTrue(rawDiskText.contains(envPlaceholder));
        assertTrue(rawDiskText.contains(unsetPlaceholder));
        assertFalse(rawDiskText.contains(envValue));

        var fetchedExisting = OrdersBas.get(way, "existing_env");
        assertEquals(envPlaceholder, fetchedExisting.getPass());
        assertEquals(unsetPlaceholder, fetchedExisting.getUser());

        var fetchedNew = OrdersBas.get(way, "new_env_jdbc");
        assertEquals(envPlaceholder, fetchedNew.getPass());
        assertEquals(unsetPlaceholder, fetchedNew.getUser());
    }

    @Test
    void storagePoolLifecycleUpdatesAndEvictsOnUpdateRenameAndDelete() throws Exception {
        var basesFile = tempDir.resolve("bases.json");
        var way = newWayToRun(basesFile, null);

        var db1 = tempDir.resolve("db1.sdb").toAbsolutePath().toString();
        var db2 = tempDir.resolve("db2.sdb").toAbsolutePath().toString();

        // Seed db2 directly first via a temporary base or direct sqlite connection? Use OrdersBas on db2 then delete!
        OrdersBas.create(way, new BasedWays(new BasedLink("seed2", Based.SQLiteLocal, db2), 0, 1, 2));
        try (var conn = way.stores.getLink("seed2");
             Statement st = conn.createStatement()) {
            st.executeUpdate("CREATE TABLE marker (val TEXT)");
            st.executeUpdate("INSERT INTO marker (val) VALUES ('from_db2')");
        }
        OrdersBas.delete(way, "seed2");

        // Create target base pointing to db1
        OrdersBas.create(way, new BasedWays(new BasedLink("live", Based.SQLiteLocal, db1), 1, 2, 4));
        try (var conn = way.stores.getLink("live");
             Statement st = conn.createStatement()) {
            st.executeUpdate("CREATE TABLE marker (val TEXT)");
            st.executeUpdate("INSERT INTO marker (val) VALUES ('from_db1')");
        }
        try (var conn = way.stores.getLink("live");
             Statement st = conn.createStatement();
             var rs = st.executeQuery("SELECT val FROM marker")) {
            assertTrue(rs.next());
            assertEquals("from_db1", rs.getString(1));
        }

        // Update live -> db2; cached DBCP2 pool must be closed and recreated against db2
        OrdersBas.update(way, "live", new BasedWays(new BasedLink("live", Based.SQLiteLocal, db2), 1, 2, 4));
        try (var conn = way.stores.getLink("live");
             Statement st = conn.createStatement();
             var rs = st.executeQuery("SELECT val FROM marker")) {
            assertTrue(rs.next());
            assertEquals("from_db2", rs.getString(1));
        }

        // Rename live -> live_renamed
        OrdersBas.update(way, "live", new BasedWays(new BasedLink("live_renamed", Based.SQLiteLocal, db2), 0, 2, 4));
        assertThrows(Exception.class, () -> way.stores.getLink("live"));
        try (var conn = way.stores.getLink("live_renamed");
             Statement st = conn.createStatement();
             var rs = st.executeQuery("SELECT val FROM marker")) {
            assertTrue(rs.next());
            assertEquals("from_db2", rs.getString(1));
        }

        // Delete live_renamed
        OrdersBas.delete(way, "live_renamed");
        assertThrows(Exception.class, () -> way.stores.getLink("live_renamed"));
    }

    @Test
    void validatesPayloadsConflictsAndLeavesDiskUntouchedOnFailure() throws Exception {
        var basesFile = tempDir.resolve("bases.json");
        var way = newWayToRun(basesFile, null);

        OrdersBas.create(way, new BasedWays(new BasedLink("base_one", Based.SQLiteMemory), 1, 5, 10));
        OrdersBas.create(way, new BasedWays(new BasedLink("base_two", Based.SQLiteMemory), 1, 5, 10));
        var snapshotBeforeErrors = Files.readString(basesFile, StandardCharsets.UTF_8);

        // Duplicate create -> 409
        var dup = assertThrows(BasException.class, () ->
                OrdersBas.create(way, new BasedWays(new BasedLink("base_one", Based.SQLiteMemory), 1, 5, 10)));
        assertEquals(409, dup.httpStatus);
        assertEquals("BASE_ALREADY_EXISTS", dup.errorCode);

        // Rename collision -> 409
        var collision = assertThrows(BasException.class, () ->
                OrdersBas.update(way, "base_one", new BasedWays(new BasedLink("base_two", Based.SQLiteMemory), 1, 5, 10)));
        assertEquals(409, collision.httpStatus);
        assertEquals("BASE_ALREADY_EXISTS", collision.errorCode);

        // Missing get/update/delete -> 404
        assertEquals(404, assertThrows(BasException.class, () -> OrdersBas.get(way, "missing")).httpStatus);
        assertEquals(404, assertThrows(BasException.class, () ->
                OrdersBas.update(way, "missing", new BasedWays(new BasedLink("missing", Based.SQLiteMemory), 1, 5, 10))).httpStatus);
        assertEquals(404, assertThrows(BasException.class, () -> OrdersBas.delete(way, "missing")).httpStatus);

        // Blank path / name -> 400
        assertEquals(400, assertThrows(BasException.class, () -> OrdersBas.get(way, "  ")).httpStatus);
        assertEquals(400, assertThrows(BasException.class, () ->
                OrdersBas.update(way, "", new BasedWays(new BasedLink("x", Based.SQLiteMemory), 1, 5, 10))).httpStatus);
        assertEquals(400, assertThrows(BasException.class, () -> OrdersBas.delete(way, null)).httpStatus);

        // Null payload
        assertEquals(400, assertThrows(BasException.class, () -> OrdersBas.create(way, null)).httpStatus);

        // Neither dataJdbc nor dataLink
        assertEquals(400, assertThrows(BasException.class, () -> OrdersBas.create(way, new BasedWays())).httpStatus);

        // Both dataJdbc and dataLink
        var both = new BasedWays();
        both.dataJdbc = new BasedJdbc("x", "jdbc:sqlite::memory:");
        both.dataLink = new BasedLink("x", Based.SQLiteMemory);
        assertEquals(400, assertThrows(BasException.class, () -> OrdersBas.create(way, both)).httpStatus);

        // Blank name / slash in name
        assertEquals(400, assertThrows(BasException.class, () ->
                OrdersBas.create(way, new BasedWays(new BasedJdbc(" ", "jdbc:sqlite::memory:")))).httpStatus);
        assertEquals(400, assertThrows(BasException.class, () ->
                OrdersBas.create(way, new BasedWays(new BasedLink("bad/name", Based.SQLiteMemory)))).httpStatus);

        // Missing dataJdbc.url
        assertEquals(400, assertThrows(BasException.class, () ->
                OrdersBas.create(way, new BasedWays(new BasedJdbc("no_url", "  ")))).httpStatus);

        // Missing dataLink.base
        assertEquals(400, assertThrows(BasException.class, () ->
                OrdersBas.create(way, new BasedWays(new BasedLink("no_preset", null)))).httpStatus);

        // Missing $path / $data
        assertEquals(400, assertThrows(BasException.class, () ->
                OrdersBas.create(way, new BasedWays(new BasedLink("no_path", Based.SQLiteLocal, " ")))).httpStatus);
        assertEquals(400, assertThrows(BasException.class, () ->
                OrdersBas.create(way, new BasedWays(new BasedLink("no_data", Based.HSQLDBMemory, null, null, "")))).httpStatus);
        assertEquals(400, assertThrows(BasException.class, () ->
                OrdersBas.create(way, new BasedWays(new BasedLink("pg_no_data", Based.PostgreClient, "localhost", 5432, "")))).httpStatus);

        // Invalid ports
        assertEquals(400, assertThrows(BasException.class, () ->
                OrdersBas.create(way, new BasedWays(new BasedLink("bad_port_0", Based.PostgreClient, "localhost", 0, "db")))).httpStatus);
        assertEquals(400, assertThrows(BasException.class, () ->
                OrdersBas.create(way, new BasedWays(new BasedLink("bad_port_high", Based.PostgreClient, "localhost", 70000, "db")))).httpStatus);

        // Invalid pool bounds
        assertEquals(400, assertThrows(BasException.class, () ->
                OrdersBas.create(way, new BasedWays(new BasedLink("p1", Based.SQLiteMemory), -1, 5, 10))).httpStatus);
        assertEquals(400, assertThrows(BasException.class, () ->
                OrdersBas.create(way, new BasedWays(new BasedLink("p2", Based.SQLiteMemory), 0, -1, 10))).httpStatus);
        assertEquals(400, assertThrows(BasException.class, () ->
                OrdersBas.create(way, new BasedWays(new BasedLink("p3", Based.SQLiteMemory), 0, 5, 0))).httpStatus);
        assertEquals(400, assertThrows(BasException.class, () ->
                OrdersBas.create(way, new BasedWays(new BasedLink("p4", Based.SQLiteMemory), 6, 5, 10))).httpStatus);
        assertEquals(400, assertThrows(BasException.class, () ->
                OrdersBas.create(way, new BasedWays(new BasedLink("p5", Based.SQLiteMemory), 4, 5, 3))).httpStatus);

        assertEquals(snapshotBeforeErrors, Files.readString(basesFile, StandardCharsets.UTF_8));
    }

    @Test
    void createsMissingNestedParentDirectoriesForBasesFile() throws Exception {
        var nestedBasesFile = tempDir.resolve("nested/cfg/bases.json");
        assertFalse(Files.exists(nestedBasesFile.getParent()));

        var way = newWayToRun(nestedBasesFile, null);
        OrdersBas.create(way, new BasedWays(new BasedLink("nested_db", Based.SQLiteMemory), 0, 1, 2));

        assertTrue(Files.exists(nestedBasesFile));
        assertNoTempFiles(nestedBasesFile.getParent());
        var loaded = Bases.fromChars(Files.readString(nestedBasesFile, StandardCharsets.UTF_8));
        assertEquals(1, loaded.size());
        assertNotNull(loaded.getFromName("nested_db"));
    }

    @Test
    void handlesConcurrentCrudOperationsWithoutCorruption() throws Exception {
        var basesFile = tempDir.resolve("bases.json");
        var way = newWayToRun(basesFile, null);

        int workers = 8;
        var pool = Executors.newFixedThreadPool(workers);
        try {
            List<Callable<Void>> tasks = new ArrayList<>();
            for (int i = 0; i < workers; i++) {
                final int idx = i;
                tasks.add(() -> {
                    var name = "worker_" + idx;
                    OrdersBas.create(way, new BasedWays(
                            new BasedLink(name, Based.SQLiteLocal, tempDir.resolve(name + ".sdb").toString()),
                            0, 2, 4));
                    var got = OrdersBas.get(way, name);
                    assertEquals(name, got.getName());
                    OrdersBas.update(way, name, new BasedWays(
                            new BasedLink(name, Based.SQLiteLocal, tempDir.resolve(name + "_v2.sdb").toString()),
                            1, 3, 6));
                    var list = OrdersBas.getAll(way);
                    assertNotNull(list.getFromName(name));
                    if (idx % 2 == 0) {
                        OrdersBas.delete(way, name);
                    }
                    return null;
                });
            }
            List<Future<Void>> futures = pool.invokeAll(tasks);
            for (var future : futures) {
                future.get();
            }
        } finally {
            pool.shutdownNow();
        }

        assertNoTempFiles(basesFile.getParent());
        var persisted = Bases.fromChars(Files.readString(basesFile, StandardCharsets.UTF_8));
        assertEquals(4, persisted.size());
        assertEquals(4, way.airWays.bases.size());
        for (int i = 0; i < workers; i++) {
            var name = "worker_" + i;
            if (i % 2 == 0) {
                assertNull(persisted.getFromName(name));
                assertNull(way.airWays.bases.getFromName(name));
            } else {
                var item = persisted.getFromName(name);
                assertNotNull(item);
                assertEquals(1, item.poolMinIdle);
                assertEquals(6, item.poolMaxTotal);
                assertNotNull(way.airWays.bases.getFromName(name));
            }
        }
    }

    @Test
    void preservesAndResolvesMigrationsDirField() throws Exception {
        // Constructors & fluent API
        var jdbcBase = new BasedWays(
                new BasedJdbc("mig_jdbc", "jdbc:sqlite::memory:"),
                1, 5, 10, "/var/migrations/jdbc");
        assertTrue(jdbcBase.hasMigrationsDir());
        assertEquals("/var/migrations/jdbc", jdbcBase.migrationsDir);

        var linkBase = new BasedWays(
                new BasedLink("mig_link", Based.SQLiteMemory),
                1, 5, 10, "/var/migrations/link");
        assertTrue(linkBase.hasMigrationsDir());
        assertEquals("/var/migrations/link", linkBase.migrationsDir);

        // upon* returns a clone without mutating original
        var uponChanged = linkBase.uponMigrationsDir("/other/dir");
        assertEquals("/other/dir", uponChanged.migrationsDir);
        assertEquals("/var/migrations/link", linkBase.migrationsDir);

        var uponCleared = uponChanged.uponNoMigrationsDir();
        assertNull(uponCleared.migrationsDir);
        assertFalse(uponCleared.hasMigrationsDir());
        assertEquals("/other/dir", uponChanged.migrationsDir);

        // with* mutates in place
        assertEquals("/mutated/dir", uponCleared.withMigrationsDir("/mutated/dir").migrationsDir);
        assertTrue(uponCleared.hasMigrationsDir());
        assertNull(uponCleared.withNoMigrationsDir().migrationsDir);
        assertFalse(uponCleared.hasMigrationsDir());

        // clone, equals, hashCode, JSON round-trip
        var cloned = jdbcBase.clone();
        assertEquals(jdbcBase, cloned);
        assertEquals(jdbcBase.hashCode(), cloned.hashCode());
        var roundTripped = BasedWays.fromChars(jdbcBase.toString());
        assertEquals(jdbcBase, roundTripped);
        assertEquals("/var/migrations/jdbc", roundTripped.migrationsDir);

        // Empty string is treated as absent by hasMigrationsDir()
        assertFalse(new BasedWays().withMigrationsDir("").hasMigrationsDir());

        // Persistence & @NotFixNulls + env var resolution via OrdersBas
        var envEntry = System.getenv().entrySet().stream()
                .filter(e -> e.getKey() != null && !e.getKey().isBlank()
                        && !e.getKey().contains("}") && !e.getKey().contains(":")
                        && e.getValue() != null && !e.getValue().isEmpty())
                .findFirst()
                .orElseThrow();
        var envPlaceholder = "${env:" + envEntry.getKey() + "}";
        var envValue = envEntry.getValue();

        var basesFile = tempDir.resolve("bases.json");
        var way = newWayToRun(basesFile, null);

        // Omitted migrationsDir remains null after OrdersBas.create (verifies @NotFixNulls)
        var withoutDir = OrdersBas.create(way, new BasedWays(new BasedLink("no_mig_dir", Based.SQLiteMemory)));
        assertNull(withoutDir.migrationsDir);
        assertNull(way.airWays.bases.getFromName("no_mig_dir").migrationsDir);

        // Env placeholder preserved on disk and resolved in runtime memory
        var withEnvDir = new BasedWays(
                new BasedJdbc("env_mig_dir", "jdbc:sqlite::memory:"),
                1, 5, 10, envPlaceholder + "/migrations");
        var created = OrdersBas.create(way, withEnvDir);
        assertEquals(envPlaceholder + "/migrations", created.migrationsDir);
        assertEquals(envValue + "/migrations", way.airWays.bases.getFromName("env_mig_dir").migrationsDir);

        var rawDisk = Files.readString(basesFile, StandardCharsets.UTF_8);
        assertTrue(rawDisk.contains(envPlaceholder + "/migrations"));

        // Update migrationsDir cleanly
        var updated = OrdersBas.update(way, "env_mig_dir",
                withEnvDir.uponMigrationsDir("/updated/migrations"));
        assertEquals("/updated/migrations", updated.migrationsDir);
        assertEquals("/updated/migrations", OrdersBas.get(way, "env_mig_dir").migrationsDir);
        assertEquals("/updated/migrations", way.airWays.bases.getFromName("env_mig_dir").migrationsDir);
    }

    private static void assertNoTempFiles(Path dir) throws Exception {
        try (var stream = Files.list(dir)) {
            var leftovers = stream
                    .filter(p -> p.getFileName().toString().endsWith(".tmp"))
                    .toList();
            assertTrue(leftovers.isEmpty(), "Unexpected temp files left behind: " + leftovers);
        }
    }

}
