import { QinButton, QinColumn, QinLabel, QinLine, QinChars, QinTabs, QinText, QinTitled } from "qin_case";
import { Module } from "./module";

/** Application discovery and asset inspection module. */
export class ModuleAPP extends Module {
    private _bodyTabs = new QinTabs();
    private _listAPP = new ListAPP();
    private _manifestAPP = new ManifestAPP();
    private _assetAPP = new AssetAPP();
    
    public constructor() {
        super();
        this._bodyTabs.styleAsWhole();
        this._bodyTabs.addTab({title: "List", viewer: this._listAPP});
        this._bodyTabs.addTab({title: "Manifest", viewer: this._manifestAPP});
        this._bodyTabs.addTab({title: "Asset", viewer: this._assetAPP});
        this._bodyTabs.install(this);
    }
}

class ListAPP extends QinColumn {
    private _actionLine = new QinLine();
    private _listButton = new QinButton({label: new QinLabel("List")});
    private _resultText = new QinText();

    public constructor() {
        super();
        this.styleAsWhole();
        this._resultText.styleAsWhole();
        this._listButton.addActionMain(_ => this.actList());
        this._listButton.install(this._actionLine);
        this._actionLine.install(this);
        this._resultText.install(this);
    }

    private actList() {
        // QinDesk returns application names as a plain array.
        this.qinpel.talk.app.list()
            .then((res) => this._resultText.value = res.join("\n"))
            .catch((err) => this.qinpel.frame.showError(err, "ae4a9aaa-c44f-4fc1-985e-93838e1f2119"))
    }
}

class ManifestAPP extends QinColumn {
    private _actionLine = new QinLine();
    private _nameChars = new QinChars();
    private _nameTitled = new QinTitled({label: new QinLabel("Name"), items: [this._nameChars]});
    private _manifestButton = new QinButton({label: new QinLabel("Manifest")});
    private _resultText = new QinText();

    public constructor() {
        super();
        this.styleAsWhole();
        this._resultText.styleAsWhole();
        this._manifestButton.addActionMain(_ => this.actManifest());
        this._nameTitled.install(this._actionLine);
        this._manifestButton.install(this._actionLine);
        this._actionLine.install(this);
        this._resultText.install(this);
    }

    private actManifest() {
        // Manifest queries return structured metadata for the named application.
        this.qinpel.talk.app.manifest(this._nameChars.value)
            .then((res) => this._resultText.value = JSON.stringify(res))
            .catch((err) => this.qinpel.frame.showError(err, "c25f4630-3280-470a-bc57-631f4636a437"))
    }
}

class AssetAPP extends QinColumn {
    private _nameChars = new QinChars();
    private _nameTitled = new QinTitled({label: new QinLabel("Name"), items: [this._nameChars]});
    private _assetChars = new QinChars();
    private _assetTitled = new QinTitled({label: new QinLabel("Asset"), items: [this._assetChars]});
    private _assetButton = new QinButton({label: new QinLabel("Asset")});
    private _actionLine = new QinLine();
    private _resultText = new QinText();

    public constructor() {
        super();
        this.styleAsWhole();
        this._resultText.styleAsWhole();
        this._assetButton.addActionMain(_ => this.actAsset());
        this._nameTitled.install(this._actionLine);
        this._assetTitled.install(this._actionLine);
        this._assetButton.install(this._actionLine);
        this._actionLine.install(this);
        this._resultText.install(this);
    }

    private actAsset() {
        // Asset contents are returned in the same text shape used by the result editor.
        this.qinpel.talk.app.asset<string>(this._nameChars.value, this._assetChars.value)
            .then((res) => this._resultText.value = res)
            .catch((err) => this.qinpel.frame.showError(err, "33f64b39-e40e-412e-94bb-36eb04c75c54"))
    }
}
