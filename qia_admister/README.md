# AdMister

AdMister (*Administration Profession*) is both a business administration application and launcher on the Qinpel platform — built with TypeScript and Webpack on [`qin_case`](../qin_case) and [`qin_soul`](../qin_soul) — and a reusable TypeScript library ([`src/all.ts`](./src/all.ts)) providing the `AdRegister` CRUD/master-detail framework and shared administrative helpers.

## Usage & Frame Options

Opening AdMister without an `AdSetup` frame option launches the main `AdMister` panel ([`src/index.ts`](./src/index.ts)), displaying the grouped `AdMenu` launcher for all built-in **Pessoas** and **Vendas** modules alongside an embedded QinDesk panel for additional `AdMister`-grouped apps and database selection (`QIN_BASES`).

Individual modules can be opened directly via QinDesk's `AdSetup` frame option (using `AdTools.newAdSetupOption(module, scopeList, filterList?, fixedList?)`), handled by `adMenuStartUp` ([`src/ad-menu.ts`](./src/ad-menu.ts), [`src/ad-tools.ts`](./src/ad-tools.ts)).

## Modules

### Pessoas ([`src/people`](./src/people))

Tools for company people and location data (formerly the `AdPeople` application):

* **Negócios** (`AdBusiness` — `negocios`, [`src/people/ad-business.ts`](./src/people/ad-business.ts))
* **Região** (`AdRegion` — `regioes`, [`src/people/ad-region.ts`](./src/people/ad-region.ts))
* **Países** (`AdNation` — `paises`, [`src/people/ad-nation.ts`](./src/people/ad-nation.ts))
* **Estados** (`AdState` — `estados`, [`src/people/ad-state.ts`](./src/people/ad-state.ts))
* **Cidades** (`AdCity` — `cidades`, [`src/people/ad-city.ts`](./src/people/ad-city.ts))
* **Bairros** (`AdDistrict` — `bairros`, [`src/people/ad-district.ts`](./src/people/ad-district.ts))
* **Grupos de Pessoas** (`AdPeopleGroup` — `grupos_pessoas`, [`src/people/ad-people-group.ts`](./src/people/ad-people-group.ts))
* **SubGrupos de Pessoas** (`AdPeopleSubGroup` — `subgrupos_pessoas`, [`src/people/ad-people-subgroup.ts`](./src/people/ad-people-subgroup.ts))
* **Pessoas** (`AdPeople` — `pessoas`, [`src/people/ad-people.ts`](./src/people/ad-people.ts))

### Vendas ([`src/sales`](./src/sales))

Tools for company sales data (formerly the `AdSales` application):

* **Clientes** (`AdClients` — `pessoas`, [`src/sales/ad-clients.ts`](./src/sales/ad-clients.ts))
* **Produtos** (`AdProducts` — `produtos`, [`src/sales/ad-products.ts`](./src/sales/ad-products.ts))
* **Grupos de Produtos** (`AdProductsGroup` — `grupos_produtos`, [`src/sales/ad-products-group.ts`](./src/sales/ad-products-group.ts))
* **SubGrupos de Produtos** (`AdProductsSubGroup` — `subgrupos_produtos`, [`src/sales/ad-products-subgroup.ts`](./src/sales/ad-products-subgroup.ts))
* **Preços** (`AdPrices` — `precos`, [`src/sales/ad-prices.ts`](./src/sales/ad-prices.ts))
* **Condições de Pagamento** (`AdPaymentTerms` — `condicoes_pagamento`, [`src/sales/ad-payment-terms.ts`](./src/sales/ad-payment-terms.ts))
* **Vendas** (`AdSales` — `prepedidos`, [`src/sales/ad-sales.ts`](./src/sales/ad-sales.ts)): Pre-order management with `Itens` master-detail link to `AdSalesItems` and an `Enviar` action invoking `admister/send-sale.giz`.
* **Vendas Itens** (`AdSalesItems` — `itens_prepedidos`, [`src/sales/ad-sales-items.ts`](./src/sales/ad-sales-items.ts))

## Core Framework & Library (`src/all.ts`)

Reusable components exported via [`src/all.ts`](./src/all.ts) (`main: ./build/all.js`, `types: ./types/all.d.ts`):

* **`AdRegister`** ([`src/ad-register.ts`](./src/ad-register.ts)) and its UI/data parts (`AdRegBar`, `AdRegEditor`, `AdRegSearch`, `AdRegTable`, `AdRegModel`, `AdRegLoader`, `AdRegCalls`, `AdRegBased`): Full CRUD register screen supporting single, vertical-split, and horizontal-split layouts (with persisted splitter ratios), permission/action scopes (`AdScope`: `ALL`, `INSERT`, `SEARCH`, `NOTICE`, `RELATE`, `MUTATE`, `DELETE`), table joins (`AdJoined`), master-detail views (`AdRegDetail`), and custom toolbar actions.
* **Menu, Metadata & Builders**: `AdMenu` / `adMenuStartUp` ([`src/ad-menu.ts`](./src/ad-menu.ts)), `AdModules` ([`src/ad-modules.ts`](./src/ad-modules.ts)), `AdNames` ([`src/ad-names.ts`](./src/ad-names.ts)), `AdTools` ([`src/ad-tools.ts`](./src/ad-tools.ts)), `AdExpect` ([`src/ad-expect.ts`](./src/ad-expect.ts)), `AdField` ([`src/ad-field.ts`](./src/ad-field.ts)), `AdApprise` ([`src/ad-apprise.ts`](./src/ad-apprise.ts)), and query builders (`AdInsert`, `AdSelect`, `AdUpdate`, `AdDelete`).

## GIZ Server Scripts (`giz/`)

* **[`giz/send-sale.giz`](./giz/send-sale.giz)**: Groovy script executed by QinSunset (`admister/send-sale.giz`) from `AdSales`'s `Enviar` action. Validates that the pre-order has not yet been sent, checks mobile representative registration (`mobile_vendedores`) and order items (`itens_prepedidos`), formats the `.ped` payload, inserts it into `mobile_arquivos`, and marks the pre-order as sent (`enviado = 'S'`) inside a database transaction.

## Project Structure

* `src/`: Core framework (`ad-*.ts`), barrel export (`all.ts`), app entrypoint (`index.ts`), and domain modules (`people/`, `sales/`)
* `giz/`: Server-side Groovy scripts (`send-sale.giz`)
* `public/`: Web entry files (`index.html`, `manifest.json`, `favicon.ico`) and Webpack bundle (`index.js`)
* `design/`: Source icons (`admister.svg`, `admister.png`, `admister.ico`)
* `build/` and `types/`: Compiled JavaScript and TypeScript declarations generated by `tsc`

## Build & Deployment

### Prerequisites

* **Node.js** and **npm**
* **Python 3**
* Local workspace packages [`qin_soul`](../qin_soul) and [`qin_case`](../qin_case)

### Automation Scripts

Run from inside `qia_admister/`:

* `python builder.py`: Installs npm dependencies if `node_modules` is missing, runs `mk_all.py` (which regenerates `src/all.ts` from top-level `src/*.ts` exports), and compiles TypeScript (`npx tsc`).
* `python packer.py`: Bundles `./build/index.js` into `./public/index.js` via Webpack.
* `python put_test.py`: Builds, packs (`development`), and publishes `./public` to `../dist/test/app/admister` and `./giz` to `../dist/test/giz/admister`.
* `python put_prod.py`: Builds, packs (`production`), and publishes `./public` to `../dist/prod/app/admister` and `./giz` to `../dist/prod/giz/admister`.
* `python cleaner.py`: Removes `build/`, `types/`, `node_modules/`, and `package-lock.json`.
* `python qin_magic.py`: Syncs shared build/packaging scripts from `../qin_soul` and regenerates `put_test.py` and `put_prod.py`.

## License

Licensed under the GNU Lesser General Public License v3.0 (`LGPL-3.0-only`). See [LICENSE.txt](./LICENSE.txt) for details.
