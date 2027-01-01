import { AdExpect, AdModule, AdModules, AdRegBased, AdRegister, AdTools } from "../all";
import { Qine } from "qin_case";
import { Registry } from "qin_soul";

/** Database/base currently selected in the Qinpel window. */
const base = Qine.qinpel.window.loadConfig(Qine.qinpel.ours.consts.QIN_BASE_SELECTED);

/** Primary table metadata for the nation module. */
export const tableHead = AdModules.NATION.tableHead;

/** Registry target combining the active base with the nation table. */
export const registry: Registry = { base, tableHead };

/** Shared query configuration for this register; it has no extra joins or filters. */
export const regBased: AdRegBased = { registry };

/**
 * CRUD form for country/nation records.
 *
 * The four-character nation code is the row key; the active flag and
 * 60-character name are maintained as regular fields.
 */
export class AdNation extends AdRegister {
    /** Configures the nation fields and applies the register launch settings. */
    public constructor(module: AdModule, expect: AdExpect) {
        super(module, expect, regBased);
        /** Unique nation code (up to four characters). */
        this.addField(AdTools.newAdFieldChars("codigo", "Código", 4).putKey());
        /** Standard yes/no active flag. */
        this.addField(AdTools.newAdFieldAtivo());
        /** Nation display name (up to 60 characters). */
        this.addField(AdTools.newAdFieldChars("nome", "Nome", 60));
        this.prepare();
    }
}
