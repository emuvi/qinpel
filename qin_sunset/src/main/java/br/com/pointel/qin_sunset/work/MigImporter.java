package br.com.pointel.qin_sunset.work;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import com.google.gson.JsonParseException;

import br.com.pointel.qin_sunset.core.Authed;
import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.swap.MigExportDefinitionMeta;
import br.com.pointel.qin_sunset.swap.MigImportItemInfo;
import br.com.pointel.qin_sunset.swap.MigImportRes;
import br.com.pointel.qin_sunset.swap.MigRegisterReq;

/**
 * Reads migration definitions from a folder, validates them, and registers them
 * with the migration engine. Registration may modify the destination database.
 */
public class MigImporter {

    private static final Set<String> HEADER_KEYS = Set.of(
            "Base", "Dialect", "Version", "Name", "Direction",
            "Author", "Transactional", "Reversible", "Checksum");

    private MigImporter() {
    }

    /**
     * Imports definitions with a new migration engine.
     *
     * @param wayToRun server runtime
     * @param authed authenticated actor
     * @param base destination base name
     * @param sourceDir folder containing migration definitions
     * @param verifyChecksums whether to validate provided checksums
     * @return import counts and per-definition results
     * @throws Exception if validation or registration fails
     */
    public static MigImportRes importFromFolder(
            WayToRun wayToRun,
            Authed authed,
            String base,
            Path sourceDir,
            boolean verifyChecksums) throws Exception {
        return importFromFolder(wayToRun, authed, new MigEngine(), base, sourceDir, verifyChecksums);
    }

    /**
     * Imports definitions using the supplied migration engine.
     * All definitions are parsed and validated before registration starts.
     *
     * @param wayToRun server runtime
     * @param authed authenticated actor
     * @param engine engine used for registration
     * @param base destination base name
     * @param sourceDir folder containing migration definitions
     * @param verifyChecksums whether to validate provided checksums
     * @return import counts and per-definition results
     * @throws Exception if validation or registration fails
     */
    public static MigImportRes importFromFolder(
            WayToRun wayToRun,
            Authed authed,
            MigEngine engine,
            String base,
            Path sourceDir,
            boolean verifyChecksums) throws Exception {
        var basedWays = MigEngine.resolveBase(wayToRun, base);
        if (sourceDir == null) {
            throw new MigException(400, "INVALID_REQUEST", "Source folder must not be empty", base);
        }
        var normalizedDir = sourceDir.toAbsolutePath().normalize();
        if (!Files.exists(normalizedDir)) {
            throw new MigException(404, "FOLDER_NOT_FOUND",
                    "Source folder does not exist: " + normalizedDir, base);
        }
        if (!Files.isDirectory(normalizedDir)) {
            throw new MigException(400, "INVALID_REQUEST",
                    "Source path exists and is not a directory: " + normalizedDir, base);
        }

        MigDialect dialect;
        try (var conn = wayToRun.stores.getLink(base)) {
            conn.setAutoCommit(true);
            dialect = MigDialect.detect(basedWays, conn);
            MigEngine.requireInitialized(conn, dialect, base);
        }

        var defFolders = discoverDefinitionFolders(normalizedDir, base);
        if (defFolders.isEmpty()) {
            throw new MigException(400, "NO_MIGRATIONS_FOUND",
                    "No migration folders found in: " + normalizedDir, base);
        }

        // Parse and validate ALL definitions before registering any
        var parsedList = new ArrayList<ParsedMigration>(defFolders.size());
        var seenVersions = new LinkedHashSet<String>();
        for (var defDir : defFolders) {
            var parsed = parseDefinitionFolder(base, defDir, verifyChecksums);
            if (!seenVersions.add(parsed.req.version)) {
                throw new MigException(400, "DUPLICATE_VERSION",
                        "Duplicate migration version '" + parsed.req.version + "' found in import folder",
                        base);
            }
            parsedList.add(parsed);
        }

        parsedList.sort(Comparator.comparing(p -> p.req.version));

        var items = new ArrayList<MigImportItemInfo>(parsedList.size());
        int importedCount = 0;
        int alreadyExistedCount = 0;

        for (var parsed : parsedList) {
            var info = engine.register(wayToRun, authed, parsed.req);
            var item = new MigImportItemInfo();
            item.version = info.version;
            item.name = info.name;
            item.sourcePath = parsed.sourcePath.toString();
            if (Boolean.TRUE.equals(info.alreadyExisted)) {
                item.status = "ALREADY_EXISTED";
                alreadyExistedCount++;
            } else {
                item.status = "IMPORTED";
                importedCount++;
            }
            item.upChecksum = info.upChecksum;
            item.downChecksum = info.downChecksum;
            item.reversible = info.reversible;
            item.destructiveUp = info.destructiveUp;
            item.destructiveDown = info.destructiveDown;
            item.detectedRisks = info.detectedRisks != null ? new ArrayList<>(info.detectedRisks) : new ArrayList<>();
            items.add(item);
        }

        var res = new MigImportRes();
        res.base = base;
        res.dialect = dialect.name();
        res.sourceDir = normalizedDir.toString();
        res.totalFound = parsedList.size();
        res.importedCount = importedCount;
        res.alreadyExistedCount = alreadyExistedCount;
        res.items = items;
        return res;
    }

    private record ParsedMigration(Path sourcePath, MigRegisterReq req) {
    }

    private record StrippedSql(Map<String, String> headers, String body) {
    }

    private static List<Path> discoverDefinitionFolders(Path sourceDir, String base) throws MigException, IOException {
        // Case 3: single definition folder directly containing up.sql or meta.json
        if (Files.isRegularFile(sourceDir.resolve("up.sql")) || Files.isRegularFile(sourceDir.resolve("meta.json"))) {
            return List.of(sourceDir);
        }

        // Case 1: full MigExporter root folder containing definitions/
        var defsSubdir = sourceDir.resolve(MigExporter.DEFINITIONS_DIR);
        if (Files.isDirectory(defsSubdir)) {
            return listChildDirectories(defsSubdir);
        }

        // Case 2: a definitions/ folder directly containing <version>__<name>/ subdirectories
        var children = listChildDirectories(sourceDir);
        var result = new ArrayList<Path>();
        for (var child : children) {
            if (Files.isRegularFile(child.resolve("up.sql")) || Files.isRegularFile(child.resolve("meta.json"))) {
                result.add(child);
            }
        }
        return result;
    }

    private static List<Path> listChildDirectories(Path parent) throws IOException {
        try (var stream = Files.list(parent)) {
            return stream.filter(Files::isDirectory)
                    .sorted(Comparator.comparing(p -> p.getFileName().toString()))
                    .toList();
        }
    }

    private static ParsedMigration parseDefinitionFolder(String base, Path defDir, boolean verifyChecksums)
            throws MigException, IOException {
        MigExportDefinitionMeta meta = null;
        var metaPath = defDir.resolve("meta.json");
        if (Files.isRegularFile(metaPath)) {
            try {
                var rawMeta = Files.readString(metaPath, StandardCharsets.UTF_8);
                meta = MigExportDefinitionMeta.fromChars(rawMeta);
                if (meta == null) {
                    throw new MigException(400, "INVALID_JSON",
                            "Invalid meta.json in migration folder: " + defDir, base);
                }
            } catch (JsonParseException e) {
                throw new MigException(400, "INVALID_JSON",
                        "Failed to parse meta.json in " + defDir + ": " + e.getMessage(), base);
            }
        }

        var upPath = defDir.resolve("up.sql");
        if (!Files.isRegularFile(upPath)) {
            throw new MigException(400, "INVALID_IMPORT_FOLDER",
                    "Missing required up.sql in migration folder: " + defDir, base);
        }
        var rawUp = Files.readString(upPath, StandardCharsets.UTF_8);
        var strippedUp = stripExportHeader(rawUp);
        if (strippedUp.body().isBlank()) {
            throw new MigException(400, "INVALID_IMPORT_FOLDER",
                    "up.sql is empty in migration folder: " + defDir, base);
        }

        String upSql = resolveSqlMatchingChecksum(
                strippedUp.body(),
                meta != null ? meta.upChecksum : null,
                verifyChecksums,
                base,
                upPath);

        String downSql = null;
        var downPath = defDir.resolve("down.sql");
        if (Files.isRegularFile(downPath)) {
            var rawDown = Files.readString(downPath, StandardCharsets.UTF_8);
            var strippedDown = stripExportHeader(rawDown);
            if (!strippedDown.body().isBlank()) {
                downSql = resolveSqlMatchingChecksum(
                        strippedDown.body(),
                        meta != null ? meta.downChecksum : null,
                        verifyChecksums,
                        base,
                        downPath);
            }
        } else if (verifyChecksums && meta != null && meta.downChecksum != null && !meta.downChecksum.isBlank()) {
            throw new MigException(409, "CHECKSUM_MISMATCH",
                    "meta.json declares downChecksum but down.sql is missing in: " + defDir, base);
        }

        // Resolve version & name: meta.json -> header -> folder name <version>__<name>
        var folderName = defDir.getFileName() != null ? defDir.getFileName().toString() : "";
        String[] fromFolder = splitFolderName(folderName);

        String version = firstNonBlank(
                meta != null ? meta.version : null,
                strippedUp.headers().get("Version"),
                fromFolder[0]);
        String name = firstNonBlank(
                meta != null ? meta.name : null,
                strippedUp.headers().get("Name"),
                fromFolder[1]);

        if (version == null || version.isBlank()) {
            throw new MigException(400, "INVALID_IMPORT_FOLDER",
                    "Could not determine migration version for folder: " + defDir, base);
        }
        if (name == null || name.isBlank()) {
            throw new MigException(400, "INVALID_IMPORT_FOLDER",
                    "Could not determine migration name for folder: " + defDir, base);
        }

        var req = new MigRegisterReq();
        req.base = base;
        req.version = version.trim();
        req.name = name.trim();
        req.upSql = upSql;
        req.downSql = downSql;
        if (meta != null) {
            req.description = meta.description;
            req.author = meta.author;
            req.transactional = meta.transactional;
            req.reversible = meta.reversible;
            req.destructiveUp = meta.destructiveUp;
            req.destructiveDown = meta.destructiveDown;
        } else {
            var author = strippedUp.headers().get("Author");
            if (author != null && !author.isBlank()) {
                req.author = author.trim();
            }
            var tx = strippedUp.headers().get("Transactional");
            if (tx != null && !tx.isBlank()) {
                req.transactional = Boolean.parseBoolean(tx.trim());
            }
        }

        return new ParsedMigration(defDir, req);
    }

    private static String resolveSqlMatchingChecksum(
            String body,
            String expectedChecksum,
            boolean verifyChecksums,
            String base,
            Path filePath) throws MigException {
        var norm = MigSqlSplitter.normalizeSql(body);
        if (expectedChecksum == null || expectedChecksum.isBlank()) {
            return norm;
        }
        var expected = expectedChecksum.trim();
        var trimmed = norm.trim();
        var candidates = List.of(trimmed, norm, trimmed + "\n");
        for (var candidate : candidates) {
            if (expected.equalsIgnoreCase(MigSqlSplitter.sha256(candidate))) {
                return candidate;
            }
        }
        if (verifyChecksums) {
            var actual = MigSqlSplitter.sha256(trimmed);
            throw new MigException(
                    409,
                    "CHECKSUM_MISMATCH",
                    "Checksum mismatch for " + filePath.getFileName() + " in " + filePath.getParent()
                            + " (expected=" + expected + ", actual=" + actual + ")",
                    base);
        }
        return norm;
    }

    static StrippedSql stripExportHeader(String rawSql) {
        var norm = MigSqlSplitter.normalizeSql(rawSql);
        var lines = norm.split("\n", -1);
        var headers = new HashMap<String, String>();
        int idx = 0;
        while (idx < lines.length) {
            var line = lines[idx];
            if (line.startsWith("-- ")) {
                int colon = line.indexOf(':', 3);
                if (colon > 3) {
                    var key = line.substring(3, colon).trim();
                    if (HEADER_KEYS.contains(key)) {
                        headers.put(key, line.substring(colon + 1).trim());
                        idx++;
                        continue;
                    }
                }
            }
            break;
        }
        // Only strip when at least one known export header line was matched
        // AND it is followed by a blank separator line (matching MigExporter's format).
        if (!headers.isEmpty() && idx < lines.length && lines[idx].isBlank()) {
            idx++;
            var sb = new StringBuilder();
            for (int i = idx; i < lines.length; i++) {
                if (i > idx) {
                    sb.append('\n');
                }
                sb.append(lines[i]);
            }
            return new StrippedSql(headers, sb.toString());
        }
        return new StrippedSql(Map.of(), norm);
    }

    private static String[] splitFolderName(String folderName) {
        if (folderName == null || folderName.isBlank()) {
            return new String[] {null, null};
        }
        int sep = folderName.indexOf("__");
        if (sep > 0 && sep + 2 < folderName.length()) {
            return new String[] {
                    folderName.substring(0, sep).trim(),
                    folderName.substring(sep + 2).trim()
            };
        }
        return new String[] {null, null};
    }

    private static String firstNonBlank(String... values) {
        for (var v : values) {
            if (v != null && !v.isBlank()) {
                return v;
            }
        }
        return null;
    }

}
