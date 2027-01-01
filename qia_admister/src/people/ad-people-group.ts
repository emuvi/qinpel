import { AdExpect, AdModule, AdModules, AdRegBased, AdRegister, AdTools } from "../all";
import { Qine } from "qin_case";
import { Registry } from "qin_soul";

/** Database/base currently selected in the Qinpel window. */
const base = Qine.qinpel.window.loadConfig(Qine.qinpel.ours.consts.QIN_BASE_SELECTED);

/** Primary table metadata for the people-group module. */
export const tableHead = AdModules.PEOPLE_GROUP.tableHead;

/** Registry target combining the active base with the people-group table. */
export const registry: Registry = { base, tableHead };

/** Shared query configuration for this register; it has no extra joins or filters. */
export const regBased: AdRegBased = { registry };

/**
 * CRUD form for top-level people classification groups.
 *
 * Each group is keyed by its four-character code and has a standard active
 * flag and editable display name. Subgroups refer to this code.
 */
export class AdPeopleGroup extends AdRegister {
    /** Configures the group fields and applies the register launch settings. */
    public constructor(module: AdModule, expect: AdExpect) {
        super(module, expect, regBased);
        /** Unique group code (up to four characters). */
        this.addField(AdTools.newAdFieldChars("codigo", "Código", 4).putKey());
        /** Standard yes/no active flag. */
        this.addField(AdTools.newAdFieldAtivo());
        /** Group display name (up to 60 characters). */
        this.addField(AdTools.newAdFieldChars("nome", "Nome", 60));
        this.prepare();
    }
}
