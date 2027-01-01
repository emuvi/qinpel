import { QinDimension, QinGrandeur } from "qin_soul";
import { QinPanel } from "./qin-panel";

/**
 * Empty panel used to reserve named or explicit layout dimensions.
 *
 * The supplied dimension is applied as the component size; no children are
 * initialized because the constructor intentionally passes null to QinPanel.
 */
export class QinSpacer extends QinPanel {
    /**
     * Creates an empty-sized panel.
     * @param space Pixel dimension or named QinGrandeur size.
     * @param isQindred Optional style-key namespace prepended to `spacer`.
     */
    public constructor(space: QinDimension | QinGrandeur, isQindred?: string) {
        super(null, (isQindred ? isQindred + "_" : "") + "spacer");
        this.styleAsSize(space);
    }

    /**
     * Applies CSS declarations and preserves fluent QinSpacer chaining.
     * @param styles CSS properties to merge onto the root element.
     */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinSpacer {
        super.styled(styles);
        return this;
    }
}
