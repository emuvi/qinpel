import { QinBase, QinColumn, QinLine, QinScroll, QinTabs } from "qin_case";
import { AdField } from "./ad-field";
import { AdRegister } from "./ad-register";

/**
 * Scrollable register editor that arranges field controls into optional tabs
 * and lines, and provides a separate line for caller-supplied actions.
 */
export class AdRegEditor extends QinScroll {
    private _reg: AdRegister;
    private _body = new QinColumn();

    private _tabs: QinTabs = null;
    private _column: QinColumn = null;
    private _line: QinLine = null;

    private _acts: QinLine = null;

    /** Creates the scrollable editor body. */
    public constructor(register: AdRegister) {
        super();
        this._reg = register;
        this._body.install(this);
        this._body.styled({ display: "block" });
    }

    /** Starts a titled tab and a fresh line within that tab. */
    public addTab(title: string) {
        if (this._tabs == null) {
            this._tabs = new QinTabs();
            this._tabs.install(this._body);
            this._tabs.styleAsMarginTop(3);
        }
        this._column = new QinColumn();
        this._tabs.addTab({ title, viewer: this._column });
        this._line = new QinLine();
        this._line.install(this._column);
    }

    /** Starts a new field line, creating an untabbed column if needed. */
    public addLine() {
        if (this._column == null) {
            this._column = new QinColumn();
            this._column.install(this._body);
        }
        this._line = new QinLine();
        this._line.install(this._column);
    }

    /** Adds a field to the current line, creating one on first use. */
    public addField(field: AdField) {
        if (this._line == null) {
            this.addLine();
        }
        field.install(this._line);
    }

    /** Adds a custom control to the editor's action row. */
    public addAct(kindred: QinBase) {
        if (this._acts == null) {
            this._acts = new QinLine();
            this._acts.install(this._body);
        }
        kindred.install(this._acts);
    }
}
