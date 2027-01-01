import { Registry, Typed, ToGetID, Valued, FilterSeems, FilterLikes, FilterTies, Filter } from "qin_soul";
import { AdDelete } from "./ad-delete";
import { AdField } from "./ad-field";
import { AdInsert } from "./ad-insert";
import { AdRegCalls } from "./ad-reg-calls";
import { AdRegister } from "./ad-register";
import { AdUpdate } from "./ad-update";

/**
 * Owns an `AdRegister`'s fields and implements its data-side CRUD operations.
 *
 * Field order is significant: selected table rows are mapped into the model
 * by index, and the same order is used when constructing typed select fields
 * and outgoing values.
 */
export class AdRegModel {
    private _reg: AdRegister;
    private _fieldList: AdField[] = [];
    private _typedList: Typed[] | null = null;

    /** Binds this model to its owning register and its registry configuration. */
    public constructor(register: AdRegister) {
        this._reg = register;
    }

    /** Fields in the order used to map table rows and write values. */
    public get fieldList(): AdField[] {
        return this._fieldList;
    }

    /** Lazily builds the typed field descriptors used for registry selects. */
    public get typedList(): Typed[] {
        if (this._typedList == null) {
            this._typedList = [];
            for (let field of this._fieldList) {
                this._typedList.push(field.typed);
            }
        }
        return this._typedList;
    }

    /** Adds a field to the end of the model's ordered field list. */
    public addField(field: AdField) {
        this._fieldList.push(field);
    }

    /** Finds the first field with an exact name, or returns null. */
    public getFieldByName(name: string): AdField | null {
        for (let field of this._fieldList) {
            if (field.name === name) {
                return field;
            }
        }
        return null;
    }

    /** Returns a field's ordered index by exact name, or null when absent. */
    public getFieldIndexByName(name: string): number | null {
        for (let i = 0; i < this._fieldList.length; i++) {
            if (this._fieldList[i].name === name) {
                return i;
            }
        }
        return null;
    }

    /** Assigns a value to the field at the supplied ordered index. */
    public setValue(index: number, value: any) {
        this._fieldList[index].value = value;
    }

    /** Reads the effective value from the field at the supplied index. */
    public getValue(index: number): any {
        return this._fieldList[index].value;
    }

    /** Assigns successive values to fields by index. */
    public setValues(values: any[]) {
        for (let i = 0; i < values.length; i++) {
            this.setValue(i, values[i]);
        }
    }

    /** Returns the current effective values in field order. */
    public getValues(): any[] {
        let result = [];
        for (const field of this._fieldList) {
            result.push(field.value);
        }
        return result;
    }

    /** Resets every field to its fixed value, default, or null. */
    public clean() {
        for (let field of this._fieldList) {
            field.clean();
        }
    }

    /** Makes every field editor read-only. */
    public turnReadOnly() {
        for (let field of this._fieldList) {
            field.turnReadOnly();
        }
    }

    /** Restores editability according to each field's read-only configuration. */
    public turnEditable() {
        for (let field of this._fieldList) {
            if (!field.readOnly) {
                field.turnEditable();
            } else {
                field.turnReadOnly();
            }
        }
    }

    /** Returns the titles of fields whose current values differ from accepted values. */
    public hasMutations(): string[] {
        let result: Array<string> = [];
        for (let field of this._fieldList) {
            if (field.hasMutations()) {
                result.push(field.title);
            }
        }
        return result;
    }

    /** Restores each field's last accepted value. */
    public undoMutations() {
        for (let field of this._fieldList) {
            field.undoMutations();
        }
    }

    /**
     * Inserts the current model values and resolves with the resulting key values.
     * Joined/source-qualified fields are excluded from insert payloads. The
     * registry's generated key is merged into the returned key list.
     */
    public async insert(): Promise<AdRegKeys> {
        return new Promise<AdRegKeys>((resolve, reject) => {
            let valuedList = new Array<Valued>();
            let regKeyList = new Array<Valued>();
            let toGetIDName = null;
            let toGetIDFilter = null;
            for (let field of this._fieldList) {
                let valued = field.valued;
                if (valued.name.indexOf(".") === -1) {
                    if (valued.data || field.key) {
                        valuedList.push(valued);
                    }
                    if (field.key) {
                        regKeyList.push(valued);
                        if (!valued.data) {
                            toGetIDName = field.name;
                        } else {
                            toGetIDFilter = valued;
                        }
                    }
                }
            }
            if (toGetIDName == null || toGetIDFilter == null) {
                reject({ message: "Could not determine the ID field or filter to insert.", origin: "17268af4-fafb-46d4-8468-75a301879237" });
                return;
            }
            let toGetID: ToGetID = {
                name: toGetIDName,
                filter: toGetIDFilter,
            };
            let query: AdInsert = {
                registry: this._reg.registry,
                valuedList,
                toGetID,
            };
            AdRegCalls.insert(query)
                .then((id) => {
                    if (toGetID && toGetID.name) {
                        for (let valued of regKeyList) {
                            if (valued.name === toGetID.name) {
                                valued.data = id;
                                break;
                            }
                        }
                    }
                    resolve(regKeyList);
                })
                .catch((err) => reject(err));
        });
    }

    /**
     * Updates changed non-key fields using all key fields as row filters.
     * On success, field values become the accepted baseline and the key values
     * are returned for subsequent row selection.
     */
    public async update(): Promise<AdRegKeys> {
        return new Promise<AdRegKeys>((resolve, reject) => {
            let regKeyList = new Array<Valued>();
            for (let field of this._fieldList) {
                if (field.key) {
                    regKeyList.push(field.valued);
                }
            }
            let query: AdUpdate = {
                registry: this._reg.registry,
                valuedList: this.getMutationValuedList(),
                filterList: this.getKeyFieldsFilter(),
            };
            AdRegCalls.update(query)
                .then((_) => {
                    for (let field of this._fieldList) {
                        field.saved();
                    }
                    resolve(regKeyList);
                })
                .catch((err) => reject(err));
        });
    }

    /**
     * Deletes related detail rows before deleting the selected main row.
     * Linked detail filters are resolved from the selected main-row values.
     */
    public async delete(): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            let detailsPromise = new Array<Promise<number>>();
            for (const detail of this._reg.details) {
                if (detail.setup.module.tableHead == null) {
                    reject({ message: "The detail must have a table head on its setup module.", origin: "8da08192-2914-4796-a214-840a162083ea"});
                    return;
                }
                let registry: Registry = {
                    base: this._reg.registry.base,
                    tableHead: detail.setup.module.tableHead,
                };
                let deleteDetail: AdDelete = {
                    registry: registry,
                    filterList: [],
                };
                if (detail.setup.filterList) {
                    for (const filter of detail.setup.filterList) {
                        if (filter.linked) {
                            let indexField = this._reg.model.getFieldIndexByName(filter.linked.upon);
                            if (indexField == null || this._reg.selectedValues == null) {
                                reject({ message: "Could not define the filter to delete de detail registers.", origin: "e5051b7a-aed9-4225-ade5-043efd7e723a" });
                                return;
                            }
                            let fixedValue = this._reg.selectedValues[indexField];
                            deleteDetail.filterList.push({
                                seems: FilterSeems.Is,
                                likes: FilterLikes.Equals,
                                valued: {
                                    name: filter.linked.name,
                                    type: this._reg.model.fieldList[indexField].typed.type,
                                    data: fixedValue,
                                },
                                ties: FilterTies.And,
                            });
                        } else {
                            deleteDetail.filterList.push(filter);
                        }
                    }
                }
                if (deleteDetail.filterList.length > 0) {
                    detailsPromise.push(AdRegCalls.delete(deleteDetail));
                }
            }
            let deleteQuery: AdDelete = {
                registry: this._reg.registry,
                filterList: this.getKeyFieldsFilter(),
            };
            Promise.all(detailsPromise)
                .then((_) => {
                    AdRegCalls.delete(deleteQuery)
                        .then((_) => {
                            this.clean();
                            resolve();
                        })
                        .catch((err) => reject(err));
                })
                .catch((err) => reject(err));
        });
    }

    /** Builds write values from changed fields, excluding key fields. */
    private getMutationValuedList(): Valued[] {
        let result = [];
        for (let field of this._fieldList) {
            if (field.hasMutations() && !field.key) {
                result.push(field.valued);
            }
        }
        return result;
    }

    /** Builds AND/equality filters for every field marked as a key. */
    private getKeyFieldsFilter(): Filter[] {
        let result: Filter[] = [];
        for (let field of this._fieldList) {
            if (field.key) {
                let filter = {
                    seems: FilterSeems.Is,
                    likes: FilterLikes.Equals,
                    valued: field.valued,
                    ties: FilterTies.And,
                };
                result.push(filter);
            }
        }
        return result;
    }
}

/** Registry values identifying the affected main row after a CRUD operation. */
export type AdRegKeys = Valued[];
