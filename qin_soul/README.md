# QinSoul

QinSoul (*Qinpel Soul*) is the core zero-dependency TypeScript foundation library for **Qinpel** (*Quick Interface to Power Intelligence* for the **Pointel** information platform). Used as the base package for [`qin_desk`](../qin_desk), [`qin_case`](../qin_case), and all user applications (`qia_*`), it exports ES6 modules (`./build/all.js`) and TypeScript declarations (`./types/all.d.ts`) through [`src/all.ts`](./src/all.ts), provides a browser global bundle (`window.QinSoul` via [`src/browser.ts`](./src/browser.ts)), and hosts the canonical Python build and packaging scripts shared across all TypeScript subprojects.

## Core Modules (`QinSoul` — [`src/qin-soul.ts`](./src/qin-soul.ts))

* **`QinSkin`** ([`src/qin-skin.ts`](./src/qin-skin.ts)): CSS and layout styling utilities (`styleAsBody`, `styleAsWhole`, `styleAsBase`, `styleAsEditable`, `styleAsReadOnly`, `styleAsActionable`, spacing, borders, positioning, flexbox, responsive sizing), `QinGrandeur` size scale, geometry types (`QinPoint`, `QinDimension`, `QinBounds`), `QinStyles` / `QinStylesPicker`, and viewport/selection helpers.
* **`QinHead`** ([`src/qin-head.ts`](./src/qin-head.ts)): Runtime translation dictionary (`tr`, `loadDictionary`, `dictionaryForget`), cookie helpers (`getCookie`, `setCookie`, `delCookie`), and structured notification/error formatting and logging (`logInfo`, `logWarning`, `logError`, `getErrorMessage`).
* **`QinArms`** ([`src/qin-arms.ts`](./src/qin-arms.ts)): Unified mouse, touch, and keyboard action bindings (`addAction`, `addActionMain`/`Midi`/`Menu`, `addActionKey`), double/long-press detection, interactive behaviors (`addMover`, `addResizer`, `addScroller`, `putOnAllTabStop`), and typed observer helpers (`QinWaiter`, `QinWaiters`, `QinEvent`, `QinAction`).
* **`QinBody`** ([`src/qin-body.ts`](./src/qin-body.ts)): Unique ID generators (`makeQinUID`, `makeQindredUID`), string padding/slicing (`fillToString`, `getLastChars`), text/CSV parsing (`getTextLines`, `getCSVRows`), special-character escaping (`maskSpecialChars`, `unmaskSpecialChars`), and quoted parameter parsing (`parseParameters`).
* **`QinLegs`** ([`src/qin-legs.ts`](./src/qin-legs.ts)): Lightweight DOM element factories (`newRow`, `newLine`, `newColumn`, `newSpan`, `newImg`) with inline CSS styling.
* **`QinFoot`** ([`src/qin-foot.ts`](./src/qin-foot.ts)): Platform constants (`QinConstants`: `DEV_TOOLS`, `QIN_BASES`, `QIN_BASE_SELECTED`, `QIN_SETUP`, `LANG_PT_BR`), location/localhost checks, cross-platform path helpers (`getSeparator`, `getPathJoin`, `getParent`, `getStem`, `getFileExtension`), file-extension classifiers (`isFileApp`, `isFileCmd`, `isFileExec`, `isFileImage`, `isFileVector`, `isFileMovie`, `isFileMusic`, `isFileZipped`), and typed value converters (`getValued`, `getBool`, `getInt32`, `getNumeric`, `getDate`, `getTimestamp`, etc.).
* **Shared Platform Types** ([`src/qin-type.ts`](./src/qin-type.ts)): TypeScript types and enums matching [`qin_sunset`](../qin_sunset) API contracts — server/auth configuration (`Setup`, `User`, `Group`, `TryAuth`, `Logged`, `Allow*`, `Bases`, `Based*`), command/script execution (`Execute`, `IssuedToken`, `IssuedQuestion`, `IssuedAnswer`, `LogLevel`, `StreamKind`), filesystem operations (`Where`, `Transfer`, `PathList`, `PathRead`, `PathWrite`, `FilesDescriptor`), and structured database register operations (`Nature`, `TableHead`, `Registry`, `Table`, `Field`, `Insert`, `Select`, `Update`, `Delete`, `Join`, `Filter`, `Order`, `Valued`, `Typed`, etc.).

## Browser Bundle

[`src/browser.ts`](./src/browser.ts) exposes `window.QinSoul`, bundled by [`webpack.config.js`](./webpack.config.js) into `public/browser.js` and loaded by [`public/index.html`](./public/index.html).

## Shared Build & Packaging Scripts

`qin_soul` is the canonical source of the Python build and deployment scripts synchronized to sibling TypeScript subprojects via [`qin_magic.py`](./qin_magic.py) (and orchestrated across the repository via [`../run_all_magics.py`](../run_all_magics.py)):

* [`builder.py`](./builder.py): Installs npm dependencies if `node_modules` is missing, runs `mk_*.py` generators, and compiles TypeScript (`npx tsc`).
* [`mk_all.py`](./mk_all.py): Scans top-level `src/*.ts` exports and regenerates [`src/all.ts`](./src/all.ts).
* [`packer.py`](./packer.py): Bundles browser entrypoints with Webpack when `webpack.config.js` is present.
* [`put_on.py`](./put_on.py): Shared build/pack/publish helper deploying `public/` to `../dist/<mode>/<pub|app>/<name>` and `giz/` (when present) to `../dist/<mode>/giz/<name>`.
* [`cleaner.py`](./cleaner.py): Removes `build/`, `types/`, `node_modules/`, and `package-lock.json`.
* [`qin_magic.py`](./qin_magic.py): Copies the 5 scripts above from `../qin_soul/` into consumer projects and generates `put_test.py` and `put_prod.py` from `package.json` (`APP` for `qia_*` directories, `PUB` otherwise).

## Project Structure

* `src/`: TypeScript sources (`qin-*.ts`, `browser.ts`, generated barrel [`src/all.ts`](./src/all.ts))
* `public/`: Browser playground ([`public/index.html`](./public/index.html)) and Webpack bundle (`browser.js`)
* `build/` and `types/`: Compiled ES6 JavaScript and `.d.ts` declarations generated by `tsc`

## Build & Deployment

### Prerequisites

* **Node.js** and **npm**
* **Python 3**

### Local Scripts

Run from inside `qin_soul/`:

* `python builder.py`: Installs dependencies if missing, runs `mk_all.py`, and compiles TypeScript.
* `python packer.py`: Bundles `./build/browser.js` into `./public/browser.js`.
* `python put_test.py`: Builds, packs (`development`), and publishes `./public` to `../dist/test/pub/qin_soul`.
* `python put_prod.py`: Builds, packs (`production`), and publishes `./public` to `../dist/prod/pub/qin_soul`.
* `python cleaner.py`: Cleans `build/`, `types/`, `node_modules/`, and `package-lock.json`.

## License

Licensed under the GNU Lesser General Public License v3.0 (`LGPL-3.0-only`). See [LICENSE.txt](./LICENSE.txt) for details.
