import { Nature } from "qin_soul";
import { QinAsset } from "./qin-assets";
import { QinEdit } from "./qin-edit";
import { QinIcon } from "./qin-icon";
import { QinIconCell } from "./qin-icon-cell";
import { QinLine } from "./qin-line";

/** Editor that presents Qindesk assets for icon selection. */
export class QinIconPick extends QinEdit<QinAsset> {
    
    private _readOnly = false;

    /**
     * Creates an icon-only selection editor.
     * @param options Initial asset, icon or cell collections, and read-only state.
     * @param isQindred Optional name prefix used to derive the component ID.
     */
    public constructor(options?: QinIconPickSet, isQindred?: string) {
        super(undefined, (isQindred ? isQindred + "_" : "") + "icon-pick", new QinLine());
        if (options?.icons) {
            for (const icon of options.icons) {
                this.addIcon(icon);
            }
        }
        if (options?.cells) {
            for (const cell of options.cells) {
                this.addCell(cell);
            }
        }
        if (options?.readOnly) {
            this.turnReadOnly();
        }
        if (options?.initial) {
            this._setData(options?.initial);
        }
    }

    /** Returns the QinLine wrapper used to host icon cells. */
    public override castedQine(): QinLine {
        return this.qinedBase as QinLine;
    }

    /** Declares that this control stores character-like asset data. */
    public override getNature(): Nature {
        return Nature.Chars;
    }

    /** This control changes only through its icon-cell actions. */
    public override mayChange(): HTMLElement[] {
        return [];
    }

    /** Applies read-only styling and prevents cell selection changes. */
    public override turnReadOnly(): void {
        this._readOnly = true;
        this.styleAsReadOnly();
    }

    /** Applies editable styling and permits cell selection changes. */
    public override turnEditable(): void {
        this._readOnly = false;
        this.styleAsEditable();
    }

    /** Reports whether icon selection is currently enabled. */
    public override isEditable(): boolean {
        return !this._readOnly;
    }

    protected override _getData(): QinAsset {
        for (let child of this.baseChildren) {
            if (child instanceof QinIconCell) {
                if (child.selected) {
                    return child.icon.asset;
                }
            }
        }
        return null;
    }

    protected override _setData(asset: QinAsset) {
        for (const child of this.qinedBase.baseChildren) {
            if (child instanceof QinIconCell) {
                if (child.icon.asset == asset) {
                    child.selected = true;
                } else {
                    child.selected = false;
                }
            }
        }
    }

    /** Creates a fresh QinIconCell and adds it to the selection line. */
    public addIcon(icon: QinIcon) {
        this.addCell(new QinIconCell(icon));
    }

    /**
     * Installs an existing icon cell and wires it to the single-selection behavior.
     * @remarks Clicking a cell replaces the selected state rather than toggling the current selection.
     */
    public addCell(cell: QinIconCell) {
        cell.addActionMain(_ => {
            if (this.isEditable()) {
                this._setData(cell.icon.asset);
            }
        });
        cell.install(this.qinedBase);
    }

    /** Applies CSS declarations and returns this instance for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinIconPick {
        super.styled(styles);
        return this;
    }
}

/** Constructor options for QinIconPick. */
export type QinIconPickSet = {
    initial?: QinAsset;
    icons?: QinIcon[];
    cells?: QinIconCell[];
    readOnly?: boolean;
};
