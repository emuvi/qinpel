package br.com.pointel.qin_sunset.bas;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.DriverManager;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import br.com.pointel.qin_sunset.core.AirWays;
import br.com.pointel.qin_sunset.core.Authed;
import br.com.pointel.qin_sunset.core.Groups;
import br.com.pointel.qin_sunset.core.Setup;
import br.com.pointel.qin_sunset.core.User;
import br.com.pointel.qin_sunset.core.Users;
import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.ords.OrdersBas;
import br.com.pointel.qin_sunset.swap.BasStructureManifest;
import br.com.pointel.qin_sunset.swap.MigRegisterReq;
import br.com.pointel.qin_sunset.swap.MigUpgradeReq;
import br.com.pointel.qin_sunset.work.BasException;
import br.com.pointel.qin_sunset.work.BasStructureExporter;
import br.com.pointel.qin_sunset.work.BasStructureGenericExtractor;
import br.com.pointel.qin_sunset.work.BasStructureItem;
import br.com.pointel.qin_sunset.work.BasStructureKind;
import br.com.pointel.qin_sunset.work.MigDialect;
import br.com.pointel.qin_sunset.work.MigEngine;
import br.com.pointel.wiz_jarch.data.Based;
import br.com.pointel.wiz_jarch.data.BasedLink;
import br.com.pointel.wiz_jarch.data.BasedWays;
import br.com.pointel.wiz_jarch.data.Bases;

public class BasStructureExporterTest {

    public static final OutputStream NULL_DERBY_STREAM = OutputStream.nullOutputStream();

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

    private WayToRun newWayToRun(BasedWays... baseConfigs) throws Exception {
        var setup = new Setup();
        setup.serverFolder = tempDir.toString();
        setup.servesBas = true;
        setup.fixNullsAndEnvs();

        var bases = new Bases();
        for (var cfg : baseConfigs) {
            bases.add(cfg);
        }
        bases.fixNulls();
        bases.fixEnvs();

        var airWays = new AirWays(
                setup, tempDir.resolve("setup.json").toFile(),
                bases, tempDir.resolve("bases.json").toFile(),
                new Users(), tempDir.resolve("users.json").toFile(),
                new Groups(), tempDir.resolve("groups.json").toFile());
        var way = new WayToRun(airWays);
        createdWays.add(way);
        return way;
    }

    @Test
    void sqliteExportsAllStructuresUpdatesIncrementallyAndPrunesStaleFiles() throws Exception {
        var dbPath = tempDir.resolve("app.sdb").toAbsolutePath().toString();
        var way = newWayToRun(new BasedWays(new BasedLink("sqlite_app", Based.SQLiteLocal, dbPath), 0, 2, 4));
        var exportDir = tempDir.resolve("structure_sqlite");

        try (var conn = way.stores.getLink("sqlite_app");
             Statement st = conn.createStatement()) {
            st.executeUpdate("CREATE TABLE customers ("
                    + "id INTEGER PRIMARY KEY AUTOINCREMENT, "
                    + "email TEXT NOT NULL UNIQUE, "
                    + "name TEXT NOT NULL DEFAULT '')");
            st.executeUpdate("CREATE TABLE orders ("
                    + "id INTEGER PRIMARY KEY, "
                    + "customer_id INTEGER NOT NULL, "
                    + "amount REAL NOT NULL CHECK (amount >= 0), "
                    + "FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE)");
            st.executeUpdate("CREATE INDEX idx_orders_customer ON orders (customer_id)");
            st.executeUpdate("CREATE UNIQUE INDEX idx_customers_name ON customers (name)");
            st.executeUpdate("CREATE VIEW v_customer_orders AS "
                    + "SELECT c.id, c.email, o.amount FROM customers c JOIN orders o ON o.customer_id = c.id");
            st.executeUpdate("CREATE TRIGGER trg_orders_positive AFTER INSERT ON orders "
                    + "BEGIN SELECT RAISE(ABORT, 'invalid') WHERE NEW.amount < 0; END");
        }

        // First export
        var res1 = OrdersBas.exportStructure(way, "sqlite_app", exportDir);
        assertEquals("sqlite_app", res1.base);
        assertEquals("SQLITE", res1.dialect);
        assertEquals(List.of("TABLE", "INDEX", "VIEW", "TRIGGER"), res1.supportedKinds);
        assertEquals(6, res1.totalObjects);
        assertEquals(6, res1.createdFiles.size());
        assertTrue(res1.updatedFiles.isEmpty());
        assertTrue(res1.unchangedFiles.isEmpty());
        assertTrue(res1.removedFiles.isEmpty());

        assertTrue(Files.isRegularFile(exportDir.resolve("manifest.json")));
        assertTrue(Files.isRegularFile(exportDir.resolve("07_tables/customers.sql")));
        assertTrue(Files.isRegularFile(exportDir.resolve("07_tables/orders.sql")));
        assertTrue(Files.isRegularFile(exportDir.resolve("08_indexes/idx_orders_customer.sql")));
        assertTrue(Files.isRegularFile(exportDir.resolve("08_indexes/idx_customers_name.sql")));
        assertTrue(Files.isRegularFile(exportDir.resolve("09_views/v_customer_orders.sql")));
        assertTrue(Files.isRegularFile(exportDir.resolve("14_triggers/trg_orders_positive.sql")));
        assertFalse(Files.exists(exportDir.resolve("07_tables/sqlite_sequence.sql")));
        assertFalse(Files.exists(exportDir.resolve("01_schemas")));

        var customersSql = Files.readString(exportDir.resolve("07_tables/customers.sql"), StandardCharsets.UTF_8);
        assertTrue(customersSql.contains("CREATE TABLE customers"));
        assertTrue(customersSql.contains("AUTOINCREMENT"));

        var ordersSql = Files.readString(exportDir.resolve("07_tables/orders.sql"), StandardCharsets.UTF_8);
        assertTrue(ordersSql.contains("FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE"));

        var manifest1 = BasStructureManifest.fromChars(
                Files.readString(exportDir.resolve("manifest.json"), StandardCharsets.UTF_8));
        assertEquals(1, manifest1.formatVersion);
        assertEquals("SQLITE", manifest1.dialect);
        assertEquals(6, manifest1.items.size());

        // Second export without changes -> all unchanged
        var res2 = OrdersBas.exportStructure(way, "sqlite_app", exportDir);
        assertTrue(res2.createdFiles.isEmpty());
        assertTrue(res2.updatedFiles.isEmpty());
        assertEquals(6, res2.unchangedFiles.size());
        assertTrue(res2.removedFiles.isEmpty());

        // Place unrelated user file that must be preserved
        var userNote = exportDir.resolve("custom_notes.txt");
        Files.writeString(userNote, "keep me", StandardCharsets.UTF_8);

        // Mutate schema: add table, update view, drop trigger, drop index
        try (var conn = way.stores.getLink("sqlite_app");
             Statement st = conn.createStatement()) {
            st.executeUpdate("CREATE TABLE invoices (id INTEGER PRIMARY KEY, total REAL NOT NULL)");
            st.executeUpdate("DROP VIEW v_customer_orders");
            st.executeUpdate("CREATE VIEW v_customer_orders AS "
                    + "SELECT c.id, c.name, o.amount FROM customers c JOIN orders o ON o.customer_id = c.id");
            st.executeUpdate("DROP TRIGGER trg_orders_positive");
            st.executeUpdate("DROP INDEX idx_customers_name");
        }

        // Third export -> incremental diff & pruning
        var res3 = OrdersBas.exportStructure(way, "sqlite_app", exportDir);
        assertEquals(List.of("07_tables/invoices.sql"), res3.createdFiles);
        assertEquals(List.of("09_views/v_customer_orders.sql"), res3.updatedFiles);
        assertEquals(3, res3.unchangedFiles.size());
        assertEquals(List.of("08_indexes/idx_customers_name.sql", "14_triggers/trg_orders_positive.sql"), res3.removedFiles);

        assertTrue(Files.isRegularFile(exportDir.resolve("07_tables/invoices.sql")));
        assertTrue(Files.readString(exportDir.resolve("09_views/v_customer_orders.sql"), StandardCharsets.UTF_8)
                .contains("c.name"));
        assertFalse(Files.exists(exportDir.resolve("08_indexes/idx_customers_name.sql")));
        assertFalse(Files.exists(exportDir.resolve("14_triggers/trg_orders_positive.sql")));
        assertFalse(Files.exists(exportDir.resolve("14_triggers")), "Empty category directory should be pruned");
        assertTrue(Files.isRegularFile(userNote));
        assertEquals("keep me", Files.readString(userNote, StandardCharsets.UTF_8));
    }

    @Test
    void hsqldbExportsSchemasDomainsSequencesTablesIndexesViewsRoutinesAndTriggers() throws Exception {
        String memName = "hsql_" + UUID.randomUUID().toString().replace("-", "");
        var way = newWayToRun(new BasedWays(new BasedLink("hsql_app", Based.HSQLDBMemory, null, null, memName), 1, 5, 5));
        var exportDir = tempDir.resolve("structure_hsql");

        try (var conn = way.stores.getLink("hsql_app");
             Statement st = conn.createStatement()) {
            st.executeUpdate("CREATE SCHEMA sales AUTHORIZATION DBA");
            st.executeUpdate("CREATE DOMAIN sales.positive_amount AS DECIMAL(10, 2) DEFAULT 0 CHECK (VALUE >= 0)");
            st.executeUpdate("CREATE SEQUENCE sales.seq_order_no AS INTEGER START WITH 100 INCREMENT BY 1");
            st.executeUpdate("CREATE TABLE sales.clients ("
                    + "id INTEGER GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY, "
                    + "email VARCHAR(120) NOT NULL, "
                    + "CONSTRAINT uq_clients_email UNIQUE (email))");
            st.executeUpdate("CREATE TABLE sales.orders ("
                    + "id INTEGER PRIMARY KEY, "
                    + "client_id INTEGER NOT NULL, "
                    + "amount sales.positive_amount NOT NULL, "
                    + "CONSTRAINT fk_orders_client FOREIGN KEY (client_id) REFERENCES sales.clients(id) ON DELETE CASCADE, "
                    + "CONSTRAINT chk_orders_id CHECK (id > 0))");
            st.executeUpdate("CREATE INDEX idx_sales_orders_client ON sales.orders (client_id)");
            st.executeUpdate("CREATE VIEW sales.v_orders AS "
                    + "SELECT o.id, c.email, o.amount FROM sales.orders o JOIN sales.clients c ON c.id = o.client_id");
            st.executeUpdate("CREATE FUNCTION sales.double_val(x INTEGER) RETURNS INTEGER "
                    + "CONTAINS SQL RETURN x * 2");
            st.executeUpdate("CREATE PROCEDURE sales.add_client(IN p_email VARCHAR(120)) "
                    + "MODIFIES SQL DATA INSERT INTO sales.clients (email) VALUES (p_email)");
            st.executeUpdate("CREATE TRIGGER sales.trg_orders_bi BEFORE INSERT ON sales.orders "
                    + "REFERENCING NEW ROW AS newrow FOR EACH ROW "
                    + "BEGIN ATOMIC IF newrow.id IS NULL THEN SET newrow.id = 1; END IF; END");
        }

        var res = OrdersBas.exportStructure(way, "hsql_app", exportDir);
        assertEquals("HSQLDB", res.dialect);
        assertTrue(res.supportedKinds.containsAll(List.of(
                "SCHEMA", "DOMAIN", "TYPE", "SEQUENCE", "TABLE", "INDEX", "VIEW", "FUNCTION", "PROCEDURE", "TRIGGER")));

        assertTrue(Files.isRegularFile(exportDir.resolve("01_schemas/SALES.sql")));
        assertFalse(Files.exists(exportDir.resolve("01_schemas/PUBLIC.sql")));
        assertFalse(Files.exists(exportDir.resolve("01_schemas/INFORMATION_SCHEMA.sql")));
        assertFalse(Files.exists(exportDir.resolve("01_schemas/SYSTEM_LOBS.sql")));

        assertTrue(Files.isRegularFile(exportDir.resolve("03_domains/SALES.POSITIVE_AMOUNT.sql")));
        assertTrue(Files.isRegularFile(exportDir.resolve("05_sequences/SALES.SEQ_ORDER_NO.sql")));
        assertTrue(Files.isRegularFile(exportDir.resolve("07_tables/SALES.CLIENTS.sql")));
        assertTrue(Files.isRegularFile(exportDir.resolve("07_tables/SALES.ORDERS.sql")));
        assertTrue(Files.isRegularFile(exportDir.resolve("08_indexes/SALES.IDX_SALES_ORDERS_CLIENT.sql")));
        assertTrue(Files.isRegularFile(exportDir.resolve("09_views/SALES.V_ORDERS.sql")));
        assertTrue(Files.isRegularFile(exportDir.resolve("11_functions/SALES.DOUBLE_VAL.sql")));
        assertTrue(Files.isRegularFile(exportDir.resolve("12_procedures/SALES.ADD_CLIENT.sql")));
        assertTrue(Files.isRegularFile(exportDir.resolve("14_triggers/SALES.TRG_ORDERS_BI.sql")));

        var ordersDdl = Files.readString(exportDir.resolve("07_tables/SALES.ORDERS.sql"), StandardCharsets.UTF_8);
        assertTrue(ordersDdl.contains("FK_ORDERS_CLIENT"));
        assertTrue(ordersDdl.contains("CHK_ORDERS_ID"));
        assertFalse(ordersDdl.contains("IS NOT NULL)"), "Synthetic SYS_CT_* NOT NULL check constraints must not leak");

        // No auto-generated SYS_IDX_* indexes exported
        try (var stream = Files.list(exportDir.resolve("08_indexes"))) {
            var idxNames = stream.map(p -> p.getFileName().toString().toUpperCase()).toList();
            assertEquals(List.of("SALES.IDX_SALES_ORDERS_CLIENT.SQL"), idxNames);
        }

        // Re-export should be completely idempotent
        var res2 = OrdersBas.exportStructure(way, "hsql_app", exportDir);
        assertTrue(res2.createdFiles.isEmpty());
        assertTrue(res2.updatedFiles.isEmpty());
        assertTrue(res2.removedFiles.isEmpty());
        assertEquals(res.totalObjects, res2.unchangedFiles.size());
    }

    @Test
    void derbyExportsSchemasSequencesTablesIndexesViewsRoutinesAndTriggers() throws Exception {
        System.setProperty("derby.stream.error.field", BasStructureExporterTest.class.getName() + ".NULL_DERBY_STREAM");
        var derbyPath = tempDir.resolve("derby_struct_db").toAbsolutePath().toString();
        var way = newWayToRun(new BasedWays(new BasedLink("derby_app", Based.DerbyInner, derbyPath), 0, 0, 4));
        var exportDir = tempDir.resolve("structure_derby");

        try {
            try (var conn = way.stores.getLink("derby_app");
                 Statement st = conn.createStatement()) {
                st.executeUpdate("CREATE SCHEMA erp");
                st.executeUpdate("CREATE SEQUENCE erp.seq_item AS INT START WITH 1 INCREMENT BY 1");
                st.executeUpdate("CREATE TABLE erp.parents ("
                        + "id INT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY, "
                        + "code VARCHAR(40) NOT NULL, "
                        + "CONSTRAINT uq_parents_code UNIQUE (code))");
                st.executeUpdate("CREATE TABLE erp.items ("
                        + "id INT PRIMARY KEY, "
                        + "parent_id INT NOT NULL, "
                        + "qty INT DEFAULT 1 NOT NULL, "
                        + "CONSTRAINT fk_items_parent FOREIGN KEY (parent_id) REFERENCES erp.parents(id) ON DELETE CASCADE, "
                        + "CONSTRAINT chk_items_qty CHECK (qty > 0))");
                // Use a non-FK column: Derby merges indexes matching an FK's exact column list into the FK backing conglomerate
                st.executeUpdate("CREATE INDEX erp.idx_items_qty ON erp.items (qty)");
                st.executeUpdate("CREATE VIEW erp.v_items AS "
                        + "SELECT i.id, p.code, i.qty FROM erp.items i JOIN erp.parents p ON p.id = i.parent_id");
                st.executeUpdate("CREATE FUNCTION erp.abs_val(x INT) RETURNS INT "
                        + "LANGUAGE JAVA PARAMETER STYLE JAVA NO SQL EXTERNAL NAME 'java.lang.Math.abs'");
                st.executeUpdate("CREATE PROCEDURE erp.noop_proc() "
                        + "LANGUAGE JAVA PARAMETER STYLE JAVA NO SQL EXTERNAL NAME 'java.lang.System.gc'");
                st.executeUpdate("CREATE TRIGGER erp.trg_items_ai AFTER INSERT ON erp.items "
                        + "FOR EACH STATEMENT UPDATE erp.items SET qty = qty WHERE id = -1");
            }

            var res = OrdersBas.exportStructure(way, "derby_app", exportDir);
            assertEquals("DERBY", res.dialect);
            assertTrue(res.supportedKinds.containsAll(List.of(
                    "SCHEMA", "TYPE", "SEQUENCE", "TABLE", "INDEX", "VIEW", "FUNCTION", "PROCEDURE", "TRIGGER")));

            assertTrue(Files.isRegularFile(exportDir.resolve("01_schemas/ERP.sql")));
            assertFalse(Files.exists(exportDir.resolve("01_schemas/APP.sql")));
            assertTrue(Files.isRegularFile(exportDir.resolve("05_sequences/ERP.SEQ_ITEM.sql")));
            assertTrue(Files.isRegularFile(exportDir.resolve("07_tables/ERP.PARENTS.sql")));
            assertTrue(Files.isRegularFile(exportDir.resolve("07_tables/ERP.ITEMS.sql")));
            assertTrue(Files.isRegularFile(exportDir.resolve("08_indexes/ERP.IDX_ITEMS_QTY.sql")));
            assertTrue(Files.isRegularFile(exportDir.resolve("09_views/ERP.V_ITEMS.sql")));
            assertTrue(Files.isRegularFile(exportDir.resolve("11_functions/ERP.ABS_VAL.sql")));
            assertTrue(Files.isRegularFile(exportDir.resolve("12_procedures/ERP.NOOP_PROC.sql")));
            assertTrue(Files.isRegularFile(exportDir.resolve("14_triggers/ERP.TRG_ITEMS_AI.sql")));

            // Verify no SYS* tables leaked
            try (var stream = Files.list(exportDir.resolve("07_tables"))) {
                var tableFiles = stream.map(p -> p.getFileName().toString().toUpperCase()).toList();
                assertTrue(tableFiles.stream().noneMatch(n -> n.startsWith("SYS")));
            }

            // Verify no duplicate CREATE VIEW CREATE VIEW
            var viewDdl = Files.readString(exportDir.resolve("09_views/ERP.V_ITEMS.sql"), StandardCharsets.UTF_8);
            assertFalse(viewDdl.toUpperCase().contains("CREATE VIEW CREATE VIEW"), viewDdl);
            assertTrue(viewDdl.toUpperCase().contains("CREATE VIEW"));
        } finally {
            way.stores.closeAll();
            try {
                DriverManager.getConnection("jdbc:derby:" + derbyPath + ";shutdown=true");
            } catch (Exception ignore) {
            }
        }
    }

    @Test
    void dialectCapabilitiesGenericExtractorCollisionsAndValidation() throws Exception {
        // Dialect capabilities
        assertEquals(
                Set.of(BasStructureKind.TABLE, BasStructureKind.INDEX, BasStructureKind.VIEW, BasStructureKind.TRIGGER),
                BasStructureExporter.extractorFor(MigDialect.SQLITE).supportedKinds());
        assertTrue(BasStructureExporter.extractorFor(MigDialect.POSTGRESQL).supportedKinds()
                .containsAll(Set.of(BasStructureKind.EXTENSION, BasStructureKind.MATERIALIZED_VIEW,
                        BasStructureKind.DOMAIN, BasStructureKind.TYPE, BasStructureKind.SEQUENCE)));
        assertFalse(BasStructureExporter.extractorFor(MigDialect.POSTGRESQL).supportedKinds()
                .contains(BasStructureKind.EVENT));
        assertTrue(BasStructureExporter.extractorFor(MigDialect.MYSQL).supportedKinds()
                .contains(BasStructureKind.EVENT));
        assertFalse(BasStructureExporter.extractorFor(MigDialect.MYSQL).supportedKinds()
                .contains(BasStructureKind.MATERIALIZED_VIEW));
        assertTrue(BasStructureExporter.extractorFor(MigDialect.FIREBIRD).supportedKinds()
                .containsAll(Set.of(BasStructureKind.DOMAIN, BasStructureKind.EXCEPTION, BasStructureKind.PACKAGE)));

        // Sanitization & collision disambiguation
        assertEquals("a_b_c", BasStructureExporter.sanitizeFileName("a/b:c"));
        assertEquals("_CON", BasStructureExporter.sanitizeFileName("CON"));
        assertEquals("_nul.sql", BasStructureExporter.sanitizeFileName("nul.sql"));

        var overloaded = List.of(
                new BasStructureItem(BasStructureKind.FUNCTION, "public", "calc", "integer", "CREATE FUNCTION public.calc(integer) RETURNS integer AS $$ SELECT $1 $$ LANGUAGE sql;"),
                new BasStructureItem(BasStructureKind.FUNCTION, "public", "calc", "text", "CREATE FUNCTION public.calc(text) RETURNS text AS $$ SELECT $1 $$ LANGUAGE sql;"));
        var paths = BasStructureExporter.assignRelativePaths(overloaded);
        assertEquals(2, paths.size());
        assertNotEquals(paths.get(0), paths.get(1));
        assertTrue(paths.get(0).startsWith("11_functions/public.calc_"));
        assertTrue(paths.get(1).startsWith("11_functions/public.calc_"));

        // Generic extractor against SQLite
        var dbPath = tempDir.resolve("generic.sdb").toAbsolutePath().toString();
        var way = newWayToRun(new BasedWays(new BasedLink("gen_db", Based.SQLiteLocal, dbPath), 0, 1, 2));
        try (var conn = way.stores.getLink("gen_db");
             Statement st = conn.createStatement()) {
            st.executeUpdate("CREATE TABLE notes (id INTEGER PRIMARY KEY, title TEXT NOT NULL)");
            st.executeUpdate("CREATE INDEX idx_notes_title ON notes (title)");
            st.executeUpdate("CREATE VIEW v_notes AS SELECT id, title FROM notes");
            var genItems = new BasStructureGenericExtractor().extract(conn);
            assertTrue(genItems.stream().anyMatch(i -> i.kind() == BasStructureKind.TABLE && "notes".equals(i.name())));
            assertTrue(genItems.stream().anyMatch(i -> i.kind() == BasStructureKind.INDEX && "idx_notes_title".equals(i.name())));
            assertTrue(genItems.stream().anyMatch(i -> i.kind() == BasStructureKind.VIEW && "v_notes".equals(i.name())));
        }

        // Error handling
        var notFound = assertThrows(BasException.class,
                () -> OrdersBas.exportStructure(way, "missing", tempDir.resolve("out")));
        assertEquals(404, notFound.httpStatus);
        assertEquals("BASE_NOT_FOUND", notFound.errorCode);

        assertEquals(400, assertThrows(BasException.class,
                () -> OrdersBas.exportStructure(way, " ", tempDir.resolve("out"))).httpStatus);
        assertEquals(400, assertThrows(BasException.class,
                () -> OrdersBas.exportStructure(way, "gen_db", "")).httpStatus);

        var fileInsteadOfDir = tempDir.resolve("not_a_dir.txt");
        Files.writeString(fileInsteadOfDir, "file", StandardCharsets.UTF_8);
        assertEquals(400, assertThrows(BasException.class,
                () -> OrdersBas.exportStructure(way, "gen_db", fileInsteadOfDir)).httpStatus);
        assertNotNull(OrdersBas.exportStructure(way, "gen_db", "relative_out").manifestFile);
        assertTrue(Files.isRegularFile(tempDir.resolve("relative_out/manifest.json")));
    }

    @Test
    void representExportsIntoRepresentDirActualSubfolder() throws Exception {
        var absMigDir = tempDir.resolve("abs_migrations");
        var absDb = tempDir.resolve("rep_abs.sdb").toAbsolutePath().toString();
        var relDb = tempDir.resolve("rep_rel.sdb").toAbsolutePath().toString();
        var noDirDb = tempDir.resolve("rep_nodir.sdb").toAbsolutePath().toString();

        var way = newWayToRun(
                new BasedWays(new BasedLink("rep_abs", Based.SQLiteLocal, absDb), 0, 1, 2, absMigDir.toString()),
                new BasedWays(new BasedLink("rep_rel", Based.SQLiteLocal, relDb), 0, 1, 2, "rel_migrations"),
                new BasedWays(new BasedLink("rep_nodir", Based.SQLiteLocal, noDirDb), 0, 1, 2));

        try (var conn = way.stores.getLink("rep_abs");
             Statement st = conn.createStatement()) {
            st.executeUpdate("CREATE TABLE accounts (id INTEGER PRIMARY KEY, code TEXT NOT NULL)");
        }
        try (var conn = way.stores.getLink("rep_rel");
             Statement st = conn.createStatement()) {
            st.executeUpdate("CREATE TABLE ledgers (id INTEGER PRIMARY KEY, label TEXT NOT NULL)");
        }
        try (var conn = way.stores.getLink("rep_nodir");
             Statement st = conn.createStatement()) {
            st.executeUpdate("CREATE TABLE defaults_tbl (id INTEGER PRIMARY KEY, note TEXT)");
        }

        // Absolute representDir -> <absMigDir>/actual
        var res1 = OrdersBas.represent(way, "rep_abs");
        assertEquals("rep_abs", res1.base);
        assertEquals(1, res1.totalObjects);
        assertEquals(List.of("07_tables/accounts.sql"), res1.createdFiles);
        assertTrue(Files.isRegularFile(absMigDir.resolve("actual/manifest.json")));
        assertTrue(Files.isRegularFile(absMigDir.resolve("actual/07_tables/accounts.sql")));

        // Re-running updates in place (adds new table, keeps existing unchanged)
        try (var conn = way.stores.getLink("rep_abs");
             Statement st = conn.createStatement()) {
            st.executeUpdate("CREATE TABLE entries (id INTEGER PRIMARY KEY, account_id INTEGER)");
        }
        var res2 = OrdersBas.represent(way, "rep_abs");
        assertEquals(List.of("07_tables/entries.sql"), res2.createdFiles);
        assertEquals(List.of("07_tables/accounts.sql"), res2.unchangedFiles);
        assertTrue(Files.isRegularFile(absMigDir.resolve("actual/07_tables/entries.sql")));

        // Relative representDir resolves against setup.serverFolder
        var resRel = OrdersBas.represent(way, "rep_rel");
        assertEquals(1, resRel.totalObjects);
        assertTrue(Files.isRegularFile(tempDir.resolve("rel_migrations/actual/manifest.json")));
        assertTrue(Files.isRegularFile(tempDir.resolve("rel_migrations/actual/07_tables/ledgers.sql")));

        // Missing representDir defaults to <current_dir>/bas/<name>/actual
        var resDefault = OrdersBas.represent(way, "rep_nodir");
        assertEquals("rep_nodir", resDefault.base);
        assertEquals(1, resDefault.totalObjects);
        assertEquals(List.of("07_tables/defaults_tbl.sql"), resDefault.createdFiles);
        assertTrue(Files.isRegularFile(tempDir.resolve("bas/rep_nodir/actual/manifest.json")));
        assertTrue(Files.isRegularFile(tempDir.resolve("bas/rep_nodir/actual/07_tables/defaults_tbl.sql")));
        assertNull(resDefault.migrations);
        assertFalse(Files.exists(tempDir.resolve("bas/rep_nodir/history")));

        // Error cases
        var notFound = assertThrows(BasException.class, () -> OrdersBas.represent(way, "missing"));
        assertEquals(404, notFound.httpStatus);
        assertEquals("BASE_NOT_FOUND", notFound.errorCode);

        assertEquals(400, assertThrows(BasException.class, () -> OrdersBas.represent(way, " ")).httpStatus);
    }

    @Test
    void representAlsoExportsMigrationsIntoHistorySubfolder() throws Exception {
        var customMigDir = tempDir.resolve("custom_mig");
        var customDb = tempDir.resolve("mig_hist_custom.sdb").toAbsolutePath().toString();
        var defaultDb = tempDir.resolve("mig_hist_default.sdb").toAbsolutePath().toString();

        var way = newWayToRun(
                new BasedWays(new BasedLink("mig_custom", Based.SQLiteLocal, customDb), 0, 1, 4, customMigDir.toString()),
                new BasedWays(new BasedLink("mig_default", Based.SQLiteLocal, defaultDb), 0, 1, 4));
        var rootUser = new User();
        rootUser.name = "root";
        rootUser.pass = "secret";
        rootUser.home = tempDir.resolve("home_root").toString();
        rootUser.master = true;
        rootUser.fixNulls();
        var actor = new Authed(rootUser, null, way);
        var engine = new MigEngine();

        // Setup custom base with migration history
        engine.init(way, actor, "mig_custom");
        var r1 = new MigRegisterReq();
        r1.base = "mig_custom";
        r1.version = "001";
        r1.name = "create_users";
        r1.upSql = "CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT NOT NULL);";
        r1.downSql = "DROP TABLE users;";
        engine.register(way, actor, r1);
        var u1 = new MigUpgradeReq();
        u1.base = "mig_custom";
        u1.toVersion = "latest";
        engine.upgrade(way, actor, u1);

        // Setup default-dir base with migration history
        engine.init(way, actor, "mig_default");
        var rd = new MigRegisterReq();
        rd.base = "mig_default";
        rd.version = "001";
        rd.name = "create_notes";
        rd.upSql = "CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT);";
        engine.register(way, actor, rd);
        var ud = new MigUpgradeReq();
        ud.base = "mig_default";
        ud.toVersion = "latest";
        engine.upgrade(way, actor, ud);

        // Represent custom base -> actual/ + history/
        var resCustom = OrdersBas.represent(way, "mig_custom");
        assertNotNull(resCustom.migrations);
        assertEquals("HEALTHY", resCustom.migrations.state);
        assertEquals(1, resCustom.migrations.definitionsCount);
        assertTrue(Files.isRegularFile(customMigDir.resolve("actual/manifest.json")));
        assertTrue(Files.isRegularFile(customMigDir.resolve("actual/07_tables/users.sql")));
        assertTrue(Files.isRegularFile(customMigDir.resolve("history/manifest.json")));
        assertTrue(Files.isRegularFile(customMigDir.resolve("history/state.json")));
        assertTrue(Files.isRegularFile(customMigDir.resolve("history/definitions/001__create_users/up.sql")));
        assertTrue(Files.isRegularFile(customMigDir.resolve("history/definitions/001__create_users/down.sql")));
        assertTrue(Files.isRegularFile(customMigDir.resolve("history/history/log.jsonl")));
        assertTrue(Files.isDirectory(customMigDir.resolve("history/history/runs")));

        // Represent default base -> bas/<name>/actual + bas/<name>/history
        var resDefault = OrdersBas.represent(way, "mig_default");
        assertNotNull(resDefault.migrations);
        assertTrue(Files.isRegularFile(tempDir.resolve("bas/mig_default/actual/07_tables/notes.sql")));
        assertTrue(Files.isRegularFile(tempDir.resolve("bas/mig_default/history/manifest.json")));
        assertTrue(Files.isRegularFile(tempDir.resolve("bas/mig_default/history/definitions/001__create_notes/up.sql")));

        // Add 2nd migration and re-represent -> incremental update on both actual/ and history/
        var r2 = new MigRegisterReq();
        r2.base = "mig_custom";
        r2.version = "002";
        r2.name = "create_roles";
        r2.upSql = "CREATE TABLE roles (id INTEGER PRIMARY KEY, name TEXT NOT NULL);";
        r2.downSql = "DROP TABLE roles;";
        engine.register(way, actor, r2);
        engine.upgrade(way, actor, u1);

        var resCustom2 = OrdersBas.represent(way, "mig_custom");
        assertEquals(List.of("07_tables/roles.sql"), resCustom2.createdFiles);
        assertTrue(resCustom2.migrations.createdFiles.contains("definitions/002__create_roles/up.sql"));
        assertTrue(resCustom2.migrations.unchangedFiles.contains("definitions/001__create_users/up.sql"));
        assertTrue(resCustom2.migrations.updatedFiles.contains("state.json"));
        assertTrue(Files.isRegularFile(customMigDir.resolve("actual/07_tables/roles.sql")));
        assertTrue(Files.isRegularFile(customMigDir.resolve("history/definitions/002__create_roles/up.sql")));
    }

}
