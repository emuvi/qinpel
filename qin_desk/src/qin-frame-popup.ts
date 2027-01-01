import { QinArms, QinBounds, QinSoul } from "qin_soul";
import { QinFrame } from "./qin-frame";

export class QinFramePopup {
    /** The host frame whose iframe document will receive the popup. */
    private _qinFrame: QinFrame;
    /** The caller-owned element wrapped in the popup's main container. */
    private _divContent: HTMLDivElement;
    private _divMain: HTMLDivElement = document.createElement("div");

    /** Current or last popup position in iframe-document coordinates. */
    private _posX: number = 18;
    private _posY: number = 18;
    /** Size constraints calculated for the selected positioning mode. */
    private _maxWidth: number;
    private _maxHeight: number;

    /** Optional callbacks invoked after the main container is mounted. */
    private _onShow: Array<Function> = null;
    /** Optional callbacks invoked only when a mounted popup is removed. */
    private _onClose: Array<Function> = null;

    /**
     * Creates a popup attached to a frame's iframe document.
     * Construction applies container styling and focus-loss handling but does not mount
     * or display the popup until show(), showOnParent(), or showOnBounds() is called.
     * @param qinFrame Host frame.
     * @param divContent Popup content element.
     */
    public constructor(qinFrame: QinFrame, divContent: HTMLDivElement) {
        this._qinFrame = qinFrame;
        this._divContent = divContent;
        this.initMain();
    }

    /**
     * Wraps content in a focusable, editable popup container and listens for focus leaves.
     * Focus loss is delayed briefly so focus can move among controls inside the popup.
     */
    private initMain() {
        this._divMain.appendChild(this._divContent);
        QinSoul.skin.styleAsEditable(this._divMain);
        this._divMain.style.position = "absolute";
        this._divMain.style.padding = "3px";
        this._divMain.style.overflow = "auto";
        this._divMain.tabIndex = 0;
        this._divMain.addEventListener("focusout", (ev) => this.onFocusOutClose(ev));
    }

    /**
     * Defers focus-out closing for 360 ms. The popup closes only if focus is no longer
     * inside the main container; otherwise the event is consumed by QinArms.
     */
    private onFocusOutClose(ev: FocusEvent) {
        setTimeout(() => {
            if (!this._divMain.contains(this._qinFrame.getIFrameDoc().activeElement)) {
                this.close();
            }
        }, 360);
        return QinArms.stopEvent(ev);
    }

    /**
     * Registers a callback invoked after the popup is mounted, focused, and positioned.
     * Duplicate function references are allowed because this collection has no deduplication.
     * @param func Callback with no arguments.
     */
    public addOnShow(func: Function) {
        if (!this._onShow) {
            this._onShow = [];
        }
        this._onShow.push(func);
    }

    /** Removes the first matching show callback, if present. */
    public delOnShow(func: Function) {
        if (this._onShow) {
            let index = this._onShow.indexOf(func);
            if (index > -1) {
                this._onShow.splice(index, 1);
            }
        }
    }

    /**
     * Registers a callback invoked after a mounted popup is removed.
     * Closing an already-unmounted popup does not invoke callbacks.
     * @param func Callback with no arguments.
     */
    public addOnClose(func: Function) {
        if (!this._onClose) {
            this._onClose = [];
        }
        this._onClose.push(func);
    }

    /** Removes the first matching close callback, if present. */
    public delOnClose(func: Function) {
        if (this._onClose) {
            let index = this._onClose.indexOf(func);
            if (index > -1) {
                this._onClose.splice(index, 1);
            }
        }
    }

    /**
     * Removes an existing instance, mounts it at the default (18, 18) position, and sizes
     * it against the iframe viewport. Calculations leave a 18 px right/bottom gutter.
     * @remarks
     * show() focuses the popup before invoking show callbacks.
     */
    public show() {
        this.close();
        const iframeBody = this._qinFrame.getIFrameDoc().body;
        iframeBody.appendChild(this._divMain);
        this._posX = 18;
        this._posY = 18;
        this._maxWidth = this._qinFrame.getIFrame().clientWidth - (this._posY + 18);
        this._maxHeight = this._qinFrame.getIFrame().clientHeight - (this._posY + 18);
        this._divMain.style.left = this._posX + "px";
        this._divMain.style.top = this._posY + "px";
        this._divMain.style.maxWidth = this._maxWidth + "px";
        this._divMain.style.maxHeight = this._maxHeight + "px";
        this.didShow();
    }

    /**
     * Removes an existing instance and positions the popup directly below a parent element.
     * Max dimensions account for the parent's left/top and leave 9 px gutters.
     * @param parent Element whose viewport-relative getBoundingClientRect() box anchors the popup.
     */
    public showOnParent(parent: HTMLElement) {
        this.close();
        this._qinFrame.getIFrameDoc().body.appendChild(this._divMain);
        let bounds = parent.getBoundingClientRect();
        this._posX = bounds.left;
        this._posY = bounds.top + bounds.height;
        this._maxWidth = this._qinFrame.getIFrame().clientWidth - (this._posX + 9);
        this._maxHeight = this._qinFrame.getIFrame().clientHeight - (this._posY + 9);
        this._divMain.style.left = this._posX + "px";
        this._divMain.style.top = this._posY + "px";
        this._divMain.style.maxWidth = this._maxWidth + "px";
        this._divMain.style.maxHeight = this._maxHeight + "px";
        this.didShow();
    }

    /**
     * Removes an existing instance and positions/sizes the popup exactly from QinBounds.
     * @param bounds Position and maximum size values used as inline CSS pixel values.
     */
    public showOnBounds(bounds: QinBounds) {
        this.close();
        this._qinFrame.getIFrameDoc().body.appendChild(this._divMain);
        this._posX = bounds.posX;
        this._posY = bounds.posY;
        this._maxWidth = bounds.width;
        this._maxHeight = bounds.height;
        this._divMain.style.left = this._posX + "px";
        this._divMain.style.top = this._posY + "px";
        this._divMain.style.maxWidth = this._maxWidth + "px";
        this._divMain.style.maxHeight = this._maxHeight + "px";
        this.didShow();
    }

    /** Finalizes mounting by focusing the container and notifying show callbacks. */
    private didShow() {
        this._divMain.focus();
        if (this._onShow) {
            this._onShow.forEach((func) => func());
        }
    }

    /**
     * If mounted, focuses the popup, removes it from the iframe body, and invokes close
     * callbacks once. Repeated close calls are no-ops after the first removes the element.
     */
    public close() {
        if (this._qinFrame.getIFrameDoc().body.contains(this._divMain)) {
            this._divMain.focus();
            this._qinFrame.getIFrameDoc().body.removeChild(this._divMain);
            if (this._onClose) {
                this._onClose.forEach((func) => func());
            }
        }
    }

    /** Closes a mounted popup or shows it at the default position when unmounted. */
    public toggle() {
        if (this._qinFrame.getIFrameDoc().body.contains(this._divMain)) {
            this.close();
        } else {
            this.show();
        }
    }

    /** Returns the host frame used for iframe and document access. */
    public get jobber(): QinFrame {
        return this._qinFrame;
    }

    /** Returns the caller-owned content element nested in divMain. */
    public get divContent(): HTMLDivElement {
        return this._divContent;
    }

    /** Returns the focusable popup container that is mounted into the iframe body. */
    public get divMain(): HTMLDivElement {
        return this._divMain;
    }

    /** Returns the last left position in iframe-document pixels. */
    public get posX(): number {
        return this._posX;
    }

    /** Returns the last top position in iframe-document pixels. */
    public get posY(): number {
        return this._posY;
    }

    /** Returns the last calculated maximum width in pixels. */
    public get maxWidth(): number {
        return this._maxWidth;
    }

    /** Returns the last calculated maximum height in pixels. */
    public get maxHeight(): number {
        return this._maxHeight;
    }
}
