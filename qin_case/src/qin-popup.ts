import { QinFramePopup } from "qin_desk/types/qin-frame-popup";
import { QinBounds } from "qin_soul";
import { QinBase } from "./qin-base";
import { QinPanel } from "./qin-panel";
import { Qine } from "./qin-tools";

/** Standalone popup frame with a QinCase body component. */
export class QinPopup {
    private _qinMain: QinFramePopup;

    /**
     * Creates a popup around a QinPanel's native content element.
     * @param contents Panel whose native element becomes the popup body.
     */
    public constructor(contents: QinPanel) {
        this._qinMain = Qine.qinpel.frame.newPopup(contents.castedQine());
    }

    /** Shows the popup using its frame's default placement. */
    public show() {
        this._qinMain.show();
    }

    /** Shows the popup relative to a QinBase component. */
    public showOnParent(parent: QinBase) {
        this._qinMain.showOnParent(parent.qinedHTML);
    }

    /** Shows the popup constrained to the supplied bounds. */
    public showOnBounds(bounds: QinBounds) {
        this._qinMain.showOnBounds(bounds);
    }

    /** Closes the popup. */
    public close() {
        this._qinMain.close();
    }
}
