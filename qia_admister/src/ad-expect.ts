import { Filter, QinWaiters, Valued } from "qin_soul";
import { AdScope } from "./ad-tools";

/**
 * Runtime launch constraints and shared input for a register instance.
 *
 * This object keeps the allowed operation scopes alongside the filters and
 * fixed values supplied by the caller. Restriction methods remove capabilities
 * in place, so all consumers of this instance observe the reduced scope list.
 */
export class AdExpect {
    private _scopeList: AdScope[];
    private _filterList: Filter[];
    private _fixedList: Valued[];
    private _waiters: QinWaiters<any>;

    /** Creates expectations from the launch options, using caller-provided arrays. */
    public constructor(options: AdExpectSet) {
        this._scopeList = options.scopeList;
        this._filterList = options.filterList;
        this._fixedList = options.fixedList;
        this._waiters = options.waiters;
    }

    /** Current allowed operations; this list can be reduced by restriction methods. */
    public get scopeList(): AdScope[] {
        return this._scopeList;
    }

    /** Extra filters that must be applied to register selects. */
    public get filterList(): Filter[] {
        return this._filterList;
    }

    /** Values that should be fixed on matching fields before editing. */
    public get fixedList(): Valued[] {
        return this._fixedList;
    }

    /** Waiters used by the register to exchange values with its host frame. */
    public get waiters(): QinWaiters<any> {
        return this._waiters;
    }

    /**
     * Expands `ALL` into the individual CRUD/view scopes before removing one.
     * `RELATE` is preserved because it is a separate launch purpose.
     */
    private replaceAllScopeWithEachOne() {
        if (this._scopeList.findIndex((s) => s == AdScope.ALL) > -1) {
            let hasRelate = this._scopeList.findIndex((s) => s == AdScope.RELATE) > -1;
            this._scopeList = [
                AdScope.INSERT,
                AdScope.SEARCH,
                AdScope.NOTICE,
                AdScope.MUTATE,
                AdScope.DELETE,
            ];
            if (hasRelate) {
                this._scopeList.push(AdScope.RELATE);
            }
        }
    }

    /** Removes permission to create records. */
    public restrictInsert() {
        this.replaceAllScopeWithEachOne();
        this._scopeList = this._scopeList.filter((s) => s != AdScope.INSERT);
    }

    /** Removes permission to search for and view records. */
    public restrictSelect() {
        this.replaceAllScopeWithEachOne();
        this._scopeList = this._scopeList.filter((s) => s != AdScope.SEARCH && s != AdScope.NOTICE);
    }

    /** Removes permission to edit existing records. */
    public restrictUpdate() {
        this.replaceAllScopeWithEachOne();
        this._scopeList = this._scopeList.filter((s) => s != AdScope.MUTATE);
    }

    /** Removes permission to delete records. */
    public restrictDelete() {
        this.replaceAllScopeWithEachOne();
        this._scopeList = this._scopeList.filter((s) => s != AdScope.DELETE);
    }

    /** Checks whether a scope is explicitly present or covered by `ALL`. */
    public hasScope(scope: AdScope): boolean {
        return this._scopeList.findIndex((s) => s == AdScope.ALL || s == scope) > -1;
    }
}

export type AdExpectSet = {
    /** Scopes that the register may initially expose. */
    scopeList: AdScope[];
    /** Optional extra filters applied to register queries. */
    filterList?: Filter[];
    /** Optional initial/fixed values assigned to matching fields. */
    fixedList?: Valued[];
    /** Optional host-frame waiters used to exchange data. */
    waiters?: QinWaiters<any>;
};
