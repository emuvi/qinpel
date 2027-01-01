import { QinFoot } from "qin_soul";
import { QinEdit } from "./qin-edit";

/**
 * Shared number-input behavior for QinCase numeric components.
 *
 * Subclasses select a Qinpel numeric `Nature`; this base class owns the native
 * input, QinFoot conversion, focus-out normalization, read-only state, and
 * the fixed 90-pixel input width.
 */
export abstract class QinEditNumber extends QinEdit<number> {
    
    /**
     * Creates an HTML number input for a numeric subclass.
     * @param options Initial value, read-only state, and precision specifications.
     * @param isQindred Optional name prefix used to build the editor identity.
     *
     * A focus-out event re-applies `_setData` using `_getData`, allowing QinFoot
     * conversion to normalize the native string representation.
     */
    public constructor(options?: QinNumberSet, isQindred?: string) {
        super(options?.specs, (isQindred ? isQindred + "_" : "") + "number", document.createElement("input"));
        this.castedQine().type = "number";
        this.castedQine().style.width = "90px";
        this.castedQine().addEventListener("focusout", () => {
            this._setData(this._getData());
        });
        if (options?.readOnly) {
            this.turnReadOnly();
        }
        if (options?.initial) {
            this._setData(options.initial);
        }
    }

    /** Returns the underlying HTML number input. */
    public override castedQine(): HTMLInputElement {
        return this.qinedHTML as HTMLInputElement;
    }

    /** Returns the number input as the native element monitored for changes. */
    public override mayChange(): HTMLElement[] {
        return [this.qinedHTML];
    }

    /** Makes the number input non-editable and applies read-only styling. */
    public override turnReadOnly(): void {
        this.castedQine().readOnly = true;
        this.styleAsReadOnly();
    }

    /** Restores native number editing and applies editable styling. */
    public override turnEditable(): void {
        this.castedQine().readOnly = false;
        this.styleAsEditable();
    }

    /** Reports whether the native input is editable. */
    public override isEditable(): boolean {
        return !this.castedQine().readOnly;
    }

    /**
     * Reads and converts the native input string using the subclass nature and
     * optional precision specifications.
     */
    protected override _getData(): number {
        return QinFoot.getValued(this.getNature(), this.castedQine().value, this.specs);
    }

    /** Writes a number to the input, or clears the input for null-like values. */
    protected override _setData(data: number) {
        if (data == null || data == undefined) {
            this.castedQine().value = "";
        } else {
            this.castedQine().value = data.toString();
        }
    }

    /** Applies CSS styles and returns this control for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinEditNumber {
        super.styled(styles);
        return this;
    }
}

/**
 * Construction options shared by QinCase number edit controls.
 * `precision` is forwarded to QinFoot for value conversion and formatting.
 */
export type QinNumberSet = {
    initial?: number;
    readOnly?: boolean;
    specs?: {
        precision?: number;
    }
};
