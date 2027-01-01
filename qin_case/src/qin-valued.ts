import { Nature, Valued, QinHead, QinFoot } from "qin_soul";
import { QinEdit } from "./qin-edit";
import { QinLine } from "./qin-line";
import { QinChars } from "./qin-chars";
import { QinTitled } from "./qin-titled";
import { QinLabel } from "./qin-label";
import { QinCombo } from "./qin-combo";

/**
 * Editor for Qinpel `Valued` objects.
 *
 * The component exposes name, data-nature, and serialized data fields. `_getData`
 * asks `QinFoot` to parse the data string according to the selected nature, while
 * `_setData` JSON-stringifies the data payload for display and editing.
 */
export class QinValued extends QinEdit<Valued> {

    private _nameLabel = new QinLabel("Name");
    private _nameChars = new QinChars();
    private _nameTitled = new QinTitled({label: this._nameLabel, items: [this._nameChars]});
    private _typeLabel = new QinLabel("Type");
    private _typeCombo = new QinCombo({ofEnum: Nature});
    private _typeTitled = new QinTitled({label: this._typeLabel, items: [this._typeCombo]});
    private _dataLabel = new QinLabel("Data");
    private _dataChars = new QinChars();
    private _dataTitled = new QinTitled({label: this._dataLabel, items: [this._dataChars]});

    /**
     * Creates a valued editor.
     *
     * Initial name, nature, and data values are copied into the controls.
     * Optional labels replace the default Name, Type, and Data titles. The
     * `isQindred` suffix namespaces the generated component identifier.
     */
    public constructor(options?: QinValuedSet, isQindred?: string) {
        super(undefined, (isQindred ? isQindred + "_" : "") + "valued", new QinLine());
        if (options?.name) {
            this._nameChars.value = options.name;
        }
        if (options?.type) {
            this._typeCombo.value = options.type;
        }
        if (options?.data) {
            this._dataChars.value = JSON.stringify(options.data);
        }
        if (options?.labels) {
            if (options?.labels?.name) {
                this._nameLabel.title = options.labels.name;
            }
            if (options?.labels?.type) {
                this._typeLabel.title = options.labels.type;
            }
            if (options?.labels?.data) {
                this._dataLabel.title = options.labels.data;
            }
        }
        this._nameTitled.install(this);
        this._typeTitled.install(this);
        this._dataTitled.install(this);
    }

    /** Returns this editor's underlying single-row layout. */
    public override castedQine(): QinLine {
        return this.qinedBase as QinLine;
    }

    /** Reports that a valued object is represented as an object nature. */
    public override getNature(): Nature {
        return Nature.Object;
    }

    /** Returns the interactive controls that can participate in change detection. */
    public override mayChange(): HTMLElement[] {
        return [...this._nameChars.mayChange(), ...this._typeCombo.mayChange(), ...this._dataChars.mayChange()];
    }

    /** Makes all name, nature, and data controls read-only. */
    public override turnReadOnly(): void {
        this._nameChars.turnReadOnly();
        this._typeCombo.turnReadOnly();
        this._dataChars.turnReadOnly();
    }

    /** Makes all name, nature, and data controls editable. */
    public override turnEditable(): void {
        this._nameChars.turnEditable();
        this._typeCombo.turnEditable();
        this._dataChars.turnEditable();
    }

    /** Reports whether the data control is currently editable. */
    public override isEditable(): boolean {
        return this._dataChars.isEditable();
    }

    /** Reads the controls and converts the data string using the selected nature. */
    protected override _getData(): Valued {
        const name = this._nameChars.value;
        const type = this._typeCombo.value as Nature;
        return {
            name, type,
            data: QinFoot.getValued(type, this._dataChars.value)
        };
    }

    /** Populates the controls from a valued object, JSON-stringifying its data. */
    protected override _setData(data: Valued) {
        this._nameChars.value = data?.name;
        this._typeCombo.value = data?.type;
        this._dataChars.value = JSON.stringify(data?.data);
    }
}

/**
 * Construction and label options for {@link QinValued}.
 *
 * `data` is JSON-stringified when installed; `_getData` later reconstructs it
 * using `QinFoot.getValued(type, ...)`. `labels` is sparse, so omitted labels
 * retain their default titles.
 */
export type QinValuedSet = {
    name?: string;
    type?: Nature;
    data?: any;
    labels?: {
        name?: string;
        type?: string;
        data?: string;
    }
};