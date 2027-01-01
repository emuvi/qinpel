import { AllowReg, Heads, Registry, Table, ToDelete, ToInsert, ToSelect, ToUpdate } from "qin_soul";
import { QinTalker } from "./qin-talker";
import { QinTalkerRegAux } from "./qin-talker-reg-aux";

/**
 * Client API for generic registry discovery and structured CRUD operations.
 * Payload types and construction helpers live in qin_soul and {@link QinTalkerRegAux}.
 */
export class QinTalkerReg {
    private readonly _talker: QinTalker;
    private readonly _qinTalkerRegAux: QinTalkerRegAux;

    /** Creates a registry API backed by the supplied HTTP talker. */
    public constructor(talker: QinTalker) {
        this._talker = talker;
        this._qinTalkerRegAux = new QinTalkerRegAux();
    }

    /** Payload constructors for table, filter, join, select, and mutation request shapes. */
    public get aux(): QinTalkerRegAux {
        return this._qinTalkerRegAux;
    }

    /**
     * Lists table heads and registry metadata for a base.
     * The base is posted as the raw request body rather than encoded in the URL.
     */
    public top(base: string): Promise<Heads> {
        return new Promise<Heads>((resolve, reject) => {
            this._talker
                ._post<Heads>("/reg/top", base)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /**
     * Selects registry table data using a Registry identity.
     * The server interprets the base/table head and returns a qin_soul Table payload.
     */
    public see(registry: Registry): Promise<Table> {
        return new Promise<Table>((resolve, reject) => {
            this._talker
                ._post<Table>("/reg/see", registry)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /**
     * Checks whether operations are allowed for the registry.
     * No mutation is performed by this capability probe.
     */
    public can(registry: Registry): Promise<AllowReg> {
        return new Promise<AllowReg>((resolve, reject) => {
            this._talker
                ._post<AllowReg>("/reg/can", registry)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /**
     * Inserts a record using a complete ToInsert payload.
     * The server may return the inserted identifier depending on the embedded ToGetID request.
     */
    public new(toInsert: ToInsert): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            this._talker
                ._post<string>("/reg/new", toInsert)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /**
     * Executes a structured select request with projections, joins, filters, order, and pagination.
     * The response is a serialized/string result rather than a typed Table payload.
     */
    public ask(toSelect: ToSelect): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            this._talker
                ._post<string>("/reg/ask", toSelect)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /**
     * Updates matching records from a structured ToUpdate payload.
     * Matching, values, and affected-row limits are all contained in the payload.
     */
    public set(toUpdate: ToUpdate): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            this._talker
                ._post<string>("/reg/set", toUpdate)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /**
     * Deletes matching records from a structured ToDelete payload.
     * Filters determine the deletion scope and are not derived by this client method.
     */
    public del(toDelete: ToDelete): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            this._talker
                ._post<string>("/reg/del", toDelete)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }
}
