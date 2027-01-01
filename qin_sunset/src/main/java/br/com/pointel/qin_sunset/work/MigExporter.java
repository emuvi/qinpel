package br.com.pointel.qin_sunset.work;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.sql.Connection;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.TreeSet;

import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.swap.MigAppliedInfo;
import br.com.pointel.qin_sunset.swap.MigDefinitionInfo;
import br.com.pointel.qin_sunset.swap.MigExportDefinitionMeta;
import br.com.pointel.qin_sunset.swap.MigExportFileInfo;
import br.com.pointel.qin_sunset.swap.MigExportManifest;
import br.com.pointel.qin_sunset.swap.MigExportRes;
import br.com.pointel.qin_sunset.swap.MigExportRun;
import br.com.pointel.qin_sunset.swap.MigExportState;
import br.com.pointel.qin_sunset.swap.MigLogEntry;
import br.com.pointel.wiz_jarch.data.BasedWays;
import br.com.pointel.wiz_jarch.mage.WizData;

/** Exports migration definitions, state, history, and a manifest to a folder. */
public class MigExporter {

    public static final String MANIFEST_FILE_NAME = "manifest.json";
    public static final String STATE_FILE_NAME = "state.json";
    public static final String DEFINITIONS_DIR = "definitions";
    public static final String HISTORY_DIR = "history";
    public static final String HISTORY_LOG_FILE = "history/log.jsonl";
    public static final String HISTORY_RUNS_DIR = "history/runs";

    private MigExporter() {
    }

    /**
     * Exports a configured base using a connection acquired and closed here.
     *
     * @param wayToRun server runtime
     * @param base configured base name
     * @param targetDir output directory
     * @return export details and file changes
     * @throws MigException if validation or export fails
     */
    public static MigExportRes export(WayToRun wayToRun, String base, Path targetDir) throws MigException {
        var basedWays = MigEngine.resolveBase(wayToRun, base);
        if (targetDir == null) {
            throw new MigException(400, "INVALID_REQUEST", "Target folder must not be empty", base);
        }
        try (var conn = wayToRun.stores.getLink(base)) {
            conn.setAutoCommit(true);
            return export(basedWays, conn, targetDir);
        } catch (MigException e) {
            throw e;
        } catch (Exception e) {
            throw new MigException(500, "EXPORT_FAILED",
                    "Failed to export migrations for base '" + base + "': " + e.getMessage(), base);
        }
    }

    /**
     * Exports only if migration tables are initialized; leaves the connection open.
     *
     * @param basedWays base configuration
     * @param conn open JDBC connection
     * @param targetDir output directory
     * @return export result, or null if migrations are not initialized
     * @throws MigException if checking or exporting fails
     */
    public static MigExportRes exportIfInitialized(BasedWays basedWays, Connection conn, Path targetDir)
            throws MigException {
        String baseName = basedWays != null ? basedWays.getName() : null;
        if (baseName == null || baseName.isBlank()) {
            throw new MigException(400, "MISSING_BASE", "You must provide a base name");
        }
        if (conn == null) {
            throw new MigException(400, "INVALID_REQUEST", "Database connection must not be null", baseName);
        }
        try {
            var dialect = MigDialect.detect(basedWays, conn);
            if (!MigEngine.isInitialized(conn, dialect)) {
                return null;
            }
        } catch (Exception e) {
            throw new MigException(500, "EXPORT_FAILED",
                    "Failed to check migration schema for base '" + baseName + "': " + e.getMessage(), baseName);
        }
        return export(basedWays, conn, targetDir);
    }

    /**
     * Exports using a caller-owned connection, which remains open.
     *
     * @param basedWays base configuration
     * @param conn open JDBC connection
     * @param targetDir output directory
     * @return export details and file changes
     * @throws MigException if validation or export fails
     */
    public static MigExportRes export(BasedWays basedWays, Connection conn, Path targetDir) throws MigException {
        String baseName = basedWays != null ? basedWays.getName() : null;
        if (baseName == null || baseName.isBlank()) {
            throw new MigException(400, "MISSING_BASE", "You must provide a base name");
        }
        if (conn == null) {
            throw new MigException(400, "INVALID_REQUEST", "Database connection must not be null", baseName);
        }
        if (targetDir == null) {
            throw new MigException(400, "INVALID_REQUEST", "Target folder must not be empty", baseName);
        }

        var normalizedDir = targetDir.toAbsolutePath().normalize();
        if (Files.exists(normalizedDir) && !Files.isDirectory(normalizedDir)) {
            throw new MigException(400, "INVALID_REQUEST",
                    "Target path exists and is not a directory: " + normalizedDir, baseName);
        }

        try {
            var dialect = MigDialect.detect(basedWays, conn);
            MigEngine.requireInitialized(conn, dialect, baseName);

            var meta = conn.getMetaData();
            String productName = safeMeta(() -> meta.getDatabaseProductName());
            String productVersion = safeMeta(() -> meta.getDatabaseProductVersion());
            String driverName = safeMeta(() -> meta.getDriverName());
            String driverVersion = safeMeta(() -> meta.getDriverVersion());
            String exportedAt = Instant.now().toString();

            var definitions = MigEngine.loadAllDefinitions(conn, true);
            var stateRows = MigEngine.loadAllState(conn);
            var logEntries = MigEngine.loadAllLogs(conn);
            var lock = MigLockManager.readActiveLock(conn, MigLockManager.nowUtc());

            var stateByVersion = new LinkedHashMap<String, MigAppliedInfo>();
            var applied = new ArrayList<MigAppliedInfo>();
            var dirty = new ArrayList<MigAppliedInfo>();
            for (var st : stateRows) {
                stateByVersion.put(st.version, st);
                if ("DIRTY".equalsIgnoreCase(st.status)) {
                    dirty.add(st);
                } else {
                    applied.add(st);
                }
            }

            var pending = new ArrayList<MigDefinitionInfo>();
            for (var def : definitions) {
                if (!stateByVersion.containsKey(def.version)) {
                    var summary = def.clone();
                    summary.upSql = null;
                    summary.downSql = null;
                    pending.add(summary);
                }
            }

            String currentVersion = applied.isEmpty() ? null : applied.get(applied.size() - 1).version;
            String overallState;
            if (!dirty.isEmpty()) {
                overallState = "DIRTY";
            } else if (lock != null && !Boolean.TRUE.equals(lock.expired)) {
                overallState = "LOCKED";
            } else {
                overallState = "HEALTHY";
            }

            var plannedFiles = new ArrayList<PlannedFile>();

            // 1. state.json
            var exportState = new MigExportState();
            exportState.base = baseName;
            exportState.dialect = dialect.name();
            exportState.state = overallState;
            exportState.currentVersion = currentVersion;
            exportState.appliedCount = applied.size();
            exportState.pendingCount = pending.size();
            exportState.dirtyCount = dirty.size();
            exportState.applied = applied;
            exportState.dirty = dirty;
            exportState.pending = pending;
            exportState.lock = lock;
            plannedFiles.add(new PlannedFile(
                    "STATE", null, null, null,
                    STATE_FILE_NAME,
                    WizData.toJsonPretty(exportState) + "\n"));

            // 2. definitions/<version>__<name>/{meta.json, up.sql, down.sql?}
            var defDirNames = assignDefinitionFolders(definitions);
            for (int i = 0; i < definitions.size(); i++) {
                var def = definitions.get(i);
                var defDirRel = DEFINITIONS_DIR + "/" + defDirNames.get(i);
                var upRel = defDirRel + "/up.sql";
                boolean hasDown = def.downSql != null && !def.downSql.isBlank();
                var downRel = hasDown ? (defDirRel + "/down.sql") : null;
                var metaRel = defDirRel + "/meta.json";

                var upRisks = MigRiskAnalyzer.analyze(def.upSql);
                var downRisks = hasDown ? MigRiskAnalyzer.analyze(def.downSql) : List.<String>of();
                var risks = new ArrayList<>(new LinkedHashSet<String>() {{
                    addAll(upRisks);
                    addAll(downRisks);
                }});

                var defMeta = new MigExportDefinitionMeta();
                defMeta.version = def.version;
                defMeta.name = def.name;
                defMeta.description = def.description;
                defMeta.author = def.author;
                defMeta.transactional = def.transactional;
                defMeta.reversible = def.reversible;
                defMeta.destructiveUp = def.destructiveUp;
                defMeta.destructiveDown = def.destructiveDown;
                defMeta.upChecksum = def.upChecksum;
                defMeta.downChecksum = def.downChecksum;
                defMeta.registeredBy = def.registeredBy;
                defMeta.registeredAt = def.registeredAt;
                defMeta.detectedRisks = risks;
                defMeta.upFile = upRel;
                defMeta.downFile = downRel;
                defMeta.appliedState = stateByVersion.get(def.version);

                plannedFiles.add(new PlannedFile(
                        "DEFINITION_META", def.version, def.name, null,
                        metaRel,
                        WizData.toJsonPretty(defMeta) + "\n"));
                plannedFiles.add(new PlannedFile(
                        "DEFINITION_UP", def.version, def.name, null,
                        upRel,
                        renderDefinitionSql(baseName, dialect, def, "UP", def.upSql, def.upChecksum)));
                if (hasDown) {
                    plannedFiles.add(new PlannedFile(
                            "DEFINITION_DOWN", def.version, def.name, null,
                            downRel,
                            renderDefinitionSql(baseName, dialect, def, "DOWN", def.downSql, def.downChecksum)));
                }
            }

            // 3. history/log.jsonl
            var jsonl = new StringBuilder();
            for (var entry : logEntries) {
                jsonl.append(entry.toString()).append('\n');
            }
            plannedFiles.add(new PlannedFile(
                    "HISTORY_LOG", null, null, null,
                    HISTORY_LOG_FILE,
                    jsonl.toString()));

            // 4. history/runs/<0001>_<compactTs>_<direction>_<shortRun>.json
            var groupedRuns = new LinkedHashMap<String, List<MigLogEntry>>();
            for (var entry : logEntries) {
                var runIdKey = (entry.runId != null && !entry.runId.isBlank()) ? entry.runId : "unknown";
                groupedRuns.computeIfAbsent(runIdKey, k -> new ArrayList<>()).add(entry);
            }
            var usedRunPaths = new HashSet<String>();
            int runNumber = 0;
            for (var runEntry : groupedRuns.entrySet()) {
                runNumber++;
                var runId = runEntry.getKey();
                var entries = runEntry.getValue();
                var runObj = buildExportRun(runNumber, runId, entries);
                var runFileRel = assignRunFilePath(runObj, usedRunPaths);
                plannedFiles.add(new PlannedFile(
                        "HISTORY_RUN", null, null, runId,
                        runFileRel,
                        WizData.toJsonPretty(runObj) + "\n"));
            }

            Files.createDirectories(normalizedDir);

            var previouslyManaged = collectPreviouslyManagedPaths(normalizedDir);
            var newRelativePaths = new LinkedHashSet<String>();
            var createdFiles = new ArrayList<String>();
            var updatedFiles = new ArrayList<String>();
            var unchangedFiles = new ArrayList<String>();
            var removedFiles = new ArrayList<String>();
            var manifestFiles = new ArrayList<MigExportFileInfo>();

            for (var planned : plannedFiles) {
                newRelativePaths.add(planned.relativePath());
                var filePath = normalizedDir.resolve(planned.relativePath()).normalize();
                if (!filePath.startsWith(normalizedDir)) {
                    throw new IOException("Refusing to write outside target directory: " + planned.relativePath());
                }
                byte[] newBytes = planned.content().getBytes(StandardCharsets.UTF_8);
                String checksum = sha256(newBytes);

                if (!Files.exists(filePath)) {
                    writeBytesAtomically(filePath, newBytes);
                    createdFiles.add(planned.relativePath());
                } else {
                    byte[] existingBytes = Files.readAllBytes(filePath);
                    if (!Arrays.equals(existingBytes, newBytes)) {
                        writeBytesAtomically(filePath, newBytes);
                        updatedFiles.add(planned.relativePath());
                    } else {
                        unchangedFiles.add(planned.relativePath());
                    }
                }

                manifestFiles.add(new MigExportFileInfo(
                        planned.kind(),
                        planned.version(),
                        planned.name(),
                        planned.runId(),
                        planned.relativePath(),
                        checksum));
            }

            // Delete stale managed files
            var stale = new TreeSet<String>();
            for (var oldRel : previouslyManaged) {
                if (!newRelativePaths.contains(oldRel)) {
                    stale.add(oldRel);
                }
            }
            for (var oldRel : stale) {
                var oldFile = normalizedDir.resolve(oldRel).normalize();
                if (oldFile.startsWith(normalizedDir) && Files.isRegularFile(oldFile)) {
                    Files.deleteIfExists(oldFile);
                    removedFiles.add(oldRel);
                }
            }

            pruneEmptyDirs(normalizedDir.resolve(DEFINITIONS_DIR));
            pruneEmptyDirs(normalizedDir.resolve(HISTORY_DIR));

            var manifest = new MigExportManifest();
            manifest.formatVersion = 1;
            manifest.base = baseName;
            manifest.dialect = dialect.name();
            manifest.databaseProductName = productName;
            manifest.databaseProductVersion = productVersion;
            manifest.driverName = driverName;
            manifest.driverVersion = driverVersion;
            manifest.exportedAt = exportedAt;
            manifest.state = overallState;
            manifest.currentVersion = currentVersion;
            manifest.definitionsCount = definitions.size();
            manifest.appliedCount = applied.size();
            manifest.pendingCount = pending.size();
            manifest.dirtyCount = dirty.size();
            manifest.logCount = logEntries.size();
            manifest.runsCount = runNumber;
            manifest.hasActiveLock = lock != null && !Boolean.TRUE.equals(lock.expired);
            manifest.files = new ArrayList<>(manifestFiles);

            var manifestPath = normalizedDir.resolve(MANIFEST_FILE_NAME);
            writeBytesAtomically(manifestPath, (WizData.toJsonPretty(manifest) + "\n").getBytes(StandardCharsets.UTF_8));

            var res = new MigExportRes();
            res.base = baseName;
            res.dialect = dialect.name();
            res.databaseProductName = productName;
            res.databaseProductVersion = productVersion;
            res.driverName = driverName;
            res.driverVersion = driverVersion;
            res.targetDir = normalizedDir.toString();
            res.manifestFile = manifestPath.toString();
            res.exportedAt = exportedAt;
            res.state = overallState;
            res.currentVersion = currentVersion;
            res.definitionsCount = definitions.size();
            res.appliedCount = applied.size();
            res.pendingCount = pending.size();
            res.dirtyCount = dirty.size();
            res.logCount = logEntries.size();
            res.runsCount = runNumber;
            res.createdFiles = createdFiles;
            res.updatedFiles = updatedFiles;
            res.unchangedFiles = unchangedFiles;
            res.removedFiles = removedFiles;
            res.files = manifestFiles;
            return res;
        } catch (MigException e) {
            throw e;
        } catch (Exception e) {
            throw new MigException(500, "EXPORT_FAILED",
                    "Failed to export migrations for base '" + baseName + "': " + e.getMessage(), baseName);
        }
    }

    private record PlannedFile(
            String kind,
            String version,
            String name,
            String runId,
            String relativePath,
            String content) {
    }

    private static List<String> assignDefinitionFolders(List<MigDefinitionInfo> definitions) {
        var baseNames = new ArrayList<String>(definitions.size());
        var counts = new LinkedHashMap<String, Integer>();
        for (var def : definitions) {
            var folder = BasStructureExporter.sanitizeFileName(def.version)
                    + "__"
                    + BasStructureExporter.sanitizeFileName(def.name);
            baseNames.add(folder);
            counts.merge(folder.toLowerCase(Locale.ROOT), 1, Integer::sum);
        }
        var usedLower = new HashSet<String>();
        var result = new ArrayList<String>(definitions.size());
        for (int i = 0; i < definitions.size(); i++) {
            var def = definitions.get(i);
            var folder = baseNames.get(i);
            if (counts.getOrDefault(folder.toLowerCase(Locale.ROOT), 0) > 1) {
                var hashInput = (def.version == null ? "" : def.version) + "|" + (def.name == null ? "" : def.name);
                folder = folder + "_" + sha256(hashInput.getBytes(StandardCharsets.UTF_8)).substring(0, 8);
            }
            var candidate = folder;
            int counter = 2;
            while (!usedLower.add(candidate.toLowerCase(Locale.ROOT))) {
                candidate = folder + "_" + counter;
                counter++;
            }
            result.add(candidate);
        }
        return result;
    }

    private static String renderDefinitionSql(
            String baseName,
            MigDialect dialect,
            MigDefinitionInfo def,
            String direction,
            String sql,
            String checksum) {
        var sb = new StringBuilder();
        sb.append("-- Base: ").append(baseName).append('\n');
        sb.append("-- Dialect: ").append(dialect.name()).append('\n');
        sb.append("-- Version: ").append(def.version).append('\n');
        sb.append("-- Name: ").append(def.name).append('\n');
        sb.append("-- Direction: ").append(direction).append('\n');
        if ("UP".equals(direction)) {
            if (def.author != null && !def.author.isBlank()) {
                sb.append("-- Author: ").append(def.author).append('\n');
            }
            sb.append("-- Transactional: ").append(Boolean.TRUE.equals(def.transactional)).append('\n');
        } else {
            sb.append("-- Reversible: ").append(Boolean.TRUE.equals(def.reversible)).append('\n');
        }
        if (checksum != null && !checksum.isBlank()) {
            sb.append("-- Checksum: ").append(checksum).append('\n');
        }
        sb.append('\n');
        var normalized = (sql != null ? sql : "").replace("\r\n", "\n").replace("\r", "\n").trim();
        sb.append(normalized);
        sb.append('\n');
        return sb.toString();
    }

    private static MigExportRun buildExportRun(int runNumber, String runId, List<MigLogEntry> entries) {
        var run = new MigExportRun();
        run.runNumber = runNumber;
        run.runId = runId;
        run.entries = new ArrayList<>(entries);
        run.entryCount = entries.size();

        var first = entries.get(0);
        var last = entries.get(entries.size() - 1);
        run.direction = first.direction != null ? first.direction : "UNKNOWN";
        run.executedBy = first.executedBy;
        run.startedAt = first.executedAt;
        run.finishedAt = last.executedAt;

        boolean hasFailed = false;
        boolean hasRolledBack = false;
        int totalMs = 0;
        var versions = new LinkedHashSet<String>();
        String reason = null;
        for (var entry : entries) {
            if ("FAILED".equalsIgnoreCase(entry.status)) {
                hasFailed = true;
            } else if ("ROLLED_BACK".equalsIgnoreCase(entry.status)) {
                hasRolledBack = true;
            }
            if (entry.executionMs != null) {
                totalMs += entry.executionMs;
            }
            if (entry.version != null && !entry.version.isBlank()) {
                versions.add(entry.version);
            }
            if (reason == null && entry.reason != null && !entry.reason.isBlank()) {
                reason = entry.reason;
            }
        }
        run.status = hasFailed ? "FAILED" : (hasRolledBack ? "ROLLED_BACK" : "SUCCESS");
        run.totalExecutionMs = totalMs;
        run.versions = new ArrayList<>(versions);
        run.reason = reason;
        return run;
    }

    private static String assignRunFilePath(MigExportRun run, Set<String> usedLower) {
        var digits = run.startedAt != null ? run.startedAt.replaceAll("[^0-9]", "") : "";
        var compactTs = digits.length() >= 14 ? digits.substring(0, 14) : (digits.isEmpty() ? "00000000000000" : digits);
        var dirPart = BasStructureExporter.sanitizeFileName(run.direction != null ? run.direction.toUpperCase(Locale.ROOT) : "RUN");
        var sanitizedRunId = BasStructureExporter.sanitizeFileName(run.runId);
        var shortRun = sanitizedRunId.length() > 8 ? sanitizedRunId.substring(0, 8) : sanitizedRunId;
        var stem = String.format("%04d_%s_%s_%s", run.runNumber, compactTs, dirPart, shortRun);
        var rel = HISTORY_RUNS_DIR + "/" + stem + ".json";
        int counter = 2;
        while (!usedLower.add(rel.toLowerCase(Locale.ROOT))) {
            rel = HISTORY_RUNS_DIR + "/" + stem + "_" + counter + ".json";
            counter++;
        }
        return rel;
    }

    private static Set<String> collectPreviouslyManagedPaths(Path targetDir) throws IOException {
        var managed = new LinkedHashSet<String>();
        var manifestPath = targetDir.resolve(MANIFEST_FILE_NAME);
        if (Files.isRegularFile(manifestPath)) {
            try {
                var raw = Files.readString(manifestPath, StandardCharsets.UTF_8);
                var prev = MigExportManifest.fromChars(raw);
                if (prev != null && prev.files != null) {
                    for (var file : prev.files) {
                        if (file != null && file.relativePath != null && !file.relativePath.isBlank()) {
                            managed.add(file.relativePath.replace('\\', '/'));
                        }
                    }
                }
            } catch (Exception ignore) {
                // Corrupt manifest should not block a clean re-export
            }
        }
        if (Files.isRegularFile(targetDir.resolve(STATE_FILE_NAME))) {
            managed.add(STATE_FILE_NAME);
        }
        scanManagedTree(targetDir, targetDir.resolve(DEFINITIONS_DIR), Set.of(".json", ".sql"), managed);
        scanManagedTree(targetDir, targetDir.resolve(HISTORY_DIR), Set.of(".json", ".jsonl"), managed);
        return managed;
    }

    private static void scanManagedTree(Path rootDir, Path subDir, Set<String> extensions, Set<String> managed)
            throws IOException {
        if (!Files.isDirectory(subDir)) {
            return;
        }
        try (var stream = Files.walk(subDir)) {
            stream.filter(Files::isRegularFile).forEach(p -> {
                var nameLower = p.getFileName().toString().toLowerCase(Locale.ROOT);
                for (var ext : extensions) {
                    if (nameLower.endsWith(ext)) {
                        managed.add(rootDir.relativize(p).toString().replace('\\', '/'));
                        break;
                    }
                }
            });
        }
    }

    private static void pruneEmptyDirs(Path startDir) throws IOException {
        if (!Files.isDirectory(startDir)) {
            return;
        }
        List<Path> dirs;
        try (var stream = Files.walk(startDir)) {
            dirs = stream.filter(Files::isDirectory)
                    .sorted(Comparator.reverseOrder())
                    .toList();
        }
        for (var dir : dirs) {
            try (var listing = Files.list(dir)) {
                if (listing.findAny().isEmpty()) {
                    Files.deleteIfExists(dir);
                }
            }
        }
    }

    private static void writeBytesAtomically(Path targetPath, byte[] bytes) throws IOException {
        var parentDir = targetPath.getParent();
        if (parentDir != null) {
            Files.createDirectories(parentDir);
        }
        var prefix = targetPath.getFileName().toString() + ".";
        var tempFile = parentDir != null
                ? Files.createTempFile(parentDir, prefix, ".tmp")
                : Files.createTempFile(prefix, ".tmp");
        try {
            Files.write(tempFile, bytes);
            try {
                Files.move(tempFile, targetPath, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
            } catch (AtomicMoveNotSupportedException e) {
                Files.move(tempFile, targetPath, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException | RuntimeException e) {
            try {
                Files.deleteIfExists(tempFile);
            } catch (IOException ignored) {
            }
            throw e;
        }
    }

    private static String sha256(byte[] bytes) {
        try {
            var digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(bytes);
            var hex = new StringBuilder(hash.length * 2);
            for (byte b : hash) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm not available", e);
        }
    }

    @FunctionalInterface
    private interface MetaSupplier {
        String get() throws Exception;
    }

    private static String safeMeta(MetaSupplier supplier) {
        try {
            return supplier.get();
        } catch (Throwable ignore) {
            return null;
        }
    }

}
