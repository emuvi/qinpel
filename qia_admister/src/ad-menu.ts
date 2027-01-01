import { QinBase, QinButton, QinColumn, Qine, QinIcon, QinLabel, QinLine, QinTitled } from "qin_case";
import { QinGrandeur } from "qin_soul";
import { AdExpect } from "./ad-expect";
import { AdNames } from "./ad-names";
import { AdRegister } from "./ad-register";
import { AdModule, AdScope, AdSetup, AdTools } from "./ad-tools";

/** Constructor signature for a module screen created by an AdMister menu. */
export type AdMenuAct = new (module: AdModule, expect: AdExpect) => QinBase;

export type AdMenuItem = {
    /** Optional titled section for the menu entry. */
    group?: string;
    /** Module metadata and database target. */
    module: AdModule;
    /** Component constructor used to open the module. */
    action: AdMenuAct;
};

/**
 * Grouped launcher that opens one AdMister module per menu button.
 *
 * Entries sharing a group title are placed on the same titled section; entries
 * without a title are collected in one untitled section.
 */
export class AdMenu extends QinColumn {
    private _lines = new Array<QinTitled>();

    /** Builds a launcher button for every supplied module entry. */
    constructor(menuItemList: AdMenuItem[]) {
        super();
        for (const menuItem of menuItemList) {
            const line = this.getLine(menuItem.group);
            const button = new QinButton({
                icon: new QinIcon(menuItem.module.icon, QinGrandeur.MEDIUM),
                label: new QinLabel(menuItem.module.title),
            });
            button.styleAsMargin(3);
            button.styleAsPadding(9);
            button.styleAsMaxWidth(100);
            button.putAsColumn();
            button.addActionMain((_) => {
                this.qinpel.window.newFrame(
                    menuItem.module.title,
                    menuItem.module.appName,
                    AdTools.newAdSetupOption(menuItem.module, [AdScope.ALL])
                );
            });
            line.put(button);
        }
    }

    /** Returns the existing section for `title`, creating it when necessary. */
    private getLine(title?: string): QinLine {
        if (!title) {
            if (this._lines.length === 0) {
                const newLine = new QinTitled();
                newLine.install(this);
                this._lines.push(newLine);
            }
            return this._lines[this._lines.length - 1];
        }
        for (const line of this._lines) {
            if (line.title == title) {
                return line;
            }
        }
        const newLine = new QinTitled({ label: new QinLabel(title) });
        newLine.install(this);
        this._lines.push(newLine);
        return newLine;
    }
}

/**
 * Resolves the current frame launch: opens the matching module action when an
 * `AdSetup` option is present, or returns the menu for a normal launcher frame.
 */
export function adMenuStartUp(menuItemList: AdMenuItem[]): QinBase {
    const adSetup = Qine.qinpel.frame.getOption(AdNames.AdSetup) as AdSetup;
    if (adSetup?.module) {
        for (const menuItem of menuItemList) {
            if (AdTools.isSameModule(menuItem.module, adSetup.module)) {
                let expect = new AdExpect({
                    scopeList: adSetup.scopeList,
                    filterList: adSetup.filterList,
                    fixedList: adSetup.fixedList,
                });
                if (menuItem.action) {
                    return new menuItem.action(menuItem.module, expect);
                } else {
                    throw { message: "No menu action defined", origin: "4a17f767-3290-45fa-bf2a-beae574d9154" };
                }
            }
        }
    }
    return new AdMenu(menuItemList);
}
