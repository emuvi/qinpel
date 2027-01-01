import { QinArms } from "./qin-arms";

/**
 * Default Qinpel palette and typography values used throughout Qin UI controls.
 * These hexadecimal strings include an alpha channel where an eighth digit is present.
 * The exported object is the canonical source for foreground, background, state, and
 * focus colors, and its FontName and FontSize values describe the default type setting.
 */
export const QinStyles = {
    /** Primary text and border color for regular controls. */
    ColorForeground: "#180027ff",
    /** Default page and panel background color. */
    ColorBackground: "#fffcf9ff",
    /** Editable-control background when it is not focused. */
    ColorInactive: "#fff7ffff",
    /** Editable-control background while it has focus. */
    ColorActive: "#fff0f0ff",
    /** Border accent used by editable controls while focused. */
    ColorAccent: "#ae0000ff",
    /** Actionable-control background when it is not focused. */
    ColorInactiveAct: "#f0f7ffff",
    /** Actionable-control background while it has focus. */
    ColorActiveAct: "#ddddffff",
    /** Border accent used by actionable controls while focused. */
    ColorAccentAct: "#0000aeff",
    /** Read-only and disabled-control background. */
    ColorBlocked: "#f0f0f0ff",
    /** Read-only-control background while it has focus. */
    ColorEntered: "#e7f0e7ff",
    /** Read-only-control border accent while it has focus. */
    ColorAttend: "#496b49ff",
    /** Overlay or selection highlight color. */
    ColorSelected: "#5d72de8f",
    /** Border and resize affordance highlight color. */
    ColorResize: "#dec9ffff",
    /** Default font family name. */
    FontName: "SourceSansPro",
    /** Default CSS font size. */
    FontSize: "16px",
};

/**
 * Default palette values for color-picker controls.
 * Picked and unpicked controls expose separate inactive and active background states,
 * while foreground and active accent colors mirror QinStyles conventions.
 */
export const QinStylesPicker = {
    /** Default text and border color for picker controls. */
    ColorPickerForeground: "#180027ff",
    /** Focus border accent used by active picker controls. */
    ColorPickerAccentAct: "#0000aeff",
    /** Unpicked picker background when not focused. */
    ColorUnPickedInactiveAct: "#f0f7ffff",
    /** Unpicked picker background when focused. */
    ColorUnPickedActiveAct: "#ddddffff",
    /** Picked picker background when not focused. */
    ColorPickedInactiveAct: "#85c0ffff",
    /** Picked picker background when focused. */
    ColorPickedActiveAct: "#8f8fffff",
};

function styleAsBody(el: HTMLElement) {
    document.body.style.position = "fixed";
    document.body.style.inset = "0";
    document.body.style.overflow = "auto";
    el.style.position = "fixed";
    el.style.inset = "7px";
    el.style.overflow = "auto";
    el.style.display = "flex";
    el.style.justifyContent = "stretch";
    el.style.alignItems = "stretch";
    styleAsSizeInitial(el);
}

function styleAsWhole(el: HTMLElement) {
    el.style.flex = "100 100 auto";
    styleAsSizeInitial(el);
}

function styleAsBase(el: HTMLElement) {
    el.style.minHeight = "fit-content";
    el.style.minWidth = "fit-content";
    el.style.maxHeight = "fit-content";
    el.style.maxWidth = "fit-content";
}

function styleAsSpaced(el: HTMLElement) {
    el.style.margin = "3px";
    el.style.padding = "4px";
}

function styleAsBordered(el: HTMLElement) {
    styleAsSpaced(el);
    el.style.border = "1px solid " + QinStyles.ColorForeground;
    el.style.borderRadius = "3px";
}

function styleAsEditable(el: HTMLElement) {
    styleAsBordered(el);
    el.tabIndex = 0;
    el.style.outline = "none";
    el.style.color = QinStyles.ColorForeground;
    el.style.backgroundColor = QinStyles.ColorInactive;
    el.addEventListener("focus", _styledAsEditableFocusEvent);
    el.addEventListener("focusout", _styledAsEditableFocusoutEvent);
    el.removeEventListener("focus", _styledAsReadOnlyFocusEvent);
    el.removeEventListener("focusout", _styledAsReadOnlyFocusoutEvent);
    el.removeEventListener("focus", _styledAsActionableFocusEvent);
    el.removeEventListener("focusout", _styledAsActionableFocusoutEvent);
}

function styleAsReadOnly(el: HTMLElement) {
    styleAsBordered(el);
    el.tabIndex = 0;
    el.style.outline = "none";
    el.style.color = QinStyles.ColorForeground;
    el.style.backgroundColor = QinStyles.ColorBlocked;
    el.removeEventListener("focus", _styledAsEditableFocusEvent);
    el.removeEventListener("focusout", _styledAsEditableFocusoutEvent);
    el.addEventListener("focus", _styledAsReadOnlyFocusEvent);
    el.addEventListener("focusout", _styledAsReadOnlyFocusoutEvent);
    el.removeEventListener("focus", _styledAsActionableFocusEvent);
    el.removeEventListener("focusout", _styledAsActionableFocusoutEvent);
}

function styleAsActionable(el: HTMLElement, styles: QinActionableStyles = QinStyles) {
    styleAsBordered(el);
    el.tabIndex = 0;
    el.style.outline = "none";
    el['actionableStyles'] = styles;
    el.style.color = styles.ColorForeground;
    el.style.backgroundColor = styles.ColorInactiveAct;
    el.removeEventListener("focus", _styledAsEditableFocusEvent);
    el.removeEventListener("focusout", _styledAsEditableFocusoutEvent);
    el.removeEventListener("focus", _styledAsReadOnlyFocusEvent);
    el.removeEventListener("focusout", _styledAsReadOnlyFocusoutEvent);
    el.addEventListener("focus", _styledAsActionableFocusEvent);
    el.addEventListener("focusout", _styledAsActionableFocusoutEvent);
}

/**
 * Palette subset required by actionable elements.
 * All members are CSS color strings and are stored by styleAsActionable on the element
 * for use by subsequent focus and focusout event handlers.
 */
export type QinActionableStyles = {
    /** Text and default border color for the actionable element. */
    ColorForeground: string;
    /** Background while the element does not have focus. */
    ColorInactiveAct: string;
    /** Background while the element has focus. */
    ColorActiveAct: string;
    /** Border accent while the element has focus. */
    ColorAccentAct: string;
};

function _styledAsEditableFocusEvent() {
    this.style.backgroundColor = QinStyles.ColorActive;
    this.style.border = "1px solid " + QinStyles.ColorAccent;
}

function _styledAsEditableFocusoutEvent() {
    this.style.backgroundColor = QinStyles.ColorInactive;
    this.style.border = "1px solid " + QinStyles.ColorForeground;
}

function _styledAsReadOnlyFocusEvent() {
    this.style.backgroundColor = QinSkin.styles.ColorEntered;
    this.style.border = "1px solid " + QinSkin.styles.ColorAttend;
}

function _styledAsReadOnlyFocusoutEvent() {
    this.style.backgroundColor = QinSkin.styles.ColorBlocked;
    this.style.border = "1px solid " + QinSkin.styles.ColorForeground;
}

function _styledAsActionableFocusEvent() {
    const styles = this['actionableStyles'] as QinActionableStyles;
    this.style.backgroundColor = styles.ColorActiveAct;
    this.style.border = "1px solid " + styles.ColorAccentAct;
}

function _styledAsActionableFocusoutEvent() {
    const styles = this['actionableStyles'] as QinActionableStyles;
    this.style.backgroundColor = styles.ColorInactiveAct;
    this.style.border = "1px solid " + styles.ColorForeground;
}

function styleMaxSizeForNotOverFlow(el: HTMLElement, parent?: HTMLElement) {
    if (!parent) {
        parent = el.parentElement;
    }
    if (parent) {
        let maxWidth = 0;
        let maxHeight = 0;
        let imediate = el;
        do {
            maxWidth = maxWidth + imediate.clientLeft;
            maxHeight = maxHeight + imediate.clientTop;
            imediate = imediate.parentElement;
        } while (imediate != null && imediate != parent);
        maxWidth = parent.clientWidth - maxWidth;
        maxHeight = parent.clientHeight - maxHeight;
        el.style.maxWidth = maxWidth + "px";
        el.style.maxHeight = maxHeight + "px";
    }
}

function styleAsScroll(el: HTMLElement) {
    el.style.overflow = "auto";
}

function styleAsMargin(el: HTMLElement, margin: number) {
    el.style.margin = getPixelsOrInitial(margin);
}

function styleAsMarginTop(el: HTMLElement, margin: number) {
    el.style.marginTop = getPixelsOrInitial(margin);
}

function styleAsMarginBottom(el: HTMLElement, margin: number) {
    el.style.marginBottom = getPixelsOrInitial(margin);
}

function styleAsMarginLeft(el: HTMLElement, margin: number) {
    el.style.marginLeft = getPixelsOrInitial(margin);
}

function styleAsMarginRight(el: HTMLElement, margin: number) {
    el.style.marginRight = getPixelsOrInitial(margin);
}

function styleAsPadding(el: HTMLElement, padding: number) {
    el.style.padding = getPixelsOrInitial(padding);
}

function styleAsPaddingTop(el: HTMLElement, padding: number) {
    el.style.paddingTop = getPixelsOrInitial(padding);
}

function styleAsPaddingBottom(el: HTMLElement, padding: number) {
    el.style.paddingBottom = getPixelsOrInitial(padding);
}

function styleAsPaddingLeft(el: HTMLElement, padding: number) {
    el.style.paddingLeft = getPixelsOrInitial(padding);
}

function styleAsPaddingRight(el: HTMLElement, padding: number) {
    el.style.paddingRight = getPixelsOrInitial(padding);
}

function styleAsBorder(el: HTMLElement, thick?: number, color: string = QinStyles.ColorForeground, style: BorderStyle = BorderStyle.SOLID) {
    if (thick) {
        el.style.border = thick + "px " + style + " " + color;
    } else {
        el.style.border = "none";
    }
}

function styleAsBorderTop(el: HTMLElement, thick?: number, color: string = QinStyles.ColorForeground, style: BorderStyle = BorderStyle.SOLID) {
    if (thick) {
        el.style.borderTop = thick + "px " + style + " " + color;
    } else {
        el.style.borderTop = "none";
    }
}

function styleAsBorderBottom(el: HTMLElement, thick?: number, color: string = QinStyles.ColorForeground, style: BorderStyle = BorderStyle.SOLID) {
    if (thick) {
        el.style.borderBottom = thick + "px " + style + " " + color;
    } else {
        el.style.borderBottom = "none";
    }
}

function styleAsBorderLeft(el: HTMLElement, thick?: number, color: string = QinStyles.ColorForeground, style: BorderStyle = BorderStyle.SOLID) {
    if (thick) {
        el.style.borderLeft = thick + "px " + style + " " + color;
    } else {
        el.style.borderLeft = "none";
    }
}

function styleAsBorderRight(el: HTMLElement, thick?: number, color: string = QinStyles.ColorForeground, style: BorderStyle = BorderStyle.SOLID) {
    if (thick) {
        el.style.borderRight = thick + "px " + style + " " + color;
    } else {
        el.style.borderRight = "none";
    }
}

function styleAsBorderRadius(el: HTMLElement, radius: number) {
    el.style.borderRadius = getPixelsOrInitial(radius);
}

function styleAsBorderTopLeftRadius(el: HTMLElement, radius: number) {
    el.style.borderTopLeftRadius = getPixelsOrInitial(radius);
}

function styleAsBorderTopRightRadius(el: HTMLElement, radius: number) {
    el.style.borderTopRightRadius = getPixelsOrInitial(radius);
}

function styleAsBorderBottomRightRadius(el: HTMLElement, radius: number) {
    el.style.borderBottomRightRadius = getPixelsOrInitial(radius);
}

function styleAsBorderBottomLeftRadius(el: HTMLElement, radius: number) {
    el.style.borderBottomLeftRadius = getPixelsOrInitial(radius);
}

function styleAsPositionStatic(el: HTMLElement) {
    el.style.position = "static";
}

function styleAsPositionRelative(el: HTMLElement) {
    el.style.position = "relative";
}

function styleAsPositionAbsolute(el: HTMLElement) {
    el.style.position = "absolute";
}

function styleAsPositionFixed(el: HTMLElement) {
    el.style.position = "fixed";
}

function styleAsPositionSticky(el: HTMLElement) {
    el.style.position = "sticky";
}

function styleAsPositionInherit(el: HTMLElement) {
    el.style.position = "inherit";
}

function styleAsPositionInitial(el: HTMLElement) {
    el.style.position = "initial";
}

function styleAsPositionRevert(el: HTMLElement) {
    el.style.position = "revert";
}

function styleAsPositionRevertLayer(el: HTMLElement) {
    el.style.position = "revert-layer";
}

function styleAsPositionUnset(el: HTMLElement) {
    el.style.position = "unset";
}

function styleAsDisplayBlock(el: HTMLElement) {
    el.style.display = "block";
}

function styleAsDisplayInline(el: HTMLElement) {
    el.style.display = "inline";
}

function styleAsDisplayInlineBlock(el: HTMLElement) {
    el.style.display = "inline-block";
}

function styleAsDisplayFlex(el: HTMLElement) {
    el.style.display = "flex";
}

function styleAsDisplayInlineFlex(el: HTMLElement) {
    el.style.display = "inline-flex";
}

function styleAsDisplayGrid(el: HTMLElement) {
    el.style.display = "grid";
}

function styleAsDisplayInlineGrid(el: HTMLElement) {
    el.style.display = "inline-grid";
}

function styleAsDisplayFlowRoot(el: HTMLElement) {
    el.style.display = "flow-root";
}

function styleAsDisplayNone(el: HTMLElement) {
    el.style.display = "none";
}

function styleAsDisplayContents(el: HTMLElement) {
    el.style.display = "contents";
}

function styleAsDisplayTable(el: HTMLElement) {
    el.style.display = "table";
}

function styleAsDisplayTableRow(el: HTMLElement) {
    el.style.display = "table-row";
}

function styleAsDisplayListItem(el: HTMLElement) {
    el.style.display = "list-item";
}

function styleAsDisplayInherit(el: HTMLElement) {
    el.style.display = "inherit";
}

function styleAsDisplayInitial(el: HTMLElement) {
    el.style.display = "initial";
}

function styleAsDisplayRevert(el: HTMLElement) {
    el.style.display = "revert";
}

function styleAsDisplayRevertLayer(el: HTMLElement) {
    el.style.display = "revert-layer";
}

function styleAsDisplayUnset(el: HTMLElement) {
    el.style.display = "unset";
}

function styleAsFlexDirectionRow(el: HTMLElement) {
    el.style.flexDirection = "row";
}

function styleAsFlexDirectionRowReverse(el: HTMLElement) {
    el.style.flexDirection = "row-reverse";
}

function styleAsFlexDirectionColumn(el: HTMLElement) {
    el.style.flexDirection = "column";
}

function styleAsFlexDirectionColumnReverse(el: HTMLElement) {
    el.style.flexDirection = "column-reverse";
}

function styleAsFlexWrap(el: HTMLElement) {
    el.style.flexWrap = "wrap";
}

function styleAsFlexWrapNot(el: HTMLElement) {
    el.style.flexWrap = "nowrap";
}

function styleAsFlexWrapReverse(el: HTMLElement) {
    el.style.flexWrap = "wrap-reverse";
}

function styleAsFlexMin(el: HTMLElement) {
    el.style.flex = "none";
}

function styleAsFlexMax(el: HTMLElement) {
    el.style.flex = "auto";
}

function styleAsFlexProp(el: HTMLElement, prop: number) {
    el.style.flex = prop + "";
}

function styleAsAllCentered(el: HTMLElement) {
    el.style.textAlign = "center";
    el.style.alignItems = "center";
    el.style.alignContent = "center";
    el.style.verticalAlign = "middle";
}

function styleAsJustifyContentFlexStart(el: HTMLElement) {
    el.style.justifyContent = "flex-start";
}

function styleAsJustifyContentFlexEnd(el: HTMLElement) {
    el.style.justifyContent = "flex-end";
}

function styleAsJustifyContentCenter(el: HTMLElement) {
    el.style.justifyContent = "center";
}

function styleAsJustifyContentSpaceBetween(el: HTMLElement) {
    el.style.justifyContent = "space-between";
}

function styleAsJustifyContentSpaceAround(el: HTMLElement) {
    el.style.justifyContent = "space-around";
}

function styleAsJustifyContentSpaceEvenly(el: HTMLElement) {
    el.style.justifyContent = "space-evenly";
}

function styleAsJustifyContentInitial(el: HTMLElement) {
    el.style.justifyContent = "initial";
}

function styleAsJustifyContentInherit(el: HTMLElement) {
    el.style.justifyContent = "inherit";
}

function styleAsAlignItemsNormal(el: HTMLElement) {
    el.style.alignItems = "normal";
}

function styleAsAlignItemsStretch(el: HTMLElement) {
    el.style.alignItems = "stretch";
}

function styleAsAlignItemsCenter(el: HTMLElement) {
    el.style.alignItems = "center";
}

function styleAsAlignItemsStart(el: HTMLElement) {
    el.style.alignItems = "start";
}

function styleAsAlignItemsEnd(el: HTMLElement) {
    el.style.alignItems = "end";
}

function styleAsAlignItemsFlexStart(el: HTMLElement) {
    el.style.alignItems = "flex-start";
}

function styleAsAlignItemsFlexEnd(el: HTMLElement) {
    el.style.alignItems = "flex-end";
}

function styleAsAlignItemsSelfStart(el: HTMLElement) {
    el.style.alignItems = "self-start";
}

function styleAsAlignItemsSelfEnd(el: HTMLElement) {
    el.style.alignItems = "self-end";
}

function styleAsAlignItemsAnchorCenter(el: HTMLElement) {
    el.style.alignItems = "anchor-center";
}

function styleAsAlignItemsBaseline(el: HTMLElement) {
    el.style.alignItems = "baseline";
}

function styleAsAlignItemsFirstBaseline(el: HTMLElement) {
    el.style.alignItems = "first baseline";
}

function styleAsAlignItemsLastBaseline(el: HTMLElement) {
    el.style.alignItems = "last baseline";
}

function styleAsAlignItemsSafeCenter(el: HTMLElement) {
    el.style.alignItems = "safe center";
}

function styleAsAlignItemsUnsafeCenter(el: HTMLElement) {
    el.style.alignItems = "unsafe center";
}

function styleAsAlignItemsInherit(el: HTMLElement) {
    el.style.alignItems = "inherit";
}

function styleAsAlignItemsInitial(el: HTMLElement) {
    el.style.alignItems = "initial";
}

function styleAsAlignItemsRevert(el: HTMLElement) {
    el.style.alignItems = "stretch";
}

function styleAsAlignItemsRevertLayer(el: HTMLElement) {
    el.style.alignItems = "revert-layer";
}

function styleAsAlignItemsUnset(el: HTMLElement) {
    el.style.alignItems = "unset";
}

function styleAsBounds(el: HTMLElement, top: number, right: number, bottom: number, left: number) {
    el.style.top = getPixelsOrInitial(top);
    el.style.right = getPixelsOrInitial(right);
    el.style.bottom = getPixelsOrInitial(bottom);
    el.style.left = getPixelsOrInitial(left);
}

function styleAsTop(el: HTMLElement, top: number) {
    el.style.top = getPixelsOrInitial(top);
}

function styleAsLeft(el: HTMLElement, left: number) {
    el.style.left = getPixelsOrInitial(left);
}

function styleAsTopLeft(el: HTMLElement, top: number, left: number) {
    el.style.top = getPixelsOrInitial(top);
    el.style.left = getPixelsOrInitial(left);
}

function styleAsTopRight(el: HTMLElement, top: number, right: number) {
    el.style.top = getPixelsOrInitial(top);
    el.style.right = getPixelsOrInitial(right);
}

function styleAsBottomRight(el: HTMLElement, bottom: number, right: number) {
    el.style.bottom = getPixelsOrInitial(bottom);
    el.style.right = getPixelsOrInitial(right);
}

function styleAsBottomLeft(el: HTMLElement, bottom: number, left: number) {
    el.style.bottom = getPixelsOrInitial(bottom);
    el.style.left = getPixelsOrInitial(left);
}

function styleAsBottom(el: HTMLElement, bottom: number) {
    el.style.bottom = getPixelsOrInitial(bottom);
}

function styleAsRight(el: HTMLElement, right: number) {
    el.style.right = getPixelsOrInitial(right);
}

function styleAsWidth(el: HTMLElement, width: number | QinGrandeur) {
    let dim = width;
    if (typeof width === "string") {
        dim = getDimensionSize(width).width;
    }
    el.style.width = getPixelsOrInitial(dim as number);
    el.style.minWidth = getPixelsOrInitial(dim as number);
    el.style.maxWidth = getPixelsOrInitial(dim as number);
}

function styleAsWidthPer(el: HTMLElement, width: number) {
    el.style.width = getPercentOrInitial(width);
    el.style.minWidth = getPercentOrInitial(width);
    el.style.maxWidth = getPercentOrInitial(width);
}

function styleAsWidthMaxContent(el: HTMLElement) {
    el.style.width = 'max-content';
    el.style.minWidth = 'max-content';
    el.style.maxWidth = 'max-content';
}

function styleAsWidthMinContent(el: HTMLElement) {
    el.style.width = 'min-content';
    el.style.minWidth = 'min-content';
    el.style.maxWidth = 'min-content';
}

function styleAsWidthFitContent(el: HTMLElement) {
    el.style.width = 'fit-content';
    el.style.minWidth = 'fit-content';
    el.style.maxWidth = 'fit-content';
}

function styleAsWidthStretch(el: HTMLElement) {
    el.style.width = 'stretch';
    el.style.minWidth = 'stretch';
    el.style.maxWidth = 'stretch';
}

function styleAsWidthInherit(el: HTMLElement) {
    el.style.width = 'inherit';
    el.style.minWidth = 'inherit';
    el.style.maxWidth = 'inherit';
}

function styleAsWidthInitial(el: HTMLElement) {
    el.style.width = 'initial';
    el.style.minWidth = 'initial';
    el.style.maxWidth = 'initial';
}

function styleAsWidthRevert(el: HTMLElement) {
    el.style.width = 'revert';
    el.style.minWidth = 'revert';
    el.style.maxWidth = 'revert';
}

function styleAsWidthRevertLayer(el: HTMLElement) {
    el.style.width = 'revert-layer';
    el.style.minWidth = 'revert-layer';
    el.style.maxWidth = 'revert-layer';
}

function styleAsWidthUnset(el: HTMLElement) {
    el.style.width = 'unset';
    el.style.minWidth = 'unset';
    el.style.maxWidth = 'unset';
}

function styleAsHeight(el: HTMLElement, height: number | QinGrandeur) {
    let dim = height;
    if (typeof height === "string") {
        dim = getDimensionSize(height).height;
    }
    el.style.height = getPixelsOrInitial(dim as number);
    el.style.minHeight = getPixelsOrInitial(dim as number);
    el.style.maxHeight = getPixelsOrInitial(dim as number);
}

function styleAsHeightPer(el: HTMLElement, width: number) {
    el.style.height = getPercentOrInitial(width);
    el.style.minHeight = getPercentOrInitial(width);
    el.style.maxHeight = getPercentOrInitial(width);
}

function styleAsHeightMaxContent(el: HTMLElement) {
    el.style.height = 'max-content';
    el.style.minHeight = 'max-content';
    el.style.maxHeight = 'max-content';
}

function styleAsHeightMinContent(el: HTMLElement) {
    el.style.height = 'min-content';
    el.style.minHeight = 'min-content';
    el.style.maxHeight = 'min-content';
}

function styleAsHeightFitContent(el: HTMLElement) {
    el.style.height = 'fit-content';
    el.style.minHeight = 'fit-content';
    el.style.maxHeight = 'fit-content';
}

function styleAsHeightStretch(el: HTMLElement) {
    el.style.height = 'stretch';
    el.style.minHeight = 'stretch';
    el.style.maxHeight = 'stretch';
}

function styleAsHeightInherit(el: HTMLElement) {
    el.style.height = 'inherit';
    el.style.minHeight = 'inherit';
    el.style.maxHeight = 'inherit';
}

function styleAsHeightInitial(el: HTMLElement) {
    el.style.height = 'initial';
    el.style.minHeight = 'initial';
    el.style.maxHeight = 'initial';
}

function styleAsHeightRevert(el: HTMLElement) {
    el.style.height = 'revert';
    el.style.minHeight = 'revert';
    el.style.maxHeight = 'revert';
}

function styleAsHeightRevertLayer(el: HTMLElement) {
    el.style.height = 'revert-layer';
    el.style.minHeight = 'revert-layer';
    el.style.maxHeight = 'revert-layer';
}

function styleAsHeightUnset(el: HTMLElement) {
    el.style.height = 'unset';
    el.style.minHeight = 'unset';
    el.style.maxHeight = 'unset';
}

function styleAsSize(el: HTMLElement, size: QinDimension | QinGrandeur) {
    let dim = size;
    if (typeof size === "string") {
        dim = getDimensionSize(size);
    }
    if (!dim) {
        dim = { width: null, height: null };
    }
    el.style.width = getPixelsOrInitial((dim as QinDimension).width);
    el.style.height = getPixelsOrInitial((dim as QinDimension).height);
    el.style.minWidth = getPixelsOrInitial((dim as QinDimension).width);
    el.style.minHeight = getPixelsOrInitial((dim as QinDimension).height);
    el.style.maxWidth = getPixelsOrInitial((dim as QinDimension).width);
    el.style.maxHeight = getPixelsOrInitial((dim as QinDimension).height);
}

function styleAsSizePer(el: HTMLElement, size: QinDimension) {
    if (!size) {
        size = { width: null, height: null };
    }
    el.style.width = getPercentOrInitial(size.width);
    el.style.height = getPercentOrInitial(size.height);
    el.style.minWidth = getPercentOrInitial(size.width);
    el.style.minHeight = getPercentOrInitial(size.height);
    el.style.maxWidth = getPercentOrInitial(size.width);
    el.style.maxHeight = getPercentOrInitial(size.height);
}

function styleAsSizeMaxContent(el: HTMLElement) {
    el.style.width = 'max-content';
    el.style.height = 'max-content';
    el.style.minWidth = 'max-content';
    el.style.minHeight = 'max-content';
    el.style.maxWidth = 'max-content';
    el.style.maxHeight = 'max-content';
}

function styleAsSizeMinContent(el: HTMLElement) {
    el.style.width = 'min-content';
    el.style.height = 'min-content';
    el.style.minWidth = 'min-content';
    el.style.minHeight = 'min-content';
    el.style.maxWidth = 'min-content';
    el.style.maxHeight = 'min-content';
}

function styleAsSizeFitContent(el: HTMLElement) {
    el.style.width = 'fit-content';
    el.style.height = 'fit-content';
    el.style.minWidth = 'fit-content';
    el.style.minHeight = 'fit-content';
    el.style.maxWidth = 'fit-content';
    el.style.maxHeight = 'fit-content';
}

function styleAsSizeStretch(el: HTMLElement) {
    el.style.width = 'stretch';
    el.style.height = 'stretch';
    el.style.minWidth = 'stretch';
    el.style.minHeight = 'stretch';
    el.style.maxWidth = 'stretch';
    el.style.maxHeight = 'stretch';
}

function styleAsSizeInherit(el: HTMLElement) {
    el.style.width = 'inherit';
    el.style.height = 'inherit';
    el.style.minWidth = 'inherit';
    el.style.minHeight = 'inherit';
    el.style.maxWidth = 'inherit';
    el.style.maxHeight = 'inherit';
}

function styleAsSizeInitial(el: HTMLElement) {
    el.style.width = 'initial';
    el.style.height = 'initial';
    el.style.minWidth = 'initial';
    el.style.minHeight = 'initial';
    el.style.maxWidth = 'initial';
    el.style.maxHeight = 'initial';
}

function styleAsSizeRevert(el: HTMLElement) {
    el.style.width = 'revert';
    el.style.height = 'revert';
    el.style.minWidth = 'revert';
    el.style.minHeight = 'revert';
    el.style.maxWidth = 'revert';
    el.style.maxHeight = 'revert';
}

function styleAsSizeRevertLayer(el: HTMLElement) {
    el.style.width = 'revert-layer';
    el.style.height = 'revert-layer';
    el.style.minWidth = 'revert-layer';
    el.style.minHeight = 'revert-layer';
    el.style.maxWidth = 'revert-layer';
    el.style.maxHeight = 'revert-layer';
}

function styleAsSizeUnset(el: HTMLElement) {
    el.style.width = 'unset';
    el.style.height = 'unset';
    el.style.minWidth = 'unset';
    el.style.minHeight = 'unset';
    el.style.maxWidth = 'unset';
    el.style.maxHeight = 'unset';
}

function styleAsMinWidth(el: HTMLElement, width: number | QinGrandeur) {
    let dim = width;
    if (typeof width === "string") {
        dim = getDimensionSize(width).width;
    }
    el.style.minWidth = getPixelsOrInitial(dim as number);
}

function styleAsMinWidthPer(el: HTMLElement, width: number) {
    el.style.minWidth = getPercentOrInitial(width);
}

function styleAsMinWidthMaxContent(el: HTMLElement) {
    el.style.minWidth = 'max-content';
}

function styleAsMinWidthMinContent(el: HTMLElement) {
    el.style.minWidth = 'min-content';
}

function styleAsMinWidthFitContent(el: HTMLElement) {
    el.style.minWidth = 'fit-content';
}

function styleAsMinWidthStretch(el: HTMLElement) {
    el.style.minWidth = 'stretch';
}

function styleAsMinWidthInherit(el: HTMLElement) {
    el.style.minWidth = 'inherit';
}

function styleAsMinWidthInitial(el: HTMLElement) {
    el.style.minWidth = 'initial';
}

function styleAsMinWidthRevert(el: HTMLElement) {
    el.style.minWidth = 'revert';
}

function styleAsMinWidthRevertLayer(el: HTMLElement) {
    el.style.minWidth = 'revert-layer';
}

function styleAsMinWidthUnset(el: HTMLElement) {
    el.style.minWidth = 'unset';
}

function styleAsMinHeight(el: HTMLElement, height: number | QinGrandeur) {
    let dim = height;
    if (typeof height === "string") {
        dim = getDimensionSize(height).height;
    }
    el.style.minHeight = getPixelsOrInitial(dim as number);
}

function styleAsMinHeightPer(el: HTMLElement, height: number) {
    el.style.minHeight = getPercentOrInitial(height);
}

function styleAsMinHeightMaxContent(el: HTMLElement) {
    el.style.minHeight = 'max-content';
}

function styleAsMinHeightMinContent(el: HTMLElement) {
    el.style.minHeight = 'min-content';
}

function styleAsMinHeightFitContent(el: HTMLElement) {
    el.style.minHeight = 'fit-content';
}

function styleAsMinHeightStretch(el: HTMLElement) {
    el.style.minHeight = 'stretch';
}

function styleAsMinHeightInherit(el: HTMLElement) {
    el.style.minHeight = 'inherit';
}

function styleAsMinHeightInitial(el: HTMLElement) {
    el.style.minHeight = 'initial';
}

function styleAsMinHeightRevert(el: HTMLElement) {
    el.style.minHeight = 'revert';
}

function styleAsMinHeightRevertLayer(el: HTMLElement) {
    el.style.minHeight = 'revert-layer';
}

function styleAsMinHeightUnset(el: HTMLElement) {
    el.style.minHeight = 'unset';
}

function styleAsMinSize(el: HTMLElement, size: QinDimension | QinGrandeur) {
    let dim = size;
    if (typeof size === "string") {
        dim = getDimensionSize(size);
    }
    if (!dim) {
        dim = { width: null, height: null }
    }
    el.style.minWidth = getPixelsOrInitial((dim as QinDimension).width);
    el.style.minHeight = getPixelsOrInitial((dim as QinDimension).height);
}

function styleAsMinSizePer(el: HTMLElement, size: QinDimension) {
    if (!size) {
        size = { width: null, height: null }
    }
    el.style.minWidth = getPercentOrInitial(size.width);
    el.style.minHeight = getPercentOrInitial(size.height);
}

function styleAsMinSizeMaxContent(el: HTMLElement) {
    el.style.minWidth = 'max-content';
    el.style.minHeight = 'max-content';
}

function styleAsMinSizeMinContent(el: HTMLElement) {
    el.style.minWidth = 'min-content';
    el.style.minHeight = 'min-content';
}

function styleAsMinSizeFitContent(el: HTMLElement) {
    el.style.minWidth = 'fit-content';
    el.style.minHeight = 'fit-content';
}

function styleAsMinSizeStretch(el: HTMLElement) {
    el.style.minWidth = 'stretch';
    el.style.minHeight = 'stretch';
}

function styleAsMinSizeInherit(el: HTMLElement) {
    el.style.minWidth = 'inherit';
    el.style.minHeight = 'inherit';
}

function styleAsMinSizeInitial(el: HTMLElement) {
    el.style.minWidth = 'initial';
    el.style.minHeight = 'initial';
}

function styleAsMinSizeRevert(el: HTMLElement) {
    el.style.minWidth = 'revert';
    el.style.minHeight = 'revert';
}

function styleAsMinSizeRevertLayer(el: HTMLElement) {
    el.style.minWidth = 'revert-layer';
    el.style.minHeight = 'revert-layer';
}

function styleAsMinSizeUnset(el: HTMLElement) {
    el.style.minWidth = 'unset';
    el.style.minHeight = 'unset';
}

function styleAsMaxWidth(el: HTMLElement, width: number | QinGrandeur) {
    let dim = width;
    if (typeof width === "string") {
        dim = getDimensionSize(width).width;
    }
    el.style.maxWidth = getPixelsOrInitial(dim as number);
}

function styleAsMaxWidthPer(el: HTMLElement, width: number) {
    el.style.maxWidth = getPercentOrInitial(width);
}

function styleAsMaxWidthMaxContent(el: HTMLElement) {
    el.style.maxWidth = 'max-content';
}

function styleAsMaxWidthMinContent(el: HTMLElement) {
    el.style.maxWidth = 'min-content';
}

function styleAsMaxWidthFitContent(el: HTMLElement) {
    el.style.maxWidth = 'fit-content';
}

function styleAsMaxWidthStretch(el: HTMLElement) {
    el.style.maxWidth = 'stretch';
}

function styleAsMaxWidthInherit(el: HTMLElement) {
    el.style.maxWidth = 'inherit';
}

function styleAsMaxWidthInitial(el: HTMLElement) {
    el.style.maxWidth = 'initial';
}

function styleAsMaxWidthRevert(el: HTMLElement) {
    el.style.maxWidth = 'revert';
}

function styleAsMaxWidthRevertLayer(el: HTMLElement) {
    el.style.maxWidth = 'revert-layer';
}

function styleAsMaxWidthUnset(el: HTMLElement) {
    el.style.maxWidth = 'unset';
}

function styleAsMaxHeight(el: HTMLElement, height: number | QinGrandeur) {
    let dim = height;
    if (typeof height === "string") {
        dim = getDimensionSize(height).height;
    }
    el.style.maxHeight = getPixelsOrInitial(dim as number);
}

function styleAsMaxHeightPer(el: HTMLElement, height: number) {
    el.style.maxHeight = getPercentOrInitial(height);
}

function styleAsMaxHeightMaxContent(el: HTMLElement) {
    el.style.maxHeight = 'max-content';
}

function styleAsMaxHeightMinContent(el: HTMLElement) {
    el.style.maxHeight = 'min-content';
}

function styleAsMaxHeightFitContent(el: HTMLElement) {
    el.style.maxHeight = 'fit-content';
}

function styleAsMaxHeightStretch(el: HTMLElement) {
    el.style.maxHeight = 'stretch';
}

function styleAsMaxHeightInherit(el: HTMLElement) {
    el.style.maxHeight = 'inherit';
}

function styleAsMaxHeightInitial(el: HTMLElement) {
    el.style.maxHeight = 'initial';
}

function styleAsMaxHeightRevert(el: HTMLElement) {
    el.style.maxHeight = 'revert';
}

function styleAsMaxHeightRevertLayer(el: HTMLElement) {
    el.style.maxHeight = 'revert-layer';
}

function styleAsMaxHeightUnset(el: HTMLElement) {
    el.style.maxHeight = 'unset';
}

function styleAsMaxSize(el: HTMLElement, size: QinDimension | QinGrandeur) {
    let dim = size;
    if (typeof size === "string") {
        dim = getDimensionSize(size);
    }
    if (!dim) {
        dim = { width: null, height: null };
    }
    el.style.maxWidth = getPixelsOrInitial((dim as QinDimension).width);
    el.style.maxHeight = getPixelsOrInitial((dim as QinDimension).height);
}

function styleAsMaxSizePer(el: HTMLElement, size: QinDimension) {
    if (!size) {
        size = { width: null, height: null };
    }
    el.style.maxWidth = getPercentOrInitial(size.width);
    el.style.maxHeight = getPercentOrInitial(size.height);
}

function styleAsMaxSizeMaxContent(el: HTMLElement) {
    el.style.maxWidth = 'max-content';
    el.style.maxHeight = 'max-content';
}

function styleAsMaxSizeMinContent(el: HTMLElement) {
    el.style.maxWidth = 'min-content';
    el.style.maxHeight = 'min-content';
}

function styleAsMaxSizeFitContent(el: HTMLElement) {
    el.style.maxWidth = 'fit-content';
    el.style.maxHeight = 'fit-content';
}

function styleAsMaxSizeStretch(el: HTMLElement) {
    el.style.maxWidth = 'stretch';
    el.style.maxHeight = 'stretch';
}

function styleAsMaxSizeInherit(el: HTMLElement) {
    el.style.maxWidth = 'inherit';
    el.style.maxHeight = 'inherit';
}

function styleAsMaxSizeInitial(el: HTMLElement) {
    el.style.maxWidth = 'initial';
    el.style.maxHeight = 'initial';
}

function styleAsMaxSizeRevert(el: HTMLElement) {
    el.style.maxWidth = 'revert';
    el.style.maxHeight = 'revert';
}

function styleAsMaxSizeRevertLayer(el: HTMLElement) {
    el.style.maxWidth = 'revert-layer';
    el.style.maxHeight = 'revert-layer';
}

function styleAsMaxSizeUnset(el: HTMLElement) {
    el.style.maxWidth = 'unset';
    el.style.maxHeight = 'unset';
}

function styleAsForeground(el: HTMLElement, foreground: string) {
    el.style.color = foreground;
}

function styleAsBackground(el: HTMLElement, background: string) {
    el.style.background = background;
}

function styleAsBackgroundImage(el: HTMLElement, imageURL: string) {
    if (imageURL) {
        el.style.backgroundImage = "url('" + imageURL + "')";
    } else {
        styleAsBackgroundImageInitial(el);
    }
}

function styleAsBackgroundImageInitial(el: HTMLElement) {
    el.style.backgroundImage = "initial";
}

function styleAsZIndex(el: HTMLElement, index: number) {
    if (index == null || index == undefined) {
        el.style.zIndex = "initial";
    } else {
        el.style.zIndex = index.toString();
    }
}

function styleAsCursorAuto(el: HTMLElement) {
    el.style.cursor = "auto";
}

function styleAsCursorDefault(el: HTMLElement) {
    el.style.cursor = "default";
}

function styleAsCursorNone(el: HTMLElement) {
    el.style.cursor = "none";
}

function styleAsCursorContextMenu(el: HTMLElement) {
    el.style.cursor = "context-menu";
}

function styleAsCursorHelp(el: HTMLElement) {
    el.style.cursor = "help";
}

function styleAsCursorPointer(el: HTMLElement) {
    el.style.cursor = "pointer";
}

function styleAsCursorProgress(el: HTMLElement) {
    el.style.cursor = "progress";
}

function styleAsCursorWait(el: HTMLElement) {
    el.style.cursor = "wait";
}

function styleAsCursorCell(el: HTMLElement) {
    el.style.cursor = "cell";
}

function styleAsCursorCrosshair(el: HTMLElement) {
    el.style.cursor = "crosshair";
}

function styleAsCursorText(el: HTMLElement) {
    el.style.cursor = "text";
}

function styleAsCursorVerticalText(el: HTMLElement) {
    el.style.cursor = "vertical-text";
}

function styleAsCursorAlias(el: HTMLElement) {
    el.style.cursor = "alias";
}

function styleAsCursorCopy(el: HTMLElement) {
    el.style.cursor = "copy";
}

function styleAsCursorMove(el: HTMLElement) {
    el.style.cursor = "move";
}

function styleAsCursorNoDrop(el: HTMLElement) {
    el.style.cursor = "no-drop";
}

function styleAsCursorNotAllowed(el: HTMLElement) {
    el.style.cursor = "not-allowed";
}

function styleAsCursorGrab(el: HTMLElement) {
    el.style.cursor = "grab";
}

function styleAsCursorGrabbing(el: HTMLElement) {
    el.style.cursor = "grabbing";
}

function styleAsCursorAllScroll(el: HTMLElement) {
    el.style.cursor = "all-scroll";
}

function styleAsCursorColResize(el: HTMLElement) {
    el.style.cursor = "col-resize";
}

function styleAsCursorRowResize(el: HTMLElement) {
    el.style.cursor = "row-resize";
}

function styleAsCursorNResize(el: HTMLElement) {
    el.style.cursor = "n-resize";
}

function styleAsCursorEResize(el: HTMLElement) {
    el.style.cursor = "e-resize";
}

function styleAsCursorSResize(el: HTMLElement) {
    el.style.cursor = "s-resize";
}

function styleAsCursorWResize(el: HTMLElement) {
    el.style.cursor = "w-resize";
}

function styleAsCursorNEResize(el: HTMLElement) {
    el.style.cursor = "ne-resize";
}

function styleAsCursorNWResize(el: HTMLElement) {
    el.style.cursor = "nw-resize";
}

function styleAsCursorSEResize(el: HTMLElement) {
    el.style.cursor = "se-resize";
}

function styleAsCursorSWResize(el: HTMLElement) {
    el.style.cursor = "sw-resize";
}

function styleAsCursorEWResize(el: HTMLElement) {
    el.style.cursor = "ew-resize";
}

function styleAsCursorNSResize(el: HTMLElement) {
    el.style.cursor = "ns-resize";
}

function styleAsCursorNEWSResize(el: HTMLElement) {
    el.style.cursor = "nesw-resize";
}

function styleAsCursorNWSEResize(el: HTMLElement) {
    el.style.cursor = "nwse-resize";
}

function styleAsCursorZoomIn(el: HTMLElement) {
    el.style.cursor = "zoom-in";
}

function styleAsCursorZoomOut(el: HTMLElement) {
    el.style.cursor = "zoom-out";
}

function styleAsCursorInherit(el: HTMLElement) {
    el.style.cursor = "inherit";
}

function styleAsCursorInitial(el: HTMLElement) {
    el.style.cursor = "initial";
}

function styleAsCursorRevert(el: HTMLElement) {
    el.style.cursor = "revert";
}

function styleAsCursorRevertLayer(el: HTMLElement) {
    el.style.cursor = "revert-layer";
}

function styleAsCursorUnset(el: HTMLElement) {
    el.style.cursor = "unset";
}

function styleAsWhiteSpaceNormal(el: HTMLElement) {
    el.style.whiteSpace = "normal";
}

function styleAsWhiteSpacePre(el: HTMLElement) {
    el.style.whiteSpace = "pre";
}

function styleAsWhiteSpacePreWrap(el: HTMLElement) {
    el.style.whiteSpace = "pre-wrap";
}

function styleAsWhiteSpacePreLine(el: HTMLElement) {
    el.style.whiteSpace = "pre-line";
}

function styleAsWhiteSpaceNoWrap(el: HTMLElement) {
    el.style.whiteSpace = "nowrap";
}

function styleAsWhiteSpaceWrap(el: HTMLElement) {
    el.style.whiteSpace = "wrap";
}

function styleAsWhiteSpaceBreakSpaces(el: HTMLElement) {
    el.style.whiteSpace = "break-spaces";
}

function styleAsWhiteSpaceCollapse(el: HTMLElement) {
    el.style.whiteSpace = "collapse";
}

function styleAsWhiteSpacePreserveNowrap(el: HTMLElement) {
    el.style.whiteSpace = "preserve nowrap";
}

function styleAsWhiteSpaceInherit(el: HTMLElement) {
    el.style.whiteSpace = "inherit";
}

function styleAsWhiteSpaceInitial(el: HTMLElement) {
    el.style.whiteSpace = "initial";
}

function styleAsWhiteSpaceRevert(el: HTMLElement) {
    el.style.whiteSpace = "revert";
}

function styleAsWhiteSpaceRevertLayer(el: HTMLElement) {
    el.style.whiteSpace = "revert-layer";
}

function styleAsWhiteSpaceUnset(el: HTMLElement) {
    el.style.whiteSpace = "unset";
}

function applyStyles(element: HTMLElement, styles: Partial<CSSStyleDeclaration>) {
    if (element && styles) {
        for (const key in styles) {
            element.style[key] = styles[key];
        }
    }
}

function getPixelsOrInitial(value: number): string {
    if (value == null || value == undefined) {
        return "initial";
    }
    return value + "px";
}

function getPercentOrInitial(value: number): string {
    if (value == null || value == undefined) {
        return "initial";
    }
    return value + "%";
}

function getWindowSize(): QinDimension {
    return {
        width: document.body.clientWidth,
        height: document.body.clientHeight,
    };
}

function getWindowSizeStyle(): QinGrandeur {
    const width = getWindowSize().width;
    if (width < 600) {
        return QinGrandeur.SMALL;
    } else if (width < 1000) {
        return QinGrandeur.MEDIUM;
    } else {
        return QinGrandeur.LARGE;
    }
}

function hideAllIFrames() {
    let docIFrames = document.getElementsByTagName("iframe");
    for (const doc_iframe of docIFrames) {
        doc_iframe.style.visibility = "hidden";
    }
}

function showAllIFrames() {
    let docIFrames = document.getElementsByTagName("iframe");
    for (const doc_iframe of docIFrames) {
        doc_iframe.style.visibility = "visible";
    }
}

function disableSelection(element: HTMLElement) {
    element.style.userSelect = "none";
    element.style.webkitUserSelect = "none";
    element.onselectstart = QinArms.stopEvent;
}

function clearSelection() {
    setTimeout(() => {
        if (window.getSelection) {
            window.getSelection().removeAllRanges();
        }
    }, 360);
}

function isElementVisibleInScroll(element: HTMLElement) {
    if (element.parentElement) {
        if (element.offsetTop < element.parentElement.scrollTop) {
            return false;
        }
        if (element.offsetLeft < element.parentElement.scrollLeft) {
            return false;
        }
        if (
            element.clientWidth >
            element.parentElement.clientWidth -
                (element.offsetLeft - element.parentElement.scrollLeft)
        ) {
            return false;
        }
        if (
            element.clientHeight >
            element.parentElement.clientHeight -
                (element.offsetTop - element.parentElement.scrollTop)
        ) {
            return false;
        }
    }
    return true;
}

function getWidthByMaxLength(maxLength: number): string {
    let positions = Math.min(Math.max(maxLength - 10, 0), 90);
    let width = Math.floor(90 + (positions * 7) / 3);
    return width + "px";
}

function getDimension(el: HTMLElement): QinDimension {
    return {
        width: parseInt(el.style.width),
        height: parseInt(el.style.height),
    };
}

function getDimensionSize(size: QinGrandeur): QinDimension {
    switch (size) {
        case QinGrandeur.HUGE:
            return getDimensionHuge();
        case QinGrandeur.GRAND:
            return getDimensionGrand();
        case QinGrandeur.LARGE:
            return getDimensionLarge();
        case QinGrandeur.MEDIUM:
            return getDimensionMedium();
        case QinGrandeur.SMALL:
            return getDimensionSmall();
        case QinGrandeur.MICRO:
            return getDimensionMicro();
        case QinGrandeur.PICO:
            return getDimensionPico();
        default:
            return getDimensionSmall();
    }
}

const dimensionHuge: QinDimension = {
    width: 240,
    height: 240,
};

function getDimensionHuge(): QinDimension {
    return dimensionHuge;
}

const dimensionGrand: QinDimension = {
    width: 120,
    height: 120,
};

function getDimensionGrand(): QinDimension {
    return dimensionGrand;
}

const dimensionLarge: QinDimension = {
    width: 60,
    height: 60,
};

function getDimensionLarge(): QinDimension {
    return dimensionLarge;
}

const dimensionMedium: QinDimension = {
    width: 40,
    height: 40,
};

function getDimensionMedium(): QinDimension {
    return dimensionMedium;
}

const dimensionSmall: QinDimension = {
    width: 20,
    height: 20,
};
function getDimensionSmall(): QinDimension {
    return dimensionSmall;
}

const dimensionMicro: QinDimension = {
    width: 15,
    height: 15,
};
function getDimensionMicro(): QinDimension {
    return dimensionMicro;
}

const dimensionPico: QinDimension = {
    width: 10,
    height: 10,
};

function getDimensionPico(): QinDimension {
    return dimensionPico;
}

/**
 * Two-dimensional client-coordinate position.
 * Values are expected to be CSS/client-coordinate numbers rather than formatted strings.
 */
export type QinPoint = {
    /** Horizontal position, normally measured in pixels from the left. */
    posX: number;
    /** Vertical position, normally measured in pixels from the top. */
    posY: number;
}

/**
 * Pixel width and height pair.
 * These fields represent numeric CSS pixel dimensions and do not include "px" suffixes.
 */
export type QinDimension = {
    /** Width in pixels. */
    width: number;
    /** Height in pixels. */
    height: number;
}

/**
 * Absolute inset bounds for a positioned element.
 * posX and posY locate the top-left corner; width and height define its pixel extent.
 */
export type QinBounds = {
    /** Horizontal inset or left coordinate in pixels. */
    posX: number;
    /** Vertical inset or top coordinate in pixels. */
    posY: number;
    /** Element width in pixels. */
    width: number;
    /** Element height in pixels. */
    height: number;
}

/**
 * Canonical responsive size scale exposed by QinSkin.
 * getDimensionSize maps each member to the corresponding fixed pixel square:
 * HUGE 240, GRAND 120, LARGE 60, MEDIUM 40, SMALL 20, MICRO 15, and PICO 10.
 * Unknown values fall back to SMALL behavior.
 */
export enum QinGrandeur {
    /** A 240 by 240 pixel dimension. */
    HUGE = "HUGE",
    /** A 120 by 120 pixel dimension. */
    GRAND = "GRAND",
    /** A 60 by 60 pixel dimension. */
    LARGE = "LARGE",
    /** A 40 by 40 pixel dimension. */
    MEDIUM = "MEDIUM",
    /** A 20 by 20 pixel dimension and the fallback size. */
    SMALL = "SMALL",
    /** A 15 by 15 pixel dimension. */
    MICRO = "MICRO",
    /** A 10 by 10 pixel dimension. */
    PICO = "PICO",
}

/**
 * CSS border styles accepted by QinSkin style helpers.
 * The string values are passed directly to border-style CSS properties.
 */
export enum BorderStyle {
    /** Removes the border. */
    NONE = "none",
    /** Hides the border without the layout effects of a removed border. */
    HIDDEN = "hidden",
    /** A series of dots. */
    DOTTED = "dotted",
    /** A series of short dashes. */
    DASHED = "dashed",
    /** A single continuous line. */
    SOLID = "solid",
    /** Two parallel lines. */
    DOUBLE = "double",
    /** A carved/3-D border whose appearance depends on border direction. */
    GROOVE = "groove",
    /** A raised/3-D border whose appearance depends on border direction. */
    RIDGE = "ridge",
    /** Makes the border appear embedded. */
    INSET = "inset",
    /** Makes the border appear raised. */
    OUTSET = "outset",
}

/** Public CSS, geometry, sizing, viewport, and selection helpers. */
export const QinSkin = {
    /** @public Exposes the default QinStyles palette and typography object. */
    styles: QinStyles,
    /** @public Configures the body and host element as a fixed, inset, stretching, auto-overflow viewport shell. */
    styleAsBody,
    /** @public Uses flexible growth and resets explicit width and height sizing to initial. */
    styleAsWhole,
    /** @public Applies fit-content minimum and maximum constraints. */
    styleAsBase,
    /** @public Adds the standard 3 px margin and 4 px padding. */
    styleAsSpaced,
    /** @public Adds standard spacing, a 1 px foreground border, and a 3 px radius. */
    styleAsBordered,
    /** @public Applies editable focus chrome and removes incompatible read-only/actionable handlers. */
    styleAsEditable,
    /** @public Applies read-only blocked/entered focus chrome and removes incompatible handlers. */
    styleAsReadOnly,
    /** @public Stores an actionable palette and applies focus/blur border and background states. */
    styleAsActionable,
    /** @public Caps element size to remaining client space within the selected or parent container. */
    styleMaxSizeForNotOverFlow,
    /** @public Sets overflow to auto. */
    styleAsScroll,
    /** @public Sets margin values to numeric pixels or initial when nullish. */
    styleAsMargin,
    /** @public Sets margin values to numeric pixels or initial when nullish. */
    styleAsMarginTop,
    /** @public Sets margin values to numeric pixels or initial when nullish. */
    styleAsMarginBottom,
    /** @public Sets margin values to numeric pixels or initial when nullish. */
    styleAsMarginLeft,
    /** @public Sets margin values to numeric pixels or initial when nullish. */
    styleAsMarginRight,
    /** @public Sets padding values to numeric pixels or initial when nullish. */
    styleAsPadding,
    /** @public Sets padding values to numeric pixels or initial when nullish. */
    styleAsPaddingTop,
    /** @public Sets padding values to numeric pixels or initial when nullish. */
    styleAsPaddingBottom,
    /** @public Sets padding values to numeric pixels or initial when nullish. */
    styleAsPaddingLeft,
    /** @public Sets padding values to numeric pixels or initial when nullish. */
    styleAsPaddingRight,
    /** @public Sets the matching border thickness, side, radius, color, or style. */
    styleAsBorder,
    /** @public Sets the matching border thickness, side, radius, color, or style. */
    styleAsBorderTop,
    /** @public Sets the matching border thickness, side, radius, color, or style. */
    styleAsBorderBottom,
    /** @public Sets the matching border thickness, side, radius, color, or style. */
    styleAsBorderLeft,
    /** @public Sets the matching border thickness, side, radius, color, or style. */
    styleAsBorderRight,
    /** @public Sets the matching border thickness, side, radius, color, or style. */
    styleAsBorderRadius,
    /** @public Sets the matching border thickness, side, radius, color, or style. */
    styleAsBorderTopLeftRadius,
    /** @public Sets the matching border thickness, side, radius, color, or style. */
    styleAsBorderTopRightRadius,
    /** @public Sets the matching border thickness, side, radius, color, or style. */
    styleAsBorderBottomRightRadius,
    /** @public Sets the matching border thickness, side, radius, color, or style. */
    styleAsBorderBottomLeftRadius,
    /** @public Sets CSS position to the corresponding keyword. */
    styleAsPositionStatic,
    /** @public Sets CSS position to the corresponding keyword. */
    styleAsPositionRelative,
    /** @public Sets CSS position to the corresponding keyword. */
    styleAsPositionAbsolute,
    /** @public Sets CSS position to the corresponding keyword. */
    styleAsPositionFixed,
    /** @public Sets CSS position to the corresponding keyword. */
    styleAsPositionSticky,
    /** @public Sets CSS position to the corresponding keyword. */
    styleAsPositionInherit,
    /** @public Sets CSS position to the corresponding keyword. */
    styleAsPositionInitial,
    /** @public Sets CSS position to the corresponding keyword. */
    styleAsPositionRevert,
    /** @public Sets CSS position to the corresponding keyword. */
    styleAsPositionRevertLayer,
    /** @public Sets CSS position to the corresponding keyword. */
    styleAsPositionUnset,
    /** @public Sets CSS display to the corresponding keyword. */
    styleAsDisplayBlock,
    /** @public Sets CSS display to the corresponding keyword. */
    styleAsDisplayInline,
    /** @public Sets CSS display to the corresponding keyword. */
    styleAsDisplayInlineBlock,
    /** @public Sets CSS display to the corresponding keyword. */
    styleAsDisplayFlex,
    /** @public Sets CSS display to the corresponding keyword. */
    styleAsDisplayInlineFlex,
    /** @public Sets CSS display to the corresponding keyword. */
    styleAsDisplayGrid,
    /** @public Sets CSS display to the corresponding keyword. */
    styleAsDisplayInlineGrid,
    /** @public Sets CSS display to the corresponding keyword. */
    styleAsDisplayFlowRoot,
    /** @public Sets CSS display to the corresponding keyword. */
    styleAsDisplayNone,
    /** @public Sets CSS display to the corresponding keyword. */
    styleAsDisplayContents,
    /** @public Sets CSS display to the corresponding keyword. */
    styleAsDisplayTable,
    /** @public Sets CSS display to the corresponding keyword. */
    styleAsDisplayTableRow,
    /** @public Sets CSS display to the corresponding keyword. */
    styleAsDisplayListItem,
    /** @public Sets CSS display to the corresponding keyword. */
    styleAsDisplayInherit,
    /** @public Sets CSS display to the corresponding keyword. */
    styleAsDisplayInitial,
    /** @public Sets CSS display to the corresponding keyword. */
    styleAsDisplayRevert,
    /** @public Sets CSS display to the corresponding keyword. */
    styleAsDisplayRevertLayer,
    /** @public Sets CSS display to the corresponding keyword. */
    styleAsDisplayUnset,
    /** @public Sets the CSS flex-direction keyword. */
    styleAsFlexDirectionRow,
    /** @public Sets the CSS flex-direction keyword. */
    styleAsFlexDirectionRowReverse,
    /** @public Sets the CSS flex-direction keyword. */
    styleAsFlexDirectionColumn,
    /** @public Sets the CSS flex-direction keyword. */
    styleAsFlexDirectionColumnReverse,
    /** @public Sets the CSS flex-wrap keyword. */
    styleAsFlexWrap,
    /** @public Sets the CSS flex-wrap keyword. */
    styleAsFlexWrapNot,
    /** @public Sets the CSS flex-wrap keyword. */
    styleAsFlexWrapReverse,
    /** @public Public QinSkin helper exposing the corresponding CSS or geometry behavior. */
    styleAsFlexMin,
    /** @public Public QinSkin helper exposing the corresponding CSS or geometry behavior. */
    styleAsFlexMax,
    /** @public Public QinSkin helper exposing the corresponding CSS or geometry behavior. */
    styleAsFlexProp,
    /** @public Centers text and flex/grid alignment through the element style. */
    styleAsAllCentered,
    /** @public Sets the CSS justify-content keyword. */
    styleAsJustifyContentFlexStart,
    /** @public Sets the CSS justify-content keyword. */
    styleAsJustifyContentFlexEnd,
    /** @public Sets the CSS justify-content keyword. */
    styleAsJustifyContentCenter,
    /** @public Sets the CSS justify-content keyword. */
    styleAsJustifyContentSpaceBetween,
    /** @public Sets the CSS justify-content keyword. */
    styleAsJustifyContentSpaceAround,
    /** @public Sets the CSS justify-content keyword. */
    styleAsJustifyContentSpaceEvenly,
    /** @public Sets the CSS justify-content keyword. */
    styleAsJustifyContentInitial,
    /** @public Sets the CSS justify-content keyword. */
    styleAsJustifyContentInherit,
    /** @public Sets the CSS align-items keyword. */
    styleAsAlignItemsNormal,
    /** @public Sets the CSS align-items keyword. */
    styleAsAlignItemsStretch,
    /** @public Sets the CSS align-items keyword. */
    styleAsAlignItemsCenter,
    /** @public Sets the CSS align-items keyword. */
    styleAsAlignItemsStart,
    /** @public Sets the CSS align-items keyword. */
    styleAsAlignItemsEnd,
    /** @public Sets the CSS align-items keyword. */
    styleAsAlignItemsFlexStart,
    /** @public Sets the CSS align-items keyword. */
    styleAsAlignItemsFlexEnd,
    /** @public Sets the CSS align-items keyword. */
    styleAsAlignItemsSelfStart,
    /** @public Sets the CSS align-items keyword. */
    styleAsAlignItemsSelfEnd,
    /** @public Sets the CSS align-items keyword. */
    styleAsAlignItemsAnchorCenter,
    /** @public Sets the CSS align-items keyword. */
    styleAsAlignItemsBaseline,
    /** @public Sets the CSS align-items keyword. */
    styleAsAlignItemsFirstBaseline,
    /** @public Sets the CSS align-items keyword. */
    styleAsAlignItemsLastBaseline,
    /** @public Sets the CSS align-items keyword. */
    styleAsAlignItemsSafeCenter,
    /** @public Sets the CSS align-items keyword. */
    styleAsAlignItemsUnsafeCenter,
    /** @public Sets the CSS align-items keyword. */
    styleAsAlignItemsInherit,
    /** @public Sets the CSS align-items keyword. */
    styleAsAlignItemsInitial,
    /** @public Sets the CSS align-items keyword. */
    styleAsAlignItemsRevert,
    /** @public Sets the CSS align-items keyword. */
    styleAsAlignItemsRevertLayer,
    /** @public Sets the CSS align-items keyword. */
    styleAsAlignItemsUnset,
    /** @public Public QinSkin helper exposing the corresponding CSS or geometry behavior. */
    styleAsBounds,
    /** @public Sets inset sides to numeric pixels or initial when nullish. */
    styleAsTop,
    /** @public Sets inset sides to numeric pixels or initial when nullish. */
    styleAsLeft,
    /** @public Sets inset sides to numeric pixels or initial when nullish. */
    styleAsBottom,
    /** @public Sets inset sides to numeric pixels or initial when nullish. */
    styleAsRight,
    /** @public Sets inset sides to numeric pixels or initial when nullish. */
    styleAsTopLeft,
    /** @public Sets inset sides to numeric pixels or initial when nullish. */
    styleAsTopRight,
    /** @public Sets inset sides to numeric pixels or initial when nullish. */
    styleAsBottomRight,
    /** @public Sets inset sides to numeric pixels or initial when nullish. */
    styleAsBottomLeft,
    /** @public Sets width and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsWidth,
    /** @public Sets width and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsWidthPer,
    /** @public Sets width and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsWidthMaxContent,
    /** @public Sets width and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsWidthMinContent,
    /** @public Sets width and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsWidthFitContent,
    /** @public Sets width and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsWidthStretch,
    /** @public Sets width and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsWidthInherit,
    /** @public Sets width and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsWidthInitial,
    /** @public Sets width and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsWidthRevert,
    /** @public Sets width and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsWidthRevertLayer,
    /** @public Sets width and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsWidthUnset,
    /** @public Sets height and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsHeight,
    /** @public Sets height and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsHeightPer,
    /** @public Sets height and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsHeightMaxContent,
    /** @public Sets height and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsHeightMinContent,
    /** @public Sets height and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsHeightFitContent,
    /** @public Sets height and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsHeightStretch,
    /** @public Sets height and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsHeightInherit,
    /** @public Sets height and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsHeightInitial,
    /** @public Sets height and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsHeightRevert,
    /** @public Sets height and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsHeightRevertLayer,
    /** @public Sets height and matching constraints; numeric/grandeur values convert to pixels. */
    styleAsHeightUnset,
    /** @public Sets width and height constraints with numeric, percentage, intrinsic, or keyword variants. */
    styleAsSize,
    /** @public Sets width and height constraints with numeric, percentage, intrinsic, or keyword variants. */
    styleAsSizePer,
    /** @public Sets width and height constraints with numeric, percentage, intrinsic, or keyword variants. */
    styleAsSizeMaxContent,
    /** @public Sets width and height constraints with numeric, percentage, intrinsic, or keyword variants. */
    styleAsSizeMinContent,
    /** @public Sets width and height constraints with numeric, percentage, intrinsic, or keyword variants. */
    styleAsSizeFitContent,
    /** @public Sets width and height constraints with numeric, percentage, intrinsic, or keyword variants. */
    styleAsSizeStretch,
    /** @public Sets width and height constraints with numeric, percentage, intrinsic, or keyword variants. */
    styleAsSizeInherit,
    /** @public Sets width and height constraints with numeric, percentage, intrinsic, or keyword variants. */
    styleAsSizeInitial,
    /** @public Sets width and height constraints with numeric, percentage, intrinsic, or keyword variants. */
    styleAsSizeRevert,
    /** @public Sets width and height constraints with numeric, percentage, intrinsic, or keyword variants. */
    styleAsSizeRevertLayer,
    /** @public Sets width and height constraints with numeric, percentage, intrinsic, or keyword variants. */
    styleAsSizeUnset,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinWidth,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinWidthPer,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinWidthMaxContent,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinWidthMinContent,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinWidthFitContent,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinWidthStretch,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinWidthInherit,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinWidthInitial,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinWidthRevert,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinWidthRevertLayer,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinWidthUnset,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinHeight,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinHeightPer,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinHeightMaxContent,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinHeightMinContent,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinHeightFitContent,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinHeightStretch,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinHeightInherit,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinHeightInitial,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinHeightRevert,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinHeightRevertLayer,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinHeightUnset,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinSize,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinSizePer,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinSizeMaxContent,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinSizeMinContent,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinSizeFitContent,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinSizeStretch,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinSizeInherit,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinSizeInitial,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinSizeRevert,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinSizeRevertLayer,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMinSizeUnset,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxWidth,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxWidthPer,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxWidthMaxContent,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxWidthMinContent,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxWidthFitContent,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxWidthStretch,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxWidthInherit,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxWidthInitial,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxWidthRevert,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxWidthRevertLayer,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxWidthUnset,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxHeight,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxHeightPer,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxHeightMaxContent,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxHeightMinContent,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxHeightFitContent,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxHeightStretch,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxHeightInherit,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxHeightInitial,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxHeightRevert,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxHeightRevertLayer,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxHeightUnset,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxSize,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxSizePer,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxSizeMaxContent,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxSizeMinContent,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxSizeFitContent,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxSizeStretch,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxSizeInherit,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxSizeInitial,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxSizeRevert,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxSizeRevertLayer,
    /** @public Sets corresponding minimum or maximum sizing constraints. */
    styleAsMaxSizeUnset,
    /** @public Public QinSkin helper exposing the corresponding CSS or geometry behavior. */
    styleAsForeground,
    /** @public Public QinSkin helper exposing the corresponding CSS or geometry behavior. */
    styleAsBackground,
    /** @public Public QinSkin helper exposing the corresponding CSS or geometry behavior. */
    styleAsBackgroundImage,
    /** @public Public QinSkin helper exposing the corresponding CSS or geometry behavior. */
    styleAsBackgroundImageInitial,
    /** @public Public QinSkin helper exposing the corresponding CSS or geometry behavior. */
    styleAsZIndex,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorAuto,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorDefault,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorNone,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorContextMenu,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorHelp,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorPointer,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorProgress,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorWait,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorCell,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorCrosshair,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorText,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorVerticalText,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorAlias,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorCopy,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorMove,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorNoDrop,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorNotAllowed,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorGrab,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorGrabbing,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorAllScroll,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorColResize,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorRowResize,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorNResize,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorEResize,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorSResize,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorWResize,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorNEResize,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorNWResize,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorSEResize,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorSWResize,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorEWResize,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorNSResize,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorNEWSResize,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorNWSEResize,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorZoomIn,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorZoomOut,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorInherit,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorInitial,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorRevert,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorRevertLayer,
    /** @public Sets the CSS cursor keyword. */
    styleAsCursorUnset,
    /** @public Sets the CSS white-space keyword. */
    styleAsWhiteSpaceNormal,
    /** @public Sets the CSS white-space keyword. */
    styleAsWhiteSpacePre,
    /** @public Sets the CSS white-space keyword. */
    styleAsWhiteSpacePreWrap,
    /** @public Sets the CSS white-space keyword. */
    styleAsWhiteSpacePreLine,
    /** @public Sets the CSS white-space keyword. */
    styleAsWhiteSpaceNoWrap,
    /** @public Sets the CSS white-space keyword. */
    styleAsWhiteSpaceWrap,
    /** @public Sets the CSS white-space keyword. */
    styleAsWhiteSpaceBreakSpaces,
    /** @public Sets the CSS white-space keyword. */
    styleAsWhiteSpaceCollapse,
    /** @public Sets the CSS white-space keyword. */
    styleAsWhiteSpacePreserveNowrap,
    /** @public Sets the CSS white-space keyword. */
    styleAsWhiteSpaceInitial,
    /** @public Sets the CSS white-space keyword. */
    styleAsWhiteSpaceInherit,
    /** @public Sets the CSS white-space keyword. */
    styleAsWhiteSpaceRevert,
    /** @public Sets the CSS white-space keyword. */
    styleAsWhiteSpaceRevertLayer,
    /** @public Sets the CSS white-space keyword. */
    styleAsWhiteSpaceUnset,
    /** @public Copies enumerable Partial<CSSStyleDeclaration> values onto element.style when valid. */
    applyStyles,
    /** @public Converts a numeric pixel value to px; nullish values become initial. */
    getPixelsOrInitial,
    /** @public Converts a numeric value to percent; nullish values become initial. */
    getPercentOrInitial,
    /** @public Returns body clientWidth and clientHeight as a QinDimension. */
    getWindowSize,
    /** @public Maps viewport width to SMALL, MEDIUM, or LARGE. */
    getWindowSizeStyle,
    /** @public Hides every iframe in the current document. */
    hideAllIFrames,
    /** @public Shows every iframe in the current document. */
    showAllIFrames,
    /** @public Disables native/WebKit selection and routes onselectstart to QinArms.stopEvent. */
    disableSelection,
    /** @public Asynchronously clears browser selection after 360 ms. */
    clearSelection,
    /** @public Checks whether an element is within its parent scroll viewport. */
    isElementVisibleInScroll,
    /** @public Derives a clamped width in px from maxLength. */
    getWidthByMaxLength,
    /** @public Reads numeric width and height from inline element styles. */
    getDimension,
    /** @public Returns the fixed-width fixed-height QinDimension for the corresponding grandeur level. */
    getDimensionSize,
    /** @public Returns the fixed-width fixed-height QinDimension for the corresponding grandeur level. */
    getDimensionHuge,
    /** @public Returns the fixed-width fixed-height QinDimension for the corresponding grandeur level. */
    getDimensionGrand,
    /** @public Returns the fixed-width fixed-height QinDimension for the corresponding grandeur level. */
    getDimensionLarge,
    /** @public Returns the fixed-width fixed-height QinDimension for the corresponding grandeur level. */
    getDimensionMedium,
    /** @public Returns the fixed-width fixed-height QinDimension for the corresponding grandeur level. */
    getDimensionSmall,
    /** @public Returns the fixed-width fixed-height QinDimension for the corresponding grandeur level. */
    getDimensionMicro,
    /** @public Returns the fixed-width fixed-height QinDimension for the corresponding grandeur level. */
    getDimensionPico,
};
