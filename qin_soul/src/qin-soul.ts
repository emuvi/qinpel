import { QinArms } from "./qin-arms";
import { QinBody } from "./qin-body";
import { QinFoot } from "./qin-foot";
import { QinHead } from "./qin-head";
import { QinLegs } from "./qin-legs";
import { QinSkin } from "./qin-skin";

/**
 * Unified entry point for Qinpel's core runtime namespace.
 *
 * Each property is a module namespace rather than an instance: importing `QinSoul`
 * exposes the same exported constructors, constants, and helper structures used
 * directly by the individual modules.  Browser consumers use this object as the
 * global registration value (`window.QinSoul`); Node and bundler consumers can
 * import and inspect the named properties below.
 */
export const QinSoul = {
    /** UI and presentation primitives, dimensions, bounds, styles, and skin configuration. */
    skin: QinSkin,
    /** Application head/window primitives and their public behavior. */
    head: QinHead,
    /** Events, actions, pointer calls, waiters, and asynchronous UI coordination. */
    arms: QinArms,
    /** Core body/container and layout components. */
    body: QinBody,
    /** Leg placement, geometry, and support components. */
    legs: QinLegs,
    /** Shared constants and low-level foot/runtime definitions. */
    foot: QinFoot,
};
