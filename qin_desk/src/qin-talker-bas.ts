import { QinBody } from "qin_soul";
import type { BasedJdbc, BasedLink } from "qin_soul";
import type { QinTalker } from "./qin-talker";

export type BasConfig = {
    dataJdbc?: Partial<BasedJdbc> | null;
    dataLink?: Partial<BasedLink> | null;
    poolMinIdle?: number | null;
    poolMaxIdle?: number | null;
    poolMaxTotal?: number | null;
};

export class QinTalkerBas {
    private readonly _talker: QinTalker;

    public constructor(talker: QinTalker) {
        this._talker = talker;
    }

    public list(): Promise<string[]> {
        return new Promise<string[]>((resolve, reject) => {
            this._talker
                ._get<string>("/list/base")
                .then((text) => resolve(QinBody.getTextLines(text)))
                .catch((err) => reject(err));
        });
    }

    public getAll(): Promise<BasConfig[]> {
        return this._talker._get<BasConfig[]>("/base");
    }

    public get(name: string): Promise<BasConfig> {
        return this.basePath(name).then((path) => this._talker._get<BasConfig>(path));
    }

    public create(base: BasConfig): Promise<BasConfig> {
        return this._talker._post<BasConfig>("/base", base);
    }

    public update(name: string, base: BasConfig): Promise<BasConfig> {
        return this.basePath(name).then((path) => this._talker._put<BasConfig>(path, base));
    }

    public delete(name: string): Promise<BasConfig> {
        return this.basePath(name).then((path) => this._talker._delete<BasConfig>(path));
    }

    private basePath(name: string): Promise<string> {
        if (!name || !name.trim() || name === "." || name === ".." || name.includes("/")) {
            return Promise.reject(new Error("Invalid base name"));
        }
        return Promise.resolve("/base/" + encodeURIComponent(name));
    }
}
