package br.com.pointel.qin_sunset.hook;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

import org.apache.commons.io.IOUtils;
import org.eclipse.jetty.servlet.ServletContextHandler;
import org.eclipse.jetty.servlet.ServletHolder;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import com.google.gson.JsonParseException;

import br.com.pointel.qin_sunset.core.Authed;
import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.ords.OrdersBas;
import br.com.pointel.qin_sunset.swap.BasErrorRes;
import br.com.pointel.qin_sunset.swap.BasStructureExportReq;
import br.com.pointel.qin_sunset.work.BasException;
import br.com.pointel.qin_sunset.work.Runner;
import br.com.pointel.wiz_jarch.data.BasedWays;
import br.com.pointel.wiz_jarch.mage.WizData;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/** Registers database configuration and structure-management endpoints. */
public class ServesBas {

    private static final Logger log = LoggerFactory.getLogger(ServesBas.class);

    private ServesBas() {}

    /**
     * Registers base listing, configuration CRUD, structure, and representation routes.
     *
     * @param context servlet context receiving the routes
     */
    public static void init(ServletContextHandler context) {
        initList(context);
        initCrud(context);
        initStructure(context);
        initRepresent(context);
    }

    private static void initList(ServletContextHandler context) {
        context.addServlet(new ServletHolder(new HttpServlet() {
            @Override
            protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                var wayToRun = Runner.getWayToRun(req);
                if (wayToRun == null) {
                    resp.sendError(HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Server does not have a way to run");
                    return;
                }
                if (!Boolean.TRUE.equals(wayToRun.airWays.setup.servesBas)) {
                    resp.sendError(HttpServletResponse.SC_FORBIDDEN, "Server does not allow database access");
                    return;
                }
                var authed = Runner.getAuthed(wayToRun, req);
                if (authed == null) {
                    resp.sendError(HttpServletResponse.SC_FORBIDDEN, "You must be logged");
                    return;
                }
                resp.setCharacterEncoding("UTF-8");
                resp.setContentType("text/plain");
                resp.getWriter().print(OrdersBas.list(wayToRun, authed));
            }
        }), "/list/base");
    }

    private static void initCrud(ServletContextHandler context) {
        context.addServlet(new ServletHolder(new HttpServlet() {
            @Override
            protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, (wayToRun, authed) -> {
                    var name = extractBaseName(req);
                    if (name == null) {
                        var all = OrdersBas.getAll(wayToRun);
                        writeJson(resp, HttpServletResponse.SC_OK, all.toString());
                    } else {
                        var found = OrdersBas.get(wayToRun, name);
                        writeJson(resp, HttpServletResponse.SC_OK, found.toString());
                    }
                });
            }

            @Override
            protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, (wayToRun, authed) -> {
                    if (extractBaseName(req) != null) {
                        throw new BasException(HttpServletResponse.SC_METHOD_NOT_ALLOWED, "METHOD_NOT_ALLOWED",
                                "Use POST /base to create a base or PUT /base/{name} to update one");
                    }
                    var incoming = readBaseBody(req);
                    var created = OrdersBas.create(wayToRun, incoming);
                    writeJson(resp, HttpServletResponse.SC_CREATED, created.toString());
                });
            }

            @Override
            protected void doPut(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, (wayToRun, authed) -> {
                    var name = extractBaseName(req);
                    if (name == null) {
                        throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_REQUEST",
                                "Base name is required in path: PUT /base/{name}");
                    }
                    var incoming = readBaseBody(req);
                    var updated = OrdersBas.update(wayToRun, name, incoming);
                    writeJson(resp, HttpServletResponse.SC_OK, updated.toString());
                });
            }

            @Override
            protected void doDelete(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, (wayToRun, authed) -> {
                    var name = extractBaseName(req);
                    if (name == null) {
                        throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_REQUEST",
                                "Base name is required in path: DELETE /base/{name}");
                    }
                    var deleted = OrdersBas.delete(wayToRun, name);
                    writeJson(resp, HttpServletResponse.SC_OK, deleted.toString());
                });
            }
        }), "/base/*");
    }

    private static void initStructure(ServletContextHandler context) {
        context.addServlet(new ServletHolder(new HttpServlet() {
            @Override
            protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, (wayToRun, authed) -> {
                    if (req.getCharacterEncoding() == null) {
                        req.setCharacterEncoding(StandardCharsets.UTF_8.name());
                    }
                    var body = IOUtils.toString(req.getReader());
                    if (body == null || body.isBlank()) {
                        throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_REQUEST",
                                "Request body must not be empty");
                    }
                    var exportReq = BasStructureExportReq.fromChars(body);
                    if (exportReq == null) {
                        throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_JSON",
                                "Invalid JSON payload");
                    }
                    var res = OrdersBas.exportStructure(wayToRun, exportReq.base, exportReq.folder);
                    writeJson(resp, HttpServletResponse.SC_OK, res.toString());
                });
            }
        }), "/bas/structure");
    }

    private static void initRepresent(ServletContextHandler context) {
        context.addServlet(new ServletHolder(new HttpServlet() {
            @Override
            protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, (wayToRun, authed) -> {
                    var base = readBaseNameFromBodyOrParam(req);
                    var res = OrdersBas.represent(wayToRun, base);
                    writeJson(resp, HttpServletResponse.SC_OK, res.toString());
                });
            }
        }), "/bas/represent");
    }

    private static String readBaseNameFromBodyOrParam(HttpServletRequest req) throws IOException, BasException {
        if (req.getCharacterEncoding() == null) {
            req.setCharacterEncoding(StandardCharsets.UTF_8.name());
        }
        var raw = IOUtils.toString(req.getReader());
        var trimmed = raw != null ? raw.trim() : "";
        if (trimmed.isEmpty()) {
            return req.getParameter("base");
        }
        if (trimmed.startsWith("{")) {
            var dto = BasStructureExportReq.fromChars(trimmed);
            if (dto == null) {
                throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_JSON", "Invalid JSON payload");
            }
            return dto.base;
        }
        if (trimmed.startsWith("[")) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_JSON",
                    "Expected JSON object or base name string");
        }
        if (trimmed.startsWith("\"") && trimmed.endsWith("\"")) {
            return WizData.fromJson(trimmed, String.class);
        }
        return trimmed;
    }

    @FunctionalInterface
    private interface BasAction {
        void run(WayToRun wayToRun, Authed authed) throws Exception;
    }

    private static void handle(HttpServletRequest req, HttpServletResponse resp, BasAction action) throws IOException {
        var wayToRun = Runner.getWayToRun(req);
        if (wayToRun == null) {
            writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "SERVER_MISCONFIGURED",
                    "Server does not have a way to run");
            return;
        }
        if (!Boolean.TRUE.equals(wayToRun.airWays.setup.servesBas)) {
            writeError(resp, HttpServletResponse.SC_FORBIDDEN, "FORBIDDEN",
                    "Server does not allow database access");
            return;
        }
        var authed = Runner.getAuthed(wayToRun, req);
        if (authed == null) {
            writeError(resp, HttpServletResponse.SC_FORBIDDEN, "UNAUTHENTICATED",
                    "You must be logged");
            return;
        }
        if (!authed.isMaster()) {
            writeError(resp, HttpServletResponse.SC_FORBIDDEN, "FORBIDDEN",
                    "You must be a master user");
            return;
        }
        try {
            action.run(wayToRun, authed);
        } catch (BasException e) {
            writeJson(resp, e.httpStatus, e.toErrorRes().toString());
        } catch (JsonParseException e) {
            writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "INVALID_JSON",
                    "Invalid JSON payload: " + e.getMessage());
        } catch (Exception e) {
            log.error("Unexpected error on bases endpoint {}", req.getRequestURI(), e);
            writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "INTERNAL_ERROR",
                    e.getMessage() != null ? e.getMessage() : e.getClass().getName());
        }
    }

    private static String extractBaseName(HttpServletRequest req) throws BasException {
        var pathInfo = req.getPathInfo();
        if (pathInfo == null || pathInfo.isEmpty() || "/".equals(pathInfo)) {
            return null;
        }
        var rawName = pathInfo.startsWith("/") ? pathInfo.substring(1) : pathInfo;
        if (rawName.isBlank()) {
            return null;
        }
        if (rawName.contains("/")) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_REQUEST",
                    "Invalid base path: base name must not contain '/'");
        }
        return rawName;
    }

    private static BasedWays readBaseBody(HttpServletRequest req) throws IOException, BasException {
        if (req.getCharacterEncoding() == null) {
            req.setCharacterEncoding(StandardCharsets.UTF_8.name());
        }
        var body = IOUtils.toString(req.getReader());
        if (body == null || body.isBlank()) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_REQUEST",
                    "Request body must not be empty");
        }
        var parsed = BasedWays.fromChars(body);
        if (parsed == null) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_JSON",
                    "Invalid JSON payload");
        }
        return parsed;
    }

    private static void writeError(HttpServletResponse resp, int status, String code, String message) throws IOException {
        var err = new BasErrorRes(status, code, message, null);
        writeJson(resp, status, err.toString());
    }

    private static void writeJson(HttpServletResponse resp, int status, String json) throws IOException {
        resp.setCharacterEncoding(StandardCharsets.UTF_8.name());
        resp.setContentType("application/json; charset=UTF-8");
        resp.setStatus(status);
        resp.getWriter().print(json);
    }

}
