import { QinWindow } from "./qin-window";

/**
 * Root desktop entry point. Constructing QinWindow initializes the body, menu,
 * scroll behavior, server language lookup, and API talker; putInDocument then
 * attaches the workspace to document.body for the rest of the desktop lifecycle.
 */
const qinWindow = new QinWindow();
qinWindow.putInDocument();
