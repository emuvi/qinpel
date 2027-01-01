/** Runtime localization, browser cookies, and console notification helpers. */
const _dictionary: Map<string, string> = new Map();

/** Returns the localized text for `of`, or `of` itself when no translation exists. */
function tr(of: string): string {
    return _dictionary.get(of) ?? of;
}

/** Loads or replaces individual entries in the in-memory translation dictionary. */
function loadDictionary(dictionary: Record<string, string>) {
    for (const keyOf in dictionary) {
        _dictionary.set(keyOf, dictionary[keyOf]);
    }
}

/** Removes every entry from the in-memory translation dictionary. */
function dictionaryForget() {
    _dictionary.clear();
}

/** Reads a decoded cookie, or returns `orDefault` when the cookie is absent. */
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

/** Writes an encoded cookie using secure and strict SameSite defaults. */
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

/** Deletes a cookie; options are retained for callers that provide path or domain data. */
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

/** Builds and emits an informational, warning, error, or raw log message. */
function log(message: string) {
    console.log(message);
}

/** Logs a translated notice with its origin. */
function logInfo(info: any, origin: string) {
    log(getInfoMessage(info, origin));
}

/** Formats an informational value for console output. */
function getInfoMessage(info: any, origin: string) {
    return getTreatMessage(tr("Notice"), info, origin);
}

/** Logs a translated problem and response details. */
function logError(error: any, origin: string) {
    log(getErrorMessage(error, origin));
}

/** Formats an error or HTTP-style response for console output. */
function getErrorMessage(error: any, origin: string) {
    return getTreatMessage(tr("Problem"), error, origin);
}

/** Logs a translated attention message. */
function logWarning(warn: any, origin: string) {
    log(getWarningMessage(warn, origin));
}

/** Formats a warning value for console output. */
function getWarningMessage(warn: any, origin: string) {
    return getTreatMessage(tr("Attention"), warn, origin);
}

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

function getMessageOrData(of: any): string {
    if (typeof of == "string" || of instanceof String) {
        return of.toString();
    } else {
        return tr(" with data:") + "\n" + JSON.stringify(of);
    }
}

/** Prevents browser Ctrl-shortcuts and function-key actions for a window. */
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

/** Public localization, cookie, and notification API. */
export const QinHead = {
    tr,
    loadDictionary,
    dictionaryForget,
    getCookie,
    setCookie,
    delCookie,
    log,
    logInfo,
    getInfoMessage,
    logError,
    getErrorMessage,
    logWarning,
    getWarningMessage,
    getTreatMessage,
    stopBrowserShortcuts,
};
