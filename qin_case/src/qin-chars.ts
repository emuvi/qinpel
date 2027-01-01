import { Nature, QinSkin } from "qin_soul";
import { QinEdit } from "./qin-edit";

/**
 * Single-line text editor with Qinpel string metadata.
 *
 * The underlying HTML input owns the displayed text. `_getData` normalizes
 * null-like browser values to an empty string, while `_setData` replaces
 * null-like values with an empty input value.
 */
export class QinChars extends QinEdit<string> {
    
    /**
     * Creates a text editor.
     * @param options Initial text, maximum length width hint, and read-only state.
     * @param isQindred Optional name prefix used to build the editor identity.
     */
    public constructor(options?: QinCharsSet, isQindred?: string) {
        super(undefined, (isQindred ? isQindred + "_" : "") + "string", document.createElement("input"));
        this.castedQine().type = "text";
        this.castedQine().value = "";
        if (options?.maxLength) {
            this.qinedHTML.style.width = QinSkin.getWidthByMaxLength(options?.maxLength);
        }
        if (options?.readOnly) {
            this.turnReadOnly();
        }
        if (options?.initial) {
            this._setData(options.initial);
        }
    }

    /** Returns the underlying HTML text input. */
    public override castedQine(): HTMLInputElement {
        return this.qinedHTML as HTMLInputElement;
    }

    /** Reports the Qinpel character value nature. */
    public override getNature(): Nature {
        return Nature.Chars;
    }

    /** Returns the input element whose native change event is observed. */
    public override mayChange(): HTMLElement[] {
        return [this.qinedHTML];
    }

    /** Makes the text input non-editable and applies read-only styling. */
    public override turnReadOnly(): void {
        this.castedQine().readOnly = true;
        this.styleAsReadOnly();
    }

    /** Restores native text editing and applies editable styling. */
    public override turnEditable(): void {
        this.castedQine().readOnly = false;
        this.styleAsEditable();
    }

    /** Reports whether the native input is editable. */
    public override isEditable(): boolean {
        return !this.castedQine().readOnly;
    }

    /**
     * Reads the input text and guarantees an empty string instead of null-like values.
     * This is a defensive normalization for browser/DOM edge cases.
     */
    protected override _getData(): string {
        let value = this.castedQine().value;
        if (value === null || value === undefined) {
            value = "";
        }
        return value;
    }

    /** Writes text into the input, translating null-like values to an empty string. */
    protected override _setData(data: string) {
        if (data === null || data === undefined) {
            this.castedQine().value = "";
        } else {
            this.castedQine().value = data;
        }
    }

    /**
     * Inserts text at the current selection range and leaves the caret after the insertion.
     * Empty or falsy input is ignored. Existing selected text is replaced.
     * @param data Text to insert.
     */
    public insertAtCursor(data: string) {
        if (!data) return;
        let startPos = this.castedQine().selectionStart;
        let endPos = this.castedQine().selectionEnd;
        let oldVal = this.castedQine().value;
        let newVal =
            (startPos > 0 ? oldVal.substring(0, startPos) : "") +
            data +
            (endPos < oldVal.length ? oldVal.substring(endPos) : "");
        this.value = newVal;
        this.castedQine().selectionStart = startPos;
        this.castedQine().selectionEnd = startPos + data.length;
    }

    /** Applies CSS styles and returns this control for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinChars {
        super.styled(styles);
        return this;
    }
    
}

/**
 * Construction options for a text editor.
 * `maxLength` is used as a display-width hint through the Qin skin.
 */
export type QinCharsSet = {
    initial?: string;
    maxLength?: number;
    readOnly?: boolean;
};
