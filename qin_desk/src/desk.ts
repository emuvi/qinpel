import { QinConstants } from "qin_soul";
import { QinAuthorize, QinDesk } from "./qin-desk";
import { Qinpel } from "./qinpel";

/**
 * Runtime bridge installed by the parent QinWindow on the desk iframe element.
 * This page cannot construct a QinWindow itself; it uses the host instance so
 * authentication, API calls, configuration, navigation, and frame creation
 * operate on the same desktop session.
 */
const qinpel = (window.frameElement as any).qinpel as Qinpel;

/**
 * Desktop bootstrap: if the current Qinpel session is not authenticated,
 * replace this iframe with the login page. Otherwise build the launcher and
 * mount it in the desk document body.
 */
qinpel.window.needToEnter().then((need) => {
    if (need) {
        (window.frameElement as HTMLIFrameElement).src = "./login.html";
    } else {
        new QinDesk(qinpel, {
            shouldAddApp: appsAuthorize,
            shouldAddCfg: cfgsAuthorize,
        }).putInDocBody();
    }
});

/**
 * Application authorizer for the standard desktop. Applications belonging to
 * a named group are intentionally omitted; ungrouped apps are shown in the
 * application section.
 */
const appsAuthorize: QinAuthorize = function (manifest) {
    return !manifest.group;
}

/**
 * Configuration authorizer for the standard desktop. It exposes only the
 * configuration entries whose titles are allowlisted by cfgsTitles.
 */
const cfgsAuthorize: QinAuthorize = function (manifest) {
    return cfgsTitles.indexOf(manifest.title) > -1;
}

/**
 * Titles for configuration entries that the desktop is allowed to render.
 * The list currently permits development tools and Qin base selection.
 */
const cfgsTitles: Array<string> = [
    QinConstants.DEV_TOOLS,
    QinConstants.QIN_BASES
];