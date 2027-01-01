import { QinConstants, QinSoul } from "qin_soul";
import type { QinTalker } from "./qin-talker";
import type { QinTalkerMig } from "./qin-talker-mig";
import type { QinWindow } from "./qin-window";
import {
    MigBaselineReq,
    MigDefinitionInfo,
    MigDowngradeReq,
    MigEnsureOptions,
    MigEnsureResult,
    MigErrorRes,
    MigExecRes,
    MigExportReq,
    MigExportRes,
    MigHistoryReq,
    MigInitRes,
    MigPlanDirection,
    MigPlanReq,
    MigPlanRes,
    MigRegisterReq,
    MigRepairAction,
    MigRepairReq,
    MigScriptItem,
    MigUnlockReq,
    MigUpgradeReq,
    MigValidateRes,
} from "./qin-talker-mig-types";

export class QinTalkerMigAux {
    private readonly _mig: QinTalkerMig;
    private readonly _talker: QinTalker;
    private readonly _qinWindow: QinWindow;

    public constructor(mig: QinTalkerMig, talker: QinTalker, qinWindow: QinWindow) {
        this._mig = mig;
        this._talker = talker;
        this._qinWindow = qinWindow;
    }

    public getSelectedBase(): string {
        return this._qinWindow.loadConfig(QinConstants.QIN_BASE_SELECTED);
    }

    public setSelectedBase(base: string): void {
        this._qinWindow.saveConfig(QinConstants.QIN_BASE_SELECTED, base);
    }

    public async resolveBase(base?: string): Promise<string> {
        if (base && base.trim().length > 0) {
            return base.trim();
        }
        const selected = this.getSelectedBase();
        if (selected && selected.trim().length > 0) {
            return selected.trim();
        }
        const bases = await this._talker.bas.list();
        if (bases && bases.length === 1 && bases[0].trim().length > 0) {
            this.setSelectedBase(bases[0].trim());
            return bases[0].trim();
        }
        if (!bases || bases.length === 0) {
            throw new Error("No database base is available in qin_sunset.");
        }
        throw new Error("No database base selected. Select a base in QinBases or pass it explicitly.");
    }

    public async isInitialized(base?: string): Promise<boolean> {
        const resolved = await this.resolveBase(base);
        const st = await this._mig.status(resolved);
        return Boolean(st.initialized);
    }

    public async ensureInitialized(base?: string): Promise<MigInitRes> {
        const resolved = await this.resolveBase(base);
        const st = await this._mig.status(resolved);
        if (st.initialized) {
            return {
                base: resolved,
                dialect: st.dialect,
                initialized: true,
                createdTables: [],
                existingTables: [
                    "qinpel_mig_definitions",
                    "qinpel_mig_state",
                    "qinpel_mig_log",
                    "qinpel_mig_lock",
                ],
                runId: "",
            };
        }
        return this._mig.init(resolved);
    }

    public async registerMany(base: string, scripts: Array<MigScriptItem>): Promise<Array<MigDefinitionInfo>> {
        const results: Array<MigDefinitionInfo> = [];
        if (!scripts || scripts.length === 0) {
            return results;
        }
        const resolved = await this.resolveBase(base);
        for (const script of scripts) {
            const req: MigRegisterReq = {
                base: resolved,
                version: script.version,
                name: script.name,
                description: script.description,
                author: script.author,
                transactional: script.transactional,
                reversible: script.reversible,
                destructiveUp: script.destructiveUp,
                destructiveDown: script.destructiveDown,
                upSql: script.upSql,
                downSql: script.downSql,
            };
            results.push(await this._mig.register(req));
        }
        return results;
    }

    public async ensureMigrated(
        baseOrScripts: string | Array<MigScriptItem>,
        scriptsOrOptions?: Array<MigScriptItem> | MigEnsureOptions,
        maybeOptions?: MigEnsureOptions
    ): Promise<MigEnsureResult> {
        let explicitBase: string = undefined;
        let scripts: Array<MigScriptItem> = [];
        let options: MigEnsureOptions = {};

        if (typeof baseOrScripts === "string") {
            explicitBase = baseOrScripts;
            scripts = Array.isArray(scriptsOrOptions) ? scriptsOrOptions : [];
            options = maybeOptions || {};
        } else {
            scripts = Array.isArray(baseOrScripts) ? baseOrScripts : [];
            options = (!Array.isArray(scriptsOrOptions) && scriptsOrOptions) ? scriptsOrOptions : {};
        }

        const resolvedBase = await this.resolveBase(explicitBase);
        let status = await this._mig.status(resolvedBase);
        let initRes: MigInitRes = undefined;

        if (!status.initialized) {
            if (options.autoInit === false) {
                throw new Error(`Migration schema is not initialized on base '${resolvedBase}'.`);
            }
            initRes = await this._mig.init(resolvedBase);
            status = await this._mig.status(resolvedBase);
        }

        if (status.state === "DIRTY") {
            const dirtyVersions = (status.dirty || []).map((d) => d.version).join(", ");
            throw new Error(`Base '${resolvedBase}' is in DIRTY state (${dirtyVersions}). Repair it before migrating.`);
        }

        if (options.validateBefore) {
            const validation = await this.checkValid(resolvedBase);
            if (!validation.valid) {
                const details = (validation.issues || []).map((i) => `${i.code}: ${i.message}`).join("; ");
                throw new Error(`Migration validation failed on '${resolvedBase}': ${details}`);
            }
        }

        const registered = await this.registerMany(resolvedBase, scripts);
        let planRes: MigPlanRes = undefined;
        let upgradedRes: MigExecRes = undefined;

        if (options.dryRun) {
            planRes = await this._mig.plan({
                base: resolvedBase,
                direction: "UPGRADE",
                toVersion: options.toVersion ?? "latest",
            });
        } else {
            status = await this._mig.status(resolvedBase);
            if ((status.pendingCount ?? 0) > 0) {
                upgradedRes = await this._mig.upgrade({
                    base: resolvedBase,
                    toVersion: options.toVersion ?? "latest",
                    allowDestructive: options.allowDestructive,
                    lockTimeoutMs: options.lockTimeoutMs,
                    statementTimeoutMs: options.statementTimeoutMs,
                    reason: options.reason,
                });
            }
        }

        status = await this._mig.status(resolvedBase);
        return {
            base: resolvedBase,
            init: initRes,
            registered,
            plan: planRes,
            upgraded: upgradedRes,
            status,
        };
    }

    public async checkValid(base?: string): Promise<MigValidateRes> {
        const resolved = await this.resolveBase(base);
        try {
            return await this._mig.validate(resolved);
        } catch (err: any) {
            const data = err?.response?.data;
            if (err?.response?.status === 409 && data && typeof data.valid === "boolean") {
                return data as MigValidateRes;
            }
            throw err;
        }
    }

    public async planUpgrade(base?: string, toVersion: string = "latest"): Promise<MigPlanRes> {
        const resolved = await this.resolveBase(base);
        return this._mig.plan({
            base: resolved,
            direction: "UPGRADE",
            toVersion,
        });
    }

    public async planDowngrade(
        base: string,
        target: { steps?: number; toVersion?: string }
    ): Promise<MigPlanRes> {
        const resolved = await this.resolveBase(base);
        return this._mig.plan({
            base: resolved,
            direction: "DOWNGRADE",
            steps: target?.steps,
            toVersion: target?.toVersion,
        });
    }

    public async upgradeToLatest(
        base?: string,
        options?: Omit<MigUpgradeReq, "base" | "toVersion">
    ): Promise<MigExecRes> {
        const resolved = await this.resolveBase(base);
        return this._mig.upgrade({
            base: resolved,
            toVersion: "latest",
            ...(options || {}),
        });
    }

    public async downgradeSteps(
        base: string,
        steps: number,
        options?: Omit<MigDowngradeReq, "base" | "steps" | "toVersion">
    ): Promise<MigExecRes> {
        const resolved = await this.resolveBase(base);
        return this._mig.downgrade({
            base: resolved,
            steps,
            ...(options || {}),
        });
    }

    public async downgradeToVersion(
        base: string,
        toVersion: string,
        options?: Omit<MigDowngradeReq, "base" | "steps" | "toVersion">
    ): Promise<MigExecRes> {
        const resolved = await this.resolveBase(base);
        return this._mig.downgrade({
            base: resolved,
            toVersion,
            ...(options || {}),
        });
    }

    public parseError(err: any): MigErrorRes | null {
        if (!err) {
            return null;
        }
        let data = err?.response?.data;
        if (typeof data === "string") {
            try {
                data = JSON.parse(data);
            } catch (_) {
                return null;
            }
        }
        if (data && typeof data === "object" && (data.errorCode || data.message)) {
            return data as MigErrorRes;
        }
        return null;
    }

    public formatError(err: any, origin: string = "qin_desk.mig"): string {
        const parsed = this.parseError(err);
        if (parsed) {
            const parts: Array<string> = [];
            const codePrefix = [parsed.status, parsed.errorCode].filter(Boolean).join(" ");
            parts.push(codePrefix ? `[${codePrefix}] ${parsed.message}` : parsed.message);
            if (parsed.failedVersion) {
                let target = `version=${parsed.failedVersion}`;
                if (parsed.statementOrder !== undefined && parsed.statementOrder !== null) {
                    target += ` statement=${parsed.statementOrder}`;
                }
                parts.push(target);
            }
            if (parsed.dirty) {
                parts.push("DIRTY=true");
            }
            if (parsed.runId) {
                parts.push(`runId=${parsed.runId}`);
            }
            if (parsed.details && parsed.details.length > 0) {
                parts.push(parsed.details.join("\n"));
            }
            return parts.join("\n");
        }
        return QinSoul.head.getErrorMessage(err, origin);
    }

    public formatTimestampVersion(date: Date = new Date()): string {
        const pad = (n: number) => (n < 10 ? "0" + n : String(n));
        return (
            String(date.getUTCFullYear()) +
            pad(date.getUTCMonth() + 1) +
            pad(date.getUTCDate()) +
            pad(date.getUTCHours()) +
            pad(date.getUTCMinutes()) +
            pad(date.getUTCSeconds())
        );
    }

    public newRegisterReq(
        base: string,
        version: string,
        name: string,
        upSql: string,
        downSql?: string,
        options?: Partial<Omit<MigRegisterReq, "base" | "version" | "name" | "upSql" | "downSql">>
    ): MigRegisterReq {
        return {
            base,
            version,
            name,
            upSql,
            downSql,
            ...(options || {}),
        };
    }

    public newPlanReq(
        base: string,
        direction: MigPlanDirection | string,
        toVersion?: string,
        steps?: number
    ): MigPlanReq {
        return { base, direction, toVersion, steps };
    }

    public newUpgradeReq(
        base: string,
        toVersion: string = "latest",
        allowDestructive: boolean = false,
        reason?: string
    ): MigUpgradeReq {
        return { base, toVersion, allowDestructive, reason };
    }

    public newDowngradeReq(
        base: string,
        target: { steps?: number; toVersion?: string },
        confirmDestructive: boolean = false,
        reason?: string
    ): MigDowngradeReq {
        return {
            base,
            steps: target.steps,
            toVersion: target.toVersion,
            confirmDestructive,
            reason,
        };
    }

    public newHistoryReq(
        base: string,
        filters?: Omit<MigHistoryReq, "base">
    ): MigHistoryReq {
        return { base, ...(filters || {}) };
    }

    public newBaselineReq(base: string, toVersion: string, reason?: string): MigBaselineReq {
        return { base, toVersion, reason };
    }

    public newRepairReq(
        base: string,
        version: string,
        action: MigRepairAction | string,
        reason: string
    ): MigRepairReq {
        return { base, version, action, reason };
    }

    public newUnlockReq(base: string, force: boolean = false, reason?: string): MigUnlockReq {
        return { base, force, reason };
    }

    public async export(
        baseOrReq: string | { base?: string; folder: string },
        folder?: string
    ): Promise<MigExportRes> {
        let explicitBase: string = undefined;
        let targetFolder: string = undefined;
        if (typeof baseOrReq === "string") {
            explicitBase = baseOrReq;
            targetFolder = folder;
        } else if (baseOrReq && typeof baseOrReq === "object") {
            explicitBase = baseOrReq.base;
            targetFolder = baseOrReq.folder;
        }
        const resolvedBase = await this.resolveBase(explicitBase);
        return this._mig.export(resolvedBase, targetFolder);
    }

    public newExportReq(base: string, folder: string): MigExportReq {
        return { base, folder };
    }

    public hasExportChanges(res: MigExportRes): boolean {
        if (!res) {
            return false;
        }
        return (
            (res.createdFiles && res.createdFiles.length > 0) ||
            (res.updatedFiles && res.updatedFiles.length > 0) ||
            (res.removedFiles && res.removedFiles.length > 0)
        );
    }

    public summarizeExport(res: MigExportRes): string {
        if (!res) {
            return "";
        }
        const created = res.createdFiles ? res.createdFiles.length : 0;
        const updated = res.updatedFiles ? res.updatedFiles.length : 0;
        const unchanged = res.unchangedFiles ? res.unchangedFiles.length : 0;
        const removed = res.removedFiles ? res.removedFiles.length : 0;
        const defs = res.definitionsCount ?? 0;
        const runs = res.runsCount ?? 0;
        return (
            `[${res.base}] ${res.dialect} (${res.state}) - ${defs} definitions, ${runs} runs ` +
            `(created: ${created}, updated: ${updated}, unchanged: ${unchanged}, removed: ${removed}) -> ${res.targetDir}`
        );
    }
}
