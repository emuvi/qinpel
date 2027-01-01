import { QinBody } from "qin_soul";
import { QinTalker } from "./qin-talker";
import { QinManifest } from "./qin-desk";

export class QinTalkerApp {
    private readonly _talker: QinTalker;

    public constructor(talker: QinTalker) {
        this._talker = talker;
    }

    /** Lists application names published by QinSunset. */
    public list(): Promise<string[]> {
        return new Promise<string[]>((resolve, reject) => {
            this._talker
                ._get<string>("/list/app")
                .then((text) => resolve(QinBody.getTextLines(text)))
                .catch((err) => reject(err));
        });
    }

    /** Loads an application's manifest. */
    public manifest(name: string): Promise<QinManifest> {
        return new Promise<QinManifest>((resolve, reject) => {
            this._talker
                ._get<QinManifest>("/app/" + name + "/manifest.json")
                .then((manifest) => resolve(manifest))
                .catch((err) => reject(err));
        });
    }

    /** Reads a generic asset or text resource from an application. */
    public asset<T = any>(name: string, asset: string): Promise<T> {
        return new Promise<T>((resolve, reject) => {
            this._talker
                ._get<T>("/app/" + name + "/" + asset)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }
}
