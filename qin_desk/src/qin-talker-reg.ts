import { AllowReg, Heads, Registry, Table, ToDelete, ToInsert, ToSelect, ToUpdate } from "qin_soul";
import { QinTalker } from "./qin-talker";
import { QinTalkerRegAux } from "./qin-talker-reg-aux";

export class QinTalkerReg {
    private readonly _talker: QinTalker;
    private readonly _qinTalkerRegAux: QinTalkerRegAux;

    public constructor(talker: QinTalker) {
        this._talker = talker;
        this._qinTalkerRegAux = new QinTalkerRegAux();
    }

    public get aux(): QinTalkerRegAux {
        return this._qinTalkerRegAux;
    }

    /** Lists table heads and registry metadata for a base. */
    public top(base: string): Promise<Heads> {
        return new Promise<Heads>((resolve, reject) => {
            this._talker
                ._post<Heads>("/reg/top", base)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Selects structured table data. */
    public see(registry: Registry): Promise<Table> {
        return new Promise<Table>((resolve, reject) => {
            this._talker
                ._post<Table>("/reg/see", registry)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Checks whether an operation is allowed for the registry. */
    public can(registry: Registry): Promise<AllowReg> {
        return new Promise<AllowReg>((resolve, reject) => {
            this._talker
                ._post<AllowReg>("/reg/can", registry)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Inserts a record. */
    public new(toInsert: ToInsert): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            this._talker
                ._post<string>("/reg/new", toInsert)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Executes a structured select request. */
    public ask(toSelect: ToSelect): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            this._talker
                ._post<string>("/reg/ask", toSelect)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Updates records. */
    public set(toUpdate: ToUpdate): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            this._talker
                ._post<string>("/reg/set", toUpdate)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Deletes records. */
    public del(toDelete: ToDelete): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            this._talker
                ._post<string>("/reg/del", toDelete)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }
}
