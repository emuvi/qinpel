package br.com.pointel.qin_sunset.hook;

import java.io.IOException;

import org.apache.commons.io.IOUtils;
import org.eclipse.jetty.servlet.ServletContextHandler;
import org.eclipse.jetty.servlet.ServletHolder;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import com.google.gson.JsonSyntaxException;

import br.com.pointel.qin_sunset.core.Authed;
import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.ords.OrdersMig;
import br.com.pointel.qin_sunset.swap.MigBaseReq;
import br.com.pointel.qin_sunset.swap.MigBaselineReq;
import br.com.pointel.qin_sunset.swap.MigDefinitionsReq;
import br.com.pointel.qin_sunset.swap.MigDowngradeReq;
import br.com.pointel.qin_sunset.swap.MigErrorRes;
import br.com.pointel.qin_sunset.swap.MigExportReq;
import br.com.pointel.qin_sunset.swap.MigHistoryReq;
import br.com.pointel.qin_sunset.swap.MigImportReq;
import br.com.pointel.qin_sunset.swap.MigPlanReq;
import br.com.pointel.qin_sunset.swap.MigRegisterReq;
import br.com.pointel.qin_sunset.swap.MigRepairReq;
import br.com.pointel.qin_sunset.swap.MigUnlockReq;
import br.com.pointel.qin_sunset.swap.MigUpgradeReq;
import br.com.pointel.qin_sunset.work.MigException;
import br.com.pointel.qin_sunset.work.Runner;
import br.com.pointel.wiz_jarch.data.Data;
import br.com.pointel.wiz_jarch.mage.WizData;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/** Registers database migration management endpoints. */
public class ServesMig {

    private static final Logger log = LoggerFactory.getLogger(ServesMig.class);

    private ServesMig() {
    }

    /**
     * Registers the migration definition, execution, history, lock, and
     * import/export routes under {@code /mig}.
     *
     * @param context servlet context receiving the routes
     */
    public static void init(ServletContextHandler context) {
        initMigInit(context);
        initMigRegister(context);
        initMigDefinitions(context);
        initMigStatus(context);
        initMigPlan(context);
        initMigUpgrade(context);
        initMigDowngrade(context);
        initMigValidate(context);
        initMigHistory(context);
        initMigBaseline(context);
        initMigRepair(context);
        initMigUnlock(context);
        initMigLock(context);
        initMigExport(context);
        initMigImport(context);
    }

    private static void initMigInit(ServletContextHandler context) {
        context.addServlet(new ServletHolder(new HttpServlet() {
            @Override
            protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, true, (wayToRun, authed) -> {
                    var base = readBaseFromBodyOrParam(req);
                    var res = OrdersMig.init(wayToRun, authed, base);
                    int status = (res.createdTables != null && !res.createdTables.isEmpty())
                            ? HttpServletResponse.SC_CREATED
                            : HttpServletResponse.SC_OK;
                    writeJson(resp, status, res.toString());
                });
            }
        }), "/mig/init");
    }

    private static void initMigRegister(ServletContextHandler context) {
        context.addServlet(new ServletHolder(new HttpServlet() {
            @Override
            protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, true, (wayToRun, authed) -> {
                    var bodyReq = readJsonBody(req, MigRegisterReq.class);
                    var res = OrdersMig.register(wayToRun, authed, bodyReq);
                    int status = Boolean.TRUE.equals(res.alreadyExisted)
                            ? HttpServletResponse.SC_OK
                            : HttpServletResponse.SC_CREATED;
                    writeJson(resp, status, res.toString());
                });
            }
        }), "/mig/register");
    }

    private static void initMigDefinitions(ServletContextHandler context) {
        context.addServlet(new ServletHolder(new HttpServlet() {
            @Override
            protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, false, (wayToRun, authed) -> {
                    var base = req.getParameter("base");
                    var includeSql = Boolean.parseBoolean(req.getParameter("includeSql"));
                    requireBaseReadAccess(authed, base);
                    var res = OrdersMig.definitions(wayToRun, base, includeSql);
                    writeJson(resp, HttpServletResponse.SC_OK, res.toString());
                });
            }

            @Override
            protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, false, (wayToRun, authed) -> {
                    var bodyReq = readJsonBody(req, MigDefinitionsReq.class);
                    requireBaseReadAccess(authed, bodyReq.base);
                    var res = OrdersMig.definitions(wayToRun, bodyReq.base, Boolean.TRUE.equals(bodyReq.includeSql));
                    writeJson(resp, HttpServletResponse.SC_OK, res.toString());
                });
            }
        }), "/mig/definitions");
    }

    private static void initMigStatus(ServletContextHandler context) {
        context.addServlet(new ServletHolder(new HttpServlet() {
            @Override
            protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, false, (wayToRun, authed) -> {
                    var base = req.getParameter("base");
                    requireBaseReadAccess(authed, base);
                    var res = OrdersMig.status(wayToRun, base);
                    writeJson(resp, HttpServletResponse.SC_OK, res.toString());
                });
            }

            @Override
            protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, false, (wayToRun, authed) -> {
                    var base = readBaseFromBodyOrParam(req);
                    requireBaseReadAccess(authed, base);
                    var res = OrdersMig.status(wayToRun, base);
                    writeJson(resp, HttpServletResponse.SC_OK, res.toString());
                });
            }
        }), "/mig/status");
    }

    private static void initMigPlan(ServletContextHandler context) {
        context.addServlet(new ServletHolder(new HttpServlet() {
            @Override
            protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, false, (wayToRun, authed) -> {
                    var bodyReq = readJsonBody(req, MigPlanReq.class);
                    requireBaseReadAccess(authed, bodyReq.base);
                    var res = OrdersMig.plan(wayToRun, bodyReq);
                    writeJson(resp, HttpServletResponse.SC_OK, res.toString());
                });
            }
        }), "/mig/plan");
    }

    private static void initMigUpgrade(ServletContextHandler context) {
        context.addServlet(new ServletHolder(new HttpServlet() {
            @Override
            protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, true, (wayToRun, authed) -> {
                    var bodyReq = readJsonBody(req, MigUpgradeReq.class);
                    var res = OrdersMig.upgrade(wayToRun, authed, bodyReq);
                    writeJson(resp, HttpServletResponse.SC_OK, res.toString());
                });
            }
        }), "/mig/upgrade");
    }

    private static void initMigDowngrade(ServletContextHandler context) {
        context.addServlet(new ServletHolder(new HttpServlet() {
            @Override
            protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, true, (wayToRun, authed) -> {
                    var bodyReq = readJsonBody(req, MigDowngradeReq.class);
                    var res = OrdersMig.downgrade(wayToRun, authed, bodyReq);
                    writeJson(resp, HttpServletResponse.SC_OK, res.toString());
                });
            }
        }), "/mig/downgrade");
    }

    private static void initMigValidate(ServletContextHandler context) {
        context.addServlet(new ServletHolder(new HttpServlet() {
            @Override
            protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, false, (wayToRun, authed) -> {
                    var base = readBaseFromBodyOrParam(req);
                    requireBaseReadAccess(authed, base);
                    var res = OrdersMig.validate(wayToRun, base);
                    int status = Boolean.TRUE.equals(res.valid)
                            ? HttpServletResponse.SC_OK
                            : HttpServletResponse.SC_CONFLICT;
                    writeJson(resp, status, res.toString());
                });
            }
        }), "/mig/validate");
    }

    private static void initMigHistory(ServletContextHandler context) {
        context.addServlet(new ServletHolder(new HttpServlet() {
            @Override
            protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, false, (wayToRun, authed) -> {
                    var historyReq = new MigHistoryReq();
                    historyReq.base = req.getParameter("base");
                    historyReq.version = req.getParameter("version");
                    historyReq.direction = req.getParameter("direction");
                    historyReq.status = req.getParameter("status");
                    historyReq.runId = req.getParameter("runId");
                    historyReq.executedBy = req.getParameter("executedBy");
                    historyReq.from = req.getParameter("from");
                    historyReq.to = req.getParameter("to");
                    historyReq.limit = parseOptionalInt(req.getParameter("limit"), "limit");
                    historyReq.offset = parseOptionalInt(req.getParameter("offset"), "offset");
                    requireBaseReadAccess(authed, historyReq.base);
                    var res = OrdersMig.history(wayToRun, historyReq);
                    writeJson(resp, HttpServletResponse.SC_OK, res.toString());
                });
            }

            @Override
            protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, false, (wayToRun, authed) -> {
                    var bodyReq = readJsonBody(req, MigHistoryReq.class);
                    requireBaseReadAccess(authed, bodyReq.base);
                    var res = OrdersMig.history(wayToRun, bodyReq);
                    writeJson(resp, HttpServletResponse.SC_OK, res.toString());
                });
            }
        }), "/mig/history");
    }

    private static void initMigBaseline(ServletContextHandler context) {
        context.addServlet(new ServletHolder(new HttpServlet() {
            @Override
            protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, true, (wayToRun, authed) -> {
                    var bodyReq = readJsonBody(req, MigBaselineReq.class);
                    var res = OrdersMig.baseline(wayToRun, authed, bodyReq);
                    writeJson(resp, HttpServletResponse.SC_OK, res.toString());
                });
            }
        }), "/mig/baseline");
    }

    private static void initMigRepair(ServletContextHandler context) {
        context.addServlet(new ServletHolder(new HttpServlet() {
            @Override
            protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, true, (wayToRun, authed) -> {
                    var bodyReq = readJsonBody(req, MigRepairReq.class);
                    var res = OrdersMig.repair(wayToRun, authed, bodyReq);
                    writeJson(resp, HttpServletResponse.SC_OK, res.toString());
                });
            }
        }), "/mig/repair");
    }

    private static void initMigUnlock(ServletContextHandler context) {
        context.addServlet(new ServletHolder(new HttpServlet() {
            @Override
            protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, true, (wayToRun, authed) -> {
                    var bodyReq = readJsonBody(req, MigUnlockReq.class);
                    var res = OrdersMig.unlock(wayToRun, authed, bodyReq);
                    writeJson(resp, HttpServletResponse.SC_OK, res.toString());
                });
            }
        }), "/mig/unlock");
    }

    private static void initMigLock(ServletContextHandler context) {
        context.addServlet(new ServletHolder(new HttpServlet() {
            @Override
            protected void doDelete(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, true, (wayToRun, authed) -> {
                    var unlockReq = new MigUnlockReq();
                    unlockReq.base = req.getParameter("base");
                    unlockReq.force = Boolean.parseBoolean(req.getParameter("force"));
                    unlockReq.reason = req.getParameter("reason");
                    var res = OrdersMig.unlock(wayToRun, authed, unlockReq);
                    writeJson(resp, HttpServletResponse.SC_OK, res.toString());
                });
            }
        }), "/mig/lock");
    }

    private static void initMigExport(ServletContextHandler context) {
        context.addServlet(new ServletHolder(new HttpServlet() {
            @Override
            protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, true, (wayToRun, authed) -> {
                    var bodyReq = readJsonBody(req, MigExportReq.class);
                    var res = OrdersMig.export(wayToRun, bodyReq.base, bodyReq.folder);
                    writeJson(resp, HttpServletResponse.SC_OK, res.toString());
                });
            }
        }), "/mig/export");
    }

    private static void initMigImport(ServletContextHandler context) {
        context.addServlet(new ServletHolder(new HttpServlet() {
            @Override
            protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                handle(req, resp, true, (wayToRun, authed) -> {
                    var bodyReq = readJsonBody(req, MigImportReq.class);
                    var res = OrdersMig.importFromFolder(wayToRun, authed, bodyReq);
                    int status = (res.importedCount != null && res.importedCount > 0)
                            ? HttpServletResponse.SC_CREATED
                            : HttpServletResponse.SC_OK;
                    writeJson(resp, status, res.toString());
                });
            }
        }), "/mig/import");
    }

    @FunctionalInterface
    private interface MigAction {
        void run(WayToRun wayToRun, Authed authed) throws Exception;
    }

    private static void handle(
            HttpServletRequest req,
            HttpServletResponse resp,
            boolean requiresMaster,
            MigAction action) throws IOException {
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
        if (!Boolean.TRUE.equals(wayToRun.airWays.setup.servesMig)) {
            writeError(resp, HttpServletResponse.SC_FORBIDDEN, "FORBIDDEN",
                    "Server does not allow database migrations");
            return;
        }
        var authed = Runner.getAuthed(wayToRun, req);
        if (authed == null) {
            writeError(resp, HttpServletResponse.SC_FORBIDDEN, "UNAUTHENTICATED",
                    "You must be logged");
            return;
        }
        if (requiresMaster && !authed.isMaster()) {
            writeError(resp, HttpServletResponse.SC_FORBIDDEN, "FORBIDDEN",
                    "You must be a master user");
            return;
        }
        try {
            action.run(wayToRun, authed);
        } catch (MigException e) {
            writeJson(resp, e.httpStatus, e.toErrorRes().toString());
        } catch (JsonSyntaxException e) {
            writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "INVALID_JSON",
                    "Invalid JSON payload: " + e.getMessage());
        } catch (Exception e) {
            log.error("Unexpected error on migrations endpoint {}", req.getRequestURI(), e);
            writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "INTERNAL_ERROR",
                    e.getMessage() != null ? e.getMessage() : e.getClass().getName());
        }
    }

    private static void requireBaseReadAccess(Authed authed, String base) throws MigException {
        if (base != null && !base.isBlank() && !authed.isMaster() && !authed.isAllowedBas(base, false)) {
            throw new MigException(HttpServletResponse.SC_FORBIDDEN, "FORBIDDEN",
                    "You don't have access to base '" + base + "'", base);
        }
    }

    private static String readBaseFromBodyOrParam(HttpServletRequest req) throws IOException, MigException {
        var raw = IOUtils.toString(req.getReader());
        var trimmed = raw != null ? raw.trim() : "";
        if (trimmed.isEmpty()) {
            return req.getParameter("base");
        }
        if (trimmed.startsWith("{")) {
            var dto = MigBaseReq.fromChars(trimmed);
            if (dto == null) {
                throw new MigException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_JSON", "Invalid JSON payload");
            }
            return dto.base;
        }
        if (trimmed.startsWith("[")) {
            throw new MigException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_JSON", "Expected JSON object or base name string");
        }
        if (trimmed.startsWith("\"") && trimmed.endsWith("\"")) {
            return WizData.fromJson(trimmed, String.class);
        }
        return trimmed;
    }

    private static <T extends Data> T readJsonBody(HttpServletRequest req, Class<T> clazz) throws IOException, MigException {
        var body = IOUtils.toString(req.getReader());
        if (body == null || body.isBlank()) {
            throw new MigException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_REQUEST", "Request body must not be empty");
        }
        var parsed = Data.fromChars(body, clazz);
        if (parsed == null) {
            throw new MigException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_JSON", "Invalid JSON payload");
        }
        return parsed;
    }

    private static Integer parseOptionalInt(String raw, String name) throws MigException {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return Integer.parseInt(raw.trim());
        } catch (NumberFormatException e) {
            throw new MigException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_PARAMETER",
                    "Parameter '" + name + "' must be an integer");
        }
    }

    private static void writeError(HttpServletResponse resp, int status, String code, String message) throws IOException {
        var err = new MigErrorRes();
        err.status = status;
        err.errorCode = code;
        err.message = message;
        writeJson(resp, status, err.toString());
    }

    private static void writeJson(HttpServletResponse resp, int status, String json) throws IOException {
        resp.setCharacterEncoding("UTF-8");
        resp.setContentType("application/json; charset=UTF-8");
        resp.setStatus(status);
        resp.getWriter().print(json);
    }

}
