import { PathList, PathRead, PathWrite, Transfer, Where } from "qin_soul";
import { QinTalker } from "./qin-talker";

/**
 * Directory and file operations exposed by QinSunset.
 *
 * All methods use QinTalker's configured Axios session, including window-derived
 * authentication and server configuration. Request/response types come from qin_soul.
 */
export class QinTalkerDir {
    private readonly _talker: QinTalker;

    /** Creates a directory/file service bound to the supplied transport. */
    public constructor(talker: QinTalker) {
        this._talker = talker;
    }

    /** Lists entries at the location described by `Where`. */
    public dirList(where: Where): Promise<PathList> {
        return new Promise<PathList>((resolve, reject) => {
            this._talker
                ._post<PathList>("/dir/list", where)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Creates a directory described by `Where` and returns the server result. */
    public dirNew(where: Where): Promise<Where> {
        return new Promise<Where>((resolve, reject) => {
            this._talker
                ._post<Where>("/dir/new", where)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /**
     * Copies a directory or file transfer according to `Transfer`.
     * Source/destination semantics are defined by the qin_soul transfer DTO.
     */
    public dirCopy(transfer: Transfer): Promise<Transfer> {
        return new Promise<Transfer>((resolve, reject) => {
            this._talker
                ._post<Transfer>("/dir/copy", transfer)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Moves a directory or file transfer; returns the resulting transfer DTO. */
    public dirMove(transfer: Transfer): Promise<Transfer> {
        return new Promise<Transfer>((resolve, reject) => {
            this._talker
                ._post<Transfer>("/dir/move", transfer)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Deletes the directory identified by `Where`. */
    public dirDel(where: Where): Promise<Where> {
        return new Promise<Where>((resolve, reject) => {
            this._talker
                ._post<Where>("/dir/del", where)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /**
     * Reads a file at the location in `PathRead` and returns its text body.
     * Encoding and line-ending behavior are determined by the server DTO/response.
     */
    public fileRead(pathRead: PathRead): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            this._talker
                ._post<string>("/file/read", pathRead)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Writes `PathWrite.content`, replacing existing file content. */
    public fileWrite(pathWrite: PathWrite): Promise<Where> {
        return new Promise<Where>((resolve, reject) => {
            this._talker
                ._post<Where>("/file/write", pathWrite)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Appends `PathWrite.content` to the destination file. */
    public fileAppend(pathWrite: PathWrite): Promise<Where> {
        return new Promise<Where>((resolve, reject) => {
            this._talker
                ._post<Where>("/file/append", pathWrite)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Copies a file using the source/destination fields in `Transfer`. */
    public fileCopy(transfer: Transfer): Promise<Transfer> {
        return new Promise<Transfer>((resolve, reject) => {
            this._talker
                ._post<Transfer>("/file/copy", transfer)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Moves a file using the source/destination fields in `Transfer`. */
    public fileMove(transfer: Transfer): Promise<Transfer> {
        return new Promise<Transfer>((resolve, reject) => {
            this._talker
                ._post<Transfer>("/file/move", transfer)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Deletes the file identified by `Where`. */
    public fileDel(where: Where): Promise<Where> {
        return new Promise<Where>((resolve, reject) => {
            this._talker
                ._post<Where>("/file/del", where)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }
}
