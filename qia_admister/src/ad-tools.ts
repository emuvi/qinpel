import { QinAsset, QinComboItem, QinComboSet, QinMutants, QinCharsSet, QinSuggestionSet } from "qin_case";
import { Filter, TableHead, Valued } from "qin_soul";
import { AdField } from "./ad-field";
import { AdNames } from "./ad-names";

export type AdSetup = {
    /** Module to open. */
    module: AdModule;
    /** Permissions and actions made available to the opened module. */
    scopeList: AdScope[];
    /** Optional query filters supplied by the parent view. */
    filterList?: Filter[];
    /** Optional values that must remain fixed in the opened view. */
    fixedList?: Valued[];
};

/** Permissions and operation scopes that can be enabled for a register. */
export enum AdScope {
    /** Enables all ordinary register operations when used as a launch scope. */
    ALL = "ALL",
    /** Allows creation of records. */
    INSERT = "INSERT",
    /** Allows querying records through the search form. */
    SEARCH = "SEARCH",
    /** Allows viewing a selected record. */
    NOTICE = "NOTICE",
    /** Opens a related-register selector that returns a selected row to its caller. */
    RELATE = "RELATE",
    /** Allows changes to an existing selected record. */
    MUTATE = "MUTATE",
    /** Allows deletion of the selected record. */
    DELETE = "DELETE",
}

/** Identifies a module for launch, menu display, and database table lookup. */
export type AdModule = {
    /** Qinpel application name used to open a new frame. */
    appName: string;
    /** Human-readable title shown in menus and frames. */
    title: string;
    /** Icon used by launcher controls. */
    icon: QinAsset;
    /** Main database table for this module, when applicable. */
    tableHead?: TableHead;
};

/** Compares module identity by application name and display title. */
function isSameModule(moduleA: AdModule, moduleB: AdModule): boolean {
    return moduleA?.appName == moduleB?.appName && moduleA?.title == moduleB?.title;
}

/** Wraps setup data in the option-map shape expected by Qinpel frame creation. */
function newAdSetupOption(module: AdModule, scopeList: AdScope[], filterList?: Filter[], fixedList?: Valued[]) {
    let result = {};
    result[AdNames.AdSetup] = newAdSetup(module, scopeList, filterList, fixedList);
    return result;
}

/** Creates the launch descriptor consumed when a register frame starts. */
function newAdSetup(module: AdModule, scopeList: AdScope[], filterList?: Filter[], fixedList?: Valued[]): AdSetup {
    return {
        module,
        scopeList,
        filterList,
        fixedList,
    };
}

/** Creates an integer editor field. */
function newAdFieldInt(name: string, title: string): AdField {
    return new AdField({
        key: false,
        name,
        title,
        kind: QinMutants.INT,
    });
}

/** Creates a numeric editor field. */
function newAdFieldNumeric(name: string, title: string): AdField {
    return new AdField({
        key: false,
        name,
        title,
        kind: QinMutants.NUMERIC,
    });
}

/** Creates a character editor field with the supplied maximum length. */
function newAdFieldChars(name: string, title: string, maxLength: number): AdField {
    return new AdField({
        key: false,
        name,
        title,
        kind: QinMutants.CHARS,
        options: {
            maxLength,
        } as QinCharsSet,
    });
}

/** Creates a suggestion field with a length limit and candidate strings. */
function newAdFieldSuggestion(name: string, title: string, maxLength: number, items: string[]): AdField {
    return new AdField({
        key: false,
        name: name,
        title: title,
        kind: QinMutants.SUGGESTION,
        options: {
            maxLength: maxLength,
            items: items,
        } as QinSuggestionSet,
    });
}

/** Creates a date editor field. */
function newAdFieldDate(name: string, title: string): AdField {
    return new AdField({
        key: false,
        name,
        title,
        kind: QinMutants.DATE,
    });
}

/** Creates a combo field populated with the supplied title/value options. */
function newAdFieldCombo(name: string, title: string, items: QinComboItem[]): AdField {
    return new AdField({
        key: false,
        name,
        title,
        kind: QinMutants.COMBO,
        options: {
            items,
        } as QinComboSet,
    });
}

/** Creates the standard blank/yes/no combo representation of a boolean. */
function newAdFieldBoolean(name: string, title: string): AdField {
    return newAdFieldCombo(name, title, [
        {
            title: "",
            value: "",
        },
        {
            title: "Sim",
            value: "S",
        },
        {
            title: "Não",
            value: "N",
        },
    ]);
}

/** Creates the standard Portuguese `Ativo` (yes/no) field. */
function newAdFieldAtivo(): AdField {
    return newAdFieldBoolean("ativo", "Ativo");
}

/**
 * Public factory and setup helpers used by module definitions and launchers.
 *
 * The implementation functions are kept private to this module so callers use
 * the same field presets and frame-option shape throughout AdMister.
 */
export const AdTools = {
    isSameModule,
    newAdSetup,
    newAdSetupOption,
    newAdFieldInt,
    newAdFieldNumeric,
    newAdFieldChars,
    newAdFieldSuggestion,
    newAdFieldDate,
    newAdFieldCombo,
    newAdFieldBoolean,
    newAdFieldAtivo,
};
