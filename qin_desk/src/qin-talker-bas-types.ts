import type { BasedJdbc, BasedLink } from "qin_soul";
import type { MigExportRes } from "./qin-talker-mig-types";

/**
 * Persisted database-base settings used by QinTalkerBas.
 *
 * JDBC and link connection blocks are intentionally partial: server defaults
 * and omitted fields are allowed. Pool fields control the QinSunset pool when
 * present; `representDir` is the optional output location for structure exports.
 */
export type BasConfig = {
    dataJdbc?: Partial<BasedJdbc> | null;
    dataLink?: Partial<BasedLink> | null;
    poolMinIdle?: number | null;
    poolMaxIdle?: number | null;
    poolMaxTotal?: number | null;
    representDir?: string | null;
};

/**
 * Structured QinSunset database error returned through the HTTP transport.
 * QinTalkerBasAux recognizes this shape and preserves status/code context.
 */
export type BasErrorRes = {
    status: number;
    errorCode: string;
    message: string;
    base?: string;
};

/**
 * Database-object categories that may appear in a structure export manifest.
 * String remains permitted in the unions for forward-compatible server kinds.
 */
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

/** Request pair accepted by the server structure-export endpoint. */
export type BasStructureExportReq = {
    base: string;
    folder: string;
};

/**
 * Description of one exported database object.
 * Kind/name/signature identify it independently of its generated file path.
 */
export type BasStructureFileInfo = {
    kind: BasStructureKind | string;
    schema?: string;
    name: string;
    signature?: string;
    relativePath: string;
    checksum: string;
};

/**
 * Machine-readable manifest for a server-side structure export.
 * Counts and item records describe the objects represented by the generated files.
 */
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

/**
 * Complete result of exporting and/or representing a database structure.
 *
 * Created/updated/unchanged/removed arrays classify files relative to the
 * target directory; `migrations` is optionally included for representation runs.
 */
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

/**
 * Outcome entry produced while processing all configured database bases.
 * Exactly one of `result`, `skipped`, or `error` normally describes an item.
 */
export type BasRepresentAllItem = {
    base: string;
    result?: BasStructureExportRes;
    skipped?: boolean;
    error?: string;
};

/** Controls bulk representation behavior when an option is supplied. */
export type BasRepresentAllOptions = {
    skipWithoutRepresentDir?: boolean;
};
