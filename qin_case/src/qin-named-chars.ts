import { Nature, NamedChars, QinHead } from "qin_soul";
import { QinEdit } from "./qin-edit";
import { QinLine } from "./qin-line";
import { QinChars } from "./qin-chars";
import { QinTitled } from "./qin-titled";
import { QinLabel } from "./qin-label";

/**
 * Compound editor for a Qinpel named-character value.
 *
 * The control renders two labelled text editors: one for `name` and one for
 * `chars`. It exposes the pair as a `NamedChars` object and treats the
 * compound control as `Nature.Object`.
 */
export class QinNamedChars extends QinEdit<NamedChars> {

    /** Label and text editor for the object's name field. */
    private _nameLabel = new QinLabel("Name");
    private _nameChars = new QinChars();
    private _nameTitled = new QinTitled({label: this._nameLabel, items: [this._nameChars]});
    /** Label and text editor for the object's character field. */
    private _dataLabel = new QinLabel("Chars");
    private _dataChars = new QinChars();
    private _dataTitled = new QinTitled({label: this._dataLabel, items: [this._dataChars]});

    /**
     * Creates the compound editor and installs both labelled fields.
     * @param options Initial name/chars values and optional label overrides.
     * @param isQindred Optional name prefix used to build the editor identity.
     */
    public constructor(options?: QinNamedCharsSet, isQindred?: string) {
        super(undefined, (isQindred ? isQindred + "_" : "") + "named-chars", new QinLine());
        if (options?.name) {
            this._nameChars.value = options.name;
        }
        if (options?.chars) {
            this._dataChars.value = options.chars;
        }
        if (options?.labels) {
            if (options?.labels?.name) {
                this._nameLabel.title = options.labels.name;
            }
            if (options?.labels?.chars) {
                this._dataLabel.title = options.labels.chars;
            }
        }
        this._nameTitled.install(this);
        this._dataTitled.install(this);
    }

    /** Returns the underlying QinLine container. */
    public override castedQine(): QinLine {
        return this.qinedBase as QinLine;
    }

    /** Reports that this editor represents an object containing named text fields. */
    public override getNature(): Nature {
        return Nature.Object;
    }

    /** Returns both text inputs so native changes can notify the compound editor. */
    public override mayChange(): HTMLElement[] {
        return [...this._nameChars.mayChange(), ...this._dataChars.mayChange()];
    }

    /** Makes both text fields read-only. */
    public override turnReadOnly(): void {
        this._nameChars.turnReadOnly();
        this._dataChars.turnReadOnly();
    }

    /** Restores editing on both text fields. */
    public override turnEditable(): void {
        this._nameChars.turnEditable();
        this._dataChars.turnEditable();
    }

    /** Reports editability from the character field, which mirrors the name field. */
    public override isEditable(): boolean {
        return this._dataChars.isEditable();
    }

    /** Builds the current named-character object from both child text values. */
    protected override _getData(): NamedChars {
        return {
            name: this._nameChars.value,
            chars: this._dataChars.value
        };
    }

    /**
     * Writes a named-character object into both child fields.
     * Optional fields are tolerated by assigning through their nullable DOM values.
     */
    protected override _setData(data: NamedChars) {
        this._nameChars.value = data?.name;
        this._dataChars.value = data?.chars;
    }
}

/**
 * Construction options for a named-character compound editor.
 * `labels` overrides the default "Name" and "Chars" field titles.
 */
export type QinNamedCharsSet = {
    name?: string;
    chars?: string;
    labels?: {
        name?: string;
        chars?: string;
    };
};