/** Shared authentication and process contract types for Qinpel clients and servers. */
export type TryAuth = {
    name: string;
    pass: string;
};

/** Successful authentication response. */
export type Logged = {
    token: string;
    lang: string;
};

/** Directory listing for a single filesystem path. */
export type PathList = {
    path: string;
    list: Array<PathKindName>;
}

/**
 * One entry in a filesystem listing, identifying whether it is a `Folder` or `File` and supplying its `name`.
 */
export type PathKindName = {
    kind: PathKind;
    name: string;
}

/** Kind returned for each entry in a filesystem listing. */
export enum PathKind {
    Folder = "Folder",
    File = "File"
}

/**
 * Location selector used by operations that act on exactly one filesystem `path`.
 */
export type Where = {
    path: string;
}

/**
 * Move/copy-style location pair naming the `origin` and `destiny` paths.
 */
export type Transfer = {
    origin: string;
    destiny: string;
}

/**
 * Read request for `path`; `base64` controls encoded content, and range fields select a byte slice.
 */
export type PathRead = {
    path: string;
    base64: boolean;
    rangeStart: number;
    rangeLength: number;
}

/**
 * Write request for `path`; `base64` controls decoding of `data`, and `rangeStart` selects the starting offset.
 */
export type PathWrite = {
    path: string;
    base64: boolean;
    data: string;
    rangeStart: number;
}

/**
 * File-picker scope controlling whether both folders and files, only directories, or only files may be chosen.
 */
export enum FilesNature {
    Both = "Both",
    Directories = "Directories",
    Files = "Files",
}

/**
 * Dialog operation mode: `Open` selects existing items and `Save` chooses an output destination.
 */
export enum FilesOperation {
    Open = "Open",
    Save = "Save"                                                                                                     ,
}

/**
 * File-picker filter containing a human-readable description and allowed filename extension strings.
 */
export type FilesDescriptor = {
    description: string;
    extensions: string[];
}

/** Command execution request. */
export type Execute = {
    name: string;
    argList?: string[];
    inputList?: string[];
    joinErrs?: boolean;
    logLevel?: LogLevel;
};

/** Severity or verbosity of command output. */
export enum LogLevel {
    Error = 0,
    Warn = 1,
    Info = 2,
    Debug = 3,
    Trace = 4,
}

/**
 * Opaque identifier returned for an asynchronous command issuance and used to query that command status.
 */
export type IssuedToken = string;

/** Selective status query for an asynchronously issued command. */
export type IssuedQuestion = {
    token: IssuedToken;
    askCreatedAt?: boolean;
    askOutLines?: boolean;
    askOutLinesFrom?: number;
    askOutLinesUntil?: number;
    askOutLinesSize?: boolean;
    askErrLines?: boolean;
    askErrLinesFrom?: number;
    askErrLinesUntil?: number;
    askErrLinesSize?: boolean;
    askResultCode?: boolean;
    askIsDone?: boolean;
    askHasOut?: boolean;
    askHasErr?: boolean;
    askFinishedAt?: boolean;
};

/** Status and output snapshot returned for an issued command. */
export type IssuedAnswer = {
    createdAt?: number;
    outLines?: string;
    outLinesFrom?: string[];
    outLinesSize?: number;
    errLines?: string;
    errLinesFrom?: string[];
    errLinesSize?: number;
    resultCode?: number;
    isDone?: boolean;
    hasOut?: boolean;
    hasErr?: boolean;
    finishedAt?: number;
};

/** Long-polling callback options for command status updates. */
export type AskConstantly = {
    stop?: boolean;
    onReceive?: (received: IssuedAnswer) => void;
    onError?: (err: any) => void;
};

/**
 * Streaming options containing the command `token`, receive chunk size, and line-batch, completion, or error callbacks.
 */
export type AskStream = {
    token: string;
    chunks: number;
    onReceive?: (line: string) => void;
    onFinish?: (size: number) => void;
    onError?: (err: any) => void;
};

/**
 * Command stream selection: `Out` for standard output and `Err` for standard error.
 */
export enum StreamKind {
    Out = "Out",
    Err = "Err",
}

/** Database insert request bound to a catalog/base name. */
export type ToInsert = {
    base: string;
    insert: Insert;
}

/**
 * Insert operation containing the destination `tableHead`, named values, and a strategy for retrieving a generated ID.
 */
export type Insert = {
    tableHead: TableHead;
    valuedList: Array<Valued>;
    toGetID: ToGetID;
}

/** Database select request bound to a catalog/base name. */
export type ToSelect = {
    base: string;
    select: Select;
}

/**
 * Projection and query description: table, typed fields, optional joins/predicates, ordering, and offset/limit pagination.
 */
export type Select = {
    tableHead: TableHead;
    fieldList: Array<Typed>;
    joinList?: Array<Join>;
    filterList?: Array<Filter>;
    orderList?: Array<Order>;
    offset?: number;
    limit?: number;
}

/** Database update request bound to a catalog/base name. */
export type ToUpdate = {
    base: string;
    update: Update;
}

/**
 * Update operation assigning `valuedList` values to matching rows described by `filterList`, subject to `limit`.
 */
export type Update = {
    tableHead: TableHead;
    valuedList: Array<Valued>;
    filterList: Array<Filter>;
    limit: number;
}

/** Database delete request bound to a catalog/base name. */
export type ToDelete = {
    base: string;
    delete: Delete;
}

/**
 * Delete operation removing rows from `tableHead` that satisfy `filterList`.
 */
export type Delete = {
    tableHead: TableHead;
    filterList: Array<Filter>;
}

/** Complete table schema, including fields and keys. */
export type Table = {
    tableHead: TableHead;
    fieldList: Array<Field>;
    keyPrimaryList: Array<KeyPrimary>;
    keyForeignList: Array<KeyForeign>;
}

/**
 * Column metadata containing ordinal, name, data `nature`, size/precision, nullability, generation flags, and primary-key membership.
 */
export type Field = {
    ord: number;
    name: string;
    nature: Nature;
    size: number;
    precision: number;
    notNull: boolean;
    autoIncrement: boolean;
    autoGenerated: boolean;
    keyPrimary: boolean;
}

/**
 * Primary-key constraint with a name and ordered column references.
 */
export type KeyPrimary = {
    name: string;
    columnList: Array<OrdName>;
}

/**
 * Ordered column identity: `ord` gives its position and `name` gives the column name.
 */
export type OrdName = {
    ord: number;
    name: string;
}

/**
 * Foreign-key constraint mapping an incoming constraint name to an outgoing table and ordered column-match pairs.
 */
export type KeyForeign = {
    inName: string;
    outName: string;
    outTableHead: TableHead;
    matchList: Array<Match>;
}

/**
 * One pair of foreign-key columns, identified by ordinal and incoming/outgoing column names.
 */
export type Match = {
    ord: number;
    inColumn: string;
    outColumn: string;
}

/** Join definition with tie kind and join filters. */
export type Join = {
    tableHead: TableHead;
    alias: string;
    filterList: Array<Filter>;
    ties: JoinTies;
}

/**
 * Join semantics: Inner, Left, Right, Full, or Cross.
 */
export enum JoinTies {
    Inner = "Inner",
    Left = "Left",
    Right = "Right",
    Full = "Full",
    Cross = "Cross"
}

/** Predicate used by select, join, update, delete, and permission operations. */
export type Filter = {
    seems?: FilterSeems;
    likes?: FilterLikes;
    valued?: Valued;
    linked?: Linked;
    ties?: FilterTies;
}

/**
 * Existence/equality-style predicate: `Is` or `IsNot`; interpretation follows the Qinpel database implementation.
 */
export enum FilterSeems {
    Is = "Is",
    IsNot = "IsNot"
}

/**
 * Comparison operators for ordered or textual data, including equality, bounds, prefixes, suffixes, and containment.
 */
export enum FilterLikes {
    Equals = "Equals",
    Bigger = "Bigger",
    Lesser = "Lesser",
    BiggerOrEquals = "BiggerOrEquals",
    LesserOrEquals = "LesserOrEquals",
    StartsWith = "StartsWith",
    EndsWith = "EndsWith",
    Contains = "Contains"
}

/**
 * Boolean connector for combining filter nodes: `And` or `Or`.
 */
export enum FilterTies {
    And = "And",
    Or = "Or"
}

/**
 * Join/link reference naming a field `name` and the field it depends upon (`upon`).
 */
export type Linked = {
    name: string;
    upon: string;
}

/**
 * One result-column sort instruction: `name` identifies the column and `desc` selects descending rather than ascending order.
 */
export type Order = {
    name: string;
    desc: boolean;
}

/**
 * Registry target identifying a catalog/base and table head to create, modify, inspect, or restrict.
 */
export type Registry = {
    base: string;
    tableHead: TableHead;
}

/**
 * Permission strain expression containing separate restrict, modify, and include clauses.
 */
export type Strain = {
    restrict: string;
    modify: string;
    include: string;
}

/**
 * Array shorthand for multiple table heads used by batch or catalog operations.
 */
export type Heads = Array<TableHead>;

/**
 * Qualified table identity: optional catalog/schema, required name, and optional SQL-style alias.
 */
export type TableHead = {
    catalog?: string;
    schema?: string;
    name: string;
    alias?: string;
}

/**
 * Generated-ID lookup configuration naming the target column and a value predicate used to identify the inserted row.
 */
export type ToGetID = {
    name: string;
    filter: Valued;
}

/**
 * Named character-set or character-data configuration pairing a name with its `chars` content.
 */
export type NamedChars = {
    name: string;
    chars: string;
}

/**
 * Named value payload whose optional `Nature` fixes the wire conversion/type and whose `data` carries the JavaScript value.
 */
export type Valued = {
    name: string;
    type?: Nature;
    data: any;
}

/**
 * Named typed field/column projection; `Nature` defines conversion and optional `alias` defines the result name.
 */
export type Typed = {
    name: string;
    type: Nature;
    alias?: string;
}

/** Database and conversion value types shared across Qinpel. */
export enum Nature {
    Bool = "Bool",
    Bit = "Bit",
    Byte = "Byte",
    Tiny = "Tiny",
    Small = "Small",
    Int = "Int",
    Long = "Long",
    BigInt = "BigInt",
    Serial = "Serial",
    BigSerial = "BigSerial",
    Float = "Float",
    Real = "Real",
    Double = "Double",
    Numeric = "Numeric",
    BigNumeric = "BigNumeric",
    Char = "Char",
    Chars = "Chars",
    Date = "Date",
    Time = "Time",
    DateTime = "DateTime",
    ZoneTime = "ZoneTime",
    Timestamp = "Timestamp",
    Bytes = "Bytes",
    Blob = "Blob",
    Text = "Text",
    Object = "Object"
}

/** Server runtime, security, and service configuration. */
export type Setup = {
    serverName?: string;
    serverLang?: string;
    serverHost?: string;
    serverPort?: number;
    serverFolder?: string;
    servesPub?: boolean;
    servesApp?: boolean;
    servesDir?: boolean;
    servesCmd?: boolean;
    servesBas?: boolean;
    servesReg?: boolean;
    servesGiz?: boolean;

    configMap?: Map<string, string>;
    redirectMap?: Map<string, string>;

    threadsMin?: number;
    threadsMax?: number;
    threadsIdleTimeout?: number;
    cleanInterval?: number;
    tokenValidity?: number;
}

/** Configured database pools and connections. */
export type Bases = Array<BasedWays>;

/**
 * One database pool definition combining JDBC/link connection settings and minimum/maximum pool limits.
 */
export type BasedWays = {
    dataJdbc: BasedJdbc;
    dataLink: BasedLink;
    poolMinIdle: number;
    poolMaxIdle: number;
    poolMaxTotal: number;
}

/**
 * Direct JDBC connection identity with URL and credentials.
 */
export type BasedJdbc = {
    name: string;
    url: string;
    user: string;
    pass: string;
}

/**
 * Named database link for a supported `Based` implementation, including host, port, database name, and credentials.
 */
export type BasedLink = {
    name: string;
    base: Based;
    path: string;
    port: number;
    data: string;
    user: string;
    pass: string;
}

/** Supported database implementations and connection modes. */
export enum Based {
    SQLiteMemory = "SQLiteMemory",
    SQLiteLocal = "SQLiteLocal",
    HSQLDBMemory = "HSQLDBMemory",
    HSQLDBLocal = "HSQLDBLocal",
    HSQLDBClient = "HSQLDBClient",
    DerbyInner = "DerbyInner",
    DerbyClient = "DerbyClient",
    FirebirdLocal = "FirebirdLocal",
    FirebirdInner = "FirebirdInner",
    FirebirdClient = "FirebirdClient",
    MySQLClient = "MySQLClient",
    PostgreClient = "PostgreClient"
}

/** Configured server users. */
export type Users = Array<User>;

/** User identity, home, language, and permissions. */
export type User = {
    name: string;
    pass: string;
    home: string;
    lang: string;
    master: boolean;
    allowList: Array<Allow>;
    configMap: Map<string, string>;
    group: string;
}

/** Configured server groups. */
export type Groups = Array<Group>;

/**
 * Server group definition containing home, language, master status, permissions, and configuration inherited or applied to members.
 */
export type Group = {
    name: string;
    home: string;
    lang: string;
    master: boolean;
    allowList: Array<Allow>;
    configMap: Map<string, string>;
}

/** Aggregate permissions across applications and server capabilities. */
export type Allow = {
    allowApp: AllowApp;
    allowDir: AllowDir;
    allowCmd: AllowCmd;
    allowBas: AllowBas;
    allowReg: AllowReg;
    allowGiz: AllowGiz;
}

/**
 * Application-level permission naming the application `name`.
 */
export type AllowApp = {
    name: string;
}

/**
 * Filesystem permission naming a `path` and whether mutation is permitted.
 */
export type AllowDir = {
    path: string;
    mutate: boolean;
}

/**
 * Command permission naming a command and limiting its allowed argument list.
 */
export type AllowCmd = {
    name: string;
    argList: Array<string>;
}

/**
 * Database permission naming a catalog/base and whether mutation is permitted.
 */
export type AllowBas = {
    name: string;
    mutate: boolean;
}

/**
 * Registry permission with table target and separate insert/select/update/delete flags plus strain expressions.
 */
export type AllowReg = {
    registry: Registry;
    all: boolean;
    insert: boolean;
    select: boolean;
    update: boolean;
    delete: boolean;
    strain: Strain;
}

/**
 * Giz permission granting access to a specifically named filesystem `path`.
 */
export type AllowGiz = {
    path: string;
}
