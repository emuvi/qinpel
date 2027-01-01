/**
 * Public package entry point for Qinpel applications and Qin case modules.
 * Exported names form the supported host/iframe runtime surface; application
 * code should prefer these exports to imports that reach into implementation
 * modules. This entry point has no runtime initialization of its own.
 */
/** Core iframe runtime and desktop host. */
export { Qinpel } from "./qinpel";
export { QinWindow } from "./qin-window";
/** Frame DOM, dialog, and popup types. */
export { QinFrame, QinFrameDialog, QinFramePopup } from "./qin-frame";
/** Desktop launcher and public launcher configuration types. */
export { QinDesk, QinDeskSet, QinAuthorize, QinManifest } from "./qin-desk";
/** Shared QinSoul constants, UI helpers, hashing, and translation bundle. */
export { QinOurs } from "./qin-ours";
/** API client family: root talker and domain-specific endpoint clients. */
export { QinTalker } from "./qin-talker";
export { QinTalkerApp } from "./qin-talker-app";
export { QinTalkerBas } from "./qin-talker-bas";
export { QinTalkerBasAux } from "./qin-talker-bas-aux";
/** Qin base selection and auxiliary API result shapes. */
export * from "./qin-talker-bas-types";
export { QinTalkerCmd } from "./qin-talker-cmd";
export { QinTalkerDir } from "./qin-talker-dir";
export { QinTalkerGiz } from "./qin-talker-giz";
export { QinTalkerMig } from "./qin-talker-mig";
export { QinTalkerMigAux } from "./qin-talker-mig-aux";
/** Qin migration API input/result shapes. */
export * from "./qin-talker-mig-types";
export { QinTalkerReg } from "./qin-talker-reg";
export { QinTalkerRegAux } from "./qin-talker-reg-aux";
export { QinTalkerUtl } from "./qin-talker-utl";
export { QinTalkerUtlAux } from "./qin-talker-utl-aux";
export { QinTalkerWay } from "./qin-talker-way";
