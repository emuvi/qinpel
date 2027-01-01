import { QinArms, QinDimension, QinGrandeur, QinSkin } from "qin_soul";
import { QinAsset } from "./qin-assets";
import { QinBase } from "./qin-base";
import { QinIcon } from "./qin-icon";
import { QinPanel } from "./qin-panel";
import { QinScroll } from "./qin-scroll";

/**
 * Bordered, resizable panel with a scrollable body.
 *
 * The public child surface is the internal QinScroll, not the outer sizer
 * element. A resize arm is registered with `QinArms`; the default 180x90 size
 * is replaced by `options.size`, and the body remains absolutely bounded to the
 * sizer while the size grip stays at bottom-right.
 */
export class QinSizer extends QinPanel {
    /** Scroll viewport that owns the public content installed by put(). */
    private _bodyScroll = new QinScroll();
    /** Bottom-right resize grip rendered by the shared QinArms resizer. */
    private _sizerIcon = new QinIcon(QinAsset.CaseSizer, QinGrandeur.MICRO);

    /**
     * Creates a bordered sizer, installs its body and resize arm, and enables
     * the shared DOM resizing behavior.
     * @param child Optional initial component installed into the scroll body.
     * @param options Optional fixed or named size overriding the 180x90 default.
     * @param isQindred Optional style-key namespace prepended to `sizer`.
     */
    public constructor(child?: QinBase, options?: QinSizerSet, isQindred?: string) {
        super(undefined, (isQindred ? isQindred + "_" : "") + "sizer");
        if (child) {
            child.install(this._bodyScroll);
        }
        this.styleAsBordered();
        this.styleAsDisplayInitial();
        this.styleAsSize({width: 180, height: 90});
        if (options?.size) {
            this.styleAsSize(options?.size);
        }
        this._bodyScroll.styleAsSizeInitial();
        this._bodyScroll.styleAsPositionAbsolute();
        this._bodyScroll.styleAsBounds(0, 0, 0, 0);
        this._sizerIcon.styleAsPositionAbsolute();
        this._sizerIcon.styleAsBottomRight(3, 3);
        this._bodyScroll.install(this);
        this._sizerIcon.install(this);
        QinArms.addResizer([this._sizerIcon.qinedHTML], this.qinedHTML);
        this.bodyBase = this._bodyScroll;
    }

    /**
     * Installs an item in the internal scroll body rather than on the sizer shell.
     * @param item Component to move into the scroll body.
     * @returns This sizer for fluent chaining.
     */
    public override put(item: QinBase): QinSizer {
        item.install(this._bodyScroll);
        return this;
    }

    /**
     * Applies CSS declarations and preserves fluent QinSizer chaining.
     * @param styles CSS properties to merge onto the root element.
     */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinSizer {
        super.styled(styles);
        return this;
    }
}

export type QinSizerSet = {
    /** Explicit pixel dimensions or a named QinGrandeur size. */
    size?: QinDimension | QinGrandeur;
};
