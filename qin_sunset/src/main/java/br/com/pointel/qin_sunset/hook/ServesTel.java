package br.com.pointel.qin_sunset.hook;

import java.io.IOException;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

import org.eclipse.jetty.servlet.ServletContextHandler;
import org.eclipse.jetty.servlet.ServletHolder;

import br.com.pointel.qin_sunset.ords.OrdersTel;
import br.com.pointel.qin_sunset.work.Runner;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/** Registers the optional Tel ping and live endpoints. */
public class ServesTel {

    private static final String DATABASE_URL = "jdbc:sqlite:serves_tel.sdb";

    private ServesTel() {}

    /**
     * Opens the Tel SQLite database once and registers the Tel routes.
     *
     * @param context servlet context receiving the routes
     * @throws SQLException if the database connection cannot be opened
     */
    public static void init(ServletContextHandler context) throws SQLException {
        initDatabase();
        initPing(context);
        initLive(context);
    }

    private static void initDatabase() throws SQLException {
        try (var connection = connectDatabase()) {
        }
    }

    private static void initPing(ServletContextHandler context) {
        context.addServlet(new ServletHolder(new HttpServlet() {
            @Override
            protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                var wayToRun = Runner.getWayToRun(req);
                if (wayToRun == null) {
                    resp.sendError(HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Server does not have a way to run");
                    return;
                }
                if (!Boolean.TRUE.equals(wayToRun.airWays.setup.servesTel)) {
                    resp.sendError(HttpServletResponse.SC_FORBIDDEN, "Server does not allow Tel access");
                    return;
                }
                resp.setContentType("text/plain");
                resp.getWriter().print(OrdersTel.telPing(wayToRun));
            }
        }), "/tel/ping");
    }

    private static void initLive(ServletContextHandler context) {
        context.addServlet(new ServletHolder(new HttpServlet() {
            @Override
            protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
                var wayToRun = Runner.getWayToRun(req);
                if (wayToRun == null) {
                    resp.sendError(HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Server does not have a way to run");
                    return;
                }
                if (!Boolean.TRUE.equals(wayToRun.airWays.setup.servesTel)) {
                    resp.sendError(HttpServletResponse.SC_FORBIDDEN, "Server does not allow Tel access");
                    return;
                }
                resp.setContentType("text/plain");
                resp.getWriter().print(OrdersTel.telLive(wayToRun, req.getParameter("uid")));
            }
        }), "/tel/live");
    }

    /**
     * Opens a connection to the Tel SQLite database in the working directory.
     * The caller must close the returned connection.
     *
     * @return an open database connection
     * @throws SQLException if the connection cannot be opened
     */
    public static Connection connectDatabase() throws SQLException {
        return DriverManager.getConnection(DATABASE_URL);
    }
}
