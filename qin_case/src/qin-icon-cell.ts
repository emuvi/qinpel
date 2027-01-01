import { QinSkin } from "qin_soul";
import { QinIcon } from "./qin-icon";
import { QinPanel } from "./qin-panel";

/** Panel that presents an icon next to associated content. */
export class QinIconCell extends QinPanel {
    
    private _icon: QinIcon;
    private _selected = false;

    /**
     * Creates a padded icon panel sized from the icon's width.
     * @param icon Icon component to install.
     * @param isQindred Optional name prefix used to derive the component ID.
     * @remarks Border radius and padding are derived from one tenth of the icon width.
     */
    public constructor(icon: QinIcon, isQindred?: string) {
        super(null, (isQindred ? isQindred + "_" : "") + "icon-cell");
        let border = Math.round(icon.dimension.width / 10);
        let padding = border * 2;
        this.styleAsBorderRadius(border);
        this.styleAsPadding(padding);
        this._icon = icon;
        this._icon.install(this);
    }

    /** Gets the icon component rendered by this cell. */
    public get icon(): QinIcon {
        return this._icon;
    }

    /** Reports whether this cell is marked selected. */
    public get selected(): boolean {
        return this._selected;
    }

    /** Marks or clears selection and updates the panel background accordingly. */
    public set selected(value: boolean) {
        this._selected = value;
        if (this._selected) {
            this.qinedHTML.style.backgroundColor = QinSkin.styles.ColorSelected;
        } else {
            this.qinedHTML.style.backgroundColor = "initial";
        }
    }

    /** Applies CSS declarations and returns this instance for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinIconCell {
        super.styled(styles);
        return this;
    }
}
