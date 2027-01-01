export type MigPlanDirection = "UPGRADE" | "UP" | "DOWNGRADE" | "DOWN";

export type MigRepairAction = "REMOVE" | "MARK_APPLIED";

export type MigStatusState = "NOT_INITIALIZED" | "HEALTHY" | "DIRTY" | "LOCKED";

export type MigBaseReq = {
    base: string;
};

export type MigScriptItem = {
    version: string;
    name: string;
    description?: string;
    author?: string;
    transactional?: boolean;
    reversible?: boolean;
    destructiveUp?: boolean;
    destructiveDown?: boolean;
    upSql: string;
    downSql?: string;
};

export type MigRegisterReq = MigScriptItem & {
    base: string;
};

export type MigDefinitionsReq = {
    base: string;
    includeSql?: boolean;
};

export type MigPlanReq = {
    base: string;
    direction: MigPlanDirection | string;
    toVersion?: string;
    steps?: number;
};

export type MigUpgradeReq = {
    base: string;
    toVersion?: string;
    allowDestructive?: boolean;
    lockTimeoutMs?: number;
    statementTimeoutMs?: number;
    reason?: string;
};

export type MigDowngradeReq = {
    base: string;
    steps?: number;
    toVersion?: string;
    confirmDestructive?: boolean;
    lockTimeoutMs?: number;
    statementTimeoutMs?: number;
    reason?: string;
};

export type MigHistoryReq = {
    base: string;
    version?: string;
    direction?: string;
    status?: string;
    runId?: string;
    executedBy?: string;
    from?: string;
    to?: string;
    limit?: number;
    offset?: number;
};

export type MigBaselineReq = {
    base: string;
    toVersion: string;
    reason?: string;
};

export type MigRepairReq = {
    base: string;
    version: string;
    action: MigRepairAction | string;
    reason: string;
};

export type MigUnlockReq = {
    base: string;
    force?: boolean;
    reason?: string;
};

export type MigInitRes = {
    base: string;
    dialect: string;
    initialized: boolean;
    createdTables: Array<string>;
    existingTables: Array<string>;
    runId: string;
};

export type MigDefinitionInfo = {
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
    upSql?: string;
    downSql?: string;
    registeredBy: string;
    registeredAt: string;
    alreadyExisted?: boolean;
    detectedRisks: Array<string>;
};

export type MigDefinitionsRes = {
    base: string;
    count: number;
    definitions: Array<MigDefinitionInfo>;
};

export type MigAppliedInfo = {
    version: string;
    name: string;
    checksum: string;
    appliedOrder: number;
    executionMs: number;
    appliedBy: string;
    appliedAt: string;
    status: string;
};

export type MigLockInfo = {
    lockKey: string;
    ownerToken: string;
    runId?: string;
    acquiredBy: string;
    acquiredAt: string;
    expiresAt: string;
    expired: boolean;
};

export type MigLogEntry = {
    id: number;
    runId: string;
    version?: string;
    direction: string;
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

export type MigPlanItem = {
    version: string;
    name: string;
    direction: string;
    checksum?: string;
    transactional: boolean;
    reversible: boolean;
    destructive: boolean;
    statements: Array<string>;
    risks: Array<string>;
};

export type MigPlanRes = {
    base: string;
    dialect: string;
    direction: string;
    fromVersion?: string;
    toVersion?: string;
    canExecute: boolean;
    blockedReasons: Array<string>;
    warnings: Array<string>;
    items: Array<MigPlanItem>;
};

export type MigExecRes = {
    runId: string;
    base: string;
    direction: string;
    status: string;
    fromVersion?: string;
    toVersion?: string;
    versions: Array<string>;
    executionMs: number;
};

export type MigValidateIssue = {
    code: string;
    version?: string;
    message: string;
    expectedChecksum?: string;
    actualChecksum?: string;
};

export type MigValidateRes = {
    base: string;
    valid: boolean;
    state: string;
    checkedCount: number;
    issues: Array<MigValidateIssue>;
};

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
    previousLock?: MigLockInfo;
};

export type MigErrorRes = {
    status: number;
    errorCode: string;
    message: string;
    base?: string;
    runId?: string;
    failedVersion?: string;
    statementOrder?: number;
    dirty?: boolean;
    details?: Array<string>;
};

export type MigEnsureOptions = {
    autoInit?: boolean;
    validateBefore?: boolean;
    dryRun?: boolean;
    toVersion?: string;
    allowDestructive?: boolean;
    lockTimeoutMs?: number;
    statementTimeoutMs?: number;
    reason?: string;
};

export type MigEnsureResult = {
    base: string;
    init?: MigInitRes;
    registered: Array<MigDefinitionInfo>;
    plan?: MigPlanRes;
    upgraded?: MigExecRes;
    status: MigStatusRes;
};

export type MigExportFileKind =
    | "STATE"
    | "DEFINITION_META"
    | "DEFINITION_UP"
    | "DEFINITION_DOWN"
    | "HISTORY_LOG"
    | "HISTORY_RUN";

export type MigExportReq = {
    base: string;
    folder: string;
};

export type MigExportFileInfo = {
    kind: MigExportFileKind | string;
    version?: string;
    name?: string;
    runId?: string;
    relativePath: string;
    checksum: string;
};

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
    entries: Array<MigLogEntry>;
};

export type MigExportManifest = {
    formatVersion: number;
    base: string;
    dialect: string;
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

