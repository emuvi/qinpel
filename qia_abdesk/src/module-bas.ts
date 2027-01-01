import {
    QinBool,
    QinButton,
    QinChars,
    QinColumn,
    QinCombo,
    QinLabel,
    QinLine,
    QinSplitter,
    QinTable,
    QinTabs,
    QinText,
    QinTitled,
} from "qin_case";
import type {
    BasConfig,
    BasRepresentAllItem,
    BasStructureExportRes,
    BasStructureFileInfo,
} from "../../qin_desk/types/qin-talker-bas-types";
import { Module } from "./module";
import { EditBasedWays } from "./module-way";

interface BasContext {
    run(action: () => Promise<void>): Promise<void>;
    getActiveBase(): string;
    onRepresentDirSaved(base: string, representDir: string | null): void;
    showInfo(message: string): void;
    showStructureTab(): void;
}

function shortChecksum(checksum?: string): string {
    if (!checksum) {
        return "-";
    }
    return checksum.length > 12 ? checksum.substring(0, 12) + "..." : checksum;
}

function createStatPill(caption: string): { box: QinLine; valueLabel: QinLabel } {
    const box = new QinLine();
    box.styleAsBordered();
    box.styleAsAlignItemsCenter();
    box.styled({ backgroundColor: "#faf8fc", gap: "6px" });
    const key = new QinLabel(caption + ":");
    key.styled({ fontSize: "12px", color: "#545454", fontWeight: "bold" });
    const valueLabel = new QinLabel("-");
    valueLabel.castedQine().innerText = "-";
    valueLabel.styled({ fontSize: "13px", fontWeight: "bold" });
    key.install(box);
    valueLabel.install(box);
    return { box, valueLabel };
}

function createMonospaceText(readOnly: boolean = true): QinText {
    const text = new QinText({ readOnly });
    text.styleAsWhole();
    text.styled({
        fontFamily: "monospace",
        fontSize: "13px",
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
    });
    return text;
}

function styleFullTable(table: QinTable): QinTable {
    table.styleAsWhole();
    table.styled({
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
    });
    return table;
}

function fillWholePane<T extends QinColumn>(comp: T): T {
    comp.styleAsWhole();
    comp.styled({
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
    });
    return comp;
}

/**
 * Database-base configuration and structure browser.
 *
 * Keeps a snapshot of the active editor so it can detect unsaved changes,
 * coordinate save/delete confirmations, and switch to structure operations.
 */
export class ModuleBAS extends Module implements BasContext {
    private _body = new QinColumn();
    private _selectLine = new QinLine();
    private _listButton = new QinButton({ label: new QinLabel("List") });
    private _basesCombo = new QinCombo();
    private _openButton = new QinButton({ label: new QinLabel("Open") });
    private _newButton = new QinButton({ label: new QinLabel("New") });
    private _saveButton = new QinButton({ label: new QinLabel("Create") });
    private _deleteButton = new QinButton({ label: new QinLabel("Delete") });
    private _representButton = new QinButton({ label: new QinLabel("Represent") });

    private _bodyTabs = new QinTabs();
    private _configTab = new QinColumn();
    private _modeLabel = new QinLabel("");
    private _editor = new EditBasedWays();
    private _structureTab: StructureBAS;

    private _names: string[] = [];
    private _loadedName: string | null = null;
    private _snapshot = "";
    private _busy = false;

    public constructor() {
        super();
        this._body.styleAsWhole();
        this._selectLine.styled({ flexWrap: "wrap", alignItems: "end" });
        this._listButton.install(this._selectLine);
        this._basesCombo.install(this._selectLine);
        for (const button of [
            this._openButton,
            this._newButton,
            this._saveButton,
            this._deleteButton,
            this._representButton,
        ]) {
            button.install(this._selectLine);
        }
        this._selectLine.install(this._body);

        this._configTab.styleAsWhole();
        this._configTab.styled({ overflow: "auto" });
        this._modeLabel.install(this._configTab);
        this._editor.install(this._configTab);

        this._structureTab = new StructureBAS(this);

        this._bodyTabs.styleAsWhole();
        this._bodyTabs.addTab({ title: "Configuration", viewer: this._configTab });
        this._bodyTabs.addTab({ title: "Structure", viewer: this._structureTab });
        this._bodyTabs.install(this._body);
        this._body.install(this);

        this._basesCombo.castedQine().addEventListener("change", () => {
            const selected = this._basesCombo.value || "";
            if (selected) {
                this.qinpel.talk.bas.aux.setSelectedBase(selected);
            }
            this.updateControls();
        });
        this._listButton.addActionMain(() => this.run(() => this.listAvailable()));
        this._openButton.addActionMain(() => this.run(() => this.openSelected()));
        this._newButton.addActionMain(() => this.run(() => this.newBase()));
        this._saveButton.addActionMain(() => this.run(() => this.save()));
        this._deleteButton.addActionMain(() => this.run(() => this.remove()));
        this._representButton.addActionMain(() => {
            this.showStructureTab();
            this._structureTab.actRepresent();
        });

        this._editor.loadConfig(null);
        this.markSaved();
        this.updateControls();
        this.run(() => this.listAvailable());
    }

    public getActiveBase(): string {
        return this._loadedName || this._basesCombo.value || "";
    }

    public showInfo(message: string): void {
        this.qinpel.frame.showInfo(message, "qia_abdesk.bas");
    }

    public showStructureTab(): void {
        this._bodyTabs.selected = "Structure";
    }

    public onRepresentDirSaved(base: string, representDir: string | null): void {
        if (this._loadedName === base) {
            this._editor.setRepresentDir(representDir);
            this.markSaved();
        }
    }

    public async run(action: () => Promise<void>): Promise<void> {
        if (this._busy) return;
        this._busy = true;
        this.updateControls();
        try {
            await action();
        } catch (err) {
            const msg = this.qinpel.talk.bas.aux.formatError(err, "qia_abdesk.bas");
            this.qinpel.frame.showError(msg, "qia_abdesk.bas");
        } finally {
            this._busy = false;
            this.updateControls();
        }
    }

    private updateControls(): void {
        for (const button of [
            this._listButton,
            this._openButton,
            this._newButton,
            this._saveButton,
        ]) {
            button.castedQine().disabled = this._busy;
        }
        const activeBase = this.getActiveBase();
        this._deleteButton.castedQine().disabled = this._busy || this._loadedName === null;
        this._representButton.castedQine().disabled = this._busy || !activeBase;
        this._basesCombo.castedQine().disabled = this._busy;
        if (this._busy) {
            this._editor.qinedHTML.setAttribute("inert", "");
        } else {
            this._editor.qinedHTML.removeAttribute("inert");
        }
        const editing = this._loadedName !== null;
        this._modeLabel.castedQine().innerText = editing
            ? "Editing: " + this._loadedName
            : "New base";
        this._saveButton.qinLabel.castedQine().innerText = editing ? "Update" : "Create";
        this._structureTab.updateControls(this._busy, activeBase);
    }

    private setNames(names: string[], selected: string = this._basesCombo.value): void {
        this._names = names;
        const select = this._basesCombo.castedQine();
        select.replaceChildren();
        this._basesCombo.addItem({ title: "", value: "" });
        for (const name of names) {
            this._basesCombo.addSame(name);
        }
        this._basesCombo.value = names.indexOf(selected) !== -1 ? selected : "";
    }

    private async listAvailable(): Promise<void> {
        const names = await this.qinpel.talk.bas.list();
        const saved = this._basesCombo.value || this.qinpel.talk.bas.aux.getSelectedBase() || "";
        this.setNames(names, saved);
    }

    private nameOf(base: BasConfig): string {
        return this.qinpel.talk.bas.aux.getBaseName(base) || "";
    }

    private markSaved(): void {
        this._snapshot = JSON.stringify(this._editor.value);
    }

    private async mayDiscard(): Promise<boolean> {
        return JSON.stringify(this._editor.value) === this._snapshot
            || await this.qinpel.frame.showDialog("Discard unsaved base configuration changes?");
    }

    private async openSelected(): Promise<void> {
        const name = this._basesCombo.value;
        if (!name) throw new Error("Select a base to open.");
        if (!await this.mayDiscard()) return;
        const base = await this.qinpel.talk.bas.get(name);
        this._editor.loadConfig(base);
        this._loadedName = name;
        this.qinpel.talk.bas.aux.setSelectedBase(name);
        this._structureTab.setRepresentDirValue(base.representDir ?? "");
        this.markSaved();
    }

    private async newBase(): Promise<void> {
        if (!await this.mayDiscard()) return;
        this._loadedName = null;
        this._editor.loadConfig(null);
        this._structureTab.setRepresentDirValue("");
        this.markSaved();
    }

    private async save(): Promise<void> {
        const previousName = this._loadedName;
        const base = this._editor.value;
        const saved = previousName === null
            ? await this.qinpel.talk.bas.create(base)
            : await this.qinpel.talk.bas.update(previousName, base);
        const name = this.nameOf(saved);
        if (!name) throw new Error("The server returned a base without a name. Reload the list.");
        this._loadedName = name;
        this._editor.loadConfig(saved);
        this.qinpel.talk.bas.aux.setSelectedBase(name);
        this._structureTab.setRepresentDirValue(saved.representDir ?? "");
        this.markSaved();
        this.setNames([...this._names.filter((item) => item !== previousName && item !== name), name], name);
        this.showInfo("Base saved: " + name);
    }

    private async remove(): Promise<void> {
        const name = this._loadedName;
        if (name === null) throw new Error("Open a base to delete it.");
        if (!await this.qinpel.frame.showDialog("Delete base '" + name + "'? This cannot be undone.")) return;
        await this.qinpel.talk.bas.delete(name);
        this._loadedName = null;
        this._editor.loadConfig(null);
        this._structureTab.setRepresentDirValue("");
        this.markSaved();
        this.setNames(this._names.filter((item) => item !== name), "");
        this.showInfo("Base deleted: " + name);
    }
}

type ChangeRow = { status: string; relativePath: string };

class StructureBAS extends QinColumn {
    private readonly _ctx: BasContext;

    private _dirLine = new QinLine();
    private _representDirChars = new QinChars();
    private _representDirTitled = new QinTitled({
        label: new QinLabel("Represent Dir"),
        items: [this._representDirChars],
    });
    private _loadDirButton = new QinButton({ label: new QinLabel("Load Dir") });
    private _saveDirButton = new QinButton({ label: new QinLabel("Save Dir") });
    private _representButton = new QinButton({ label: new QinLabel("Represent") });
    private _skipWithoutDirBool = new QinBool();
    private _skipWithoutDirTitled = new QinTitled({
        label: new QinLabel("Skip Without Represent Dir"),
        items: [this._skipWithoutDirBool],
    });
    private _representAllButton = new QinButton({ label: new QinLabel("Represent All") });

    private _exportLine = new QinLine();
    private _targetFolderChars = new QinChars();
    private _targetFolderTitled = new QinTitled({
        label: new QinLabel("Export Target Folder"),
        items: [this._targetFolderChars],
    });
    private _exportButton = new QinButton({ label: new QinLabel("Export Structure") });

    private _summaryLine = new QinLine();
    private _pillBase = createStatPill("Base");
    private _pillDialect = createStatPill("Dialect");
    private _pillTotal = createStatPill("Objects");
    private _pillCreated = createStatPill("Created");
    private _pillUpdated = createStatPill("Updated");
    private _pillUnchanged = createStatPill("Unchanged");
    private _pillRemoved = createStatPill("Removed");

    private _resultsTabs = new QinTabs();
    private _objectsTable = styleFullTable(
        new QinTable({
            head: ["Kind", "Schema", "Name", "Relative Path", "Checksum"],
            singleSelection: true,
        })
    );
    private _changesTable = styleFullTable(
        new QinTable({
            head: ["Status", "Relative Path"],
            singleSelection: true,
        })
    );
    private _representAllTable = styleFullTable(
        new QinTable({
            head: ["Base", "Status", "Objects", "Target / Details"],
            singleSelection: true,
        })
    );

    private _bottomColumn = fillWholePane(new QinColumn());
    private _detailActionLine = new QinLine();
    private _btnSummary = new QinButton({ label: new QinLabel("Summary") });
    private _btnJson = new QinButton({ label: new QinLabel("Response JSON") });
    private _detailText = createMonospaceText(true);
    private _splitter: QinSplitter;

    private _lastExport: BasStructureExportRes | null = null;
    private _lastRepresentAll: BasRepresentAllItem[] = [];
    private _objectRows: BasStructureFileInfo[] = [];
    private _changeRows: ChangeRow[] = [];

    public constructor(ctx: BasContext) {
        super();
        this._ctx = ctx;
        this.styleAsWhole();

        this._dirLine.styled({ flexWrap: "wrap", alignItems: "end" });
        this._representDirChars.styled({ minWidth: "280px" });
        this._skipWithoutDirBool.value = false;
        this._representDirTitled.install(this._dirLine);
        this._loadDirButton.install(this._dirLine);
        this._saveDirButton.install(this._dirLine);
        this._representButton.install(this._dirLine);
        this._skipWithoutDirTitled.install(this._dirLine);
        this._representAllButton.install(this._dirLine);
        this._dirLine.install(this);

        this._exportLine.styled({ flexWrap: "wrap", alignItems: "end" });
        this._targetFolderChars.styled({ minWidth: "320px" });
        this._targetFolderTitled.install(this._exportLine);
        this._exportButton.install(this._exportLine);
        this._exportLine.install(this);

        this._summaryLine.styled({ flexWrap: "wrap", padding: "2px 0px" });
        this._pillBase.box.install(this._summaryLine);
        this._pillDialect.box.install(this._summaryLine);
        this._pillTotal.box.install(this._summaryLine);
        this._pillCreated.box.install(this._summaryLine);
        this._pillUpdated.box.install(this._summaryLine);
        this._pillUnchanged.box.install(this._summaryLine);
        this._pillRemoved.box.install(this._summaryLine);
        this._summaryLine.install(this);

        this._resultsTabs.styleAsWhole();
        this._resultsTabs.styled({ width: "100%", height: "100%", boxSizing: "border-box" });
        this._resultsTabs.addTab({ title: "Objects", viewer: this._objectsTable });
        this._resultsTabs.addTab({ title: "Changes", viewer: this._changesTable });
        this._resultsTabs.addTab({ title: "Represent All", viewer: this._representAllTable });

        this._objectsTable.addOnLineMainAct((row) => {
            this._objectsTable.select(row);
            const item = this._objectRows[row];
            if (item) {
                this._detailText.value = JSON.stringify(item, null, 2);
            }
        });
        this._changesTable.addOnLineMainAct((row) => {
            this._changesTable.select(row);
            const item = this._changeRows[row];
            if (item) {
                this._detailText.value = JSON.stringify(item, null, 2);
            }
        });
        this._representAllTable.addOnLineMainAct((row) => {
            this._representAllTable.select(row);
            const item = this._lastRepresentAll[row];
            if (!item) {
                return;
            }
            if (item.result) {
                this.renderExport(item.result, false);
            }
            this._detailText.value = JSON.stringify(item, null, 2);
        });

        this._btnSummary.install(this._detailActionLine);
        this._btnJson.install(this._detailActionLine);
        this._detailActionLine.install(this._bottomColumn);
        this._detailText.install(this._bottomColumn);

        this._splitter = new QinSplitter({
            horizontal: false,
            sideA: this._resultsTabs,
            sideB: this._bottomColumn,
        });
        this._splitter.styleAsWhole();
        this._splitter.install(this);

        this._loadDirButton.addActionMain(() => this._ctx.run(() => this.actLoadDir()));
        this._saveDirButton.addActionMain(() => this._ctx.run(() => this.actSaveDir()));
        this._representButton.addActionMain(() => this.actRepresent());
        this._representAllButton.addActionMain(() => this._ctx.run(() => this.actRepresentAll()));
        this._exportButton.addActionMain(() => this._ctx.run(() => this.actExport()));
        this._btnSummary.addActionMain(() => this.showSummary());
        this._btnJson.addActionMain(() => this.showResponseJson());
    }

    public setRepresentDirValue(dir: string): void {
        this._representDirChars.value = dir ?? "";
    }

    public updateControls(busy: boolean, activeBase: string): void {
        const noBase = !activeBase;
        this._loadDirButton.castedQine().disabled = busy || noBase;
        this._saveDirButton.castedQine().disabled = busy || noBase;
        this._representButton.castedQine().disabled = busy || noBase;
        this._exportButton.castedQine().disabled = busy || noBase;
        this._representAllButton.castedQine().disabled = busy;
        this._representDirChars.castedQine().disabled = busy;
        this._targetFolderChars.castedQine().disabled = busy;
        if (busy) {
            this._skipWithoutDirBool.qinedHTML.setAttribute("inert", "");
        } else {
            this._skipWithoutDirBool.qinedHTML.removeAttribute("inert");
        }
    }

    public actRepresent(): void {
        this._ctx.run(async () => {
            const base = this._ctx.getActiveBase();
            const res = await this.qinpel.talk.bas.aux.represent(base || undefined);
            this.renderExport(res, true);
            this._resultsTabs.selected = "Objects";
            this._ctx.showInfo(this.qinpel.talk.bas.aux.summarizeExport(res));
        });
    }

    private async actLoadDir(): Promise<void> {
        const base = this._ctx.getActiveBase();
        const resolved = await this.qinpel.talk.bas.aux.resolveBase(base || undefined);
        const dir = await this.qinpel.talk.bas.aux.getRepresentDir(resolved);
        this._representDirChars.value = dir ?? "";
        this._ctx.showInfo(
            dir
                ? `Loaded representDir for '${resolved}': ${dir}`
                : `Base '${resolved}' has no custom representDir (Represent defaults to bas/${resolved}/actual & history).`
        );
    }

    private async actSaveDir(): Promise<void> {
        const base = this._ctx.getActiveBase();
        const resolved = await this.qinpel.talk.bas.aux.resolveBase(base || undefined);
        const raw = this._representDirChars.value?.trim() || null;
        const saved = await this.qinpel.talk.bas.aux.setRepresentDir(resolved, raw);
        this._representDirChars.value = saved.representDir ?? "";
        this._ctx.onRepresentDirSaved(resolved, saved.representDir ?? null);
        this._ctx.showInfo(
            saved.representDir
                ? `Saved representDir for '${resolved}': ${saved.representDir}`
                : `Cleared representDir for '${resolved}'.`
        );
    }

    private async actExport(): Promise<void> {
        const base = this._ctx.getActiveBase();
        const folder = this._targetFolderChars.value?.trim() || "";
        if (!folder) {
            throw new Error("Enter a target folder to export the database structure.");
        }
        const res = await this.qinpel.talk.bas.aux.exportStructure(base || undefined, folder);
        this.renderExport(res, true);
        this._resultsTabs.selected = "Objects";
        this._ctx.showInfo(this.qinpel.talk.bas.aux.summarizeExport(res));
    }

    private async actRepresentAll(): Promise<void> {
        const skipWithoutRepresentDir = Boolean(this._skipWithoutDirBool.value);
        const items = await this.qinpel.talk.bas.aux.representAll({ skipWithoutRepresentDir });
        this._lastRepresentAll = items;
        this._representAllTable.setLines(
            items.map((item) => {
                if (item.skipped) {
                    return [item.base, "SKIPPED", "-", "No representDir configured"];
                }
                if (item.error) {
                    return [item.base, "ERROR", "-", item.error];
                }
                const r = item.result;
                return [
                    item.base,
                    r && this.qinpel.talk.bas.aux.hasStructureChanges(r) ? "UPDATED" : "UNCHANGED",
                    String(r?.totalObjects ?? 0),
                    r?.targetDir || "-",
                ];
            })
        );
        this._resultsTabs.selected = "Represent All";

        let ok = 0;
        let skipped = 0;
        let failed = 0;
        for (const item of items) {
            if (item.skipped) {
                skipped++;
            } else if (item.error) {
                failed++;
            } else {
                ok++;
            }
        }
        const summary = `Represent All finished: ${ok} succeeded, ${skipped} skipped, ${failed} failed.`;
        this._detailText.value = summary + "\n\n" + JSON.stringify(items, null, 2);
        this._ctx.showInfo(summary);
    }

    private renderExport(res: BasStructureExportRes, updateDetail: boolean): void {
        this._lastExport = res;
        this._pillBase.valueLabel.castedQine().innerText = res.base || "-";
        this._pillDialect.valueLabel.castedQine().innerText = res.dialect || "-";
        this._pillTotal.valueLabel.castedQine().innerText = String(res.totalObjects ?? 0);
        this._pillCreated.valueLabel.castedQine().innerText = String(res.createdFiles?.length ?? 0);
        this._pillUpdated.valueLabel.castedQine().innerText = String(res.updatedFiles?.length ?? 0);
        this._pillUnchanged.valueLabel.castedQine().innerText = String(res.unchangedFiles?.length ?? 0);
        this._pillRemoved.valueLabel.castedQine().innerText = String(res.removedFiles?.length ?? 0);

        this._objectRows = res.items || [];
        this._objectsTable.setLines(
            this._objectRows.map((item) => [
                item.kind || "-",
                item.schema || "-",
                item.name || "-",
                item.relativePath || "-",
                shortChecksum(item.checksum),
            ])
        );

        const changes: ChangeRow[] = [];
        for (const p of res.createdFiles || []) {
            changes.push({ status: "CREATED", relativePath: p });
        }
        for (const p of res.updatedFiles || []) {
            changes.push({ status: "UPDATED", relativePath: p });
        }
        for (const p of res.removedFiles || []) {
            changes.push({ status: "REMOVED", relativePath: p });
        }
        for (const p of res.unchangedFiles || []) {
            changes.push({ status: "UNCHANGED", relativePath: p });
        }
        this._changeRows = changes;
        this._changesTable.setLines(changes.map((c) => [c.status, c.relativePath]));

        if (updateDetail) {
            this.showSummary();
        }
    }

    private showSummary(): void {
        if (!this._lastExport) {
            this._detailText.value = this._lastRepresentAll.length > 0
                ? JSON.stringify(this._lastRepresentAll, null, 2)
                : "(no export executed yet)";
            return;
        }
        const res = this._lastExport;
        const lines: string[] = [
            this.qinpel.talk.bas.aux.summarizeExport(res),
            "",
            `Base:            ${res.base}`,
            `Dialect:         ${res.dialect}`,
            `Database:        ${res.databaseProductName || "-"} ${res.databaseProductVersion || ""}`.trim(),
            `Driver:          ${res.driverName || "-"} ${res.driverVersion || ""}`.trim(),
            `Target Dir:      ${res.targetDir}`,
            `Manifest File:   ${res.manifestFile}`,
            `Exported At:     ${res.exportedAt}`,
            `Supported Kinds: ${(res.supportedKinds || []).join(", ")}`,
            `Counts By Kind:  ${JSON.stringify(res.countsByKind || {})}`,
        ];
        if (res.migrations) {
            const m = res.migrations;
            lines.push(
                "",
                `Migrations:      ${m.state} (${m.definitionsCount ?? 0} definitions, ${m.runsCount ?? 0} runs, ${m.logCount ?? 0} logs)`,
                `History Dir:     ${m.targetDir}`,
                `Mig Changes:     created=${m.createdFiles?.length ?? 0}, updated=${m.updatedFiles?.length ?? 0}, unchanged=${m.unchangedFiles?.length ?? 0}, removed=${m.removedFiles?.length ?? 0}`
            );
        }
        this._detailText.value = lines.join("\n");
    }

    private showResponseJson(): void {
        if (this._lastExport) {
            this._detailText.value = JSON.stringify(this._lastExport, null, 2);
        } else if (this._lastRepresentAll.length > 0) {
            this._detailText.value = JSON.stringify(this._lastRepresentAll, null, 2);
        } else {
            this._detailText.value = "(no response loaded)";
        }
    }
}
