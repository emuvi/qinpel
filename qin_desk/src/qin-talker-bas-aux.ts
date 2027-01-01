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

/**
 * Convenience layer around QinTalkerBas.
 *
 * This class resolves an implicitly selected base through the QinWindow config
 * store, validates represent-directory settings, runs single/all-base operations,
 * and converts transport errors into presentation-friendly text.
 */
export class QinTalkerBasAux {
    private readonly _bas: QinTalkerBas;
    private readonly _talker: QinTalker;
    private readonly _qinWindow?: QinWindow;

    /**
     * Creates the convenience service.
     * @param bas Raw database-base API.
     * @param talker Shared transport, used for base discovery.
     * @param qinWindow Optional config store for the selected base.
     */
    public constructor(bas: QinTalkerBas, talker: QinTalker, qinWindow?: QinWindow) {
        this._bas = bas;
        this._talker = talker;
        this._qinWindow = qinWindow;
    }

    /**
     * Reads the window-persisted selected base.
     * Returns undefined when no window/config store is available.
     */
    public getSelectedBase(): string {
        return this._qinWindow ? this._qinWindow.loadConfig(QinConstants.QIN_BASE_SELECTED) : undefined;
    }

    /** Persists a selected base only when a window/config store is available. */
    public setSelectedBase(base: string): void {
        if (this._qinWindow) {
            this._qinWindow.saveConfig(QinConstants.QIN_BASE_SELECTED, base);
        }
    }

    /**
     * Resolves a base name using explicit, stored, or sole-available precedence.
     *
     * Explicit and stored names are trimmed. If exactly one authorized base exists,
     * it is persisted as the selection automatically. Multiple bases without a
     * stored/explicit choice and zero available bases produce distinct errors.
     */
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

    /**
     * Returns the configured display/base name from JDBC or link fields.
     * JDBC name takes precedence when both connection types exist.
     */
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

    /** Reports whether a base has a non-empty representation directory. */
    public hasRepresentDir(base: BasConfig): boolean {
        return Boolean(base && base.representDir && base.representDir.trim().length > 0);
    }

    /**
     * Loads a resolved base and returns its trimmed server-side represent directory.
     * A missing or blank setting is represented as null.
     */
    public async getRepresentDir(base?: string): Promise<string | null> {
        const resolved = await this.resolveBase(base);
        const cfg = await this._bas.get(resolved);
        if (cfg && cfg.representDir && cfg.representDir.trim().length > 0) {
            return cfg.representDir.trim();
        }
        return null;
    }

    /**
     * Updates only `representDir` while preserving the rest of a base configuration.
     * Passing null clears the setting; passing a string sends it unchanged for server validation.
     */
    public async setRepresentDir(base: string, representDir: string | null): Promise<BasConfig> {
        const resolved = await this.resolveBase(base);
        const current = await this._bas.get(resolved);
        const updated: BasConfig = {
            ...current,
            representDir: representDir === null ? null : representDir,
        };
        return this._bas.update(resolved, updated);
    }

    /**
     * Exports structure using either positional arguments or a structured request.
     *
     * The object overload reads `base` and `folder`; omitted object base is resolved
     * through the standard explicit/stored/sole-base precedence.
     */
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

    /** Represents one resolved base using server-configured representation settings. */
    public async represent(base?: string): Promise<BasStructureExportRes> {
        const resolvedBase = await this.resolveBase(base);
        return this._bas.represent(resolvedBase);
    }

    /**
     * Represents every configured base and converts failures into result entries.
     *
     * Bases without a resolvable name are ignored. With `skipWithoutRepresentDir`,
     * those lacking a directory are recorded but not executed; otherwise the raw
     * represent call is attempted and failures are captured as strings.
     */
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

    /** Builds the structured request shape accepted by `exportStructure`. */
    public newExportStructureReq(base: string, folder: string): BasStructureExportReq {
        return { base, folder };
    }

    /**
     * Reports whether an export response describes any filesystem or migration change.
     * Missing responses and fully unchanged exports return false.
     */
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

    /**
     * Formats an export response into a compact one-line status.
     * Object and migration file counters are included only when migration data exists.
     */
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

    /**
     * Extracts a BasErrorRes from Axios-shaped errors or JSON-string response bodies.
     * Returns null for empty, unrelated, or malformed error payloads.
     */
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

    /**
     * Formats either a structured server error or a general QinSoul transport error.
     * Structured status/error-code prefixes improve UI and log readability.
     */
    public formatError(err: any, origin: string = "qin_desk.bas"): string {
        const parsed = this.parseError(err);
        if (parsed) {
            const codePrefix = [parsed.status, parsed.errorCode].filter(Boolean).join(" ");
            return codePrefix ? `[${codePrefix}] ${parsed.message}` : parsed.message;
        }
        return QinSoul.head.getErrorMessage(err, origin);
    }
}
