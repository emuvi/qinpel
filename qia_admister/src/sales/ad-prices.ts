import { AdExpect, AdModule, AdModules, AdRegBased, AdRegister, AdTools } from "../all";
import { Qine } from "qin_case";
import { Registry } from "qin_soul";

/** Database/base currently selected in the Qinpel window. */
const base = Qine.qinpel.window.loadConfig(Qine.qinpel.ours.consts.QIN_BASE_SELECTED);

/** Primary table metadata for the product-price module. */
export const tableHead = AdModules.PRICES.tableHead;

/** Registry target combining the active base with the product-price table. */
export const registry: Registry = { base, tableHead };

/**
 * Includes product metadata so price rows can show the product description.
 * The price record's `produto` code supplies the join condition.
 */
export const regBased: AdRegBased = {
    registry,
    joinList: [
        {
            module: AdModules.PRODUCTS,
            alias: "products",
            filterList: [{ linked: { name: "produto", upon: "codigo" } }],
        },
    ],
};

/**
 * CRUD form for product prices.
 *
 * A price is identified by the product code and price-table code together.
 * The joined product name is descriptive and read-only; `valor` is the
 * editable numeric amount for that product/table pair.
 */
export class AdPrices extends AdRegister {
    /** Configures the composite key, product description, and price amount. */
    public constructor(module: AdModule, expect: AdExpect) {
        super(module, expect, regBased);
        /** Product code: first component of the composite key. */
        this.addField(AdTools.newAdFieldChars("produto", "Produto - Cód.", 6).putKey());
        /** Joined product name, populated from the product table. */
        this.addField(AdTools.newAdFieldChars("products.nome", "Produto - Nome.", 60));
        /** Price-table code: second component of the composite key. */
        this.addField(AdTools.newAdFieldChars("tabela", "Tabela", 6).putKey());
        /** Numeric price charged for this product in this table. */
        this.addField(AdTools.newAdFieldNumeric("valor", "Valor"));
        this.prepare();
    }
}
