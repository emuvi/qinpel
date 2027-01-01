import { BorderStyle, QinActionableStyles, QinDimension, QinGrandeur, QinSkin, QinStyles } from "qin_soul";
import { QinAsset, getUrlOfAsset } from "./qin-assets";
import { QinBase } from "./qin-base";

/**
 * CSS and skin helpers shared by QinBase components.
 *
 * Methods wrap QinSkin operations without exposing direct element mutation at
 * call sites.
 */
export class QinBaseStyle {
    /** Concrete HTMLElement receiving every style operation. */
    private _el: HTMLElement;

    /**
     * Creates a style facade for a direct HTMLElement or an existing QinBase.
     *
     * Passing a QinBase unwraps its `qinedHTML`, so all subsequent helpers
     * mutate the same concrete DOM element that QinBase mounts.
     */
    public constructor(root: HTMLElement | QinBase) {
        if (root instanceof QinBase) {
            this._el = root.qinedHTML;
        } else {
            this._el = root;
        }
    }

    /** Gets the concrete HTMLElement targeted by this style facade. */
    public get rootEl() {
        return this._el;
    }

    /** Appends the root element to `document.body` and applies the QinSkin body layout. */
    public putAsBody() {
        document.body.appendChild(this._el);
        QinSkin.styleAsBody(this._el);
    }

    /** Removes the root element from `document.body`. */
    public delAsBody() {
        document.body.removeChild(this._el);
    }

    /** Applies the QinSkin whole-layout style to the root element.
     */
    public styleAsWhole() {
        QinSkin.styleAsWhole(this._el)
    }

    /** Applies the QinSkin base-component style to the root element.
     */
    public styleAsBase() {
        QinSkin.styleAsBase(this._el);
    }

    /** Applies the QinSkin standard spacing preset to the root element.
     */
    public styleAsSpaced() {
        QinSkin.styleAsSpaced(this._el);
    }

    /** Applies the QinSkin bordered-component preset to the root element.
     */
    public styleAsBordered() {
        QinSkin.styleAsBordered(this._el);
    }

    /** Applies the QinSkin editable-state styling to the root element.
     */
    public styleAsEditable() {
        QinSkin.styleAsEditable(this._el);
    }

    /** Applies the QinSkin read-only-state styling to the root element.
     */
    public styleAsReadOnly() {
        QinSkin.styleAsReadOnly(this._el);
    }

    /** Applies QinSkin actionable-state styles and optional style overrides.
     * @param styles Value supplied to the corresponding QinSkin helper.
     */
    public styleAsActionable(styles: QinActionableStyles = QinStyles) {
        QinSkin.styleAsActionable(this._el, styles);
    }

    /** Sets the root to its maximum size while preventing overflow.
     */
    public styleMaxSizeForNotOverFlow() {
        QinSkin.styleMaxSizeForNotOverFlow(this._el);
    }

    /** Applies QinSkin scroll-container styling.
     */
    public styleAsScroll() {
        QinSkin.styleAsScroll(this._el);
    }

    /** Applies the QinSkin margin helper to the root element.
     * @param margin Value supplied to the corresponding QinSkin helper.
     */
    public styleAsMargin(margin: number) {
        QinSkin.styleAsMargin(this._el, margin);
    }

    /** Applies the QinSkin margin helper for the requested side.
     * @param margin Value supplied to the corresponding QinSkin helper.
     */
    public styleAsMarginTop(margin: number) {
        QinSkin.styleAsMarginTop(this._el, margin);
    }

    /** Applies the QinSkin margin helper for the requested side.
     * @param margin Value supplied to the corresponding QinSkin helper.
     */
    public styleAsMarginBottom(margin: number) {
        QinSkin.styleAsMarginBottom(this._el, margin);
    }

    /** Applies the QinSkin margin helper for the requested side.
     * @param margin Value supplied to the corresponding QinSkin helper.
     */
    public styleAsMarginLeft(margin: number) {
        QinSkin.styleAsMarginLeft(this._el, margin);
    }

    /** Applies the QinSkin margin helper for the requested side.
     * @param margin Value supplied to the corresponding QinSkin helper.
     */
    public styleAsMarginRight(margin: number) {
        QinSkin.styleAsMarginRight(this._el, margin);
    }

    /** Applies the QinSkin padding helper to the root element.
     * @param padding Value supplied to the corresponding QinSkin helper.
     */
    public styleAsPadding(padding: number) {
        QinSkin.styleAsPadding(this._el, padding);
    }

    /** Applies the QinSkin padding helper for the requested side.
     * @param padding Value supplied to the corresponding QinSkin helper.
     */
    public styleAsPaddingTop(padding: number) {
        QinSkin.styleAsPaddingTop(this._el, padding);
    }

    /** Applies the QinSkin padding helper for the requested side.
     * @param padding Value supplied to the corresponding QinSkin helper.
     */
    public styleAsPaddingBottom(padding: number) {
        QinSkin.styleAsPaddingBottom(this._el, padding);
    }

    /** Applies the QinSkin padding helper for the requested side.
     * @param padding Value supplied to the corresponding QinSkin helper.
     */
    public styleAsPaddingLeft(padding: number) {
        QinSkin.styleAsPaddingLeft(this._el, padding);
    }

    /** Applies the QinSkin padding helper for the requested side.
     * @param padding Value supplied to the corresponding QinSkin helper.
     */
    public styleAsPaddingRight(padding: number) {
        QinSkin.styleAsPaddingRight(this._el, padding);
    }

    /** Applies the QinSkin border helper to the root element.
     * @param thick Value supplied to the corresponding QinSkin helper.
     * @param color Value supplied to the corresponding QinSkin helper.
     * @param style Value supplied to the corresponding QinSkin helper.
     */
    public styleAsBorder(thick?: number, color: string = QinSkin.styles.ColorForeground, style: BorderStyle = BorderStyle.SOLID) {
        QinSkin.styleAsBorder(this._el, thick, color, style);
    }

    /** Applies the QinSkin border helper for the requested border side or radius.
     * @param thick Value supplied to the corresponding QinSkin helper.
     * @param color Value supplied to the corresponding QinSkin helper.
     * @param style Value supplied to the corresponding QinSkin helper.
     */
    public styleAsBorderTop(thick?: number, color: string = QinSkin.styles.ColorForeground, style: BorderStyle = BorderStyle.SOLID) {
        QinSkin.styleAsBorderTop(this._el, thick, color, style);
    }

    /** Applies the QinSkin border helper for the requested border side or radius.
     * @param thick Value supplied to the corresponding QinSkin helper.
     * @param color Value supplied to the corresponding QinSkin helper.
     * @param style Value supplied to the corresponding QinSkin helper.
     */
    public styleAsBorderBottom(thick?: number, color: string = QinSkin.styles.ColorForeground, style: BorderStyle = BorderStyle.SOLID) {
        QinSkin.styleAsBorderBottom(this._el, thick, color, style);
    }

    /** Applies the QinSkin border helper for the requested border side or radius.
     * @param thick Value supplied to the corresponding QinSkin helper.
     * @param color Value supplied to the corresponding QinSkin helper.
     * @param style Value supplied to the corresponding QinSkin helper.
     */
    public styleAsBorderLeft(thick?: number, color: string = QinSkin.styles.ColorForeground, style: BorderStyle = BorderStyle.SOLID) {
        QinSkin.styleAsBorderLeft(this._el, thick, color, style);
    }

    /** Applies the QinSkin border helper for the requested border side or radius.
     * @param thick Value supplied to the corresponding QinSkin helper.
     * @param color Value supplied to the corresponding QinSkin helper.
     * @param style Value supplied to the corresponding QinSkin helper.
     */
    public styleAsBorderRight(thick?: number, color: string = QinSkin.styles.ColorForeground, style: BorderStyle = BorderStyle.SOLID) {
        QinSkin.styleAsBorderRight(this._el, thick, color, style);
    }

    /** Applies the QinSkin border helper for the requested border side or radius.
     * @param radius Value supplied to the corresponding QinSkin helper.
     */
    public styleAsBorderRadius(radius: number) {
        QinSkin.styleAsBorderRadius(this._el, radius);
    }

    /** Applies the QinSkin border helper for the requested border side or radius.
     * @param radius Value supplied to the corresponding QinSkin helper.
     */
    public styleAsBorderTopLeftRadius(radius: number) {
        QinSkin.styleAsBorderTopLeftRadius(this._el, radius);
    }

    /** Applies the QinSkin border helper for the requested border side or radius.
     * @param radius Value supplied to the corresponding QinSkin helper.
     */
    public styleAsBorderTopRightRadius(radius: number) {
        QinSkin.styleAsBorderTopRightRadius(this._el, radius);
    }

    /** Applies the QinSkin border helper for the requested border side or radius.
     * @param radius Value supplied to the corresponding QinSkin helper.
     */
    public styleAsBorderBottomRightRadius(radius: number) {
        QinSkin.styleAsBorderBottomRightRadius(this._el, radius);
    }

    /** Applies the QinSkin border helper for the requested border side or radius.
     * @param radius Value supplied to the corresponding QinSkin helper.
     */
    public styleAsBorderBottomLeftRadius(radius: number) {
        QinSkin.styleAsBorderBottomLeftRadius(this._el, radius);
    }

    /** Sets the root element position to the CSS keyword represented by this helper.
     */
    public styleAsPositionStatic() {
        QinSkin.styleAsPositionStatic(this._el);
    }

    /** Sets the root element position to the CSS keyword represented by this helper.
     */
    public styleAsPositionRelative() {
        QinSkin.styleAsPositionRelative(this._el);
    }

    /** Sets the root element position to the CSS keyword represented by this helper.
     */
    public styleAsPositionAbsolute() {
        QinSkin.styleAsPositionAbsolute(this._el);
    }

    /** Sets the root element position to the CSS keyword represented by this helper.
     */
    public styleAsPositionFixed() {
        QinSkin.styleAsPositionFixed(this._el);
    }

    /** Sets the root element position to the CSS keyword represented by this helper.
     */
    public styleAsPositionSticky() {
        QinSkin.styleAsPositionSticky(this._el);
    }

    /** Sets the root element position to the CSS keyword represented by this helper.
     */
    public styleAsPositionInherit() {
        QinSkin.styleAsPositionInherit(this._el);
    }

    /** Sets the root element position to the CSS keyword represented by this helper.
     */
    public styleAsPositionInitial() {
        QinSkin.styleAsPositionInitial(this._el);
    }

    /** Sets the root element position to the CSS keyword represented by this helper.
     */
    public styleAsPositionRevert() {
        QinSkin.styleAsPositionRevert(this._el);
    }

    /** Sets the root element position to the CSS keyword represented by this helper.
     */
    public styleAsPositionRevertLayer() {
        QinSkin.styleAsPositionRevertLayer(this._el);
    }

    /** Sets the root element position to the CSS keyword represented by this helper.
     */
    public styleAsPositionUnset() {
        QinSkin.styleAsPositionUnset(this._el);
    }

    /** Sets the root element display mode to the CSS keyword represented by this helper.
     */
    public styleAsDisplayBlock() {
        QinSkin.styleAsDisplayBlock(this._el);
    }

    /** Sets the root element display mode to the CSS keyword represented by this helper.
     */
    public styleAsDisplayInline() {
        QinSkin.styleAsDisplayInline(this._el);
    }

    /** Sets the root element display mode to the CSS keyword represented by this helper.
     */
    public styleAsDisplayInlineBlock() {
        QinSkin.styleAsDisplayInlineBlock(this._el);
    }

    /** Sets the root element display mode to the CSS keyword represented by this helper.
     */
    public styleAsDisplayFlex() {
        QinSkin.styleAsDisplayFlex(this._el);
    }

    /** Sets the root element display mode to the CSS keyword represented by this helper.
     */
    public styleAsDisplayInlineFlex() {
        QinSkin.styleAsDisplayInlineFlex(this._el);
    }

    /** Sets the root element display mode to the CSS keyword represented by this helper.
     */
    public styleAsDisplayGrid() {
        QinSkin.styleAsDisplayGrid(this._el);
    }

    /** Sets the root element display mode to the CSS keyword represented by this helper.
     */
    public styleAsDisplayInlineGrid() {
        QinSkin.styleAsDisplayInlineGrid(this._el);
    }

    /** Sets the root element display mode to the CSS keyword represented by this helper.
     */
    public styleAsDisplayFlowRoot() {
        QinSkin.styleAsDisplayFlowRoot(this._el);
    }

    /** Sets the root element display mode to the CSS keyword represented by this helper.
     */
    public styleAsDisplayNone() {
        QinSkin.styleAsDisplayNone(this._el);
    }

    /** Sets the root element display mode to the CSS keyword represented by this helper.
     */
    public styleAsDisplayContents() {
        QinSkin.styleAsDisplayContents(this._el);
    }

    /** Sets the root element display mode to the CSS keyword represented by this helper.
     */
    public styleAsDisplayTable() {
        QinSkin.styleAsDisplayTable(this._el);
    }

    /** Sets the root element display mode to the CSS keyword represented by this helper.
     */
    public styleAsDisplayTableRow() {
        QinSkin.styleAsDisplayTableRow(this._el);
    }

    /** Sets the root element display mode to the CSS keyword represented by this helper.
     */
    public styleAsDisplayListItem() {
        QinSkin.styleAsDisplayListItem(this._el);
    }

    /** Sets the root element display mode to the CSS keyword represented by this helper.
     */
    public styleAsDisplayInherit() {
        QinSkin.styleAsDisplayInherit(this._el);
    }

    /** Sets the root element display mode to the CSS keyword represented by this helper.
     */
    public styleAsDisplayInitial() {
        QinSkin.styleAsDisplayInitial(this._el);
    }

    /** Sets the root element display mode to the CSS keyword represented by this helper.
     */
    public styleAsDisplayRevert() {
        QinSkin.styleAsDisplayRevert(this._el);
    }

    /** Sets the root element display mode to the CSS keyword represented by this helper.
     */
    public styleAsDisplayRevertLayer() {
        QinSkin.styleAsDisplayRevertLayer(this._el);
    }

    /** Sets the root element display mode to the CSS keyword represented by this helper.
     */
    public styleAsDisplayUnset() {
        QinSkin.styleAsDisplayUnset(this._el);
    }

    /** Applies the corresponding flexbox style to the root element.
     */
    public styleAsFlexDirectionRow() {
        QinSkin.styleAsFlexDirectionRow(this._el);
    }

    /** Applies the corresponding flexbox style to the root element.
     */
    public styleAsFlexDirectionRowReverse() {
        QinSkin.styleAsFlexDirectionRowReverse(this._el);
    }

    /** Applies the corresponding flexbox style to the root element.
     */
    public styleAsFlexDirectionColumn() {
        QinSkin.styleAsFlexDirectionColumn(this._el);
    }

    /** Applies the corresponding flexbox style to the root element.
     */
    public styleAsFlexDirectionColumnReverse() {
        QinSkin.styleAsFlexDirectionColumnReverse(this._el);
    }

    /** Applies the corresponding flexbox style to the root element.
     */
    public styleAsFlexWrap() {
        QinSkin.styleAsFlexWrap(this._el);
    }

    /** Applies the corresponding flexbox style to the root element.
     */
    public styleAsFlexWrapNot() {
        QinSkin.styleAsFlexWrapNot(this._el);
    }

    /** Applies the corresponding flexbox style to the root element.
     */
    public styleAsFlexWrapReverse() {
        QinSkin.styleAsFlexWrapReverse(this._el);
    }

    /** Applies the corresponding flexbox style to the root element.
     */
    public styleAsFlexMin() {
        QinSkin.styleAsFlexMin(this._el);
    }

    /** Applies the corresponding flexbox style to the root element.
     */
    public styleAsFlexMax() {
        QinSkin.styleAsFlexMax(this._el);
    }

    /** Applies the QinSkin preset that centers content on both axes.
     */
    public styleAsAllCentered() {
        QinSkin.styleAsAllCentered(this._el);
    }

    /** Sets flex/grid content justification to the CSS mode represented by this helper.
     */
    public styleAsJustifyContentFlexStart() {
        QinSkin.styleAsJustifyContentFlexStart(this._el);
    }

    /** Sets flex/grid content justification to the CSS mode represented by this helper.
     */
    public styleAsJustifyContentFlexEnd() {
        QinSkin.styleAsJustifyContentFlexEnd(this._el);
    }

    /** Sets flex/grid content justification to the CSS mode represented by this helper.
     */
    public styleAsJustifyContentCenter() {
        QinSkin.styleAsJustifyContentCenter(this._el);
    }

    /** Sets flex/grid content justification to the CSS mode represented by this helper.
     */
    public styleAsJustifyContentSpaceBetween() {
        QinSkin.styleAsJustifyContentSpaceBetween(this._el);
    }

    /** Sets flex/grid content justification to the CSS mode represented by this helper.
     */
    public styleAsJustifyContentSpaceAround() {
        QinSkin.styleAsJustifyContentSpaceAround(this._el);
    }

    /** Sets flex/grid content justification to the CSS mode represented by this helper.
     */
    public styleAsJustifyContentSpaceEvenly() {
        QinSkin.styleAsJustifyContentSpaceEvenly(this._el);
    }

    /** Sets flex/grid content justification to the CSS mode represented by this helper.
     */
    public styleAsJustifyContentInitial() {
        QinSkin.styleAsJustifyContentInitial(this._el);
    }

    /** Sets flex/grid content justification to the CSS mode represented by this helper.
     */
    public styleAsJustifyContentInherit() {
        QinSkin.styleAsJustifyContentInherit(this._el);
    }

    /** Sets item alignment to the CSS mode represented by this helper.
     */
    public styleAsAlignItemsNormal() {
        QinSkin.styleAsAlignItemsNormal(this._el);
    }
    /** Sets item alignment to the CSS mode represented by this helper.
     */
    public styleAsAlignItemsStretch() {
        QinSkin.styleAsAlignItemsStretch(this._el);
    }
    /** Sets item alignment to the CSS mode represented by this helper.
     */
    public styleAsAlignItemsCenter() {
        QinSkin.styleAsAlignItemsCenter(this._el);
    }
    /** Sets item alignment to the CSS mode represented by this helper.
     */
    public styleAsAlignItemsStart() {
        QinSkin.styleAsAlignItemsStart(this._el);
    }
    /** Sets item alignment to the CSS mode represented by this helper.
     */
    public styleAsAlignItemsEnd() {
        QinSkin.styleAsAlignItemsEnd(this._el);
    }
    /** Sets item alignment to the CSS mode represented by this helper.
     */
    public styleAsAlignItemsFlexStart() {
        QinSkin.styleAsAlignItemsFlexStart(this._el);
    }
    /** Sets item alignment to the CSS mode represented by this helper.
     */
    public styleAsAlignItemsFlexEnd() {
        QinSkin.styleAsAlignItemsFlexEnd(this._el);
    }
    /** Sets item alignment to the CSS mode represented by this helper.
     */
    public styleAsAlignItemsSelfStart() {
        QinSkin.styleAsAlignItemsSelfStart(this._el);
    }
    /** Sets item alignment to the CSS mode represented by this helper.
     */
    public styleAsAlignItemsSelfEnd() {
        QinSkin.styleAsAlignItemsSelfEnd(this._el);
    }
    /** Sets item alignment to the CSS mode represented by this helper.
     */
    public styleAsAlignItemsAnchorCenter() {
        QinSkin.styleAsAlignItemsAnchorCenter(this._el);
    }
    /** Sets item alignment to the CSS mode represented by this helper.
     */
    public styleAsAlignItemsBaseline() {
        QinSkin.styleAsAlignItemsBaseline(this._el);
    }
    /** Sets item alignment to the CSS mode represented by this helper.
     */
    public styleAsAlignItemsFirstBaseline() {
        QinSkin.styleAsAlignItemsFirstBaseline(this._el);
    }
    /** Sets item alignment to the CSS mode represented by this helper.
     */
    public styleAsAlignItemsLastBaseline() {
        QinSkin.styleAsAlignItemsLastBaseline(this._el);
    }
    /** Sets item alignment to the CSS mode represented by this helper.
     */
    public styleAsAlignItemsSafeCenter() {
        QinSkin.styleAsAlignItemsSafeCenter(this._el);
    }
    /** Sets item alignment to the CSS mode represented by this helper.
     */
    public styleAsAlignItemsUnsafeCenter() {
        QinSkin.styleAsAlignItemsUnsafeCenter(this._el);
    }
    /** Sets item alignment to the CSS mode represented by this helper.
     */
    public styleAsAlignItemsInherit() {
        QinSkin.styleAsAlignItemsInherit(this._el);
    }
    /** Sets item alignment to the CSS mode represented by this helper.
     */
    public styleAsAlignItemsInitial() {
        QinSkin.styleAsAlignItemsInitial(this._el);
    }
    /** Sets item alignment to the CSS mode represented by this helper.
     */
    public styleAsAlignItemsRevert() {
        QinSkin.styleAsAlignItemsRevert(this._el);
    }
    /** Sets item alignment to the CSS mode represented by this helper.
     */
    public styleAsAlignItemsRevertLayer() {
        QinSkin.styleAsAlignItemsRevertLayer(this._el);
    }
    /** Sets item alignment to the CSS mode represented by this helper.
     */
    public styleAsAlignItemsUnset() {
        QinSkin.styleAsAlignItemsUnset(this._el);
    }

    /** Positions the root element using top, right, bottom, and left offsets.
     * @param top Value supplied to the corresponding QinSkin helper.
     * @param right Value supplied to the corresponding QinSkin helper.
     * @param bottom Value supplied to the corresponding QinSkin helper.
     * @param left Value supplied to the corresponding QinSkin helper.
     */
    public styleAsBounds(top: number, right: number, bottom: number, left: number) {
        QinSkin.styleAsBounds(this._el, top, right, bottom, left);
    }

    /** Sets the top offset of the root element.
     * @param top Value supplied to the corresponding QinSkin helper.
     */
    public styleAsTop(top: number) {
        QinSkin.styleAsTop(this._el, top);
    }

    /** Sets the left offset of the root element.
     * @param left Value supplied to the corresponding QinSkin helper.
     */
    public styleAsLeft(left: number) {
        QinSkin.styleAsLeft(this._el, left);
    }

    /** Sets the bottom offset of the root element.
     * @param bottom Value supplied to the corresponding QinSkin helper.
     */
    public styleAsBottom(bottom: number) {
        QinSkin.styleAsBottom(this._el, bottom);
    }

    /** Sets the right offset of the root element.
     * @param right Value supplied to the corresponding QinSkin helper.
     */
    public styleAsRight(right: number) {
        QinSkin.styleAsRight(this._el, right);
    }

    /** Sets the top and left offsets of the root element.
     * @param top Value supplied to the corresponding QinSkin helper.
     * @param left Value supplied to the corresponding QinSkin helper.
     */
    public styleAsTopLeft(top: number, left: number) {
        QinSkin.styleAsTopLeft(this._el, top, left);
    }

    /** Sets the top and right offsets of the root element.
     * @param top Value supplied to the corresponding QinSkin helper.
     * @param right Value supplied to the corresponding QinSkin helper.
     */
    public styleAsTopRight(top: number, right: number) {
        QinSkin.styleAsTopRight(this._el, top, right);
    }

    /** Sets the bottom and right offsets of the root element.
     * @param bottom Value supplied to the corresponding QinSkin helper.
     * @param right Value supplied to the corresponding QinSkin helper.
     */
    public styleAsBottomRight(bottom: number, right: number) {
        QinSkin.styleAsBottomRight(this._el, bottom, right);
    }

    /** Sets the bottom and left offsets of the root element.
     * @param bottom Value supplied to the corresponding QinSkin helper.
     * @param left Value supplied to the corresponding QinSkin helper.
     */
    public styleAsBottomLeft(bottom: number, left: number) {
        QinSkin.styleAsBottomLeft(this._el, bottom, left);
    }

    /** Applies the corresponding width value or intrinsic CSS width mode.
     * @param width Value supplied to the corresponding QinSkin helper.
     */
    public styleAsWidth(width: number | QinGrandeur) {
        QinSkin.styleAsWidth(this._el, width);
    }

    /** Applies the corresponding width value or intrinsic CSS width mode.
     * @param width Value supplied to the corresponding QinSkin helper.
     */
    public styleAsWidthPer(width: number) {
        QinSkin.styleAsWidthPer(this._el, width);
    }

    /** Applies the corresponding width value or intrinsic CSS width mode.
     */
    public styleAsWidthMaxContent() {
        QinSkin.styleAsWidthMaxContent(this._el);
    }

    /** Applies the corresponding width value or intrinsic CSS width mode.
     */
    public styleAsWidthMinContent() {
        QinSkin.styleAsWidthMinContent(this._el);
    }

    /** Applies the corresponding width value or intrinsic CSS width mode.
     */
    public styleAsWidthFitContent() {
        QinSkin.styleAsWidthFitContent(this._el);
    }

    /** Applies the corresponding width value or intrinsic CSS width mode.
     */
    public styleAsWidthStretch() {
        QinSkin.styleAsWidthStretch(this._el);
    }

    /** Applies the corresponding width value or intrinsic CSS width mode.
     */
    public styleAsWidthInherit() {
        QinSkin.styleAsWidthInherit(this._el);
    }

    /** Applies the corresponding width value or intrinsic CSS width mode.
     */
    public styleAsWidthInitial() {
        QinSkin.styleAsWidthInitial(this._el);
    }

    /** Applies the corresponding width value or intrinsic CSS width mode.
     */
    public styleAsWidthRevert() {
        QinSkin.styleAsWidthRevert(this._el);
    }

    /** Applies the corresponding width value or intrinsic CSS width mode.
     */
    public styleAsWidthRevertLayer() {
        QinSkin.styleAsWidthRevertLayer(this._el);
    }

    /** Applies the corresponding width value or intrinsic CSS width mode.
     */
    public styleAsWidthUnset() {
        QinSkin.styleAsWidthUnset(this._el);
    }

    /** Applies the corresponding height value or intrinsic CSS height mode.
     * @param height Value supplied to the corresponding QinSkin helper.
     */
    public styleAsHeight(height: number | QinGrandeur) {
        QinSkin.styleAsHeight(this._el, height);
    }

    /** Applies the corresponding height value or intrinsic CSS height mode.
     * @param height Value supplied to the corresponding QinSkin helper.
     */
    public styleAsHeightPer(height: number) {
        QinSkin.styleAsHeightPer(this._el, height);
    }

    /** Applies the corresponding height value or intrinsic CSS height mode.
     */
    public styleAsHeightMaxContent() {
        QinSkin.styleAsHeightMaxContent(this._el);
    }

    /** Applies the corresponding height value or intrinsic CSS height mode.
     */
    public styleAsHeightMinContent() {
        QinSkin.styleAsHeightMinContent(this._el);
    }

    /** Applies the corresponding height value or intrinsic CSS height mode.
     */
    public styleAsHeightFitContent() {
        QinSkin.styleAsHeightFitContent(this._el);
    }

    /** Applies the corresponding height value or intrinsic CSS height mode.
     */
    public styleAsHeightStretch() {
        QinSkin.styleAsHeightStretch(this._el);
    }

    /** Applies the corresponding height value or intrinsic CSS height mode.
     */
    public styleAsHeightInherit() {
        QinSkin.styleAsHeightInherit(this._el);
    }

    /** Applies the corresponding height value or intrinsic CSS height mode.
     */
    public styleAsHeightInitial() {
        QinSkin.styleAsHeightInitial(this._el);
    }

    /** Applies the corresponding height value or intrinsic CSS height mode.
     */
    public styleAsHeightRevert() {
        QinSkin.styleAsHeightRevert(this._el);
    }

    /** Applies the corresponding height value or intrinsic CSS height mode.
     */
    public styleAsHeightRevertLayer() {
        QinSkin.styleAsHeightRevertLayer(this._el);
    }

    /** Applies the corresponding height value or intrinsic CSS height mode.
     */
    public styleAsHeightUnset() {
        QinSkin.styleAsHeightUnset(this._el);
    }

    /** Applies the corresponding width-and-height size helper.
     * @param size Value supplied to the corresponding QinSkin helper.
     */
    public styleAsSize(size: QinDimension | QinGrandeur) {
        QinSkin.styleAsSize(this._el, size);
    }

    /** Applies the corresponding width-and-height size helper.
     * @param size Value supplied to the corresponding QinSkin helper.
     */
    public styleAsSizePer(size: QinDimension) {
        QinSkin.styleAsSizePer(this._el, size);
    }

    /** Applies the corresponding width-and-height size helper.
     */
    public styleAsSizeMaxContent() {
        QinSkin.styleAsSizeMaxContent(this._el);
    }

    /** Applies the corresponding width-and-height size helper.
     */
    public styleAsSizeMinContent() {
        QinSkin.styleAsSizeMinContent(this._el);
    }

    /** Applies the corresponding width-and-height size helper.
     */
    public styleAsSizeFitContent() {
        QinSkin.styleAsSizeFitContent(this._el);
    }

    /** Applies the corresponding width-and-height size helper.
     */
    public styleAsSizeStretch() {
        QinSkin.styleAsSizeStretch(this._el);
    }

    /** Applies the corresponding width-and-height size helper.
     */
    public styleAsSizeInherit() {
        QinSkin.styleAsSizeInherit(this._el);
    }

    /** Applies the corresponding width-and-height size helper.
     */
    public styleAsSizeInitial() {
        QinSkin.styleAsSizeInitial(this._el);
    }

    /** Applies the corresponding width-and-height size helper.
     */
    public styleAsSizeRevert() {
        QinSkin.styleAsSizeRevert(this._el);
    }

    /** Applies the corresponding width-and-height size helper.
     */
    public styleAsSizeRevertLayer() {
        QinSkin.styleAsSizeRevertLayer(this._el);
    }

    /** Applies the corresponding width-and-height size helper.
     */
    public styleAsSizeUnset() {
        QinSkin.styleAsSizeUnset(this._el);
    }

    /** Applies the corresponding minimum-width value or CSS mode.
     * @param width Value supplied to the corresponding QinSkin helper.
     */
    public styleAsMinWidth(width: number | QinGrandeur) {
        QinSkin.styleAsMinWidth(this._el, width);
    }

    /** Applies the corresponding minimum-width value or CSS mode.
     * @param width Value supplied to the corresponding QinSkin helper.
     */
    public styleAsMinWidthPer(width: number) {
        QinSkin.styleAsMinWidthPer(this._el, width);
    }

    /** Applies the corresponding minimum-width value or CSS mode.
     */
    public styleAsMinWidthMaxContent() {
        QinSkin.styleAsMinWidthMaxContent(this._el);
    }

    /** Applies the corresponding minimum-width value or CSS mode.
     */
    public styleAsMinWidthMinContent() {
        QinSkin.styleAsMinWidthMinContent(this._el);
    }

    /** Applies the corresponding minimum-width value or CSS mode.
     */
    public styleAsMinWidthFitContent() {
        QinSkin.styleAsMinWidthFitContent(this._el);
    }

    /** Applies the corresponding minimum-width value or CSS mode.
     */
    public styleAsMinWidthStretch() {
        QinSkin.styleAsMinWidthStretch(this._el);
    }

    /** Applies the corresponding minimum-width value or CSS mode.
     */
    public styleAsMinWidthInherit() {
        QinSkin.styleAsMinWidthInherit(this._el);
    }

    /** Applies the corresponding minimum-width value or CSS mode.
     */
    public styleAsMinWidthInitial() {
        QinSkin.styleAsMinWidthInitial(this._el);
    }

    /** Applies the corresponding minimum-width value or CSS mode.
     */
    public styleAsMinWidthRevert() {
        QinSkin.styleAsMinWidthRevert(this._el);
    }

    /** Applies the corresponding minimum-width value or CSS mode.
     */
    public styleAsMinWidthRevertLayer() {
        QinSkin.styleAsMinWidthRevertLayer(this._el);
    }

    /** Applies the corresponding minimum-width value or CSS mode.
     */
    public styleAsMinWidthUnset() {
        QinSkin.styleAsMinWidthUnset(this._el);
    }

    /** Applies the corresponding minimum-height value or CSS mode.
     * @param height Value supplied to the corresponding QinSkin helper.
     */
    public styleAsMinHeight(height: number | QinGrandeur) {
        QinSkin.styleAsMinHeight(this._el, height);
    }

    /** Applies the corresponding minimum-height value or CSS mode.
     * @param height Value supplied to the corresponding QinSkin helper.
     */
    public styleAsMinHeightPer(height: number) {
        QinSkin.styleAsMinHeightPer(this._el, height);
    }

    /** Applies the corresponding minimum-height value or CSS mode.
     */
    public styleAsMinHeightMaxContent() {
        QinSkin.styleAsMinHeightMaxContent(this._el);
    }

    /** Applies the corresponding minimum-height value or CSS mode.
     */
    public styleAsMinHeightMinContent() {
        QinSkin.styleAsMinHeightMinContent(this._el);
    }

    /** Applies the corresponding minimum-height value or CSS mode.
     */
    public styleAsMinHeightFitContent() {
        QinSkin.styleAsMinHeightFitContent(this._el);
    }

    /** Applies the corresponding minimum-height value or CSS mode.
     */
    public styleAsMinHeightStretch() {
        QinSkin.styleAsMinHeightStretch(this._el);
    }

    /** Applies the corresponding minimum-height value or CSS mode.
     */
    public styleAsMinHeightInherit() {
        QinSkin.styleAsMinHeightInherit(this._el);
    }

    /** Applies the corresponding minimum-height value or CSS mode.
     */
    public styleAsMinHeightInitial() {
        QinSkin.styleAsMinHeightInitial(this._el);
    }

    /** Applies the corresponding minimum-height value or CSS mode.
     */
    public styleAsMinHeightRevert() {
        QinSkin.styleAsMinHeightRevert(this._el);
    }

    /** Applies the corresponding minimum-height value or CSS mode.
     */
    public styleAsMinHeightRevertLayer() {
        QinSkin.styleAsMinHeightRevertLayer(this._el);
    }

    /** Applies the corresponding minimum-height value or CSS mode.
     */
    public styleAsMinHeightUnset() {
        QinSkin.styleAsMinHeightUnset(this._el);
    }

    /** Applies the corresponding minimum width-and-height helper.
     * @param size Value supplied to the corresponding QinSkin helper.
     */
    public styleAsMinSize(size: QinDimension | QinGrandeur) {
        QinSkin.styleAsMinSize(this._el, size);
    }

    /** Applies the corresponding minimum width-and-height helper.
     * @param size Value supplied to the corresponding QinSkin helper.
     */
    public styleAsMinSizePer(size: QinDimension) {
        QinSkin.styleAsMinSizePer(this._el, size);
    }

    /** Applies the corresponding minimum width-and-height helper.
     */
    public styleAsMinSizeMaxContent() {
        QinSkin.styleAsMinSizeMaxContent(this._el);
    }

    /** Applies the corresponding minimum width-and-height helper.
     */
    public styleAsMinSizeMinContent() {
        QinSkin.styleAsMinSizeMinContent(this._el);
    }

    /** Applies the corresponding minimum width-and-height helper.
     */
    public styleAsMinSizeFitContent() {
        QinSkin.styleAsMinSizeFitContent(this._el);
    }

    /** Applies the corresponding minimum width-and-height helper.
     */
    public styleAsMinSizeStretch() {
        QinSkin.styleAsMinSizeStretch(this._el);
    }

    /** Applies the corresponding minimum width-and-height helper.
     */
    public styleAsMinSizeInherit() {
        QinSkin.styleAsMinSizeInherit(this._el);
    }

    /** Applies the corresponding minimum width-and-height helper.
     */
    public styleAsMinSizeInitial() {
        QinSkin.styleAsMinSizeInitial(this._el);
    }

    /** Applies the corresponding minimum width-and-height helper.
     */
    public styleAsMinSizeRevert() {
        QinSkin.styleAsMinSizeRevert(this._el);
    }

    /** Applies the corresponding minimum width-and-height helper.
     */
    public styleAsMinSizeRevertLayer() {
        QinSkin.styleAsMinSizeRevertLayer(this._el);
    }

    /** Applies the corresponding minimum width-and-height helper.
     */
    public styleAsMinSizeUnset() {
        QinSkin.styleAsMinSizeUnset(this._el);
    }

    /** Applies the corresponding maximum-width value or CSS mode.
     * @param width Value supplied to the corresponding QinSkin helper.
     */
    public styleAsMaxWidth(width: number | QinGrandeur) {
        QinSkin.styleAsMaxWidth(this._el, width);
    }

    /** Applies the corresponding maximum-width value or CSS mode.
     * @param width Value supplied to the corresponding QinSkin helper.
     */
    public styleAsMaxWidthPer(width: number) {
        QinSkin.styleAsMaxWidthPer(this._el, width);
    }

    /** Applies the corresponding maximum-width value or CSS mode.
     */
    public styleAsMaxWidthMaxContent() {
        QinSkin.styleAsMaxWidthMaxContent(this._el);
    }

    /** Applies the corresponding maximum-width value or CSS mode.
     */
    public styleAsMaxWidthMinContent() {
        QinSkin.styleAsMaxWidthMinContent(this._el);
    }

    /** Applies the corresponding maximum-width value or CSS mode.
     */
    public styleAsMaxWidthFitContent() {
        QinSkin.styleAsMaxWidthFitContent(this._el);
    }

    /** Applies the corresponding maximum-width value or CSS mode.
     */
    public styleAsMaxWidthStretch() {
        QinSkin.styleAsMaxWidthStretch(this._el);
    }

    /** Applies the corresponding maximum-width value or CSS mode.
     */
    public styleAsMaxWidthInherit() {
        QinSkin.styleAsMaxWidthInherit(this._el);
    }

    /** Applies the corresponding maximum-width value or CSS mode.
     */
    public styleAsMaxWidthInitial() {
        QinSkin.styleAsMaxWidthInitial(this._el);
    }

    /** Applies the corresponding maximum-width value or CSS mode.
     */
    public styleAsMaxWidthRevert() {
        QinSkin.styleAsMaxWidthRevert(this._el);
    }

    /** Applies the corresponding maximum-width value or CSS mode.
     */
    public styleAsMaxWidthRevertLayer() {
        QinSkin.styleAsMaxWidthRevertLayer(this._el);
    }

    /** Applies the corresponding maximum-width value or CSS mode.
     */
    public styleAsMaxWidthUnset() {
        QinSkin.styleAsMaxWidthUnset(this._el);
    }

    /** Applies the corresponding maximum-height value or CSS mode.
     * @param height Value supplied to the corresponding QinSkin helper.
     */
    public styleAsMaxHeight(height: number | QinGrandeur) {
        QinSkin.styleAsMaxHeight(this._el, height);
    }

    /** Applies the corresponding maximum-height value or CSS mode.
     * @param height Value supplied to the corresponding QinSkin helper.
     */
    public styleAsMaxHeightPer(height: number) {
        QinSkin.styleAsMaxHeightPer(this._el, height);
    }

    /** Applies the corresponding maximum-height value or CSS mode.
     */
    public styleAsMaxHeightMaxContent() {
        QinSkin.styleAsMaxHeightMaxContent(this._el);
    }

    /** Applies the corresponding maximum-height value or CSS mode.
     */
    public styleAsMaxHeightMinContent() {
        QinSkin.styleAsMaxHeightMinContent(this._el);
    }

    /** Applies the corresponding maximum-height value or CSS mode.
     */
    public styleAsMaxHeightFitContent() {
        QinSkin.styleAsMaxHeightFitContent(this._el);
    }

    /** Applies the corresponding maximum-height value or CSS mode.
     */
    public styleAsMaxHeightStretch() {
        QinSkin.styleAsMaxHeightStretch(this._el);
    }

    /** Applies the corresponding maximum-height value or CSS mode.
     */
    public styleAsMaxHeightInherit() {
        QinSkin.styleAsMaxHeightInherit(this._el);
    }

    /** Applies the corresponding maximum-height value or CSS mode.
     */
    public styleAsMaxHeightInitial() {
        QinSkin.styleAsMaxHeightInitial(this._el);
    }

    /** Applies the corresponding maximum-height value or CSS mode.
     */
    public styleAsMaxHeightRevert() {
        QinSkin.styleAsMaxHeightRevert(this._el);
    }

    /** Applies the corresponding maximum-height value or CSS mode.
     */
    public styleAsMaxHeightRevertLayer() {
        QinSkin.styleAsMaxHeightRevertLayer(this._el);
    }

    /** Applies the corresponding maximum-height value or CSS mode.
     */
    public styleAsMaxHeightUnset() {
        QinSkin.styleAsMaxHeightUnset(this._el);
    }

    /** Applies the corresponding maximum width-and-height helper.
     * @param size Value supplied to the corresponding QinSkin helper.
     */
    public styleAsMaxSize(size: QinDimension | QinGrandeur) {
        QinSkin.styleAsMaxSize(this._el, size);
    }

    /** Applies the corresponding maximum width-and-height helper.
     * @param size Value supplied to the corresponding QinSkin helper.
     */
    public styleAsMaxSizePer(size: QinDimension) {
        QinSkin.styleAsMaxSizePer(this._el, size);
    }

    /** Applies the corresponding maximum width-and-height helper.
     */
    public styleAsMaxSizeMaxContent() {
        QinSkin.styleAsMaxSizeMaxContent(this._el);
    }

    /** Applies the corresponding maximum width-and-height helper.
     */
    public styleAsMaxSizeMinContent() {
        QinSkin.styleAsMaxSizeMinContent(this._el);
    }

    /** Applies the corresponding maximum width-and-height helper.
     */
    public styleAsMaxSizeFitContent() {
        QinSkin.styleAsMaxSizeFitContent(this._el);
    }

    /** Applies the corresponding maximum width-and-height helper.
     */
    public styleAsMaxSizeStretch() {
        QinSkin.styleAsMaxSizeStretch(this._el);
    }

    /** Applies the corresponding maximum width-and-height helper.
     */
    public styleAsMaxSizeInherit() {
        QinSkin.styleAsMaxSizeInherit(this._el);
    }

    /** Applies the corresponding maximum width-and-height helper.
     */
    public styleAsMaxSizeInitial() {
        QinSkin.styleAsMaxSizeInitial(this._el);
    }

    /** Applies the corresponding maximum width-and-height helper.
     */
    public styleAsMaxSizeRevert() {
        QinSkin.styleAsMaxSizeRevert(this._el);
    }

    /** Applies the corresponding maximum width-and-height helper.
     */
    public styleAsMaxSizeRevertLayer() {
        QinSkin.styleAsMaxSizeRevertLayer(this._el);
    }

    /** Applies the corresponding maximum width-and-height helper.
     */
    public styleAsMaxSizeUnset() {
        QinSkin.styleAsMaxSizeUnset(this._el);
    }

    /** Sets the root element foreground (text) color.
     * @param foreground Value supplied to the corresponding QinSkin helper.
     */
    public styleAsForeground(foreground: string) {
        QinSkin.styleAsForeground(this._el, foreground);
    }

    /** Sets the root element background color.
     * @param background Value supplied to the corresponding QinSkin helper.
     */
    public styleAsBackground(background: string) {
        QinSkin.styleAsBackground(this._el, background);
    }

    /** Sets the root element background image from a URL.
     * @param imageURL Value supplied to the corresponding QinSkin helper.
     */
    public styleAsBackgroundImage(imageURL: string) {
        QinSkin.styleAsBackgroundImage(this._el, imageURL)
    }

    /** Resolves a QinAsset and sets it as the root element background image.
     * @param asset Value supplied to the corresponding QinSkin helper.
     */
    public styleAsBackgroundImageAsset(asset: QinAsset) {
        QinSkin.styleAsBackgroundImage(this._el, getUrlOfAsset(asset))
    }

    /** Resets the root element background image to its initial CSS value.
     */
    public styleAsBackgroundImageInitial() {
        QinSkin.styleAsBackgroundImageInitial(this._el)
    }

    /** Sets the root element stacking level.
     * @param index Value supplied to the corresponding QinSkin helper.
     */
    public styleAsZIndex(index: number) {
        QinSkin.styleAsZIndex(this._el, index);
    }

    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorAuto() {
        QinSkin.styleAsCursorAuto(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorDefault() {
        QinSkin.styleAsCursorDefault(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorNone() {
        QinSkin.styleAsCursorNone(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorContextMenu() {
        QinSkin.styleAsCursorContextMenu(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorHelp() {
        QinSkin.styleAsCursorHelp(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorPointer() {
        QinSkin.styleAsCursorPointer(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorProgress() {
        QinSkin.styleAsCursorProgress(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorWait() {
        QinSkin.styleAsCursorWait(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorCell() {
        QinSkin.styleAsCursorCell(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorCrosshair() {
        QinSkin.styleAsCursorCrosshair(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorText() {
        QinSkin.styleAsCursorText(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorVerticalText() {
        QinSkin.styleAsCursorVerticalText(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorAlias() {
        QinSkin.styleAsCursorAlias(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorCopy() {
        QinSkin.styleAsCursorCopy(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorMove() {
        QinSkin.styleAsCursorMove(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorNoDrop() {
        QinSkin.styleAsCursorNoDrop(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorNotAllowed() {
        QinSkin.styleAsCursorNotAllowed(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorGrab() {
        QinSkin.styleAsCursorGrab(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorGrabbing() {
        QinSkin.styleAsCursorGrabbing(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorAllScroll() {
        QinSkin.styleAsCursorAllScroll(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorColResize() {
        QinSkin.styleAsCursorColResize(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorRowResize() {
        QinSkin.styleAsCursorRowResize(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorNResize() {
        QinSkin.styleAsCursorNResize(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorEResize() {
        QinSkin.styleAsCursorEResize(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorSResize() {
        QinSkin.styleAsCursorSResize(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorWResize() {
        QinSkin.styleAsCursorWResize(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorNEResize() {
        QinSkin.styleAsCursorNEResize(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorNWResize() {
        QinSkin.styleAsCursorNWResize(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorSEResize() {
        QinSkin.styleAsCursorSEResize(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorSWResize() {
        QinSkin.styleAsCursorSWResize(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorEWResize() {
        QinSkin.styleAsCursorEWResize(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorNSResize() {
        QinSkin.styleAsCursorNSResize(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorNEWSResize() {
        QinSkin.styleAsCursorNEWSResize(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorNWSEResize() {
        QinSkin.styleAsCursorNWSEResize(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorZoomIn() {
        QinSkin.styleAsCursorZoomIn(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorZoomOut() {
        QinSkin.styleAsCursorZoomOut(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorInherit() {
        QinSkin.styleAsCursorInherit(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorInitial() {
        QinSkin.styleAsCursorInitial(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorRevert() {
        QinSkin.styleAsCursorRevert(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorRevertLayer() {
        QinSkin.styleAsCursorRevertLayer(this._el);
    }
    /** Sets the root element cursor to the CSS cursor represented by this helper.
     */
    public styleAsCursorUnset() {
        QinSkin.styleAsCursorUnset(this._el);
    }

    /** Sets the root element white-space behavior to the CSS mode represented by this helper.
     */
    public styleAsWhiteSpaceNormal() {
        QinSkin.styleAsWhiteSpaceNormal(this._el);
    }
    /** Sets the root element white-space behavior to the CSS mode represented by this helper.
     */
    public styleAsWhiteSpacePre() {
        QinSkin.styleAsWhiteSpacePre(this._el);
    }
    /** Sets the root element white-space behavior to the CSS mode represented by this helper.
     */
    public styleAsWhiteSpacePreWrap() {
        QinSkin.styleAsWhiteSpacePreWrap(this._el);
    }
    /** Sets the root element white-space behavior to the CSS mode represented by this helper.
     */
    public styleAsWhiteSpacePreLine() {
        QinSkin.styleAsWhiteSpacePreLine(this._el);
    }
    /** Sets the root element white-space behavior to the CSS mode represented by this helper.
     */
    public styleAsWhiteSpaceNoWrap() {
        QinSkin.styleAsWhiteSpaceNoWrap(this._el);
    }
    /** Sets the root element white-space behavior to the CSS mode represented by this helper.
     */
    public styleAsWhiteSpaceWrap() {
        QinSkin.styleAsWhiteSpaceWrap(this._el);
    }
    /** Sets the root element white-space behavior to the CSS mode represented by this helper.
     */
    public styleAsWhiteSpaceBreakSpaces() {
        QinSkin.styleAsWhiteSpaceBreakSpaces(this._el);
    }
    /** Sets the root element white-space behavior to the CSS mode represented by this helper.
     */
    public styleAsWhiteSpaceCollapse() {
        QinSkin.styleAsWhiteSpaceCollapse(this._el);
    }
    /** Sets the root element white-space behavior to the CSS mode represented by this helper.
     */
    public styleAsWhiteSpacePreserveNowrap() {
        QinSkin.styleAsWhiteSpacePreserveNowrap(this._el);
    }
    /** Sets the root element white-space behavior to the CSS mode represented by this helper.
     */
    public styleAsWhiteSpaceInitial() {
        QinSkin.styleAsWhiteSpaceInitial(this._el);
    }
    /** Sets the root element white-space behavior to the CSS mode represented by this helper.
     */
    public styleAsWhiteSpaceInherit() {
        QinSkin.styleAsWhiteSpaceInherit(this._el);
    }
    /** Sets the root element white-space behavior to the CSS mode represented by this helper.
     */
    public styleAsWhiteSpaceRevert() {
        QinSkin.styleAsWhiteSpaceRevert(this._el);
    }
    /** Sets the root element white-space behavior to the CSS mode represented by this helper.
     */
    public styleAsWhiteSpaceRevertLayer() {
        QinSkin.styleAsWhiteSpaceRevertLayer(this._el);
    }
    /** Sets the root element white-space behavior to the CSS mode represented by this helper.
     */
    public styleAsWhiteSpaceUnset() {
        QinSkin.styleAsWhiteSpaceUnset(this._el);
    }

    /** Disables text selection on the root element through QinSkin.
     */
    public disabledSelection() {
        QinSkin.disableSelection(this._el);
    }

    /** Clears the current text selection through QinSkin.
     */
    public clearSelection() {
        QinSkin.clearSelection();
    }
}
