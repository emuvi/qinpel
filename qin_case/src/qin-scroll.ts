import { QinBase } from "./qin-base";
import { QinPanel } from "./qin-panel";

/**
 * Panel specialization that exposes the browser's scroll metrics.
 *
 * When a child is supplied it is installed immediately. Overflow styling comes
 * from the inherited `styleAsScroll` helper, while the getters delegate to the
 * underlying scroll container.
 */
export class QinScroll extends QinPanel {
    /**
     * Creates a scroll panel and optionally installs one initial child.
     * @param child Optional component to install as the sole initial item.
     * @param isQindred Optional style-key namespace prepended to `scroll`.
     */
    public constructor(child?: QinBase, isQindred?: string) {
        super(child ? { items: [child] } : undefined, (isQindred ? isQindred + "_" : "") + "scroll");
        this.styleAsScroll();
    }

    /** Reports whether rendered content is taller than the visible viewport. */
    public hasScroll() {
        return this.qinedHTML.scrollHeight > this.qinedHTML.clientHeight;
    }

    /** Current vertical scroll offset in pixels. */
    public get scrollTop() {
        return this.qinedHTML.scrollTop;
    }

    /** Current horizontal scroll offset in pixels. */
    public get scrollLeft() {
        return this.qinedHTML.scrollLeft;
    }

    /** Total scrollable content height in pixels. */
    public get scrollHeight() {
        return this.qinedHTML.scrollHeight;
    }

    /** Total scrollable content width in pixels. */
    public get scrollWidth() {
        return this.qinedHTML.scrollWidth;
    }

    /**
     * Installs and appends an item directly in the scroll panel.
     * @param item Component to move into the panel.
     * @returns This scroll panel for fluent chaining.
     */
    public override put(item: QinBase): QinScroll {
        item.install(this);
        return this;
    }

    /**
     * Applies CSS declarations and preserves fluent QinScroll chaining.
     * @param styles CSS properties to merge onto the root element.
     */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinScroll {
        super.styled(styles);
        return this;
    }
}
