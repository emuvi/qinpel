import {
    QinBool,
    QinButton,
    QinChars,
    QinColumn,
    QinCombo,
    QinDivider,
    QinInt,
    QinLabel,
    QinLine,
    QinScroll,
    QinSplitter,
    QinTable,
    QinTabs,
    QinText,
    QinTitled,
} from "qin_case";
import type {
    MigAppliedInfo,
    MigDefinitionInfo,
    MigExecRes,
    MigExportFileInfo,
    MigExportRes,
    MigHistoryReq,
    MigLogEntry,
    MigPlanRes,
    MigScriptItem,
    MigStatusRes,
    MigValidateRes,
} from "../../qin_desk/types/qin-talker-mig-types";
import { Module } from "./module";

/** Shared contract between the migration tabs and the top-level migration panel. */
interface MigContext {
    getBase(): string;
    getStatus(): MigStatusRes | null;
    refreshAll(): Promise<void>;
    notifyInfo(message: string, origin: string): void;
    notifyError(err: any, origin: string): void;
    openRepairFor(version: string): void;
    openMaintenanceForUnlock(force: boolean): void;
    showValidationResult(val: MigValidateRes): void;
}

function optionalPositiveInt(val: number | null): number | undefined {
    // The migration API omits optional numeric values instead of receiving zero.
    if (val === null || val === undefined || isNaN(val)) {
        return undefined;
    }
    return Math.trunc(val);
}

function parseTriStateBool(raw: string): boolean | undefined {
    // Empty and unknown string values represent an unspecified migration flag.
    if (raw === "true") {
        return true;
    }
    if (raw === "false") {
        return false;
    }
    return undefined;
}

function boolText(flag?: boolean): string {
    return flag ? "true" : "false";
}

function shortHash(hash?: string): string {
    if (!hash) {
        return "-";
    }
    return hash.length > 12 ? hash.substring(0, 12) + "..." : hash;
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

function fillWholeSplitPane<T extends QinColumn>(comp: T): T {
    comp.styleAsWhole();
    comp.styled({
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
    });
    return comp;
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

function styleStateBadge(label: QinLabel, state?: string): void {
    const text = state || "-";
    label.castedQine().innerText = text;
    if (text === "HEALTHY") {
        label.styled({
            backgroundColor: "#d6f5e3",
            color: "#0b5d33",
            padding: "2px 6px",
            borderRadius: "3px",
        });
    } else if (text === "DIRTY") {
        label.styled({
            backgroundColor: "#fbd8da",
            color: "#8a0f18",
            padding: "2px 6px",
            borderRadius: "3px",
        });
    } else if (text === "LOCKED") {
        label.styled({
            backgroundColor: "#fff0c2",
            color: "#705000",
            padding: "2px 6px",
            borderRadius: "3px",
        });
    } else {
        label.styled({
            backgroundColor: "#e3e3e3",
            color: "#3a3a3a",
            padding: "2px 6px",
            borderRadius: "3px",
        });
    }
}

/**
 * Database schema migration manager.
 *
 * Coordinates base selection, migration status, definitions, registration,
 * execution planning, history, maintenance, and batch ensure operations.
 */
export class ModuleMIG extends Module implements MigContext {
    private _rootColumn = new QinColumn();

    private _topLine = new QinLine();
    private _baseCombo = new QinCombo();
    private _reloadBasesButton = new QinButton({ label: new QinLabel("Reload Bases") });
    private _refreshButton = new QinButton({ label: new QinLabel("Refresh") });
    private _initButton = new QinButton({ label: new QinLabel("Init Schema") });
    private _validateButton = new QinButton({ label: new QinLabel("Validate") });

    private _summaryLine = new QinLine();
    private _pillState = createStatPill("State");
    private _pillDialect = createStatPill("Dialect");
    private _pillCurrent = createStatPill("Current");
    private _pillApplied = createStatPill("Applied");
    private _pillPending = createStatPill("Pending");
    private _pillDirty = createStatPill("Dirty");

    private _lockAlertLine = new QinLine();
    private _lockAlertLabel = new QinLabel("");
    private _quickUnlockButton = new QinButton({ label: new QinLabel("Unlock...") });

    private _bodyTabs = new QinTabs();
    private _statusTab: StatusMIG;
    private _definitionsTab: DefinitionsMIG;
    private _registerTab: RegisterMIG;
    private _executeTab: ExecuteMIG;
    private _historyTab: HistoryMIG;
    private _maintenanceTab: MaintenanceMIG;
    private _ensureTab: EnsureMIG;
    private _exportTab: ExportMIG;

    private _currentBase = "";
    private _currentStatus: MigStatusRes | null = null;

    public constructor() {
        super();
        this._rootColumn.styleAsWhole();

        this._statusTab = new StatusMIG(this);
        this._definitionsTab = new DefinitionsMIG(this);
        this._registerTab = new RegisterMIG(this);
        this._executeTab = new ExecuteMIG(this);
        this._historyTab = new HistoryMIG(this);
        this._maintenanceTab = new MaintenanceMIG(this);
        this._ensureTab = new EnsureMIG(this);
        this._exportTab = new ExportMIG(this);

        this.initTopBar();
        this.initSummaryBar();
        this.initLockAlertBar();
        this.initTabs();

        this._rootColumn.install(this);
        this.loadBases();
    }

    private initTopBar(): void {
        this._baseCombo.styled({ minWidth: "180px" });
        this._baseCombo.castedQine().addEventListener("change", () => {
            this._currentBase = this._baseCombo.value || "";
            if (this._currentBase) {
                this.qinpel.talk.mig.aux.setSelectedBase(this._currentBase);
            }
            this._historyTab.resetPagination();
            this._exportTab.onBaseChanged(this._currentBase);
            this.refreshAll();
        });
        this._reloadBasesButton.addActionMain((_) => this.loadBases());
        this._refreshButton.addActionMain((_) => this.refreshAll());
        this._initButton.addActionMain((_) => this.actInitSchema());
        this._validateButton.addActionMain((_) => this.actValidate());

        this._baseCombo.install(this._topLine);
        this._reloadBasesButton.install(this._topLine);
        this._refreshButton.install(this._topLine);
        this._initButton.install(this._topLine);
        this._validateButton.install(this._topLine);
        this._topLine.install(this._rootColumn);
    }

    private initSummaryBar(): void {
        this._summaryLine.styled({ padding: "2px 0px" });
        this._pillState.box.install(this._summaryLine);
        this._pillDialect.box.install(this._summaryLine);
        this._pillCurrent.box.install(this._summaryLine);
        this._pillApplied.box.install(this._summaryLine);
        this._pillPending.box.install(this._summaryLine);
        this._pillDirty.box.install(this._summaryLine);
        this._summaryLine.install(this._rootColumn);
    }

    private initLockAlertBar(): void {
        this._lockAlertLine.styleAsBordered();
        this._lockAlertLine.styleAsAlignItemsCenter();
        this._lockAlertLine.styled({
            backgroundColor: "#fff3cc",
            color: "#664900",
            gap: "8px",
        });
        this._lockAlertLabel.styled({ fontWeight: "bold", fontSize: "13px" });
        this._quickUnlockButton.addActionMain((_) => {
            const lock = this._currentStatus?.lock;
            this.openMaintenanceForUnlock(Boolean(lock && !lock.expired));
        });
        this._lockAlertLabel.install(this._lockAlertLine);
        this._quickUnlockButton.install(this._lockAlertLine);
        this._lockAlertLine.install(this._rootColumn);
        this._lockAlertLine.unDisplay();
    }

    private initTabs(): void {
        this._bodyTabs.styleAsWhole();
        this._bodyTabs.addTab({ title: "Status", viewer: this._statusTab });
        this._bodyTabs.addTab({ title: "Definitions", viewer: this._definitionsTab });
        this._bodyTabs.addTab({ title: "Register", viewer: this._registerTab });
        this._bodyTabs.addTab({ title: "Execute", viewer: this._executeTab });
        this._bodyTabs.addTab({ title: "History", viewer: this._historyTab });
        this._bodyTabs.addTab({ title: "Maintenance", viewer: this._maintenanceTab });
        this._bodyTabs.addTab({ title: "Ensure", viewer: this._ensureTab });
        this._bodyTabs.addTab({ title: "Export", viewer: this._exportTab });
        this._bodyTabs.install(this._rootColumn);
    }

    public getBase(): string {
        return this._currentBase;
    }

    public getStatus(): MigStatusRes | null {
        return this._currentStatus;
    }

    public notifyInfo(message: string, origin: string): void {
        this.qinpel.frame.statusInfo(message, origin);
    }

    public notifyError(err: any, origin: string): void {
        const msg = this.qinpel.talk.mig.aux.formatError(err, origin);
        this.qinpel.frame.statusError(msg, origin);
        this.qinpel.frame.showError(msg, origin);
    }

    public openRepairFor(version: string): void {
        this._maintenanceTab.setRepairVersion(version);
        this._bodyTabs.selected = "Maintenance";
    }

    public openMaintenanceForUnlock(force: boolean): void {
        this._maintenanceTab.setUnlockForce(force);
        this._bodyTabs.selected = "Maintenance";
    }

    public showValidationResult(val: MigValidateRes): void {
        this._statusTab.showValidation(val);
        this._bodyTabs.selected = "Status";
    }

    private async loadBases(): Promise<void> {
        try {
            const bases = await this.qinpel.talk.bas.list();
            const selectEl = this._baseCombo.castedQine();
            selectEl.innerHTML = "";

            if (!bases || bases.length === 0) {
                this._baseCombo.addItem({ title: "(no bases available)", value: "" });
                this._currentBase = "";
                this._currentStatus = null;
                return;
            }

            for (const base of bases) {
                this._baseCombo.addSame(base);
            }

            const saved = this.qinpel.talk.mig.aux.getSelectedBase();
            if (saved && bases.indexOf(saved) >= 0) {
                this._currentBase = saved;
            } else {
                this._currentBase = bases[0];
                this.qinpel.talk.mig.aux.setSelectedBase(this._currentBase);
            }
            this._baseCombo.value = this._currentBase;
            this._exportTab.onBaseChanged(this._currentBase);
            await this.refreshAll();
        } catch (err) {
            this.notifyError(err, "ef1c408c-4159-4370-b6ae-efb845b9fa47");
        }
    }

    public async refreshAll(): Promise<void> {
        if (!this._currentBase) {
            return;
        }
        try {
            const status = await this.qinpel.talk.mig.status(this._currentBase);
            this._currentStatus = status;
            this.renderStatusSummary(status);

            this._statusTab.onStatusUpdated(status);
            this._executeTab.onStatusUpdated(status);
            this._maintenanceTab.onStatusUpdated(status);

            if (status.initialized) {
                await Promise.all([
                    this._definitionsTab.reload(),
                    this._historyTab.reload(),
                ]);
            } else {
                this._definitionsTab.clear();
                this._historyTab.clear();
            }
        } catch (err) {
            this.notifyError(err, "4cb77025-1e6a-41d3-82d2-757cc7bea711");
        }
    }

    private renderStatusSummary(status: MigStatusRes): void {
        styleStateBadge(this._pillState.valueLabel, status.state);
        this._pillDialect.valueLabel.castedQine().innerText = status.dialect || "-";
        this._pillCurrent.valueLabel.castedQine().innerText = status.currentVersion || "(none)";
        this._pillApplied.valueLabel.castedQine().innerText = String(status.appliedCount ?? 0);
        this._pillPending.valueLabel.castedQine().innerText = String(status.pendingCount ?? 0);
        this._pillDirty.valueLabel.castedQine().innerText = String(status.dirtyCount ?? 0);

        if (status.lock) {
            const lock = status.lock;
            this._lockAlertLabel.castedQine().innerText =
                `Lock ${lock.expired ? "(EXPIRED)" : "(ACTIVE)"} | acquiredBy=${lock.acquiredBy}` +
                ` | expiresAt=${lock.expiresAt} | runId=${lock.runId || "-"}`;
            this._lockAlertLine.reDisplay();
        } else {
            this._lockAlertLine.unDisplay();
        }
    }

    private async actInitSchema(): Promise<void> {
        if (!this._currentBase) {
            return;
        }
        try {
            const res = await this.qinpel.talk.mig.init(this._currentBase);
            const msg =
                `Initialized on '${res.base}' (${res.dialect}). ` +
                `Created: [${(res.createdTables || []).join(", ")}], ` +
                `Existing: [${(res.existingTables || []).join(", ")}]`;
            this.notifyInfo(msg, "{qia_abdesk.mig}");
            this.qinpel.frame.showInfo(msg, "8ee65079-43d2-486b-ae69-22c2c3ce00f3");
            await this.refreshAll();
        } catch (err) {
            this.notifyError(err, "fe95e76b-f7fa-4a1f-9488-c3c031d9c280");
        }
    }

    private async actValidate(): Promise<void> {
        if (!this._currentBase) {
            return;
        }
        try {
            const val = await this.qinpel.talk.mig.aux.checkValid(this._currentBase);
            this.showValidationResult(val);
            const msg = val.valid
                ? `Validation passed on '${val.base}' (${val.checkedCount} definitions checked).`
                : `Validation found ${val.issues.length} issue(s) on '${val.base}'.`;
            this.notifyInfo(msg, "cac92fc5-b577-4062-beed-60c7c15a121d");
        } catch (err) {
            this.notifyError(err, "d941ffb0-2159-43db-8d61-a669ec4cb71b");
        }
    }
}

class StatusMIG extends QinColumn {
    private readonly _ctx: MigContext;

    private _innerTabs = new QinTabs();
    private _pendingTable = styleFullTable(
        new QinTable({
            head: ["Version", "Name", "Author", "Tx", "Rev", "Destr Up", "Checksum"],
            singleSelection: true,
        })
    );
    private _appliedTable = styleFullTable(
        new QinTable({
            head: ["#", "Version", "Name", "Applied At", "ms", "Applied By", "Checksum"],
            singleSelection: true,
        })
    );
    private _dirtyTable = styleFullTable(
        new QinTable({
            head: ["Version", "Name", "Applied At", "Applied By", "Status"],
            singleSelection: true,
        })
    );

    private _bottomColumn = fillWholeSplitPane(new QinColumn());
    private _detailActionLine = new QinLine();
    private _btnStatusJson = new QinButton({ label: new QinLabel("Status JSON") });
    private _btnValidate = new QinButton({ label: new QinLabel("Validate") });
    private _btnRepairDirty = new QinButton({ label: new QinLabel("Repair Selected Dirty") });
    private _detailText = createMonospaceText(true);
    private _splitter: QinSplitter;

    private _pendingRows: Array<MigDefinitionInfo> = [];
    private _appliedRows: Array<MigAppliedInfo> = [];
    private _dirtyRows: Array<MigAppliedInfo> = [];
    private _selectedDirtyVersion = "";

    public constructor(ctx: MigContext) {
        super();
        this._ctx = ctx;
        this.styleAsWhole();

        this._innerTabs.styleAsWhole();
        this._innerTabs.styled({ width: "100%", height: "100%", boxSizing: "border-box" });
        this._innerTabs.addTab({ title: "Pending", viewer: this._pendingTable });
        this._innerTabs.addTab({ title: "Applied", viewer: this._appliedTable });
        this._innerTabs.addTab({ title: "Dirty", viewer: this._dirtyTable });

        this._pendingTable.addOnLineMainAct((row) => {
            this._pendingTable.select(row);
            const item = this._pendingRows[row];
            if (item) {
                this._detailText.value = JSON.stringify(item, null, 2);
            }
        });
        this._appliedTable.addOnLineMainAct((row) => {
            this._appliedTable.select(row);
            const item = this._appliedRows[row];
            if (item) {
                this._detailText.value = JSON.stringify(item, null, 2);
            }
        });
        this._dirtyTable.addOnLineMainAct((row) => {
            this._dirtyTable.select(row);
            const item = this._dirtyRows[row];
            if (item) {
                this._selectedDirtyVersion = item.version;
                this._detailText.value = JSON.stringify(item, null, 2);
            }
        });

        this._btnStatusJson.addActionMain((_) => {
            const st = this._ctx.getStatus();
            this._detailText.value = st ? JSON.stringify(st, null, 2) : "(no status loaded)";
        });
        this._btnValidate.addActionMain((_) => this.actValidate());
        this._btnRepairDirty.addActionMain((_) => {
            const target = this._selectedDirtyVersion || this._dirtyRows[0]?.version || "";
            if (!target) {
                this.qinpel.frame.showInfo("No DIRTY migration selected or present.", "{qia_abdesk.mig}");
                return;
            }
            this._ctx.openRepairFor(target);
        });

        this._btnStatusJson.install(this._detailActionLine);
        this._btnValidate.install(this._detailActionLine);
        this._btnRepairDirty.install(this._detailActionLine);
        this._detailActionLine.install(this._bottomColumn);
        this._detailText.install(this._bottomColumn);

        this._splitter = new QinSplitter({
            horizontal: false,
            sideA: this._innerTabs,
            sideB: this._bottomColumn,
        });
        this._splitter.styleAsWhole();
        this._splitter.install(this);
    }

    public onStatusUpdated(status: MigStatusRes): void {
        this._pendingRows = status.pending || [];
        this._pendingTable.setLines(
            this._pendingRows.map((item) => [
                item.version || "-",
                item.name || "-",
                item.author || "-",
                boolText(item.transactional),
                boolText(item.reversible),
                boolText(item.destructiveUp),
                shortHash(item.upChecksum),
            ])
        );

        const appliedReversed: Array<MigAppliedInfo> = [];
        const srcApplied = status.applied || [];
        for (let i = srcApplied.length - 1; i >= 0; i--) {
            appliedReversed.push(srcApplied[i]);
        }
        this._appliedRows = appliedReversed;
        this._appliedTable.setLines(
            this._appliedRows.map((item) => [
                item.appliedOrder !== undefined && item.appliedOrder !== null ? String(item.appliedOrder) : "-",
                item.version || "-",
                item.name || "-",
                item.appliedAt || "-",
                item.executionMs !== undefined && item.executionMs !== null ? String(item.executionMs) : "0",
                item.appliedBy || "-",
                shortHash(item.checksum),
            ])
        );

        this._dirtyRows = status.dirty || [];
        this._selectedDirtyVersion = this._dirtyRows[0]?.version || "";
        this._dirtyTable.setLines(
            this._dirtyRows.map((item) => [
                item.version || "-",
                item.name || "-",
                item.appliedAt || "-",
                item.appliedBy || "-",
                item.status || "DIRTY",
            ])
        );

        this._detailText.value = JSON.stringify(status, null, 2);
        if (this._dirtyRows.length > 0) {
            this._innerTabs.selected = "Dirty";
        }
    }

    public showValidation(val: MigValidateRes): void {
        const lines: Array<string> = [
            `Validation Result: valid=${val.valid} | state=${val.state} | checked=${val.checkedCount}`,
            "",
        ];
        if (!val.issues || val.issues.length === 0) {
            lines.push("All definitions and applied checksums are valid.");
        } else {
            for (const issue of val.issues) {
                let line = `[${issue.code}] version=${issue.version || "-"}: ${issue.message}`;
                if (issue.expectedChecksum) {
                    line += ` (expected=${issue.expectedChecksum}, actual=${issue.actualChecksum})`;
                }
                lines.push(line);
            }
        }
        lines.push("", "--- Raw JSON ---", JSON.stringify(val, null, 2));
        this._detailText.value = lines.join("\n");
    }

    private async actValidate(): Promise<void> {
        const base = this._ctx.getBase();
        if (!base) {
            return;
        }
        try {
            const val = await this.qinpel.talk.mig.aux.checkValid(base);
            this.showValidation(val);
            this._ctx.notifyInfo(
                val.valid
                    ? `Validation passed on '${val.base}'.`
                    : `Validation found ${val.issues.length} issue(s) on '${val.base}'.`,
                "ac012a4a-98cc-4cb6-b0bf-178649dcaf8b"
            );
        } catch (err) {
            this._ctx.notifyError(err, "9dc2eb73-2035-4c52-88d6-6a2bb591bed8");
        }
    }
}

class DefinitionsMIG extends QinColumn {
    private readonly _ctx: MigContext;

    private _actLine = new QinLine();
    private _includeSqlBool = new QinBool({ initial: true });
    private _includeSqlTitled = new QinTitled({ label: new QinLabel("Include SQL"), items: [this._includeSqlBool] });
    private _reloadButton = new QinButton({ label: new QinLabel("Reload") });

    private _table = styleFullTable(
        new QinTable({
            head: ["Version", "Name", "Author", "Tx", "Rev", "Destr (U/D)", "UP Checksum", "Registered At"],
            singleSelection: true,
        })
    );
    private _sqlText = createMonospaceText(true);
    private _splitter: QinSplitter;
    private _rows: Array<MigDefinitionInfo> = [];

    public constructor(ctx: MigContext) {
        super();
        this._ctx = ctx;
        this.styleAsWhole();

        this._includeSqlBool.addActionMain((_) => this.reload());
        this._reloadButton.addActionMain((_) => this.reload());
        this._table.addOnLineMainAct((row) => {
            this._table.select(row);
            const def = this._rows[row];
            if (def) {
                this.showDefinition(def);
            }
        });

        this._includeSqlTitled.install(this._actLine);
        this._reloadButton.install(this._actLine);
        this._actLine.install(this);

        this._splitter = new QinSplitter({
            horizontal: false,
            sideA: this._table,
            sideB: this._sqlText,
        });
        this._splitter.styleAsWhole();
        this._splitter.install(this);
    }

    public clear(): void {
        this._rows = [];
        this._table.delLines();
        this._sqlText.value = "";
    }

    public async reload(): Promise<void> {
        const base = this._ctx.getBase();
        if (!base) {
            return;
        }
        try {
            const res = await this.qinpel.talk.mig.definitions(base, Boolean(this._includeSqlBool.value));
            this._rows = res.definitions || [];
            this._table.setLines(
                this._rows.map((def) => [
                    def.version || "-",
                    def.name || "-",
                    def.author || "-",
                    boolText(def.transactional),
                    boolText(def.reversible),
                    `${boolText(def.destructiveUp)}/${boolText(def.destructiveDown)}`,
                    shortHash(def.upChecksum),
                    def.registeredAt || "-",
                ])
            );
            if (this._rows.length === 0) {
                this._sqlText.value = "(no registered definitions)";
            } else {
                this._table.select(0);
                this.showDefinition(this._rows[0]);
            }
        } catch (err) {
            this._ctx.notifyError(err, "0d63780d-1359-44ff-921a-91e18763deab");
        }
    }

    private showDefinition(def: MigDefinitionInfo): void {
        const lines: Array<string> = [
            `Version: ${def.version} | Name: ${def.name}`,
            `Author: ${def.author} | Registered At: ${def.registeredAt} | By: ${def.registeredBy}`,
            `Flags: transactional=${def.transactional}, reversible=${def.reversible}, destructiveUp=${def.destructiveUp}, destructiveDown=${def.destructiveDown}`,
            `Risks: ${(def.detectedRisks && def.detectedRisks.length > 0) ? def.detectedRisks.join(", ") : "(none)"}`,
        ];
        if (def.description) {
            lines.push(`Description: ${def.description}`);
        }
        lines.push(
            "",
            `=== UP SQL (sha256: ${def.upChecksum}) ===`,
            def.upSql || "(Include SQL unchecked)"
        );
        if (def.downSql || def.downChecksum) {
            lines.push(
                "",
                `=== DOWN SQL (sha256: ${def.downChecksum || "-"}) ===`,
                def.downSql || "(Include SQL unchecked)"
            );
        }
        this._sqlText.value = lines.join("\n");
    }
}

class RegisterMIG extends QinScroll {
    private readonly _ctx: MigContext;
    private _bodyColumn = new QinColumn();

    private _versionChars = new QinChars();
    private _utcNowButton = new QinButton({ label: new QinLabel("UTC Now") });
    private _versionTitled = new QinTitled({
        label: new QinLabel("Version"),
        items: [this._versionChars, this._utcNowButton],
    });
    private _nameChars = new QinChars();
    private _nameTitled = new QinTitled({ label: new QinLabel("Name"), items: [this._nameChars] });
    private _authorChars = new QinChars();
    private _authorTitled = new QinTitled({ label: new QinLabel("Author (optional)"), items: [this._authorChars] });
    private _descChars = new QinChars();
    private _descTitled = new QinTitled({ label: new QinLabel("Description"), items: [this._descChars] });
    private _metaLine = new QinLine({
        items: [this._versionTitled, this._nameTitled, this._authorTitled, this._descTitled],
    });

    private _txCombo = new QinCombo({
        items: [
            { title: "true (default)", value: "true", selected: true },
            { title: "false", value: "false" },
        ],
    });
    private _txTitled = new QinTitled({ label: new QinLabel("Transactional"), items: [this._txCombo] });

    private _revCombo = new QinCombo({
        items: [
            { title: "auto (by downSql)", value: "auto", selected: true },
            { title: "true", value: "true" },
            { title: "false", value: "false" },
        ],
    });
    private _revTitled = new QinTitled({ label: new QinLabel("Reversible"), items: [this._revCombo] });

    private _destrUpCombo = new QinCombo({
        items: [
            { title: "auto-detect", value: "auto", selected: true },
            { title: "true", value: "true" },
            { title: "false", value: "false" },
        ],
    });
    private _destrUpTitled = new QinTitled({ label: new QinLabel("Destructive Up"), items: [this._destrUpCombo] });

    private _destrDownCombo = new QinCombo({
        items: [
            { title: "auto-detect", value: "auto", selected: true },
            { title: "true", value: "true" },
            { title: "false", value: "false" },
        ],
    });
    private _destrDownTitled = new QinTitled({ label: new QinLabel("Destructive Down"), items: [this._destrDownCombo] });

    private _flagsLine = new QinLine({
        items: [this._txTitled, this._revTitled, this._destrUpTitled, this._destrDownTitled],
    });

    private _upSqlText = createMonospaceText(false);
    private _downSqlText = createMonospaceText(false);
    private _sqlSplitter: QinSplitter;

    private _registerButton = new QinButton({ label: new QinLabel("Register Migration") });
    private _clearButton = new QinButton({ label: new QinLabel("Clear") });
    private _actionLine = new QinLine({ items: [this._registerButton, this._clearButton] });

    private _resultText = createMonospaceText(true);

    public constructor(ctx: MigContext) {
        super();
        this._ctx = ctx;
        this.styleAsWhole();
        this._bodyColumn.styleAsWhole();

        this._utcNowButton.addActionMain((_) => {
            this._versionChars.value = this.qinpel.talk.mig.aux.formatTimestampVersion();
        });
        this._registerButton.addActionMain((_) => this.actRegister());
        this._clearButton.addActionMain((_) => this.actClear());

        const upBox = fillWholeSplitPane(new QinColumn());
        new QinLabel("UP SQL").install(upBox);
        this._upSqlText.install(upBox);

        const downBox = fillWholeSplitPane(new QinColumn());
        new QinLabel("DOWN SQL (optional)").install(downBox);
        this._downSqlText.install(downBox);

        this._sqlSplitter = new QinSplitter({
            horizontal: true,
            sideA: upBox,
            sideB: downBox,
        });
        this._sqlSplitter.styleAsWhole();
        this._sqlSplitter.styled({ minHeight: "180px", width: "100%" });

        this._resultText.styled({ minHeight: "130px" });

        this._metaLine.install(this._bodyColumn);
        this._flagsLine.install(this._bodyColumn);
        this._sqlSplitter.install(this._bodyColumn);
        this._actionLine.install(this._bodyColumn);
        this._resultText.install(this._bodyColumn);
        this._bodyColumn.install(this);
    }

    private actClear(): void {
        this._versionChars.value = "";
        this._nameChars.value = "";
        this._authorChars.value = "";
        this._descChars.value = "";
        this._txCombo.value = "true";
        this._revCombo.value = "auto";
        this._destrUpCombo.value = "auto";
        this._destrDownCombo.value = "auto";
        this._upSqlText.value = "";
        this._downSqlText.value = "";
        this._resultText.value = "";
    }

    private async actRegister(): Promise<void> {
        const base = this._ctx.getBase();
        if (!base) {
            return;
        }
        try {
            const downRaw = this._downSqlText.value || "";
            const req = this.qinpel.talk.mig.aux.newRegisterReq(
                base,
                (this._versionChars.value || "").trim(),
                (this._nameChars.value || "").trim(),
                this._upSqlText.value || "",
                downRaw.trim() ? downRaw : undefined,
                {
                    description: (this._descChars.value || "").trim() || undefined,
                    author: (this._authorChars.value || "").trim() || undefined,
                    transactional: parseTriStateBool(this._txCombo.value),
                    reversible: parseTriStateBool(this._revCombo.value),
                    destructiveUp: parseTriStateBool(this._destrUpCombo.value),
                    destructiveDown: parseTriStateBool(this._destrDownCombo.value),
                }
            );
            const res = await this.qinpel.talk.mig.register(req);
            this._resultText.value = JSON.stringify(res, null, 2);
            this._ctx.notifyInfo(
                res.alreadyExisted
                    ? `Migration '${res.version}' already registered with identical checksum.`
                    : `Registered migration '${res.version}' (${res.name}).`,
                "584f1157-be32-49ef-82bd-06690125c89f"
            );
            await this._ctx.refreshAll();
        } catch (err) {
            this._ctx.notifyError(err, "e57e473e-378c-45d9-a269-d8a2e42e14b3");
        }
    }
}

class ExecuteMIG extends QinColumn {
    private readonly _ctx: MigContext;
    private _subTabs = new QinTabs();

    private _upColumn = fillWholeSplitPane(new QinColumn());
    private _upTargetCombo = new QinCombo({ items: [{ title: "latest", value: "latest", selected: true }] });
    private _upTargetTitled = new QinTitled({ label: new QinLabel("Target Version"), items: [this._upTargetCombo] });
    private _upAllowDestrBool = new QinBool();
    private _upAllowDestrTitled = new QinTitled({ label: new QinLabel("Allow Destructive"), items: [this._upAllowDestrBool] });
    private _upLockTimeoutInt = new QinInt();
    private _upLockTimeoutTitled = new QinTitled({ label: new QinLabel("Lock Timeout (ms)"), items: [this._upLockTimeoutInt] });
    private _upStmtTimeoutInt = new QinInt();
    private _upStmtTimeoutTitled = new QinTitled({ label: new QinLabel("Stmt Timeout (ms)"), items: [this._upStmtTimeoutInt] });
    private _upReasonChars = new QinChars();
    private _upReasonTitled = new QinTitled({ label: new QinLabel("Reason"), items: [this._upReasonChars] });
    private _btnPlanUp = new QinButton({ label: new QinLabel("Plan Upgrade") });
    private _btnRunUp = new QinButton({ label: new QinLabel("Run Upgrade") });

    private _dgColumn = fillWholeSplitPane(new QinColumn());
    private _dgModeCombo = new QinCombo({
        items: [
            { title: "By steps", value: "steps", selected: true },
            { title: "To version", value: "toVersion" },
        ],
    });
    private _dgModeTitled = new QinTitled({ label: new QinLabel("Mode"), items: [this._dgModeCombo] });
    private _dgStepsInt = new QinInt({ initial: 1 });
    private _dgStepsTitled = new QinTitled({ label: new QinLabel("Steps"), items: [this._dgStepsInt] });
    private _dgTargetCombo = new QinCombo({ items: [{ title: "(revert all applied)", value: "", selected: true }] });
    private _dgTargetTitled = new QinTitled({ label: new QinLabel("Target Version"), items: [this._dgTargetCombo] });
    private _dgConfirmDestrBool = new QinBool();
    private _dgConfirmDestrTitled = new QinTitled({ label: new QinLabel("Confirm Destructive"), items: [this._dgConfirmDestrBool] });
    private _dgLockTimeoutInt = new QinInt();
    private _dgLockTimeoutTitled = new QinTitled({ label: new QinLabel("Lock Timeout (ms)"), items: [this._dgLockTimeoutInt] });
    private _dgStmtTimeoutInt = new QinInt();
    private _dgStmtTimeoutTitled = new QinTitled({ label: new QinLabel("Stmt Timeout (ms)"), items: [this._dgStmtTimeoutInt] });
    private _dgReasonChars = new QinChars();
    private _dgReasonTitled = new QinTitled({ label: new QinLabel("Reason"), items: [this._dgReasonChars] });
    private _btnPlanDown = new QinButton({ label: new QinLabel("Plan Downgrade") });
    private _btnRunDown = new QinButton({ label: new QinLabel("Run Downgrade") });

    private _outputText = createMonospaceText(true);
    private _splitter: QinSplitter;

    public constructor(ctx: MigContext) {
        super();
        this._ctx = ctx;
        this.styleAsWhole();

        this.initUpgradeTab();
        this.initDowngradeTab();

        this._subTabs.styleAsWhole();
        this._subTabs.styled({ width: "100%", height: "100%", boxSizing: "border-box" });
        this._subTabs.addTab({ title: "Upgrade", viewer: this._upColumn });
        this._subTabs.addTab({ title: "Downgrade", viewer: this._dgColumn });

        this._splitter = new QinSplitter({
            horizontal: false,
            sideA: this._subTabs,
            sideB: this._outputText,
        });
        this._splitter.styleAsWhole();
        this._splitter.install(this);
    }

    private initUpgradeTab(): void {
        const scroll = new QinScroll();
        scroll.styleAsWhole();
        const inner = new QinColumn();
        const formLine = new QinLine({
            items: [
                this._upTargetTitled,
                this._upAllowDestrTitled,
                this._upLockTimeoutTitled,
                this._upStmtTimeoutTitled,
                this._upReasonTitled,
            ],
        });
        const btnLine = new QinLine({ items: [this._btnPlanUp, this._btnRunUp] });

        this._btnPlanUp.addActionMain((_) => this.actPlanUpgrade());
        this._btnRunUp.addActionMain((_) => this.actRunUpgrade());

        formLine.install(inner);
        btnLine.install(inner);
        inner.install(scroll);
        scroll.install(this._upColumn);
    }

    private initDowngradeTab(): void {
        const scroll = new QinScroll();
        scroll.styleAsWhole();
        const inner = new QinColumn();

        this._dgTargetTitled.unDisplay();
        this._dgModeCombo.castedQine().addEventListener("change", () => {
            if (this._dgModeCombo.value === "steps") {
                this._dgStepsTitled.reDisplay();
                this._dgTargetTitled.unDisplay();
            } else {
                this._dgStepsTitled.unDisplay();
                this._dgTargetTitled.reDisplay();
            }
        });

        const formLine = new QinLine({
            items: [
                this._dgModeTitled,
                this._dgStepsTitled,
                this._dgTargetTitled,
                this._dgConfirmDestrTitled,
                this._dgLockTimeoutTitled,
                this._dgStmtTimeoutTitled,
                this._dgReasonTitled,
            ],
        });
        const btnLine = new QinLine({ items: [this._btnPlanDown, this._btnRunDown] });

        this._btnPlanDown.addActionMain((_) => this.actPlanDowngrade());
        this._btnRunDown.addActionMain((_) => this.actRunDowngrade());

        formLine.install(inner);
        btnLine.install(inner);
        inner.install(scroll);
        scroll.install(this._dgColumn);
    }

    public onStatusUpdated(status: MigStatusRes): void {
        const prevUp = this._upTargetCombo.value;
        const upEl = this._upTargetCombo.castedQine();
        upEl.innerHTML = "";
        this._upTargetCombo.addItem({ title: "latest", value: "latest", selected: true });
        for (const def of status.pending || []) {
            this._upTargetCombo.addItem({ title: `${def.version} - ${def.name}`, value: def.version });
        }
        if (prevUp && Array.from(upEl.options).some((o) => o.value === prevUp)) {
            this._upTargetCombo.value = prevUp;
        }

        const prevDown = this._dgTargetCombo.value;
        const dgEl = this._dgTargetCombo.castedQine();
        dgEl.innerHTML = "";
        this._dgTargetCombo.addItem({ title: "(revert all applied)", value: "", selected: true });
        const applied = status.applied || [];
        for (let i = applied.length - 1; i >= 0; i--) {
            const st = applied[i];
            this._dgTargetCombo.addItem({ title: `${st.version} - ${st.name}`, value: st.version });
        }
        if (prevDown !== undefined && prevDown !== null && Array.from(dgEl.options).some((o) => o.value === prevDown)) {
            this._dgTargetCombo.value = prevDown;
        }
    }

    private formatPlan(plan: MigPlanRes): string {
        const lines: Array<string> = [
            `Dry-Run Plan: ${plan.direction} (${plan.fromVersion || "none"} -> ${plan.toVersion || "none"})`,
            `Base: ${plan.base} | Dialect: ${plan.dialect} | canExecute=${plan.canExecute}`,
        ];
        if (plan.blockedReasons && plan.blockedReasons.length > 0) {
            lines.push("", "BLOCKED REASONS:", ...plan.blockedReasons.map((r) => `  - ${r}`));
        }
        if (plan.warnings && plan.warnings.length > 0) {
            lines.push("", "WARNINGS:", ...plan.warnings.map((w) => `  - ${w}`));
        }
        if (!plan.items || plan.items.length === 0) {
            lines.push("", "(no migrations in this plan)");
            return lines.join("\n");
        }
        for (const item of plan.items) {
            const flags = [
                item.direction,
                item.transactional ? "tx" : "non-tx",
                item.reversible ? "reversible" : "irreversible",
                item.destructive ? "DESTRUCTIVE" : "safe",
            ];
            if (item.risks && item.risks.length > 0) {
                flags.push("risks=" + item.risks.join(","));
            }
            lines.push("", `=== ${item.version} (${item.name}) [${flags.join(" | ")}] ===`);
            (item.statements || []).forEach((stmt, idx) => {
                lines.push(`-- #${idx + 1}`, stmt);
            });
        }
        return lines.join("\n");
    }

    private formatExecResult(res: MigExecRes): string {
        return [
            `Execution Result: ${res.direction} (${res.status})`,
            `runId: ${res.runId}`,
            `base: ${res.base}`,
            `transition: ${res.fromVersion || "none"} -> ${res.toVersion || "none"}`,
            `versions: [${(res.versions || []).join(", ")}]`,
            `executionMs: ${res.executionMs}ms`,
            "",
            JSON.stringify(res, null, 2),
        ].join("\n");
    }

    private async actPlanUpgrade(): Promise<void> {
        const base = this._ctx.getBase();
        if (!base) {
            return;
        }
        try {
            const target = this._upTargetCombo.value || "latest";
            const plan = await this.qinpel.talk.mig.aux.planUpgrade(base, target);
            this._outputText.value = this.formatPlan(plan);
            this._ctx.notifyInfo(`Planned UPGRADE: ${plan.items.length} migration(s).`, "{qia_abdesk.mig}");
        } catch (err) {
            this._ctx.notifyError(err, "4ae28b36-5be7-4298-8e72-d04f1b96f188");
        }
    }

    private async actRunUpgrade(): Promise<void> {
        const base = this._ctx.getBase();
        if (!base) {
            return;
        }
        const target = this._upTargetCombo.value || "latest";
        const ok = await this.qinpel.frame.showDialog(`Execute UPGRADE to '${target}' on base '${base}'?`);
        if (!ok) {
            return;
        }
        try {
            const options = {
                allowDestructive: Boolean(this._upAllowDestrBool.value),
                lockTimeoutMs: optionalPositiveInt(this._upLockTimeoutInt.value),
                statementTimeoutMs: optionalPositiveInt(this._upStmtTimeoutInt.value),
                reason: (this._upReasonChars.value || "").trim() || undefined,
            };
            const res = target === "latest"
                ? await this.qinpel.talk.mig.aux.upgradeToLatest(base, options)
                : await this.qinpel.talk.mig.upgrade({ base, toVersion: target, ...options });
            this._outputText.value = this.formatExecResult(res);
            this._ctx.notifyInfo(
                `Upgrade ${res.status}: [${(res.versions || []).join(", ")}] (${res.executionMs}ms)`,
                "{qia_abdesk.mig}"
            );
            await this._ctx.refreshAll();
        } catch (err) {
            this._ctx.notifyError(err, "60ebf396-4f05-4da6-bf65-ea220824bb70");
            await this._ctx.refreshAll();
        }
    }

    private async actPlanDowngrade(): Promise<void> {
        const base = this._ctx.getBase();
        if (!base) {
            return;
        }
        try {
            const isSteps = this._dgModeCombo.value === "steps";
            const target = isSteps
                ? { steps: optionalPositiveInt(this._dgStepsInt.value) ?? 1 }
                : { toVersion: this._dgTargetCombo.value ?? "" };
            const plan = await this.qinpel.talk.mig.aux.planDowngrade(base, target);
            this._outputText.value = this.formatPlan(plan);
            this._ctx.notifyInfo(`Planned DOWNGRADE: ${plan.items.length} migration(s).`, "{qia_abdesk.mig}");
        } catch (err) {
            this._ctx.notifyError(err, "1d1a7c2c-e04a-4044-8c07-1212137e4816");
        }
    }

    private async actRunDowngrade(): Promise<void> {
        const base = this._ctx.getBase();
        if (!base) {
            return;
        }
        const isSteps = this._dgModeCombo.value === "steps";
        const stepsVal = optionalPositiveInt(this._dgStepsInt.value) ?? 1;
        const toVerVal = this._dgTargetCombo.value ?? "";
        const desc = isSteps ? `${stepsVal} step(s)` : `to '${toVerVal || "(empty)"}'`;
        const ok = await this.qinpel.frame.showDialog(`Execute DOWNGRADE (${desc}) on base '${base}'?`);
        if (!ok) {
            return;
        }
        try {
            const options = {
                confirmDestructive: Boolean(this._dgConfirmDestrBool.value),
                lockTimeoutMs: optionalPositiveInt(this._dgLockTimeoutInt.value),
                statementTimeoutMs: optionalPositiveInt(this._dgStmtTimeoutInt.value),
                reason: (this._dgReasonChars.value || "").trim() || undefined,
            };
            const res = isSteps
                ? await this.qinpel.talk.mig.aux.downgradeSteps(base, stepsVal, options)
                : await this.qinpel.talk.mig.aux.downgradeToVersion(base, toVerVal, options);
            this._outputText.value = this.formatExecResult(res);
            this._ctx.notifyInfo(
                `Downgrade ${res.status}: [${(res.versions || []).join(", ")}] (${res.executionMs}ms)`,
                "{qia_abdesk.mig}"
            );
            await this._ctx.refreshAll();
        } catch (err) {
            this._ctx.notifyError(err, "110aa9da-bbd4-4d9b-b45b-da232534f036");
            await this._ctx.refreshAll();
        }
    }
}

class HistoryMIG extends QinColumn {
    private readonly _ctx: MigContext;

    private _versionChars = new QinChars();
    private _versionTitled = new QinTitled({ label: new QinLabel("Version"), items: [this._versionChars] });

    private _directionCombo = new QinCombo({
        items: [
            { title: "ALL", value: "", selected: true },
            { title: "INIT", value: "INIT" },
            { title: "UP", value: "UP" },
            { title: "DOWN", value: "DOWN" },
            { title: "BASELINE", value: "BASELINE" },
            { title: "REPAIR", value: "REPAIR" },
            { title: "UNLOCK", value: "UNLOCK" },
        ],
    });
    private _directionTitled = new QinTitled({ label: new QinLabel("Direction"), items: [this._directionCombo] });

    private _statusCombo = new QinCombo({
        items: [
            { title: "ALL", value: "", selected: true },
            { title: "SUCCESS", value: "SUCCESS" },
            { title: "FAILED", value: "FAILED" },
            { title: "ROLLED_BACK", value: "ROLLED_BACK" },
        ],
    });
    private _statusTitled = new QinTitled({ label: new QinLabel("Status"), items: [this._statusCombo] });

    private _runIdChars = new QinChars();
    private _runIdTitled = new QinTitled({ label: new QinLabel("Run ID"), items: [this._runIdChars] });

    private _executedByChars = new QinChars();
    private _executedByTitled = new QinTitled({ label: new QinLabel("Executed By"), items: [this._executedByChars] });

    private _limitCombo = new QinCombo({
        items: [
            { title: "50", value: "50" },
            { title: "100", value: "100", selected: true },
            { title: "200", value: "200" },
            { title: "500", value: "500" },
        ],
    });
    private _limitTitled = new QinTitled({ label: new QinLabel("Limit"), items: [this._limitCombo] });

    private _filterLine = new QinLine({
        items: [
            this._versionTitled,
            this._directionTitled,
            this._statusTitled,
            this._runIdTitled,
            this._executedByTitled,
            this._limitTitled,
        ],
    });

    private _btnFilter = new QinButton({ label: new QinLabel("Filter") });
    private _btnPrev = new QinButton({ label: new QinLabel("Prev") });
    private _btnNext = new QinButton({ label: new QinLabel("Next") });
    private _pageLabel = new QinLabel("0-0 / 0");
    private _pagerLine = new QinLine({
        items: [this._btnFilter, this._btnPrev, this._btnNext, this._pageLabel],
    });

    private _table = styleFullTable(
        new QinTable({
            head: ["ID", "Executed At", "Direction", "Version", "Stmt", "Status", "ms", "By", "Reason"],
            singleSelection: true,
        })
    );
    private _detailText = createMonospaceText(true);
    private _splitter: QinSplitter;

    private _offset = 0;
    private _total = 0;
    private _rows: Array<MigLogEntry> = [];

    public constructor(ctx: MigContext) {
        super();
        this._ctx = ctx;
        this.styleAsWhole();

        this._pageLabel.styled({ alignSelf: "center", marginLeft: "6px" });
        this._btnFilter.addActionMain((_) => {
            this._offset = 0;
            this.reload();
        });
        this._btnPrev.addActionMain((_) => {
            const limit = Number(this._limitCombo.value) || 100;
            this._offset = Math.max(0, this._offset - limit);
            this.reload();
        });
        this._btnNext.addActionMain((_) => {
            const limit = Number(this._limitCombo.value) || 100;
            if (this._offset + limit < this._total) {
                this._offset += limit;
                this.reload();
            }
        });
        this._table.addOnLineMainAct((row) => {
            this._table.select(row);
            const entry = this._rows[row];
            if (entry) {
                this.showEntry(entry);
            }
        });

        this._filterLine.install(this);
        this._pagerLine.install(this);

        this._splitter = new QinSplitter({
            horizontal: false,
            sideA: this._table,
            sideB: this._detailText,
        });
        this._splitter.styleAsWhole();
        this._splitter.install(this);
    }

    public resetPagination(): void {
        this._offset = 0;
        this._total = 0;
    }

    public clear(): void {
        this._rows = [];
        this._table.delLines();
        this._detailText.value = "";
        this._pageLabel.castedQine().innerText = "0-0 / 0";
    }

    public async reload(): Promise<void> {
        const base = this._ctx.getBase();
        if (!base) {
            return;
        }
        try {
            const limit = Number(this._limitCombo.value) || 100;
            const req: MigHistoryReq = this.qinpel.talk.mig.aux.newHistoryReq(base, {
                version: (this._versionChars.value || "").trim() || undefined,
                direction: this._directionCombo.value || undefined,
                status: this._statusCombo.value || undefined,
                runId: (this._runIdChars.value || "").trim() || undefined,
                executedBy: (this._executedByChars.value || "").trim() || undefined,
                limit,
                offset: this._offset,
            });
            const res = await this.qinpel.talk.mig.history(req);
            this._total = res.total || 0;
            this._rows = res.items || [];
            const start = this._total === 0 ? 0 : res.offset + 1;
            const end = Math.min(res.offset + this._rows.length, this._total);
            this._pageLabel.castedQine().innerText = `${start}-${end} / ${this._total}`;

            this._btnPrev.castedQine().disabled = res.offset <= 0;
            this._btnNext.castedQine().disabled = res.offset + limit >= this._total;

            this._table.setLines(
                this._rows.map((item) => [
                    item.id !== undefined && item.id !== null ? String(item.id) : "-",
                    item.executedAt || "-",
                    item.direction || "-",
                    item.version || "-",
                    item.statementOrder !== undefined && item.statementOrder !== null
                        ? String(item.statementOrder)
                        : "-",
                    item.status || "-",
                    item.executionMs !== undefined && item.executionMs !== null ? String(item.executionMs) : "0",
                    item.executedBy || "-",
                    item.reason || "",
                ])
            );
            if (this._rows.length === 0) {
                this._detailText.value = "(no audit records found)";
            } else {
                this._table.select(0);
                this.showEntry(this._rows[0]);
            }
        } catch (err) {
            this._ctx.notifyError(err, "e1a3c54e-25f1-4833-86d0-41378c62b16e");
        }
    }

    private showEntry(entry: MigLogEntry): void {
        const lines: Array<string> = [
            `id=${entry.id} | runId=${entry.runId} | direction=${entry.direction} | status=${entry.status}`,
            `version=${entry.version || "-"} | statementOrder=${entry.statementOrder ?? "-"} | executionMs=${entry.executionMs ?? 0}ms`,
            `executedBy=${entry.executedBy} | executedAt=${entry.executedAt}`,
            `sqlChecksum=${entry.sqlChecksum || "-"}`,
            `reason=${entry.reason || "-"}`,
        ];
        if (entry.sqlExecuted) {
            lines.push("", "=== SQL EXECUTED ===", entry.sqlExecuted);
        }
        if (entry.errorMessage) {
            lines.push("", "=== ERROR MESSAGE ===", entry.errorMessage);
        }
        this._detailText.value = lines.join("\n");
    }
}

class MaintenanceMIG extends QinScroll {
    private readonly _ctx: MigContext;
    private _bodyColumn = new QinColumn();

    private _baseToVersionChars = new QinChars();
    private _baseToVersionTitled = new QinTitled({ label: new QinLabel("To Version"), items: [this._baseToVersionChars] });
    private _baseReasonChars = new QinChars();
    private _baseReasonTitled = new QinTitled({ label: new QinLabel("Reason"), items: [this._baseReasonChars] });
    private _btnBaseline = new QinButton({ label: new QinLabel("Run Baseline") });

    private _repairVersionChars = new QinChars();
    private _repairVersionTitled = new QinTitled({ label: new QinLabel("Dirty Version"), items: [this._repairVersionChars] });
    private _repairActionCombo = new QinCombo({
        items: [
            { title: "REMOVE", value: "REMOVE", selected: true },
            { title: "MARK_APPLIED", value: "MARK_APPLIED" },
        ],
    });
    private _repairActionTitled = new QinTitled({ label: new QinLabel("Action"), items: [this._repairActionCombo] });
    private _repairReasonChars = new QinChars();
    private _repairReasonTitled = new QinTitled({ label: new QinLabel("Reason (required)"), items: [this._repairReasonChars] });
    private _btnRepair = new QinButton({ label: new QinLabel("Run Repair") });

    private _lockStateLabel = new QinLabel("Lock status: (unknown)");
    private _unlockForceBool = new QinBool();
    private _unlockForceTitled = new QinTitled({ label: new QinLabel("Force"), items: [this._unlockForceBool] });
    private _unlockReasonChars = new QinChars();
    private _unlockReasonTitled = new QinTitled({ label: new QinLabel("Reason"), items: [this._unlockReasonChars] });
    private _btnUnlock = new QinButton({ label: new QinLabel("Unlock (POST)") });
    private _btnDeleteLock = new QinButton({ label: new QinLabel("Delete Lock (DELETE)") });

    private _resultText = createMonospaceText(true);

    public constructor(ctx: MigContext) {
        super();
        this._ctx = ctx;
        this.styleAsWhole();
        this._bodyColumn.styleAsWhole();

        new QinLabel("Baseline (Legacy DB)").styled({ fontWeight: "bold" }).install(this._bodyColumn);
        this._btnBaseline.addActionMain((_) => this.actBaseline());
        new QinLine({ items: [this._baseToVersionTitled, this._baseReasonTitled, this._btnBaseline] })
            .install(this._bodyColumn);

        new QinDivider({ horizontal: true }).install(this._bodyColumn);

        new QinLabel("Repair DIRTY State").styled({ fontWeight: "bold" }).install(this._bodyColumn);
        this._btnRepair.addActionMain((_) => this.actRepair());
        new QinLine({ items: [this._repairVersionTitled, this._repairActionTitled, this._repairReasonTitled, this._btnRepair] })
            .install(this._bodyColumn);

        new QinDivider({ horizontal: true }).install(this._bodyColumn);

        new QinLabel("Lock Control").styled({ fontWeight: "bold" }).install(this._bodyColumn);
        this._lockStateLabel.install(this._bodyColumn);
        this._btnUnlock.addActionMain((_) => this.actUnlock(false));
        this._btnDeleteLock.addActionMain((_) => this.actUnlock(true));
        new QinLine({ items: [this._unlockForceTitled, this._unlockReasonTitled, this._btnUnlock, this._btnDeleteLock] })
            .install(this._bodyColumn);

        new QinDivider({ horizontal: true }).install(this._bodyColumn);
        this._resultText.styled({ minHeight: "150px" }).install(this._bodyColumn);
        this._bodyColumn.install(this);
    }

    public setRepairVersion(version: string): void {
        this._repairVersionChars.value = version;
    }

    public setUnlockForce(force: boolean): void {
        this._unlockForceBool.value = force;
    }

    public onStatusUpdated(status: MigStatusRes): void {
        if (status.dirty && status.dirty.length > 0 && !(this._repairVersionChars.value || "").trim()) {
            this._repairVersionChars.value = status.dirty[0].version;
        }
        if (status.lock) {
            const lock = status.lock;
            this._lockStateLabel.castedQine().innerText =
                `Lock: ${lock.expired ? "EXPIRED" : "ACTIVE"} | owner=${lock.acquiredBy} | expiresAt=${lock.expiresAt}`;
        } else {
            this._lockStateLabel.castedQine().innerText = "Lock: none";
        }
    }

    private async actBaseline(): Promise<void> {
        const base = this._ctx.getBase();
        if (!base) {
            return;
        }
        const toVersion = (this._baseToVersionChars.value || "").trim();
        const ok = await this.qinpel.frame.showDialog(`Run BASELINE to '${toVersion}' on '${base}'?`);
        if (!ok) {
            return;
        }
        try {
            const req = this.qinpel.talk.mig.aux.newBaselineReq(
                base,
                toVersion,
                (this._baseReasonChars.value || "").trim() || undefined
            );
            const res = await this.qinpel.talk.mig.baseline(req);
            this._resultText.value = JSON.stringify(res, null, 2);
            this._ctx.notifyInfo(`Baseline ${res.status}: [${(res.versions || []).join(", ")}]`, "a83eefef-6987-4cc4-9909-c9986feaeaaa");
            await this._ctx.refreshAll();
        } catch (err) {
            this._ctx.notifyError(err, "6590ed9a-0d4e-4dfd-ae5f-e0b3a94a9b9f");
        }
    }

    private async actRepair(): Promise<void> {
        const base = this._ctx.getBase();
        if (!base) {
            return;
        }
        const version = (this._repairVersionChars.value || "").trim();
        const action = this._repairActionCombo.value;
        const reason = (this._repairReasonChars.value || "").trim();
        const ok = await this.qinpel.frame.showDialog(`Run REPAIR (${action}) for version '${version}' on '${base}'?`);
        if (!ok) {
            return;
        }
        try {
            const req = this.qinpel.talk.mig.aux.newRepairReq(base, version, action, reason);
            const res = await this.qinpel.talk.mig.repair(req);
            this._resultText.value = JSON.stringify(res, null, 2);
            this._ctx.notifyInfo(`Repair ${res.status} on '${version}'`, "60ba417b-3562-4913-b8a3-fed74cf35b8b");
            await this._ctx.refreshAll();
        } catch (err) {
            this._ctx.notifyError(err, "c789876f-1a7b-4f22-a9e7-e7f4eee1b0d2");
        }
    }

    private async actUnlock(useDeleteEndpoint: boolean): Promise<void> {
        const base = this._ctx.getBase();
        if (!base) {
            return;
        }
        const force = Boolean(this._unlockForceBool.value);
        const reason = (this._unlockReasonChars.value || "").trim() || undefined;
        if (force) {
            const ok = await this.qinpel.frame.showDialog(
                `Force release lock on base '${base}' (${useDeleteEndpoint ? "DELETE /mig/lock" : "POST /mig/unlock"})?`
            );
            if (!ok) {
                return;
            }
        }
        try {
            const res = useDeleteEndpoint
                ? await this.qinpel.talk.mig.deleteLock(base, force, reason)
                : await this.qinpel.talk.mig.unlock(this.qinpel.talk.mig.aux.newUnlockReq(base, force, reason));
            this._resultText.value = JSON.stringify(res, null, 2);
            this._ctx.notifyInfo(
                res.unlocked ? `Lock released (runId=${res.runId || "-"}).` : "No active lock found.",
                "79c693af-cb81-42bc-b582-dbbd03f56a80"
            );
            await this._ctx.refreshAll();
        } catch (err) {
            this._ctx.notifyError(err, "dedba5b3-9147-468b-ad82-81f1776e911b");
        }
    }
}

class EnsureMIG extends QinColumn {
    private readonly _ctx: MigContext;

    private _autoInitBool = new QinBool({ initial: true });
    private _autoInitTitled = new QinTitled({ label: new QinLabel("Auto Init"), items: [this._autoInitBool] });
    private _validateBeforeBool = new QinBool();
    private _validateBeforeTitled = new QinTitled({ label: new QinLabel("Validate Before"), items: [this._validateBeforeBool] });
    private _dryRunBool = new QinBool();
    private _dryRunTitled = new QinTitled({ label: new QinLabel("Dry Run"), items: [this._dryRunBool] });
    private _allowDestrBool = new QinBool();
    private _allowDestrTitled = new QinTitled({ label: new QinLabel("Allow Destructive"), items: [this._allowDestrBool] });
    private _toVersionChars = new QinChars({ initial: "latest" });
    private _toVersionTitled = new QinTitled({ label: new QinLabel("To Version"), items: [this._toVersionChars] });
    private _reasonChars = new QinChars();
    private _reasonTitled = new QinTitled({ label: new QinLabel("Reason"), items: [this._reasonChars] });

    private _optionsLine = new QinLine({
        items: [
            this._autoInitTitled,
            this._validateBeforeTitled,
            this._dryRunTitled,
            this._allowDestrTitled,
            this._toVersionTitled,
            this._reasonTitled,
        ],
    });

    private _btnSample = new QinButton({ label: new QinLabel("Load Sample JSON") });
    private _btnRegisterMany = new QinButton({ label: new QinLabel("Register Many") });
    private _btnEnsure = new QinButton({ label: new QinLabel("Run Ensure Migrated") });
    private _actionLine = new QinLine({ items: [this._btnSample, this._btnRegisterMany, this._btnEnsure] });

    private _scriptsText = createMonospaceText(false);
    private _resultText = createMonospaceText(true);
    private _splitter: QinSplitter;

    public constructor(ctx: MigContext) {
        super();
        this._ctx = ctx;
        this.styleAsWhole();

        this._btnSample.addActionMain((_) => this.loadSample());
        this._btnRegisterMany.addActionMain((_) => this.actRegisterMany());
        this._btnEnsure.addActionMain((_) => this.actEnsureMigrated());

        this._optionsLine.install(this);
        this._actionLine.install(this);

        const editorBox = fillWholeSplitPane(new QinColumn());
        new QinLabel("Scripts JSON (MigScriptItem[])").install(editorBox);
        this._scriptsText.install(editorBox);

        this._splitter = new QinSplitter({
            horizontal: false,
            sideA: editorBox,
            sideB: this._resultText,
        });
        this._splitter.styleAsWhole();
        this._splitter.install(this);

        this.loadSample();
    }

    private loadSample(): void {
        const ver = this.qinpel.talk.mig.aux.formatTimestampVersion();
        const sample: Array<MigScriptItem> = [
            {
                version: ver,
                name: "example_table",
                description: "Sample migration script",
                transactional: true,
                reversible: true,
                upSql: "CREATE TABLE example_items (id INT PRIMARY KEY, name VARCHAR(120));",
                downSql: "DROP TABLE example_items;",
            },
        ];
        this._scriptsText.value = JSON.stringify(sample, null, 2);
    }

    private parseScripts(): Array<MigScriptItem> | null {
        try {
            const parsed = JSON.parse(this._scriptsText.value || "[]");
            if (!Array.isArray(parsed)) {
                throw new Error("Scripts JSON must be an array of MigScriptItem.");
            }
            return parsed as Array<MigScriptItem>;
        } catch (err) {
            this._ctx.notifyError(err, "6c6ab784-a453-408c-b59a-5e6a50fbe152");
            return null;
        }
    }

    private async actRegisterMany(): Promise<void> {
        const base = this._ctx.getBase();
        if (!base) {
            return;
        }
        const scripts = this.parseScripts();
        if (!scripts) {
            return;
        }
        try {
            const res = await this.qinpel.talk.mig.aux.registerMany(base, scripts);
            this._resultText.value = JSON.stringify(res, null, 2);
            this._ctx.notifyInfo(`Registered ${res.length} script(s) on '${base}'.`, "a9913e19-dca7-4612-9e77-6258f21961a8");
            await this._ctx.refreshAll();
        } catch (err) {
            this._ctx.notifyError(err, "695bfbce-4109-4bda-8275-1435209b1261");
        }
    }

    private async actEnsureMigrated(): Promise<void> {
        const base = this._ctx.getBase();
        if (!base) {
            return;
        }
        const scripts = this.parseScripts();
        if (!scripts) {
            return;
        }
        const dryRun = Boolean(this._dryRunBool.value);
        if (!dryRun) {
            const ok = await this.qinpel.frame.showDialog(
                `Run ensureMigrated with ${scripts.length} script(s) on base '${base}'?`
            );
            if (!ok) {
                return;
            }
        }
        try {
            const res = await this.qinpel.talk.mig.aux.ensureMigrated(base, scripts, {
                autoInit: Boolean(this._autoInitBool.value),
                validateBefore: Boolean(this._validateBeforeBool.value),
                dryRun,
                allowDestructive: Boolean(this._allowDestrBool.value),
                toVersion: (this._toVersionChars.value || "").trim() || "latest",
                reason: (this._reasonChars.value || "").trim() || undefined,
            });
            this._resultText.value = JSON.stringify(res, null, 2);
            this._ctx.notifyInfo(
                `Ensure finished on '${res.base}' (state=${res.status.state}).`,
                "4a30fc3e-198a-401c-8f1d-2b728d52c15c"
            );
            await this._ctx.refreshAll();
        } catch (err) {
            this._ctx.notifyError(err, "86676cc9-5388-4dfd-9c14-1ee05cf7d6e3");
            await this._ctx.refreshAll();
        }
    }
}

type ExportChangeRow = { status: string; relativePath: string };

class ExportMIG extends QinColumn {
    private readonly _ctx: MigContext;

    private _actionLine = new QinLine();
    private _folderChars = new QinChars();
    private _folderTitled = new QinTitled({
        label: new QinLabel("Export Target Folder"),
        items: [this._folderChars],
    });
    private _useBaseDirButton = new QinButton({ label: new QinLabel("Use Base Represent Dir") });
    private _exportButton = new QinButton({ label: new QinLabel("Export Migrations") });

    private _summaryLine = new QinLine();
    private _pillDefs = createStatPill("Definitions");
    private _pillRuns = createStatPill("Runs");
    private _pillLogs = createStatPill("Log Entries");
    private _pillCreated = createStatPill("Created");
    private _pillUpdated = createStatPill("Updated");
    private _pillUnchanged = createStatPill("Unchanged");
    private _pillRemoved = createStatPill("Removed");

    private _resultsTabs = new QinTabs();
    private _filesTable = styleFullTable(
        new QinTable({
            head: ["Kind", "Version", "Name", "Run ID", "Relative Path", "Checksum"],
            singleSelection: true,
        })
    );
    private _changesTable = styleFullTable(
        new QinTable({
            head: ["Status", "Relative Path"],
            singleSelection: true,
        })
    );

    private _bottomColumn = fillWholeSplitPane(new QinColumn());
    private _detailActionLine = new QinLine();
    private _btnSummary = new QinButton({ label: new QinLabel("Summary") });
    private _btnJson = new QinButton({ label: new QinLabel("Response JSON") });
    private _detailText = createMonospaceText(true);
    private _splitter: QinSplitter;

    private _lastExport: MigExportRes | null = null;
    private _fileRows: Array<MigExportFileInfo> = [];
    private _changeRows: Array<ExportChangeRow> = [];
    private _busy = false;
    private _activeBase = "";

    public constructor(ctx: MigContext) {
        super();
        this._ctx = ctx;
        this.styleAsWhole();

        this._actionLine.styled({ flexWrap: "wrap", alignItems: "end" });
        this._folderChars.styled({ minWidth: "320px" });
        this._folderTitled.install(this._actionLine);
        this._useBaseDirButton.install(this._actionLine);
        this._exportButton.install(this._actionLine);
        this._actionLine.install(this);

        this._summaryLine.styled({ flexWrap: "wrap", padding: "2px 0px" });
        this._pillDefs.box.install(this._summaryLine);
        this._pillRuns.box.install(this._summaryLine);
        this._pillLogs.box.install(this._summaryLine);
        this._pillCreated.box.install(this._summaryLine);
        this._pillUpdated.box.install(this._summaryLine);
        this._pillUnchanged.box.install(this._summaryLine);
        this._pillRemoved.box.install(this._summaryLine);
        this._summaryLine.install(this);

        this._resultsTabs.styleAsWhole();
        this._resultsTabs.styled({ width: "100%", height: "100%", boxSizing: "border-box" });
        this._resultsTabs.addTab({ title: "Files", viewer: this._filesTable });
        this._resultsTabs.addTab({ title: "Changes", viewer: this._changesTable });

        this._filesTable.addOnLineMainAct((row) => {
            this._filesTable.select(row);
            const item = this._fileRows[row];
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

        this._useBaseDirButton.addActionMain(() => this.actUseBaseDir());
        this._exportButton.addActionMain(() => this.actExport());
        this._btnSummary.addActionMain(() => this.showSummary());
        this._btnJson.addActionMain(() => this.showResponseJson());
    }

    public onBaseChanged(base: string): void {
        if (this._activeBase === base) {
            return;
        }
        this._activeBase = base || "";
        this.clearResults();
    }

    private clearResults(): void {
        this._lastExport = null;
        this._fileRows = [];
        this._changeRows = [];
        this._filesTable.setLines([]);
        this._changesTable.setLines([]);
        this._pillDefs.valueLabel.castedQine().innerText = "-";
        this._pillRuns.valueLabel.castedQine().innerText = "-";
        this._pillLogs.valueLabel.castedQine().innerText = "-";
        this._pillCreated.valueLabel.castedQine().innerText = "-";
        this._pillUpdated.valueLabel.castedQine().innerText = "-";
        this._pillUnchanged.valueLabel.castedQine().innerText = "-";
        this._pillRemoved.valueLabel.castedQine().innerText = "-";
        this._detailText.value = "";
    }

    private setBusy(busy: boolean): void {
        this._busy = busy;
        this._folderChars.castedQine().disabled = busy;
        this._useBaseDirButton.castedQine().disabled = busy;
        this._exportButton.castedQine().disabled = busy;
    }

    private async actUseBaseDir(): Promise<void> {
        if (this._busy) {
            return;
        }
        const base = this._ctx.getBase();
        if (!base) {
            this._ctx.notifyError(new Error("Select a base first."), "qia_abdesk.mig.export");
            return;
        }
        this.setBusy(true);
        try {
            const configured = await this.qinpel.talk.bas.aux.getRepresentDir(base);
            const target = configured || `bas/${base}`;
            this._folderChars.value = target;
            this._ctx.notifyInfo(
                configured
                    ? `Using configured representDir for '${base}': ${configured}`
                    : `No representDir configured for '${base}'; using default '${target}'.`,
                "qia_abdesk.mig.export"
            );
        } catch (err) {
            this._ctx.notifyError(err, "qia_abdesk.mig.export");
        } finally {
            this.setBusy(false);
        }
    }

    private async actExport(): Promise<void> {
        if (this._busy) {
            return;
        }
        const base = this._ctx.getBase();
        if (!base) {
            this._ctx.notifyError(new Error("Select a base first."), "qia_abdesk.mig.export");
            return;
        }
        const folder = (this._folderChars.value || "").trim();
        if (!folder) {
            this._ctx.notifyError(
                new Error("Enter an export target folder (or click 'Use Base Represent Dir')."),
                "qia_abdesk.mig.export"
            );
            return;
        }
        this.setBusy(true);
        try {
            const res = await this.qinpel.talk.mig.aux.export(base, folder);
            this._activeBase = base;
            this.renderExport(res);
            this._resultsTabs.selected = "Files";
            const summary = this.qinpel.talk.mig.aux.summarizeExport(res);
            this._ctx.notifyInfo(summary, "qia_abdesk.mig.export");
            this.qinpel.frame.showInfo(summary, "qia_abdesk.mig.export");
        } catch (err) {
            this._ctx.notifyError(err, "qia_abdesk.mig.export");
        } finally {
            this.setBusy(false);
        }
    }

    private renderExport(res: MigExportRes): void {
        this._lastExport = res;
        this._pillDefs.valueLabel.castedQine().innerText = String(res.definitionsCount ?? 0);
        this._pillRuns.valueLabel.castedQine().innerText = String(res.runsCount ?? 0);
        this._pillLogs.valueLabel.castedQine().innerText = String(res.logCount ?? 0);
        this._pillCreated.valueLabel.castedQine().innerText = String(res.createdFiles?.length ?? 0);
        this._pillUpdated.valueLabel.castedQine().innerText = String(res.updatedFiles?.length ?? 0);
        this._pillUnchanged.valueLabel.castedQine().innerText = String(res.unchangedFiles?.length ?? 0);
        this._pillRemoved.valueLabel.castedQine().innerText = String(res.removedFiles?.length ?? 0);

        this._fileRows = res.files || [];
        this._filesTable.setLines(
            this._fileRows.map((item) => [
                item.kind || "-",
                item.version || "-",
                item.name || "-",
                item.runId ? shortHash(item.runId) : "-",
                item.relativePath || "-",
                shortHash(item.checksum),
            ])
        );

        const changes: Array<ExportChangeRow> = [];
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

        this.showSummary();
    }

    private showSummary(): void {
        if (!this._lastExport) {
            this._detailText.value = "(no migration export executed yet)";
            return;
        }
        const res = this._lastExport;
        const lines: Array<string> = [
            this.qinpel.talk.mig.aux.summarizeExport(res),
            "",
            `Base:            ${res.base}`,
            `Dialect:         ${res.dialect}`,
            `State:           ${res.state}`,
            `Current Version: ${res.currentVersion || "(none)"}`,
            `Database:        ${res.databaseProductName || "-"} ${res.databaseProductVersion || ""}`.trim(),
            `Driver:          ${res.driverName || "-"} ${res.driverVersion || ""}`.trim(),
            `Target Dir:      ${res.targetDir}`,
            `Manifest File:   ${res.manifestFile}`,
            `Exported At:     ${res.exportedAt}`,
            `Has Changes:     ${boolText(this.qinpel.talk.mig.aux.hasExportChanges(res))}`,
            `Counts:          definitions=${res.definitionsCount ?? 0}, applied=${res.appliedCount ?? 0}, pending=${res.pendingCount ?? 0}, dirty=${res.dirtyCount ?? 0}, logs=${res.logCount ?? 0}, runs=${res.runsCount ?? 0}`,
        ];
        this._detailText.value = lines.join("\n");
    }

    private showResponseJson(): void {
        if (!this._lastExport) {
            this._detailText.value = "(no response loaded)";
            return;
        }
        this._detailText.value = JSON.stringify(this._lastExport, null, 2);
    }
}
