import { AdExpect, AdModule, AdModules, AdRegBased, AdRegister, AdTools } from "../all";
import { Qine } from "qin_case";
import { Registry } from "qin_soul";

/** Database/base currently selected in the Qinpel window. */
const base = Qine.qinpel.window.loadConfig(Qine.qinpel.ours.consts.QIN_BASE_SELECTED);

/** Primary table metadata for the city module. */
export const tableHead = AdModules.CITY.tableHead;

/** Registry target combining the active base with the city table. */
export const registry: Registry = { base, tableHead };

/**
 * City query configuration.
 *
 * The nation and state joins provide descriptive names for the stored country
 * and state codes. Their linked filters are driven by the city's `pais` and
 * `estado` fields.
 */
export const regBased: AdRegBased = {
    registry,
    joinList: [
        {
            module: AdModules.NATION,
            alias: "nation",
            filterList: [{ linked: { name: "pais", upon: "codigo" } }],
        },
        {
            module: AdModules.STATE,
            alias: "state",
            filterList: [
                { linked: { name: "pais", upon: "pais" } },
                { linked: { name: "estado", upon: "codigo" } },
            ],
        },
    ],
};

/**
 * CRUD form for cities with read-only country/state descriptions.
 *
 * `codigo` identifies a city. `pais` and `estado` are stored codes; joined
 * `nation.nome` and `state.nome` fields display the matching names. The local
 * city name and active flag are editable in the normal register modes.
 */
export class AdCity extends AdRegister {
    /** Configures city and joined location fields, then prepares the register. */
    public constructor(module: AdModule, expect: AdExpect) {
        super(module, expect, regBased);
        /** City code used as the primary row key. */
        this.addField(AdTools.newAdFieldChars("codigo", "Código", 6).putKey());
        /** Standard yes/no active flag. */
        this.addField(AdTools.newAdFieldAtivo());
        /** Stored nation code used by the nation join. */
        this.addField(AdTools.newAdFieldChars("pais", "País - Cód.", 4));
        /** Nation name from the joined nation table; joined fields are read-only. */
        this.addField(AdTools.newAdFieldChars("nation.nome", "País - Nome", 60));
        /** Stored state code used by the state join. */
        this.addField(AdTools.newAdFieldChars("estado", "Estado - Cód.", 4));
        /** State name from the joined state table; joined fields are read-only. */
        this.addField(AdTools.newAdFieldChars("state.nome", "Estado - Nome", 60));
        /** City display name (up to 60 characters). */
        this.addField(AdTools.newAdFieldChars("nome", "Nome", 60));
        this.prepare();
    }
}
