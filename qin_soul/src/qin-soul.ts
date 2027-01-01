import { QinArms } from "./qin-arms";
import { QinBody } from "./qin-body";
import { QinFoot } from "./qin-foot";
import { QinHead } from "./qin-head";
import { QinLegs } from "./qin-legs";
import { QinSkin } from "./qin-skin";

/** Combined entry point for Qinpel's core runtime modules. */
export const QinSoul = {
    skin: QinSkin,
    head: QinHead,
    arms: QinArms,
    body: QinBody,
    legs: QinLegs,
    foot: QinFoot,
};
