/**
 * Module-local monotonic source for Qinpel DOM identifiers.
 *
 * The value starts at one and is incremented by `makeQinUID()` after each
 * allocation. It is unique only within the lifetime and JavaScript realm of
 * this module, not a durable or cross-tab identifier.
 */
let qin_uid = 1;

/**
 * Creates the next Qinpel DOM identifier.
 *
 * @returns A string with the `qin_uid_` prefix and a monotonically increasing
 * suffix. The prefix plus suffix is intended for use in a DOM context.
 */
function makeQinUID(): string {
    return "qin_uid_" + (qin_uid++);
}

/**
 * Builds a namespace-qualified Qinpel identifier.
 *
 * @param qindred - Caller-owned namespace or identifier stem.
 * @returns The namespace followed by `_qindred_` and a newly allocated UID.
 * This helper does not validate or sanitize `qindred`.
 */
function makeQindredUID(qindred: string): string {
    return qindred + "_qindred_" + makeQinUID();
}

/**
 * Reads at most `count` characters from the end of a string.
 *
 * If the source is too short, it delegates to `fillToString()`; otherwise,
 * `substring()` preserves the source's trailing characters. No trimming or
 * normalization is performed.
 *
 * @param source - Text to inspect.
 * @param count - Maximum number of trailing characters requested.
 * @param fillWith - Padding used by the short-source fallback.
 * @param atEnd - Whether fallback padding is appended or prepended.
 */
function getLastChars(source: string, count: number, fillWith: string = " ", atEnd: boolean = true): string {
    if (source.length < count) {
        return fillToString(source, count, fillWith, atEnd);
    }
    return source.substring(source.length - count);
}

/**
 * Converts a value to text and repeatedly adds padding until `tilSize` is reached.
 *
 * This function assumes positive or zero progress in the padding length and
 * therefore is most suitable for a non-empty `withStr`. It does not truncate
 * values that are already at or beyond `tilSize`.
 *
 * @param value - Value accepted by JavaScript's `toString()` method.
 * @param tilSize - Desired minimum string length.
 * @param withStr - Text repeated to fill the gap.
 * @param atEnd - Append padding when true; prepend it when false.
 */
function fillToString(value: any, tilSize: number, withStr: string = " ", atEnd: boolean = true): string {
    let result = value.toString();
    while (result.length < tilSize) {
        if (atEnd) {
            result += withStr;
        } else {
            result = withStr + result;
        }
    }
    return result;
}

/**
 * Splits text into non-empty physical lines.
 *
 * Non-string values are converted with `toString()`. CR and LF are line
 * boundaries, but no line-ending normalization is applied to returned lines.
 * Empty, null, and undefined input produce an empty array.
 *
 * @param fromText - Text or value to convert and split.
 */
function getTextLines(fromText: any): string[] {
    if (fromText !== null && fromText !== undefined && typeof fromText !== "string") {
        fromText = fromText.toString();
    }
    if (fromText) {
        return fromText.match(/[^\r\n]+/g);
    } else {
        return [];
    }
}

/**
 * Parses text with a small CSV state machine.
 *
 * Records are split by lines, commas separate fields, and quoted fields may
 * contain commas. Two consecutive quote characters inside quotes are decoded
 * as one quote. Unquoted field values pass through `unmaskSpecialChars()`.
 * Quotes themselves are structural and are not emitted. Line breaks cannot
 * occur inside a field because input is first divided into lines.
 *
 * @param fromText - Text or value to convert and parse.
 * @returns One array of columns for each non-empty physical line.
 */
function getCSVRows(fromText: any): string[][] {
    let result: string[][] = [];
    let lines = getTextLines(fromText);
    if (lines) {
        for (let line of lines) {
            let row = new Array<string>();
            let inside_quotes = false;
            let column_value = "";
            let column_index = 0;
            for (let char_index = 0; char_index < line.length; char_index++) {
                let actual = line.charAt(char_index);
                if (inside_quotes) {
                    if (actual == '"') {
                        let next = char_index < line.length - 1 ? line.charAt(char_index + 1) : "";
                        if (next == '"') {
                            column_value += actual;
                            char_index++;
                        } else {
                            inside_quotes = false;
                        }
                    } else {
                        column_value += actual;
                    }
                } else {
                    if (actual == '"') {
                        inside_quotes = true;
                    } else if (actual == ",") {
                        column_value = unmaskSpecialChars(column_value);
                        row.push(column_value);
                        column_value = "";
                        column_index++;
                    } else {
                        column_value += actual;
                    }
                }
            }
            column_value = unmaskSpecialChars(column_value);
            row.push(column_value);
            result.push(row);
        }
    }
    return result;
}

/**
 * Masks separators used by Qinpel text representations.
 *
 * Backslashes are escaped first; subsequent replacements make carriage returns,
 * line feeds, and tabs reversible in an unquoted CSV field.
 *
 * @param fromText - Text that may contain backslashes or separator characters.
 */
function maskSpecialChars(fromText: string): string {
    return fromText
        .replace("\\", "\\\\")
        .replace("\r", "\\r")
        .replace("\n", "\\n")
        .replace("\t", "\\t");
}

/**
 * Reverses the encoding produced by `maskSpecialChars()`.
 *
 * The replacement order restores literal backslashes before separator tokens.
 *
 * @param fromText - Possibly masked text.
 */
function unmaskSpecialChars(fromText: string): string {
    return fromText
        .replace("\\\\", "\\")
        .replace("\\r", "\r")
        .replace("\\n", "\n")
        .replace("\\t", "\t");
}

/**
 * Splits a parameter string on spaces outside quote pairs.
 *
 * Quoted groups may contain spaces and are emitted without surrounding quotes.
 * Empty quoted or unquoted groups are omitted. Backslash escaping is not
 * interpreted, and the first quote character toggles quote state.
 *
 * @param source - Parameter text to tokenize.
 */
function parseParameters(source: string): string[] {
    let result = [];
    let open = false;
    let actual = "";
    for (const letter of Array.from(source)) {
        if (open) {
            if (letter == '"') {
                open = false;
                if (actual) {
                    result.push(actual);
                    actual = "";
                }
            } else {
                actual += letter;
            }
        } else {
            if (letter == '"') {
                open = true;
                if (actual) {
                    result.push(actual);
                    actual = "";
                }
            } else if (letter == " ") {
                if (actual) {
                    result.push(actual);
                    actual = "";
                }
            } else {
                actual += letter;
            }
        }
    }
    if (actual) {
        result.push(actual);
    }
    return result;
}

/**
 * Public string, text, CSV, and identifier utilities.
 *
 * These helpers are stateless except for the module-wide Qinpel UID sequence
 * allocated by `makeQinUID()` and `makeQindredUID()`.
 */
export const QinBody = {
    /** Allocates the next page-local Qinpel DOM identifier. */
    makeQinUID,
    /** Qualifies a namespace with a page-local Qinpel identifier. */
    makeQindredUID,
    /** Reads a trailing character slice, padding the source if necessary. */
    getLastChars,
    /** Pads converted text to a minimum length. */
    fillToString,
    /** Splits text into non-empty CR/LF lines. */
    getTextLines,
    /** Parses comma-separated rows with quote and escape handling. */
    getCSVRows,
    /** Encodes separator characters for Qinpel text storage. */
    maskSpecialChars,
    /** Restores separator characters from Qinpel text storage. */
    unmaskSpecialChars,
    /** Tokenizes space-separated parameters while preserving quoted groups. */
    parseParameters,
};
