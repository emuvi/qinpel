import { AdExpect, AdModule, AdModules, AdRegBased, AdRegister, AdScope, AdTools } from "../all";
import { Qine } from "qin_case";
import { Registry } from "qin_soul";

/** Database/base currently selected in the Qinpel window. */
const base = Qine.qinpel.window.loadConfig(Qine.qinpel.ours.consts.QIN_BASE_SELECTED);

/** Primary table metadata for the product module. */
export const tableHead = AdModules.PRODUCTS.tableHead;

/** Registry target combining the active base with the product table. */
export const registry: Registry = { base, tableHead };

/**
 * Joins the selected product group and subgroup for descriptive display.
 * The subgroup relation includes both group and subgroup codes, ensuring the
 * joined subgroup belongs to the selected parent group.
 */
export const regBased: AdRegBased = {
    registry,
    joinList: [
        {
            module: AdModules.PRODUCTS_GROUP,
            alias: "products_group",
            filterList: [{ linked: { name: "grupo", upon: "codigo" } }],
        },
        {
            module: AdModules.PRODUCTS_SUBGROUP,
            alias: "products_subgroup",
            filterList: [
                { linked: { name: "grupo", upon: "grupo" } },
                { linked: { name: "subgrupo", upon: "codigo" } },
            ],
        },
    ],
};

/**
 * CRUD form for products used in sales.
 *
 * Product code, group code, and subgroup code are all marked as key fields.
 * Group/subgroup names are joined display values; the register also stores an
 * active flag, product name, and ordering value. A detail action opens the
 * product's price rows filtered by its code.
 */
export class AdProducts extends AdRegister {
    /** Configures the product fields, price detail, and register lifecycle. */
    public constructor(module: AdModule, expect: AdExpect) {
        super(module, expect, regBased);
        /** Product code (up to six characters), part of the row key. */
        this.addField(AdTools.newAdFieldChars("codigo", "Código", 6).putKey());
        /** Standard yes/no active flag. */
        this.addField(AdTools.newAdFieldAtivo());
        /** Product description (up to 60 characters). */
        this.addField(AdTools.newAdFieldChars("nome", "Nome", 60));
        /** Parent group code, part of the product key. */
        this.addField(AdTools.newAdFieldChars("grupo", "Grupo - Cód.", 4).putKey());
        /** Joined parent group name, populated from the group table. */
        this.addField(AdTools.newAdFieldChars("products_group.nome", "Grupo - Nome", 60));
        /** Subgroup code, part of the product key. */
        this.addField(AdTools.newAdFieldChars("subgrupo", "SubGrupo - Cód.", 4).putKey());
        /** Joined subgroup name, populated from the subgroup table. */
        this.addField(AdTools.newAdFieldChars("products_subgroup.nome", "SubGrupo - Nome", 60));
        /** Numeric display/order value for the product. */
        this.addField(AdTools.newAdFieldNumeric("ordem", "Ordem"));
        /** Opens price records constrained to this product's code. */
        this.addDetail({
            setup: {
                module: AdModules.PRICES,
                scopeList: [AdScope.ALL],
                filterList: [{ linked: { name: "produto", upon: "codigo" } }],
            },
        });
        this.prepare();
    }
}
