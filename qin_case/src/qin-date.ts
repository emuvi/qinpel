import { Nature } from "qin_soul";
import { QinEdit } from "./qin-edit";

/**
 * Date editor backed by an HTML date input.
 *
 * The browser input stores a date string, while this control exposes `Date`
 * values and returns `null` for an empty input.
 */
export class QinDate extends QinEdit<Date> {
    /**
     * Creates a date editor.
     * @param options Initial date and read-only state.
     * @param isQindred Optional name prefix used to build the editor identity.
     */
    public constructor(options?: QinDateSet, isQindred?: string) {
        super(undefined, (isQindred ? isQindred + "_" : "") + "date", document.createElement("input"));
        this.castedQine().type = "date";
        if (options?.initial) {
            this._setData(options.initial);
        }
        if (options?.readOnly) {
            this.turnReadOnly();
        }
    }

    /** Returns the underlying HTML date input. */
    public override castedQine(): HTMLInputElement {
        return this.qinedHTML as HTMLInputElement;
    }

    /** Reports the Qinpel date value nature. */
    public override getNature(): Nature {
        return Nature.Date;
    }

    /** Returns the input element whose native change event is observed. */
    public override mayChange(): HTMLElement[] {
        return [this.qinedHTML];
    }

    /** Makes the date input non-editable and applies read-only styling. */
    public override turnReadOnly(): void {
        this.castedQine().readOnly = true;
        this.styleAsReadOnly();
    }

    /** Restores native date editing and applies editable styling. */
    public override turnEditable(): void {
        this.castedQine().readOnly = false;
        this.styleAsEditable();
    }

    /** Reports whether the native input is editable. */
    public override isEditable(): boolean {
        return !this.castedQine().readOnly;
    }

    /**
     * Parses the native input value into a `Date`.
     * An empty input is represented as `null`.
     */
    protected override _getData(): Date | null {
        if (!this.castedQine().value) {
            return null;
        }
        return new Date(this.castedQine().value);
    }

    /**
     * Writes a date to the native input.
     * Null-like values clear it; otherwise the implementation uses `Date.toString()`.
     */
    protected override _setData(data: Date | null) {
        if (data == null || data == undefined) {
            this.castedQine().value = "";
        }
        else {
            this.castedQine().value = data.toString();
        }
    }

    /** Applies CSS styles and returns this control for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinDate {
        super.styled(styles);
        return this;
    }
}

/** Construction options for a date editor. */
export type QinDateSet = {
    initial?: Date;
    readOnly?: boolean;
};
