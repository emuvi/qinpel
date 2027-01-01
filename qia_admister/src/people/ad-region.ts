import { AdExpect, AdModule, AdModules, AdRegBased, AdRegister, AdTools } from "../all";
import { Qine } from "qin_case";
import { Registry } from "qin_soul";

/** Database/base currently selected in the Qinpel window. */
const base = Qine.qinpel.window.loadConfig(Qine.qinpel.ours.consts.QIN_BASE_SELECTED);

/** Primary table metadata for the region module. */
export const tableHead = AdModules.REGION.tableHead;

/** Registry target combining the active base with the region table. */
export const registry: Registry = { base, tableHead };

/** Shared query configuration for this register; it has no extra joins or filters. */
export const regBased: AdRegBased = { registry };

/**
 * CRUD form for geographic regions.
 *
 * The four-character region code identifies each row; the active flag and
 * 60-character name are regular editable fields.
 */
export class AdRegion extends AdRegister {
    /** Configures the region fields and applies the register launch settings. */
    public constructor(module: AdModule, expect: AdExpect) {
        super(module, expect, regBased);
        /** Unique region code (up to four characters). */
        this.addField(AdTools.newAdFieldChars("codigo", "Código", 4).putKey());
        /** Standard yes/no active flag. */
        this.addField(AdTools.newAdFieldAtivo());
        /** Region display name (up to 60 characters). */
        this.addField(AdTools.newAdFieldChars("nome", "Nome", 60));
        this.prepare();
    }
}
