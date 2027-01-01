import { QinBase } from "./qin-base";
import { QinPanel, QinPanelSet } from "./qin-panel";

/**
 * Wrapping, flex-row specialization of {@link QinPanel}.
 *
 * It starts at the left, aligns children to the flex-end cross axis, permits
 * wrapping, and establishes min-content constraints for both dimensions.
 */
export class QinLine extends QinPanel {
    /**
     * Creates a row panel and applies line-oriented defaults.
     * @param options Optional initial direct children.
     * @param isQindred Optional style-key namespace prepended to `line`.
     */
    public constructor(options?: QinPanelSet, isQindred?: string) {
        super(options, (isQindred ? isQindred + "_" : "") + "line");
        this.styleAsFlexDirectionRow();
        this.styleAsFlexWrap();
        this.styleAsAlignItemsFlexEnd();
        this.styleAsJustifyContentFlexStart();
        this.qinedHTML.style.minWidth = "min-content";
        this.qinedHTML.style.minHeight = "min-content";
    }

    /**
     * Applies CSS declarations and preserves fluent QinLine chaining.
     * @param styles CSS properties to merge onto the root element.
     */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinLine {
        super.styled(styles);
        return this;
    }

    /**
     * Installs an item directly in this line.
     * @param item Component to move into the line.
     * @returns This line for fluent chaining.
     */
    public override put(item: QinBase): QinLine {
        item.install(this);
        return this;
    }
}
