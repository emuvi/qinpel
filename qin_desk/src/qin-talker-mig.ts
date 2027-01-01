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

/**
 * Client API for database migration metadata, planning, execution, repair, and export.
 * Methods submit typed payloads to qin_sunset migration endpoints and preserve server
 * responses without interpreting them. Use {@link aux} for base resolution and workflow helpers.
 */
export class QinTalkerMig {
    private readonly _talker: QinTalker;
    private readonly _aux: QinTalkerMigAux;

    /** Creates a migration API backed by the supplied talker and window-aware auxiliaries. */
    public constructor(talker: QinTalker, qinWindow: QinWindow) {
        this._talker = talker;
        this._aux = new QinTalkerMigAux(this, talker, qinWindow);
    }

    /** Convenience migration helpers that resolve selected bases and combine common workflows. */
    public get aux(): QinTalkerMigAux {
        return this._aux;
    }

    /**
     * Initializes migration metadata for a base.
     * The response distinguishes tables newly created by this call from tables already present.
     */
    public init(base: string): Promise<MigInitRes> {
        return this._talker._post<MigInitRes>("/mig/init", { base });
    }

    /**
     * Registers one migration script definition and calculates/returns server checksums and risks.
     * Re-registering an identical definition may be reported by {@link MigDefinitionInfo.alreadyExisted}.
     */
    public register(req: MigRegisterReq): Promise<MigDefinitionInfo> {
        return this._talker._post<MigDefinitionInfo>("/mig/register", req);
    }

    /**
     * Loads migration definitions. Passing a base string uses GET with an encoded query,
     * while passing a request object uses POST and permits the structured request shape.
     * SQL text is omitted unless {@link MigDefinitionsReq.includeSql} is true.
     */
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

    /**
     * Reads applied, pending, dirty, and lock state for a base.
     * Base names are URI-encoded before construction of the status query.
     */
    public status(base: string): Promise<MigStatusRes> {
        return this._talker._get<MigStatusRes>("/mig/status?base=" + encodeURIComponent(base));
    }

    /**
     * Calculates an upgrade or downgrade plan without executing it.
     * Inspect {@link MigPlanRes.canExecute}, {@link MigPlanRes.blockedReasons}, and warnings
     * before execution because a plan can describe destructive or blocked work.
     */
    public plan(req: MigPlanReq): Promise<MigPlanRes> {
        return this._talker._post<MigPlanRes>("/mig/plan", req);
    }

    /**
     * Executes an upgrade for the requested target version.
     * Destructive plans require an explicit allowDestructive opt-in; lock and statement options
     * control concurrency waiting and SQL execution limits.
     */
    public upgrade(req: MigUpgradeReq): Promise<MigExecRes> {
        return this._talker._post<MigExecRes>("/mig/upgrade", req);
    }

    /**
     * Executes a downgrade. Steps and target version are alternative ways to identify rollback scope.
     * Destructive downgrades require confirmDestructive.
     */
    public downgrade(req: MigDowngradeReq): Promise<MigExecRes> {
        return this._talker._post<MigExecRes>("/mig/downgrade", req);
    }

    /**
     * Validates migration checksums and applied state for a base.
     * A false validity response is returned as structured validation data rather than a plan or status.
     */
    public validate(base: string): Promise<MigValidateRes> {
        return this._talker._post<MigValidateRes>("/mig/validate", { base });
    }

    /** Reads paginated migration execution history using the supplied filters and date bounds. */
    public history(req: MigHistoryReq): Promise<MigHistoryRes> {
        return this._talker._post<MigHistoryRes>("/mig/history", req);
    }

    /**
     * Marks a migration version as the baseline.
     * The reason is included in the migration/audit record when supplied.
     */
    public baseline(req: MigBaselineReq): Promise<MigExecRes> {
        return this._talker._post<MigExecRes>("/mig/baseline", req);
    }

    /**
     * Repairs a dirty migration record by removing it or marking the selected version applied.
     * The operation requires an explicit reason for auditability.
     */
    public repair(req: MigRepairReq): Promise<MigExecRes> {
        return this._talker._post<MigExecRes>("/mig/repair", req);
    }

    /**
     * Releases a migration lock using the structured lock request.
     * Force mode is intended for stale or abandoned locks and should be used cautiously.
     */
    public unlock(req: MigUnlockReq): Promise<MigUnlockRes> {
        return this._talker._post<MigUnlockRes>("/mig/unlock", req);
    }

    /**
     * Deletes a migration lock through the lock endpoint.
     * Force bypasses normal ownership/expiry expectations; reason is added to the query when present.
     */
    public deleteLock(base: string, force: boolean = false, reason?: string): Promise<MigUnlockRes> {
        let query = "base=" + encodeURIComponent(base) + "&force=" + (force ? "true" : "false");
        if (reason) {
            query += "&reason=" + encodeURIComponent(reason);
        }
        return this._talker._delete<MigUnlockRes>("/mig/lock?" + query);
    }

    /**
     * Exports migration definitions, state, and history to a server-side folder.
     * Base and folder are trimmed and both must be non-empty before the export request is sent.
     * The response identifies created, updated, unchanged, and removed files relative to the target.
     */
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

