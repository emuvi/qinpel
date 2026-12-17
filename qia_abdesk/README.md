# AbDesk

AbDesk (*Abracadabra Desktop*) is the user interface application for all common platform functionalities exposed by **QinDesk** and **QinSunset** on the Qinpel platform. It is built with TypeScript and Webpack on top of [`qin_case`](../qin_case) and [`qin_soul`](../qin_soul).

## Usage & Frame Options

Opening AbDesk without options displays the main launcher menu ([`src/menu.ts`](./src/menu.ts)), which provides buttons to open each module in its own QinDesk frame.

Any module can also be launched directly via QinDesk's `Module` frame option:

```ts
qinWindow.newFrame("AbDesk MIG", "abdesk", { Module: "MIG" });
```

Accepted values for `Module` are `APP`, `BAS`, `CMD`, `DIR`, `GIZ`, `MIG`, `REG`, `UTL`, and `WAY` ([`src/consts.ts`](./src/consts.ts), [`src/index.ts`](./src/index.ts)).

## Modules

* **APP** ([`src/module-app.ts`](./src/module-app.ts)): Inspect platform applications across three tabs: `List` available applications, fetch an application `Manifest`, and read application `Asset` files.
* **BAS** ([`src/module-bas.ts`](./src/module-bas.ts)): List available base names or all configurations, open and edit a JDBC or Link configuration, and create, rename, or delete individual bases. Configuration operations require a master user and `servesBas` enabled. The form preserves entered passwords and environment-variable placeholders; deletion and discarding unsaved changes require confirmation.
* **CMD** ([`src/module-cmd.ts`](./src/module-cmd.ts)): `List` available server commands and `Run` them with arguments, standard input, error-stream merging (`Join Errors`), and log level (`Error` to `Trace`), returning execution tokens.
* **DIR** ([`src/module-dir.ts`](./src/module-dir.ts)): Interactive authorized filesystem browser built with `QinFileView`, displaying the current path and navigating server directories.
* **GIZ** ([`src/module-giz.ts`](./src/module-giz.ts)): `List` Groovy (`GIZ`) scripts and `Run` them with arguments, input, error-stream merging, and log level.
* **MIG** ([`src/module-mig.ts`](./src/module-mig.ts)): Complete database schema migration management interface for QinSunset's `/mig/*` API ([MIGRATIONS.md](../qin_sunset/MIGRATIONS.md)). Includes a base selector, live summary bar (`State`, `Dialect`, `Current`, `Applied`, `Pending`, `Dirty`), lock alert banner with quick unlock shortcut, quick actions (`Reload Bases`, `Refresh`, `Init Schema`, `Validate`), and seven tabs:
  * `Status`: `Pending`, `Applied`, and `Dirty` tables, raw `Status JSON`, `Validate`, and `Repair Selected Dirty`.
  * `Definitions`: Registered migration definitions catalog with optional `Include SQL` inspection.
  * `Register`: Form to register versioned migration scripts (`UTC Now` version helper, metadata, `Transactional`/`Reversible`/`Destructive Up`/`Destructive Down` flags, `UP SQL`, and optional `DOWN SQL`).
  * `Execute`: `Upgrade` and `Downgrade` (by `Steps` or `Target Version`) dry-run planning (`Plan Upgrade` / `Plan Downgrade`) and execution with lock/statement timeouts and destructive-change confirmation.
  * `History`: Paginated, filterable audit log viewer (`Version`, `Direction`, `Status`, `Run ID`, `Executed By`, `Limit`).
  * `Maintenance`: Legacy database `Baseline`, `DIRTY` state `Repair` (`REMOVE` / `MARK_APPLIED`), and lock control (`Unlock (POST)` / `Delete Lock (DELETE)` with optional `Force`).
  * `Ensure`: Batch JSON script editor (`MigScriptItem[]` with `Load Sample JSON`) supporting `Register Many` and `Run Ensure Migrated` (`Auto Init`, `Validate Before`, `Dry Run`, `Allow Destructive`, `To Version`).
* **REG** ([`src/module-reg.ts`](./src/module-reg.ts)): Structured database register explorer and query tool with tabs for `Top` (list table heads), `See` (inspect table metadata and generate `Insert`/`Select`/`Update`/`Delete` JSON templates), `Can` (check permissions), `New` (insert), `Ask` (select), `Set` (update), `Del` (delete), and `Aux` (JSON builders for `Table Head`, `Registry`, `Insert`, `Select`, `Update`, `Delete`, `ToGetID`, `Join`, `Filter`, `Linked`, `Order`, `Valued`, and `Typed`).
* **UTL** ([`src/module-utl.ts`](./src/module-utl.ts)): Server utilities and session inspection across three tabs:
  * `Basic`: `Ping`, server `Lang`, and `Config` value lookup.
  * `Enter`: Login (`Enter`), `Is Logged`, and `Get Logged`.
  * `Issued`: Query status, stdout/stderr line slices, sizes, exit code, and timestamps for asynchronous command/script tokens.
* **WAY** ([`src/module-way.ts`](./src/module-way.ts)): Server administration editors (`Get` / `Set`) for `Setup` (server settings, `Serves *` flags, `Config Map`, `Redirect Map`, threads, and token settings), `Bases` (JDBC or structured `Link` connections and pool settings), `Users`, and `Groups` (including granular `Allow` rules for `App`, `Dir`, `Cmd`, `Bas`, `Reg`, and `Giz`).

## Project Structure

* `src/`: TypeScript sources (`index.ts`, `consts.ts`, `menu.ts`, `module.ts`, `module-*.ts`)
* `public/`: Web entry files (`index.html`, `manifest.json`, `favicon.ico`) and Webpack bundle (`index.js`)
* `design/`: Source icons (`abdesk.svg`, `abdesk.png`, `abdesk.ico`)
* `build/` and `types/`: Compiled JavaScript and TypeScript declarations generated by `tsc`

## Build & Deployment

### Prerequisites

* **Node.js** and **npm**
* **Python 3**
* Local workspace packages [`qin_soul`](../qin_soul) and [`qin_case`](../qin_case), plus [`qin_desk`](../qin_desk) TypeScript declarations (`types/`)

### Automation Scripts

Run from inside `qia_abdesk/`:

* `python builder.py`: Installs npm dependencies if `node_modules` is missing, runs any `mk_*.py` generators, and compiles TypeScript (`npx tsc`).
* `python packer.py`: Bundles `./build/index.js` into `./public/index.js` via Webpack.
* `python put_test.py`: Builds, packs (`development`), and publishes `./public` to `../dist/test/app/abdesk`.
* `python put_prod.py`: Builds, packs (`production`), and publishes `./public` to `../dist/prod/app/abdesk`.
* `python cleaner.py`: Removes `build/`, `types/`, `node_modules/`, and `package-lock.json`.
* `python qin_magic.py`: Syncs shared build/packaging scripts from `../qin_soul` and regenerates `put_test.py` and `put_prod.py`.
* After building and packing, `node --test tests/bases.test.cjs`: Runs the Bases browser test with Chrome or Edge (or the executable specified by `CHROME_PATH`).

## License

Licensed under the GNU Lesser General Public License v3.0 (`LGPL-3.0-only`). See [LICENSE.txt](./LICENSE.txt) for details.
