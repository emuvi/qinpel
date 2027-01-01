package br.com.pointel.qin_sunset.hook;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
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

import org.eclipse.jetty.server.Server;
import org.eclipse.jetty.server.ServerConnector;
import org.eclipse.jetty.servlet.ServletContextHandler;
import org.eclipse.jetty.servlet.ServletHolder;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import br.com.pointel.qin_sunset.Service;
import br.com.pointel.qin_sunset.core.AirWays;
import br.com.pointel.qin_sunset.core.Allow;
import br.com.pointel.qin_sunset.core.AllowApp;
import br.com.pointel.qin_sunset.core.AllowDir;
import br.com.pointel.qin_sunset.core.Groups;
import br.com.pointel.qin_sunset.core.Issued;
import br.com.pointel.qin_sunset.core.Setup;
import br.com.pointel.qin_sunset.core.User;
import br.com.pointel.qin_sunset.core.Users;
import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.swap.IssuedAnswer;
import br.com.pointel.qin_sunset.swap.Logged;
import br.com.pointel.qin_sunset.swap.PathList;
import br.com.pointel.qin_sunset.swap.TryAuth;
import br.com.pointel.wiz_jarch.data.Bases;
import br.com.pointel.wiz_jarch.data.DataListArray;

class HookHttpTest {

    @TempDir
    Path tempDir;

    private Server server;
    private Setup setup;
    private WayToRun runtime;
    private URI baseUri;

    @BeforeEach
    void startServer() throws Exception {
        setup = new Setup();
        setup.serverFolder = tempDir.toString();
        setup.servesApp = true;
        setup.servesCmd = true;
        setup.servesDir = true;
        setup.servesGiz = true;
        setup.servesPub = true;
        setup.servesBas = true;
        setup.servesReg = true;
        setup.fixNulls();
        setup.configMap.put("theme", "server");
        setup.redirectMap.put("/old", "/ping");

        var user = new User();
        user.name = "operator";
        user.pass = "test-password";
        user.home = tempDir.resolve("home").toString();
        user.allowList = new DataListArray<>();
        var appGrant = new Allow();
        appGrant.allowApp = new AllowApp("allowed");
        user.allowList.add(appGrant);
        user.fixNulls();
        user.configMap.put("theme", "user");
        var users = new Users();
        users.add(user);

        runtime = new WayToRun(new AirWays(setup, null, new Bases(), null,
                users, null, new Groups(), null));
        server = new Server();
        var connector = new ServerConnector(server);
        connector.setHost("127.0.0.1");
        connector.setPort(0);
        server.addConnector(connector);
        var context = new ServletContextHandler(ServletContextHandler.SESSIONS);
        context.setContextPath("/");
        context.setAttribute(Service.KEY_QIN_SUNSET_WAY_TO_RUN, runtime);
        server.setHandler(context);
        ServesUtl.init(context, setup);
        ServesApp.init(context);
        ServesCmd.init(context);
        ServesDir.init(context);
        ServesGiz.init(context);
        ServesReg.init(context);
        context.addServlet(new ServletHolder(new ServesPub()), "/pub/*");
        server.start();
        baseUri = URI.create("http://127.0.0.1:" + connector.getLocalPort());
    }

    @AfterEach
    void stopServer() throws Exception {
        if (server != null) {
            server.stop();
        }
        if (runtime != null) {
            runtime.stores.closeAll();
        }
    }

    private HttpClient client() {
        return HttpClient.newBuilder()
                .cookieHandler(new CookieManager(null, CookiePolicy.ACCEPT_ALL))
                .build();
    }

    private HttpResponse<String> send(HttpClient client, String method, String path, String body) throws Exception {
        var builder = HttpRequest.newBuilder(baseUri.resolve(path));
        if ("POST".equals(method)) {
            builder.header("Content-Type", "application/json; charset=UTF-8")
                    .POST(HttpRequest.BodyPublishers.ofString(body, StandardCharsets.UTF_8));
        } else {
            builder.method(method, HttpRequest.BodyPublishers.noBody());
        }
        return client.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private Logged login(HttpClient client) throws Exception {
        var response = send(client, "POST", "/enter", new TryAuth("operator", "test-password").toString());
        assertEquals(200, response.statusCode());
        return Logged.fromChars(response.body());
    }

    @Test
    void utilityRoutesHandleSessionConfigRedirectAndIssuedOutput() throws Exception {
        var client = client();
        assertEquals("pong", send(client, "GET", "/ping", null).body());
        assertEquals("en", send(client, "GET", "/lang", null).body());
        assertEquals("<--NO_USER_LOGGED-->", send(client, "GET", "/logged", null).body());
        assertEquals("server", send(client, "GET", "/config/theme", null).body());
        assertEquals(403, send(client, "POST", "/issued", "{}").statusCode());
        assertEquals(403, send(client, "POST", "/enter", new TryAuth("operator", "wrong").toString()).statusCode());

        var logged = login(client);
        assertEquals("operator", send(client, "GET", "/logged", null).body());
        assertEquals("user", send(client, "GET", "/config/theme", null).body());
        var redirect = send(client, "GET", "/old", null);
        assertEquals(302, redirect.statusCode());
        assertTrue(redirect.headers().firstValue("location").orElseThrow().endsWith("/ping"));

        var issued = new Issued();
        issued.addOutLine("first");
        issued.addOutLine("second");
        issued.setResultCode(0);
        issued.setDone();
        runtime.authedMap.getAuthed(logged.token).addIssued("task", issued);
        var response = send(client, "POST", "/issued",
                "{\"token\":\"task\",\"askOutLinesFrom\":1,\"askIsDone\":true,\"askResultCode\":true}");
        assertEquals(200, response.statusCode());
        var answer = IssuedAnswer.fromChars(response.body());
        assertArrayEquals(new String[] {"second"}, answer.outLinesFrom);
        assertEquals(Boolean.TRUE, answer.isDone);
        assertEquals(Integer.valueOf(0), answer.resultCode);
        assertEquals(400, send(client, "POST", "/issued", "{\"token\":\"missing\"}").statusCode());
    }

    @Test
    void applicationListingAndServingRespectSessionAndGrant() throws Exception {
        Files.createDirectories(tempDir.resolve("app").resolve("allowed"));
        Files.createDirectories(tempDir.resolve("app").resolve("other"));
        Files.writeString(tempDir.resolve("app").resolve("allowed").resolve("index.txt"), "allowed content");
        Files.writeString(tempDir.resolve("app").resolve("other").resolve("index.txt"), "other content");
        var client = client();
        assertEquals(403, send(client, "GET", "/list/app", null).statusCode());
        assertEquals(403, send(client, "GET", "/app/allowed/index.txt", null).statusCode());
        login(client);
        var list = send(client, "GET", "/list/app", null);
        assertEquals(200, list.statusCode());
        assertEquals("allowed", list.body().trim());
        var file = send(client, "GET", "/app/allowed/index.txt", null);
        assertEquals(200, file.statusCode());
        assertEquals("allowed content", file.body());
        assertEquals(403, send(client, "GET", "/app/other/index.txt", null).statusCode());
        assertEquals(404, send(client, "GET", "/app/allowed/missing.txt", null).statusCode());
        setup.servesApp = false;
        assertEquals(403, send(client, "GET", "/list/app", null).statusCode());
    }

    @Test
    void operationalRoutesEnforceFlagsSessionsAndInputValidation() throws Exception {
        var client = client();
        for (var path : new String[] {"/list/cmd", "/list/giz"}) {
            assertEquals(403, send(client, "GET", path, null).statusCode(), path);
        }
        for (var path : new String[] {"/cmd/run", "/giz/run", "/dir/list", "/reg/top"}) {
            assertEquals(403, send(client, "POST", path, "{}").statusCode(), path);
        }
        login(client);
        for (var path : new String[] {"/list/cmd", "/list/giz"}) {
            var response = send(client, "GET", path, null);
            assertEquals(200, response.statusCode(), path);
            assertEquals("", response.body(), path);
        }
        for (var path : new String[] {"/cmd/run", "/giz/run"}) {
            assertEquals(400, send(client, "POST", path, "{}").statusCode(), path);
            assertEquals(403, send(client, "POST", path, "{\"name\":\"ungranted\"}").statusCode(), path);
        }
        assertEquals(403, send(client, "POST", "/dir/list", "{}").statusCode());
        assertEquals(403, send(client, "POST", "/reg/top", "{}").statusCode());
        setup.servesCmd = false;
        setup.servesGiz = false;
        setup.servesDir = false;
        setup.servesReg = false;
        for (var path : new String[] {"/cmd/run", "/giz/run", "/dir/list", "/reg/top"}) {
            assertEquals(403, send(client, "POST", path, "{}").statusCode(), path);
        }
    }

    @Test
    void readOnlyDirectoryGrantPermitsListingButNotCreation() throws Exception {
        var home = tempDir.resolve("home");
        Files.writeString(home.resolve("note.txt"), "hello");
        var grant = new Allow();
        grant.allowDir = new AllowDir(home.toAbsolutePath().toString(), false);
        runtime.airWays.users.get(0).allowList.add(grant);
        var client = client();
        login(client);

        var response = send(client, "POST", "/dir/list", "{}");
        assertEquals(200, response.statusCode());
        var listing = PathList.fromChars(response.body());
        assertEquals(home.toAbsolutePath().normalize().toString(), Path.of(listing.path).normalize().toString());
        assertEquals(1, listing.list.size());
        assertEquals("note.txt", listing.list.get(0).name);
        assertEquals(403, send(client, "POST", "/dir/new", "{\"path\":\"child\"}").statusCode());
        assertTrue(Files.notExists(home.resolve("child")));
    }

    @Test
    void publicFileSupportsHeadConditionalAndRangeRequests() throws Exception {
        Files.createDirectories(tempDir.resolve("pub"));
        Files.writeString(tempDir.resolve("pub").resolve("sample.txt"), "0123456789");
        var client = client();
        var response = send(client, "GET", "/pub/sample.txt", null);
        assertEquals(200, response.statusCode());
        assertEquals("0123456789", response.body());
        var head = send(client, "HEAD", "/pub/sample.txt", null);
        assertEquals(200, head.statusCode());
        assertTrue(head.body().isEmpty());
        var conditional = HttpRequest.newBuilder(baseUri.resolve("/pub/sample.txt"))
                .header("If-None-Match", response.headers().firstValue("etag").orElseThrow()).GET().build();
        assertEquals(304, client.send(conditional, HttpResponse.BodyHandlers.ofString()).statusCode());
        var range = HttpRequest.newBuilder(baseUri.resolve("/pub/sample.txt"))
                .header("Range", "bytes=2-4").GET().build();
        var partial = client.send(range, HttpResponse.BodyHandlers.ofString());
        assertEquals(206, partial.statusCode());
        assertEquals("234", partial.body());
        assertEquals("bytes 2-4/10", partial.headers().firstValue("content-range").orElseThrow());
        assertEquals(404, send(client, "GET", "/pub/missing.txt", null).statusCode());
        setup.servesPub = false;
        assertEquals(403, send(client, "GET", "/pub/sample.txt", null).statusCode());
    }
}
