import { QinBase } from "./qin-base";
import { QinPanel, QinPanelSet } from "./qin-panel";

/**
 * Overlay-style panel that keeps all children installed but displays only one.
 *
 * The first child remains visible by default; adding subsequent children hides
 * existing children. `show` can reveal a specific previously added component.
 */
export class QinStack extends QinPanel {
    /**
     * Creates a stack and optionally installs initial children.
     * @param options Optional initial components.
     * @param isQindred Optional style-key namespace prepended to `stack`.
     */
    public constructor(options?: QinPanelSet, isQindred?: string) {
        super(options, (isQindred ? isQindred + "_" : "") + "stack");
    }

    /**
     * Alias for {@link put} that adds a child to the stack.
     * @param child Component to install.
     * @returns This stack for fluent chaining.
     */
    public stack(child: QinBase): QinStack {
        return this.put(child);
    }

    /**
     * Displays one tracked child and hides every other direct child.
     * @param child Component to reveal.
     */
    public show(child: QinBase) {
        this.baseChildren.forEach((inChild) => {
            if (inChild === child) {
                inChild.reDisplay();
            } else {
                inChild.unDisplay();
            }
        });
    }

    /**
     * Installs an item directly in this stack.
     * @param item Component to move into the stack.
     * @returns This stack for fluent chaining.
     */
    public override put(item: QinBase): QinStack {
        item.install(this);
        return this;
    }

    /**
     * Hides existing children before mounting a new child through QinPanel.
     * This makes the newly added child a newly selected stack entry.
     */
    public override addChild(child: QinBase): QinStack {
        this.baseChildren.forEach((inChild) => {
            inChild.unDisplay();
        });
        super.addChild(child);
        return this;
    }

    /**
     * Applies CSS declarations and preserves fluent QinStack chaining.
     * @param styles CSS properties to merge onto the root element.
     */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinStack {
        super.styled(styles);
        return this;
    }
}
