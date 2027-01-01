import { Nature, QinSkin } from "qin_soul";
import { QinEdit } from "./qin-edit";

/**
 * Masked single-line password editor.
 *
 * The native input type is `password`, and the editor exposes character values
 * through `Nature.Chars` while keeping password masking at the DOM level.
 */
export class QinPassword extends QinEdit<string> {
    /**
     * Creates a password editor.
     * @param options Initial text, maximum length width hint, and read-only state.
     * @param isQindred Optional name prefix used to build the editor identity.
     */
    public constructor(options?: QinPasswordSet, isQindred?: string) {
        super(undefined, (isQindred ? isQindred + "_" : "") + "string", document.createElement("input"));
        this.castedQine().type = "password";
        this.castedQine().value = "";
        if (options?.maxLength) {
            this.qinedHTML.style.width = QinSkin.getWidthByMaxLength(options?.maxLength);
        }
        if (options?.initial) {
            this._setData(options.initial);
        }
        if (options?.readOnly) {
            this.turnReadOnly();
        }
    }

    /** Returns the underlying HTML password input. */
    public override castedQine(): HTMLInputElement {
        return this.qinedHTML as HTMLInputElement;
    }

    /** Reports character-string nature for the password value. */
    public override getNature(): Nature {
        return Nature.Chars;
    }

    /** Returns the password input as the native element monitored for changes. */
    public override mayChange(): HTMLElement[] {
        return [this.qinedHTML];
    }

    /** Makes the password input non-editable and applies read-only styling. */
    public override turnReadOnly(): void {
        this.castedQine().readOnly = true;
        this.styleAsReadOnly();
    }

    /** Restores native password editing and applies editable styling. */
    public override turnEditable(): void {
        this.castedQine().readOnly = false;
        this.styleAsEditable();
    }

    /** Reports whether the native password input is editable. */
    public override isEditable(): boolean {
        return !this.castedQine().readOnly;
    }

    /**
     * Reads the native password text and normalizes null-like browser values
     * to an empty string.
     */
    protected override _getData(): string {
        let value = this.castedQine().value;
        if (value === null || value === undefined) {
            value = "";
        }
        return value;
    }

    /** Writes the supplied text directly to the native password input. */
    protected override _setData(data: string) {
        this.castedQine().value = data;
    }

    /** Applies CSS styles and returns this control for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinPassword {
        super.styled(styles);
        return this;
    }
}

/**
 * Construction options for a password editor.
 * `maxLength` is used as a display-width hint through the Qin skin.
 */
export type QinPasswordSet = {
    initial?: string;
    maxLength?: number;
    readOnly?: boolean;
};
