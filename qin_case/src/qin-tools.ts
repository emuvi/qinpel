import { Qinpel } from "qin_desk/types/qinpel";
import { QinWaiters } from "qin_soul";
import { QinAsset } from "./qin-assets";

const _mainQinpel = (window.frameElement as any).qinpel as Qinpel;

/**
 * Process-wide access to the host Qinpel runtime for code in this frame.
 *
 * `qinpel` is read once from `window.frameElement` and is shared by all
 * exported Qinpel helpers in this module.
 */
export const Qine = {
    qinpel: _mainQinpel,
};

/**
 * Identity and presentation metadata for a Qinpel module.
 *
 * `appName` is the stable module identifier, while `title` and `icon` are
 * presentation values used by the host and surrounding desk UI.
 */
export type QinModule = {
    appName: string;
    title: string;
    icon: QinAsset;
};

/**
 * Waiter bundle supplied by a module for Qinpel startup coordination.
 *
 * The supplied waiters are retained as-is; this wrapper is an identity holder
 * and does not start or cancel any waiting operation.
 */
export class QinExpect {
    private _waiters: QinWaiters<any>;

    /** Creates an expectation wrapper from startup waiters. Missing waiters are allowed. */
    public constructor(options: QinExpectSet) {
        this._waiters = options.waiters;
    }

    /** Returns the shared startup waiter collection supplied at construction. */
    public get waiters(): QinWaiters<any> {
        return this._waiters;
    }
}

/** Optional construction values for {@link QinExpect}. */
export type QinExpectSet = {
    waiters?: QinWaiters<any>;
};

/**
 * Module startup payload stored in the host frame setup option.
 *
 * `expect` is optional and may be omitted for modules that do not participate
 * in waiter-based startup coordination.
 */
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

/**
 * Module comparison and frame setup helpers.
 *
 * - `isSameModule` compares app name and title, not icon or other metadata.
 * - `newQinSetup` creates the payload object passed to or stored by a frame.
 * - `newQinSetupOption` additionally keys that payload with the host's
 *   `QIN_SETUP` frame-option constant.
 */
export const QinTools = {
    isSameModule,
    newQinSetup,
    newQinSetupOption,
};
