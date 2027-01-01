import { QinBody } from "qin_soul";
import type { QinTalker } from "./qin-talker";
import { QinTalkerBasAux } from "./qin-talker-bas-aux";
import type { QinWindow } from "./qin-window";
import {
    BasConfig,
    BasStructureExportReq,
    BasStructureExportRes,
} from "./qin-talker-bas-types";

export * from "./qin-talker-bas-types";
export { QinTalkerBasAux } from "./qin-talker-bas-aux";

/**
 * Database-base configuration and structure operations.
 *
 * The `aux` member supplies window-persisted base selection, bulk representation,
 * and human-readable export/error helpers beyond the raw HTTP API.
 */
export class QinTalkerBas {
    private readonly _talker: QinTalker;
    private readonly _aux: QinTalkerBasAux;

    /**
     * Creates a database service.
     * @param talker Shared QinSunset transport.
     * @param qinWindow Optional window for base-selection and auxiliary persistence.
     */
    public constructor(talker: QinTalker, qinWindow?: QinWindow) {
        this._talker = talker;
        this._aux = new QinTalkerBasAux(this, talker, qinWindow);
    }

    public get aux(): QinTalkerBasAux {
        return this._aux;
    }

    /**
     * Lists authorized base names.
     *
     * `/list/base` is text-oriented; the response is split into non-empty lines
     * by the same QinBody helper used by command, gizmo, and app listings.
     */
    public list(): Promise<string[]> {
        return new Promise<string[]>((resolve, reject) => {
            this._talker
                ._get<string>("/list/base")
                .then((text) => resolve(QinBody.getTextLines(text)))
                .catch((err) => reject(err));
        });
    }

    /** Loads all persisted base configurations as JSON. */
    public getAll(): Promise<BasConfig[]> {
        return this._talker._get<BasConfig[]>("/base");
    }

    /**
     * Loads one base configuration.
     * @param name Base name; it is URL-encoded and must not contain path separators.
     */
    public get(name: string): Promise<BasConfig> {
        return this.basePath(name).then((path) => this._talker._get<BasConfig>(path));
    }

    /** Creates a base configuration by POSTing the complete JSON payload. */
    public create(base: BasConfig): Promise<BasConfig> {
        return this._talker._post<BasConfig>("/base", base);
    }

    /**
     * Replaces an existing base configuration.
     * The supplied object is sent as the PUT body and the name is validated by `basePath`.
     */
    public update(name: string, base: BasConfig): Promise<BasConfig> {
        return this.basePath(name).then((path) => this._talker._put<BasConfig>(path, base));
    }

    /** Deletes a base configuration at its encoded `/base/{name}` URL. */
    public delete(name: string): Promise<BasConfig> {
        return this.basePath(name).then((path) => this._talker._delete<BasConfig>(path));
    }

    /**
     * Exports a base structure into a server-side target folder.
     * Accepts individual arguments or a structured request.
     *
     * Both base and folder are trimmed before submission. Rejection occurs locally
     * for missing values rather than sending an invalid or partial export request.
     */
    public exportStructure(
        baseOrReq: string | BasStructureExportReq,
        folder?: string
    ): Promise<BasStructureExportRes> {
        let base: string;
        let targetFolder: string;
        if (typeof baseOrReq === "string") {
            base = baseOrReq;
            targetFolder = folder;
        } else if (baseOrReq && typeof baseOrReq === "object") {
            base = baseOrReq.base;
            targetFolder = baseOrReq.folder;
        }
        if (!base || !base.trim()) {
            return Promise.reject(new Error("Base name must not be empty"));
        }
        if (!targetFolder || !targetFolder.trim()) {
            return Promise.reject(new Error("Target folder must not be empty"));
        }
        const req: BasStructureExportReq = { base: base.trim(), folder: targetFolder.trim() };
        return this._talker._post<BasStructureExportRes>("/bas/structure", req);
    }

    /**
     * Exports and represents the structure of one base.
     *
     * The POST body contains only `{ base }`; target-folder selection is server
     * configuration, unlike `exportStructure`, which names a target folder.
     */
    public represent(base: string): Promise<BasStructureExportRes> {
        if (!base || !base.trim()) {
            return Promise.reject(new Error("Base name must not be empty"));
        }
        return this._talker._post<BasStructureExportRes>("/bas/represent", { base: base.trim() });
    }

    /**
     * Validates a raw base name and creates its encoded `/base/{name}` route.
     * Dot segments and slashes are rejected to prevent route traversal/ambiguity.
     */
    private basePath(name: string): Promise<string> {
        if (!name || !name.trim() || name === "." || name === ".." || name.includes("/")) {
            return Promise.reject(new Error("Invalid base name"));
        }
        return Promise.resolve("/base/" + encodeURIComponent(name));
    }
}
