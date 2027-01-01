import { Bases, Groups, Setup, Users } from "qin_soul";
import { QinTalker } from "./qin-talker";

/**
 * Qinpel platform-configuration service.
 *
 * Setup, bases, users, and groups are read or replaced through dedicated
 * GET/POST pairs; callers should treat POST responses as server acknowledgements.
 */
export class QinTalkerWay {
    private readonly _talker: QinTalker;

    /** Creates a platform-config service bound to the supplied transport. */
    public constructor(talker: QinTalker) {
        this._talker = talker;
    }

    /** Loads the Qinpel setup DTO from `/way/setup`. */
    public getSetup(): Promise<Setup> {
        return new Promise<Setup>((resolve, reject) => {
            this._talker
                ._get<Setup>("/way/setup")
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Replaces setup configuration with the supplied DTO and returns the acknowledgement text. */
    public setSetup(setup: Setup): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            this._talker
                ._post<string>("/way/setup", setup)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Loads the complete configured database/Bases collection. */
    public getBases(): Promise<Bases> {
        return new Promise<Bases>((resolve, reject) => {
            this._talker
                ._get<Bases>("/way/bases")
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Replaces database definitions and returns the server acknowledgement text. */
    public setBases(bases: Bases): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            this._talker
                ._post<string>("/way/bases", bases)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Loads the platform Users collection. */
    public getUsers(): Promise<Users> {
        return new Promise<Users>((resolve, reject) => {
            this._talker
                ._get<Users>("/way/users")
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Replaces platform users and returns the server acknowledgement text. */
    public setUsers(users: Users): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            this._talker
                ._post<string>("/way/users", users)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Loads the platform Groups collection. */
    public getGroups(): Promise<Groups> {
        return new Promise<Groups>((resolve, reject) => {
            this._talker
                ._get<Groups>("/way/groups")
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Replaces platform groups and returns the server acknowledgement text. */
    public setGroups(groups: Groups): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            this._talker
                ._post<string>("/way/groups", groups)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }
}

