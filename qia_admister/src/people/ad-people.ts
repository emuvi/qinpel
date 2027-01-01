import { AdExpect, AdModule, AdModules, AdRegBased, AdRegister, AdTools } from "../all";
import { Qine } from "qin_case";
import { Registry } from "qin_soul";

/** Database/base currently selected in the Qinpel window. */
const base = Qine.qinpel.window.loadConfig(Qine.qinpel.ours.consts.QIN_BASE_SELECTED);

/** Primary table metadata for the people module. */
export const tableHead = AdModules.PEOPLE.tableHead;

/** Registry target combining the active base with the people table. */
export const registry: Registry = { base, tableHead };

/** Shared query configuration for this register; it has no extra joins or filters. */
export const regBased: AdRegBased = { registry };

/**
 * Master CRUD form for people and organization contacts.
 *
 * The Principal tab stores the keyed person identity, active/status flags,
 * legal/fantasy names, legal nature, tax identifiers, and birthday. The
 * Contact tab stores the preferred form of address and contact name. Role
 * flags let one person record represent a potential, client, supplier,
 * carrier, employee, or consultant.
 */
export class AdPeople extends AdRegister {
    /** Adds the principal and contact sections, then prepares the register. */
    public constructor(module: AdModule, expect: AdExpect) {
        super(module, expect, regBased);
        /** Begins the primary identity and classification section. */
        this.addTab("Principal");
        /** Person identifier (up to eight characters), used as the row key. */
        this.addField(AdTools.newAdFieldChars("codigo", "Código", 8).putKey());
        /** Standard yes/no active flag for this person record. */
        this.addField(AdTools.newAdFieldAtivo());
        /** Whether the person is a prospective business contact. */
        this.addField(AdTools.newAdFieldBoolean("potencial", "Potencial"));
        /** Whether the person has the client role. */
        this.addField(AdTools.newAdFieldBoolean("cliente", "Cliente"));
        /** Whether the person has the supplier role. */
        this.addField(AdTools.newAdFieldBoolean("fornecedor", "Fornecedor"));
        /** Whether the person has the carrier/transport-company role. */
        this.addField(AdTools.newAdFieldBoolean("transportadora", "Transportadora"));
        /** Whether the person is an employee/collaborator. */
        this.addField(AdTools.newAdFieldBoolean("colaborador", "Colaborador"));
        /** Whether the person has the consultant role. */
        this.addField(AdTools.newAdFieldBoolean("consultor", "Consultor"));
        /** Legal/full name (up to 80 characters). */
        this.addField(AdTools.newAdFieldChars("nome", "Nome", 80));
        /** Informal or trade name (up to 60 characters). */
        this.addField(AdTools.newAdFieldChars("fantasia", "Fantasia", 60));
        /** Selects whether the person is an individual or legal entity. */
        this.addField(AdTools.newAdFieldCombo("natureza", "Natureza", naturezaFieldItems));
        /** Brazilian corporate/personal tax identifier. */
        this.addField(AdTools.newAdFieldChars("cnpjcpf", "CNPJ/CPF", 20));
        /** State registration identifier, when applicable. */
        this.addField(AdTools.newAdFieldChars("insestadual", "Ins. Estadual", 20));
        /** Birthday or founding date associated with the person record. */
        this.addField(AdTools.newAdFieldDate("aniversario", "Aniversário"));
        /** Begins the contact and preferred-address section. */
        this.addTab("Contato");
        /** Suggested form of address used when addressing the contact. */
        this.addField(
            AdTools.newAdFieldSuggestion("tratamento", "Tratamento", 18, tratamentoFieldItems)
        );
        /** Name of the primary contact person (up to 45 characters). */
        this.addField(AdTools.newAdFieldChars("contato", "Contato", 45));
        this.prepare();
    }
}

/** Values offered for the person's legal nature: individual or legal entity. */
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

/** Suggested Portuguese forms of address for the contact field. */
const tratamentoFieldItems = ["Você", "Senhor", "Senhora"];
