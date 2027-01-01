import { IssuedAnswer, IssuedQuestion, Logged, TryAuth } from "qin_soul";
import { QinTalker } from "./qin-talker";
import { QinTalkerUtlAux } from "./qin-talker-utl-aux";
import { QinOurs } from "./qin-ours";

/**
 * Client API for server health, language/configuration, authentication, and issued task questions.
 * Use {@link aux} for completion and streaming polling helpers.
 */
export class QinTalkerUtl {
    private readonly _qinTalker: QinTalker;
    private readonly _qinTalkerUtlAux: QinTalkerUtlAux;

    /** Creates the utility API and its polling auxiliary around a base HTTP talker. */
    public constructor(qinTalker: QinTalker) {
        this._qinTalker = qinTalker;
        this._qinTalkerUtlAux = new QinTalkerUtlAux(this);
    }

    /** Polling/completion helpers for issued questions and process output streams. */
    public get aux(): QinTalkerUtlAux {
        return this._qinTalkerUtlAux;
    }

    /** Pings the server and resolves with the plain string response. */
    public ping(): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            this._qinTalker
                ._get<string>("/ping")
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Gets the server language identifier for localization or protocol behavior. */
    public getLang(): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            this._qinTalker
                ._get<string>("/lang")
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /**
     * Mutates tryAuth.pass to its SHA-1 hex hash and submits it for authentication.
     * The original password is not sent in the payload after hashing.
     */
    public tryEnter(tryAuth: TryAuth): Promise<Logged> {
        tryAuth.pass = QinOurs.crypto.sha1(tryAuth.pass);
        return new Promise<Logged>((resolve, reject) => {
            this._qinTalker
                ._post<Logged>("/enter", tryAuth)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /**
     * Reports whether a user session is logged in.
     * The sentinel "<--NO_USER_LOGGED-->" is interpreted as false; every other string is true.
     */
    public isLogged(): Promise<boolean> {
        return new Promise<boolean>((resolve, reject) => {
            this._qinTalker
                ._get<string>("/logged")
                .then((res) => resolve(res !== "<--NO_USER_LOGGED-->"))
                .catch((err) => reject(err));
        });
    }

    /**
     * Returns the logged username.
     * The no-session sentinel rejects with "No user is logged." instead of resolving a sentinel string.
     */
    public getLogged(): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            this._qinTalker
                ._get<string>("/logged")
                .then((res) => {
                    if (res !== "<--NO_USER_LOGGED-->") {
                        resolve(res);
                    } else {
                        reject(new Error("No user is logged."));
                    }
                })
                .catch((err) => reject(err));
        });
    }

    /**
     * Reads a server configuration value by name.
     * The name is URI-encoded and a null/undefined response resolves to orDefault.
     */
    public getConfig(name: string, orDefault: string = ""): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            this._qinTalker
                ._get<string>("/config/" + encodeURIComponent(name))
                .then((config) => resolve(config ?? orDefault))
                .catch((err) => reject(err));
        });
    }

    /**
     * Submits an issued question to the server once and resolves with the IssuedAnswer payload.
     * Completion polling and stream chunk handling are provided by {@link QinTalkerUtlAux}.
     */
    public askIssued(question: IssuedQuestion): Promise<IssuedAnswer> {
        return new Promise<IssuedAnswer>((resolve, reject) => {
            this._qinTalker
                ._post<IssuedAnswer>("/issued", question)
                .then((answer) => resolve(answer))
                .catch((err) => reject(err));
        });
    }
}
