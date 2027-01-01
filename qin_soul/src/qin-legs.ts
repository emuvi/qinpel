import { QinSkin } from "./qin-skin";

/** Creates a flex row from existing elements and optional CSS styles. */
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

/** Creates a wrapping flex line from existing elements and optional CSS styles. */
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

/** Creates a vertical flex column from existing elements and optional CSS styles. */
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

/** Creates a styled span-like element from text. */
function newSpan(text: string, styles?: Partial<CSSStyleDeclaration>): HTMLSpanElement {
    const result = document.createElement("div");
    result.innerText = text;
    QinSkin.applyStyles(result, styles);
    return result;
}

/** Creates a styled image element. */
function newImg(src: string, styles?: Partial<CSSStyleDeclaration>): HTMLImageElement {
    const result = document.createElement("img");
    result.src = src;
    QinSkin.applyStyles(result, styles);
    return result;
}

/** Public lightweight DOM element factories. */
export const QinLegs = {
    newRow,
    newLine,
    newColumn,
    newSpan,
    newImg,
};
