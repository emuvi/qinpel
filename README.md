# Qinpel

Qinpel (*Quick Interface to Power Intelligence*) is the comprehensive information platform of **Pointel**, comprising a backend server, a web desktop frontend, a native workstation agent, shared libraries, operational routines and utilities, and user applications.

## Repository Structure & Architecture

Subproject directories follow a prefix convention by role:

* `qin_*`: Core systems and shared libraries
* `qia_*`: User applications and interfaces
* `qir_*`: Operational routines and utilities

### How Components Connect

* **Frontend & UI dependency chain**: `qin_soul` -> `qin_desk` -> `qin_case` -> `qia_*` applications.
* **Backend hosting & coordination**: `qin_sunset` serves `qin_desk` and `qin_soul` under `/pub/*`, user applications under `/app/*`, Groovy scripts under `/giz/*`, and coordinates workstation agents (`qin_suntel`) via `/tel/*`.
* **Infrastructure routines**: `qir_pgback` and `qir_apes` provide standalone PostgreSQL backup/restore and client-specific operational scripts.

## Subprojects

### Core Systems

* **[QinDesk](./qin_desk)** (`TypeScript / Webpack`): The web desktop frontend and user application manager for the Pointel information platform. Provides the workspace (`QinWindow`), draggable/resizable iframe windows (`QinFrame`), authentication and launcher bundles (`index`, `desk`, `login`), i18n (`pt-BR`), and typed Axios API talkers (`APP`, `BAS`, `CMD`, `DIR`, `GIZ`, `MIG` + `aux`, `REG` + `aux`, `UTL` + `aux`, and `WAY`).
* **[QinSunset](./qin_sunset)** (`Java 21 / Maven / Jetty 11`): The backend server of Qinpel and the base of the Pointel information platform (incorporating `wiz_jarch`). Exposes 11 service modules: public files (`PUB`), user applications (`APP`), authorized filesystem access (`DIR`), command dispatching and monitoring (`CMD`), multi-DBMS database storage (`BAS`), structured register CRUD (`REG`), versioned database schema migrations (`MIG` — see [MIGRATIONS.md](./qin_sunset/MIGRATIONS.md)), Groovy 4 script execution (`GIZ`), remote workstation agent coordination (`TEL`), auth/session/config utilities (`UTL`), and runtime configuration management (`WAY`). Supports PostgreSQL, MySQL/MariaDB, SQLite, HSQLDB, Apache Derby, and Firebird.
* **[QinSunTel](./qin_suntel)** (`C / CMake / WinHTTP`): A lightweight native C workstation agent designed to run locally on Qinpel users' machines to execute local operations for technical support, operational assistance, informational workflows, and distributed systems management coordinated across QinSunset, QinDesk, and AbDesk (currently implementing persistent local `uid` management and hourly `/tel/live` heartbeats).

### Applications & Interfaces

* **[AbDesk](./qia_abdesk)** (`TypeScript / Webpack`): (*Abracadabra Desktop*) Administrative user interface covering all common QinDesk and QinSunset platform modules (`APP`, `BAS`, `CMD`, `DIR`, `GIZ`, `MIG`, `REG`, `UTL`, and `WAY`), including full database migration management (`Status`, `Definitions`, `Register`, `Execute`, `History`, `Maintenance`, and `Ensure`).
* **[AdMister](./qia_admister)** (`TypeScript / Webpack`): (*Administration Profession*) Both a business administration application/launcher and a reusable CRUD/master-detail register library (`AdRegister`), incorporating the **Pessoas** (business entities, locations, people, and groups) and **Vendas** (clients, products, prices, payment terms, sales/pre-orders, and items) modules along with server-side Groovy (`giz`) scripts.
* **[QiaScaffold](./qia_scaffold)** (`TypeScript / Webpack`): Minimal starter template for developing new `qia_*` user interface applications on the Qinpel platform.

### Libraries

* **[QinSoul](./qin_soul)** (`TypeScript / Webpack`): Zero-dependency core TypeScript foundation library (`QinSkin`, `QinHead`, `QinArms`, `QinBody`, `QinLegs`, `QinFoot`, and shared backend API types), browser bundle (`window.QinSoul`), and canonical source of the shared Python build/packaging automation scripts (`builder.py`, `cleaner.py`, `mk_all.py`, `packer.py`, `put_on.py`, `qin_magic.py`).
* **[QinCase](./qin_case)** (`TypeScript`): Graphical UI component library built on `QinSoul` and typed against `QinDesk`, offering layout containers, data/numeric/filesystem inputs, dynamic editor factories (`QinMutants`), menus, and the auto-generated `QinAsset` icon catalog (`mk_assets.py`).

### Utilities & Routines

* **[QirApes](./qir_apes)** (`Python 3.10+ / Poetry`): (*Qinpel Routines for Applications on Events of Specials*) Client-specific PostgreSQL operational routines for special business events (such as batch price-group adjustments and derived price-table recalculations via `QIR_DTCASE_LINK`).
* **[PGBack](./qir_pgback)** (`Python 3 / Shell / systemd`): PostgreSQL backup, global object preservation (`pg_dumpall --globals-only`), weekday rotation, periodic/offline-emergency daemons (`autobackup.py`, `automagic.py`), and database restoration scripts.

## Build & Deployment

### Prerequisites

* **Java 21** and **Maven** (`qin_sunset`)
* **Node.js** and **npm** (TypeScript projects: `qin_soul`, `qin_desk`, `qin_case`, `qia_*`)
* **Python 3** (root orchestration scripts and `qir_pgback`; **Python 3.10+** and **Poetry** for `qir_apes`)
* **PostgreSQL client tools** (`psql`, `pg_dump`, `pg_dumpall`, `pg_restore` — for `qir_pgback`, optional)
* **CMake (>= 3.16)** and a Windows C compiler (`qin_suntel`, optional)

### Root Automation Scripts

* **[`run_all_magics.py`](./run_all_magics.py)**: Runs `qin_magic.py` across TypeScript subprojects to sync shared build/packaging scripts from `qin_soul` and regenerate `put_test.py` and `put_prod.py`.
* **[`put_all_test.py`](./put_all_test.py)**: Builds and deploys `qin_sunset`, libraries, `qin_desk`, and `qia_*` applications into `./dist/test/` (`pub/`, `app/`, `giz/`; processed in reverse alphabetical order so core dependencies build before applications; uses `setup-test.json` on port `8080`).
* **[`put_all_prod.py`](./put_all_prod.py)**: Builds and deploys the platform in production mode into `./dist/prod/` (uses `setup-prod.json` on port `80`).

### Running QinSunset

Start the server from `./dist/test/` or `./dist/prod/` via:

* **Windows**: `start.bat`
* **Linux / macOS**: `./start.sh`
* **Direct JAR execution**: `java -jar qin_sunset.jar [options]` (configured via `setup.json`, `bases.json`, `users.json`, and `groups.json`; `/` redirects to `/pub/qin_desk/index.html`)

## License

The subprojects carrying a `LICENSE.txt` file are licensed under the GNU Lesser General Public License v3.0 (`LGPL-3.0-only`). See each subproject's `LICENSE.txt` for details.
