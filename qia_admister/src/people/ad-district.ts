import { AdExpect, AdModule, AdModules, AdRegBased, AdRegister, AdTools } from "../all";
import { Qine } from "qin_case";
import { Registry } from "qin_soul";

/** Database/base currently selected in the Qinpel window. */
const base = Qine.qinpel.window.loadConfig(Qine.qinpel.ours.consts.QIN_BASE_SELECTED);

/** Primary table metadata for the district module. */
export const tableHead = AdModules.DISTRICT.tableHead;

/** Registry target combining the active base with the district table. */
export const registry: Registry = { base, tableHead };

/** Adds the city lookup used to display the linked city's name. */
const regBased: AdRegBased = {
    registry,
    joinList: [
        {
            module: AdModules.CITY,
            alias: "city",
            filterList: [{ linked: { name: "cidade", upon: "codigo" } }],
        },
    ],
};

/**
 * CRUD form for districts/neighborhoods.
 *
 * A district is identified by the combination of its city code and its own
 * code. The city name comes from a related city row and is displayed read-only.
 */
export class AdDistrict extends AdRegister {
    /** Configures the composite key, city description, and district details. */
    public constructor(module: AdModule, expect: AdExpect) {
        super(module, expect, regBased);
        /** City code: first component of the district's composite key. */
        this.addField(AdTools.newAdFieldChars("cidade", "Cidade - Cód.", 6).putKey());
        /** Related city name; populated from the city join and read-only. */
        this.addField(AdTools.newAdFieldChars("city.nome", "Cidade - Nome", 60));
        /** District code: second component of the composite key. */
        this.addField(AdTools.newAdFieldChars("codigo", "Código", 4).putKey());
        /** Standard yes/no active flag. */
        this.addField(AdTools.newAdFieldAtivo());
        /** District/neighborhood display name (up to 60 characters). */
        this.addField(AdTools.newAdFieldChars("nome", "Nome", 60));
        this.prepare();
    }
}
