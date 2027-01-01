import { AdExpect, AdModule, AdModules, AdRegBased, AdRegister, AdScope, AdTools } from "../all";
import { QinButton, QinLabel, Qine } from "qin_case";
import { QinAction, Registry } from "qin_soul";

/** Database/base currently selected in the Qinpel window. */
const base = Qine.qinpel.window.loadConfig(Qine.qinpel.ours.consts.QIN_BASE_SELECTED);

/** Primary table metadata for the sales/pre-order module. */
export const tableHead = AdModules.SALES.tableHead;

/** Registry target combining the active base with the sales table. */
export const registry: Registry = { base, tableHead };

/**
 * Adds customer and payment-term descriptions to sales queries.
 * The stored customer and payment-term codes provide the join conditions.
 */
export const regBased: AdRegBased = {
    registry,
    joinList: [
        {
            module: AdModules.CLIENTS,
            alias: "clients",
            filterList: [{ linked: { name: "cliente", upon: "codigo" } }],
        },
        {
            module: AdModules.PAYMENT_TERMS,
            alias: "payment_terms",
            filterList: [{ linked: { name: "cond_pagamento", upon: "codigo" } }],
        },
    ],
};

/**
 * CRUD form for sales pre-orders.
 *
 * Customer and payment-term names are joined display fields. The register
 * exposes item rows as a detail screen and includes an action to invoke the
 * configured sales-sending utility for the currently noticed pre-order.
 */
export class AdSales extends AdRegister {
    /** Button that invokes the outbound sales action for the selected pre-order. */
    private _qinEnviar = new QinButton({ label: new QinLabel("Enviar") });
    /**
     * Validates that a pre-order is selected, runs the outbound Giz task using
     * the selected database and pre-order code, then reports its output/errors.
     */
    private _actEnviar: QinAction = (_) => {
        if (!this.hasSelectedNoticed()) {
            this.qinpel.frame.showError("You must have a selected sales to send.", "b0b17413-10db-478d-9ffb-f20c1cc55f5c");
            return;
        }
        const codigo = this.model.getFieldByName("codigo").value;
        this.qinpel.talk.giz
            .run({
                name: "admister/send-sale.giz",
                argList: [base, codigo],
            })
            .then((token) => {
                this.qinpel.talk.utl.aux
                    .askWhenDone({
                        token,
                        askHasOut: true,
                        askOutLines: true,
                        askHasErr: true,
                        askErrLines: true,
                    })
                    .then((results) => {
                        this.tryRefresh();
                        if (results.hasOut) {
                            this.qinpel.frame.showInfo(results.outLines, "cb9d00e5-cb46-47b9-8815-620564b46953");
                        }
                        if (results.hasErr) {
                            this.qinpel.frame.showError(results.errLines, "7ced579f-5656-49ed-bb59-cafa366d9cdc");
                        }
                    })
                    .catch((err) => this.qinpel.frame.showError(err, "520f9640-1b1e-412b-bfdd-84efa1109377"));
            })
            .catch((err) => this.qinpel.frame.showError(err, "dd121db0-ac27-4352-bac7-a94e3c3bb99d"));
    };

    /** Configures sales fields, item details, outbound action, and register setup. */
    public constructor(module: AdModule, expect: AdExpect) {
        super(module, expect, regBased);
        /** Pre-order code used as the main row key. */
        this.addField(AdTools.newAdFieldChars("codigo", "Código", 10).putKey());
        /** Creation/issue date maintained by the sales workflow, not edited here. */
        this.addField(AdTools.newAdFieldDate("emitido_data", "Emitido Em").putReadOnly());
        /** Indicates whether the sales document has been sent; read-only here. */
        this.addField(AdTools.newAdFieldBoolean("enviado", "Enviado").putReadOnly());
        /** Date the sales document was sent; maintained by the send workflow. */
        this.addField(AdTools.newAdFieldDate("enviado_data", "Enviado Em").putReadOnly());
        /** Stored client code used to resolve joined customer details. */
        this.addField(AdTools.newAdFieldChars("cliente", "Cliente - Cod.", 8));
        /** Customer legal/full name from the clients join. */
        this.addField(AdTools.newAdFieldChars("clients.nome", "Cliente - Nome.", 60));
        /** Customer trade name from the clients join. */
        this.addField(AdTools.newAdFieldChars("clients.fantasia", "Cliente - Fantasia.", 60));
        /** Additional discount amount applied outside individual line items. */
        this.addField(AdTools.newAdFieldNumeric("out_desc", "Out. Descontos"));
        /** Additional surcharge amount applied outside individual line items. */
        this.addField(AdTools.newAdFieldNumeric("out_acresc", "Out. Acréscimos"));
        /** Aggregate item subtotal; calculated by the sales workflow. */
        this.addField(AdTools.newAdFieldNumeric("subtotal", "SubTotal").putReadOnly());
        /** Aggregate discount from item rows; read-only summary. */
        this.addField(AdTools.newAdFieldNumeric("desc_itens", "Desc. Itens").putReadOnly());
        /** Aggregate surcharge from item rows; read-only summary. */
        this.addField(AdTools.newAdFieldNumeric("acresc_itens", "Acresc. Itens").putReadOnly());
        /** Final sales total; maintained by the sales workflow. */
        this.addField(AdTools.newAdFieldNumeric("total", "Total").putReadOnly());
        /** Stored payment-term code used to resolve its description. */
        this.addField(AdTools.newAdFieldChars("cond_pagamento", "Cond. Pgto - Cod.", 4));
        /** Payment-term name from the payment-terms join. */
        this.addField(AdTools.newAdFieldChars("payment_terms.nome", "Cond. Pgto - Nome.", 45));
        /** Sales-level notes (up to 400 characters). */
        this.addField(AdTools.newAdFieldChars("obs", "Obs", 400));
        /** Opens line items filtered by this pre-order's code. */
        this.addDetail({
            setup: {
                module: AdModules.SALES_ITEMS,
                scopeList: [AdScope.ALL],
                filterList: [{ linked: { name: "prepedido", upon: "codigo" } }],
            },
            title: "Itens",
        });
        /** Adds the outbound action to the register's custom editor actions. */
        this._qinEnviar.addActionMain(this._actEnviar);
        this.addAct(this._qinEnviar);
        this.prepare();
    }
}
