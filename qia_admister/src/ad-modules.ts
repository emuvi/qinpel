import { QinAsset } from "qin_case";
import { AdModule } from "./ad-tools";

/**
 * Shared metadata for the built-in AdMister modules.
 *
 * Each constant names the module, selects its launcher icon, and points to
 * the primary database table. The client modules may intentionally reuse a
 * table while presenting a specialized title and icon.
 */
export class AdModules {

    /** Company/business records. */
    static BUSINESS: AdModule = {
        appName: "admister",
        title: "Negócios",
        icon: QinAsset.FaceBusiness,
        tableHead: { name: "negocios" },
    };

    /** Geographic regions. */
    static REGION: AdModule = {
        appName: "admister",
        title: "Região",
        icon: QinAsset.FaceRegion,
        tableHead: { name: "regioes" },
    };

    /** Countries. */
    static NATION: AdModule = {
        appName: "admister",
        title: "Países",
        icon: QinAsset.FaceGlobe,
        tableHead: { name: "paises" },
    };

    /** States or equivalent subdivisions. */
    static STATE: AdModule = {
        appName: "admister",
        title: "Estados",
        icon: QinAsset.FaceState,
        tableHead: { name: "estados" },
    };

    /** Cities. */
    static CITY: AdModule = {
        appName: "admister",
        title: "Cidades",
        icon: QinAsset.FaceCity,
        tableHead: { name: "cidades" },
    };

    /** Neighborhoods or districts. */
    static DISTRICT: AdModule = {
        appName: "admister",
        title: "Bairros",
        icon: QinAsset.FaceDistrict,
        tableHead: { name: "bairros" },
    };

    /** People records. */
    static PEOPLE: AdModule = {
        appName: "admister",
        title: "Pessoas",
        icon: QinAsset.FacePeople,
        tableHead: { name: "pessoas" },
    };

    /** People groups. */
    static PEOPLE_GROUP: AdModule = {
        appName: "admister",
        title: "Grupos de Pessoas",
        icon: QinAsset.FacePeopleGroup,
        tableHead: { name: "grupos_pessoas" },
    };

    /** People subgroups. */
    static PEOPLE_SUBGROUP: AdModule = {
        appName: "admister",
        title: "SubGrupos de Pessoas",
        icon: QinAsset.FacePeopleSubgroup,
        tableHead: { name: "subgrupos_pessoas" },
    };

    /** Client-facing view of people records. */
    static CLIENTS: AdModule = {
        appName: "admister",
        title: "Clientes",
        icon: QinAsset.FaceCostumer,
        tableHead: { name: "pessoas" },
    };

    /** Product records. */
    static PRODUCTS: AdModule = {
        appName: "admister",
        title: "Produtos",
        icon: QinAsset.FaceProduct,
        tableHead: { name: "produtos" },
    };

    /** Product groups. */
    static PRODUCTS_GROUP: AdModule = {
        appName: "admister",
        title: "Grupos de Produtos",
        icon: QinAsset.FaceProductGroup,
        tableHead: { name: "grupos_produtos" },
    };

    /** Product subgroups. */
    static PRODUCTS_SUBGROUP: AdModule = {
        appName: "admister",
        title: "SubGrupos de Produtos",
        icon: QinAsset.FaceProductSubgroup,
        tableHead: { name: "subgrupos_produtos" },
    };

    /** Price records. */
    static PRICES: AdModule = {
        appName: "admister",
        title: "Preços",
        icon: QinAsset.FacePrices,
        tableHead: { name: "precos" },
    };

    /** Payment-term records. */
    static PAYMENT_TERMS: AdModule = {
        appName: "admister",
        title: "Condições de Pagamento",
        icon: QinAsset.FaceCheckbook,
        tableHead: { name: "condicoes_pagamento" },
    };

    /** Sales/pre-order records. */
    static SALES: AdModule = {
        appName: "admister",
        title: "Vendas",
        icon: QinAsset.FaceSales,
        tableHead: { name: "prepedidos" },
    };

    /** Line items belonging to sales/pre-orders. */
    static SALES_ITEMS: AdModule = {
        appName: "admister",
        title: "Vendas Itens",
        icon: QinAsset.FaceSalesItems,
        tableHead: { name: "itens_prepedidos" },
    };
    
}
