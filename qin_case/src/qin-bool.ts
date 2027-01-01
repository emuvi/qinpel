import { Nature } from "qin_soul";
import { QinAsset } from "./qin-assets";
import { QinEdit } from "./qin-edit";
import { QinIcon } from "./qin-icon";

/**
 * Boolean editor backed by a styled, checkbox-like QinIcon inside a div.
 *
 * The boolean state is independent of native checkbox or input state: `_value`
 * owns the current state and the icon is switched between checked and unchecked
 * assets whenever that state changes.
 */
export class QinBool extends QinEdit<boolean> {
    
    /** Icon renderer that visually represents the two boolean states. */
    private _icon = new QinIcon(QinAsset.FaceCheckRadio);
    /** Internal typed boolean value. */
    private _value = false;
    /** Separate read-only flag because this control does not use a native input. */
    private _readOnly = false;

    /**
     * Creates a boolean editor and installs its main toggle action.
     * @param options Initial state and read-only state.
     * @param isQindred Optional name prefix used to build the editor identity.
     */
    public constructor(options?: QinBooleanSet, isQindred?: string) {
        super(undefined, (isQindred ? isQindred + "_" : "") + "boolean", document.createElement("div"));
        if (options?.initial) {
            this._setData(options.initial);
        }
        if (options?.readOnly) {
            this.turnReadOnly();
        }
        this.addActionMain((_) => this.toggle());
        this._icon.install(this);
    }

    /** Returns the underlying div used as this control's DOM representation. */
    public override castedQine(): HTMLDivElement {
        return this.qinedHTML as HTMLDivElement;
    }

    /** Reports the Qinpel boolean value nature. */
    public override getNature(): Nature {
        return Nature.Bool;
    }

    /**
     * There is no separate native control whose change event can be monitored;
     * toggle actions handle changes directly.
     */
    public override mayChange(): HTMLElement[] {
        return [];
    }

    /** Applies read-only styling and prevents toggle interactions through the flag state. */
    public override turnReadOnly(): void {
        this._readOnly = true;
        this.styleAsReadOnly();
    }

    /** Restores editable styling and interactive state. */
    public override turnEditable(): void {
        this._readOnly = false;
        this.styleAsEditable();
    }

    /** Reports whether the control is currently in editable state. */
    public override isEditable(): boolean {
        return !this._readOnly;
    }

    /** Reads the internally maintained boolean state. */
    protected override _getData(): boolean {
        return this._value;
    }

    /** Updates the internal state and immediately refreshes the icon asset. */
    protected override _setData(data: boolean) {
        this._value = data;
        this.updateIcon();
    }

    /** Synchronizes the icon asset with the current boolean state. */
    private updateIcon() {
        if (this._value) {
            this._icon.asset = QinAsset.FaceCheckedRadio;
        } else {
            this._icon.asset = QinAsset.FaceCheckRadio;
        }
    }

    /**
     * Reverses the current value through the base `value` setter.
     * The setter therefore performs the normal changed-waiter notification.
     */
    public toggle() {
        this.value = !this.value;
    }

    /**
     * Applies CSS styles and returns this control for fluent chaining.
     * @param styles CSS properties to merge onto the control.
     */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinBool {
        super.styled(styles);
        return this;
    }
}

/**
 * Construction options for a boolean editor.
 * `initial` supplies the starting state and `readOnly` starts it in locked state.
 */
export type QinBooleanSet = {
    initial?: boolean;
    readOnly?: boolean;
};
