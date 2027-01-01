import { Nature } from "./qin-type";

/**
 * Names used for browser storage, setup state, and localization in Qinpel.
 *
 * These string values are stable keys rather than enum numeric IDs. Callers
 * should pass enum members unchanged to storage and configuration APIs.
 */
export enum QinConstants {
    /** Browser storage key for development tooling state. */
    DEV_TOOLS = "DevTools",
    /** Storage key containing the known Qinpel base definitions. */
    QIN_BASES = "QinBases",
    /** Storage key for the currently selected Qinpel base. */
    QIN_BASE_SELECTED = "QinBaseSelected",
    /** Storage key for setup and onboarding state. */
    QIN_SETUP = "QinSetup",
    /** Brazilian Portuguese locale identifier. */
    LANG_PT_BR = "pt-BR",
}

/** Returns the complete current `window.location.href` value. */
function getLocation() {
    return window.location.href;
}

/**
 * Reports whether the current URL host starts with `localhost` or `127.0.0.1`.
 *
 * The scheme is removed before matching, so both browser and protocol-relative
 * forms can match. It does not distinguish ports or verify that the host is
 * exactly loopback-only.
 */
function isLocalHost() {
    let location = getLocation();
    let start = location.indexOf("://");
    if (start == -1) {
        start = 0;
    } else {
        start += 3;
    }
    location = location.substring(start);
    return location.indexOf("localhost") === 0 || location.indexOf("127.0.0.1") === 0;
}

/** Chooses a slash unless `ofPath` visibly uses backslashes. */
function getSeparator(ofPath: string): string {
    let result = "/";
    if (ofPath && ofPath.indexOf("\\") > -1) {
        result = "\\";
    }
    return result;
}

/**
 * Joins two path components without duplicating a matching separator.
 *
 * Null, undefined, and empty components are normalized. The separator is
 * inferred from backslashes in either input or otherwise uses `/`.
 */
function getPathJoin(pathA: string, pathB: string): string {
    if (pathA == null || pathA == undefined) {
        pathA = "";
    }
    if (pathB == null || pathB == undefined) {
        pathB = "";
    }
    if (pathA.length == 0) {
        return pathB;
    } else if (pathB.length == 0) {
        return pathA;
    } else {
        let union = "/";
        if (pathA.indexOf("\\") > -1 || pathB.indexOf("\\") > -1) {
            union = "\\";
        }
        let pathAEnd = pathA.substring(pathA.length - 1, pathA.length);
        let pathBStart = pathB.substring(0, 1);
        if (pathAEnd == union || pathBStart == union) {
            union = "";
        }
        return pathA + union + pathB;
    }
}

/** Returns text before the final separator, or an empty string for no path parent. */
function getParent(path: string): string {
    if (path) {
        let separator = getSeparator(path);
        let last = path.lastIndexOf(separator);
        if (last > -1) {
            return path.substring(0, last);
        }
    }
    return "";
}

/** Returns text after the final separator, or an empty string when none is found. */
function getStem(path: string): string {
    if (path) {
        let separator = getSeparator(path);
        let last = path.lastIndexOf(separator);
        if (last > -1) {
            return path.substring(last + 1);
        }
    }
    return "";
}

/** Returns the suffix after the final dot, or an empty string when no dot exists. */
function getFileExtension(name: string): string {
    let position = name.lastIndexOf(".");
    if (position > -1) {
        return name.substring(position + 1);
    } else {
        return "";
    }
}

const appsExtensions = ["htm", "html", "css", "js", "jsx", "ts", "tsx", "phtml"];

/** Reports whether an extension belongs to the browser-app category. */
function isFileApp(extension: string): boolean {
    return appsExtensions.indexOf(extension) > -1;
}

const cmdsExtensions = ["h", "c", "hpp", "cpp", "rs", "jl", "cs", "csproj", "fs", "ml", "fsi", "mli", "fsx", "fsscript", "java", "gy", "gvy", "groovy", "sc", "scala", "clj", "py", "ruby", "php", "phtml"];

/** Reports whether an extension belongs to the source-command category. */
function isFileCmd(extension: string): boolean {
    return cmdsExtensions.indexOf(extension) > -1;
}

const execExtensions = ["exe", "jar", "com", "bat", "sh"];

/** Reports whether an extension belongs to the executable category. */
function isFileExec(extension: string): boolean {
    return execExtensions.indexOf(extension) > -1;
}

const imageExtensions = ["jpg", "jpeg", "png", "gif", "bmp"];

/** Reports whether an extension belongs to the raster-image category. */
function isFileImage(extension: string): boolean {
    return imageExtensions.indexOf(extension) > -1;
}

const vectorExtensions = ["svg"];

/** Reports whether an extension belongs to the SVG-vector category. */
function isFileVector(extension: string): boolean {
    return vectorExtensions.indexOf(extension) > -1;
}

const movieExtensions = ["avi", "mp4"];

/** Reports whether an extension belongs to the movie category. */
function isFileMovie(extension: string): boolean {
    return movieExtensions.indexOf(extension) > -1;
}

const musicExtensions = ["wav", "mp3"];

/** Reports whether an extension belongs to the music category. */
function isFileMusic(extension: string): boolean {
    return musicExtensions.indexOf(extension) > -1;
}

const zippedExtensions = ["zip", "rar", "7z", "tar", "gz"];

/** Reports whether an extension belongs to the compressed archive category. */
function isFileZipped(extension: string): boolean {
    return zippedExtensions.indexOf(extension) > -1;
}

/**
 * Converts empty or missing values to `null`, otherwise truthy values to `1`.
 *
 * The result is `0` for a value that is falsey in JavaScript.
 */
function getBit(value: any) {
    if (value === null || value === undefined || value === "") return null;
    return value ? 1 : 0;
}

/**
 * Converts common string forms and JavaScript values to a boolean or `null`.
 *
 * `true`, `1`, `yes`, and `y` are true after trimming and lowercasing. Empty,
 * null, and undefined values remain `null`; all other values use `Boolean()`.
 */
function getBool(value: any) {
    if (value === null || value === undefined || value === "") return null;
    if (typeof value === "boolean") return value;
    if (typeof value === "string") {
        let lower = value.trim().toLowerCase();
        return ["true", "1", "yes", "y"].indexOf(lower) >= 0;
    }
    return Boolean(value);
}

/**
 * Converts to a truncated numeric integer in the signed byte range.
 *
 * Missing and empty values become `null`; NaN becomes zero; overflow is clamped
 * to -128 or 127 without throwing.
 */
function getByte(value: any) {
    if (value === null || value === undefined || value === "") return null;
    let num = Number(value);
    if (isNaN(num)) num = 0;
    num = Math.trunc(num);
    if (num < -128) return -128;
    if (num > 127) return 127;
    return num;
}

/** Alias for `getByte()` used for tiny integer database values. */
function getTiny(value: any) {
    if (value === null || value === undefined || value === "") return null;
    return getByte(value);
}

/** Converts to a truncated integer clamped to the signed 16-bit range. */
function getSmall(value: any) {
    if (value === null || value === undefined || value === "") return null;
    let num = Number(value);
    if (isNaN(num)) num = 0;
    num = Math.trunc(num);
    if (num < -32768) return -32768;
    if (num > 32767) return 32767;
    return num;
}

/** Converts to a truncated integer clamped to the signed 32-bit range. */
function getInt32(value: any) {
    if (value === null || value === undefined || value === "") return null;
    let num = Number(value);
    if (isNaN(num)) num = 0;
    num = Math.trunc(num);
    if (num < -2147483648) return -2147483648;
    if (num > 2147483647) return 2147483647;
    return num;
}

/** Converts to a truncated integer clamped to JavaScript's safe-integer bounds. */
function getLong(value: any) {
    if (value === null || value === undefined || value === "") return null;
    let num = Number(value);
    if (isNaN(num)) num = 0;
    num = Math.trunc(num);
    if (num < Number.MIN_SAFE_INTEGER) return Number.MIN_SAFE_INTEGER;
    if (num > Number.MAX_SAFE_INTEGER) return Number.MAX_SAFE_INTEGER;
    return num;
}

/** Alias for `getLong()` used for large integer database values. */
function getBigInt(value: any) {
    if (value === null || value === undefined || value === "") return null;
    return getLong(value);
}

/** Alias for `getInt32()` used for serial database values. */
function getSerial(value: any) {
    if (value === null || value === undefined || value === "") return null;
    return getInt32(value);
}

/** Alias for `getLong()` used for big-serial database values. */
function getBigSerial(value: any) {
    if (value === null || value === undefined || value === "") return null;
    return getLong(value);
}

/**
 * Converts to a 32-bit floating-point value with range clamping.
 *
 * NaN becomes zero and overflow is clamped before `Math.fround()` rounding.
 */
function getFloat32(value: any) {
    if (value === null || value === undefined || value === "") return null;
    let num = Number(value);
    if (isNaN(num)) num = 0;
    if (num < -3.4028235e38) return -3.4028235e38;
    if (num > 3.4028235e38) return 3.4028235e38;
    return Math.fround(num);
}

/** Alias for `getFloat32()` used for real database values. */
function getReal(value: any) {
    if (value === null || value === undefined || value === "") return null;
    return getFloat32(value);
}

/**
 * Converts to a JavaScript number clamped to the double range.
 *
 * Missing values become `null`; NaN becomes zero.
 */
function getDouble(value: any) {
    if (value === null || value === undefined || value === "") return null;
    let num = Number(value);
    if (isNaN(num)) num = 0;
    if (num < -1.7976931348623157e308) return -1.7976931348623157e308;
    if (num > 1.7976931348623157e308) return 1.7976931348623157e308;
    return num;
}

/**
 * Converts to numeric form while retaining a text result for invalid or
 * overlong values.
 *
 * Optional precision is forwarded through `specs.precision`, which uses
 * `toFixed()` before parsing. Inputs longer than 30 characters or non-finite
 * results are returned as strings.
 */
function getNumeric(value: any, specs?: any) {
    if (value === null || value === undefined || value === "") return null;
    let numStr = String(value ?? "0").trim();
    if (specs?.precision) {
        let n = Number(numStr);
        if (!isNaN(n)) {
            numStr = n.toFixed(specs.precision);
        }
    }
    let num = Number(numStr);
    if (!isFinite(num) || numStr.length > 30) {
        return numStr;
    }
    return num;
}

/** Alias for `getNumeric()` with the same optional precision behavior. */
function getBigNumeric(value: any, specs?: any) {
    if (value === null || value === undefined || value === "") return null;
    return getNumeric(value, specs);
}

/**
 * Converts a value to a trimmed, one-character string.
 *
 * Missing values become `null`. Empty text becomes the NUL character.
 */
function getChar(value: any) {
    if (value === null || value === undefined) return null;
    let str = String(value || "").trim();
    return str.charAt(0) || "\0";
}

/** Converts a missing value to `null`, otherwise to a string. */
function getChars(value: any) {
    if (value === null || value === undefined) return null;
    return String(value || "");
}

/** Converts to `Date`, or `null` for missing input and epoch for invalid dates. */
function getDate(value: any) {
    if (value === null || value === undefined || value === "") return null;
    let d = new Date(value);
    return isNaN(d.getTime()) ? new Date(0) : d;
}

/**
 * Returns existing string time values unchanged or converts values to local
 * `HH:mm:ss` time text. Invalid dates become `"00:00:00"`.
 */
function getTime(value: any) {
    if (value === null || value === undefined || value === "") return null;
    if (typeof value === "string") return value;
    let d = new Date(value);
    return isNaN(d.getTime()) ? "00:00:00" : d.toTimeString().split(" ")[0];
}

/** Converts to `Date`, or `null` for missing input and epoch for invalid dates. */
function getDateTime(value: any) {
    if (value === null || value === undefined || value === "") return null;
    let d = new Date(value);
    return isNaN(d.getTime()) ? new Date(0) : d;
}

/** Converts to `Date`, or `null` for missing input and epoch for invalid zoned time. */
function getZoneTime(value: any) {
    if (value === null || value === undefined || value === "") return null;
    let d = new Date(value);
    return isNaN(d.getTime()) ? new Date(0) : d;
}

/** Converts to `Date`, or `null` for missing input and epoch for invalid timestamps. */
function getTimestamp(value: any) {
    if (value === null || value === undefined || value === "") return null;
    let d = new Date(value);
    return isNaN(d.getTime()) ? new Date(0) : d;
}

/**
 * Converts supported values to `Uint8Array`.
 *
 * Existing byte arrays are reused; arrays are coerced element-by-element;
 * strings expose character codes; unsupported values yield an empty byte array.
 */
function getBytes(value: any) {
    if (value === null || value === undefined || value === "") return null;
    if (value instanceof Uint8Array) return value;
    if (Array.isArray(value)) return new Uint8Array(value.map(function(v){return Number(v)||0;}));
    if (typeof value === "string") return new Uint8Array([].map.call(value,function(c){return c.charCodeAt(0);}));
    return new Uint8Array(0);
}

/**
 * Preserves existing `Uint8Array` or `ArrayBuffer` values; otherwise converts
 * through `getBytes()`.
 */
function getBlob(value: any) {
    if (value === null || value === undefined || value === "") return null;
    if (value instanceof Uint8Array || value instanceof ArrayBuffer) return value;
    return getBytes(value);
}

/** Converts a present value to string, including false and zero. */
function getText(value: any) {
    if (value === null || value === undefined) return null;
    return String(value || "");
}

/**
 * Converts objects or JSON text to a JavaScript object.
 *
 * `Map` values are expanded into ordinary object entries. Missing and empty
 * values return `null`; no JSON parse fallback is provided for malformed text.
 */
function getObject(value: any) {
    if (value === null || value === undefined || value === "") return null;
    if (value instanceof Map) {
        return Array.from(value.entries())
            .reduce((obj, [k, v]) => {
                obj[k] = v;
                return obj;
            }, {} as Object);
    }
    return JSON.parse(String(value || "{}"));
}

/**
 * Dispatches an unknown JavaScript value to the converter for a Qinpel `Nature`.
 *
 * Numeric conversion includes range and null semantics documented by each
 * helper. Unknown or unrecognized nature values are returned unchanged. Numeric
 * specifications are forwarded to numeric converters when `specs` is supplied.
 *
 * @param type - Qinpel database nature controlling conversion.
 * @param data - Raw value to convert.
 * @param specs - Optional precision or database-value specifications.
 * @returns A converted value, `null` for designated missing inputs, or raw data
 * for an unknown nature.
 */
function getValued(type: Nature, data: any, specs?: any): any {
    switch (type) {
        case Nature.Bit: return getBit(data);
        case Nature.Bool: return getBool(data);
        case Nature.Byte: return getByte(data);
        case Nature.Tiny: return getTiny(data);
        case Nature.Small: return getSmall(data);
        case Nature.Int: return getInt32(data);
        case Nature.Long: return getLong(data);
        case Nature.BigInt: return getBigInt(data);
        case Nature.Serial: return getSerial(data);
        case Nature.BigSerial: return getBigSerial(data);
        case Nature.Float: return getFloat32(data);
        case Nature.Real: return getReal(data);
        case Nature.Double: return getDouble(data);
        case Nature.Numeric: return getNumeric(data, specs);
        case Nature.BigNumeric: return getBigNumeric(data, specs);
        case Nature.Char: return getChar(data);
        case Nature.Chars: return getChars(data);
        case Nature.Date: return getDate(data);
        case Nature.Time: return getTime(data);
        case Nature.DateTime: return getDateTime(data);
        case Nature.ZoneTime: return getZoneTime(data);
        case Nature.Timestamp: return getTimestamp(data);
        case Nature.Bytes: return getBytes(data);
        case Nature.Blob: return getBlob(data);
        case Nature.Text: return getText(data);
        case Nature.Object: return getObject(data);
        default: return data;
    }
}

/**
 * Public platform, path, file-kind, and typed-value utilities.
 *
 * The file-kind helpers compare lowercasing? They do not normalize case:
 * callers must provide lowercase extensions. Value converters generally return
 * `null` for null, undefined, or empty-string input and otherwise clamp,
 * coerce, or convert according to the exported database nature.
 */
export const QinFoot = {
    /** Returns the complete browser location URL. */
    getLocation,
    /** Reports localhost or 127.0.0.1 URL hosts. */
    isLocalHost,
    /** Chooses slash or backslash for a path. */
    getSeparator,
    /** Joins path components once. */
    getPathJoin,
    /** Gets the portion before a final separator. */
    getParent,
    /** Gets the portion after a final separator. */
    getStem,
    /** Gets the final dot-delimited extension. */
    getFileExtension,
    /** Tests browser app extensions. */
    isFileApp,
    /** Tests command/source extensions. */
    isFileCmd,
    /** Tests executable extensions. */
    isFileExec,
    /** Tests raster image extensions. */
    isFileImage,
    /** Tests vector image extensions. */
    isFileVector,
    /** Tests movie extensions. */
    isFileMovie,
    /** Tests music extensions. */
    isFileMusic,
    /** Tests compressed archive extensions. */
    isFileZipped,
    /** Converts to bit/null representation. */
    getBit,
    /** Converts to boolean/null representation. */
    getBool,
    /** Converts to clamped 8-bit integer/null. */
    getByte,
    /** Converts to clamped tiny integer/null. */
    getTiny,
    /** Converts to clamped 16-bit integer/null. */
    getSmall,
    /** Converts to clamped 32-bit integer/null. */
    getInt32,
    /** Converts to safe-bounded integer/null. */
    getLong,
    /** Converts to clamped serial integer/null. */
    getSerial,
    /** Converts to safe-bounded big serial/null. */
    getBigSerial,
    /** Converts to 32-bit float/null. */
    getFloat32,
    /** Converts to real float/null. */
    getReal,
    /** Converts to double/null. */
    getDouble,
    /** Converts to numeric or string/null. */
    getNumeric,
    /** Converts to big numeric or string/null. */
    getBigNumeric,
    /** Converts to one-character string/null. */
    getChar,
    /** Converts to string/null. */
    getChars,
    /** Converts to Date/null. */
    getDate,
    /** Converts to string time/null. */
    getTime,
    /** Converts to DateTime/null. */
    getDateTime,
    /** Converts to timestamp/null. */
    getTimestamp,
    /** Converts to byte array/null. */
    getBytes,
    /** Converts to blob/null. */
    getBlob,
    /** Converts to text/null. */
    getText,
    /** Dispatches conversion by Qinpel database nature. */
    getValued
};
