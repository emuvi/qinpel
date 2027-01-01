package br.com.pointel.qin_sunset.work;

import java.util.Objects;

import br.com.pointel.qin_sunset.Service;
import br.com.pointel.qin_sunset.core.Authed;
import br.com.pointel.qin_sunset.core.Group;
import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.swap.Logged;
import br.com.pointel.qin_sunset.swap.TryAuth;
import br.com.pointel.wiz_jarch.mage.WizString;
import jakarta.servlet.http.HttpServletRequest;

/** Resolves servlet request context and manages authentication sessions. */
public class Runner {

    /**
     * Retrieves the service stored in the servlet context.
     *
     * @param req servlet request
     * @return service context attribute, possibly null
     */
    public static Service getService(HttpServletRequest req) {
        return (Service) req.getServletContext().getAttribute(Service.KEY_QIN_SUNSET_SERVICE);
    }

    /**
     * Retrieves the runtime stored in the servlet context.
     *
     * @param req servlet request
     * @return runtime context attribute, possibly null
     */
    public static WayToRun getWayToRun(HttpServletRequest req) {
        return (WayToRun) req.getServletContext().getAttribute(Service.KEY_QIN_SUNSET_WAY_TO_RUN);
    }

    /**
     * Checks configured credentials and associates the session with the user
     * and matching group. A successful call creates a session if needed.
     *
     * @param tryAuth supplied credentials
     * @param wayToRun server runtime
     * @param req servlet request
     * @return token and language, or null when credentials do not match
     */
    public static Logged tryEnter(TryAuth tryAuth, WayToRun wayToRun, HttpServletRequest req) {
        for (var user : wayToRun.airWays.users) {
            if (Objects.equals(user.name, tryAuth.name)
                            && Objects.equals(user.pass, tryAuth.pass)) {
                var token = req.getSession().getId();
                Group group = null;
                if (WizString.isNotEmpty(user.group)) {
                    for (var airCfgGroup : wayToRun.airWays.groups) {
                        if (Objects.equals(user.group, airCfgGroup.name)) {
                            group = airCfgGroup;
                            break;
                        }
                    }
                }
                var authed = new Authed(user, group, wayToRun);
                wayToRun.authedMap.addAuthed(token, authed);
                return new Logged(token, authed.getLang());
            }
        }
        return null;
    }

    /**
     * Looks up authentication state for the request's session.
     *
     * @param wayToRun server runtime
     * @param req servlet request
     * @return authentication state, or null if no matching entry exists
     */
    public static Authed getAuthed(WayToRun wayToRun, HttpServletRequest req) {
        return wayToRun.authedMap.getAuthed(Runner.getToken(req));
    }

    /**
     * Gets the session ID, creating a session if necessary.
     *
     * @param req servlet request
     * @return session ID
     */
    public static String getToken(HttpServletRequest req) {
        return req.getSession().getId();
    }
}
