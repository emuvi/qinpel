import { Qinpel } from "qin_desk/types/qinpel";
import { QinWaiters } from "qin_soul";
import { QinAsset } from "./qin-assets";

const _mainQinpel = (window.frameElement as any).qinpel as Qinpel;

/** Process-wide access to the Qinpel runtime and shared setup helpers. */
export const Qine = {
    qinpel: _mainQinpel,
};

/** Identity and presentation metadata for a Qinpel module. */
export type QinModule = {
    appName: string;
    title: string;
    icon: QinAsset;
};

/** Waiters supplied by a module for Qinpel startup coordination. */
export class QinExpect {
    private _waiters: QinWaiters<any>;

    public constructor(options: QinExpectSet) {
        this._waiters = options.waiters;
    }

    public get waiters(): QinWaiters<any> {
        return this._waiters;
    }
}

/** Construction options for QinExpect. */
export type QinExpectSet = {
    waiters?: QinWaiters<any>;
};

/** Module startup payload stored in the host frame options. */
export type QinSetup = {
    module: QinModule;
    expect?: QinExpect;
};

function isSameModule(one: QinModule, two: QinModule): boolean {
    return one?.appName == two?.appName && one?.title == two?.title;
}

function newQinSetupOption(module: QinModule, expect?: QinExpect) {
    let result = {};
    result[_mainQinpel.ours.consts.QIN_SETUP] = newQinSetup(module, expect);
    return result;
}

function newQinSetup(module: QinModule, expect?: QinExpect): QinSetup {
    return {
        module,
        expect,
    };
}

/** Utilities for comparing modules and creating frame setup payloads. */
export const QinTools = {
    isSameModule,
    newQinSetup,
    newQinSetupOption,
};
