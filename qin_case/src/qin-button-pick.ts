import { QinActionableStyles, QinSkin, QinStylesPicker } from "qin_soul";
import { QinBase } from "./qin-base";
import { QinButtonSet } from "./qin-button";
import { QinIcon } from "./qin-icon";
import { QinLabel } from "./qin-label";

/** Button group that presents and tracks a selection of choices. */
export class QinButtonPick extends QinBase {
    private _qinIcon: QinIcon = null;
    private _qinLabel: QinLabel = null;
    private _styles: QinActionableStyles;
    private _picked: boolean = false;

    /**
     * Creates a pickable button.
     * @param options Icon and label components to install into the button.
     * @param isQindred Optional name prefix used to derive the component ID.
     */
    public constructor(options?: QinButtonSet, isQindred?: string) {
        super(
            (isQindred ? isQindred + "_" : "") + "button-pick",
            document.createElement("button")
        );
        this._styles = {
            ColorForeground: QinStylesPicker.ColorPickerForeground,
            ColorAccentAct: QinStylesPicker.ColorPickerAccentAct,
            ColorInactiveAct: QinStylesPicker.ColorUnPickedInactiveAct,
            ColorActiveAct: QinStylesPicker.ColorUnPickedActiveAct,
        };
        styles.applyOnButton(this.qinedHTML, this._styles);
        if (options?.icon) {
            this._qinIcon = options.icon;
            this._qinIcon.install(this);
        }
        if (options?.label) {
            this._qinLabel = options.label;
            this._qinLabel.install(this);
        }
    }

    /**
     * Returns the underlying native button element.
     * @remarks This cast is useful for DOM APIs that are not exposed by QinBase.
     */
    public override castedQine(): HTMLButtonElement {
        return this.qinedHTML as HTMLButtonElement;
    }

    /**
     * Applies CSS declarations and returns this instance for fluent chaining.
     * @param styles CSS declarations to merge onto the button.
     */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinButtonPick {
        super.styled(styles);
        return this;
    }

    /** Gets the icon component installed by the constructor, or null when none was supplied. */
    public get qinIcon(): QinIcon {
        return this._qinIcon;
    }

    /** Gets the label component installed by the constructor, or null when none was supplied. */
    public get qinLabel(): QinLabel {
        return this._qinLabel;
    }

    /** Toggles the picked state and refreshes active/inactive colors. */
    public toggle() {
        this._picked = !this._picked;
        this.updateStyles();
    }

    /** Marks the button as picked and refreshes its visual state. */
    public pick() {
        this._picked = true;
        this.updateStyles();
    }

    /** Marks the button as unpicked and refreshes its visual state. */
    public unPick() {
        this._picked = false;
        this.updateStyles();
    }

    private updateStyles() {
        this._styles.ColorInactiveAct = this._picked
            ? QinStylesPicker.ColorPickedInactiveAct
            : QinStylesPicker.ColorUnPickedInactiveAct;
        this._styles.ColorActiveAct = this._picked
            ? QinStylesPicker.ColorPickedActiveAct
            : QinStylesPicker.ColorUnPickedActiveAct;
        if (this.hasFocus()) {
            this.qinedHTML.style.backgroundColor = this._styles.ColorActiveAct;
        } else {
            this.qinedHTML.style.backgroundColor = this._styles.ColorInactiveAct;
        }
    }

    /** Reports whether the button is currently picked. */
    public isPicked(): boolean {
        return this._picked;
    }

    /** Displays the button contents in a left-to-right flex row. */
    public putAsRow() {
        this.styleAsFlexDirectionRow();
    }

    /** Displays the button contents in a right-to-left flex row. */
    public putAsRowReverse() {
        this.styleAsFlexDirectionRowReverse();
    }

    /** Displays the button contents in a top-to-bottom flex column. */
    public putAsColumn() {
        this.styleAsFlexDirectionColumn();
    }

    /** Displays the button contents in a bottom-to-top flex column. */
    public putAsColumnReverse() {
        this.styleAsFlexDirectionColumnReverse();
    }
}

const styles = {
    applyOnButton: (el: HTMLElement, styles: QinActionableStyles) => {
        QinSkin.styleAsActionable(el, styles);
        el.style.display = "flex";
        el.style.flexDirection = "row";
        el.style.alignItems = "center";
        el.style.justifyContent = "center";
    },
};
