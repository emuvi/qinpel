import { QinBase } from "./qin-base";

/**
 * Visual separator rendered as a six-pixel-wide or six-pixel-tall gradient.
 *
 * The default constructor orientation is vertical unless `options.horizontal`
 * is true. Switching orientation updates the fixed dimensions and gradient axis
 * instead of changing the root element type.
 */
export class QinDivider extends QinBase {
    /** Tracks the active orientation independently of the inline CSS state. */
    private _isHorizontal = true;

    /**
     * Creates a divider and selects its initial orientation.
     * @param options Set `horizontal` to create a horizontal divider.
     * @param isQindred Optional style-key namespace prepended to `divider`.
     */
    public constructor(options?: QinDividerSet, isQindred?: string) {
        super((isQindred ? isQindred + "_" : "") + "divider", document.createElement("div"));
        if (options?.horizontal) {
            this.setHorizontal();
        } else {
            this.setVertical();
        }
    }

    /** Returns the root DOM element with its HTMLDivElement type. */
    public override castedQine(): HTMLDivElement {
        return this.qinedHTML as HTMLDivElement;
    }

    /**
     * Applies CSS declarations and preserves fluent QinDivider chaining.
     * @param styles CSS properties to merge onto the root element.
     */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinDivider {
        super.styled(styles);
        return this;
    }

    /**
     * Configures a six-pixel-high, width-fluid horizontal separator.
     * This resets horizontal width constraints and applies a vertical gradient.
     */
    public setHorizontal() {
        this.qinedHTML.style.minWidth = "initial";
        this.qinedHTML.style.maxWidth = "initial";
        this.qinedHTML.style.minHeight = "6px";
        this.qinedHTML.style.maxHeight = "6px";
        this.qinedHTML.style.height = "6px";
        this.qinedHTML.style.background = "linear-gradient(180deg, rgba(255,250,239,0.1) 0%, rgba(255,250,239,0.1) 26%, rgba(24,0,39,0.8) 42%, rgba(24,0,39,0.8) 58%, rgba(255,250,239,0.1) 74%, rgba(255,250,239,0.1) 100%)";
        this._isHorizontal = true;
    }

    /**
     * Configures a six-pixel-wide, height-fluid vertical separator.
     * This resets vertical height constraints and applies a horizontal gradient.
     */
    public setVertical() {
        this.qinedHTML.style.flexDirection = "row";
        this.qinedHTML.style.minWidth = "6px";
        this.qinedHTML.style.maxWidth = "6px";
        this.qinedHTML.style.minHeight = "initial";
        this.qinedHTML.style.maxHeight = "initial";
        this.qinedHTML.style.width = "6px";
        this.qinedHTML.style.background = "linear-gradient(90deg, rgba(255,250,239,0.1) 0%, rgba(255,250,239,0.1) 26%, rgba(24,0,39,0.8) 42%, rgba(24,0,39,0.8) 58%, rgba(255,250,239,0.1) 74%, rgba(255,250,239,0.1) 100%)";
        this._isHorizontal = false;
    }

    /** Whether the divider is currently configured horizontally. */
    public get isHorizontal(): boolean {
        return this._isHorizontal;
    }
}

/** Constructor options controlling the initial divider orientation. */
export type QinDividerSet = {
    /** When true, create a horizontal divider; otherwise create a vertical one. */
    horizontal?: boolean;
};
