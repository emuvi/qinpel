import { QinButton, QinColumn, Qine, QinIcon, QinLabel, QinLine } from "qin_case";
import { QinGrandeur } from "qin_soul";
import { MODULE_ICONS, Modules } from "./consts";

const qinWindow = Qine.qinpel.window;

/** Launcher view shown when AbDesk is opened without a module frame option. */
export class Menu extends QinColumn {
    private _line = new QinLine();
    private _buttonAPP = this.newModuleButton(Modules.APP);
    private _buttonBAS = this.newModuleButton(Modules.BAS);
    private _buttonCMD = this.newModuleButton(Modules.CMD);
    private _buttonDIR = this.newModuleButton(Modules.DIR);
    private _buttonGIZ = this.newModuleButton(Modules.GIZ);
    private _buttonMIG = this.newModuleButton(Modules.MIG);
    private _buttonREG = this.newModuleButton(Modules.REG);
    private _buttonUTL = this.newModuleButton(Modules.UTL);
    private _buttonWAY = this.newModuleButton(Modules.WAY);

    public constructor() {
        super();
        this._line.install(this);
        this._buttonAPP.install(this._line);
        this._buttonBAS.install(this._line);
        this._buttonCMD.install(this._line);
        this._buttonDIR.install(this._line);
        this._buttonGIZ.install(this._line);
        this._buttonMIG.install(this._line);
        this._buttonREG.install(this._line);
        this._buttonUTL.install(this._line);
        this._buttonWAY.install(this._line);
    }

    private newModuleButton(module: Modules): QinButton {
        const button = new QinButton({
            icon: new QinIcon(MODULE_ICONS[module], QinGrandeur.MEDIUM),
            label: new QinLabel(module),
        });
        button.styleAsMargin(3);
        button.styleAsPadding(9);
        button.styleAsMaxWidth(100);
        button.putAsColumn();
        button.addActionMain((_) =>
            qinWindow.newFrame("AbDesk " + module, "abdesk", { Module: module })
        );
        return button;
    }
}