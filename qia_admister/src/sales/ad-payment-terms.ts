import {AdExpect, AdModule, AdModules, AdRegBased, AdRegister, AdTools } from "../all";
import { Qine } from "qin_case";
import { Registry } from "qin_soul";

/** Database/base currently selected in the Qinpel window. */
const base = Qine.qinpel.window.loadConfig(Qine.qinpel.ours.consts.QIN_BASE_SELECTED);

/** Primary table metadata for the payment-terms module. */
export const tableHead = AdModules.PAYMENT_TERMS.tableHead;

/** Registry target combining the active base with the payment-terms table. */
export const registry: Registry = { base, tableHead };

/** Shared query configuration; this register has no additional joins or filters. */
export const regBased: AdRegBased = { registry };

/**
 * CRUD form for customer payment terms.
 *
 * A four-character code identifies each condition. The active flag controls
 * whether it is available for use, and the name describes the condition.
 */
export class AdPaymentTerms extends AdRegister {
    /** Configures payment-term fields and applies the register launch settings. */
    public constructor(module: AdModule, expect: AdExpect) {
        super(module, expect, regBased);
        /** Unique payment-term code (up to four characters). */
        this.addField(AdTools.newAdFieldChars("codigo", "Código", 4).putKey());
        /** Standard yes/no active flag. */
        this.addField(AdTools.newAdFieldAtivo());
        /** Payment-term description (up to 45 characters). */
        this.addField(AdTools.newAdFieldChars("nome", "Nome", 45));
        this.prepare();
    }
}
