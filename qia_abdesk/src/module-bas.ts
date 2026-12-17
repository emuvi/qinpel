import { QinButton, QinColumn, QinCombo, QinLabel, QinLine, QinTitled } from "qin_case";
import type { BasConfig } from "../../qin_desk/types/qin-talker-bas";
import { Module } from "./module";
import { EditBasedWays } from "./module-way";

export class ModuleBAS extends Module {
    private _body = new QinColumn();
    private _selectLine = new QinLine();
    private _bases = new QinCombo();
    private _listButton = new QinButton({ label: new QinLabel("List Available") });
    private _allButton = new QinButton({ label: new QinLabel("List All") });
    private _openButton = new QinButton({ label: new QinLabel("Open") });
    private _newButton = new QinButton({ label: new QinLabel("New") });
    private _saveButton = new QinButton({ label: new QinLabel("Create") });
    private _deleteButton = new QinButton({ label: new QinLabel("Delete") });
    private _modeLabel = new QinLabel("");
    private _editor = new EditBasedWays();
    private _names: string[] = [];
    private _loadedName: string | null = null;
    private _snapshot = "";
    private _busy = false;

    public constructor() {
        super();
        this._body.styleAsWhole();
        this._body.styled({ overflow: "auto" });
        this._selectLine.styled({ flexWrap: "wrap", alignItems: "end" });
        new QinTitled({ label: new QinLabel("Base"), items: [this._bases] }).install(this._selectLine);
        for (const button of [this._listButton, this._allButton, this._openButton,
            this._newButton, this._saveButton, this._deleteButton]) {
            button.install(this._selectLine);
        }
        this._selectLine.install(this._body);
        this._modeLabel.install(this._body);
        new QinLabel("Configuration access requires a master user. Passwords and environment variables are saved as entered.").install(this._body);
        this._editor.install(this._body);
        this._body.install(this);

        this._listButton.addActionMain(() => this.run(() => this.loadAvailable()));
        this._allButton.addActionMain(() => this.run(() => this.loadAll()));
        this._openButton.addActionMain(() => this.run(() => this.openSelected()));
        this._newButton.addActionMain(() => this.run(() => this.newBase()));
        this._saveButton.addActionMain(() => this.run(() => this.save()));
        this._deleteButton.addActionMain(() => this.run(() => this.remove()));
        this._editor.loadConfig(null);
        this.markSaved();
        this.updateControls();
        this.run(() => this.loadAvailable());
    }

    private async run(action: () => Promise<void>): Promise<void> {
        if (this._busy) return;
        this._busy = true;
        this.updateControls();
        try {
            await action();
        } catch (err) {
            this.qinpel.frame.showError(err, "qia_abdesk.bas");
        } finally {
            this._busy = false;
            this.updateControls();
        }
    }

    private updateControls(): void {
        for (const button of [this._listButton, this._allButton, this._openButton,
            this._newButton, this._saveButton]) {
            button.castedQine().disabled = this._busy;
        }
        this._deleteButton.castedQine().disabled = this._busy || this._loadedName === null;
        this._bases.castedQine().disabled = this._busy;
        if (this._busy) {
            this._editor.qinedHTML.setAttribute("inert", "");
        } else {
            this._editor.qinedHTML.removeAttribute("inert");
        }
        const editing = this._loadedName !== null;
        this._modeLabel.castedQine().innerText = editing
            ? "Editing: " + this._loadedName
            : "New base";
        this._saveButton.qinLabel.castedQine().innerText = editing ? "Update" : "Create";
    }

    private setNames(names: string[], selected: string = this._bases.value): void {
        this._names = names;
        const select = this._bases.castedQine();
        select.replaceChildren();
        this._bases.addItem({ title: "(select a base)", value: "" });
        for (const name of names) {
            this._bases.addSame(name);
        }
        this._bases.value = names.indexOf(selected) !== -1 ? selected : "";
    }

    private async loadAvailable(): Promise<void> {
        this.setNames(await this.qinpel.talk.bas.list());
    }

    private async loadAll(): Promise<void> {
        const bases = await this.qinpel.talk.bas.getAll();
        const names = bases.map((base) => {
            const name = this.nameOf(base);
            if (!name) throw new Error("The server returned a base without a name.");
            return name;
        });
        this.setNames(names);
    }

    private nameOf(base: BasConfig): string {
        return base.dataJdbc?.name || base.dataLink?.name || "";
    }

    private markSaved(): void {
        this._snapshot = JSON.stringify(this._editor.value);
    }

    private async mayDiscard(): Promise<boolean> {
        return JSON.stringify(this._editor.value) === this._snapshot
            || await this.qinpel.frame.showDialog("Discard unsaved base configuration changes?");
    }

    private async openSelected(): Promise<void> {
        const name = this._bases.value;
        if (!name) throw new Error("Select a base to open.");
        if (!await this.mayDiscard()) return;
        const base = await this.qinpel.talk.bas.get(name);
        this._editor.loadConfig(base);
        this._loadedName = name;
        this.markSaved();
    }

    private async newBase(): Promise<void> {
        if (!await this.mayDiscard()) return;
        this._loadedName = null;
        this._editor.loadConfig(null);
        this.markSaved();
    }

    private async save(): Promise<void> {
        const previousName = this._loadedName;
        const base = this._editor.value;
        const saved = previousName === null
            ? await this.qinpel.talk.bas.create(base)
            : await this.qinpel.talk.bas.update(previousName, base);
        const name = this.nameOf(saved);
        if (!name) throw new Error("The server returned a base without a name. Reload the list.");
        this._loadedName = name;
        this._editor.loadConfig(saved);
        this.markSaved();
        this.setNames([...this._names.filter((item) => item !== previousName && item !== name), name], name);
        this.qinpel.frame.showInfo("Base saved: " + name, "qia_abdesk.bas");
    }

    private async remove(): Promise<void> {
        const name = this._loadedName;
        if (name === null) throw new Error("Open a base to delete it.");
        if (!await this.qinpel.frame.showDialog("Delete base '" + name + "'? This cannot be undone.")) return;
        await this.qinpel.talk.bas.delete(name);
        this._loadedName = null;
        this._editor.loadConfig(null);
        this.markSaved();
        this.setNames(this._names.filter((item) => item !== name), "");
        this.qinpel.frame.showInfo("Base deleted: " + name, "qia_abdesk.bas");
    }
}
