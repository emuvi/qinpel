import type { QinTalker } from "./qin-talker";
import { QinTalkerMigAux } from "./qin-talker-mig-aux";
import type { QinWindow } from "./qin-window";
import {
    MigBaselineReq,
    MigDefinitionInfo,
    MigDefinitionsReq,
    MigDefinitionsRes,
    MigDowngradeReq,
    MigExecRes,
    MigExportReq,
    MigExportRes,
    MigHistoryReq,
    MigHistoryRes,
    MigInitRes,
    MigPlanReq,
    MigPlanRes,
    MigRegisterReq,
    MigRepairReq,
    MigStatusRes,
    MigUnlockReq,
    MigUnlockRes,
    MigUpgradeReq,
    MigValidateRes,
} from "./qin-talker-mig-types";

export * from "./qin-talker-mig-types";
export { QinTalkerMigAux } from "./qin-talker-mig-aux";

export class QinTalkerMig {
    private readonly _talker: QinTalker;
    private readonly _aux: QinTalkerMigAux;

    public constructor(talker: QinTalker, qinWindow: QinWindow) {
        this._talker = talker;
        this._aux = new QinTalkerMigAux(this, talker, qinWindow);
    }

    public get aux(): QinTalkerMigAux {
        return this._aux;
    }

    public init(base: string): Promise<MigInitRes> {
        return this._talker._post<MigInitRes>("/mig/init", { base });
    }

    public register(req: MigRegisterReq): Promise<MigDefinitionInfo> {
        return this._talker._post<MigDefinitionInfo>("/mig/register", req);
    }

    public definitions(
        baseOrReq: string | MigDefinitionsReq,
        includeSql: boolean = false
    ): Promise<MigDefinitionsRes> {
        if (typeof baseOrReq === "string") {
            const query =
                "base=" + encodeURIComponent(baseOrReq) +
                "&includeSql=" + (includeSql ? "true" : "false");
            return this._talker._get<MigDefinitionsRes>("/mig/definitions?" + query);
        }
        return this._talker._post<MigDefinitionsRes>("/mig/definitions", baseOrReq);
    }

    public status(base: string): Promise<MigStatusRes> {
        return this._talker._get<MigStatusRes>("/mig/status?base=" + encodeURIComponent(base));
    }

    public plan(req: MigPlanReq): Promise<MigPlanRes> {
        return this._talker._post<MigPlanRes>("/mig/plan", req);
    }

    public upgrade(req: MigUpgradeReq): Promise<MigExecRes> {
        return this._talker._post<MigExecRes>("/mig/upgrade", req);
    }

    public downgrade(req: MigDowngradeReq): Promise<MigExecRes> {
        return this._talker._post<MigExecRes>("/mig/downgrade", req);
    }

    public validate(base: string): Promise<MigValidateRes> {
        return this._talker._post<MigValidateRes>("/mig/validate", { base });
    }

    public history(req: MigHistoryReq): Promise<MigHistoryRes> {
        return this._talker._post<MigHistoryRes>("/mig/history", req);
    }

    public baseline(req: MigBaselineReq): Promise<MigExecRes> {
        return this._talker._post<MigExecRes>("/mig/baseline", req);
    }

    public repair(req: MigRepairReq): Promise<MigExecRes> {
        return this._talker._post<MigExecRes>("/mig/repair", req);
    }

    public unlock(req: MigUnlockReq): Promise<MigUnlockRes> {
        return this._talker._post<MigUnlockRes>("/mig/unlock", req);
    }

    public deleteLock(base: string, force: boolean = false, reason?: string): Promise<MigUnlockRes> {
        let query = "base=" + encodeURIComponent(base) + "&force=" + (force ? "true" : "false");
        if (reason) {
            query += "&reason=" + encodeURIComponent(reason);
        }
        return this._talker._delete<MigUnlockRes>("/mig/lock?" + query);
    }

    public export(baseOrReq: string | MigExportReq, folder?: string): Promise<MigExportRes> {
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
        const req: MigExportReq = { base: base.trim(), folder: targetFolder.trim() };
        return this._talker._post<MigExportRes>("/mig/export", req);
    }
}

