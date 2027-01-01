import { AdExpect, AdModule, AdModules, AdRegBased, AdRegister, AdTools } from "../all";
import { Qine } from "qin_case";
import { Registry } from "qin_soul";

/** Database/base currently selected in the Qinpel window. */
const base = Qine.qinpel.window.loadConfig(Qine.qinpel.ours.consts.QIN_BASE_SELECTED);

/** Primary table metadata for the product-subgroup module. */
export const tableHead = AdModules.PRODUCTS_SUBGROUP.tableHead;

/** Registry target combining the active base with the product-subgroup table. */
export const registry: Registry = { base, tableHead };

/** Adds the parent product-group lookup used to display its descriptive name. */
export const regBased: AdRegBased = {
    registry,
    joinList: [
        {
            module: AdModules.PRODUCTS_GROUP,
            alias: "products_group",
            filterList: [{ linked: { name: "grupo", upon: "codigo" } }],
        },
    ],
};

/**
 * CRUD form for product subgroups.
 *
 * The parent group code and subgroup code form the row key. The joined parent
 * group name is display-only, while the active flag and subgroup name belong
 * to this row.
 */
export class AdProductsSubGroup extends AdRegister {
    /** Configures the composite key, parent-group description, and subgroup fields. */
    public constructor(module: AdModule, expect: AdExpect) {
        super(module, expect, regBased);
        /** Parent product-group code: first key component. */
        this.addField(AdTools.newAdFieldChars("grupo", "Grupo - Cód.", 4).putKey());
        /** Joined parent-group name, populated from the product-group table. */
        this.addField(AdTools.newAdFieldChars("products_group.nome", "Grupo - Nome", 60));
        /** Subgroup code: second key component. */
        this.addField(AdTools.newAdFieldChars("codigo", "Código", 4).putKey());
        /** Standard yes/no active flag. */
        this.addField(AdTools.newAdFieldAtivo());
        /** Subgroup description (up to 60 characters). */
        this.addField(AdTools.newAdFieldChars("nome", "Nome", 60));
        this.prepare();
    }
}
