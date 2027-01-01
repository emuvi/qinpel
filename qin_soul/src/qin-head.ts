/**
 * Runtime localization, browser cookies, and console notification helpers.
 *
 * The module owns one in-memory dictionary and treats document/window APIs as
 * browser globals. Dictionary entries override only exact source strings; cookie
 * and console operations do not wait for asynchronous work.
 */
const _dictionary: Map<string, string> = new Map();

/**
 * Looks up the exact source text in the active dictionary.
 *
 * @param of - Text to translate.
 * @returns The loaded translation, or the original text when absent.
 */
function tr(of: string): string {
    return _dictionary.get(of) ?? of;
}

/**
 * Adds or replaces dictionary entries without clearing existing ones.
 *
 * For inherited enumerable keys, `for...in` is used as in the implementation;
 * callers normally provide a plain string-to-string record.
 */
function loadDictionary(dictionary: Record<string, string>) {
    for (const keyOf in dictionary) {
        _dictionary.set(keyOf, dictionary[keyOf]);
    }
}

/** Clears the active translation dictionary; subsequent `tr()` calls return source text. */
function dictionaryForget() {
    _dictionary.clear();
}

/**
 * Finds and decodes a browser cookie by exact name.
 *
 * Cookie pairs are split on `=` and values beyond the first equals sign are not
 * decoded because this helper reads the pair's second element only.
 *
 * @param name - Raw cookie name to compare after URI and whitespace decoding.
 * @param orDefault - Value returned when no exact cookie name is found.
 */
function getCookie(name: string, orDefault?: string): string {
    let cookies = document.cookie.split(";");
    for (const cookie of cookies) {
        let cookiePair = cookie.split("=");
        if (name == decodeURIComponent(cookiePair[0]).trim()) {
            return decodeURIComponent(cookiePair[1]);
        }
    }
    return orDefault;
}

/**
 * Creates or replaces an encoded browser cookie.
 *
 * The default path is `/` and missing or falsey `expires` becomes one day from
 * now. Date expirations become UTC strings. `SameSite` is forcibly set to
 * `Strict`, and `Secure` is appended. Boolean true options are emitted as
 * attribute names without values.
 *
 * @param name - Cookie name; it is URI-encoded.
 * @param value - Cookie value; it is converted and URI-encoded by `encodeURIComponent`.
 * @param options - Cookie attributes such as `path`, `domain`, `max-age`, or `expires`.
 */
function setCookie(name: string, value: any, options: any = {}) {
    options = {
        path: "/",
        ...options,
    };
    if (!options.expires) {
        let date = new Date();
        date.setTime(date.getTime() + 1 * 24 * 60 * 60 * 1000);
        options.expires = date;
    }
    if (options.expires instanceof Date) {
        options.expires = options.expires.toUTCString();
    }
    options["SameSite"] = "Strict";
    let updatedCookie = encodeURIComponent(name) + "=" + encodeURIComponent(value);
    for (let optionKey in options) {
        updatedCookie += "; " + optionKey;
        let optionValue = options[optionKey];
        if (optionValue !== true) {
            updatedCookie += "=" + optionValue;
        }
    }
    updatedCookie += "; Secure";
    document.cookie = updatedCookie;
}

/**
 * Writes an expired cookie to request deletion.
 *
 * Matching path/domain attributes are needed for the browser to delete the
 * original cookie. An `expires` option is removed; other boolean true options
 * are emitted as attribute names.
 *
 * @param name - Cookie name; it is URI-encoded.
 * @param options - Attributes retained for the expiration cookie.
 */
function delCookie(name: string, options: any = {}) {
    let updatedCookie = encodeURIComponent(name) + "=;  expires=Thu, 01 Jan 1970 00:00:00 GMT";
    if (options.expires) {
        delete options.expires;
    }
    for (let optionKey in options) {
        updatedCookie += "; " + optionKey;
        let optionValue = options[optionKey];
        if (optionValue !== true) {
            updatedCookie += "=" + optionValue;
        }
    }
    document.cookie = updatedCookie;
}

/**
 * Emits a message through `console.log`.
 *
 * This helper intentionally performs no formatting; callers use its specialized
 * formatters for translated notices and warnings.
 */
function log(message: string) {
    console.log(message);
}

/**
 * Formats and logs an informational value.
 *
 * @param info - String, object, or HTTP-style response to display.
 * @param origin - Optional origin text appended to the formatted message.
 */
function logInfo(info: any, origin: string) {
    log(getInfoMessage(info, origin));
}

/** Builds the translated `Notice` form of a value and optional origin. */
function getInfoMessage(info: any, origin: string) {
    return getTreatMessage(tr("Notice"), info, origin);
}

/**
 * Formats and logs an error-like value.
 *
 * `why`, `message`, and nested `response.data` fields are treated as separate
 * available details rather than mutually exclusive alternatives.
 */
function logError(error: any, origin: string) {
    log(getErrorMessage(error, origin));
}

/** Builds the translated `Problem` form of an error and optional origin. */
function getErrorMessage(error: any, origin: string) {
    return getTreatMessage(tr("Problem"), error, origin);
}

/** Formats and logs a warning or attention value and optional origin. */
function logWarning(warn: any, origin: string) {
    log(getWarningMessage(warn, origin));
}

/** Builds the translated `Attention` form of a warning and optional origin. */
function getWarningMessage(warn: any, origin: string) {
    return getTreatMessage(tr("Attention"), warn, origin);
}

/**
 * Formats a prefix, available detail fields, nested response data, and origin.
 *
 * String values are emitted directly. Objects contribute `why` and `message`
 * independently, then an `response.data` block when present. Origin text is
 * appended only when truthy.
 */
function getTreatMessage(prefix: string, value: any, origin: string) {
    var result = prefix + ": ";
    if (typeof value == "string" || value instanceof String) {
        result += value.toString();
    } else {
        if (value && value.why) {
            result += getMessageOrData(value.why);
        }
        if (value && value.message) {
            result += getMessageOrData(value.message);
        }
        if (value && value.response && value.response.data) {
            if (result) {
                result += "\n" + tr("And");
            }
            result += tr(" was returned") + getMessageOrData(value.response.data);
        }
    }
    if (origin) {
        result += "\n" + tr("By origin: ") + origin;
    }
    return result;
}

/**
 * Converts a detail value into text.
 *
 * Strings remain unchanged; all other values are introduced with a translated
 * `with data:` label and JSON-serialized.
 */
function getMessageOrData(of: any): string {
    if (typeof of == "string" || of instanceof String) {
        return of.toString();
    } else {
        return tr(" with data:") + "\n" + JSON.stringify(of);
    }
}

/**
 * Replaces the window's body keydown handler to suppress browser shortcuts.
 *
 * Any Ctrl-modified key is canceled, as is F1 through F12. Matching events are
 * stopped and prevented; other events return true without changing propagation.
 * This assignment replaces any earlier `body.onkeydown` handler.
 *
 * @param window - Window whose document body receives the handler.
 */
function stopBrowserShortcuts(window: Window) {
    window.document.body.onkeydown = (event) => {
        if (event.ctrlKey) {
            event.stopPropagation();
            event.preventDefault();
            return false;
        } else if (
            ["F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12"].indexOf(
                event.key
            ) >= 0
        ) {
            event.stopPropagation();
            event.preventDefault();
            return false;
        }
        return true;
    };
}

/**
 * Public localization, cookie, and notification API.
 *
 * Localization is process-local and cookie operations target `document.cookie`.
 * Log formatting is deterministic except for the active dictionary and
 * `JSON.stringify()` behavior for object values.
 */
export const QinHead = {
    /** Translates exact source text or returns the source unchanged. */
    tr,
    /** Adds or replaces entries in the module-local dictionary. */
    loadDictionary,
    /** Removes every translation entry. */
    dictionaryForget,
    /** Reads a decoded browser cookie or fallback value. */
    getCookie,
    /** Writes a secure, strict-SameSite browser cookie. */
    setCookie,
    /** Writes an expired cookie to request deletion. */
    delCookie,
    /** Writes a raw message to the browser console. */
    log,
    /** Logs an informational notice. */
    logInfo,
    /** Formats an informational notice. */
    getInfoMessage,
    /** Logs an error or response value. */
    logError,
    /** Formats an error or response value. */
    getErrorMessage,
    /** Logs a warning or attention value. */
    logWarning,
    /** Formats a warning or attention value. */
    getWarningMessage,
    /** Formats all notice, problem, and warning messages. */
    getTreatMessage,
    /** Blocks Ctrl and function-key shortcuts on a window body. */
    stopBrowserShortcuts,
};
