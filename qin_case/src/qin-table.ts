import { QinScroll } from "./qin-scroll";
import { Qine } from "./qin-tools";

/**
 * Scrollable table component with configurable headers, rows, selection,
 * scrolling, and main/midi/menu actions.
 */
export class QinTable extends QinScroll {
    private _elTable = document.createElement("table");
    private _elTHead = document.createElement("thead");
    private _elTHeadRow = document.createElement("tr");
    private _elTBody = document.createElement("tbody");
    private _linesSize = 0;

    private _onLineMainAct: Array<QinTableOnLineAct> = null;
    private _onLineMidiAct: Array<QinTableOnLineAct> = null;
    private _onLineMenuAct: Array<QinTableOnLineAct> = null;
    private _onColumnMainAct: Array<QinTableOnColumnAct> = null;
    private _onColumnMidiAct: Array<QinTableOnColumnAct> = null;
    private _onColumnMenuAct: Array<QinTableOnColumnAct> = null;

    private _singleSelection: boolean;

    /**
     * Creates a block-level scrollable table.
     *
     * Head and initial lines are installed only when present; `singleSelection`
     * defaults to false. The optional `isQindred` prefix namespaces the
     * generated component identifier.
     */
    public constructor(options?: QinTableSet, isQindred?: string) {
        super(null, (isQindred ? isQindred + "_" : "") + "table");
        this.styled({ display: "block" });
        this.qinedHTML.appendChild(this._elTable);
        this._elTable.appendChild(this._elTHead);
        this._elTHead.appendChild(this._elTHeadRow);
        this._elTable.appendChild(this._elTBody);
        styles.applyOnTable(this._elTable);
        styles.applyOnHead(this._elTHead);
        styles.applyOnHeadRow(this._elTHeadRow);
        styles.applyOnBody(this._elTBody);
        if (options) {
            if (options.head) {
                this.setHead(options.head);
            }
            if (options.lines) {
                this.setLines(options.lines);
            }
        }
        this._singleSelection = options?.singleSelection ?? false;
    }

    /** Returns this scroll component's outer HTML element. */
    public override castedQine(): HTMLDivElement {
        return this.qinedHTML as HTMLDivElement;
    }

    /** Applies CSS styles and preserves fluent QinTable chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinTable {
        super.styled(styles);
        return this;
    }

    /** Returns all body rows as text cells, in DOM row order. */
    public getLines(): string[][] {
        let result = [];
        this._elTBody.querySelectorAll("tr").forEach((tr) => {
            result.push(this.getColumnsValues(tr));
        });
        return result;
    }

    /** Returns the number of body rows currently in the table. */
    public getLinesSize(): number {
        return this._elTBody.querySelectorAll("tr").length;
    }

    /** Returns one body row as text, or `null` when the index is outside the table. */
    public getLine(row: number): string[] {
        let lines = this._elTBody.querySelectorAll("tr");
        if (row < lines.length) {
            return this.getColumnsValues(lines[row]);
        }
        return null;
    }

    private getColumnsValues(tr: HTMLTableRowElement): string[] {
        let result = [];
        tr.querySelectorAll("td").forEach((td) => {
            result.push(td.innerText);
        });
        return result;
    }

    /** Replaces every header cell and resets the header DOM. */
    public setHead(head: string[]): void {
        this._elTHeadRow.innerHTML = "";
        for (const cell of head) {
            let th = document.createElement("th");
            th.innerText = cell;
            styles.applyOnHeadCol(th);
            this._elTHeadRow.appendChild(th);
        }
    }

    /** Reads the current header labels in column order. */
    public getHead(): string[] {
        let result = [];
        this._elTHeadRow.querySelectorAll("th").forEach((th) => {
            result.push(th.innerText);
        });
        return result;
    }

    /** Appends one header label. */
    public addHead(head: string): void {
        let th = document.createElement("th");
        th.innerText = head;
        styles.applyOnHeadCol(th);
        this._elTHeadRow.appendChild(th);
    }

    /**
     * Replaces all body rows.
     *
     * Existing rows are deleted first, then each input array is converted to
     * a row through `addLine`.
     */
    public setLines(lines: string[][]): void {
        this.delLines();
        for (const line of lines) {
            this.addLine(line);
        }
    }

    /**
     * Replaces values in an existing row.
     *
     * Only the supplied leading columns are updated; extra values beyond the
     * current number of cells are ignored.
     */
    public setLine(row: number, values: string[]) {
        let lines = this._elTBody.querySelectorAll("tr");
        let rowElement = lines[row];
        let columns = rowElement.querySelectorAll("td");
        for (let i = 0; i < values.length; i++) {
            columns[i].innerText = values[i];
        }
    }

    /**
     * Appends a row.
     *
     * Falsy cells become empty strings, and other values are converted with
     * `toString`. Attached row/cell action lists receive live, zero-based
     * row/column coordinates.
     */
    public addLine(line: any[]): void {
        const tr = document.createElement("tr");
        if (this._linesSize % 2 === 0) {
            styles.applyOnBodyRow(tr);
        } else {
            styles.applyOnBodyRowOdd(tr);
        }
        const row = this._elTBody.children.length;
        if (this._onLineMainAct) {
            tr.style.cursor = "pointer";
            Qine.qinpel.ours.soul.arms.addActionMain(tr, (_) => {
                this._onLineMainAct.forEach((act) => {
                    act(row, this.getColumnsValues(tr));
                });
            });
        }
        if (this._onLineMidiAct) {
            tr.style.cursor = "pointer";
            Qine.qinpel.ours.soul.arms.addActionMidi(tr, (_) => {
                this._onLineMidiAct.forEach((act) => {
                    act(row, this.getColumnsValues(tr));
                });
            });
        }
        if (this._onLineMenuAct) {
            tr.style.cursor = "pointer";
            Qine.qinpel.ours.soul.arms.addActionMenu(tr, (_) => {
                this._onLineMenuAct.forEach((act) => {
                    act(row, this.getColumnsValues(tr));
                });
            });
        }
        let column = 0;
        for (const cell of line) {
            const td = document.createElement("td");
            td.innerText = cell ? cell.toString() : "";
            styles.applyOnBodyCol(td);
            if (this._onColumnMainAct) {
                td.style.cursor = "pointer";
                Qine.qinpel.ours.soul.arms.addActionMain(td, (_) => {
                    this._onColumnMainAct.forEach((act) => {
                        act(row, column, td.innerText);
                    });
                });
            }
            if (this._onColumnMidiAct) {
                td.style.cursor = "pointer";
                Qine.qinpel.ours.soul.arms.addActionMidi(td, (_) => {
                    this._onColumnMidiAct.forEach((act) => {
                        act(row, column, td.innerText);
                    });
                });
            }
            if (this._onColumnMenuAct) {
                td.style.cursor = "pointer";
                Qine.qinpel.ours.soul.arms.addActionMenu(td, (_) => {
                    this._onColumnMenuAct.forEach((act) => {
                        act(row, column, td.innerText);
                    });
                });
            }
            tr.appendChild(td);
            column++;
        }
        this._elTBody.appendChild(tr);
        this._linesSize++;
    }

    /** Removes all body rows and resets row-number parity. */
    public delLines() {
        this._elTBody.innerHTML = "";
        this._linesSize = 0;
    }

    /** Removes the row at the given DOM index. */
    public delLine(row: number) {
        let lines = this._elTBody.querySelectorAll("tr");
        this._elTBody.removeChild(lines[row]);
    }

    /** Selects a row, clearing all selections first in single-selection mode. */
    public select(row: number) {
        if (this._singleSelection) {
            this.unselectAll();
        }
        let lines = this._elTBody.querySelectorAll("tr");
        if (row < lines.length) {
            lines[row].querySelectorAll("td").forEach((td) => {
                td.style.backgroundColor = "#3333ff33";
            });
        }
    }

    /** Clears the visual selection of one row. */
    public unselect(row: number) {
        let lines = this._elTBody.querySelectorAll("tr");
        if (row < lines.length) {
            lines[row].querySelectorAll("td").forEach((td) => {
                td.style.backgroundColor = "#ffffff00";
            });
        }
    }

    /** Clears visual selection for every row. */
    public unselectAll() {
        let lines = this._elTBody.querySelectorAll("tr");
        lines.forEach((tr) => {
            tr.querySelectorAll("td").forEach((td) => {
                td.style.backgroundColor = "#ffffff00";
            });
        });
    }

    /**
     * Scrolls the row into view only when it is outside the visible scroll area.
     *
     * Tables without scrolling always report their rows as visible.
     */
    public scrollTo(row: number) {
        let index = 0;
        this._elTBody.querySelectorAll("tr").forEach((tr) => {
            if (index === row) {
                if (!this.isRowVisible(tr)) {
                    tr.scrollIntoView();
                }
            }
            index++;
        });
    }

    private isRowVisible(element: HTMLTableRowElement): boolean {
        if (this.hasScroll()) {
            if (element.offsetTop < this.scrollTop) {
                return false;
            }
            if (
                element.offsetTop + element.offsetHeight >
                this.scrollTop + this.qinedHTML.clientHeight
            ) {
                return false;
            }
        }
        return true;
    }

    /** Registers a main-button callback for whole-row activation. */
    public addOnLineMainAct(act: QinTableOnLineAct): void {
        if (!this._onLineMainAct) {
            this._onLineMainAct = [];
        }
        this._onLineMainAct.push(act);
    }

    /** Removes one previously registered whole-row main-button callback. */
    public delOnLineMainAct(act: QinTableOnLineAct): void {
        if (this._onLineMainAct) {
            const index = this._onLineMainAct.indexOf(act);
            if (index > -1) {
                this._onLineMainAct.splice(index, 1);
            }
        }
    }

    /** Registers a middle-button callback for whole-row activation. */
    public addOnLineMidiAct(act: QinTableOnLineAct): void {
        if (!this._onLineMidiAct) {
            this._onLineMidiAct = [];
        }
        this._onLineMidiAct.push(act);
    }

    /** Removes one previously registered whole-row middle-button callback. */
    public delOnLineMidiAct(act: QinTableOnLineAct): void {
        if (this._onLineMidiAct) {
            const index = this._onLineMidiAct.indexOf(act);
            if (index > -1) {
                this._onLineMidiAct.splice(index, 1);
            }
        }
    }

    /** Registers a menu-button callback for whole-row activation. */
    public addOnLineMenuAct(act: QinTableOnLineAct): void {
        if (!this._onLineMenuAct) {
            this._onLineMenuAct = [];
        }
        this._onLineMenuAct.push(act);
    }

    /** Removes one previously registered whole-row menu-button callback. */
    public delOnLineMenuAct(act: QinTableOnLineAct): void {
        if (this._onLineMenuAct) {
            const index = this._onLineMenuAct.indexOf(act);
            if (index > -1) {
                this._onLineMenuAct.splice(index, 1);
            }
        }
    }

    /** Registers a main-button callback for individual-cell activation. */
    public addOnColumnMainAct(act: QinTableOnColumnAct): void {
        if (!this._onColumnMainAct) {
            this._onColumnMainAct = [];
        }
        this._onColumnMainAct.push(act);
    }

    /** Removes one previously registered cell main-button callback. */
    public delOnColumnMainAct(act: QinTableOnColumnAct): void {
        if (this._onColumnMainAct) {
            const index = this._onColumnMainAct.indexOf(act);
            if (index > -1) {
                this._onColumnMainAct.splice(index, 1);
            }
        }
    }

    /** Registers a middle-button callback for individual-cell activation. */
    public addOnColumnMidiAct(act: QinTableOnColumnAct): void {
        if (!this._onColumnMidiAct) {
            this._onColumnMidiAct = [];
        }
        this._onColumnMidiAct.push(act);
    }

    /** Removes one previously registered cell middle-button callback. */
    public delOnColumnMidiAct(act: QinTableOnColumnAct): void {
        if (this._onColumnMidiAct) {
            const index = this._onColumnMidiAct.indexOf(act);
            if (index > -1) {
                this._onColumnMidiAct.splice(index, 1);
            }
        }
    }

    /** Registers a menu-button callback for individual-cell activation. */
    public addOnColumnMenuAct(act: QinTableOnColumnAct): void {
        if (!this._onColumnMenuAct) {
            this._onColumnMenuAct = [];
        }
        this._onColumnMenuAct.push(act);
    }

    /** Removes one previously registered cell menu-button callback. */
    public delOnColumnMenuAct(act: QinTableOnColumnAct): void {
        if (this._onColumnMenuAct) {
            const index = this._onColumnMenuAct.indexOf(act);
            if (index > -1) {
                this._onColumnMenuAct.splice(index, 1);
            }
        }
    }
}

/**
 * Initial table content and selection behavior.
 *
 * `head` supplies header labels, `lines` supplies initial body rows, and
 * `singleSelection` makes `select` clear prior row selections first.
 */
export type QinTableSet = {
    head?: string[];
    lines?: string[][];
    singleSelection?: boolean;
};

/**
 * Callback for an action triggered on a table row.
 *
 * `row` is the live DOM row index and `values` is a snapshot of the row's
 * text cells at callback time.
 */
export type QinTableOnLineAct = (row: number, values: string[]) => void;
/**
 * Callback for an action triggered on a table cell.
 *
 * `row` and `column` are zero-based DOM indexes; `value` is the cell's text.
 */
export type QinTableOnColumnAct = (row: number, column: number, value: string) => void;

const styles = {
    applyOnTable: (el: HTMLElement) => {
        el.style.margin = "0px";
        el.style.padding = "0px";
        el.style.border = "1px solid #9e9e9e";
    },
    applyOnHead: (el: HTMLElement) => {
        el.style.margin = "0px";
        el.style.padding = "0px";
    },
    applyOnHeadRow: (el: HTMLElement) => {
        el.style.margin = "0px";
        el.style.padding = "0px";
        el.style.backgroundColor = "#56cd6436";
    },
    applyOnHeadCol: (el: HTMLElement) => {
        el.style.margin = "0px";
        el.style.padding = "5px";
        el.style.borderRight = "1px solid #5e5e5e";
        el.style.borderBottom = "2px solid #5e5e5e";
    },
    applyOnBody: (el: HTMLElement) => {
        el.style.margin = "0px";
        el.style.padding = "0px";
    },
    applyOnBodyRow: (el: HTMLElement) => {
        el.style.margin = "0px";
        el.style.padding = "0px";
        el.style.backgroundColor = "#ba56cd1f";
        el.addEventListener("mouseenter", () => {
            el.style.backgroundColor = "#cd566436";
        });
        el.addEventListener("mouseleave", () => {
            el.style.backgroundColor = "#ba56cd1f";
        });
    },
    applyOnBodyRowOdd: (el: HTMLElement) => {
        el.style.margin = "0px";
        el.style.padding = "0px";
        el.style.backgroundColor = "#cda9561f";
        el.addEventListener("mouseenter", () => {
            el.style.backgroundColor = "#cd566436";
        });
        el.addEventListener("mouseleave", () => {
            el.style.backgroundColor = "#cda9561f";
        });
    },
    applyOnBodyCol: (el: HTMLElement) => {
        el.style.margin = "0px";
        el.style.padding = "5px";
        el.style.borderRight = "1px solid #5e5e5e";
        el.style.borderBottom = "2px solid #5e5e5e";
        el.style.backgroundColor = "#ffffff00";
    },
};
