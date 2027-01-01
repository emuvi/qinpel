import { AdExpect, AdModule, AdModules, AdRegBased, AdRegister, AdTools } from "../all";
import { Qine } from "qin_case";
import { Registry } from "qin_soul";

const base = Qine.qinpel.window.loadConfig(Qine.qinpel.ours.consts.QIN_BASE_SELECTED);

export const tableHead = AdModules.PRODUCTS_GROUP.tableHead;

export const registry: Registry = { base, tableHead };

export const regBased: AdRegBased = { registry };

/** CRUD register for top-level product classification groups. */
export class AdProductsGroup extends AdRegister {
    public constructor(module: AdModule, expect: AdExpect) {
        super(module, expect, regBased);
        this.addField(AdTools.newAdFieldChars("codigo", "Código", 4).putKey());
        this.addField(AdTools.newAdFieldAtivo());
        this.addField(AdTools.newAdFieldChars("nome", "Nome", 60));
        this.prepare();
    }
}
