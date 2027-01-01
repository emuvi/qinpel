import { QinSoul, QinStyles } from "qin_soul";
import { QinFrame } from "./qin-frame";

export class QinFrameDialog {
    /** The host frame whose iframe document owns this dialog. */
    private _qinFrame: QinFrame;
    /** The text rendered in the dialog header. */
    private _title: string;
    /** The caller-owned content element placed in the dialog pack. */
    private _divContent: HTMLDivElement;
    private _divDialog = document.createElement("div");
    private _divTop = document.createElement("div");
    private _spanTitle = document.createElement("span");
    private _spanClose = document.createElement("span");
    private _imgClose = document.createElement("img");
    private _divPack = document.createElement("div");

    /** Prevents repeated show/close operations from changing body ownership twice. */
    private _showing = false;
    /** Snapshot of the iframe body's direct children while the dialog is visible. */
    private _docNodes: ChildNode[] = [];

    /**
     * Creates a full-frame dialog that temporarily replaces the iframe body content.
     * The content element is moved into the dialog and remains caller-owned; construction
     * only creates the chrome and attaches the close action.
     * @param qinFrame Host frame.
     * @param title Dialog title.
     * @param divContent Dialog content element.
     */
    public constructor(qinFrame: QinFrame, title: string, divContent: HTMLDivElement) {
        this._qinFrame = qinFrame;
        this._title = title;
        this._divContent = divContent;
        this.initDialog();
        this.initTop();
        this.initPack();
    }

    /** Applies the dialog's absolute, column-oriented frame styles. */
    private initDialog() {
        styles.applyOnDialog(this._divDialog);
    }

    /**
     * Builds the title bar and wires the close image through the shared action system.
     * The close control calls close(), so it also restores nodes without a separate listener.
     */
    private initTop() {
        styles.applyOnDialogTop(this._divTop);
        this._divDialog.appendChild(this._divTop);
        styles.applyOnDialogTitle(this._spanTitle);
        this._spanTitle.innerText = this._title;
        this._divTop.appendChild(this._spanTitle);
        styles.applyOnDialogClose(this._spanClose);
        this._divTop.appendChild(this._spanClose);
        styles.applyOnDialogImage(this._imgClose);
        this._imgClose.src = "/pub/qin_desk/assets/frame-close.png";
        this._spanClose.appendChild(this._imgClose);
        QinSoul.arms.addAction(this._spanClose, (_) => {
            this.close();
        });
    }

    /** Adds the caller-provided content element to the flexing, scrollable dialog pack. */
    private initPack() {
        this._divDialog.appendChild(this._divPack);
        styles.applyOnDialogPack(this._divPack);
        this._divPack.appendChild(this._divContent);
    }

    /**
     * Replaces all direct children of the iframe body with this dialog and preserves that
     * exact ChildNode snapshot for close(). A second show call is a no-op until close().
     * @remarks
     * Moving nodes out of the body does not copy or clone them. Calling show() again after
     * the dialog is already visible leaves ownership and callback state unchanged.
     */
    public show() {
        if (this._showing) {
            return;
        }
        this._docNodes = [];
        for (let i = 0; i < this._qinFrame.getIFrameDoc().body.childNodes.length; i++) {
            const child = this._qinFrame.getIFrameDoc().body.childNodes[i];
            this._docNodes.push(child);
        }
        for (const child of this._docNodes) {
            this._qinFrame.getIFrameDoc().body.removeChild(child);
        }
        this._qinFrame.getIFrameDoc().body.appendChild(this._divDialog);
        this._showing = true;
    }

    /**
     * Removes the dialog, then appends every saved direct body child in snapshot order.
     * This is a no-op if the dialog is not currently showing.
     * @remarks
     * Existing nodes are restored as live DOM nodes rather than recreated. The close control
     * and any external caller share this same state transition.
     */
    public close() {
        if (!this._showing) {
            return;
        }
        this._qinFrame.getIFrameDoc().body.removeChild(this._divDialog);
        for (const child of this._docNodes) {
            this._qinFrame.getIFrameDoc().body.appendChild(child);
        }
        this._docNodes = [];
        this._showing = false;
    }
}

const styles = {
    applyOnDialog: (el: HTMLDivElement) => {
        el.style.position = "absolute";
        el.style.top = "0px";
        el.style.right = "0px";
        el.style.bottom = "0px";
        el.style.left = "0px";
        el.style.display = "flex";
        el.style.flexDirection = "column";
    },
    applyOnDialogTop: (el: HTMLDivElement) => {
        el.style.flex = "0";
        el.style.padding = "3px";
        el.style.margin = "0px";
        el.style.border = "0px";
        el.style.display = "flex";
        el.style.flexDirection = "row";
        el.style.flexWrap = "wrap";
        el.style.alignItems = "center";
        el.style.backgroundColor = QinStyles.ColorForeground;
        el.style.color = QinStyles.ColorBackground;
    },
    applyOnDialogPack: (el: HTMLDivElement) => {
        el.style.flex = "1";
        el.style.overflow = "auto";
        el.style.display = "flex";
        el.style.justifyContent = "center";
        el.style.alignItems = "center";
        el.style.padding = "0px";
        el.style.margin = "0px";
        el.style.border = "0px";
    },
    applyOnDialogTitle: (el: HTMLSpanElement) => {
        el.style.flex = "1";
        el.style.textAlign = "center";
        el.style.fontWeight = "bold";
    },
    applyOnDialogClose: (el: HTMLSpanElement) => {
        el.style.flex = "0";
        el.style.padding = "0px";
        el.style.margin = "0px";
        el.style.border = "0px";
        el.style.display = "flex";
        el.style.justifyContent = "center";
        el.style.alignItems = "center";
    },
    applyOnDialogImage: (el: HTMLImageElement) => {
        el.style.padding = "0px";
        el.style.margin = "0px";
        el.style.border = "0px";
    },
};
