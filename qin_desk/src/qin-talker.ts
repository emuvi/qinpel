import axios from "axios";
import { QinTalkerApp } from "./qin-talker-app";
import { QinTalkerBas } from "./qin-talker-bas";
import { QinTalkerCmd } from "./qin-talker-cmd";
import { QinTalkerDir } from "./qin-talker-dir";
import { QinTalkerGiz } from "./qin-talker-giz";
import { QinTalkerMig } from "./qin-talker-mig";
import { QinTalkerReg } from "./qin-talker-reg";
import { QinTalkerUtl } from "./qin-talker-utl";
import { QinTalkerWay } from "./qin-talker-way";
import { QinWindow } from "./qin-window";

export * from "./qin-talker-bas-types";
export { QinTalkerBas } from "./qin-talker-bas";
export { QinTalkerBasAux } from "./qin-talker-bas-aux";
export * from "./qin-talker-mig-types";
export { QinTalkerMig } from "./qin-talker-mig";
export { QinTalkerMigAux } from "./qin-talker-mig-aux";

/**
 * Unified HTTP client that provides typed QinSunset service groups.
 *
 * The talker owns one QinWindow and lazily/independently shares it with each
 * service facade. Axios calls use relative addresses; QinWindow supplies the
 * effective base URL, authentication, and other shared Axios configuration.
 */
export class QinTalker {
    private readonly _qinWindow: QinWindow;
    private readonly _qinTalkerApp: QinTalkerApp;
    private readonly _qinTalkerBas: QinTalkerBas;
    private readonly _qinTalkerCmd: QinTalkerCmd;
    private readonly _qinTalkerDir: QinTalkerDir;
    private readonly _qinTalkerGiz: QinTalkerGiz;
    private readonly _qinTalkerMig: QinTalkerMig;
    private readonly _qinTalkerReg: QinTalkerReg;
    private readonly _qinTalkerUtl: QinTalkerUtl;
    private readonly _qinTalkerWay: QinTalkerWay;

    /**
     * Builds all QinSunset service facades over the supplied QinWindow.
     *
     * The window is also shared with database/migration auxiliary code so persisted
     * selections and window-derived Axios configuration remain consistent.
     */
    public constructor(qinWindow: QinWindow) {
        this._qinWindow = qinWindow;
        this._qinTalkerApp = new QinTalkerApp(this);
        this._qinTalkerBas = new QinTalkerBas(this, this._qinWindow);
        this._qinTalkerCmd = new QinTalkerCmd(this);
        this._qinTalkerDir = new QinTalkerDir(this);
        this._qinTalkerGiz = new QinTalkerGiz(this);
        this._qinTalkerMig = new QinTalkerMig(this, this._qinWindow);
        this._qinTalkerReg = new QinTalkerReg(this);
        this._qinTalkerUtl = new QinTalkerUtl(this);
        this._qinTalkerWay = new QinTalkerWay(this);
    }

    /** Application discovery and application-resource operations. */
    public get app() {
        return this._qinTalkerApp;
    }

    /** Database configuration, structure export, and representation operations. */
    public get bas() {
        return this._qinTalkerBas;
    }

    /** Command discovery and command execution operations. */
    public get cmd() {
        return this._qinTalkerCmd;
    }

    /** Directory and file operations. */
    public get dir() {
        return this._qinTalkerDir;
    }

    /** Gizmo discovery and gizmo execution operations. */
    public get giz() {
        return this._qinTalkerGiz;
    }

    /** Database migration operations and migration auxiliary behavior. */
    public get mig() {
        return this._qinTalkerMig;
    }

    /** Registry operations exposed by QinSunset. */
    public get reg() {
        return this._qinTalkerReg;
    }

    /** Utility operations exposed by QinSunset. */
    public get utl() {
        return this._qinTalkerUtl;
    }

    /** Qinpel setup, bases, users, and groups configuration operations. */
    public get way() {
        return this._qinTalkerWay;
    }

    /**
     * Sends an Axios GET and resolves to `res.data`.
     *
     * Optional headers are combined by QinWindow's Axios configuration helper,
     * while the address remains a QinSunset-relative URL.
     */
    public _get<T = any>(address: string, headers?: any): Promise<T> {
        let configs = this._qinWindow.getAxiosConfig(headers);
        return new Promise<T>((resolve, reject) => {
            axios.get<T>(address, configs)
                .then(res => resolve(res.data))
                .catch(err => reject(err));
        });
    }

    /**
     * Sends an Axios POST body and resolves to `res.data`.
     * `_getBodyConfig` selects text, multipart, or JSON content behavior.
     */
    public _post<T = any>(address: string, data: any, headers?: any): Promise<T> {
        let configs = this._getBodyConfig(data, headers);
        return new Promise<T>((resolve, reject) => {
            axios.post<T>(address, data, configs)
                .then(res => resolve(res.data))
                .catch(err => reject(err));
        });
    }

    /**
     * Sends an Axios PUT body and resolves to `res.data`.
     * Body content-type inference follows `_getBodyConfig`.
     */
    public _put<T = any>(address: string, data: any, headers?: any): Promise<T> {
        let configs = this._getBodyConfig(data, headers);
        return new Promise<T>((resolve, reject) => {
            axios.put<T>(address, data, configs)
                .then(res => resolve(res.data))
                .catch(err => reject(err));
        });
    }

    /**
     * Builds POST/PUT Axios configuration and infers Content-Type.
     *
     * Existing headers win; strings use text/plain, FormData uses multipart/form-data,
     * and all other payloads use application/json. QinWindow may add auth/base settings.
     */
    private _getBodyConfig(data: any, headers?: any) {
        let configs = this._qinWindow.getAxiosConfig(headers);
        if (!configs.headers["Content-Type"]) {
            if (typeof data === "string" || data instanceof String) {
                configs.headers["Content-Type"] = "text/plain";
            } else if (data instanceof FormData) {
                configs.headers["Content-Type"] = "multipart/form-data";
            } else {
                configs.headers["Content-Type"] = "application/json";
            }
        }
        return configs;
    }

    /**
     * Sends an Axios DELETE and resolves to `res.data`.
     * QinWindow supplies shared headers and transport configuration.
     */
    public _delete<T = any>(address: string, headers?: any): Promise<T> {
        let configs = this._qinWindow.getAxiosConfig(headers);
        return new Promise<T>((resolve, reject) => {
            axios.delete<T>(address, configs)
                .then(res => resolve(res.data))
                .catch(err => reject(err));
        });
    }
}
