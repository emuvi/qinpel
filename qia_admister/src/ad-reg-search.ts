import { QinAsset, QinBase, QinButton, QinColumn, QinCombo, QinComboItem, QinIcon, QinLine, QinScroll, QinChars } from "qin_case";
import { AdField } from "./ad-field";
import { AdRegister } from "./ad-register";
import { Filter, FilterLikes, FilterSeems, FilterTies } from "qin_soul";

/**
 * Search form that builds optional registry filters from user-editable clauses.
 *
 * At least one clause is retained. The most recently chosen field is persisted
 * per register identifier and preselected in newly created clauses.
 */
export class AdRegSearch extends QinScroll {
    private _reg: AdRegister;
    private _lines = new QinColumn();
    private _clauses = new Array<SearchClause>();

    public idSelected: string;
    public lastSelected: string;

    /** Creates the initial empty clause and restores the last selected field. */
    public constructor(register: AdRegister) {
        super();
        this._reg = register;
        this.idSelected = register.identifier + "-LastSearchSelected";
        this.lastSelected = this.qinpel.window.loadConfig(this.idSelected);
        this._lines.install(this);
        const first = new SearchClause(this);
        this._clauses.push(first);
        first.install(this._lines);
    }

    /** Register whose model supplies the searchable fields. */
    public get reg(): AdRegister {
        return this._reg;
    }

    /** Makes a field available in every clause and selects it when it was last used. */
    public addField(field: AdField) {
        this._clauses.forEach((clause) => {
            clause.addField({
                title: field.title,
                value: field.name,
                selected: field.name === this.lastSelected,
            });
        });
    }

    /** Inserts a new clause after `after`, rebuilds the form, and focuses it. */
    public addClause(after: SearchClause) {
        const clause = new SearchClause(this);
        this._reg.model.fieldList.forEach((field) => {
            clause.addField({
                title: field.title,
                value: field.name,
                selected: field.name === this.lastSelected,
            });
        });
        const index = this._clauses.indexOf(after);
        this._clauses.splice(index + 1, 0, clause);
        this.rebuild();
        clause.focus();
    }

    /** Removes a clause, or clears the sole remaining clause. */
    public delClause(clause: SearchClause) {
        if (this._clauses.length > 1) {
            const index = this._clauses.indexOf(clause);
            this._clauses.splice(index, 1);
            this.rebuild();
        } else {
            this._clauses[0].clean();
        }
    }

    /** Reinstalls clauses in their current order after a structural change. */
    private rebuild() {
        this._lines.unInstallChildren();
        this._clauses.forEach((clause) => {
            clause.install(this._lines);
        });
    }

    /** Returns populated clause filters in displayed order, or null if none apply. */
    public getFilters(): Filter[] {
        let results: Filter[] = null;
        this._clauses.forEach((clause) => {
            let filter = clause.getFilter();
            if (filter) {
                if (!results) {
                    results = [];
                }
                results.push(filter);
            }
        });
        return results;
    }

    /** Keeps one clause and resets it to the default comparison values. */
    public clean(): void {
        if (this._clauses.length > 1) {
            this._clauses.splice(1, this._clauses.length - 1);
            this.rebuild();
        }
        this._clauses[0].clean();
    }
}

/** One search predicate, with a field, comparator, value, and boolean tie. */
class SearchClause extends QinLine {
    private _dad: AdRegSearch;

    private _qinSame = new SearchSeems();
    private _qinField = new QinCombo();
    private _qinLikes = new SearchCondition();
    private _qinValue = new QinChars();
    private _qinTies = new SearchTies();

    private _qinAdd = new QinButton({ icon: new QinIcon(QinAsset.FacePlus) });
    private _qinDel = new QinButton({ icon: new QinIcon(QinAsset.FaceMinus) });

    /** Builds controls and wires field persistence plus add/remove actions. */
    public constructor(dad: AdRegSearch) {
        super();
        this._dad = dad;
        this._qinSame.install(this);
        this._qinField.install(this);
        this._qinLikes.install(this);
        this._qinValue.install(this);
        this._qinTies.install(this);
        this._qinAdd.install(this);
        this._qinDel.install(this);
        this._qinField.addItem({ title: "", value: "" });
        this._qinField.addOnChanged((result) => {
            if (this._dad.lastSelected !== result) {
                this._dad.lastSelected = result;
                this.qinpel.window.saveConfig(this._dad.idSelected, result);
            }
        });
        this._qinAdd.addActionMain((_) => {
            this._dad.addClause(this);
        });
        this._qinDel.addActionMain((_) => {
            this._dad.delClause(this);
        });
        this.styleAsPaddingBottom(4);
        this.styleAsBorderBottom(2, "#bbb");
        this.styleAsMarginBottom(4);
    }

    /** Adds one selectable register field to this clause's field combo. */
    public addField(item: QinComboItem) {
        this._qinField.addItem(item);
    }

    /** Resets comparison, value, and tie controls to their initial choices. */
    public clean() {
        this._qinSame.value = FilterSeems.Is;
        this._qinLikes.value = FilterLikes.Equals;
        this._qinValue.value = null;
        this._qinTies.value = FilterTies.And;
    }

    /**
     * Converts a complete clause to a registry filter.
     * An unset field, unknown model field, or empty value yields no filter.
     */
    public getFilter(): Filter {
        let fieldName = this._qinField.value;
        if (!fieldName) {
            return null;
        }
        const field = this._dad.reg.model.getFieldByName(fieldName);
        if (!field) {
            return null;
        }
        if (!this._qinValue.value) {
            return null;
        }
        return {
            seems: this._qinSame.value as FilterSeems,
            likes: this._qinLikes.value as FilterLikes,
            valued: {
                name: field.typed.alias || field.typed.name,
                type: field.typed.type,
                data: this._qinValue.value,
            },
            ties: this._qinTies.value as FilterTies,
        };
    }

    /** Focuses the field selector until a field is chosen, then the value input. */
    public override focus(): QinBase {
        if (!this._qinField.value) {
            this._qinField.focus();
        } else {
            this._qinValue.focus();
        }
        return this;
    }
}

/** Combo containing equality and inequality operators. */
class SearchSeems extends QinCombo {
    public constructor() {
        super();
        this.addItem({ title: "==", value: FilterSeems.Is });
        this.addItem({ title: "!=", value: FilterSeems.IsNot });
        this.styleAsMaxWidth(64);
    }
}

/** Combo containing numeric and text matching operators. */
class SearchCondition extends QinCombo {
    public constructor() {
        super();
        this.addItem({ title: "=", value: FilterLikes.Equals });
        this.addItem({ title: ">", value: FilterLikes.Bigger });
        this.addItem({ title: "<", value: FilterLikes.Lesser });
        this.addItem({ title: ">=", value: FilterLikes.BiggerOrEquals });
        this.addItem({ title: "<=", value: FilterLikes.LesserOrEquals });
        this.addItem({ title: "$_", value: FilterLikes.StartsWith });
        this.addItem({ title: "_$", value: FilterLikes.EndsWith });
        this.addItem({ title: "_$_", value: FilterLikes.Contains, selected: true });
        this.styleAsMaxWidth(64);
    }
}

/** Combo selecting how this predicate is tied to the preceding predicate. */
class SearchTies extends QinCombo {
    public constructor() {
        super();
        this.addItem({ title: "&&", value: FilterTies.And });
        this.addItem({ title: "||", value: FilterTies.Or });
        this.styleAsMaxWidth(64);
    }
}
