import { QinBody } from "qin_soul";
import { QinTalker } from "./qin-talker";
import { QinManifest } from "./qin-desk";

/**
 * Application-discovery and resource-access service for QinSunset.
 *
 * Paths are rooted at the QinSunset application registry. `name` is inserted
 * directly between path segments, so callers should use the names returned by
 * `list()` rather than constructing untrusted or malformed URLs.
 */
export class QinTalkerApp {
    private readonly _talker: QinTalker;

    /**
     * Creates an application service bound to a shared transport.
     * @param talker The configured talker used for relative HTTP requests.
     */
    public constructor(talker: QinTalker) {
        this._talker = talker;
    }

    /**
     * Lists application names published by QinSunset.
     *
     * The response body is a newline-oriented text payload; QinBody converts
     * it to the returned string array.
     * @returns One name per returned text line.
     * @throws Rejects with the underlying Axios or Qin transport error.
     */
    public list(): Promise<string[]> {
        return new Promise<string[]>((resolve, reject) => {
            this._talker
                ._get<string>("/list/app")
                .then((text) => resolve(QinBody.getTextLines(text)))
                .catch((err) => reject(err));
        });
    }

    /**
     * Loads an application's manifest from `/app/{name}/manifest.json`.
     *
     * The generic QinManifest response is consumed directly from JSON.
     * @param name Application name, preferably from `list()`.
     * @throws Rejects when the application or manifest cannot be loaded.
     */
    public manifest(name: string): Promise<QinManifest> {
        return new Promise<QinManifest>((resolve, reject) => {
            this._talker
                ._get<QinManifest>("/app/" + name + "/manifest.json")
                .then((manifest) => resolve(manifest))
                .catch((err) => reject(err));
        });
    }

    /**
     * Reads a generic asset or text resource from an application.
     *
     * Axios data deserialization determines `T`; textual or binary semantics
     * are therefore controlled by the server response and shared Axios setup.
     * @param name Application name as exposed by QinSunset.
     * @param asset Relative asset path beneath the application's `/app/{name}` route.
     * @returns The parsed response body typed as `T`.
     */
    public asset<T = any>(name: string, asset: string): Promise<T> {
        return new Promise<T>((resolve, reject) => {
            this._talker
                ._get<T>("/app/" + name + "/" + asset)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }
}
