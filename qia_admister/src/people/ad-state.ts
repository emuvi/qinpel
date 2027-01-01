import { AdExpect, AdModule, AdModules, AdRegBased, AdRegister, AdTools } from "../all";
import { Qine } from "qin_case";
import { Registry } from "qin_soul";

const base = Qine.qinpel.window.loadConfig(Qine.qinpel.ours.consts.QIN_BASE_SELECTED);

export const tableHead = AdModules.STATE.tableHead;

export const registry: Registry = { base, tableHead };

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

/** CRUD register for state records, linked to a nation. */
export class AdState extends AdRegister {
    public constructor(module: AdModule, expect: AdExpect) {
        super(module, expect, register);
        this.addField(AdTools.newAdFieldChars("pais", "País - Cód.", 4).putKey());
        this.addField(AdTools.newAdFieldChars("nation.nome", "País - Nome", 60));
        this.addField(AdTools.newAdFieldChars("codigo", "Código", 4).putKey());
        this.addField(AdTools.newAdFieldAtivo());
        this.addField(AdTools.newAdFieldChars("nome", "Nome", 60));
        this.prepare();
    }
}
