/** Monotonic counter used to create unique Qinpel IDs. */
let qin_uid = 1;

/** Creates a globally unique Qinpel DOM identifier within the current page. */
function makeQinUID(): string {
    return "qin_uid_" + (qin_uid++);
}

/** Prefixes a caller-provided namespace with a new Qinpel UID. */
function makeQindredUID(qindred: string): string {
    return qindred + "_qindred_" + makeQinUID();
}

/** Returns the trailing characters, padding the source when it is shorter than `count`. */
function getLastChars(source: string, count: number, fillWith: string = " ", atEnd: boolean = true): string {
    if (source.length < count) {
        return fillToString(source, count, fillWith, atEnd);
    }
    return source.substring(source.length - count);
}

/** Extends a value as a string until it reaches `tilSize`. */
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

/** Splits text into non-empty lines while accepting non-string input. */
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

/** Parses text as CSV, preserving quoted commas and escaped quote characters. */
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

/** Escapes Qinpel text separators for storage in an unquoted representation. */
function maskSpecialChars(fromText: string): string {
    return fromText
        .replace("\\", "\\\\")
        .replace("\r", "\\r")
        .replace("\n", "\\n")
        .replace("\t", "\\t");
}

/** Restores separators previously encoded by `maskSpecialChars`. */
function unmaskSpecialChars(fromText: string): string {
    return fromText
        .replace("\\\\", "\\")
        .replace("\\r", "\r")
        .replace("\\n", "\n")
        .replace("\\t", "\t");
}

/** Parses a space-delimited string, allowing quoted groups to contain spaces. */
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

/** Public string, text, CSV, and identifier utilities. */
export const QinBody = {
    makeQinUID,
    makeQindredUID,
    getLastChars,
    fillToString,
    getTextLines,
    getCSVRows,
    maskSpecialChars,
    unmaskSpecialChars,
    parseParameters,
};
