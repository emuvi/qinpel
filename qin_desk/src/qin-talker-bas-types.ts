import type { BasedJdbc, BasedLink } from "qin_soul";
import type { MigExportRes } from "./qin-talker-mig-types";

export type BasConfig = {
    dataJdbc?: Partial<BasedJdbc> | null;
    dataLink?: Partial<BasedLink> | null;
    poolMinIdle?: number | null;
    poolMaxIdle?: number | null;
    poolMaxTotal?: number | null;
    representDir?: string | null;
};

export type BasErrorRes = {
    status: number;
    errorCode: string;
    message: string;
    base?: string;
};

export type BasStructureKind =
    | "SCHEMA"
    | "EXTENSION"
    | "DOMAIN"
    | "TYPE"
    | "SEQUENCE"
    | "EXCEPTION"
    | "TABLE"
    | "INDEX"
    | "VIEW"
    | "MATERIALIZED_VIEW"
    | "FUNCTION"
    | "PROCEDURE"
    | "PACKAGE"
    | "TRIGGER"
    | "EVENT";

export type BasStructureExportReq = {
    base: string;
    folder: string;
};

export type BasStructureFileInfo = {
    kind: BasStructureKind | string;
    schema?: string;
    name: string;
    signature?: string;
    relativePath: string;
    checksum: string;
};

export type BasStructureManifest = {
    formatVersion: number;
    base: string;
    dialect: string;
    databaseProductName?: string;
    databaseProductVersion?: string;
    driverName?: string;
    driverVersion?: string;
    exportedAt: string;
    supportedKinds: Array<BasStructureKind | string>;
    countsByKind: Record<string, number>;
    items: Array<BasStructureFileInfo>;
};

export type BasStructureExportRes = {
    base: string;
    dialect: string;
    databaseProductName?: string;
    databaseProductVersion?: string;
    driverName?: string;
    driverVersion?: string;
    targetDir: string;
    manifestFile: string;
    exportedAt: string;
    supportedKinds: Array<BasStructureKind | string>;
    totalObjects: number;
    countsByKind: Record<string, number>;
    createdFiles: Array<string>;
    updatedFiles: Array<string>;
    unchangedFiles: Array<string>;
    removedFiles: Array<string>;
    items: Array<BasStructureFileInfo>;
    migrations?: MigExportRes | null;
};

export type BasRepresentAllItem = {
    base: string;
    result?: BasStructureExportRes;
    skipped?: boolean;
    error?: string;
};

export type BasRepresentAllOptions = {
    skipWithoutRepresentDir?: boolean;
};
