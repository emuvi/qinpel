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
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Pattern;

import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.swap.BasStructureExportRes;
import br.com.pointel.qin_sunset.swap.BasStructureFileInfo;
import br.com.pointel.qin_sunset.swap.BasStructureManifest;
import br.com.pointel.wiz_jarch.data.BasedWays;
import br.com.pointel.wiz_jarch.mage.WizData;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Exports database structure and a manifest, updating managed files and
 * pruning previously managed files that no longer correspond to objects.
 */
public class BasStructureExporter {

    public static final String MANIFEST_FILE_NAME = "manifest.json";

    private static final Pattern UNSAFE_FILENAME_CHARS = Pattern.compile("[<>:\"/\\\\|?*\\x00-\\x1F]");
    private static final Set<String> WINDOWS_RESERVED_NAMES = Set.of(
            "CON", "PRN", "AUX", "NUL",
            "COM1", "COM2", "COM3", "COM4", "COM5", "COM6", "COM7", "COM8", "COM9",
            "LPT1", "LPT2", "LPT3", "LPT4", "LPT5", "LPT6", "LPT7", "LPT8", "LPT9");

    private BasStructureExporter() {
    }

    /**
     * Selects an extractor for a dialect, falling back to JDBC metadata.
     *
     * @param dialect database dialect, or null for the generic extractor
     * @return a new extractor
     */
    public static BasStructureExtractor extractorFor(MigDialect dialect) {
        if (dialect == null) {
            return new BasStructureGenericExtractor();
        }
        return switch (dialect) {
            case SQLITE -> new BasStructureSqliteExtractor();
            case HSQLDB -> new BasStructureHsqlExtractor();
            case DERBY -> new BasStructureDerbyExtractor();
            case POSTGRESQL -> new BasStructurePostgreExtractor();
            case MYSQL -> new BasStructureMySqlExtractor();
            case FIREBIRD -> new BasStructureFirebirdExtractor();
            case GENERIC -> new BasStructureGenericExtractor();
        };
    }

    /**
     * Exports a configured base using a connection acquired and closed here.
     *
     * @param wayToRun server runtime
     * @param base configured base name
     * @param targetDir output directory
     * @return export details and file changes
     * @throws BasException if validation or export fails
     */
    public static BasStructureExportRes export(WayToRun wayToRun, String base, Path targetDir) throws BasException {
        if (wayToRun == null) {
            throw new BasException(HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "SERVER_MISCONFIGURED",
                    "Server does not have a way to run");
        }
        if (base == null || base.isBlank()) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_REQUEST",
                    "Base name must not be empty");
        }
        if (targetDir == null) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_REQUEST",
                    "Target folder must not be empty", base);
        }
        BasedWays basedWays;
        synchronized (wayToRun.airWays.bases) {
            basedWays = wayToRun.airWays.bases.getFromName(base);
        }
        if (basedWays == null) {
            throw new BasException(HttpServletResponse.SC_NOT_FOUND, "BASE_NOT_FOUND",
                    "Base '" + base + "' not found", base);
        }
        try (var conn = wayToRun.stores.getLink(base)) {
            return export(basedWays, conn, targetDir);
        } catch (BasException e) {
            throw e;
        } catch (Exception e) {
            throw new BasException(HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "EXPORT_FAILED",
                    "Failed to export structure for base '" + base + "': " + e.getMessage(), base, e);
        }
    }

    /**
     * Exports using a caller-owned connection, which remains open.
     *
     * @param basedWays base configuration
     * @param conn open JDBC connection
     * @param targetDir output directory
     * @return export details and file changes
     * @throws BasException if validation or export fails
     */
    public static BasStructureExportRes export(BasedWays basedWays, Connection conn, Path targetDir) throws BasException {
        String baseName = basedWays != null ? basedWays.getName() : null;
        if (baseName == null || baseName.isBlank()) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_REQUEST",
                    "Base name must not be empty");
        }
        if (conn == null) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_REQUEST",
                    "Database connection must not be null", baseName);
        }
        if (targetDir == null) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_REQUEST",
                    "Target folder must not be empty", baseName);
        }

        var normalizedDir = targetDir.toAbsolutePath().normalize();
        if (Files.exists(normalizedDir) && !Files.isDirectory(normalizedDir)) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_REQUEST",
                    "Target path exists and is not a directory: " + normalizedDir, baseName);
        }

        try {
            var dialect = MigDialect.detect(basedWays, conn);
            var extractor = extractorFor(dialect);
            var supportedKindsSet = (extractor instanceof BasStructureMySqlExtractor mysqlExtractor)
                    ? mysqlExtractor.supportedKinds(conn)
                    : extractor.supportedKinds();

            var meta = conn.getMetaData();
            String productName = safeMeta(() -> meta.getDatabaseProductName());
            String productVersion = safeMeta(() -> meta.getDatabaseProductVersion());
            String driverName = safeMeta(() -> meta.getDriverName());
            String driverVersion = safeMeta(() -> meta.getDriverVersion());
            String exportedAt = Instant.now().toString();

            var extracted = new ArrayList<>(extractor.extract(conn));
            extracted.sort(BasStructureItem.DETERMINISTIC_ORDER);

            var plannedFiles = planFiles(baseName, dialect, extracted);

            Files.createDirectories(normalizedDir);

            var previouslyManaged = collectPreviouslyManagedPaths(normalizedDir);
            var newRelativePaths = new LinkedHashSet<String>();
            var createdFiles = new ArrayList<String>();
            var updatedFiles = new ArrayList<String>();
            var unchangedFiles = new ArrayList<String>();
            var removedFiles = new ArrayList<String>();
            var countsByKind = new LinkedHashMap<String, Integer>();
            var manifestItems = new ArrayList<BasStructureFileInfo>();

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

                countsByKind.merge(planned.item().kind().name(), 1, Integer::sum);
                manifestItems.add(new BasStructureFileInfo(
                        planned.item().kind().name(),
                        planned.item().schema(),
                        planned.item().name(),
                        planned.item().signature(),
                        planned.relativePath(),
                        checksum));
            }

            // Delete stale managed files
            var stale = new TreeSet<String>();
            for (var oldPath : previouslyManaged) {
                if (!newRelativePaths.contains(oldPath)) {
                    stale.add(oldPath);
                }
            }
            for (var oldRel : stale) {
                var oldFile = normalizedDir.resolve(oldRel).normalize();
                if (oldFile.startsWith(normalizedDir) && Files.isRegularFile(oldFile)) {
                    Files.deleteIfExists(oldFile);
                    removedFiles.add(oldRel);
                }
            }

            // Prune empty managed category directories
            for (var folderName : BasStructureKind.allFolderNames()) {
                var catDir = normalizedDir.resolve(folderName);
                if (Files.isDirectory(catDir)) {
                    try (var stream = Files.list(catDir)) {
                        if (stream.findAny().isEmpty()) {
                            Files.deleteIfExists(catDir);
                        }
                    }
                }
            }

            var supportedKindNames = supportedKindsSet.stream().map(Enum::name).toList();

            var manifest = new BasStructureManifest();
            manifest.formatVersion = 1;
            manifest.base = baseName;
            manifest.dialect = dialect.name();
            manifest.databaseProductName = productName;
            manifest.databaseProductVersion = productVersion;
            manifest.driverName = driverName;
            manifest.driverVersion = driverVersion;
            manifest.exportedAt = exportedAt;
            manifest.supportedKinds = new ArrayList<>(supportedKindNames);
            manifest.countsByKind = new LinkedHashMap<>(countsByKind);
            manifest.items = new ArrayList<>(manifestItems);

            var manifestPath = normalizedDir.resolve(MANIFEST_FILE_NAME);
            var manifestJson = WizData.toJsonPretty(manifest) + "\n";
            writeBytesAtomically(manifestPath, manifestJson.getBytes(StandardCharsets.UTF_8));

            var res = new BasStructureExportRes();
            res.base = baseName;
            res.dialect = dialect.name();
            res.databaseProductName = productName;
            res.databaseProductVersion = productVersion;
            res.driverName = driverName;
            res.driverVersion = driverVersion;
            res.targetDir = normalizedDir.toString();
            res.manifestFile = manifestPath.toString();
            res.exportedAt = exportedAt;
            res.supportedKinds = new ArrayList<>(supportedKindNames);
            res.totalObjects = manifestItems.size();
            res.countsByKind = countsByKind;
            res.createdFiles = createdFiles;
            res.updatedFiles = updatedFiles;
            res.unchangedFiles = unchangedFiles;
            res.removedFiles = removedFiles;
            res.items = manifestItems;
            return res;
        } catch (BasException e) {
            throw e;
        } catch (Exception e) {
            throw new BasException(HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "EXPORT_FAILED",
                    "Failed to export structure for base '" + baseName + "': " + e.getMessage(), baseName, e);
        }
    }

    /**
     * Produces a portable filename component, replacing invalid characters
     * and handling Windows reserved names.
     *
     * @param raw original name
     * @return sanitized name, or {@code unnamed} for an empty input
     */
    public static String sanitizeFileName(String raw) {
        if (raw == null || raw.isBlank()) {
            return "unnamed";
        }
        var sanitized = UNSAFE_FILENAME_CHARS.matcher(raw.trim()).replaceAll("_");
        while (sanitized.endsWith(".") || sanitized.endsWith(" ")) {
            sanitized = sanitized.substring(0, sanitized.length() - 1);
        }
        if (sanitized.isEmpty()) {
            return "unnamed";
        }
        var basePart = sanitized;
        var dotIdx = sanitized.indexOf('.');
        if (dotIdx > 0) {
            basePart = sanitized.substring(0, dotIdx);
        }
        if (WINDOWS_RESERVED_NAMES.contains(basePart.toUpperCase(Locale.ROOT))) {
            sanitized = "_" + sanitized;
        }
        return sanitized;
    }

    /**
     * Assigns category-relative SQL file paths, disambiguating collisions
     * without changing the order of the input items.
     *
     * @param items objects to name
     * @return one relative path for each input object
     */
    public static List<String> assignRelativePaths(List<BasStructureItem> items) {
        var result = new ArrayList<String>(items.size());
        var rawCounts = new LinkedHashMap<String, Integer>();
        var baseKeys = new ArrayList<String>(items.size());
        for (var item : items) {
            var baseName = buildBaseFileName(item);
            var key = (item.kind().folderName + "/" + baseName).toLowerCase(Locale.ROOT);
            baseKeys.add(baseName);
            rawCounts.merge(key, 1, Integer::sum);
        }
        var usedPathsLower = new HashSet<String>();
        for (int i = 0; i < items.size(); i++) {
            var item = items.get(i);
            var baseName = baseKeys.get(i);
            var collisionKey = (item.kind().folderName + "/" + baseName).toLowerCase(Locale.ROOT);
            String fileName;
            if (rawCounts.getOrDefault(collisionKey, 0) > 1) {
                var hashInput = (item.schema() == null ? "" : item.schema()) + "|"
                        + (item.name() == null ? "" : item.name()) + "|"
                        + (item.signature() == null ? "" : item.signature()) + "|"
                        + (item.ddl() == null ? "" : item.ddl());
                var suffix = sha256(hashInput.getBytes(StandardCharsets.UTF_8)).substring(0, 8);
                fileName = baseName + "_" + suffix + ".sql";
            } else {
                fileName = baseName + ".sql";
            }
            var relPath = item.kind().folderName + "/" + fileName;
            int counter = 2;
            while (!usedPathsLower.add(relPath.toLowerCase(Locale.ROOT))) {
                var stem = fileName.endsWith(".sql") ? fileName.substring(0, fileName.length() - 4) : fileName;
                relPath = item.kind().folderName + "/" + stem + "_" + counter + ".sql";
                counter++;
            }
            result.add(relPath);
        }
        return result;
    }

    private record PlannedFile(BasStructureItem item, String relativePath, String content) {
    }

    private static List<PlannedFile> planFiles(String baseName, MigDialect dialect, List<BasStructureItem> items) {
        var relPaths = assignRelativePaths(items);
        var planned = new ArrayList<PlannedFile>(items.size());
        for (int i = 0; i < items.size(); i++) {
            var item = items.get(i);
            var content = renderSqlFile(baseName, dialect, item);
            planned.add(new PlannedFile(item, relPaths.get(i), content));
        }
        return planned;
    }

    private static String buildBaseFileName(BasStructureItem item) {
        var raw = (item.schema() != null && !item.schema().isBlank())
                ? item.schema() + "." + item.name()
                : item.name();
        return sanitizeFileName(raw);
    }

    private static String renderSqlFile(String baseName, MigDialect dialect, BasStructureItem item) {
        var sb = new StringBuilder();
        sb.append("-- Base: ").append(baseName).append('\n');
        sb.append("-- Dialect: ").append(dialect.name()).append('\n');
        sb.append("-- Kind: ").append(item.kind().label).append('\n');
        if (item.schema() != null && !item.schema().isBlank()) {
            sb.append("-- Schema: ").append(item.schema()).append('\n');
        }
        sb.append("-- Name: ").append(item.name()).append('\n');
        if (item.signature() != null && !item.signature().isBlank()) {
            sb.append("-- Signature: ").append(item.signature()).append('\n');
        }
        sb.append('\n');
        sb.append(item.ddl());
        sb.append('\n');
        return sb.toString();
    }

    private static Set<String> collectPreviouslyManagedPaths(Path targetDir) throws IOException {
        var managed = new LinkedHashSet<String>();
        var manifestPath = targetDir.resolve(MANIFEST_FILE_NAME);
        if (Files.isRegularFile(manifestPath)) {
            try {
                var raw = Files.readString(manifestPath, StandardCharsets.UTF_8);
                var prev = BasStructureManifest.fromChars(raw);
                if (prev != null && prev.items != null) {
                    for (var item : prev.items) {
                        if (item != null && item.relativePath != null && !item.relativePath.isBlank()) {
                            managed.add(item.relativePath.replace('\\', '/'));
                        }
                    }
                }
            } catch (Exception ignore) {
                // Corrupt manifest should not block a clean re-export
            }
        }
        for (var folderName : BasStructureKind.allFolderNames()) {
            var catDir = targetDir.resolve(folderName);
            if (Files.isDirectory(catDir)) {
                try (var stream = Files.list(catDir)) {
                    stream.filter(Files::isRegularFile)
                            .filter(p -> p.getFileName().toString().toLowerCase(Locale.ROOT).endsWith(".sql"))
                            .forEach(p -> managed.add(folderName + "/" + p.getFileName().toString()));
                }
            }
        }
        return managed;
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
