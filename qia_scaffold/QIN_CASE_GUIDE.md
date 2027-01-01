# Using QinCase in QiaScaffold

This guide describes the QinCase components available to applications created from this scaffold. It follows the current source, not a separate design specification. For a complete application to start with, see the form in the [scaffold README](./README.md#using-qincase-components). The examples below are independent TypeScript snippets; import the components shown in each snippet, add the resulting component to your application, and use your own application data.

## Setup and execution

`qin_case` is already a local dependency in the scaffold's [`package.json`](./package.json). Import its public exports from `"qin_case"`; types and helpers used for Qinpel values and dimensions come from `"qin_soul"`. The library's exports are listed in [`qin_case/src/all.ts`](../qin_case/src/all.ts).

Run the app inside a Qinpel frame: QinCase reads the Qinpel runtime from `window.frameElement`, and components such as popups, file browsers, tables with actions, and menus use host services. Merely opening `public/index.html` directly in a browser does not provide that runtime. From `qia_scaffold/`, `python put_test.py` builds and publishes the application for the test environment; see [Build & Deployment](./README.md#build--deployment).

## Component fundamentals

Most visible components extend `QinBase`. A component owns a DOM element, available as `qinedHTML`; `castedQine()` gives a more specific element or nested QinCase component depending on the class.

* `container.put(child)` and `child.install(container)` install a child. `new QinPanel({ items: [...] })` also installs its initial children.
* `child.unInstall()` removes an installed child; `child.reInstall()` reinstalls it in its previous parent. Install a component in only one parent at a time.
* `unDisplay()` / `reDisplay()` hide and restore display, while `unVisible()` / `reVisible()` change visibility.
* `styled({ ... })` applies CSS properties; methods such as `styleAsWhole()`, `styleAsBordered()`, and `styleAsMargin(5)` provide common styles. CSS dimensions passed to `styled` are strings, such as `"240px"`.
* `focus()`, `hasFocus()`, `id`, and `tabIndex` expose common focus and identity operations. `QinLabel.qinLink(control)` links a label to a control's ID.
* `root.putAsBody()` appends the root element to the document body and applies body styles. It does not replace existing body contents. `delAsBody()` removes it.

Prefer `put` / `install` over calling `addChild` directly: `install` records the parent used by `unInstall`. Some composite components manage their own internal DOM, so consult their specific APIs rather than manipulating their children directly. See [`qin-base.ts`](../qin_case/src/qin-base.ts) and [`qin-base-style.ts`](../qin_case/src/qin-base-style.ts).

## Layout and containers

| Component | When to use it |
| --- | --- |
| `QinPanel` | Basic, non-wrapping flex row; accepts `{ items }`. |
| `QinColumn` | Vertical flex layout; accepts `{ items }`. |
| `QinLine` | Wrapping row aligned at the bottom; accepts `{ items }`. |
| `QinTitled` | A label above a body row; `{ label, items }` links the label to the supplied control. |
| `QinRows` | A column of row panels. `newRow()`, `putOn(index, item)`, `delRow(index)`, and `clearRows()` manage rows. |
| `QinStack` | A set of alternative views; `stack(view)` adds one and `show(view)` displays it while hiding the others. |
| `QinScroll` | Scrollable panel, optionally constructed with one child. Give it a constrained size so overflow can occur. |
| `QinSizer` | Resizable panel with an optional child and `{ size }` option; its resize handle changes its dimensions. |
| `QinSplitter` | Two resizable panes. `{ sideA, sideB, horizontal: true }` places them left/right; the default is top/bottom. |
| `QinDivider` | Visual separator. `{ horizontal: true }` creates a horizontal divider; the default is vertical. |
| `QinSpacer` | Empty space sized with a `QinDimension` or `QinGrandeur` from `qin_soul`. |
| `QinHeader` | Heading element, constructed with a level and optional title, for example `new QinHeader(2, "Details")`. |

For example:

```typescript
import { QinColumn, QinDivider, QinLabel, QinLine, QinRows } from "qin_case";

const rows = new QinRows();
rows.putOn(0, new QinLabel("First row"));
rows.putOn(1, new QinLabel("Second row"));

const page = new QinColumn({
    items: [
        new QinLine({ items: [new QinLabel("Name"), new QinLabel("Status")] }),
        new QinDivider({ horizontal: true }),
        rows,
    ],
});
page.styled({ padding: "12px" });
```

`QinRows.put(item)` adds an item to the last row, creating a row if needed; `putOn` creates missing rows up to the requested index. If supplying the `rows` option, inspect [`qin-rows.ts`](../qin_case/src/qin-rows.ts): it records the supplied row panels but does not itself install them.

For a splitter, `setHorizontal()` and `setVertical()` switch the arrangement, `setBalance({ sideA, sideB })` applies a percentage for side A, and `addOnChanged` receives the resulting percentages when a drag ends. The current implementation computes side B from the remaining space and does not send the callback when `setBalance` is called. Give the splitter's parent a meaningful size.

### Tabs and alternative views

```typescript
import { QinColumn, QinLabel, QinTabs } from "qin_case";

const tabs = new QinTabs({
    initial: [
        { title: "General", viewer: new QinColumn({ items: [new QinLabel("General settings")] }) },
        { title: "Advanced", viewer: new QinColumn({ items: [new QinLabel("Advanced settings")] }) },
    ],
});
tabs.showTab("Advanced");
```

The first tab is selected initially. `addTab({ title, viewer })` adds a tab, `selected` returns or sets the selected title, and `showTab(title)` switches to it. The viewer is installed in the tab body when shown and uninstalled when another is selected. Keep references if you need to update the views.

## Labels, icons, and actions

`QinLabel` displays translated text through Qinpel's translation helper; its `title` property updates the text. `QinHeader` instead creates an HTML heading and sets its text directly. `QinIcon` displays an asset from `QinAsset` and optionally accepts a `QinDimension` or `QinGrandeur` for its size. These asset URLs refer to QinDesk's hosted assets.

```typescript
import { QinAsset, QinButton, QinIcon, QinLabel, QinLine } from "qin_case";

const status = new QinLabel("Ready");
const button = new QinButton({
    icon: new QinIcon(QinAsset.FaceConfirm),
    label: new QinLabel("Confirm"),
});
button.addActionMain(() => {
    status.title = "Confirmed";
});
const toolbar = new QinLine({ items: [button, status] });
```

`addActionMain` handles the library's main action across its supported keyboard, mouse, and touch events. `addActionMidi`, `addActionMenu`, and `addActionKey` provide other bindings; see [`qin-base.ts`](../qin_case/src/qin-base.ts) and [`qin-arms.ts`](../qin_soul/src/qin-arms.ts) for their event semantics. Use `putAsRow()`, `putAsColumn()`, or their reverse variants to arrange a button's icon and label.

`QinButtonPick` has the same icon/label options plus `pick()`, `unPick()`, `toggle()`, and `isPicked()` for a visual picked state. Register an action yourself if user activation should change that state. `QinIconCell` wraps an icon and has a `selected` property; `QinIconPick` presents icon cells for selection. Selection behavior is implemented separately from the generic editor's native change events, so verify notifications for your use case.

## Editors and values

Most input components extend `QinEdit<T>`. Read and write `value` to work with the editor's typed data; use `valued` when a Qinpel-converted representation is needed. `getNature()` reports the associated Qinpel data nature. `turnReadOnly()`, `turnEditable()`, and `isEditable()` control or report the editor's intended editability, but enforcement varies by component (see the notes below).

`addOnChanged`, `addOnEntered`, and `addOnExited` register callbacks. Assigning `editor.value` sends the changed callback directly. In the current implementation, native change and focus listeners are attached by an element `load` handler, which is not guaranteed to fire for ordinary input elements. Test interaction in the target environment rather than assuming these callbacks always run for user edits. Some composite controls also update internal state without assigning their outer `value`. `QinText.clear()` and `appendLine()` directly change the DOM value and do not send changed callbacks.

### Text and selection

| Component | Constructor options and use |
| --- | --- |
| `QinChars` | Single-line text: `{ initial, maxLength, readOnly }`; `insertAtCursor(text)` inserts at the selection. |
| `QinPassword` | Masked single-line input with `{ initial, maxLength, readOnly }`. Masking does not itself protect or encrypt the value. |
| `QinText` | Multiline text: `{ initial, rows, cols, maxLength, readOnly }`; also has `clear()`, `appendLine()`, `getLines()`, and `insertAtCursor()`. |
| `QinSuggestion` | Text input with `{ items: string[], initial, maxLength, readOnly }` and a datalist. Check suggestion rendering in your target browser. |
| `QinCombo` | Select input: `{ items, ofEnum, selected, readOnly }`. Items have string `title` and `value`, plus optional `group` and `selected`. Use `addItem` or `addSame` for later additions. |
| `QinBool` | Boolean state with `{ initial, readOnly }` and `toggle()`. |
| `QinDate` | Date input with `{ initial: Date, readOnly }`; empty input reads as `null`. |

For `QinChars`, `QinPassword`, `QinText`, and `QinSuggestion`, `maxLength` currently adjusts width; it does **not** enforce a character limit. Validate length separately if necessary. `QinDate` currently writes a `Date` using `toString()` to an HTML date input; verify programmatic date assignment in the target browser.

`QinBool.turnReadOnly()` changes its reported state and styling, but its main-action handler currently calls `toggle()` without checking editability. Do not rely on that setting alone to prevent changes.

```typescript
import { QinChars, QinCombo, QinLabel, QinLine, QinText, QinTitled } from "qin_case";

const name = new QinChars({ initial: "Ada" });
const role = new QinCombo({
    items: [
        { title: "Developer", value: "dev", group: "Team" },
        { title: "Designer", value: "design", group: "Team" },
    ],
    selected: "dev",
});
const notes = new QinText({ rows: 4, cols: 40 });
const fields = new QinLine({
    items: [
        new QinTitled({ label: new QinLabel("Name"), items: [name] }),
        new QinTitled({ label: new QinLabel("Role"), items: [role] }),
        new QinTitled({ label: new QinLabel("Notes"), items: [notes] }),
    ],
});
// Read name.value, role.value, and notes.value when submitting the form.
```

### Numeric editors

`QinByte`, `QinTiny`, `QinSmall`, `QinInt`, `QinLong`, `QinSerial`, `QinBigSerial`, `QinFloat`, `QinDouble`, `QinReal`, `QinNumeric`, and `QinBigNumeric` share the `QinEditNumber` interface. Construct one with `{ initial, readOnly, specs: { precision } }` as appropriate; its `value` is a number and its Qinpel nature determines conversion. Check the relevant [`qin_soul`](../qin_soul) value conversion rules and validate ranges and precision for your application rather than assuming the HTML control enforces the desired domain.

```typescript
import { QinInt, QinNumeric } from "qin_case";

const quantity = new QinInt({ initial: 1 });
const price = new QinNumeric({ initial: 12.5, specs: { precision: 2 } });
const total = quantity.value * price.value;
```

### Structured values and collections

`QinNamedChars` edits a `{ name, chars }` object with optional `{ name, chars, labels }` constructor options. `QinValued` edits a Qinpel `Valued` object with name, nature/type, and data; use `{ name, type, data, labels }` to initialize it. The latter converts its data using `QinFoot`, so validate the resulting value before using it.

`QinList<T>` edits an array with an `editor: QinEdit<T>`. `QinMap<K, V>` edits a `Map` using `editorK` and `editorV`. Both accept `initial` and `readonly` (lowercase `o`); without an editor they start read-only. Their add/edit/delete controls mutate the collection internally, so do not assume those operations trigger the outer `addOnChanged` callback. Read their values when needed.

```typescript
import { QinChars, QinList, QinMap } from "qin_case";

const tags = new QinList<string>({
    initial: ["urgent", "review"],
    editor: new QinChars(),
});
const attributes = new QinMap<string, string>({
    initial: new Map([["color", "blue"]]),
    editorK: new QinChars(),
    editorV: new QinChars(),
});
```

Optional `titled` / `titledK` / `titledV` wrappers must contain the same editor supplied in the corresponding option. `QinMap` also accepts `getKey` and `getValue` callbacks for deriving saved keys and values. See [`qin-list.ts`](../qin_case/src/qin-list.ts) and [`qin-map.ts`](../qin_case/src/qin-map.ts) for edit-mode behavior.

### Choosing editors dynamically

When the kind is known only at runtime, `QinMutantsArm.newEdit(kind, options)` creates an editor. The options must match the selected component; the factory accepts `any`, so TypeScript cannot check this relationship for you.

```typescript
import { QinMutants, QinMutantsArm } from "qin_case";

const editor = QinMutantsArm.newEdit(QinMutants.CHARS, { initial: "Example" });
```

Supported kinds are `BOOL`, `INT`, `NUMERIC`, `CHARS`, `PASSWORD`, `SUGGESTION`, `DATE`, `COMBO`, `TEXT`, `ICON_PICK`, `FILE_PATH`, `FILE_PICK`, `FILE_VIEW`, and `VALUED`. For a known kind, prefer constructing the concrete component to retain its types.

## Tables

`QinTable` is a scrollable table of string headers and rows. `setHead`, `addHead`, `setLines`, `addLine`, `setLine`, `delLine`, and `delLines` update it; `getHead`, `getLines`, `getLine`, and `getLinesSize` read it. `select`, `unselect`, `unselectAll`, and `scrollTo` operate on zero-based row indices. `{ singleSelection: true }` makes `select` clear the previous highlight; actions do not select a row automatically.

```typescript
import { QinLabel, QinTable } from "qin_case";

const selected = new QinLabel("No row selected");
const table = new QinTable({ head: ["Name", "Status"], singleSelection: true });
table.addOnLineMainAct((row, values) => {
    table.select(row);
    selected.title = values[0];
});
table.setLines([
    ["Ada", "Active"],
    ["Grace", "Active"],
]);
```

Register row or column actions **before** adding rows: handlers are attached as each row is created. If rows already exist, call `setLines` again after registration. Removing or reordering rows can leave captured action indices out of date; rebuild the rows when your application requires correct indices. Column callbacks currently capture a changing column variable, so verify column indices before relying on them. Table action handling uses the Qinpel host.

## Menus and popups

`QinPopup` is a host popup, not a `QinBase` child. Construct it from a `QinPanel`, then call `show()`, `showOnParent(component)`, or `showOnBounds(bounds)`; call `close()` to dismiss it.

```typescript
import { QinButton, QinLabel, QinPanel, QinPopup } from "qin_case";

const open = new QinButton({ label: new QinLabel("Open") });
const popup = new QinPopup(new QinPanel({ items: [new QinLabel("Popup content")] }));
open.addActionMain(() => popup.showOnParent(open));
```

`QinMenu` displays grouped module entries containing a `module` (`appName`, `title`, `icon`), an `action` constructor, and optional `group` and `expect`. Its buttons ask the Qinpel window service to open the corresponding app frame. `qinMenuStartUp(items)` returns the component for a matching frame setup or a menu otherwise; mount its result with `putAsBody()`. See [`qin-menu.ts`](../qin_case/src/qin-menu.ts) and the existing [`qia_admister` entry point](../qia_admister/src/index.ts) for the startup pattern.

## Files and paths

These controls use Qinpel's file and frame services; they are not browser-native file inputs and require a configured host and appropriate permissions.

* `QinFilePath` is a text path and picker button. Options include `initial`, `nature`, `operation`, `descriptors`, and `readOnly`. Its current read-only implementation locks the text field but does not disable the picker button; do not treat it as an authorization control.
* `QinFilePick` displays a picker. Options include `filesNature`, `fileOperation`, `filesDescriptorList`, `singleSelection`, and `readOnly`; its `value` is an array of selected paths. `addOnChosen(callback)` receives paths when the confirmation button is activated.
* `QinFileView` displays directory contents. Options include `filesNature`, `filesExtensionList`, `singleSelection`, `canNavigate`, and `readOnly`. `load(folder, callback)` requests a directory from the host, `addOnLoaded` observes successful loads, and `select` / `unselect` operate on item names.

```typescript
import { QinFilePick } from "qin_case";
import { FilesNature } from "qin_soul";

const picker = new QinFilePick({ filesNature: FilesNature.Files, singleSelection: true });
picker.addOnChosen((paths) => {
    console.log("Chosen paths:", paths);
});
```

Check [`qin-file-view.ts`](../qin_case/src/qin-file-view.ts), [`qin-file-pick.ts`](../qin_case/src/qin-file-pick.ts), and [`qin-file-path.ts`](../qin_case/src/qin-file-path.ts) for current filtering, loading, and error behavior. A selected path is not a guarantee of authorization or a successful file operation.

## Further reference

* [QinCase catalog and build instructions](../qin_case/README.md)
* [Component exports](../qin_case/src/all.ts) and [component sources](../qin_case/src)
* [QinSoul types and helpers](../qin_soul/README.md)
* [Scaffold application entry point](./src/index.ts)
