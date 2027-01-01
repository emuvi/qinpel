import { SHA1 } from "crypto-js";
import { QinConstants, QinSoul } from "qin_soul";

const sha1 = (text: string) => SHA1(text).toString();

const crypto = {
    sha1,
};

/**
 * Shared Qinpel utility bundle exposed to iframe runtimes.
 *
 * - soul: the complete QinSoul utility surface copied onto this object.
 * - consts: server/client QinConstants.
 * - crypto: the currently exposed SHA-1 convenience wrapper.
 * - tr: the QinSoul translation function, used for consistent localization.
 *
 * These properties are shared references/configuration rather than a lifecycle
 * owner. Qinpel creates no separate soul or dictionary state here.
 */
export const QinOurs = {
    soul: { ...QinSoul },
    consts: QinConstants,
    crypto,
    tr: QinSoul.head.tr,
};
