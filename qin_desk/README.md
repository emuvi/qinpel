# QinDesk

QinDesk is the frontend of **Qinpel** (*Quick Interface to Power Intelligence*) and the web desktop and user application manager for the Pointel information platform. It is built with TypeScript and Webpack using [`qin_soul`](../qin_soul), `axios`, and `crypto-js`, served by [`qin_sunset`](../qin_sunset) at `/pub/qin_desk/index.html` (the default `/` redirect target), and exposes runtime TypeScript declarations (`./types/main.d.ts` and `./build/main.js` via [`src/main.ts`](./src/main.ts)) consumed by [`qin_case`](../qin_case) and user applications (`qia_*`).

## Web Entry Points

[`webpack.config.js`](./webpack.config.js) builds three browser bundles into `public/`:

* **`index.html` / `index.js`** ([`src/index.ts`](./src/index.ts)): Boots the root desktop (`QinWindow`), rendering the scrollable workspace and the top-left Qinpel launcher button (click opens/focuses `/pub/qin_desk/desk.html`; Shift-click requests fullscreen).
* **`desk.html` / `desk.js`** ([`src/desk.ts`](./src/desk.ts)): Checks authentication via `qinpel.window.needToEnter()`; redirects to `./login.html` when logged out or mounts `QinDesk` listing authorized top-level apps (manifests without a `group`) and platform configurations (`DEV_TOOLS`, `QIN_BASES`).
* **`login.html` / `login.js`** ([`src/login.ts`](./src/login.ts)): Login page authenticating via `qinpel.window.tryEnter(user, pass)` and navigating to `./desk.html` upon success.

## Core Runtime Architecture

* **`Qinpel`** ([`src/qinpel.ts`](./src/qinpel.ts)): Runtime bridge attached to each application `iframe` (`window.frameElement.qinpel`), exposing `window` (`QinWindow`), `frame` (`QinFrame`), `talk` (`QinTalker`), `ours` (`QinOurs`), and `tr()`.
* **`QinWindow`** ([`src/qin-window.ts`](./src/qin-window.ts)): Desktop workspace manager handling frame lifecycle (`newFrame`, `getFrame`, `delFrame`, z-order focus), authentication (`tryEnter`, `needToEnter`, `exit`), Axios headers (`Qinpel-Token`, `Accept-Language`), `localStorage` configuration persistence (`saveConfig`, `loadConfig`), and i18n dictionary loading ([`src/dics/pt-BR.ts`](./src/dics/pt-BR.ts)).
* **`QinFrame`** ([`src/qin-frame.ts`](./src/qin-frame.ts), [`src/qin-frame-dialog.ts`](./src/qin-frame-dialog.ts), [`src/qin-frame-popup.ts`](./src/qin-frame-popup.ts)): Draggable, resizable, minimizable, and maximizable iframe window for apps, with persisted responsive bounds, frame options, status bar notifications (`statusInfo`, `statusError`), dialogs, popups, and focus hooks.
* **`QinDesk`** ([`src/qin-desk.ts`](./src/qin-desk.ts)): Reusable application and configuration launcher panel loading `/list/app`, `/app/<name>/manifest.json`, and database selection (`QIN_BASES`).
* **`QinOurs`** ([`src/qin-ours.ts`](./src/qin-ours.ts)): Shared runtime utilities (`QinSoul`, `QinConstants`, `crypto.sha1`, `tr`).

## Backend API Talkers (`QinTalker`)

Unified Axios client ([`src/qin-talker.ts`](./src/qin-talker.ts)) exposing typed clients for QinSunset's services:

* **`app`** ([`src/qin-talker-app.ts`](./src/qin-talker-app.ts)): `list`, `manifest`, `asset`.
* **`bas`** ([`src/qin-talker-bas.ts`](./src/qin-talker-bas.ts)): `list` (authorized names), `getAll`, `get`, `create`, `update`, and `delete` (base configurations). Configuration operations require a master user and `servesBas` enabled; they return persisted configurations, including any credentials or environment-variable placeholders. `BasConfig` describes the JSON payload and response; errors are propagated as Axios errors. Base names in item operations cannot be empty, contain `/`, or be `.` or `..`.
* **`cmd`** ([`src/qin-talker-cmd.ts`](./src/qin-talker-cmd.ts)): `list`, `run`.
* **`dir`** ([`src/qin-talker-dir.ts`](./src/qin-talker-dir.ts)): `dirList`, `dirNew`, `dirCopy`, `dirMove`, `dirDel`, `fileRead`, `fileWrite`, `fileAppend`, `fileCopy`, `fileMove`, `fileDel`.
* **`giz`** ([`src/qin-talker-giz.ts`](./src/qin-talker-giz.ts)): `list`, `run`.
* **`mig`** ([`src/qin-talker-mig.ts`](./src/qin-talker-mig.ts), [`src/qin-talker-mig-aux.ts`](./src/qin-talker-mig-aux.ts), [`src/qin-talker-mig-types.ts`](./src/qin-talker-mig-types.ts)): Full `/mig/*` client (`init`, `register`, `definitions`, `status`, `plan`, `upgrade`, `downgrade`, `validate`, `history`, `baseline`, `repair`, `unlock`, `deleteLock`) plus `aux` helpers (`ensureInitialized`, `registerMany`, `ensureMigrated`, `planUpgrade`/`planDowngrade`, `upgradeToLatest`, `downgradeSteps`/`downgradeToVersion`, error formatting, and request builders).
* **`reg`** ([`src/qin-talker-reg.ts`](./src/qin-talker-reg.ts), [`src/qin-talker-reg-aux.ts`](./src/qin-talker-reg-aux.ts)): Structured database register endpoints (`top`, `see`, `can`, `new`, `ask`, `set`, `del`) and `aux` payload constructors.
* **`utl`** ([`src/qin-talker-utl.ts`](./src/qin-talker-utl.ts), [`src/qin-talker-utl-aux.ts`](./src/qin-talker-utl-aux.ts)): Server utilities (`ping`, `getLang`, `tryEnter`, `isLogged`, `getLogged`, `getConfig`, `askIssued`) and `aux` polling/streaming helpers (`askWhenDone`, `askConstantly`, `readStreamOut`, `readStreamErr`).
* **`way`** ([`src/qin-talker-way.ts`](./src/qin-talker-way.ts)): Server configuration management (`getSetup`/`setSetup`, `getBases`/`setBases`, `getUsers`/`setUsers`, `getGroups`/`setGroups`).

## Project Structure

* `src/`: TypeScript sources (`main.ts`, `index.ts`, `desk.ts`, `login.ts`, `qinpel.ts`, `qin-*.ts`) and translation dictionaries ([`src/dics/pt-BR.ts`](./src/dics/pt-BR.ts))
* `public/`: HTML/CSS pages (`index.*`, `desk.*`, `login.*`, `default.css`), Webpack bundles, `favicon.ico`, and shared UI icon/background `assets/` (also indexed by [`qin_case/mk_assets.py`](../qin_case/mk_assets.py))
* `design/`: Source SVG icons, backgrounds, and icon generation script (`mkall-face.py`)
* `build/` and `types/`: Compiled ES6 JavaScript and TypeScript declarations generated by `tsc`

## Build & Deployment

### Prerequisites

* **Node.js** and **npm**
* **Python 3**
* Local workspace package [`qin_soul`](../qin_soul)

### Automation Scripts

Run from inside `qin_desk/`:

* `python builder.py`: Installs npm dependencies if `node_modules` is missing, runs any `mk_*.py` generators, and compiles TypeScript (`npx tsc`).
* `python packer.py`: Bundles `index.js`, `login.js`, and `desk.js` into `./public/` via Webpack.
* `python put_test.py`: Builds, packs (`development`), and publishes `./public` to `../dist/test/pub/qin_desk`.
* `python put_prod.py`: Builds, packs (`production`), and publishes `./public` to `../dist/prod/pub/qin_desk`.
* `python cleaner.py`: Removes `build/`, `types/`, `node_modules/`, and `package-lock.json`.
* `python qin_magic.py`: Syncs shared build/packaging scripts from `../qin_soul` and regenerates `put_test.py` and `put_prod.py`.
* `node --test tests/*.test.cjs`: Runs the backend client tests.

## License

Licensed under the GNU Lesser General Public License v3.0 (`LGPL-3.0-only`). See [LICENSE.txt](./LICENSE.txt) for details.
