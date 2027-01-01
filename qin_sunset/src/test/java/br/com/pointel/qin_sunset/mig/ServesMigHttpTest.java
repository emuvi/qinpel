package br.com.pointel.qin_sunset.mig;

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
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.PreparedStatement;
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
import br.com.pointel.qin_sunset.core.Groups;
import br.com.pointel.qin_sunset.core.Setup;
import br.com.pointel.qin_sunset.core.User;
import br.com.pointel.qin_sunset.core.Users;
import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.hook.ServesMig;
import br.com.pointel.qin_sunset.hook.ServesUtl;
import br.com.pointel.qin_sunset.swap.MigBaseReq;
import br.com.pointel.qin_sunset.swap.MigDefinitionsReq;
import br.com.pointel.qin_sunset.swap.MigDefinitionsRes;
import br.com.pointel.qin_sunset.swap.MigDowngradeReq;
import br.com.pointel.qin_sunset.swap.MigErrorRes;
import br.com.pointel.qin_sunset.swap.MigExecRes;
import br.com.pointel.qin_sunset.swap.MigExportReq;
import br.com.pointel.qin_sunset.swap.MigExportRes;
import br.com.pointel.qin_sunset.swap.MigHistoryRes;
import br.com.pointel.qin_sunset.swap.MigImportReq;
import br.com.pointel.qin_sunset.swap.MigImportRes;
import br.com.pointel.qin_sunset.swap.MigInitRes;
import br.com.pointel.qin_sunset.swap.MigPlanReq;
import br.com.pointel.qin_sunset.swap.MigPlanRes;
import br.com.pointel.qin_sunset.swap.MigRegisterReq;
import br.com.pointel.qin_sunset.swap.MigStatusRes;
import br.com.pointel.qin_sunset.swap.MigUnlockRes;
import br.com.pointel.qin_sunset.swap.MigUpgradeReq;
import br.com.pointel.qin_sunset.swap.MigValidateRes;
import br.com.pointel.qin_sunset.swap.TryAuth;
import br.com.pointel.wiz_jarch.data.Based;
import br.com.pointel.wiz_jarch.data.BasedLink;
import br.com.pointel.wiz_jarch.data.BasedWays;
import br.com.pointel.wiz_jarch.data.Bases;
import br.com.pointel.wiz_jarch.data.DataListArray;

public class ServesMigHttpTest {

    @TempDir
    Path tempDir;

    private Server server;
    private int port;
    private WayToRun wayToRun;
    private Setup setup;

    private void startEmbeddedServer(boolean servesMig) throws Exception {
        setup = new Setup();
        setup.serverFolder = tempDir.toString();
        setup.servesBas = true;
        setup.servesMig = servesMig;
        setup.fixNullsAndEnvs();

        var bases = new Bases();
        bases.add(new BasedWays(
                new BasedLink("base_a", Based.SQLiteLocal, tempDir.resolve("base_a.sdb").toAbsolutePath().toString()),
                0, 0, 5));
        bases.add(new BasedWays(
                new BasedLink("base_b", Based.SQLiteLocal, tempDir.resolve("base_b.sdb").toAbsolutePath().toString()),
                0, 0, 5));

        var users = new Users();
        var root = new User();
        root.name = "root";
        root.pass = "rootpass";
        root.home = tempDir.resolve("home_root").toString();
        root.master = true;
        root.fixNulls();
        users.add(root);

        var viewer = new User();
        viewer.name = "viewer";
        viewer.pass = "viewpass";
        viewer.home = tempDir.resolve("home_viewer").toString();
        viewer.master = false;
        viewer.allowList = new DataListArray<>();
        var allowA = new Allow();
        allowA.allowBas = new AllowBas("base_a", false);
        viewer.allowList.add(allowA);
        viewer.fixNulls();
        users.add(viewer);

        var airWays = new AirWays(
                setup, tempDir.resolve("setup.json").toFile(),
                bases, tempDir.resolve("bases.json").toFile(),
                users, tempDir.resolve("users.json").toFile(),
                new Groups(), tempDir.resolve("groups.json").toFile());
        wayToRun = new WayToRun(airWays);

        server = new Server(0);
        var context = new ServletContextHandler(ServletContextHandler.SESSIONS);
        context.setContextPath("");
        server.setHandler(context);
        context.setAttribute(Service.KEY_QIN_SUNSET_WAY_TO_RUN, wayToRun);
        ServesUtl.init(context, setup);
        ServesMig.init(context);
        server.start();
        port = ((ServerConnector) server.getConnectors()[0]).getLocalPort();
    }

    @AfterEach
    void stopServer() throws Exception {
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
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();
        return client.send(req, HttpResponse.BodyHandlers.ofString());
    }

    private void login(HttpClient client, String user, String pass) throws Exception {
        var res = post(client, "/enter", new TryAuth(user, pass).toString());
        assertEquals(200, res.statusCode());
    }

    @Test
    void fullHttpLifecycleAndErrorResponses() throws Exception {
        startEmbeddedServer(true);
        var rootClient = newClient();

        // Unauthenticated requests are rejected with 403
        var unauth = get(rootClient, "/mig/status?base=base_a");
        assertEquals(403, unauth.statusCode());

        login(rootClient, "root", "rootpass");

        // Unknown base returns 404
        var notFound = get(rootClient, "/mig/status?base=missing_base");
        assertEquals(404, notFound.statusCode());
        assertEquals("BASE_NOT_FOUND", MigErrorRes.fromChars(notFound.body()).errorCode);

        // Init base_a -> 201 Created, second call -> 200 OK
        var initResp = post(rootClient, "/mig/init", new MigBaseReq("base_a").toString());
        assertEquals(201, initResp.statusCode());
        var initRes = MigInitRes.fromChars(initResp.body());
        assertTrue(initRes.initialized);
        assertEquals(4, initRes.createdTables.size());

        var initAgain = post(rootClient, "/mig/init", "base_a");
        assertEquals(200, initAgain.statusCode());

        // Register v1 -> 201 Created
        var reg1 = new MigRegisterReq();
        reg1.base = "base_a";
        reg1.version = "001";
        reg1.name = "create_accounts";
        reg1.upSql = "CREATE TABLE accounts (id INTEGER PRIMARY KEY, title TEXT NOT NULL);";
        reg1.downSql = "DROP TABLE accounts;";
        var regResp = post(rootClient, "/mig/register", reg1.toString());
        assertEquals(201, regResp.statusCode());

        // Idempotent register -> 200 OK
        assertEquals(200, post(rootClient, "/mig/register", reg1.toString()).statusCode());

        // Definitions GET & POST
        var defsGet = get(rootClient, "/mig/definitions?base=base_a&includeSql=true");
        assertEquals(200, defsGet.statusCode());
        var defsRes = MigDefinitionsRes.fromChars(defsGet.body());
        assertEquals(1, defsRes.count);
        assertNotNull(defsRes.definitions.get(0).upSql);

        var defsPost = post(rootClient, "/mig/definitions", new MigDefinitionsReq("base_a", false).toString());
        assertEquals(200, defsPost.statusCode());
        assertEquals(1, MigDefinitionsRes.fromChars(defsPost.body()).count);

        // Status -> HEALTHY, 1 pending
        var stResp = get(rootClient, "/mig/status?base=base_a");
        assertEquals(200, stResp.statusCode());
        var status = MigStatusRes.fromChars(stResp.body());
        assertEquals("HEALTHY", status.state);
        assertEquals(1, status.pendingCount);

        // Plan upgrade
        var planResp = post(rootClient, "/mig/plan", new MigPlanReq("base_a", "UPGRADE", "latest", null).toString());
        assertEquals(200, planResp.statusCode());
        var plan = MigPlanRes.fromChars(planResp.body());
        assertTrue(plan.canExecute);
        assertEquals(1, plan.items.size());

        // Upgrade
        var upReq = new MigUpgradeReq();
        upReq.base = "base_a";
        upReq.toVersion = "latest";
        var upResp = post(rootClient, "/mig/upgrade", upReq.toString());
        assertEquals(200, upResp.statusCode());
        var upExec = MigExecRes.fromChars(upResp.body());
        assertEquals(List.of("001"), upExec.versions);

        // Validate -> 200 OK
        var valResp = post(rootClient, "/mig/validate", new MigBaseReq("base_a").toString());
        assertEquals(200, valResp.statusCode());
        assertTrue(MigValidateRes.fromChars(valResp.body()).valid);

        // Viewer with AllowBas(base_a, false) can read status/history on base_a, cannot write or read base_b
        var viewerClient = newClient();
        login(viewerClient, "viewer", "viewpass");
        assertEquals(200, get(viewerClient, "/mig/status?base=base_a").statusCode());
        assertEquals(403, get(viewerClient, "/mig/status?base=base_b").statusCode());
        assertEquals(403, post(viewerClient, "/mig/upgrade", upReq.toString()).statusCode());

        // Downgrade as root
        var dgReq = new MigDowngradeReq();
        dgReq.base = "base_a";
        dgReq.steps = 1;
        dgReq.confirmDestructive = true;
        dgReq.reason = "test rollback";
        var dgResp = post(rootClient, "/mig/downgrade", dgReq.toString());
        assertEquals(200, dgResp.statusCode());
        assertEquals(List.of("001"), MigExecRes.fromChars(dgResp.body()).versions);

        // History via GET query params
        var histResp = get(rootClient, "/mig/history?base=base_a&direction=DOWN");
        assertEquals(200, histResp.statusCode());
        var hist = MigHistoryRes.fromChars(histResp.body());
        assertEquals(1L, hist.total);
        assertEquals("001", hist.items.get(0).version);

        // Re-upgrade and tamper definition to verify /mig/validate returns 409 Conflict
        assertEquals(200, post(rootClient, "/mig/upgrade", upReq.toString()).statusCode());
        try (var conn = wayToRun.stores.getLink("base_a");
             PreparedStatement ps = conn.prepareStatement(
                     "UPDATE qinpel_mig_definitions SET up_sql = 'SELECT 1' WHERE version = '001'")) {
            ps.executeUpdate();
        }
        var badValResp = post(rootClient, "/mig/validate", new MigBaseReq("base_a").toString());
        assertEquals(409, badValResp.statusCode());
        assertFalse(MigValidateRes.fromChars(badValResp.body()).valid);

        // DELETE /mig/lock when no lock is held returns unlocked=false
        var delLockReq = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + "/mig/lock?base=base_a&force=true"))
                .DELETE()
                .build();
        var delLockResp = rootClient.send(delLockReq, HttpResponse.BodyHandlers.ofString());
        assertEquals(200, delLockResp.statusCode());
        assertFalse(MigUnlockRes.fromChars(delLockResp.body()).unlocked);
    }

    @Test
    void rejectsRequestsWith403WhenServesMigIsDisabled() throws Exception {
        startEmbeddedServer(false);
        var client = newClient();
        login(client, "root", "rootpass");

        var resp = get(client, "/mig/status?base=base_a");
        assertEquals(403, resp.statusCode());
        var err = MigErrorRes.fromChars(resp.body());
        assertNotNull(err);
        assertEquals("FORBIDDEN", err.errorCode);
        assertEquals(403, post(client, "/mig/export",
                new MigExportReq("base_a", "http_mig_exp").toString()).statusCode());
        assertEquals(403, post(client, "/mig/import",
                new MigImportReq("base_a", "http_mig_exp", true).toString()).statusCode());
    }

    @Test
    void exportEndpointEnforcesAuthValidationAndExportsFiles() throws Exception {
        startEmbeddedServer(true);

        // Unauthenticated -> 403
        var anonClient = newClient();
        assertEquals(403, post(anonClient, "/mig/export",
                new MigExportReq("base_a", "http_mig_exp").toString()).statusCode());

        // Non-master viewer -> 403
        var viewerClient = newClient();
        login(viewerClient, "viewer", "viewpass");
        assertEquals(403, post(viewerClient, "/mig/export",
                new MigExportReq("base_a", "http_mig_exp").toString()).statusCode());

        // Master -> validation & lifecycle
        var rootClient = newClient();
        login(rootClient, "root", "rootpass");

        // Uninitialized -> 409
        var uninitRes = post(rootClient, "/mig/export",
                new MigExportReq("base_a", "http_mig_exp").toString());
        assertEquals(409, uninitRes.statusCode());
        assertEquals("SCHEMA_NOT_INITIALIZED", MigErrorRes.fromChars(uninitRes.body()).errorCode);

        // Missing folder -> 400
        assertEquals(400, post(rootClient, "/mig/export",
                new MigExportReq("base_a", " ").toString()).statusCode());

        // Init, register, upgrade, export
        assertEquals(201, post(rootClient, "/mig/init", new MigBaseReq("base_a").toString()).statusCode());
        var reg = new MigRegisterReq();
        reg.base = "base_a";
        reg.version = "001";
        reg.name = "create_docs";
        reg.upSql = "CREATE TABLE docs (id INTEGER PRIMARY KEY, title TEXT NOT NULL);";
        reg.downSql = "DROP TABLE docs;";
        assertEquals(201, post(rootClient, "/mig/register", reg.toString()).statusCode());
        var up = new MigUpgradeReq();
        up.base = "base_a";
        up.toVersion = "latest";
        assertEquals(200, post(rootClient, "/mig/upgrade", up.toString()).statusCode());

        var expResp = post(rootClient, "/mig/export",
                new MigExportReq("base_a", "http_mig_exp").toString());
        assertEquals(200, expResp.statusCode());
        var expRes = MigExportRes.fromChars(expResp.body());
        assertEquals("base_a", expRes.base);
        assertEquals("HEALTHY", expRes.state);
        assertEquals(1, expRes.definitionsCount);
        assertTrue(Files.isRegularFile(tempDir.resolve("http_mig_exp/manifest.json")));
        assertTrue(Files.isRegularFile(tempDir.resolve("http_mig_exp/state.json")));
        assertTrue(Files.isRegularFile(tempDir.resolve("http_mig_exp/definitions/001__create_docs/up.sql")));
        assertTrue(Files.isRegularFile(tempDir.resolve("http_mig_exp/definitions/001__create_docs/down.sql")));
        assertTrue(Files.isRegularFile(tempDir.resolve("http_mig_exp/history/log.jsonl")));

        // Repeat export -> all unchanged
        var expResp2 = post(rootClient, "/mig/export",
                new MigExportReq("base_a", "http_mig_exp").toString());
        assertEquals(200, expResp2.statusCode());
        var expRes2 = MigExportRes.fromChars(expResp2.body());
        assertTrue(expRes2.createdFiles.isEmpty());
        assertTrue(expRes2.updatedFiles.isEmpty());
        assertTrue(expRes2.removedFiles.isEmpty());
        assertEquals(expRes.files.size(), expRes2.unchangedFiles.size());
    }

    @Test
    void importEndpointEnforcesAuthValidationAndImportsExportedMigrations() throws Exception {
        startEmbeddedServer(true);

        // Unauthenticated -> 403
        var anonClient = newClient();
        assertEquals(403, post(anonClient, "/mig/import",
                new MigImportReq("base_b", "http_imp_src", true).toString()).statusCode());

        // Non-master viewer -> 403
        var viewerClient = newClient();
        login(viewerClient, "viewer", "viewpass");
        assertEquals(403, post(viewerClient, "/mig/import",
                new MigImportReq("base_b", "http_imp_src", true).toString()).statusCode());

        // Master setup: init/register/export base_a, init base_b
        var rootClient = newClient();
        login(rootClient, "root", "rootpass");
        assertEquals(201, post(rootClient, "/mig/init", new MigBaseReq("base_a").toString()).statusCode());
        assertEquals(201, post(rootClient, "/mig/init", new MigBaseReq("base_b").toString()).statusCode());

        // Missing folder -> 404
        var missResp = post(rootClient, "/mig/import",
                new MigImportReq("base_b", "missing_dir", true).toString());
        assertEquals(404, missResp.statusCode());
        assertEquals("FOLDER_NOT_FOUND", MigErrorRes.fromChars(missResp.body()).errorCode);

        var reg = new MigRegisterReq();
        reg.base = "base_a";
        reg.version = "001";
        reg.name = "create_ledger";
        reg.upSql = "CREATE TABLE ledger (id INTEGER PRIMARY KEY, amount REAL NOT NULL);";
        reg.downSql = "DROP TABLE ledger;";
        assertEquals(201, post(rootClient, "/mig/register", reg.toString()).statusCode());
        assertEquals(200, post(rootClient, "/mig/export",
                new MigExportReq("base_a", "http_imp_src").toString()).statusCode());

        // Import into base_b -> 201 Created
        var impResp = post(rootClient, "/mig/import",
                new MigImportReq("base_b", "http_imp_src", true).toString());
        assertEquals(201, impResp.statusCode());
        var impRes = MigImportRes.fromChars(impResp.body());
        assertEquals("base_b", impRes.base);
        assertEquals(1, impRes.importedCount);
        assertEquals(0, impRes.alreadyExistedCount);

        // Repeat import -> 200 OK (already existed)
        var impResp2 = post(rootClient, "/mig/import",
                new MigImportReq("base_b", "http_imp_src", true).toString());
        assertEquals(200, impResp2.statusCode());
        var impRes2 = MigImportRes.fromChars(impResp2.body());
        assertEquals(0, impRes2.importedCount);
        assertEquals(1, impRes2.alreadyExistedCount);
    }

}
