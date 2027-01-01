import { QinBase } from "./qin-base";
import { QinColumn } from "./qin-column";
import { QinLabel } from "./qin-label";
import { QinLine } from "./qin-line";

/**
 * Column layout that renders a title line above a body line.
 *
 * The title label is also linked to every child through `qinLink`, and the
 * internal body line is designated as `bodyBase` so inherited layout operations
 * target the content area rather than the title/head infrastructure.
 */
export class QinTitled extends QinColumn {
    /** Label displayed in the head line. */
    private _titleLabel: QinLabel;
    /** Row that contains the title label. */
    private _headLine = new QinLine();
    /** Row that contains user content. */
    private _bodyLine = new QinLine();

    /**
     * Creates the titled layout and optionally installs initial body items.
     * @param options Optional custom label and initial body children.
     * @param isQindred Optional style-key namespace prepended to `titled`.
     */
    public constructor(options?: QinTitledSet, isQindred?: string) {
        super(null, (isQindred ? isQindred + "_" : "") + "titled");
        if (options?.label) {
            this._titleLabel = options.label;
        } else {
            this._titleLabel = new QinLabel();
        }
        if (options?.items) {
            options.items.forEach((item) => {
                item.install(this._bodyLine);
                this._titleLabel.qinLink(item);
            });
        }
        this.styleAsMarginRight(3);
        this._titleLabel.install(this._headLine);
        this._headLine.install(this);
        this._bodyLine.install(this);
        this.bodyBase = this._bodyLine;
    }

    /** Current title text exposed by the internal QinLabel. */
    public get title(): string {
        return this._titleLabel.title;
    }

    /** Updates the title text in the internal QinLabel. */
    public set title(title: string) {
        this._titleLabel.title = title;
    }

    /**
     * Installs an item in the body line and links it to the title label.
     * @param item Component to add to the body.
     * @returns This titled component for fluent chaining.
     */
    public override put(item: QinBase): QinTitled {
        item.install(this._bodyLine);
        this._titleLabel.qinLink(item);
        return this;
    }

    /**
     * Adds a child through QinColumn, then links that child to the title label.
     * Infrastructure children are not the normal use case.
     */
    public override addChild(child: QinBase): QinTitled {
        super.addChild(child);
        this._titleLabel.qinLink(child);
        return this;
    }

    /**
     * Removes a head/body infrastructure line directly or a body item otherwise.
     * @param child The line or body component to remove.
     * @returns This titled component for fluent chaining.
     */
    public override delChild(child: QinBase): QinTitled  {
        if (child === this._bodyLine || child === this._headLine) {
            super.delChild(child);
        } else {
            this._bodyLine.delChild(child);
        }
        return this;
    }

    /**
     * Applies CSS declarations and preserves fluent QinTitled chaining.
     * @param styles CSS properties to merge onto the root element.
     */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinTitled {
        super.styled(styles);
        return this;
    }
}

/** Constructor options for {@link QinTitled}. */
export type QinTitledSet = {
    /** Optional custom title label; a blank QinLabel is used otherwise. */
    label?: QinLabel;
    /** Optional components to install into the body line at construction. */
    items?: QinBase[];
};
