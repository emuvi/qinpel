import { QinBase } from "./qin-base";

/**
 * Heading component backed by an HTML heading element.
 *
 * The level selects the DOM tag (`h1` through `h6`) and is not otherwise
 * normalized. Text updates flow through the underlying `textContent`, so markup
 * supplied as title text remains literal text.
 */
export class QinHeader extends QinBase {
    /**
     * Creates an HTML heading of the requested level.
     * @param level Heading level used verbatim to form `h${level}`.
     * @param title Optional initial text content.
     * @param isQindred Optional style-key namespace prepended to `label`.
     */
    public constructor(level: number, title?: string, isQindred?: string) {
        super((isQindred ? isQindred + "_" : "") + "label", document.createElement("h" + level));
        if (title) {
            this.qinedHTML.textContent = title;
        }
    }

    /** Returns the root DOM element with its HTMLHeadingElement type. */
    public override castedQine(): HTMLHeadingElement {
        return this.qinedHTML as HTMLHeadingElement;
    }

    /** Gets the heading's current text, or null when the DOM text is cleared. */
    public get title(): string | null {
        return this.qinedHTML.textContent;
    }

    /** Sets or clears the heading's literal text content. */
    public set title(title: string | null) {
        this.qinedHTML.textContent = title;
    }

    /**
     * Applies CSS declarations and preserves fluent QinHeader chaining.
     * @param styles CSS properties to merge onto the heading.
     */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinHeader {
        super.styled(styles);
        return this;
    }
}
