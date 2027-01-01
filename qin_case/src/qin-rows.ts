import { QinBase } from "./qin-base";
import { QinColumn } from "./qin-column";
import { QinPanel, QinPanelSet } from "./qin-panel";

/**
 * Vertical layout that represents its direct content as reusable QinPanel rows.
 *
 * `rows` seeds the row list, `size` expands it by creating empty rows, `put`
 * appends to the last row, and `putOn` fills gaps through that last-row behavior.
 */
export class QinRows extends QinColumn {
    /** Ordered panels currently mounted as the rows of this component. */
    private _panelList: QinPanel[];

    /**
     * Creates a rows column and optionally seeds or expands its row list.
     * @param options Existing panels and/or the minimum number of rows.
     * @param isQindred Optional style-key namespace prepended to `rows`.
     */
    public constructor(options?: QinRowsSet & QinPanelSet, isQindred?: string) {
        super(options, (isQindred ? isQindred + "_" : "") + "rows");
        if (options?.rows) {
            this._panelList = options.rows;
        } else {
            this._panelList = [];
        }
        if (options?.size) {
            while (this._panelList.length < options.size) {
                this.newRow();
            }
        }
    }

    /**
     * Creates, installs, registers, and returns a new trailing row.
     */
    public newRow(): QinPanel {
        let row = new QinPanel();
        row.install(this);
        this._panelList.push(row);
        return row;
    }

    /**
     * Installs an existing panel as a trailing row.
     * @param row Panel to mount and register.
     * @returns This rows component for fluent chaining.
     */
    public putRow(row: QinPanel): QinRows {
        row.install(this);
        this._panelList.push(row);
        return this;
    }

    /**
     * Removes a row by zero-based index; out-of-range indices are ignored.
     * @param row Zero-based row index.
     * @returns This rows component for fluent chaining.
     */
    public delRow(row: number): QinRows {
        if (row < 0 || row >= this._panelList.length) {
            return this;
        }
        let panel = this._panelList[row];
        panel.unInstall();
        this._panelList.splice(row, 1);
        return this;
    }

    /** Removes every row, starting from the end so state stays consistent. */
    public clearRows(): QinRows {
        while (this._panelList.length > 0) {
            this.delRow(this._panelList.length - 1);
        }
        return this;
    }

    /**
     * Returns the final row, creating a first row automatically when empty.
     */
    public lastRow(): QinPanel {
        if (this._panelList.length === 0) {
            return this.newRow();
        }
        return this._panelList[this._panelList.length - 1];
    }

    /**
     * Adds an item to a row, creating enough trailing rows to reach the index.
     * @param row Zero-based destination row.
     * @param item Component to install in that row.
     * @returns This rows component for fluent chaining.
     */
    public putOn(row: number, item: QinBase): QinRows {
        while (row >= this._panelList.length) {
            this.newRow();
        }
        this._panelList[row].put(item);
        return this;
    }

    /**
     * Appends an item to the last row, creating that row when necessary.
     * @param item Component to install.
     * @returns This rows component for fluent chaining.
     */
    public override put(item: QinBase): QinRows {
        item.install(this.lastRow());
        return this;
    }

    /**
     * Applies CSS declarations and preserves fluent QinRows chaining.
     * @param styles CSS properties to merge onto the root element.
     */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinRows {
        super.styled(styles);
        return this;
    }
}

export type QinRowsSet = {
    /** Existing panels to use as the initial ordered rows. */
    rows?: QinPanel[];
    /** Minimum number of rows; additional rows are created from empty panels. */
    size?: number;
};
