import { QinSkin } from "qin_soul";
import { QinBase } from "./qin-base";
import { QinIcon } from "./qin-icon";
import { QinLabel } from "./qin-label";

/** Action button that may contain an icon and label. */
export class QinButton extends QinBase {
    
    private _qinIcon: QinIcon = null;
    private _qinLabel: QinLabel = null;

    /**
     * Creates an action button.
     * @param options Optional icon and label components to install.
     * @param isQindred Optional name prefix used to derive the component ID.
     */
    public constructor(options?: QinButtonSet, isQindred?: string) {
        super((isQindred ? isQindred + "_" : "") + "button", document.createElement("button"));
        styles.applyOnButton(this.qinedHTML);
        if (options?.icon) {
            this._qinIcon = options.icon;
            this._qinIcon.install(this);
        }
        if (options?.label) {
            this._qinLabel = options.label;
            this._qinLabel.install(this);
        }
    }

    /** Returns the underlying native button element. */
    public override castedQine(): HTMLButtonElement {
        return this.qinedHTML as HTMLButtonElement;
    }

    /** Gets the installed icon component, or null when none was supplied. */
    public get qinIcon(): QinIcon {
        return this._qinIcon;
    }

    /** Gets the installed label component, or null when none was supplied. */
    public get qinLabel(): QinLabel {
        return this._qinLabel;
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

    /** Applies CSS declarations and returns this instance for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinButton {
        super.styled(styles);
        return this;
    }
    
}

/** Configures the optional icon and label children of a QinButton. */
export type QinButtonSet = {
    icon?: QinIcon;
    label?: QinLabel;
};

const styles = {
    applyOnButton: (el: HTMLElement) => {
        QinSkin.styleAsActionable(el);
        el.style.display = "inline-flex";
        el.style.flexDirection = "row";
        el.style.alignItems = "center";
        el.style.justifyContent = "center";
    },
};
