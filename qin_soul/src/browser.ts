import { QinSoul } from "./qin-soul";

/**
 * Browser entry point for the Qinpel runtime.
 *
 * This side-effect module publishes the complete QinSoul namespace as
 * `window.QinSoul`, making all Qinpel UI, protocol, and utility exports available
 * to scripts loaded in the page.  It does not create an application instance or
 * register any event listeners; consumers explicitly call or inspect the
 * namespace members after this module is evaluated.
 *
 * The suppression is required because the ambient browser `Window` interface does
 * not know about the Qinpel-specific global property.
 */
//@ts-ignore
window.QinSoul = QinSoul;
