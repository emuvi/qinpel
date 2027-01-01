import { Nature, QinSkin, QinSoul } from "qin_soul";
import { QinEdit } from "./qin-edit";

/** Multi-line text editor backed by a textarea. */
export class QinText extends QinEdit<string> {
    /**
     * Creates a native textarea editor.
     * @param options Initial text, width hint, dimensions, and read-only state.
     * @param isQindred Optional name prefix used to derive the component ID.
     */
    public constructor(options?: QinTextSet, isQindred?: string) {
        super(undefined, (isQindred ? isQindred + "_" : "") + "string", document.createElement("textarea"));
        if (options?.maxLength) {
            this.qinedHTML.style.width = QinSkin.getWidthByMaxLength(options?.maxLength);
        }
        if (options?.rows) {
            this.castedQine().rows = options?.rows;
        }
        if (options?.cols) {
            this.castedQine().cols = options?.cols;
        }
        if (options?.initial) {
            this._setData(options.initial);
        }
        if (options?.readOnly) {
            this.turnReadOnly();
        }
    }

    /** Returns the underlying HTMLTextAreaElement. */
    public override castedQine(): HTMLTextAreaElement {
        return this.qinedHTML as HTMLTextAreaElement;
    }

    /** Declares that this control stores multiline text data. */
    public override getNature(): Nature {
        return Nature.Text;
    }

    /** Identifies the textarea as the element that can trigger change handling. */
    public override mayChange(): HTMLElement[] {
        return [this.qinedHTML];
    }

    /** Makes the textarea read-only and applies read-only styling. */
    public override turnReadOnly(): void {
        this.castedQine().readOnly = true;
        this.styleAsReadOnly();
    }

    /** Makes the textarea editable and applies editable styling. */
    public override turnEditable(): void {
        this.castedQine().readOnly = false;
        this.styleAsEditable();
    }

    /** Reports whether the textarea is editable. */
    public override isEditable(): boolean {
        return !this.castedQine().readOnly;
    }

    protected override _getData(): string {
        return this.castedQine().value;
    }

    protected override _setData(data: string) {
        this.castedQine().value = data;
    }

    /** Clears the textarea value. */
    public clear(): void {
        this.castedQine().value = "";
    }

    /**
     * Inserts text at the current selection, replacing the selected range.
     * @param data Text to insert; falsy data is ignored.
     * @remarks The selection is restored after insertion to follow the inserted text.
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

    /**
     * Appends a line, inserting a newline only when text already exists.
     * @param line Line text to append.
     */
    public appendLine(line: string) {
        let buffer = this.castedQine().value;
        if (buffer) {
            buffer += "\n";
        }
        buffer += line;
        this.castedQine().value = buffer;
    }

    /** Splits the textarea value into lines using QinSoul's text-line utility. */
    public getLines(): string[] {
        return QinSoul.body.getTextLines(this.castedQine().value);
    }

    /** Applies CSS declarations and returns this instance for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinText {
        super.styled(styles);
        return this;
    }
}

/** Constructor options for QinText. */
export type QinTextSet = {
    initial?: string;
    maxLength?: number;
    readOnly?: boolean;
    rows?: number;
    cols?: number;
};
