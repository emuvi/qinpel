package br.com.pointel.qin_sunset.bas;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.List;

import org.eclipse.jetty.server.Server;
import org.eclipse.jetty.server.ServerConnector;
import org.eclipse.jetty.servlet.ServletContextHandler;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import br.com.pointel.qin_sunset.Service;
import br.com.pointel.qin_sunset.core.AirWays;
import br.com.pointel.qin_sunset.core.Allow;
import br.com.pointel.qin_sunset.core.AllowBas;
import br.com.pointel.qin_sunset.core.Authed;
import br.com.pointel.qin_sunset.core.Groups;
import br.com.pointel.qin_sunset.core.Setup;
import br.com.pointel.qin_sunset.core.User;
import br.com.pointel.qin_sunset.core.Users;
import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.hook.ServesBas;
import br.com.pointel.qin_sunset.hook.ServesUtl;
import br.com.pointel.qin_sunset.hook.ServesWay;
import br.com.pointel.qin_sunset.ords.OrdersBas;
import br.com.pointel.qin_sunset.swap.BasErrorRes;
import br.com.pointel.qin_sunset.swap.BasStructureExportReq;
import br.com.pointel.qin_sunset.swap.BasStructureExportRes;
import br.com.pointel.qin_sunset.swap.MigRegisterReq;
import br.com.pointel.qin_sunset.swap.MigUpgradeReq;
import br.com.pointel.qin_sunset.swap.TryAuth;
import br.com.pointel.qin_sunset.work.MigEngine;
import br.com.pointel.wiz_jarch.data.Based;
import br.com.pointel.wiz_jarch.data.BasedJdbc;
import br.com.pointel.wiz_jarch.data.BasedLink;
import br.com.pointel.wiz_jarch.data.BasedWays;
import br.com.pointel.wiz_jarch.data.Bases;
import br.com.pointel.wiz_jarch.data.DataListArray;

public class ServesBasHttpTest {

    @TempDir
    Path tempDir;

    private Server server;
    private int port;
    private WayToRun wayToRun;
    private Path basesFile;

    private void startEmbeddedServer(boolean servesBas) throws Exception {
        var setup = new Setup();
        setup.serverFolder = tempDir.toString();
        setup.servesBas = servesBas;
        setup.fixNullsAndEnvs();

        var initialBases = new Bases();
        initialBases.add(new BasedWays(
                new BasedLink("base_a", Based.SQLiteLocal, tempDir.resolve("base_a.sdb").toAbsolutePath().toString()),
                1, 5, 10));
        basesFile = tempDir.resolve("bases.json");
        OrdersBas.persistBases(basesFile.toFile(), initialBases);

        var runtimeBases = Bases.fromChars(Files.readString(basesFile, StandardCharsets.UTF_8));
        runtimeBases.fixNulls();
        runtimeBases.fixEnvs();

        var users = new Users();
        var root = new User();
        root.name = "root";
        root.pass = "rootpass";
        root.home = tempDir.resolve("home_root").toString();
        root.master = true;
        root.fixNulls();
        users.add(root);

        var operator = new User();
        operator.name = "operator";
        operator.pass = "oppass";
        operator.home = tempDir.resolve("home_op").toString();
        operator.master = false;
        operator.allowList = new DataListArray<>();
        var allowA = new Allow();
        allowA.allowBas = new AllowBas("base_a", true);
        operator.allowList.add(allowA);
        operator.fixNulls();
        users.add(operator);

        var airWays = new AirWays(
                setup, tempDir.resolve("setup.json").toFile(),
                runtimeBases, basesFile.toFile(),
                users, tempDir.resolve("users.json").toFile(),
                new Groups(), tempDir.resolve("groups.json").toFile());
        wayToRun = new WayToRun(airWays);

        server = new Server(0);
        var context = new ServletContextHandler(ServletContextHandler.SESSIONS);
        context.setContextPath("");
        server.setHandler(context);
        context.setAttribute(Service.KEY_QIN_SUNSET_WAY_TO_RUN, wayToRun);
        ServesUtl.init(context, setup);
        ServesBas.init(context);
        ServesWay.init(context);
        server.start();
        port = ((ServerConnector) server.getConnectors()[0]).getLocalPort();
    }

    @AfterEach
    void stopServer() throws Exception {
        if (wayToRun != null) {
            wayToRun.stores.closeAll();
        }
        if (server != null) {
            server.stop();
        }
    }

    private HttpClient newClient() {
        return HttpClient.newBuilder()
                .cookieHandler(new CookieManager(null, CookiePolicy.ACCEPT_ALL))
                .build();
    }

    private HttpResponse<String> get(HttpClient client, String path) throws Exception {
        var req = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + path))
                .GET()
                .build();
        return client.send(req, HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> post(HttpClient client, String path, String body) throws Exception {
        var req = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json; charset=UTF-8")
                .POST(HttpRequest.BodyPublishers.ofString(body, StandardCharsets.UTF_8))
                .build();
        return client.send(req, HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> put(HttpClient client, String path, String body) throws Exception {
        var req = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json; charset=UTF-8")
                .PUT(HttpRequest.BodyPublishers.ofString(body, StandardCharsets.UTF_8))
                .build();
        return client.send(req, HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> delete(HttpClient client, String path) throws Exception {
        var req = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + path))
                .DELETE()
                .build();
        return client.send(req, HttpResponse.BodyHandlers.ofString());
    }

    private void login(HttpClient client, String user, String pass) throws Exception {
        var res = post(client, "/enter", new TryAuth(user, pass).toString());
        assertEquals(200, res.statusCode());
    }

    @Test
    void fullHttpCrudSecurityPersistenceAndValidation() throws Exception {
        startEmbeddedServer(true);

        var anonClient = newClient();
        assertEquals(403, get(anonClient, "/list/base").statusCode());
        assertEquals(403, get(anonClient, "/base").statusCode());
        assertEquals(403, get(anonClient, "/base/base_a").statusCode());
        assertEquals(403, post(anonClient, "/base", "{}").statusCode());
        assertEquals(403, put(anonClient, "/base/base_a", "{}").statusCode());
        assertEquals(403, delete(anonClient, "/base/base_a").statusCode());

        // Non-master user with AllowBas(base_a, true)
        var opClient = newClient();
        login(opClient, "operator", "oppass");
        var opList = get(opClient, "/list/base");
        assertEquals(200, opList.statusCode());
        assertEquals(java.util.List.of("base_a"), Arrays.stream(opList.body().split("\n")).filter(s -> !s.isBlank()).toList());

        assertEquals(403, get(opClient, "/base").statusCode());
        assertEquals(403, get(opClient, "/base/base_a").statusCode());
        assertEquals(403, post(opClient, "/base", "{}").statusCode());
        assertEquals(403, put(opClient, "/base/base_a", "{}").statusCode());
        assertEquals(403, delete(opClient, "/base/base_a").statusCode());

        // Master user full CRUD flow
        var rootClient = newClient();
        login(rootClient, "root", "rootpass");

        var listAllNoSlash = get(rootClient, "/base");
        assertEquals(200, listAllNoSlash.statusCode());
        assertEquals(1, Bases.fromChars(listAllNoSlash.body()).size());

        var listAllTrailingSlash = get(rootClient, "/base/");
        assertEquals(200, listAllTrailingSlash.statusCode());
        assertEquals(1, Bases.fromChars(listAllTrailingSlash.body()).size());

        var getA = get(rootClient, "/base/base_a");
        assertEquals(200, getA.statusCode());
        assertEquals("base_a", BasedWays.fromChars(getA.body()).getName());
        assertEquals(404, get(rootClient, "/base/not_here").statusCode());

        // POST /base -> 201 Created
        var baseB = new BasedWays(
                new BasedJdbc("base_b", "jdbc:sqlite:" + tempDir.resolve("base_b.sdb").toAbsolutePath()),
                0, 3, 6);
        var postB = post(rootClient, "/base", baseB.toString());
        assertEquals(201, postB.statusCode());
        assertEquals("base_b", BasedWays.fromChars(postB.body()).getName());

        // Duplicate POST -> 409 Conflict
        var dupB = post(rootClient, "/base", baseB.toString());
        assertEquals(409, dupB.statusCode());
        assertEquals("BASE_ALREADY_EXISTS", BasErrorRes.fromChars(dupB.body()).errorCode);

        // Invalid JSON / empty body / unknown enum / invalid pool -> 400
        assertEquals(400, post(rootClient, "/base", "{not json").statusCode());
        assertEquals(400, post(rootClient, "/base", "   ").statusCode());
        assertEquals(400, post(rootClient, "/base",
                "{\"dataLink\":{\"name\":\"bad_enum\",\"base\":\"UnknownDB\"}}").statusCode());
        assertEquals(400, post(rootClient, "/base",
                "{\"dataLink\":{\"name\":\"bad_pool\",\"base\":\"SQLiteMemory\"},\"poolMinIdle\":5,\"poolMaxIdle\":2,\"poolMaxTotal\":10}").statusCode());

        // POST /base/{name} -> 405 Method Not Allowed
        var postWithName = post(rootClient, "/base/base_b", baseB.toString());
        assertEquals(405, postWithName.statusCode());
        assertEquals("METHOD_NOT_ALLOWED", BasErrorRes.fromChars(postWithName.body()).errorCode);

        // PUT /base/{name} with omitted name in body defaults to path name
        var putOmittedName = put(rootClient, "/base/base_b",
                "{\"dataLink\":{\"base\":\"SQLiteMemory\"},\"poolMinIdle\":0,\"poolMaxIdle\":2,\"poolMaxTotal\":4}");
        assertEquals(200, putOmittedName.statusCode());
        var updatedB = BasedWays.fromChars(putOmittedName.body());
        assertEquals("base_b", updatedB.getName());
        assertEquals(Based.SQLiteMemory, updatedB.dataLink.base);

        // PUT /base/{name} rename to base_b2
        var renameB = put(rootClient, "/base/base_b",
                new BasedWays(new BasedLink("base_b2", Based.SQLiteMemory), 0, 2, 4).toString());
        assertEquals(200, renameB.statusCode());
        assertEquals("base_b2", BasedWays.fromChars(renameB.body()).getName());
        assertEquals(404, get(rootClient, "/base/base_b").statusCode());
        assertEquals(200, get(rootClient, "/base/base_b2").statusCode());

        // Rename collision -> 409
        assertEquals(409, put(rootClient, "/base/base_b2",
                new BasedWays(new BasedLink("base_a", Based.SQLiteMemory), 0, 2, 4).toString()).statusCode());

        // PUT missing -> 404, PUT without name -> 400
        assertEquals(404, put(rootClient, "/base/missing",
                new BasedWays(new BasedLink("missing", Based.SQLiteMemory), 0, 2, 4).toString()).statusCode());
        assertEquals(400, put(rootClient, "/base",
                new BasedWays(new BasedLink("x", Based.SQLiteMemory), 0, 2, 4).toString()).statusCode());

        // DELETE without name -> 400, multi-segment path -> 400
        assertEquals(400, delete(rootClient, "/base").statusCode());
        assertEquals(400, get(rootClient, "/base/a/b").statusCode());

        // Special characters in base name: space (%20) and plus (%2B)
        var spaceBase = new BasedWays(new BasedLink("my base", Based.SQLiteMemory), 0, 1, 2);
        var plusBase = new BasedWays(new BasedLink("my+base", Based.SQLiteMemory), 0, 1, 2);
        assertEquals(201, post(rootClient, "/base", spaceBase.toString()).statusCode());
        assertEquals(201, post(rootClient, "/base", plusBase.toString()).statusCode());
        assertEquals(200, get(rootClient, "/base/my%20base").statusCode());
        assertEquals(200, get(rootClient, "/base/my%2Bbase").statusCode());
        assertEquals(200, put(rootClient, "/base/my%2Bbase",
                new BasedWays(new BasedLink("my+base", Based.SQLiteMemory), 1, 3, 5).toString()).statusCode());

        // Verify /list/base and /way/bases reflect live state and disk state
        var rootList = get(rootClient, "/list/base");
        assertEquals(200, rootList.statusCode());
        var listed = Arrays.stream(rootList.body().split("\n")).filter(s -> !s.isBlank()).toList();
        assertTrue(listed.containsAll(java.util.List.of("base_a", "base_b2", "my base", "my+base")));
        assertFalse(listed.contains("base_b"));

        var wayBasesRes = get(rootClient, "/way/bases");
        assertEquals(200, wayBasesRes.statusCode());
        var getAllRes = get(rootClient, "/base");
        assertEquals(Bases.fromChars(getAllRes.body()), Bases.fromChars(wayBasesRes.body()));

        // Delete special & renamed bases
        assertEquals(200, delete(rootClient, "/base/my%20base").statusCode());
        assertEquals(200, delete(rootClient, "/base/my%2Bbase").statusCode());
        var delB2 = delete(rootClient, "/base/base_b2");
        assertEquals(200, delB2.statusCode());
        assertEquals("base_b2", BasedWays.fromChars(delB2.body()).getName());
        assertEquals(404, delete(rootClient, "/base/base_b2").statusCode());

        var diskFinal = Bases.fromChars(Files.readString(basesFile, StandardCharsets.UTF_8));
        assertEquals(1, diskFinal.size());
        assertNotNull(diskFinal.getFromName("base_a"));
    }

    @Test
    void rejectsAllEndpointsWith403WhenServesBasIsDisabled() throws Exception {
        startEmbeddedServer(false);
        var rootClient = newClient();
        login(rootClient, "root", "rootpass");

        assertEquals(403, get(rootClient, "/list/base").statusCode());
        assertEquals(403, get(rootClient, "/base").statusCode());
        assertEquals(403, get(rootClient, "/base/base_a").statusCode());
        assertEquals(403, post(rootClient, "/base", "{}").statusCode());
        assertEquals(403, put(rootClient, "/base/base_a", "{}").statusCode());
        assertEquals(403, delete(rootClient, "/base/base_a").statusCode());
        assertEquals(403, post(rootClient, "/bas/structure",
                new BasStructureExportReq("base_a", "out").toString()).statusCode());
        assertEquals(403, post(rootClient, "/bas/represent", "base_a").statusCode());
    }

    @Test
    void structureExportEndpointEnforcesAuthValidationAndExportsFiles() throws Exception {
        startEmbeddedServer(true);

        // Seed schema on base_a
        try (var conn = wayToRun.stores.getLink("base_a");
             var st = conn.createStatement()) {
            st.executeUpdate("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT NOT NULL)");
            st.executeUpdate("CREATE VIEW v_products AS SELECT id, name FROM products");
        }

        // Anonymous -> 403
        var anonClient = newClient();
        assertEquals(403, post(anonClient, "/bas/structure",
                new BasStructureExportReq("base_a", "http_struct").toString()).statusCode());

        // Non-master -> 403
        var opClient = newClient();
        login(opClient, "operator", "oppass");
        assertEquals(403, post(opClient, "/bas/structure",
                new BasStructureExportReq("base_a", "http_struct").toString()).statusCode());

        // Master -> validation errors & export
        var rootClient = newClient();
        login(rootClient, "root", "rootpass");

        assertEquals(400, post(rootClient, "/bas/structure", "{}").statusCode());
        assertEquals(400, post(rootClient, "/bas/structure",
                new BasStructureExportReq("base_a", " ").toString()).statusCode());
        assertEquals(404, post(rootClient, "/bas/structure",
                new BasStructureExportReq("unknown", "http_struct").toString()).statusCode());

        var exportRes = post(rootClient, "/bas/structure",
                new BasStructureExportReq("base_a", "http_struct").toString());
        assertEquals(200, exportRes.statusCode());
        var parsed = BasStructureExportRes.fromChars(exportRes.body());
        assertEquals("base_a", parsed.base);
        assertEquals("SQLITE", parsed.dialect);
        assertEquals(2, parsed.totalObjects);
        assertEquals(2, parsed.createdFiles.size());
        assertTrue(Files.isRegularFile(tempDir.resolve("http_struct/07_tables/products.sql")));
        assertTrue(Files.isRegularFile(tempDir.resolve("http_struct/09_views/v_products.sql")));
        assertTrue(Files.isRegularFile(tempDir.resolve("http_struct/manifest.json")));

        // Repeat export -> all unchanged
        var exportRes2 = post(rootClient, "/bas/structure",
                new BasStructureExportReq("base_a", "http_struct").toString());
        assertEquals(200, exportRes2.statusCode());
        var parsed2 = BasStructureExportRes.fromChars(exportRes2.body());
        assertTrue(parsed2.createdFiles.isEmpty());
        assertTrue(parsed2.updatedFiles.isEmpty());
        assertEquals(2, parsed2.unchangedFiles.size());
    }

    @Test
    void representEndpointEnforcesAuthValidationAndExportsToRepresentDirActual() throws Exception {
        startEmbeddedServer(true);

        // Configure a base with representDir and seed a table
        var rootClient = newClient();
        login(rootClient, "root", "rootpass");

        var repBase = new BasedWays(
                new BasedLink("rep_base", Based.SQLiteLocal, tempDir.resolve("rep_base.sdb").toAbsolutePath().toString()),
                0, 2, 4, "rep_migrations");
        assertEquals(201, post(rootClient, "/base", repBase.toString()).statusCode());

        try (var conn = wayToRun.stores.getLink("rep_base");
             var st = conn.createStatement()) {
            st.executeUpdate("CREATE TABLE records (id INTEGER PRIMARY KEY, val TEXT NOT NULL)");
        }

        // Also initialize & apply a migration on rep_base so represent exports history/ too
        var rootUser = wayToRun.airWays.users.get(0);
        var rootAuthed = new Authed(rootUser, null, wayToRun);
        var migEngine = new MigEngine();
        migEngine.init(wayToRun, rootAuthed, "rep_base");
        var migReg = new MigRegisterReq();
        migReg.base = "rep_base";
        migReg.version = "001";
        migReg.name = "create_audits";
        migReg.upSql = "CREATE TABLE audits (id INTEGER PRIMARY KEY, note TEXT);";
        migEngine.register(wayToRun, rootAuthed, migReg);
        var migUp = new MigUpgradeReq();
        migUp.base = "rep_base";
        migUp.toVersion = "latest";
        migEngine.upgrade(wayToRun, rootAuthed, migUp);

        // Anonymous -> 403
        var anonClient = newClient();
        assertEquals(403, post(anonClient, "/bas/represent", "rep_base").statusCode());

        // Non-master -> 403
        var opClient = newClient();
        login(opClient, "operator", "oppass");
        assertEquals(403, post(opClient, "/bas/represent", "rep_base").statusCode());

        // Missing representDir on base_a defaults to <current_dir>/bas/base_a/actual
        try (var conn = wayToRun.stores.getLink("base_a");
             var st = conn.createStatement()) {
            st.executeUpdate("CREATE TABLE default_items (id INTEGER PRIMARY KEY, title TEXT NOT NULL)");
        }
        var defaultRes = post(rootClient, "/bas/represent", "base_a");
        assertEquals(200, defaultRes.statusCode());
        var parsedDefault = BasStructureExportRes.fromChars(defaultRes.body());
        assertEquals("base_a", parsedDefault.base);
        assertEquals(List.of("07_tables/default_items.sql"), parsedDefault.createdFiles);
        assertTrue(Files.isRegularFile(tempDir.resolve("bas/base_a/actual/07_tables/default_items.sql")));
        assertTrue(Files.isRegularFile(tempDir.resolve("bas/base_a/actual/manifest.json")));

        // Blank / missing / unknown base
        assertEquals(400, post(rootClient, "/bas/represent", "   ").statusCode());
        assertEquals(400, post(rootClient, "/bas/represent", "{}").statusCode());
        assertEquals(404, post(rootClient, "/bas/represent", "unknown_base").statusCode());

        // Plain text base name -> 200 OK (exports actual/ and history/)
        var resPlain = post(rootClient, "/bas/represent", "rep_base");
        assertEquals(200, resPlain.statusCode());
        var parsedPlain = BasStructureExportRes.fromChars(resPlain.body());
        assertEquals("rep_base", parsedPlain.base);
        assertTrue(parsedPlain.createdFiles.contains("07_tables/records.sql"));
        assertTrue(parsedPlain.createdFiles.contains("07_tables/audits.sql"));
        assertNotNull(parsedPlain.migrations);
        assertEquals(1, parsedPlain.migrations.definitionsCount);
        assertTrue(Files.isRegularFile(tempDir.resolve("rep_migrations/actual/07_tables/records.sql")));
        assertTrue(Files.isRegularFile(tempDir.resolve("rep_migrations/actual/manifest.json")));
        assertTrue(Files.isRegularFile(tempDir.resolve("rep_migrations/history/manifest.json")));
        assertTrue(Files.isRegularFile(tempDir.resolve("rep_migrations/history/definitions/001__create_audits/up.sql")));

        // JSON object body -> 200 OK (unchanged)
        var resJson = post(rootClient, "/bas/represent", "{\"base\":\"rep_base\"}");
        assertEquals(200, resJson.statusCode());
        var parsedJson = BasStructureExportRes.fromChars(resJson.body());
        assertTrue(parsedJson.unchangedFiles.contains("07_tables/records.sql"));
        assertTrue(parsedJson.migrations.createdFiles.isEmpty());
        assertTrue(parsedJson.migrations.updatedFiles.isEmpty());

        // Query param with empty body -> 200 OK (unchanged)
        var resParam = post(rootClient, "/bas/represent?base=rep_base", "");
        assertEquals(200, resParam.statusCode());
        assertTrue(BasStructureExportRes.fromChars(resParam.body()).unchangedFiles.contains("07_tables/records.sql"));
    }

}
