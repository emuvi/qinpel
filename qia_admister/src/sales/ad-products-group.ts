import { AdExpect, AdModule, AdModules, AdRegBased, AdRegister, AdTools } from "../all";
import { Qine } from "qin_case";
import { Registry } from "qin_soul";

/** Database/base currently selected in the Qinpel window. */
const base = Qine.qinpel.window.loadConfig(Qine.qinpel.ours.consts.QIN_BASE_SELECTED);

/** Primary table metadata for the product-group module. */
export const tableHead = AdModules.PRODUCTS_GROUP.tableHead;

/** Registry target combining the active base with the product-group table. */
export const registry: Registry = { base, tableHead };

/** Shared query configuration; this register has no additional joins or filters. */
export const regBased: AdRegBased = { registry };

/**
 * CRUD form for top-level product groups.
 *
 * Each group is keyed by a four-character code and has a standard active flag
 * and editable descriptive name. Product subgroups refer to this code.
 */
export class AdProductsGroup extends AdRegister {
    /** Configures product-group fields and applies the launch settings. */
    public constructor(module: AdModule, expect: AdExpect) {
        super(module, expect, regBased);
        /** Unique product-group code (up to four characters). */
        this.addField(AdTools.newAdFieldChars("codigo", "Código", 4).putKey());
        /** Standard yes/no active flag. */
        this.addField(AdTools.newAdFieldAtivo());
        /** Group description (up to 60 characters). */
        this.addField(AdTools.newAdFieldChars("nome", "Nome", 60));
        this.prepare();
    }
}
