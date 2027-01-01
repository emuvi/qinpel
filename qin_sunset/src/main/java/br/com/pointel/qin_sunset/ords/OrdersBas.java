package br.com.pointel.qin_sunset.ords;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Objects;

import com.google.gson.JsonParseException;

import br.com.pointel.qin_sunset.core.Authed;
import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.swap.BasStructureExportRes;
import br.com.pointel.qin_sunset.work.BasException;
import br.com.pointel.qin_sunset.work.BasStructureExporter;
import br.com.pointel.qin_sunset.work.MigException;
import br.com.pointel.qin_sunset.work.MigExporter;
import br.com.pointel.qin_sunset.work.Utils;
import br.com.pointel.wiz_jarch.data.BasedWays;
import br.com.pointel.wiz_jarch.data.Bases;
import br.com.pointel.wiz_jarch.mage.WizData;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Database configuration persistence and structure export operations.
 * Mutating configuration also updates runtime bases and closes affected pools.
 */
public class OrdersBas {

    private OrdersBas() {}

    /**
     * Lists runtime base names the user may read.
     *
     * @param wayToRun server runtime
     * @param forAuthed user whose permissions determine visibility
     * @return newline-delimited base names
     */
    public static String list(WayToRun wayToRun, Authed forAuthed) {
        var result = new StringBuilder();
        synchronized (wayToRun.airWays.bases) {
            for (var base : wayToRun.airWays.bases) {
                var name = base.getName();
                if (forAuthed.isAllowedBas(name, false)) {
                    result.append(name).append("\n");
                }
            }
        }
        return result.toString();
    }

    /**
     * Reads all persisted base configurations.
     *
     * @param wayToRun server runtime
     * @return persisted configurations, or runtime configurations if no file exists
     * @throws BasException if the file cannot be read or parsed
     */
    public static Bases getAll(WayToRun wayToRun) throws BasException {
        synchronized (wayToRun.airWays.bases) {
            return loadPersistedBases(wayToRun);
        }
    }

    /**
     * Finds a persisted base by name.
     *
     * @param wayToRun server runtime
     * @param name base name
     * @return matching configuration
     * @throws BasException if the name is invalid, missing, or cannot be read
     */
    public static BasedWays get(WayToRun wayToRun, String name) throws BasException {
        if (name == null || name.isBlank()) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_REQUEST", "Base name must not be empty");
        }
        synchronized (wayToRun.airWays.bases) {
            var persistedBases = loadPersistedBases(wayToRun);
            var found = persistedBases.getFromName(name);
            if (found == null) {
                throw new BasException(HttpServletResponse.SC_NOT_FOUND, "BASE_NOT_FOUND",
                        "Base '" + name + "' not found", name);
            }
            return found;
        }
    }

    /**
     * Validates and persists a new base, then adds its runtime configuration.
     *
     * @param wayToRun server runtime
     * @param incoming base configuration
     * @return a copy of the persisted configuration
     * @throws BasException if validation or persistence fails
     */
    public static BasedWays create(WayToRun wayToRun, BasedWays incoming) throws BasException {
        var prepared = prepareAndValidate(incoming, null);
        var name = prepared.persisted.getName();
        synchronized (wayToRun.airWays.bases) {
            var persistedBases = loadPersistedBases(wayToRun);
            if (persistedBases.getFromName(name) != null || wayToRun.airWays.bases.getFromName(name) != null) {
                throw new BasException(HttpServletResponse.SC_CONFLICT, "BASE_ALREADY_EXISTS",
                        "Base '" + name + "' already exists", name);
            }
            persistedBases.add(prepared.persisted);
            persistBasesOrThrow(wayToRun.airWays.basesFile, persistedBases, name);
            wayToRun.airWays.bases.add(prepared.runtime);
        }
        wayToRun.stores.closeSource(name);
        return prepared.persisted.clone();
    }

    /**
     * Replaces a persisted and runtime base configuration, optionally renaming it.
     *
     * @param wayToRun server runtime
     * @param currentName existing base name
     * @param incoming replacement configuration
     * @return a copy of the persisted configuration
     * @throws BasException if validation, lookup, or persistence fails
     */
    public static BasedWays update(WayToRun wayToRun, String currentName, BasedWays incoming) throws BasException {
        if (currentName == null || currentName.isBlank()) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_REQUEST", "Base name must not be empty");
        }
        var prepared = prepareAndValidate(incoming, currentName);
        var newName = prepared.persisted.getName();
        synchronized (wayToRun.airWays.bases) {
            var persistedBases = loadPersistedBases(wayToRun);
            var existingIdx = indexOfName(persistedBases, currentName);
            if (existingIdx == -1) {
                throw new BasException(HttpServletResponse.SC_NOT_FOUND, "BASE_NOT_FOUND",
                        "Base '" + currentName + "' not found", currentName);
            }
            if (!Objects.equals(currentName, newName)) {
                if (persistedBases.getFromName(newName) != null
                        || wayToRun.airWays.bases.getFromName(newName) != null) {
                    throw new BasException(HttpServletResponse.SC_CONFLICT, "BASE_ALREADY_EXISTS",
                            "Base '" + newName + "' already exists", newName);
                }
            }
            persistedBases.set(existingIdx, prepared.persisted);
            persistBasesOrThrow(wayToRun.airWays.basesFile, persistedBases, newName);
            var runtimeIdx = indexOfName(wayToRun.airWays.bases, currentName);
            if (runtimeIdx != -1) {
                wayToRun.airWays.bases.set(runtimeIdx, prepared.runtime);
            } else {
                wayToRun.airWays.bases.add(prepared.runtime);
            }
        }
        wayToRun.stores.closeSource(currentName);
        if (!Objects.equals(currentName, newName)) {
            wayToRun.stores.closeSource(newName);
        }
        return prepared.persisted.clone();
    }

    /**
     * Removes a base configuration and closes its pool.
     *
     * @param wayToRun server runtime
     * @param name base name
     * @return the removed persisted configuration
     * @throws BasException if lookup or persistence fails
     */
    public static BasedWays delete(WayToRun wayToRun, String name) throws BasException {
        if (name == null || name.isBlank()) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_REQUEST", "Base name must not be empty");
        }
        BasedWays removed;
        synchronized (wayToRun.airWays.bases) {
            var persistedBases = loadPersistedBases(wayToRun);
            var existingIdx = indexOfName(persistedBases, name);
            if (existingIdx == -1) {
                throw new BasException(HttpServletResponse.SC_NOT_FOUND, "BASE_NOT_FOUND",
                        "Base '" + name + "' not found", name);
            }
            removed = persistedBases.remove(existingIdx);
            persistBasesOrThrow(wayToRun.airWays.basesFile, persistedBases, name);
            wayToRun.airWays.bases.removeIf(b -> Objects.equals(b.getName(), name));
        }
        wayToRun.stores.closeSource(name);
        return removed;
    }

    public static BasStructureExportRes exportStructure(WayToRun wayToRun, String base, Path folder) throws BasException {
        return BasStructureExporter.export(wayToRun, base, folder);
    }

    public static BasStructureExportRes exportStructure(WayToRun wayToRun, String base, File folder) throws BasException {
        if (folder == null) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_REQUEST",
                    "Target folder must not be empty", base);
        }
        return BasStructureExporter.export(wayToRun, base, folder.toPath());
    }

    public static BasStructureExportRes exportStructure(WayToRun wayToRun, String base, String folder) throws BasException {
        if (folder == null || folder.isBlank()) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_REQUEST",
                    "Target folder must not be empty", base);
        }
        return BasStructureExporter.export(wayToRun, base, resolveFolderPath(wayToRun, folder));
    }

    public static BasStructureExportRes represent(WayToRun wayToRun, String base) throws BasException {
        if (wayToRun == null) {
            throw new BasException(HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "SERVER_MISCONFIGURED",
                    "Server does not have a way to run");
        }
        if (base == null || base.isBlank()) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_REQUEST",
                    "Base name must not be empty");
        }
        BasedWays basedWays;
        synchronized (wayToRun.airWays.bases) {
            basedWays = wayToRun.airWays.bases.getFromName(base);
        }
        if (basedWays == null) {
            throw new BasException(HttpServletResponse.SC_NOT_FOUND, "BASE_NOT_FOUND",
                    "Base '" + base + "' not found", base);
        }
        var migDir = resolveRepresentDir(wayToRun, basedWays);
        try (var conn = wayToRun.stores.getLink(base)) {
            conn.setAutoCommit(true);
            var res = BasStructureExporter.export(basedWays, conn, migDir.resolve("actual"));
            res.migrations = MigExporter.exportIfInitialized(basedWays, conn, migDir.resolve("history"));
            return res;
        } catch (BasException e) {
            throw e;
        } catch (MigException e) {
            throw new BasException(e.httpStatus, e.errorCode, e.getMessage(), base, e);
        } catch (Exception e) {
            throw new BasException(HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "EXPORT_FAILED",
                    "Failed to represent base '" + base + "': " + e.getMessage(), base, e);
        }
    }

    public static Path resolveRepresentDir(WayToRun wayToRun, BasedWays basedWays) {
        if (basedWays.representDir != null && !basedWays.representDir.isBlank()) {
            return resolveFolderPath(wayToRun, basedWays.representDir);
        }
        var currentDir = (wayToRun != null && wayToRun.airWays != null && wayToRun.airWays.setup != null
                && wayToRun.airWays.setup.serverFolder != null && !wayToRun.airWays.setup.serverFolder.isBlank())
                ? Path.of(wayToRun.airWays.setup.serverFolder).toAbsolutePath().normalize()
                : Path.of("").toAbsolutePath().normalize();
        var safeBaseName = BasStructureExporter.sanitizeFileName(basedWays.getName());
        return currentDir.resolve("bas").resolve(safeBaseName);
    }

    private static Path resolveFolderPath(WayToRun wayToRun, String folder) {
        var trimmed = folder.trim();
        if (wayToRun != null && wayToRun.airWays != null && wayToRun.airWays.setup != null
                && wayToRun.airWays.setup.serverFolder != null && !wayToRun.airWays.setup.serverFolder.isBlank()) {
            return Utils.resolveFile(trimmed, wayToRun.airWays.setup.serverFolder).toPath();
        }
        return Path.of(trimmed);
    }

    public static Bases loadPersistedBases(WayToRun wayToRun) throws BasException {
        var basesFile = wayToRun.airWays.basesFile;
        if (basesFile != null && basesFile.exists()) {
            try {
                var raw = Files.readString(basesFile.toPath(), StandardCharsets.UTF_8);
                if (raw == null || raw.isBlank()) {
                    return new Bases();
                }
                var loaded = Bases.fromChars(raw);
                return loaded != null ? loaded : new Bases();
            } catch (JsonParseException e) {
                throw new BasException(HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "PERSISTENCE_READ_ERROR",
                        "Failed to parse persisted bases file: " + e.getMessage(), null, e);
            } catch (IOException e) {
                throw new BasException(HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "PERSISTENCE_READ_ERROR",
                        "Failed to read persisted bases file: " + e.getMessage(), null, e);
            }
        }
        return wayToRun.airWays.bases != null ? wayToRun.airWays.bases.clone() : new Bases();
    }

    public static void persistBases(File basesFile, Bases bases) throws IOException {
        if (basesFile == null) {
            throw new IOException("Bases file is not configured");
        }
        var targetPath = basesFile.toPath().toAbsolutePath().normalize();
        var parentDir = targetPath.getParent();
        if (parentDir != null) {
            Files.createDirectories(parentDir);
        }
        var json = WizData.toJsonPretty(bases != null ? bases : new Bases()) + "\n";
        var prefix = targetPath.getFileName().toString() + ".";
        var tempFile = parentDir != null
                ? Files.createTempFile(parentDir, prefix, ".tmp")
                : Files.createTempFile(prefix, ".tmp");
        try {
            Files.writeString(tempFile, json, StandardCharsets.UTF_8);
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

    private static void persistBasesOrThrow(File basesFile, Bases bases, String baseName) throws BasException {
        try {
            persistBases(basesFile, bases);
        } catch (IOException e) {
            throw new BasException(HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "PERSISTENCE_WRITE_ERROR",
                    "Failed to persist bases: " + e.getMessage(), baseName, e);
        }
    }

    private static int indexOfName(Bases bases, String name) {
        if (bases == null || name == null) {
            return -1;
        }
        for (int i = 0; i < bases.size(); i++) {
            var item = bases.get(i);
            if (item != null && Objects.equals(item.getName(), name)) {
                return i;
            }
        }
        return -1;
    }

    private record PreparedBase(BasedWays persisted, BasedWays runtime) {}

    private static PreparedBase prepareAndValidate(BasedWays incoming, String defaultName) throws BasException {
        if (incoming == null) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_BASE", "Base payload is required");
        }
        var persisted = incoming.clone();
        if (persisted.dataJdbc == null && persisted.dataLink == null) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_BASE",
                    "Either dataJdbc or dataLink must be provided");
        }
        if (persisted.dataJdbc != null && persisted.dataLink != null) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_BASE",
                    "Only one of dataJdbc or dataLink must be provided");
        }
        if (defaultName != null) {
            if (persisted.dataJdbc != null && (persisted.dataJdbc.name == null || persisted.dataJdbc.name.isBlank())) {
                persisted.dataJdbc.name = defaultName;
            }
            if (persisted.dataLink != null && (persisted.dataLink.name == null || persisted.dataLink.name.isBlank())) {
                persisted.dataLink.name = defaultName;
            }
        }
        var name = persisted.getName();
        if (name == null || name.isBlank()) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_BASE",
                    "Base name must not be empty");
        }
        if (name.contains("/")) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_BASE",
                    "Base name must not contain '/'", name);
        }
        if (persisted.dataJdbc != null) {
            if (persisted.dataJdbc.url == null || persisted.dataJdbc.url.isBlank()) {
                throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_BASE",
                        "JDBC url must not be empty", name);
            }
        }
        if (persisted.dataLink != null) {
            if (persisted.dataLink.base == null) {
                throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_BASE",
                        "Link base preset must be specified and valid", name);
            }
            var formation = persisted.dataLink.base.formation;
            if (formation.contains("$path") && (persisted.dataLink.path == null || persisted.dataLink.path.isBlank())) {
                throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_BASE",
                        "Link path must not be empty for preset " + persisted.dataLink.base, name);
            }
            if (formation.contains("$data") && (persisted.dataLink.data == null || persisted.dataLink.data.isBlank())) {
                throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_BASE",
                        "Link data must not be empty for preset " + persisted.dataLink.base, name);
            }
            if (persisted.dataLink.port != null && (persisted.dataLink.port <= 0 || persisted.dataLink.port > 65535)) {
                throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_BASE",
                        "Link port must be between 1 and 65535", name);
            }
        }
        try {
            persisted.fixNulls();
        } catch (Exception e) {
            throw new BasException(HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "INTERNAL_ERROR",
                    "Failed to initialize base defaults: " + e.getMessage(), name, e);
        }
        if (persisted.poolMinIdle < 0) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_BASE",
                    "poolMinIdle must be >= 0", name);
        }
        if (persisted.poolMaxIdle < 0) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_BASE",
                    "poolMaxIdle must be >= 0", name);
        }
        if (persisted.poolMaxTotal < 1) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_BASE",
                    "poolMaxTotal must be >= 1", name);
        }
        if (persisted.poolMinIdle > persisted.poolMaxIdle) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_BASE",
                    "poolMinIdle must not exceed poolMaxIdle", name);
        }
        if (persisted.poolMinIdle > persisted.poolMaxTotal) {
            throw new BasException(HttpServletResponse.SC_BAD_REQUEST, "INVALID_BASE",
                    "poolMinIdle must not exceed poolMaxTotal", name);
        }
        var runtime = persisted.clone();
        try {
            runtime.fixEnvs();
        } catch (Exception e) {
            throw new BasException(HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "INTERNAL_ERROR",
                    "Failed to resolve base environment variables: " + e.getMessage(), name, e);
        }
        return new PreparedBase(persisted, runtime);
    }

}
