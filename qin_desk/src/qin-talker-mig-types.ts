/** Direction accepted by a migration plan request. Short aliases "UP"/"DOWN" are included for API compatibility. */
export type MigPlanDirection = "UPGRADE" | "UP" | "DOWNGRADE" | "DOWN";

/** Repair operation to apply to a migration record that is in a dirty or failed state. */
export type MigRepairAction = "REMOVE" | "MARK_APPLIED";

/** Coarse migration health state returned by status and export operations. */
export type MigStatusState = "NOT_INITIALIZED" | "HEALTHY" | "DIRTY" | "LOCKED";

/** Request containing the database base name used by migration endpoints. */
export type MigBaseReq = {
    base: string;
};

/** A migration script definition and its upgrade/downgrade SQL payload. */
export type MigScriptItem = {
    /** Lexicographically ordered migration identifier; it is separate from the display name. */
    version: string;
    name: string;
    /** Human-readable purpose of the migration. */
    description?: string;
    author?: string;
    /** Whether statements should execute inside a database transaction. */
    transactional?: boolean;
    /** Whether the script provides a valid downgrade payload. */
    reversible?: boolean;
    /** Indicates that upgrade SQL may remove or alter data or structure. */
    destructiveUp?: boolean;
    /** Indicates that downgrade SQL may remove or alter data or structure. */
    destructiveDown?: boolean;
    /** SQL executed when migrating forward. */
    upSql: string;
    /** SQL executed when migrating backward; omitted for irreversible migrations. */
    downSql?: string;
};

/** Script registration payload scoped to a database base. */
export type MigRegisterReq = MigScriptItem & {
    base: string;
};

/** Request for registered migration metadata. SQL payloads are only included when requested. */
export type MigDefinitionsReq = {
    base: string;
    includeSql?: boolean;
};

/** Request to calculate a forward or backward migration plan. */
export type MigPlanReq = {
    base: string;
    direction: MigPlanDirection | string;
    /** Target version for a directional plan; implementations commonly accept "latest". */
    toVersion?: string;
    /** Number of applied migrations to roll back for downgrade plans. */
    steps?: number;
};

/** Request to execute an upgrade, including locking and execution safety options. */
export type MigUpgradeReq = {
    base: string;
    toVersion?: string;
    /** Explicit opt-in required when the plan contains destructive upgrade statements. */
    allowDestructive?: boolean;
    /** Maximum wait for the migration lock in milliseconds. */
    lockTimeoutMs?: number;
    /** Maximum execution time for an individual SQL statement. */
    statementTimeoutMs?: number;
    /** Auditable reason for the migration run. */
    reason?: string;
};

/** Request to execute a downgrade, including confirmation and locking options. */
export type MigDowngradeReq = {
    base: string;
    steps?: number;
    toVersion?: string;
    /** Explicit confirmation required for destructive downgrade statements. */
    confirmDestructive?: boolean;
    lockTimeoutMs?: number;
    statementTimeoutMs?: number;
    reason?: string;
};

/** Filter and pagination payload for migration execution history. */
export type MigHistoryReq = {
    base: string;
    /** Optional migration version filter. */
    version?: string;
    direction?: string;
    status?: string;
    runId?: string;
    executedBy?: string;
    /** Inclusive ISO-style lower and upper time bounds, as interpreted by the server. */
    from?: string;
    to?: string;
    /** Maximum number of history entries to return. */
    limit?: number;
    /** Zero-based history offset. */
    offset?: number;
};

/** Marks the database as having a known applied state at or below a target version. */
export type MigBaselineReq = {
    base: string;
    toVersion: string;
    reason?: string;
};

/** Repair payload for one migration version. */
export type MigRepairReq = {
    base: string;
    version: string;
    action: MigRepairAction | string;
    reason: string;
};

/** Request to release a migration lock. */
export type MigUnlockReq = {
    base: string;
    /** Force removal of a lock owned by another run or process. */
    force?: boolean;
    reason?: string;
};

/** Result of initializing the migration metadata schema. */
export type MigInitRes = {
    base: string;
    dialect: string;
    initialized: boolean;
    /** Tables created by this initialization call. */
    createdTables: Array<string>;
    /** Tables already present and expected to be available. */
    existingTables: Array<string>;
    /** Correlation/run identifier when the operation is represented as a run. */
    runId: string;
};

/** Registered migration metadata, without SQL unless explicitly requested. */
export type MigDefinitionInfo = {
    version: string;
    name: string;
    description?: string;
    author: string;
    transactional: boolean;
    reversible: boolean;
    destructiveUp: boolean;
    destructiveDown: boolean;
    /** Checksum of the registered upgrade payload. */
    upChecksum: string;
    downChecksum?: string;
    /** SQL payload text, present only on requests that include SQL. */
    upSql?: string;
    downSql?: string;
    registeredBy: string;
    registeredAt: string;
    /** True when registration found and returned an existing matching definition. */
    alreadyExisted?: boolean;
    /** Server-detected concerns such as destructive or non-transactional behavior. */
    detectedRisks: Array<string>;
};

/** Collection of registered migration definitions. */
export type MigDefinitionsRes = {
    base: string;
    count: number;
    definitions: Array<MigDefinitionInfo>;
};

/** Summary of one successfully applied migration. */
export type MigAppliedInfo = {
    version: string;
    name: string;
    /** Checksum of the payload that was applied. */
    checksum: string;
    appliedOrder: number;
    executionMs: number;
    appliedBy: string;
    appliedAt: string;
    /** Execution record status, for example APPLIED or DIRTY. */
    status: string;
};

/** Active or expired migration lock metadata. */
export type MigLockInfo = {
    lockKey: string;
    /** Opaque ownership token used to validate lock operations. */
    ownerToken: string;
    runId?: string;
    acquiredBy: string;
    acquiredAt: string;
    expiresAt: string;
    /** True when the server determines that the lock lease has elapsed. */
    expired: boolean;
};

/** One SQL or migration lifecycle entry in the server history log. */
export type MigLogEntry = {
    id: number;
    runId: string;
    version?: string;
    direction: string;
    /** Zero-based statement position within a migration run. */
    statementOrder?: number;
    sqlExecuted?: string;
    sqlChecksum?: string;
    status: string;
    errorMessage?: string;
    executionMs: number;
    reason?: string;
    executedBy: string;
    executedAt: string;
};

/** Aggregate migration status for a database base. */
export type MigStatusRes = {
    base: string;
    dialect: string;
    initialized: boolean;
    state: MigStatusState | string;
    currentVersion?: string;
    appliedCount: number;
    pendingCount: number;
    dirtyCount: number;
    applied: Array<MigAppliedInfo>;
    pending: Array<MigDefinitionInfo>;
    dirty: Array<MigAppliedInfo>;
    lock?: MigLockInfo;
    lastLog?: MigLogEntry;
};

/** One migration item in an upgrade or downgrade execution plan. */
export type MigPlanItem = {
    version: string;
    name: string;
    direction: string;
    checksum?: string;
    transactional: boolean;
    reversible: boolean;
    destructive: boolean;
    /** Ordered SQL statements that the plan would execute. */
    statements: Array<string>;
    /** Human-readable risk identifiers or warnings associated with the item. */
    risks: Array<string>;
};

/** Complete migration plan, including blockers and warnings. */
export type MigPlanRes = {
    base: string;
    dialect: string;
    direction: string;
    fromVersion?: string;
    toVersion?: string;
    /** False when the plan contains blockers or requires confirmation/destructive opt-in. */
    canExecute: boolean;
    blockedReasons: Array<string>;
    warnings: Array<string>;
    items: Array<MigPlanItem>;
};

/** Result of an executed migration run. */
export type MigExecRes = {
    runId: string;
    base: string;
    direction: string;
    /** Terminal run status, such as SUCCEEDED or FAILED. */
    status: string;
    fromVersion?: string;
    toVersion?: string;
    /** Migration versions touched by the run. */
    versions: Array<string>;
    executionMs: number;
};

/** One checksum or state validation problem. */
export type MigValidateIssue = {
    code: string;
    version?: string;
    message: string;
    expectedChecksum?: string;
    actualChecksum?: string;
};

/** Validation result for migration definitions and applied records. */
export type MigValidateRes = {
    base: string;
    valid: boolean;
    state: string;
    checkedCount: number;
    issues: Array<MigValidateIssue>;
};

/** Paginated migration history response. */
export type MigHistoryRes = {
    base: string;
    total: number;
    limit: number;
    offset: number;
    items: Array<MigLogEntry>;
};

export type MigUnlockRes = {
    base: string;
    unlocked: boolean;
    runId?: string;
    /** Snapshot of the lock that was released, when the server supplies one. */
    previousLock?: MigLockInfo;
};

/** Structured server error payload used by migration APIs. */
export type MigErrorRes = {
    status: number;
    errorCode: string;
    message: string;
    base?: string;
    runId?: string;
    /** Version whose execution or validation failed. */
    failedVersion?: string;
    /** Statement position in a failed migration, when applicable. */
    statementOrder?: number;
    /** Indicates that failed execution left the migration state dirty. */
    dirty?: boolean;
    details?: Array<string>;
};

/** Convenience options for auto-initializing, validating, planning, or executing migrations. */
export type MigEnsureOptions = {
    /** Initialize the migration schema automatically; defaults to enabled in ensureMigrated. */
    autoInit?: boolean;
    validateBefore?: boolean;
    /** Return only a plan instead of executing pending migrations. */
    dryRun?: boolean;
    toVersion?: string;
    allowDestructive?: boolean;
    lockTimeoutMs?: number;
    statementTimeoutMs?: number;
    reason?: string;
};

export type MigEnsureResult = {
    base: string;
    /** Initialization result; absent when the schema was already initialized. */
    init?: MigInitRes;
    registered: Array<MigDefinitionInfo>;
    /** Plan produced only in dry-run mode. */
    plan?: MigPlanRes;
    /** Execution result; absent in dry-run mode or when there are no pending migrations. */
    upgraded?: MigExecRes;
    status: MigStatusRes;
};

/** Kinds of files emitted by a migration export. */
export type MigExportFileKind =
    | "STATE"
    | "DEFINITION_META"
    | "DEFINITION_UP"
    | "DEFINITION_DOWN"
    | "HISTORY_LOG"
    | "HISTORY_RUN";

export type MigExportReq = {
    base: string;
    /** Server-side destination folder for exported migration artifacts. */
    folder: string;
};

/** Description of one file included in an export manifest. */
export type MigExportFileInfo = {
    kind: MigExportFileKind | string;
    version?: string;
    name?: string;
    runId?: string;
    /** Path relative to the export target directory. */
    relativePath: string;
    /** Checksum used to detect unchanged, updated, or removed exports. */
    checksum: string;
};

/** Portable definition metadata linking SQL files to registration metadata. */
export type MigExportDefinitionMeta = {
    version: string;
    name: string;
    description?: string;
    author: string;
    transactional: boolean;
    reversible: boolean;
    destructiveUp: boolean;
    destructiveDown: boolean;
    upChecksum: string;
    downChecksum?: string;
    registeredBy: string;
    registeredAt: string;
    detectedRisks: Array<string>;
    upFile: string;
    downFile?: string;
    appliedState?: MigAppliedInfo;
};

export type MigExportState = {
    base: string;
    dialect: string;
    state: MigStatusState | string;
    currentVersion?: string;
    appliedCount: number;
    pendingCount: number;
    dirtyCount: number;
    applied: Array<MigAppliedInfo>;
    dirty: Array<MigAppliedInfo>;
    pending: Array<MigDefinitionInfo>;
    lock?: MigLockInfo;
};

/** One complete migration execution run included in an export. */
export type MigExportRun = {
    runNumber: number;
    runId: string;
    direction: string;
    status: string;
    versions: Array<string>;
    executedBy: string;
    startedAt: string;
    finishedAt: string;
    totalExecutionMs: number;
    entryCount: number;
    reason?: string;
    /** Ordered detailed log entries belonging to this run. */
    entries: Array<MigLogEntry>;
};

/** Manifest written for a migration export. */
export type MigExportManifest = {
    formatVersion: number;
    base: string;
    dialect: string;
    /** Optional database and driver identity captured by the server. */
    databaseProductName?: string;
    databaseProductVersion?: string;
    driverName?: string;
    driverVersion?: string;
    exportedAt: string;
    state: MigStatusState | string;
    currentVersion?: string;
    definitionsCount: number;
    appliedCount: number;
    pendingCount: number;
    dirtyCount: number;
    logCount: number;
    runsCount: number;
    hasActiveLock: boolean;
    files: Array<MigExportFileInfo>;
};

/** Result of exporting migration state and history to a server-side folder. */
export type MigExportRes = {
    base: string;
    dialect: string;
    databaseProductName?: string;
    databaseProductVersion?: string;
    driverName?: string;
    driverVersion?: string;
    targetDir: string;
    manifestFile: string;
    exportedAt: string;
    state: MigStatusState | string;
    currentVersion?: string;
    definitionsCount: number;
    appliedCount: number;
    pendingCount: number;
    dirtyCount: number;
    logCount: number;
    runsCount: number;
    createdFiles: Array<string>;
    updatedFiles: Array<string>;
    unchangedFiles: Array<string>;
    removedFiles: Array<string>;
    files: Array<MigExportFileInfo>;
};

