import { AdExpect, AdModule, AdModules, AdRegBased, AdRegister, AdTools } from "../all";
import { Qine } from "qin_case";
import { Registry } from "qin_soul";

/** Database/base currently selected in the Qinpel window. */
const base = Qine.qinpel.window.loadConfig(Qine.qinpel.ours.consts.QIN_BASE_SELECTED);

/** Primary table metadata for the state module. */
export const tableHead = AdModules.STATE.tableHead;

/** Registry target combining the active base with the state table. */
export const registry: Registry = { base, tableHead };

/**
 * Adds the nation lookup used to display the related country's name.
 * The stored `pais` field provides the join key.
 */
export const register: AdRegBased = {
    registry,
    joinList: [
        {
            module: AdModules.NATION,
            alias: "nation",
            filterList: [{ linked: { name: "pais", upon: "codigo" } }],
        },
    ],
};

/**
 * CRUD form for states or equivalent national subdivisions.
 *
 * Nation code and state code together identify a row. The joined nation name
 * is descriptive and read-only; the active flag and state name are local data.
 */
export class AdState extends AdRegister {
    /** Configures the composite key, nation description, and state fields. */
    public constructor(module: AdModule, expect: AdExpect) {
        super(module, expect, register);
        /** Nation code: first component of the composite key. */
        this.addField(AdTools.newAdFieldChars("pais", "País - Cód.", 4).putKey());
        /** Nation name from the join; this field is read-only. */
        this.addField(AdTools.newAdFieldChars("nation.nome", "País - Nome", 60));
        /** State code: second component of the composite key. */
        this.addField(AdTools.newAdFieldChars("codigo", "Código", 4).putKey());
        /** Standard yes/no active flag. */
        this.addField(AdTools.newAdFieldAtivo());
        /** State display name (up to 60 characters). */
        this.addField(AdTools.newAdFieldChars("nome", "Nome", 60));
        this.prepare();
    }
}
