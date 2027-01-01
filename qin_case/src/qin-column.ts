import { QinBase } from "./qin-base";
import { QinPanel, QinPanelSet } from "./qin-panel";

/**
 * A vertical-panel specialization of {@link QinPanel}.
 *
 * The constructor applies a column flex direction and stretches direct children
 * across the cross axis. It also prefixes its inherited style key with the
 * optional `isQindred` namespace.
 */
export class QinColumn extends QinPanel {
    /**
     * Creates a column and establishes the default flex styling.
     * @param options Initial children, inherited from {@link QinPanelSet}.
     * @param isQindred Optional style-key namespace prepended to `column`.
     */
    public constructor(options?: QinPanelSet, isQindred?: string) {
        super(options, (isQindred ? isQindred + "_" : "") + "column");
        this.styleAsFlexDirectionColumn();
        this.styleAsAlignItemsStretch();
    }

    /**
     * Applies CSS declarations and preserves fluent QinColumn chaining.
     * @param styles CSS properties to merge onto the root element.
     */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinColumn {
        super.styled(styles);
        return this;
    }

    /**
     * Installs and appends an item as a direct child of this column.
     * @param item Component to move into this column.
     * @returns This column for fluent chaining.
     */
    public override put(item: QinBase): QinColumn {
        item.install(this);
        return this;
    }
}
