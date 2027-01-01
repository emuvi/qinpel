import { QinAsset, QinBase, QinButton, QinColumn, QinIcon, QinLabel, QinSplitter, QinStack } from "qin_case";
import { Filter, FilterLikes, FilterSeems, FilterTies, QinAction, QinEvent, Registry, Select, TableHead, ToSelect, Typed, Valued } from "qin_soul";
import { AdApprise, AdApprised } from "./ad-apprise";
import { AdExpect } from "./ad-expect";
import { AdField } from "./ad-field";
import { AdJoined } from "./ad-joined";
import { AdRegBar } from "./ad-reg-bar";
import { AdRegBased } from "./ad-reg-based";
import { AdRegCalls } from "./ad-reg-calls";
import { AdRegEditor } from "./ad-reg-editor";
import { AdRegLoader } from "./ad-reg-loader";
import { AdRegModel } from "./ad-reg-model";
import { AdRegSearch } from "./ad-reg-search";
import { AdRegTable } from "./ad-reg-table";
import { AdModule, AdScope, AdSetup, AdTools } from "./ad-tools";

/**
 * Reusable CRUD register coordinating the editor, search form, result table,
 * data model, permissions, and optional detail modules.
 *
 * A register moves between INSERT, SEARCH, NOTICE, and MUTATE modes. Its view
 * can show the form and table together or individually, with splitter sizing
 * and the selected view persisted per registry/module identity.
 */
export class AdRegister extends QinColumn {
    private readonly _module: AdModule;
    private readonly _expect: AdExpect;
    private readonly _based: AdRegBased;
    private readonly _model: AdRegModel;
    private readonly _identifier: string;

    private readonly _body: QinStack;
    private readonly _viewSingle: QinStack;
    private readonly _viewVertical: QinSplitter;
    private readonly _viewHorizontal: QinSplitter;

    private readonly _bar: AdRegBar;
    private readonly _editor: AdRegEditor;
    private readonly _search: AdRegSearch;
    private readonly _table: AdRegTable;

    private readonly _loader: AdRegLoader;

    private _regMode: AdRegMode | null = null;
    private _regView: AdRegView | null = null;
    private _selectedRow: number = -1;
    private _selectedValues: string[] | null = null;

    private readonly _details = new Array<AdRegDetailMade>();
    private readonly _listener = new Array<AdRegListener>();
    private _enableJoins = true;

    /**
     * Creates the register UI and its collaborators.
     * Call `prepare` after configuring fields/details so launch constraints,
     * permissions, and keyboard shortcuts can be applied.
     */
    public constructor(module: AdModule, expect: AdExpect, based: AdRegBased) {
        super();
        this.unVisible();
        this._module = module;
        this._expect = expect;
        this._based = based;
        this._identifier = this.getIdentifier(module, based);
        this._model = new AdRegModel(this);
        this._body = new QinStack();
        this._viewSingle = new QinStack();
        this._viewVertical = new QinSplitter({ horizontal: false });
        this._viewHorizontal = new QinSplitter({ horizontal: true });
        this._bar = new AdRegBar(this);
        this._editor = new AdRegEditor(this);
        this._search = new AdRegSearch(this);
        this._table = new AdRegTable(this);
        this._loader = new AdRegLoader(this);
        this.initInterface();
    }

    /** Creates a stable per-module key for persisted view and splitter settings. */
    private getIdentifier(module: AdModule, based: AdRegBased): string {
        return module.appName + "," + module.title + "," + based.registry.base + "," + based.registry.tableHead.catalog + "," + based.registry.tableHead.schema + "," + based.registry.tableHead.name + "," + based.registry.tableHead.alias;
    }

    /** Builds the panels, toolbar, keyboard escape handling, and initial view. */
    private initInterface() {
        this._viewSingle.styleAsWhole();
        this._viewVertical.styleAsWhole();
        this._viewHorizontal.styleAsWhole();
        this._body.styleAsWhole();
        this._editor.styleAsWhole();
        this._search.styleAsWhole();
        this._table.styleAsWhole();
        this._bar.install(this);
        this._body.stack(this._editor);
        this._body.stack(this._search);
        this._bar.tabIndex = 0;
        this._body.tabIndex = 1;
        this._table.tabIndex = 2;
        this.initViewSchema();
        this.addActionKey(["esc", "escape"], (_) => {
            this.tryCancel().then((_) => this.qinpel.frame.close());
        });
    }

    /** Restores the selected layout and splitter balances from window config. */
    private initViewSchema() {
        let sideA = Number.parseInt(this.qinpel.window.loadConfig(this._identifier + "-" + AdRegParams.VIEW_VERTICAL_SIDE_A, "50"));
        let sideB = Number.parseInt(this.qinpel.window.loadConfig(this._identifier + "-" + AdRegParams.VIEW_VERTICAL_SIDE_B, "50"));
        this._viewVertical.setBalance({ sideA, sideB });
        sideA = Number.parseInt(this.qinpel.window.loadConfig(this._identifier + "-" + AdRegParams.VIEW_HORIZONTAL_SIDE_A, "50"));
        sideB = Number.parseInt(this.qinpel.window.loadConfig(this._identifier + "-" + AdRegParams.VIEW_HORIZONTAL_SIDE_B, "50"));
        this._viewHorizontal.setBalance({ sideA, sideB });
        let selectedView = this.qinpel.window.loadConfig(this._identifier + "-" + AdRegParams.VIEW_SELECTED, AdRegParams.VIEW_SELECTED_VERTICAL);
        if (selectedView === AdRegParams.VIEW_SELECTED_SINGLE) {
            this.viewSingle();
        } else if (selectedView === AdRegParams.VIEW_SELECTED_HORIZONTAL) {
            this.viewHorizontal();
        } else {
            this.viewVertical();
        }
        this.initSaveBalances();
    }

    /** Persists changes to both splitter balances as the user resizes a view. */
    private initSaveBalances() {
        this._viewVertical.addOnChanged((balance) => {
            this.qinpel.window.saveConfig(this._identifier + "-" + AdRegParams.VIEW_VERTICAL_SIDE_A, balance.sideA.toString());
            this.qinpel.window.saveConfig(this._identifier + "-" + AdRegParams.VIEW_VERTICAL_SIDE_B, balance.sideB.toString());
        });
        this._viewHorizontal.addOnChanged((balance) => {
            this.qinpel.window.saveConfig(this._identifier + "-" + AdRegParams.VIEW_HORIZONTAL_SIDE_A, balance.sideA.toString());
            this.qinpel.window.saveConfig(this._identifier + "-" + AdRegParams.VIEW_HORIZONTAL_SIDE_B, balance.sideB.toString());
        });
    }

    /** Module metadata used to label this register and identify its application. */
    public get module(): AdModule {
        return this._module;
    }

    /** Database/query configuration supplied for this register. */
    public get based(): AdRegBased {
        return this._based;
    }

    /** Primary registry used for this register's CRUD operations. */
    public get registry(): Registry {
        return this._based.registry;
    }

    /** Launch constraints and values currently applied to this register. */
    public get expect(): AdExpect {
        return this._expect;
    }

    /** Field model and CRUD operations owned by this register. */
    public get model(): AdRegModel {
        return this._model;
    }

    /** Stable identifier used to persist this register's layout preferences. */
    public get identifier(): string {
        return this._identifier;
    }

    /** Current interaction mode, or null until the register is initialized. */
    public get regMode(): AdRegMode | null {
        return this._regMode;
    }

    /** Whether the current mode permits field editing. */
    public get regModeEditable(): boolean {
        return this.regMode != AdRegMode.NOTICE;
    }

    /** Current form/table layout, or null before a view is selected. */
    public get regView(): AdRegView | null {
        return this._regView;
    }

    /** Toolbar that exposes mode, navigation, and CRUD actions. */
    public get bar(): AdRegBar {
        return this._bar;
    }

    /** Form editor containing the configured fields and custom actions. */
    public get editor(): AdRegEditor {
        return this._editor;
    }

    /** Search form whose clauses supply select filters. */
    public get search(): AdRegSearch {
        return this._search;
    }

    /** Result table used for row selection and navigation. */
    public get table(): AdRegTable {
        return this._table;
    }

    /** Loader that builds selects and applies query results to this register. */
    public get loader(): AdRegLoader {
        return this._loader;
    }

    /** Database source name used for unqualified primary-table fields. */
    public get dataSource(): string {
        return this._based.registry.tableHead.alias ?? this._based.registry.tableHead.name;
    }

    /** Configured detail-register launchers attached to this register. */
    public get details(): AdRegDetail[] {
        return this._details;
    }

    /** Values of the currently selected table row, or null when none is selected. */
    public get selectedValues(): string[] | null {
        return this._selectedValues;
    }

    /** Starts a titled tab in the form editor. */
    public addTab(title: string) {
        this._editor.addTab(title);
    }

    /** Starts a new field row in the form editor. */
    public addLine() {
        this._editor.addLine();
    }

    /** Adds fields in order to the model, editor, search choices, and table. */
    public addFields(fields: AdField[]) {
        for (const field of fields) {
            this.addField(field);
        }
    }

    /**
     * Adds one field to all register surfaces.
     * Source-qualified fields are forced read-only because their values belong
     * to a joined table rather than the primary registry row.
     */
    public addField(field: AdField) {
        if (field.name.includes(".")) {
            field.putReadOnly();
        }
        this._model.addField(field);
        this._editor.addField(field);
        this._search.addField(field);
        this._table.addHead(field.title);
    }

    /** Adds a custom control to the form editor's action row. */
    public addAct(kindred: QinBase) {
        this._editor.addAct(kindred);
    }

    /**
     * Adds a launcher for a related register.
     * Linked filters and fixed values are resolved from the currently selected
     * row before opening the detail frame.
     */
    public addDetail(detail: AdRegDetail) {
        const detailTitle = detail.title ?? detail.setup.module.title;
        let button = new QinButton({ label: new QinLabel(detailTitle) });
        let action = () => {
            this.tryConfirm().then(() => {
                if (!this.hasRowSelected() || !this._selectedValues) {
                    this.qinpel.frame.showError("You must select a row before show the details of " + detailTitle, "a52c091e-54e9-4454-8196-fe857cbc23c7");
                    return;
                }
                let detailFilters: Filter[] = [];
                let detailFixed: Valued[] = [];
                if (detail.setup.filterList) {
                    for (let filter of detail.setup.filterList) {
                        if (filter.linked) {
                            let indexField = this._model.getFieldIndexByName(filter.linked.upon);
                            let fixedValue = this._selectedValues[indexField];
                            detailFilters.push({
                                seems: FilterSeems.Is,
                                likes: FilterLikes.Equals,
                                valued: {
                                    name: filter.linked.name,
                                    type: this._model.fieldList[indexField].typed.type,
                                    data: fixedValue,
                                },
                                ties: FilterTies.And,
                            });
                            detailFixed.push({
                                name: filter.linked.name,
                                data: fixedValue,
                            });
                        } else {
                            detailFilters.push(filter);
                        }
                    }
                }
                this.qinpel.window.newFrame(
                    detailTitle,
                    detail.setup.module.appName,
                    AdTools.newAdSetupOption(
                        detail.setup.module,
                        detail.setup.scopeList,
                        detailFilters,
                        detailFixed
                    )
                );
            });
        };
        button.addActionMain(action);
        this._editor.addAct(button);
        this._details.push({
            setup: detail.setup,
            title: detailTitle,
            action: action,
        });
    }

    /**
     * Applies launch fixed values, wires join selectors, checks registry
     * permissions, and installs keyboard shortcuts.
     */
    public prepare() {
        this.qinpel.frame.addOnFocusGain(() => {
            if (this._regMode == AdRegMode.NOTICE) {
                this.tryRefresh().catch((err) =>
                    this.qinpel.frame.showError(err, "ce9e843a-9dfc-40e1-ba27-f8d7eeffe5c8")
                );
            }
        });
        if (this._expect.fixedList) {
            this.initFixed();
        }
        if (this._based.joinList) {
            this.initJoins();
        }
        this.applyPermissions();
        this.initShortcuts();
    }

    /** Applies launch-provided fixed values to fields that match by name. */
    private initFixed() {
        for (const fixed of this._expect.fixedList) {
            const field = this.model.getFieldByName(fixed.name);
            if (!field) {
                this.qinpel.frame.showError("Could not set the fixed value for field " + fixed.name + ".", "1523465b-1cfe-4948-96a7-ad2d81a68a78");
                continue;
            }
            field.fixedValue = fixed.data;
        }
    }

    /** Wires joined-field changes to lookup queries and related-row selectors. */
    private initJoins() {
        this._based.joinList?.forEach((join) => {
            if (join.filterList) {
                let allLinkedFields = new Array<AdField>();
                let allLinkedWith = new Array<string>();
                join.filterList.forEach((filter) => {
                    if (filter.linked) {
                        let linkedField = this._model.getFieldByName(filter.linked.name);
                        linkedField.putOnChanged((_) => {
                            if (this.regModeEditable && this._enableJoins) {
                                this.updateJoined(join);
                            }
                        });
                        allLinkedFields.push(linkedField);
                        allLinkedWith.push(filter.linked.upon);
                    }
                });
                if (allLinkedFields.length > 0) {
                    let actionRelater: QinAction = (_) => {
                        let frame = this.qinpel.window.newFrame(
                            join.module.title,
                            join.module.appName,
                            AdTools.newAdSetupOption(join.module, [AdScope.RELATE])
                        );
                        frame.putWaiter((res) => {
                            if (!this.regModeEditable) {
                                this.qinpel.frame.showError("You should not receive a related register on a not editable mode.", "860c3d17-8d6c-4065-b36f-28f84e89ce45");
                                return;
                            }
                            if (!this._enableJoins) {
                                return;
                            }
                            for (let i = 0; i < allLinkedFields.length; i++) {
                                let linkedValue = res[allLinkedWith[i]];
                                allLinkedFields[i].value = linkedValue;
                            }
                            this.qinpel.frame.show();
                        });
                    };
                    let buttonRelater = new QinButton({
                        icon: new QinIcon(QinAsset.FaceSearchLink),
                    });
                    buttonRelater.addActionMain(actionRelater);
                    let lastField = allLinkedFields[allLinkedFields.length - 1];
                    lastField.rows.putOn(1, buttonRelater);
                    lastField.edit.addActionKey(["F5"], actionRelater);
                }
            }
        });
    }

    /**
     * Loads a joined row based on its linked fields and copies the first match
     * into the corresponding source-qualified model fields.
     */
    private updateJoined(joined: AdJoined) {
        if (!this.regModeEditable) {
            return;
        }
        let source = joined.alias ?? joined.module.tableHead?.alias ?? joined.module.tableHead?.name;
        let toUpdate: AdField[] = [];
        for (let field of this._model.fieldList) {
            if (field.fieldSource === source) {
                toUpdate.push(field);
            }
        }
        if (toUpdate.length == 0) return;
        let tableHead: TableHead = {
            name: "",
        };
        if (joined.tableHead) {
            Object.assign(tableHead, joined.tableHead);
        } else {
            Object.assign(tableHead, joined.module.tableHead);
        }
        if (joined.alias) {
            tableHead["alias"] = joined.alias;
        }
        let registry: Registry = {
            base: this.based.registry.base,
            tableHead: tableHead,
        };
        let fieldList: Typed[] = [];
        for (let field of toUpdate) {
            fieldList.push(field.typed);
        }
        let filterList: Filter[] = [];
        if (joined.filterList) {
            for (let filter of joined.filterList) {
                if (filter.linked) {
                    let fromField = this._model.getFieldByName(filter.linked.name);
                    let thisFilter: Filter = {
                        seems: FilterSeems.Is,
                        likes: FilterLikes.Equals,
                        valued: {
                            name: filter.linked.upon,
                            type: fromField.typed.type,
                            data: fromField.valued.data,
                        },
                        ties: FilterTies.And,
                    };
                    filterList.push(thisFilter);
                } else {
                    filterList.push(filter);
                }
            }
        }
        let select: Select = { tableHead: registry.tableHead, fieldList, filterList, limit: 1 };
        let toSelect: ToSelect = { base: registry.base, select };
        this.qinpel.talk.reg
            .ask(toSelect)
            .then((data) => {
                let rows = this.qinpel.ours.soul.body.getCSVRows(data);
                if (rows.length > 0) {
                    let row = rows[0];
                    for (let i = 0; i < toUpdate.length; i++) {
                        toUpdate[i].value = row[i];
                    }
                } else {
                    for (let i = 0; i < toUpdate.length; i++) {
                        toUpdate[i].value = null;
                    }
                }
            })
            .catch((err) => this.displayError(err, "ecfbe2c3-c370-4efa-82e0-017e0e7c88d7"));
    }

    /** Removes operations disallowed by registry permissions, then finishes setup. */
    private applyPermissions() {
        this.qinpel.talk.reg
            .can(this.registry)
            .then((permissions) => {
                if (!permissions.all) {
                    if (!permissions.insert) {
                        this.restrictInsert();
                    }
                    if (!permissions.select) {
                        this.restrictSelect();
                    }
                    if (!permissions.update) {
                        this.restrictUpdate();
                    }
                    if (!permissions.delete) {
                        this.restrictDelete();
                    }
                }
                this.finish();
            })
            .catch((err) => this.qinpel.frame.showError(err, "99c8113d-721a-42ae-aff7-9895a46a97b8"));
    }

    /** Registers the register-level and field-level keyboard shortcuts. */
    private initShortcuts() {
        this.addAction(this._actShortcuts);
        this.model.fieldList.forEach((field) => field.edit.addAction(this._actShortcuts));
    }

    private _actShortcuts = (ev: QinEvent) => {
        if (!ev.isStart && ev.isTyping) {
            if (ev.keyPressed === "F2") {
                this.tryTurnInsert();
                ev.done();
            } else if (ev.keyPressed === "F3") {
                this.tryTurnSearch();
                ev.done();
            } else if (ev.keyPressed === "F4") {
                this.tryTurnMutate();
                ev.done();
            } else if (ev.isEnter && !ev.hasCtrl) {
                this.tryConfirm().then(() => {
                    if (ev.hasAlt) {
                        this.tryTurnInsert();
                    } else if (ev.hasShift) {
                        this.tryTurnSearch();
                    }
                });
                ev.done();
            } else if (ev.hasCtrl && ev.hasAlt) {
                for (const detail of this._details) {
                    if (detail.title && detail.title.toUpperCase().startsWith(ev.keyPressed)) {
                        detail.action(ev);
                        ev.done();
                        break;
                    }
                }
            }
        }
    };

    /** Chooses the initial mode from available scopes and reveals the register. */
    private finish() {
        if (
            this._expect.scopeList.find((scope) => scope === AdScope.ALL || scope === AdScope.INSERT)
        ) {
            this.turnMode(AdRegMode.INSERT);
            this._model.clean();
        } else {
            this.turnMode(AdRegMode.SEARCH);
        }
        this._bar.finish();
        this.reVisible();
    }

    /** Removes permission to add rows from the launch scope set. */
    public restrictInsert() {
        this._expect.restrictInsert();
    }

    /** Removes permission to search and view rows from the launch scope set. */
    public restrictSelect() {
        this._expect.restrictSelect();
    }

    /** Removes permission to edit rows from the launch scope set. */
    public restrictUpdate() {
        this._expect.restrictUpdate();
    }

    /** Removes permission to delete rows from the launch scope set. */
    public restrictDelete() {
        this._expect.restrictDelete();
    }

    /** Checks whether the register currently has the requested scope. */
    public hasScope(scope: AdScope): boolean {
        return this._expect.hasScope(scope);
    }

    /** Indicates whether the register is in INSERT mode. */
    public isRegModeInsert(): boolean {
        return this.regMode == AdRegMode.INSERT;
    }

    /** Indicates whether the register is in MUTATE mode. */
    public isRegModeMutate(): boolean {
        return this.regMode == AdRegMode.MUTATE;
    }

    /** Indicates whether the register is in NOTICE mode. */
    public isRegModeNotice(): boolean {
        return this.regMode == AdRegMode.NOTICE;
    }

    /** Indicates whether the register is in SEARCH mode. */
    public isRegModeSearch(): boolean {
        return this.regMode == AdRegMode.SEARCH;
    }

    /** True when a valid table row is selected and currently shown in NOTICE mode. */
    public hasSelectedNoticed(): boolean {
        return this.isRowSelectedValid() && this.isRegModeNotice();
    }

    /** Reads the selected row's value for a model field by its exact name. */
    public getSelectValueOf(fieldName: string) {
        let index = this._model.getFieldIndexByName(fieldName);
        return this._selectedValues ? this._selectedValues[index] : null;
    }

    /** Attempts to enter INSERT mode and resets the model to its clean values. */
    public tryTurnInsert(): Promise<AdRegTurningInsert> {
        return new Promise<AdRegTurningInsert>((resolve, reject) => {
            this.tryTurnMode(AdRegMode.INSERT)
                .then(() => {
                    this._model.clean();
                    resolve({});
                })
                .catch((err) => reject(err));
        });
    }

    /** Attempts to enter SEARCH mode after checking for unsaved edits. */
    public tryTurnSearch(): Promise<AdRegTurningSearch> {
        return new Promise<AdRegTurningSearch>((resolve, reject) => {
            this.tryTurnMode(AdRegMode.SEARCH)
                .then(() => {
                    resolve({});
                })
                .catch((err) => reject(err));
        });
    }

    /** Attempts to show the currently selected row in read-only NOTICE mode. */
    public tryTurnNotice(): Promise<AdRegTurningNotice> {
        return new Promise<AdRegTurningNotice>((resolve, reject) => {
            if (!this.isRowSelectedValid()) {
                reject({ message: "There's no valid row selected to notice.", origin: "33133f19-caf8-40f7-b8ee-0bdaab362246" });
                return;
            }
            this.tryTurnMode(AdRegMode.NOTICE)
                .then(() => {
                    let turningNotice = {
                        oldRow: this._selectedRow,
                        newRow: this._selectedRow,
                    };
                    let canceledNotice = this.callTryListeners(
                        AdRegTurn.TURN_NOTICE,
                        turningNotice
                    );
                    if (canceledNotice) {
                        reject(canceledNotice);
                    }
                    this.selectRowAndValues(this._selectedRow, this._selectedValues);
                    this.callDidListeners(AdRegTurn.TURN_NOTICE, turningNotice);
                    resolve(turningNotice);
                })
                .catch((err) => reject(err));
        });
    }

    /**
     * Attempts to show a specified table row.
     * In RELATE scope, sends the row values to waiting host-frame callbacks
     * and closes this selector instead of changing the local selection.
     */
    public tryTurnNoticeRow(row: number, values: string[]): Promise<AdRegTurningNotice> {
        return new Promise<AdRegTurningNotice>((resolve, reject) => {
            if (this._expect.scopeList.find((scope) => scope === AdScope.RELATE)) {
                let selected = {} as any;
                for (let i = 0; i < this._model.fieldList.length; i++) {
                    selected[this._model.fieldList[i].name] = values[i];
                }
                this.qinpel.frame.sendWaiters(selected);
                this.qinpel.frame.close();
                return;
            }
            this.tryTurnMode(AdRegMode.NOTICE)
                .then(() => {
                    let turningNotice = {
                        oldRow: this._selectedRow,
                        newRow: row,
                    } as AdRegTurningNotice;
                    let canceledNotice = this.callTryListeners(
                        AdRegTurn.TURN_NOTICE,
                        turningNotice
                    );
                    if (canceledNotice) {
                        reject(canceledNotice);
                    }
                    this.selectRowAndValues(row, values);
                    this.callDidListeners(AdRegTurn.TURN_NOTICE, turningNotice);
                    resolve(turningNotice);
                })
                .catch((err) => reject(err));
        });
    }

    /** Attempts to enter MUTATE mode for the currently selected valid row. */
    public tryTurnMutate(): Promise<AdRegTurningMutate> {
        return new Promise<AdRegTurningMutate>((resolve, reject) => {
            if (!this.isRowSelectedValid()) {
                reject({ message: "There's no valid row selected to mutate.", origin: "8bb0004f-8059-49cd-8675-be6d2a5ea7a8" });
                return;
            }
            this.tryTurnMode(AdRegMode.MUTATE)
                .then(() => {})
                .catch((err) => reject(err));
        });
    }

    /** Checks pending edits, runs cancellable listeners, and changes register mode. */
    private tryTurnMode(mode: AdRegMode): Promise<AdRegTurningMode> {
        return new Promise<AdRegTurningMode>((resolve, reject) => {
            this.checkForMutations()
                .then(() => {
                    let turning = {
                        oldMode: this._regMode,
                        newMode: mode,
                    };
                    let canceled = this.callTryListeners(AdRegTurn.TURN_MODE, turning);
                    if (canceled) {
                        reject(canceled);
                    }
                    this.turnMode(mode);
                    this.callDidListeners(AdRegTurn.TURN_MODE, turning);
                    resolve(turning);
                })
                .catch((err) => reject(err));
        });
    }

    /** Indicates whether any row index has been selected. */
    private hasRowSelected(): boolean {
        return this._selectedRow > -1;
    }

    /** Checks that the selected row index still points into the current table. */
    private isRowSelectedValid(): boolean {
        return this._selectedRow >= 0 && this._selectedRow < this._table.getLinesSize();
    }

    /** Synchronizes selection state, model values, table highlight, and scrolling. */
    private selectRowAndValues(row: number, values: string[] | null) {
        if (values == null) {
            this._model.clean();
            this._selectedRow = -1;
            this._selectedValues = null;
            this._table.unselectAll();
            return;
        }
        for (let i = 0; i < values.length; i++) {
            this._model.setValue(i, values[i]);
        }
        this._selectedRow = row;
        this._selectedValues = values;
        this._table.select(row);
        this._table.scrollTo(row);
    }

    /** Shows the search form only in SEARCH mode and sets field editability. */
    private turnMode(mode: AdRegMode) {
        if (mode === AdRegMode.SEARCH) {
            this._body.show(this._search);
        } else {
            this._body.show(this._editor);
        }
        if (mode === AdRegMode.NOTICE) {
            this._model.turnReadOnly();
        } else {
            this._model.turnEditable();
        }
        this._regMode = mode;
    }

    /** Checks for unsaved changes, then clears row selection and model values. */
    public unselectAll(): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            this.checkForMutations()
                .then(() => {
                    this._selectedRow = -1;
                    this._table.unselectAll();
                    this._model.clean();
                    resolve();
                })
                .catch((err) => reject(err));
        });
    }

    /** Refreshes the selected record from the registry; only valid in NOTICE mode. */
    public tryRefresh(): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            if (this._regMode == AdRegMode.NOTICE) {
                this._loader
                    .refresh()
                    .then((res) => resolve(res))
                    .catch((err) => reject(err));
            } else {
                reject({ message: "There's no selected register to refresh.", origin: "a3724a0e-26fe-46bb-a427-b607e34e1d13" });
            }
        });
    }

    /** Replaces the selected record's displayed and model values with query results. */
    public refreshSelected(row: any[]) {
        if (this._regMode == AdRegMode.NOTICE) {
            const fields = this._model.fieldList;
            this._selectedValues = Array(row.length);
            for (let i = 0; i < row.length; i++) {
                fields[i].value = row[i];
                this._selectedValues[i] = row[i];
            }
            this.table.setLine(this._selectedRow, this._selectedValues);
        }
    }

    /** Selects the first table row and enters NOTICE mode. */
    public tryGoFirst(): Promise<AdRegTurningNotice> {
        return new Promise<AdRegTurningNotice>((resolve, reject) => {
            if (this._table.getLinesSize() > 0) {
                let values = this._table.getLine(0);
                this.tryTurnNoticeRow(0, values)
                    .then((res) => resolve(res))
                    .catch((err) => reject(err));
            } else {
                reject({ message: "Can not move the selected row", origin: "39b7942e-66bc-4ba6-9c2f-5f7ba7ca0a61" });
            }
        });
    }

    /** Selects the row preceding the current selection. */
    public tryGoPrior(): Promise<AdRegTurningNotice> {
        return new Promise<AdRegTurningNotice>((resolve, reject) => {
            let size = this._table.getLinesSize();
            let attempt = this._selectedRow - 1;
            if (attempt >= 0 && attempt < size) {
                let values = this._table.getLine(attempt);
                this.tryTurnNoticeRow(attempt, values)
                    .then((res) => resolve(res))
                    .catch((err) => reject(err));
            } else {
                reject({ message: "Can not move the selected row", origin: "138b49a0-3215-49aa-9618-1760eaa1c6c4" });
            }
        });
    }

    /** Selects the row following the current selection. */
    public tryGoNext(): Promise<AdRegTurningNotice> {
        return new Promise<AdRegTurningNotice>((resolve, reject) => {
            let size = this._table.getLinesSize();
            let attempt = this._selectedRow + 1;
            if (attempt < size) {
                let values = this._table.getLine(attempt);
                this.tryTurnNoticeRow(attempt, values)
                    .then((res) => resolve(res))
                    .catch((err) => reject(err));
            } else {
                reject({ message: "Can not move the selected row", origin: "2ea5adf3-3b2e-4b5f-a3ef-0d378897ba5b" });
            }
        });
    }

    /** Selects the final table row and enters NOTICE mode. */
    public tryGoLast(): Promise<AdRegTurningNotice> {
        return new Promise<AdRegTurningNotice>((resolve, reject) => {
            let size = this._table.getLinesSize();
            if (size > 0) {
                let values = this._table.getLine(size - 1);
                this.tryTurnNoticeRow(size - 1, values)
                    .then((res) => resolve(res))
                    .catch((err) => reject(err));
            } else {
                reject({ message: "Can not move the selected row", origin: "322a96dc-c065-492d-9de5-fa011eb12e25" });
            }
        });
    }

    /** Confirms the operation represented by the current mode. */
    public tryConfirm(): Promise<any> {
        if (this.regMode === AdRegMode.INSERT) {
            return this.tryInsert();
        } else if (this.regMode === AdRegMode.MUTATE) {
            return this.tryUpdate();
        } else if (this.regMode === AdRegMode.SEARCH) {
            return this.trySelect();
        } else {
            return Promise.resolve();
        }
    }

    /** Executes the search form and loads its result rows into the table. */
    private trySelect(): Promise<void> {
        return this.loader.load();
    }

    /** Inserts the current model, fetches the inserted row, and updates selection. */
    private tryInsert(): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            this._enableJoins = false;
            this.model
                .insert()
                .then((regKeys) => {
                    let query = this.loader.mountSelect(false, regKeys);
                    AdRegCalls.selectRow(query)
                        .then((res) => {
                            this.focusFirstField();
                            this._model.setValues(res);
                            const size = this._table.getLinesSize();
                            this._table.addLine(res);
                            if (this.hasScope(AdScope.NOTICE)) {
                                this.tryTurnNoticeRow(size, res)
                                    .then((_) => resolve())
                                    .catch((err) => reject(err));
                            } else {
                                this._model.clean();
                                resolve();
                            }
                            this._enableJoins = true;
                        })
                        .catch((err) => {
                            reject(err);
                            this._enableJoins = true;
                        });
                })
                .catch((err) => {
                    reject(err);
                    this._enableJoins = true;
                });
        });
    }

    /** Persists current edits, updates the displayed row, and returns to NOTICE. */
    private tryUpdate(): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            this.model
                .update()
                .then((res) => {
                    this.focusFirstField();
                    this.displayInfo(AdApprise.UPDATED_REGISTER, "607faff1-8fdd-4391-8816-e178f86cef8a");
                    let values = res.map((valued) => valued.data);
                    this._table.setLine(this._selectedRow, values);
                    this.tryTurnMode(AdRegMode.NOTICE);
                    resolve();
                })
                .catch((err) => reject(err));
        });
    }

    /** Cancels the current insert, mutation, or search edits as appropriate. */
    public tryCancel(): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            if (this.regMode === AdRegMode.INSERT) {
                this.checkForMutations()
                    .then((_) => {
                        this._model.clean();
                        resolve();
                    })
                    .catch((err) => reject(err));
            } else if (this.regMode === AdRegMode.MUTATE) {
                this.tryTurnMode(AdRegMode.NOTICE)
                    .then((_) => resolve())
                    .catch((err) => reject(err));
            } else if (this.regMode === AdRegMode.SEARCH) {
                this._search.clean();
                resolve();
            }
        });
    }

    /**
     * Confirms deletion, invokes pre-event listeners, deletes configured detail
     * rows and the selected row, removes it from the table, and returns to INSERT.
     */
    public tryDelete(): Promise<AdRegTurningDelete> {
        return new Promise<AdRegTurningDelete>((resolve, reject) => {
            if (!this.hasRowSelected()) {
                reject({ message: "No selected row to delete", origin: "d59e16e9-54c0-4042-b6d6-da1dc0d379e6" });
                return;
            }
            this.qinpel.frame
                .showDialog("Do you really want to delete?")
                .then((want) => {
                    if (want) {
                        let turning: AdRegTurningDelete = {
                            seeRow: this._selectedRow,
                        };
                        let canceled = this.callTryListeners(AdRegTurn.TURN_DELETE, turning);
                        if (canceled) {
                            reject(canceled);
                        }
                        this._model
                            .delete()
                            .then(() => {
                                this._table.delLine(this._selectedRow);
                                this.callDidListeners(AdRegTurn.TURN_DELETE, turning);
                                this.tryTurnMode(AdRegMode.INSERT);
                                resolve(turning);
                            })
                            .catch((err) => reject(err));
                    }
                })
                .catch((err) => reject(err));
        });
    }

    /** Prompts before discarding pending field edits when editing is permitted. */
    private checkForMutations(): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            if (!this.hasScope(AdScope.INSERT) && !this.hasScope(AdScope.MUTATE)) {
                resolve();
                return;
            }
            const mutations = this._model.hasMutations();
            if (mutations) {
                let message =
                    "There are mutations on:\n" + mutations.join(", ") + "\nShould we continue?";
                this.qinpel.frame.showDialog(message).then((confirmed) => {
                    if (confirmed) {
                        resolve();
                    } else {
                        reject(AdApprise.CANCELED_BY_MUTATIONS);
                    }
                });
            } else {
                resolve();
            }
        });
    }

    /** Displays informational feedback in the status area and optionally a popup. */
    public displayInfo(info: any, origin: string) {
        if (info instanceof AdApprised) {
            if (info.popup) {
                this.qinpel.frame.showInfo(info, origin);
            }
        }
        this.qinpel.frame.statusInfo(info, origin);
    }

    /** Displays an error in the status area and, unless status-only, a popup. */
    public displayError(error: any, origin: string) {
        if (error instanceof AdApprised) {
            if (error.popup) {
                this.qinpel.frame.showError(error, origin);
            }
        } else {
            this.qinpel.frame.showError(error, origin);
        }
        this.qinpel.frame.statusError(error, origin);
    }

    /** Shows only the form or table and persists the SINGLE layout choice. */
    public viewSingle() {
        this._viewVertical.unInstall();
        this._viewHorizontal.unInstall();
        this._viewSingle.install(this);
        this._body.install(this._viewSingle);
        this._table.install(this._viewSingle);
        if (this._regMode === AdRegMode.SEARCH) {
            this._viewSingle.show(this._table);
        } else {
            this._viewSingle.show(this._body);
        }
        this._regView = AdRegView.SINGLE;
        this.callDidListeners(AdRegTurn.TURN_VIEW, { newValue: this._regView });
        this.qinpel.window.saveConfig(
            this._identifier + "-" + AdRegParams.VIEW_SELECTED,
            AdRegParams.VIEW_SELECTED_SINGLE
        );
    }

    /** Shows form and table in a vertical split and persists the layout. */
    public viewVertical() {
        this._viewSingle.unInstall();
        this._viewHorizontal.unInstall();
        this._viewVertical.install(this);
        this._body.install(this._viewVertical);
        this._table.install(this._viewVertical);
        this._body.reDisplay();
        this._table.reDisplay();
        this._regView = AdRegView.VERTICAL;
        this.callDidListeners(AdRegTurn.TURN_VIEW, { newValue: this._regView });
        this.qinpel.window.saveConfig(this._identifier + "-" + AdRegParams.VIEW_SELECTED, AdRegParams.VIEW_SELECTED_VERTICAL);
    }

    /** Shows form and table in a horizontal split and persists the layout. */
    public viewHorizontal() {
        this._viewSingle.unInstall();
        this._viewVertical.unInstall();
        this._viewHorizontal.install(this);
        this._body.install(this._viewHorizontal);
        this._table.install(this._viewHorizontal);
        this._body.reDisplay();
        this._table.reDisplay();
        this._regView = AdRegView.HORIZONTAL;
        this.callDidListeners(AdRegTurn.TURN_VIEW, { newValue: this._regView });
        this.qinpel.window.saveConfig(
            this._identifier + "-" + AdRegParams.VIEW_SELECTED,
            AdRegParams.VIEW_SELECTED_HORIZONTAL
        );
    }

    /** Registers a listener for cancellable and/or completed register events. */
    public addListener(listener: AdRegListener) {
        this._listener.push(listener);
    }

    /** Removes the listener instance if it is currently registered. */
    public delListener(listener: AdRegListener) {
        let index = this._listener.indexOf(listener);
        if (index >= 0) {
            this._listener.splice(index, 1);
        }
    }

    /** Invokes the pre-event callbacks registered for the supplied event. */
    private callTryListeners(event: AdRegTurn, valued: any): AdRegTryCanceled | null {
        this._listener.forEach((listen) => {
            if (listen.event === event) {
                if (listen.onTry) {
                    let cancel = listen.onTry(valued);
                    if (cancel) {
                        return cancel;
                    }
                }
            }
        });
        return null;
    }

    /** Calls the completion callbacks for all listeners matching the event. */
    private callDidListeners(event: AdRegTurn, mutation: any) {
        this._listener.forEach((listen) => {
            if (listen.event === event) {
                if (listen.onDid) {
                    listen.onDid(mutation);
                }
            }
        });
    }

    /** Focuses the first configured field, if one exists. */
    public focusFirstField() {
        if (this.model.fieldList.length > 0) {
            this.model.fieldList[0].focus();
        }
    }

    /** Focuses the form, selecting it first when the current layout is SINGLE. */
    public focusBody() {
        if (this._regView == AdRegView.SINGLE) {
            this._viewSingle.show(this._body);
        }
        this._body.focus();
    }

    /** Focuses the result table, selecting it first when the current layout is SINGLE. */
    public focusTable() {
        if (this._regView == AdRegView.SINGLE) {
            this._viewSingle.show(this._table);
        }
        this._table.focus();
    }
}

/** Current interaction mode controlling which register panel and actions are active. */
export enum AdRegMode {
    /** The editor is ready to create a new row. */
    INSERT = "INSERT",
    /** The search form is active and confirmation loads matching rows. */
    SEARCH = "SEARCH",
    /** A selected row is editable and can be saved or canceled. */
    MUTATE = "MUTATE",
    /** A selected row is displayed without editing. */
    NOTICE = "NOTICE",
}

/** Arrangement used to display the register's form and result table. */
export enum AdRegView {
    /** Displays one panel at a time. */
    SINGLE = "SINGLE",
    /** Places the form above/below the result table. */
    VERTICAL = "VERTICAL",
    /** Places the form beside the result table. */
    HORIZONTAL = "HORIZONTAL",
}

/** Lifecycle events exposed to register listeners. */
export enum AdRegTurn {
    /** The form/table layout changed. */
    TURN_VIEW = "TURN_VIEW",
    /** The interaction mode changed. */
    TURN_MODE = "TURN_MODE",
    /** An insert was completed. */
    TURN_INSERT = "TURN_INSERT",
    /** A row was selected for viewing. */
    TURN_NOTICE = "TURN_NOTICE",
    /** A row was selected for mutation. */
    TURN_MUTATE = "TURN_MUTATE",
    /** A row was deleted. */
    TURN_DELETE = "TURN_DELETE",
}

/** Old and new register layouts supplied to view listeners. */
export type AdRegTurningView = {
    /** Layout before the transition. */
    oldView: AdRegView | null;
    /** Layout after the transition. */
    newView: AdRegView | null;
};

/** Old and new interaction modes supplied to mode listeners. */
export type AdRegTurningMode = {
    /** Mode before the transition. */
    oldMode: AdRegMode | null;
    /** Mode requested by the transition. */
    newMode: AdRegMode | null;
};

/** Empty payload indicating that an insert transition was requested. */
export type AdRegTurningInsert = {};

/** Empty payload indicating that a search transition was requested. */
export type AdRegTurningSearch = {};

/** Old and new table-row indexes supplied when the noticed row changes. */
export type AdRegTurningNotice = {
    /** Previously selected row index. */
    oldRow: number;
    /** Newly selected row index. */
    newRow: number;
};

/** Selected row index supplied when mutation is requested. */
export type AdRegTurningMutate = {
    /** Row index being edited. */
    seeRow: number;
};

/** Selected row index supplied when deletion is requested. */
export type AdRegTurningDelete = {
    /** Row index being deleted. */
    seeRow: number;
};

/** Union of payload shapes emitted for register lifecycle events. */
export type AdRegTurning =
    | AdRegTurningView
    | AdRegTurningMode
    | AdRegTurningInsert
    | AdRegTurningSearch
    | AdRegTurningNotice
    | AdRegTurningMutate
    | AdRegTurningDelete;

/** Notification shape used by pre-event callbacks to indicate cancellation. */
export type AdRegTryCanceled = AdApprised;

/** Pre-event callback receiving the transition payload and returning its veto type. */
export type AdRegTryCaller = (turning: AdRegTurning) => AdRegTryCanceled;
/** Post-event callback invoked after a register transition completes. */
export type AdRegDidCaller = (turning: AdRegTurning) => void;

/** Optional callbacks subscribed to one register lifecycle event. */
export type AdRegListener = {
    /** Event to observe. */
    event: AdRegTurn;
    /** Optional callback invoked before the transition. */
    onTry?: AdRegTryCaller;
    /** Optional callback invoked after the transition. */
    onDid?: AdRegDidCaller;
};

/** Configuration keys and values used to persist register layout preferences. */
export enum AdRegParams {
    /** Key suffix for the selected layout. */
    VIEW_SELECTED = "VIEW_SELECTED",
    /** Stored value indicating single-panel view. */
    VIEW_SELECTED_SINGLE = "VIEW_SELECTED_SINGLE",
    /** Stored value indicating vertical split view. */
    VIEW_SELECTED_VERTICAL = "VIEW_SELECTED_VERTICAL",
    /** Stored value indicating horizontal split view. */
    VIEW_SELECTED_HORIZONTAL = "VIEW_SELECTED_HORIZONTAL",
    /** Key suffix for the first side of the vertical splitter. */
    VIEW_VERTICAL_SIDE_A = "VIEW_VERTICAL_SIDE_A",
    /** Key suffix for the second side of the vertical splitter. */
    VIEW_VERTICAL_SIDE_B = "VIEW_VERTICAL_SIDE_B",
    /** Key suffix for the first side of the horizontal splitter. */
    VIEW_HORIZONTAL_SIDE_A = "VIEW_HORIZONTAL_SIDE_A",
    /** Key suffix for the second side of the horizontal splitter. */
    VIEW_HORIZONTAL_SIDE_B = "VIEW_HORIZONTAL_SIDE_B",
}

/** Configuration for a related register opened from this register's editor. */
export type AdRegDetail = {
    /** Module, scopes, filters, and fixed values for the detail frame. */
    setup: AdSetup;
    /** Optional button/frame title; defaults to the detail module title. */
    title?: string;
};

type AdRegDetailMade = {
    setup: AdSetup;
    title: string;
    action: QinAction;
};
