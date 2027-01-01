import { AdExpect, AdModule, AdModules, AdRegBased, AdRegCalls, AdRegister, AdSelect, AdTools } from "../all";
import { Qine } from "qin_case";
import { Nature, Registry } from "qin_soul";
import { registry as regPrices } from "./ad-prices";
import { registry as regSales } from "./ad-sales";

/** Database/base currently selected in the Qinpel window. */
const base = Qine.qinpel.window.loadConfig(Qine.qinpel.ours.consts.QIN_BASE_SELECTED);

/** Primary table metadata for the sales-item module. */
export const tableHead = AdModules.SALES_ITEMS.tableHead;

/** Registry target combining the active base with the sales-item table. */
export const registry: Registry = { base, tableHead };

/** Joins product data so line items can display the selected product's name. */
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
 * Detail CRUD form for product lines belonging to one pre-order.
 *
 * The parent pre-order code is a read-only key supplied by the detail launcher.
 * Product and price-table selections can look up the product's current price;
 * quantity, price, discount, and surcharge inputs drive the calculated line
 * totals. The calculated amounts and joined product name are read-only.
 */
export class AdSalesItems extends AdRegister {
    /**
     * Configures line-item fields and calculation/lookup callbacks.
     * If launched with a fixed pre-order code, loads that client's default price
     * table before preparing the register.
     */
    public constructor(module: AdModule, expect: AdExpect) {
        super(module, expect, regBased);
        this.addFields([
            /** Parent pre-order key; supplied by the sales detail and not editable. */
            AdTools.newAdFieldChars("prepedido", "PréPedido", 10).putKey().putReadOnly(),
            /** Line sequence/code, which combines with the pre-order to identify a row. */
            AdTools.newAdFieldChars("codigo", "Código", 4).putKey(),
            /** Product code; changing it can trigger a price lookup. */
            AdTools.newAdFieldChars("produto", "Produto - Cód.", 6)
                .putOnEntered(this._productPriorValueSaver)
                .putOnChanged(this._updatePrice)
                .putOnExited(this._updatePrice),
            /** Product description from the products join; display-only. */
            AdTools.newAdFieldChars("products.nome", "Produto - Nome.", 60),
            /** Quantity; leaving the field recalculates the line amounts. */
            AdTools.newAdFieldNumeric("quantidade", "Quantidade")
                .putOnExited(this._updateValues),
            /** Price table used to look up this product's unit price. */
            AdTools.newAdFieldChars("tabela", "Tabela", 6)
                .putOnEntered(this._tablePriorValueSaver)
                .putOnChanged(this._updatePrice)
                .putOnExited(this._updatePrice),
            /** Unit price; leaving the field recalculates the line amounts. */
            AdTools.newAdFieldNumeric("preco", "Preço")
                .putOnExited(this._updateValues),
            /** Quantity multiplied by unit price, formatted to two decimals. */
            AdTools.newAdFieldNumeric("subtotal", "SubTotal").putReadOnly(),
            /** Discount percentage applied to the line subtotal. */
            AdTools.newAdFieldNumeric("desconto_per", "% Desconto")
                .putOnExited(this._updateValues),
            /** Calculated discount amount, formatted to two decimals. */
            AdTools.newAdFieldNumeric("desconto", "Desconto").putReadOnly(),
            /** Surcharge percentage applied to the line subtotal. */
            AdTools.newAdFieldNumeric("acrescimo_per", "% Acréscimo")
                .putOnExited(this._updateValues),
            /** Calculated surcharge amount, formatted to two decimals. */
            AdTools.newAdFieldNumeric("acrescimo", "Acréscimo").putReadOnly(),
            /** Subtotal plus surcharge minus discount, formatted to two decimals. */
            AdTools.newAdFieldNumeric("total", "Total").putReadOnly(),
            /** Optional line-item notes. */
            AdTools.newAdFieldChars("obs", "Obs", 100),
        ]);
        // A detail launch passes the parent row key as a fixed value.
        let fixedPrepedido = null;
        if (expect) {
            if (expect.fixedList) {
                for (const fixed of expect.fixedList) {
                    if (fixed.name === "prepedido") {
                        fixedPrepedido = fixed.data;
                    }
                }
            }
        }
        if (fixedPrepedido) {
            AdRegCalls.selectOne(this.makeSelectClientTableQuery(fixedPrepedido))
                .then((res) => {
                    this.model.getFieldByName("tabela").defaultValue = res;
                    this.prepare();
                })
                .catch((err) => this.qinpel.frame.showError(err, "c4dd6997-f6e2-47fa-9f99-62299442a3c5"));
        } else {
            this.prepare();
        }
    }

    /**
     * Recalculates subtotal, percentage discount/surcharge amounts, and total.
     * It runs only while inserting or mutating; amounts are based on the
     * quantity-times-price subtotal and each percentage is applied to that base.
     */
    private _updateValues = (_: any) => {
        if (!this.isRegModeInsert() && !this.isRegModeMutate()) {
            return;
        }
        let quantidade = this.model.getFieldByName("quantidade").value;
        if (!quantidade) quantidade = 0.0;
        let preco = this.model.getFieldByName("preco").value;
        if (!preco) preco = 0.0;
        let subtotal = quantidade * preco;
        this.model.getFieldByName("subtotal").value = subtotal.toFixed(2);
        let desconto = 0.0;
        let desconto_per = this.model.getFieldByName("desconto_per").value;
        if (!desconto_per) desconto_per = 0.0;
        if (desconto_per > 0.0) {
            desconto = (subtotal * desconto_per) / 100.0;
        }
        this.model.getFieldByName("desconto").value = desconto.toFixed(2);
        let acrescimo = 0.0;
        let acrescimo_per = this.model.getFieldByName("acrescimo_per").value;
        if (!acrescimo_per) acrescimo_per = 0.0;
        if (acrescimo_per > 0.0) {
            acrescimo = (subtotal * acrescimo_per) / 100.0;
        }
        this.model.getFieldByName("acrescimo").value = acrescimo.toFixed(2);
        let total = subtotal + acrescimo - desconto;
        this.model.getFieldByName("total").value = total.toFixed(2);
    };

    private _tablePriorValue = null;
    private _productPriorValue = null;

    /** Captures the current table before an edit so price lookup detects changes. */
    private _tablePriorValueSaver = (_: any) => {
        this._tablePriorValue = this.model.getFieldByName("tabela").value;
    };

    /** Captures the current product before an edit so price lookup detects changes. */
    private _productPriorValueSaver = (_: any) => {
        this._productPriorValue = this.model.getFieldByName("produto").value;
    };

    /**
     * Looks up the price when both product and table are present and either has
     * changed, then updates the price field and recalculates line totals.
     */
    private _updatePrice = (_: any) => {
        if (!this.isRegModeInsert() && !this.isRegModeMutate()) {
            return;
        }
        let produto = this.model.getFieldByName("produto").value;
        let tabela = this.model.getFieldByName("tabela").value;
        if (
            produto &&
            tabela &&
            (produto !== this._productPriorValue || tabela !== this._tablePriorValue)
        ) {
            AdRegCalls.selectOne(this.makeSelectPriceQuery(produto, tabela))
                .then((res) => {
                    this.model.getFieldByName("preco").value = res;
                    this._updateValues(null);
                })
                .catch((err) => this.qinpel.frame.showError(err, "d858b714-d86f-49b8-b08f-54feebcd86f1"));
        }
        this._productPriorValue = produto;
        this._tablePriorValue = tabela;
    };

    /**
     * Builds a query for the price table configured on the client for a
     * pre-order. The sales row is joined to its client through `cliente`.
     */
    private makeSelectClientTableQuery(prepedido: any): AdSelect {
        return {
            registry: regSales,
            fieldList: [{ name: "clients.tabela_preco", type: Nature.Chars }],
            joinList: [
                {
                    module: AdModules.CLIENTS,
                    alias: "clients",
                    filterList: [{ linked: { name: "cliente", upon: "codigo" } }],
                },
            ],
            filterList: [
                { 
                    valued: { 
                        name: "codigo", 
                        type: Nature.Chars, 
                        data: prepedido, 
                    } 
                },
            ],
        };
    }

    /** Builds an exact product-and-table lookup for the numeric unit price. */
    private makeSelectPriceQuery(produto: any, tabela: any): AdSelect {
        return {
            registry: regPrices,
            fieldList: [{ name: "valor", type: Nature.Numeric }],
            filterList: [
                {
                    valued: {
                        name: "produto",
                        type: Nature.Chars,
                        data: produto,
                    },
                },
                {
                    valued: {
                        name: "tabela",
                        type: Nature.Chars,
                        data: tabela,
                    },
                },
            ],
        };
    }
}
