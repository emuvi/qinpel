import { QinConstants, QinSoul } from "qin_soul";
import type { QinTalker } from "./qin-talker";
import type { QinTalkerBas } from "./qin-talker-bas";
import type { QinWindow } from "./qin-window";
import {
    BasConfig,
    BasErrorRes,
    BasRepresentAllItem,
    BasRepresentAllOptions,
    BasStructureExportReq,
    BasStructureExportRes,
} from "./qin-talker-bas-types";

export class QinTalkerBasAux {
    private readonly _bas: QinTalkerBas;
    private readonly _talker: QinTalker;
    private readonly _qinWindow?: QinWindow;

    public constructor(bas: QinTalkerBas, talker: QinTalker, qinWindow?: QinWindow) {
        this._bas = bas;
        this._talker = talker;
        this._qinWindow = qinWindow;
    }

    public getSelectedBase(): string {
        return this._qinWindow ? this._qinWindow.loadConfig(QinConstants.QIN_BASE_SELECTED) : undefined;
    }

    public setSelectedBase(base: string): void {
        if (this._qinWindow) {
            this._qinWindow.saveConfig(QinConstants.QIN_BASE_SELECTED, base);
        }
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

    public getBaseName(base: BasConfig): string | null {
        if (!base) {
            return null;
        }
        if (base.dataJdbc && base.dataJdbc.name) {
            return base.dataJdbc.name;
        }
        if (base.dataLink && base.dataLink.name) {
            return base.dataLink.name;
        }
        return null;
    }

    public hasRepresentDir(base: BasConfig): boolean {
        return Boolean(base && base.representDir && base.representDir.trim().length > 0);
    }

    public async getRepresentDir(base?: string): Promise<string | null> {
        const resolved = await this.resolveBase(base);
        const cfg = await this._bas.get(resolved);
        if (cfg && cfg.representDir && cfg.representDir.trim().length > 0) {
            return cfg.representDir.trim();
        }
        return null;
    }

    public async setRepresentDir(base: string, representDir: string | null): Promise<BasConfig> {
        const resolved = await this.resolveBase(base);
        const current = await this._bas.get(resolved);
        const updated: BasConfig = {
            ...current,
            representDir: representDir === null ? null : representDir,
        };
        return this._bas.update(resolved, updated);
    }

    public async exportStructure(
        baseOrReq: string | { base?: string; folder: string },
        folder?: string
    ): Promise<BasStructureExportRes> {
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
        return this._bas.exportStructure(resolvedBase, targetFolder);
    }

    public async represent(base?: string): Promise<BasStructureExportRes> {
        const resolvedBase = await this.resolveBase(base);
        return this._bas.represent(resolvedBase);
    }

    public async representAll(options?: BasRepresentAllOptions): Promise<Array<BasRepresentAllItem>> {
        const skipWithoutRepresentDir = options?.skipWithoutRepresentDir === true;
        const allBases = await this._bas.getAll();
        const results: Array<BasRepresentAllItem> = [];

        if (!allBases || allBases.length === 0) {
            return results;
        }

        for (const cfg of allBases) {
            const name = this.getBaseName(cfg);
            if (!name) {
                continue;
            }
            if (!this.hasRepresentDir(cfg)) {
                if (skipWithoutRepresentDir) {
                    results.push({ base: name, skipped: true });
                    continue;
                }
            }
            try {
                const result = await this._bas.represent(name);
                results.push({ base: name, result });
            } catch (err: any) {
                results.push({ base: name, error: this.formatError(err) });
            }
        }

        return results;
    }

    public newExportStructureReq(base: string, folder: string): BasStructureExportReq {
        return { base, folder };
    }

    public hasStructureChanges(res: BasStructureExportRes): boolean {
        if (!res) {
            return false;
        }
        const structChanged =
            (res.createdFiles && res.createdFiles.length > 0) ||
            (res.updatedFiles && res.updatedFiles.length > 0) ||
            (res.removedFiles && res.removedFiles.length > 0);
        if (structChanged) {
            return true;
        }
        const mig = res.migrations;
        if (!mig) {
            return false;
        }
        return (
            (mig.createdFiles && mig.createdFiles.length > 0) ||
            (mig.updatedFiles && mig.updatedFiles.length > 0) ||
            (mig.removedFiles && mig.removedFiles.length > 0)
        );
    }

    public summarizeExport(res: BasStructureExportRes): string {
        if (!res) {
            return "";
        }
        const created = res.createdFiles ? res.createdFiles.length : 0;
        const updated = res.updatedFiles ? res.updatedFiles.length : 0;
        const unchanged = res.unchangedFiles ? res.unchangedFiles.length : 0;
        const removed = res.removedFiles ? res.removedFiles.length : 0;
        const total = res.totalObjects ?? 0;
        let text =
            `[${res.base}] ${res.dialect} - ${total} objects ` +
            `(created: ${created}, updated: ${updated}, unchanged: ${unchanged}, removed: ${removed}) -> ${res.targetDir}`;
        if (res.migrations) {
            const m = res.migrations;
            const mc = m.createdFiles ? m.createdFiles.length : 0;
            const mu = m.updatedFiles ? m.updatedFiles.length : 0;
            const mn = m.unchangedFiles ? m.unchangedFiles.length : 0;
            const mr = m.removedFiles ? m.removedFiles.length : 0;
            text +=
                ` | migrations: ${m.definitionsCount ?? 0} defs, ${m.runsCount ?? 0} runs ` +
                `(created: ${mc}, updated: ${mu}, unchanged: ${mn}, removed: ${mr}) -> ${m.targetDir}`;
        }
        return text;
    }

    public parseError(err: any): BasErrorRes | null {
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
            return data as BasErrorRes;
        }
        return null;
    }

    public formatError(err: any, origin: string = "qin_desk.bas"): string {
        const parsed = this.parseError(err);
        if (parsed) {
            const codePrefix = [parsed.status, parsed.errorCode].filter(Boolean).join(" ");
            return codePrefix ? `[${codePrefix}] ${parsed.message}` : parsed.message;
        }
        return QinSoul.head.getErrorMessage(err, origin);
    }
}
