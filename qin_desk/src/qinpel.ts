import { QinFrame } from "./qin-frame";
import { QinOurs } from "./qin-ours";
import { QinTalker } from "./qin-talker";
import { QinWindow } from "./qin-window";

/**
 * Narrow runtime bridge exposed to an application iframe. The instance connects
 * one QinFrame to its owning QinWindow, while sharing the window's QinTalker
 * API client and package-wide QinOurs utilities.
 */
export class Qinpel {
    private _qinWindow: QinWindow;
    private _qinFrame: QinFrame;

    /**
     * Creates the runtime bridge exposed to an application iframe.
     * @param qinWindow Desktop window that owns the iframe.
     * @param qinFrame Frame containing the application.
     */
    public constructor(qinWindow: QinWindow, qinFrame: QinFrame) {
        this._qinWindow = qinWindow;
        this._qinFrame = qinFrame;
    }

    /** Desktop window runtime. */
    public get window(): QinWindow {
        return this._qinWindow;
    }

    /** Application frame that owns the iframe. */
    public get frame(): QinFrame {
        return this._qinFrame;
    }

    /** Typed QinSunset API client. */
    public get talk(): QinTalker {
        return this._qinWindow.talk;
    }

    /** Shared Qinpel constants and utility objects. */
    public get ours() {
        return QinOurs;
    }

    /** Translates text using the active Qinpel dictionary. */
    public tr(of: string): string {
        return this.ours.tr(of);
    }
}
