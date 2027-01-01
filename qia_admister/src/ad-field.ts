import { QinBase, QinEdit, QinLabel, QinMutants, QinMutantsArm, QinRows } from "qin_case";
import { QinWaiter, Typed, Valued } from "qin_soul";

/**
 * Describes one value and its editor within an `AdRegister`.
 *
 * A field keeps database metadata and UI state together so the model, editor,
 * search form, and result table can share a consistent field order. `_value`
 * tracks the last accepted value for mutation checks; fixed values override
 * edits, while defaults are reapplied when the field is cleaned.
 */
export class AdField {
    private _key: boolean;
    private _title: string;
    private _name: string;
    private _alias: string;
    private _kind: QinMutants;
    private _options: any;

    private _readOnly: boolean;

    private _rows: QinRows;
    private _label: QinLabel;
    private _edit: QinEdit<any> = null;
    private _typed: Typed = null;

    private _value: any = null;
    private _fixedValue: any = null;
    private _defaultValue: any = null;

    /** Creates the field editor, typed database metadata, and initial value. */
    constructor(newer: AdFieldSet) {
        this._key = newer.key ?? false;
        this._title = newer.title;
        this._name = newer.name;
        this._alias = newer.alias;
        this._kind = newer.kind;
        this._options = newer.options;
        this._readOnly = newer.readOnly ?? false;
        this.init(newer);
    }

    /** Constructs the labeled editor row and initializes its configured values. */
    private init(newer: AdFieldSet) {
        this._rows = new QinRows({ size: 2 });
        this._rows.styleAsMargin(3);
        this._label = new QinLabel(this._title);
        this._rows.putOn(0, this._label);
        this._edit = QinMutantsArm.newEdit(this._kind, this._options);
        this._rows.putOn(1, this._edit);
        this._typed = {
            name: this._name,
            type: this._edit.getNature(),
            alias: this._alias,
        };
        this.value = newer.initialValue;
        this.fixedValue = newer.fixedValue;
        this.defaultValue = newer.defaultValue;
    }

    /** Whether this field participates in the row's identifying key. */
    public get key(): boolean {
        return this._key;
    }

    /** Human-readable label used in the editor and table heading. */
    public get title(): string {
        return this._title;
    }

    /** Field name sent to the registry; joined fields may be source-qualified. */
    public get name(): string {
        return this._name;
    }

    /** Qin control kind used to construct the editor. */
    public get kind(): QinMutants {
        return this._kind;
    }

    /** Optional query/database alias associated with this field. */
    public get alias(): string {
        return this._alias;
    }

    /** Control-specific options passed to the Qin editor factory. */
    public get options(): any {
        return this._options;
    }

    /** Whether the field is configured as read-only. */
    public get readOnly(): boolean {
        return this._readOnly;
    }

    /** Labeled row container used to install the field in the editor. */
    public get rows(): QinRows {
        return this._rows;
    }

    /** Label control displayed alongside the editor. */
    public get label(): QinLabel {
        return this._label;
    }

    /** Input control that owns the current editable value. */
    public get edit(): QinEdit<any> {
        return this._edit;
    }

    /** Typed field descriptor used by registry select requests. */
    public get typed(): Typed {
        return this._typed;
    }

    /**
     * Returns the current value in registry write shape.
     * Empty strings are normalized to `null`.
     */
    public get valued(): Valued {
        let name = this._name;
        let type = this._edit.getNature();
        let data = this._edit.value;
        if (data === "") {
            data = null;
        }
        return { name, type, data };
    }

    /**
     * Reads the effective value, enforcing any configured fixed value.
     * The editor is synchronized when its value differs from that effective value.
     */
    public get value(): any {
        const value = this.isFixedValue() ? this.fixedValue : this._edit.value;
        if (this._edit.value != value) {
            this._edit.value = value;
        }
        this._value = value;
        return value;
    }

    /** Sets the editor value, ignoring the supplied value when this field is fixed. */
    public set value(data: any) {
        const newValue = this.isFixedValue() ? this.fixedValue : data;
        this._edit.value = newValue;
        this._value = this._edit.value;
    }

    /** Gets the value that overrides user input when present. */
    public get fixedValue(): any {
        return this._fixedValue;
    }

    /** Sets a fixed value and immediately applies it as the effective field value. */
    public set fixedValue(data: any) {
        this._fixedValue = data;
        this.value = data;
    }

    /** Indicates whether a non-nullish fixed value is configured. */
    public isFixedValue(): boolean {
        return this._fixedValue !== null && this._fixedValue !== undefined;
    }

    /** Gets the value restored by `clean` when no fixed value is present. */
    public get defaultValue(): any {
        return this._defaultValue;
    }

    /** Sets the default and applies it to the editor immediately. */
    public set defaultValue(data: any) {
        this._defaultValue = data;
        this.value = data;
    }

    /** Indicates whether a non-nullish default value is configured. */
    public hasDefaultValue(): boolean {
        return this._defaultValue !== null && this._defaultValue !== undefined;
    }

    /** Returns the prefix before the first dot, or an empty string for base fields. */
    public get fieldSource(): string {
        let dotPos = this._name.indexOf(".");
        if (dotPos < 0) {
            return "";
        }
        return this._name.substring(0, dotPos);
    }

    /** Marks this field as part of the row key and returns this field for chaining. */
    public putKey(): AdField {
        this._key = true;
        return this;
    }

    /** Qualifies the field name with a joined data source. */
    public putDataSource(dataSource: string): AdField {
        this._name = dataSource + "." + this._name;
        return this;
    }

    /** Marks the field as read-only in register edit operations. */
    public putReadOnly(): AdField {
        this._readOnly = true;
        return this;
    }

    /** Adds a callback for the editor's enter event. */
    public putOnEntered(waiter: QinWaiter<any>): AdField {
        this._edit.addOnEntered(waiter);
        return this;
    }

    /** Adds a callback for changes to the editor's value. */
    public putOnChanged(waiter: QinWaiter<any>): AdField {
        this._edit.addOnChanged(waiter);
        return this;
    }

    /** Adds a callback for the editor's exit event. */
    public putOnExited(waiter: QinWaiter<any>): AdField {
        this._edit.addOnExited(waiter);
        return this;
    }

    /** Installs this field's row in the supplied UI container. */
    public install(on: QinBase) {
        this._rows.install(on);
    }

    /**
     * Compares the accepted value with the current effective value.
     * Fixed fields are never considered mutated; empty strings compare as null.
     */
    public hasMutations(): boolean {
        if (this.isFixedValue()) {
            return false;
        }
        let early = this._value;
        if (early === "") {
            early = null;
        }
        let byNow = this.value;
        if (byNow === "") {
            byNow = null;
        }
        return early !== byNow;
    }

    /** Tests the effective value using JavaScript truthiness. */
    public hasValue(): boolean {
        return !!this.value;
    }

    /** Restores the last accepted value to the editor. */
    public undoMutations() {
        this._edit.value = this._value;
    }

    /** Resets to the fixed value, otherwise the default, otherwise null. */
    public clean() {
        let newValue = null;
        if (this.isFixedValue()) {
             newValue = this.fixedValue;
         } else if (this.hasDefaultValue()) {
            newValue = this.defaultValue;
         }
        this.value = newValue;
    }

    /** Marks the current effective value as accepted for later mutation checks. */
    public saved() {
        this._value = this.value;
    }

    /** Makes the underlying editor read-only. */
    public turnReadOnly() {
        this._edit.turnReadOnly();
    }

    /** Makes the underlying editor editable. */
    public turnEditable() {
        this._edit.turnEditable();
    }

    /** Invokes the underlying editor's editability check. */
    public isEditable() {
        this._edit.isEditable();
    }

    /** Moves keyboard focus to the underlying editor. */
    public focus() {
        this._edit.focus();
    }
}

export type AdFieldSet = {
    /** Mark the field as part of the identifying key. */
    key?: boolean;
    /** User-facing label. */
    title?: string;
    /** Registry field name; use `putDataSource` for joined fields. */
    name: string;
    /** Optional registry alias. */
    alias?: string;
    /** Qin editor type to create. */
    kind: QinMutants;
    /** Options specific to `kind`. */
    options?: any;
    /** Initial read-only configuration. */
    readOnly?: boolean;
    /** Value applied during construction before any later clean operation. */
    initialValue?: any;
    /** Value that takes precedence over user edits when non-nullish. */
    fixedValue?: any;
    /** Value restored on clean when no fixed value is configured. */
    defaultValue?: any;
};
