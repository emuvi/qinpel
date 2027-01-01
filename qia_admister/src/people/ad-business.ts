import { AdExpect, AdModule, AdModules, AdRegBased, AdRegister, AdTools } from "../all";
import { Qine } from "qin_case";
import { Registry } from "qin_soul";

/** Database/base currently selected in the Qinpel window. */
const base = Qine.qinpel.window.loadConfig(Qine.qinpel.ours.consts.QIN_BASE_SELECTED);

/** Primary table metadata for the business module. */
export const tableHead = AdModules.BUSINESS.tableHead;

/** Registry target combining the active base with the business table. */
export const registry: Registry = { base, tableHead };

/** Shared query configuration for this register; it has no extra joins or filters. */
export const regBased: AdRegBased = { registry };

/**
 * CRUD form for business-type records.
 *
 * The business code is the row key, `ativo` stores the standard active flag,
 * and the name is limited to 60 characters. The field order is also the
 * display and result-table order.
 */
export class AdBusiness extends AdRegister {
    /** Configures the business fields and applies the register launch settings. */
    public constructor(module: AdModule, expect: AdExpect) {
        super(module, expect, regBased);
        /** Unique business code (up to four characters). */
        this.addField(AdTools.newAdFieldChars("codigo", "Código", 4).putKey());
        /** Standard yes/no active flag. */
        this.addField(AdTools.newAdFieldAtivo());
        /** Business display name (up to 60 characters). */
        this.addField(AdTools.newAdFieldChars("nome", "Nome", 60));
        this.prepare();
    }
}
