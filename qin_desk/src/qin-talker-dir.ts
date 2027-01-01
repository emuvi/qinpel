import { PathList, PathRead, PathWrite, Transfer, Where } from "qin_soul";
import { QinTalker } from "./qin-talker";

export class QinTalkerDir {
    private readonly _talker: QinTalker;

    public constructor(talker: QinTalker) {
        this._talker = talker;
    }

    /** Lists directory entries at the requested location. */
    public dirList(where: Where): Promise<PathList> {
        return new Promise<PathList>((resolve, reject) => {
            this._talker
                ._post<PathList>("/dir/list", where)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Creates a directory. */
    public dirNew(where: Where): Promise<Where> {
        return new Promise<Where>((resolve, reject) => {
            this._talker
                ._post<Where>("/dir/new", where)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Copies a directory or file transfer according to the supplied transfer. */
    public dirCopy(transfer: Transfer): Promise<Transfer> {
        return new Promise<Transfer>((resolve, reject) => {
            this._talker
                ._post<Transfer>("/dir/copy", transfer)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Moves a directory or file transfer according to the supplied transfer. */
    public dirMove(transfer: Transfer): Promise<Transfer> {
        return new Promise<Transfer>((resolve, reject) => {
            this._talker
                ._post<Transfer>("/dir/move", transfer)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Deletes a directory. */
    public dirDel(where: Where): Promise<Where> {
        return new Promise<Where>((resolve, reject) => {
            this._talker
                ._post<Where>("/dir/del", where)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Reads a file as text. */
    public fileRead(pathRead: PathRead): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            this._talker
                ._post<string>("/file/read", pathRead)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Writes a file, replacing existing content. */
    public fileWrite(pathWrite: PathWrite): Promise<Where> {
        return new Promise<Where>((resolve, reject) => {
            this._talker
                ._post<Where>("/file/write", pathWrite)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Appends content to a file. */
    public fileAppend(pathWrite: PathWrite): Promise<Where> {
        return new Promise<Where>((resolve, reject) => {
            this._talker
                ._post<Where>("/file/append", pathWrite)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Copies a file transfer to a destination. */
    public fileCopy(transfer: Transfer): Promise<Transfer> {
        return new Promise<Transfer>((resolve, reject) => {
            this._talker
                ._post<Transfer>("/file/copy", transfer)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Moves a file transfer to a destination. */
    public fileMove(transfer: Transfer): Promise<Transfer> {
        return new Promise<Transfer>((resolve, reject) => {
            this._talker
                ._post<Transfer>("/file/move", transfer)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }

    /** Deletes a file. */
    public fileDel(where: Where): Promise<Where> {
        return new Promise<Where>((resolve, reject) => {
            this._talker
                ._post<Where>("/file/del", where)
                .then((res) => resolve(res))
                .catch((err) => reject(err));
        });
    }
}
