# QiaScaffold

QiaScaffold is a minimal starter template for developing new user interface applications (`qia_*`) on the Qinpel platform. It is built with TypeScript and Webpack on top of [`qin_case`](../qin_case) and [`qin_soul`](../qin_soul).

## Creating a New Application

1. Copy `qia_scaffold/` to a new sibling directory named `qia_<app_name>/`.
2. Update the application metadata in [`package.json`](./package.json) (`name`, `displayName`, `description`, `repository`), [`public/manifest.json`](./public/manifest.json) (`title`, and optional `group`), and [`public/index.html`](./public/index.html) (`<title>`).
3. Replace the icons in `design/` (`scaffold.svg`, `scaffold.png`, `scaffold.ico` — [`design/convert.bat`](./design/convert.bat) uses ImageMagick `magick` to generate a multi-resolution `.ico` from `.png`) and update `public/favicon.ico`.
4. Run `python qin_magic.py` to sync the shared build/packaging scripts from `../qin_soul` and regenerate `put_test.py` and `put_prod.py` using the new `name` in `package.json`.
5. Implement your UI starting from [`src/index.ts`](./src/index.ts), which mounts a minimal `Scaffold` (`QinPanel` with a `QinLabel`) onto the document body via `putAsBody()`.

## Using QinCase Components

For an in-depth guide with examples and component-specific notes, see [Using QinCase in QiaScaffold](./QIN_CASE_GUIDE.md).

Import components from `qin_case`, create them in TypeScript, and install them in a container. `QinPanel` arranges children in a row, `QinColumn` arranges them vertically, and `QinLine` is a wrapping row. A container's `put(child)` installs the child; alternatively, call `child.install(container)`. Use `putAsBody()` once on the root component to append it to the page.

For example, replace [`src/index.ts`](./src/index.ts) with the following to make a small form:

```typescript
import {
    QinButton, QinChars, QinColumn, QinCombo, QinLabel, QinLine, QinTitled,
} from "qin_case";

export class Scaffold extends QinColumn {
    public constructor() {
        super();

        const name = new QinChars({ initial: "World" });
        const language = new QinCombo({
            items: [
                { title: "English", value: "en" },
                { title: "Portuguese", value: "pt" },
            ],
            selected: "en",
        });
        const greeting = new QinLabel("Enter a name and choose a language.");
        const show = new QinButton({ label: new QinLabel("Show greeting") });

        show.addActionMain(() => {
            const text = name.value || "World";
            greeting.title = language.value === "pt" ? `Ola, ${text}!` : `Hello, ${text}!`;
        });

        const fields = new QinLine({
            items: [
                new QinTitled({ label: new QinLabel("Name"), items: [name] }),
                new QinTitled({ label: new QinLabel("Language"), items: [language] }),
                show,
            ],
        });
        this.put(fields);
        this.put(greeting);
    }
}

new Scaffold().putAsBody();
```

`QinTitled` puts a label above its control and links the label to it. `QinButton` accepts a `QinLabel` and/or a `QinIcon`; `addActionMain` handles the main keyboard, mouse, or touch action. `QinLabel.title` updates its text. For additional styling, call a component's `styleAs...` helpers or `styled({ margin: "8px" })`.

Build and publish from `qia_scaffold/` with `python put_test.py`, then open the application through Qinpel. QinCase accesses the Qinpel runtime through its host frame, so opening `public/index.html` directly in a standalone browser is not a supported way to run this example. See [Build & Deployment](#build--deployment) for the other commands.

### Input values and events

`QinChars`, `QinCombo`, `QinBool`, `QinInt`, `QinDate`, and other editors extend `QinEdit<T>`. Read or assign their typed `value`; `valued` returns the Qinpel representation. Use `turnReadOnly()`, `turnEditable()`, and `isEditable()` when the control supports those operations.

```typescript
const name = new QinChars({ initial: "Ada" });
name.addOnChanged((value) => console.log("Name:", value));
name.value = "Grace"; // Assigning value notifies changed waiters.
```

`addOnEntered` and `addOnExited` register focus waiters. The current [`QinEdit`](../qin_case/src/qin-edit.ts) implementation attaches its native change and focus listeners in an element `load` handler; do not assume every editor emits these callbacks for user interaction without verifying it in the target environment. Programmatic `value` assignment directly notifies changed waiters. `QinChars`'s `maxLength` option currently sets the input width, not an HTML length limit.

### More components

* **Tabs:** `new QinTabs({ initial: [{ title: "General", viewer: new QinColumn() }] })` creates a tab; add more with `addTab({ title, viewer })` and select one with `showTab(title)`.
* **Tables:** create `new QinTable({ head: ["Name", "Status"] })`, then call `addLine(["Ada", "Active"])` or `setLines(...)`. Register `addOnLineMainAct((row, values) => ...)` *before* adding rows so the action is attached to those rows. Table actions use the Qinpel host runtime.
* **Other inputs:** use `QinText` for multiline text, `QinPassword` for passwords, `QinBool` for boolean values, and numeric controls such as `QinInt` and `QinNumeric` for numbers. `QinCombo` items have `title` and `value` strings and may have a `group`.
* **Navigation and assets:** `QinMenu`, `QinPopup`, `QinIcon`, and `QinAsset` provide navigation, popups, and QinDesk-hosted icons. For example, `new QinIcon(QinAsset.FaceCheckRadio)` uses a built-in asset.
* **Dynamic editors:** `QinMutantsArm.newEdit(QinMutants.CHARS, { initial: "Ada" })` creates an editor from a runtime kind. Its options depend on the selected editor.

See the [QinCase component catalog](../qin_case/README.md#component-catalog) and the corresponding sources in [`qin_case/src`](../qin_case/src) for the complete list, constructor options, and behavior.

## Project Structure

* `src/`: Minimal TypeScript application entrypoint ([`src/index.ts`](./src/index.ts))
* `public/`: Web entry files ([`public/index.html`](./public/index.html), [`public/manifest.json`](./public/manifest.json), `favicon.ico`) and Webpack output bundle (`index.js`)
* `design/`: Source icons (`scaffold.svg`, `scaffold.png`, `scaffold.ico`) and ImageMagick icon generator ([`design/convert.bat`](./design/convert.bat))
* `build/` and `types/`: Compiled JavaScript and TypeScript declarations generated by `tsc`

## Build & Deployment

### Prerequisites

* **Node.js** and **npm**
* **Python 3**
* Local workspace packages [`qin_soul`](../qin_soul) and [`qin_case`](../qin_case)
* **ImageMagick** (`magick`, optional — for regenerating icons via [`design/convert.bat`](./design/convert.bat))

### Automation Scripts

Run from inside `qia_scaffold/`:

* `python builder.py`: Installs npm dependencies if `node_modules` is missing, runs any `mk_*.py` generators, and compiles TypeScript (`npx tsc`).
* `python packer.py`: Bundles `./build/index.js` into `./public/index.js` via Webpack.
* `python put_test.py`: Builds, packs (`development`), and publishes `./public` to `../dist/test/app/scaffold`.
* `python put_prod.py`: Builds, packs (`production`), and publishes `./public` to `../dist/prod/app/scaffold`.
* `python cleaner.py`: Removes `build/`, `types/`, `node_modules/`, and `package-lock.json`.
* `python qin_magic.py`: Syncs shared build/packaging scripts from `../qin_soul` and regenerates `put_test.py` and `put_prod.py` from `package.json`.

## License

Licensed under the GNU Lesser General Public License v3.0 (`LGPL-3.0-only`). See [LICENSE.txt](./LICENSE.txt) for details.
