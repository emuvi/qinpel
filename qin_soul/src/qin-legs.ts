import { QinSkin } from "./qin-skin";

/**
 * Creates a flex row and optionally appends existing elements.
 *
 * The returned `<div>` uses `display: flex` and `flexDirection: "row"` before
 * caller styles are applied, so supplied styles can override both defaults.
 *
 * @param items - Elements appended in array order.
 * @param styles - Partial CSS declarations applied after layout defaults.
 */
function newRow(items?: HTMLElement[], styles?: Partial<CSSStyleDeclaration>): HTMLDivElement {
    const result = document.createElement("div");
    result.style.display = "flex";
    result.style.flexDirection = "row";
    if (items) {
        for (const item of items) {
            result.appendChild(item);
        }
    }
    QinSkin.applyStyles(result, styles);
    return result;
}

/**
 * Creates a wrapping horizontal flex line.
 *
 * The element defaults to row direction and `flexWrap: "wrap"`; caller styles
 * are applied last and may replace those layout declarations.
 *
 * @param items - Elements appended in array order.
 * @param styles - Partial CSS declarations applied after layout defaults.
 */
function newLine(items?: HTMLElement[], styles?: Partial<CSSStyleDeclaration>): HTMLDivElement {
    const result = document.createElement("div");
    result.style.display = "flex";
    result.style.flexDirection = "row";
    result.style.flexWrap = "wrap";
    if (items) {
        for (const item of items) {
            result.appendChild(item);
        }
    }
    QinSkin.applyStyles(result, styles);
    return result;
}

/**
 * Creates a vertical flex column.
 *
 * The returned element is a `<div>` whose default axis is column. Caller
 * styles are applied after the base layout declarations.
 *
 * @param items - Elements appended in array order.
 * @param styles - Partial CSS declarations applied after layout defaults.
 */
function newColumn(items?: HTMLElement[], styles?: Partial<CSSStyleDeclaration>): HTMLDivElement {
    const result = document.createElement("div");
    result.style.display = "flex";
    result.style.flexDirection = "column";
    if (items) {
        for (const item of items) {
            result.appendChild(item);
        }
    }
    QinSkin.applyStyles(result, styles);
    return result;
}

/**
 * Creates a text element implemented as a `<div>`.
 *
 * This differs from a native `<span>`: it uses a div and assigns `innerText`.
 * Caller styles are applied after element creation.
 *
 * @param text - Text assigned through `innerText`.
 * @param styles - Optional partial CSS declarations.
 */
function newSpan(text: string, styles?: Partial<CSSStyleDeclaration>): HTMLSpanElement {
    const result = document.createElement("div");
    result.innerText = text;
    QinSkin.applyStyles(result, styles);
    return result;
}

/**
 * Creates an image element and assigns its source.
 *
 * CSS declarations are applied after `src`, so they may override any image
 * presentation established earlier but do not alter the source.
 *
 * @param src - Browser image URL or data URI assigned to `HTMLImageElement.src`.
 * @param styles - Optional partial CSS declarations.
 */
function newImg(src: string, styles?: Partial<CSSStyleDeclaration>): HTMLImageElement {
    const result = document.createElement("img");
    result.src = src;
    QinSkin.applyStyles(result, styles);
    return result;
}

/**
 * Public lightweight DOM element factories.
 *
 * Every factory creates a browser element in the current document and forwards
 * optional styles to `QinSkin.applyStyles()`. These helpers do not attach
 * elements to the document tree themselves.
 */
export const QinLegs = {
    /** Creates a horizontal flex container. */
    newRow,
    /** Creates a wrapping horizontal flex container. */
    newLine,
    /** Creates a vertical flex container. */
    newColumn,
    /** Creates a div-based text element. */
    newSpan,
    /** Creates an image element. */
    newImg,
};
