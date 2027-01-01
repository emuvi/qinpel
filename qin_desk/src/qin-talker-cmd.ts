import { QinBody, IssuedToken, Execute } from "qin_soul";
import { QinTalker } from "./qin-talker";

/** Command-discovery and execution service for QinSunset command endpoints. */
export class QinTalkerCmd {
    private readonly _talker: QinTalker;

    /** Creates a command service bound to the supplied transport. */
    public constructor(talker: QinTalker) {
        this._talker = talker;
    }

    /**
     * Lists command names available to the authenticated user.
     * The `/list/cmd` text response is split into names with QinBody.
     */
    public list(): Promise<string[]> {
        return new Promise<string[]>((resolve, reject) => {
            this._talker
                ._get<string>("/list/cmd")
                .then((text) => resolve(QinBody.getTextLines(text)))
                .catch((err) => reject(err));
        });
    }

    /**
     * Starts command execution and returns the issued token.
     *
     * `Execute` is submitted as JSON by QinTalker's POST helper. The response
     * identifies asynchronous work rather than waiting for command completion.
     */
    public run(execute: Execute): Promise<IssuedToken> {
        return new Promise<string>((resolve, reject) => {
            this._talker
                ._post<IssuedToken>("/cmd/run", execute)
                .then((token) => resolve(token))
                .catch((err) => reject(err));
        });
    }
}
