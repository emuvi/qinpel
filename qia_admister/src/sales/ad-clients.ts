import { AdExpect, AdModule, AdModules, AdRegBased, AdRegister, AdTools } from "../all";
import { Qine } from "qin_case";
import { Registry } from "qin_soul";

/** Database/base currently selected in the Qinpel window. */
const base = Qine.qinpel.window.loadConfig(Qine.qinpel.ours.consts.QIN_BASE_SELECTED);

/** Primary table metadata; clients are a sales-specific view of people rows. */
export const tableHead = AdModules.CLIENTS.tableHead;

/** Registry target combining the active base with the shared people table. */
export const registry: Registry = { base, tableHead };

/**
 * Sales-client query configuration.
 *
 * Joins resolve group/subgroup, city/district, region, and payment-term names
 * from the corresponding stored codes. The aliases used here also qualify
 * joined fields in the editor and select requests.
 */
export const regBased: AdRegBased = {
    registry,
    joinList: [
        {
            module: AdModules.PEOPLE_GROUP,
            alias: "people_group",
            filterList: [{ linked: { name: "grupo", upon: "codigo" } }],
        },
        {
            module: AdModules.PEOPLE_SUBGROUP,
            alias: "people_subgroup",
            filterList: [
                { linked: { name: "grupo", upon: "grupo" } },
                { linked: { name: "subgrupo", upon: "codigo" } },
            ],
        },
        {
            module: AdModules.CITY,
            alias: "city",
            filterList: [{ linked: { name: "cidade", upon: "codigo" } }],
        },
        {
            module: AdModules.DISTRICT,
            alias: "district",
            filterList: [
                { linked: { name: "cidade", upon: "cidade" } },
                { linked: { name: "bairro", upon: "codigo" } },
            ],
        },
        {
            module: AdModules.REGION,
            alias: "region",
            filterList: [{ linked: { name: "regiao", upon: "codigo" } }],
        },
        {
            module: AdModules.PAYMENT_TERMS,
            alias: "payment_terms",
            filterList: [{ linked: { name: "cond_pagamento", upon: "codigo" } }],
        },
    ],
};

/**
 * Sales-facing CRUD form for customer records stored in the people table.
 *
 * The Principal tab contains customer identity/classification, the Contact
 * tab contains communication methods, the Endereço tab contains postal and
 * location data, and the Vendas tab contains default pricing/payment settings.
 * Joined names are informational fields supplied by `regBased`.
 */
export class AdClients extends AdRegister {
    /** Configures the four client sections and then prepares the register. */
    public constructor(module: AdModule, expect: AdExpect) {
        super(module, expect, regBased);
        /** Begins legal identity and customer classification fields. */
        this.addTab("Principal");
        /** Person code (up to eight characters), used as the row key. */
        this.addField(AdTools.newAdFieldChars("codigo", "Código", 8).putKey());
        /** Standard yes/no active flag for the underlying person record. */
        this.addField(AdTools.newAdFieldAtivo());
        /** Indicates whether this contact is still a sales prospect. */
        this.addField(AdTools.newAdFieldBoolean("potencial", "Potencial"));
        /** Indicates whether this person is classified as a client. */
        this.addField(AdTools.newAdFieldBoolean("cliente", "Cliente"));
        /** Legal/full name (up to 80 characters). */
        this.addField(AdTools.newAdFieldChars("nome", "Nome", 80));
        /** Informal or trade name (up to 60 characters). */
        this.addField(AdTools.newAdFieldChars("fantasia", "Fantasia", 60));
        /** Selects individual (`F`) or legal entity (`J`). */
        this.addField(AdTools.newAdFieldCombo("natureza", "Natureza", naturezaFieldItems));
        /** Brazilian corporate/personal tax identifier. */
        this.addField(AdTools.newAdFieldChars("cnpjcpf", "CNPJ/CPF", 20));
        /** State registration identifier, when applicable. */
        this.addField(AdTools.newAdFieldChars("insestadual", "Ins. Estadual", 20));
        /** Birthday or founding date associated with the customer. */
        this.addField(AdTools.newAdFieldDate("aniversario", "Aniversário"));
        /** Stored people-group code used to resolve the group's name. */
        this.addField(AdTools.newAdFieldChars("grupo", "Grupo - Cód.", 2));
        /** Group name from the people-group join; display-only. */
        this.addField(AdTools.newAdFieldChars("people_group.nome", "Grupo - Nome", 60));
        /** Stored subgroup code, scoped by the selected group code. */
        this.addField(AdTools.newAdFieldChars("subgrupo", "SubGrupo - Cód.", 3));
        /** Subgroup name from the people-subgroup join; display-only. */
        this.addField(AdTools.newAdFieldChars("people_subgroup.nome", "SubGrupo - Nome", 60));
        /** Additional customer notes (up to 120 characters). */
        this.addField(AdTools.newAdFieldChars("obs", "Obs", 120));
        /** Begins contact person and communication channels. */
        this.addTab("Contato");
        /** Suggested form of address for the primary contact. */
        this.addField(AdTools.newAdFieldSuggestion("tratamento", "Tratamento", 18, tratamentoSuggestions));
        /** Primary contact person's name. */
        this.addField(AdTools.newAdFieldChars("contato", "Contato", 45));
        /** Contact person's job title or role. */
        this.addField(AdTools.newAdFieldChars("cargo", "Cargo", 40));
        /** Birthday of the named contact, if maintained. */
        this.addField(AdTools.newAdFieldDate("contato_aniversario", "Cont. Aniversário"));
        /** Type/category for telephone number 1. */
        this.addField(AdTools.newAdFieldSuggestion("tipo_fone1", "Tipo Tel 1", 18, typeContactSuggestions));
        /** Telephone number 1. */
        this.addField(AdTools.newAdFieldChars("fone1", "Telefone 1", 25));
        /** Type/category for telephone number 2. */
        this.addField(AdTools.newAdFieldSuggestion("tipo_fone2", "Tipo Tel 2", 18, typeContactSuggestions));
        /** Telephone number 2. */
        this.addField(AdTools.newAdFieldChars("fone2", "Telefone 2", 25));
        /** Type/category for telephone number 3. */
        this.addField(AdTools.newAdFieldSuggestion("tipo_fone3", "Tipo Tel 3", 18, typeContactSuggestions));
        /** Telephone number 3. */
        this.addField(AdTools.newAdFieldChars("fone3", "Telefone 3", 25));
        /** Type/category for email address 1. */
        this.addField(AdTools.newAdFieldSuggestion("tipo_email1", "Tipo EMail 1", 18, typeContactSuggestions));
        /** Email address 1. */
        this.addField(AdTools.newAdFieldChars("email1", "EMail 1", 25));
        /** Type/category for email address 2. */
        this.addField(AdTools.newAdFieldSuggestion("tipo_email2", "Tipo EMail 2", 18, typeContactSuggestions));
        /** Email address 2. */
        this.addField(AdTools.newAdFieldChars("email2", "EMail 2", 25));
        /** Type/category for email address 3. */
        this.addField(AdTools.newAdFieldSuggestion("tipo_email3", "Tipo EMail 3", 18, typeContactSuggestions));
        /** Email address 3. */
        this.addField(AdTools.newAdFieldChars("email3", "EMail 3", 25));
        /** Type/category for website 1. */
        this.addField(AdTools.newAdFieldSuggestion("tipo_website1", "Tipo WebSite 1", 18, typeContactSuggestions));
        /** Website URL or address 1. */
        this.addField(AdTools.newAdFieldChars("website1", "WebSite 1", 25));
        /** Type/category for website 2. */
        this.addField(AdTools.newAdFieldSuggestion("tipo_website2", "Tipo WebSite 2", 18, typeContactSuggestions));
        /** Website URL or address 2. */
        this.addField(AdTools.newAdFieldChars("website2", "WebSite 2", 25));
        /** Type/category for website 3. */
        this.addField(AdTools.newAdFieldSuggestion("tipo_website3", "Tipo WebSite 3", 18, typeContactSuggestions));
        /** Website URL or address 3. */
        this.addField(AdTools.newAdFieldChars("website3", "WebSite 3", 25));
        /** Begins postal address and geographic reference fields. */
        this.addTab("Endereço");
        /** Suggested address category, such as a work or home address. */
        this.addField(AdTools.newAdFieldSuggestion("tipo_endereco", "Tipo Endereço", 18, typeContactSuggestions));
        /** Postal/ZIP code. */
        this.addField(AdTools.newAdFieldChars("cep", "CEP", 10));
        /** Stored city code used by the city and district joins. */
        this.addField(AdTools.newAdFieldChars("cidade", "Cidade - Cód.", 6));
        /** Joined city name; display-only. */
        this.addField(AdTools.newAdFieldChars("city.nome", "Cidade - Nome", 60));
        /** Nation code associated with the selected city, from the city row. */
        this.addField(AdTools.newAdFieldChars("city.pais", "Cidade - Pais", 4));
        /** State code associated with the selected city, from the city row. */
        this.addField(AdTools.newAdFieldChars("city.estado", "Cidade - Estado", 4));
        /** Stored district code, paired with the city code for its join. */
        this.addField(AdTools.newAdFieldChars("bairro", "Bairro - Cód.", 4));
        /** Joined district/neighborhood name; display-only. */
        this.addField(AdTools.newAdFieldChars("district.nome", "Bairro - Nome", 60));
        /** Stored region code used by the region join. */
        this.addField(AdTools.newAdFieldChars("regiao", "Região - Cód.", 4));
        /** Joined region name; display-only. */
        this.addField(AdTools.newAdFieldChars("region.nome", "Região - Nome", 60));
        /** Suggested street prefix/type (for example, street or avenue). */
        this.addField(AdTools.newAdFieldSuggestion("logradouro", "Logradouro", 10, typeStreetSuggestions));
        /** Street or road name (up to 80 characters). */
        this.addField(AdTools.newAdFieldChars("endereco", "Endereço", 80));
        /** Street/building number. */
        this.addField(AdTools.newAdFieldChars("numero", "Número", 10));
        /** Additional address details such as unit or suite. */
        this.addField(AdTools.newAdFieldChars("complemento", "Complemento", 50));
        /** Begins customer defaults used by sales workflows. */
        this.addTab("Vendas");
        /** Primary price-table code assigned to this client. */
        this.addField(AdTools.newAdFieldChars("tabela_preco", "Tab. Preço", 6));
        /** Optional secondary price-table code. */
        this.addField(AdTools.newAdFieldChars("tabela_secundaria", "Tab. Secundária", 6));
        /** Stored payment-term code used by the payment-terms join. */
        this.addField(AdTools.newAdFieldChars("cond_pagamento", "Cond. Pgto - Cód.", 4));
        /** Joined payment-term description; display-only. */
        this.addField(AdTools.newAdFieldChars("payment_terms.nome", "Cond. Pgto - Nome", 45));
        /** Customer credit limit or credit amount. */
        this.addField(AdTools.newAdFieldChars("credito", "Crédito", 6));
        /** Notes describing the customer's credit arrangement. */
        this.addField(AdTools.newAdFieldChars("credito_obs", "Crédito - Obs", 250));
        this.prepare();
    }
}

/** Choices for classifying a client as an individual or legal entity. */
const naturezaFieldItems = [
    {
        title: "",
        value: "",
    },
    {
        title: "Física",
        value: "F",
    },
    {
        title: "Jurídica",
        value: "J",
    },
];

/** Suggested Portuguese forms of address for the primary contact. */
const tratamentoSuggestions = ["Você", "Senhor", "Senhora"];
/** Suggested labels shared by telephone, email, website, and address categories. */
const typeContactSuggestions = ["Pessoal", "Profissional"];
/** Common Portuguese abbreviations for street/road types. */
const typeStreetSuggestions = ["R.", "AV.", "AL.", "LOT.", "TV.", "SER.", "ROD.", "PCA."];
