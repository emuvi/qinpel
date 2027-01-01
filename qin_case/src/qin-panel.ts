import { QinBase } from "./qin-base";

/**
 * Base flex container for layout components.
 *
 * Panels are positioned relatively, use flex display, default to a row
 * direction, and disable wrapping unless a subclass overrides that behavior.
 * Initial items are installed immediately during construction.
 */
export class QinPanel extends QinBase {
    /**
     * Creates a panel and installs any configured initial items.
     * @param options Optional initial children.
     * @param isQindred Optional style-key namespace prepended to `panel`.
     */
    public constructor(options?: QinPanelSet, isQindred?: string) {
        super((isQindred ? isQindred + "_" : "") + "panel", document.createElement("div"));
        if (options?.items) {
            for (const item of options.items) {
                item.install(this);
            }
        }
        this.styleAsPositionRelative();
        this.styleAsDisplayFlex();
        this.styleAsFlexDirectionRow();
        this.styleAsFlexWrapNot();
    }

    /** Returns the root DOM element with its HTMLDivElement type. */
    public override castedQine(): HTMLDivElement {
        return this.qinedHTML as HTMLDivElement;
    }

    /**
     * Installs and appends an item as a direct child.
     * @param item Component to move into this panel.
     * @returns This panel for fluent chaining.
     */
    public override put(item: QinBase): QinPanel {
        item.install(this);
        return this;
    }

    /**
     * Applies CSS declarations and preserves fluent QinPanel chaining.
     * @param styles CSS properties to merge onto the root element.
     */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinPanel {
        super.styled(styles);
        return this;
    }
}

/** Constructor options for {@link QinPanel}. */
export type QinPanelSet = {
    /** Children to install into the panel in array order. */
    items?: QinBase[];
};
