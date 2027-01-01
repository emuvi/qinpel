import { Execute, IssuedToken, QinBody } from "qin_soul";
import { QinTalker } from "./qin-talker";

/** Gizmo-discovery and asynchronous execution service for QinSunset. */
export class QinTalkerGiz {
    private readonly _talker: QinTalker;

    /** Creates a gizmo service bound to the supplied transport. */
    public constructor(talker: QinTalker) {
        this._talker = talker;
    }

    /**
     * Lists gizmo names available to the authenticated user.
     * The text response is normalized to one name per QinBody text line.
     */
    public list(): Promise<string[]> {
        return new Promise<string[]>((resolve, reject) => {
            this._talker
                ._get<string>("/list/giz")
                .then((text) => resolve(QinBody.getTextLines(text)))
                .catch((err) => reject(err));
        });
    }

    /**
     * Runs a gizmo with the supplied Execute payload and returns an IssuedToken.
     * This starts work asynchronously; the token is not the gizmo's final result.
     */
    public run(execute: Execute): Promise<IssuedToken> {
        return new Promise<string>((resolve, reject) => {
            this._talker
                ._post<IssuedToken>("/giz/run", execute)
                .then((token) => resolve(token))
                .catch((err) => reject(err));
        });
    }
}
