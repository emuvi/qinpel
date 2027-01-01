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

export class QinTalkerBas {
    private readonly _talker: QinTalker;
    private readonly _aux: QinTalkerBasAux;

    public constructor(talker: QinTalker, qinWindow?: QinWindow) {
        this._talker = talker;
        this._aux = new QinTalkerBasAux(this, talker, qinWindow);
    }

    public get aux(): QinTalkerBasAux {
        return this._aux;
    }

    public list(): Promise<string[]> {
        return new Promise<string[]>((resolve, reject) => {
            this._talker
                ._get<string>("/list/base")
                .then((text) => resolve(QinBody.getTextLines(text)))
                .catch((err) => reject(err));
        });
    }

    public getAll(): Promise<BasConfig[]> {
        return this._talker._get<BasConfig[]>("/base");
    }

    public get(name: string): Promise<BasConfig> {
        return this.basePath(name).then((path) => this._talker._get<BasConfig>(path));
    }

    public create(base: BasConfig): Promise<BasConfig> {
        return this._talker._post<BasConfig>("/base", base);
    }

    public update(name: string, base: BasConfig): Promise<BasConfig> {
        return this.basePath(name).then((path) => this._talker._put<BasConfig>(path, base));
    }

    public delete(name: string): Promise<BasConfig> {
        return this.basePath(name).then((path) => this._talker._delete<BasConfig>(path));
    }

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

    public represent(base: string): Promise<BasStructureExportRes> {
        if (!base || !base.trim()) {
            return Promise.reject(new Error("Base name must not be empty"));
        }
        return this._talker._post<BasStructureExportRes>("/bas/represent", { base: base.trim() });
    }

    private basePath(name: string): Promise<string> {
        if (!name || !name.trim() || name === "." || name === ".." || name.includes("/")) {
            return Promise.reject(new Error("Invalid base name"));
        }
        return Promise.resolve("/base/" + encodeURIComponent(name));
    }
}
