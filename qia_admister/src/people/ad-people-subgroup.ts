import { AdExpect, AdModule, AdModules, AdRegBased, AdRegister, AdTools } from "../all";
import { Qine } from "qin_case";
import { Registry } from "qin_soul";

/** Database/base currently selected in the Qinpel window. */
const base = Qine.qinpel.window.loadConfig(Qine.qinpel.ours.consts.QIN_BASE_SELECTED);

/** Primary table metadata for the people-subgroup module. */
export const tableHead = AdModules.PEOPLE_SUBGROUP.tableHead;

/** Registry target combining the active base with the people-subgroup table. */
export const registry: Registry = { base, tableHead };

/**
 * Adds the parent people-group lookup used to display its descriptive name.
 * The subgroup's stored `grupo` code supplies the join condition.
 */
export const regBased: AdRegBased = {
    registry,
    joinList: [
        {
            module: AdModules.PEOPLE_GROUP,
            alias: "people_group",
            filterList: [{ linked: { name: "grupo", upon: "codigo" } }],
        },
    ],
};

/**
 * CRUD form for subgroups within a people group.
 *
 * The parent group code and subgroup code form the composite key. The parent
 * group's name is joined for display and is not edited in this register.
 */
export class AdPeopleSubGroup extends AdRegister {
    /** Configures the composite key, related group name, and subgroup details. */
    public constructor(module: AdModule, expect: AdExpect) {
        super(module, expect, regBased);
        /** Parent group code: first component of the composite key. */
        this.addField(AdTools.newAdFieldChars("grupo", "Grupo - Cód.", 4).putKey());
        /** Parent group name from the join; this field is read-only. */
        this.addField(AdTools.newAdFieldChars("people_group.nome", "Grupo - Nome", 60));
        /** Subgroup code: second component of the composite key. */
        this.addField(AdTools.newAdFieldChars("codigo", "Código", 4).putKey());
        /** Standard yes/no active flag. */
        this.addField(AdTools.newAdFieldAtivo());
        /** Subgroup display name (up to 60 characters). */
        this.addField(AdTools.newAdFieldChars("nome", "Nome", 60));
        this.prepare();
    }
}
