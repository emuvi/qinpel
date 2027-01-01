package br.com.pointel.qin_sunset.swap;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import br.com.pointel.wiz_jarch.data.Data;

/**
 * Result of a base structure export, including object counts, file changes,
 * exported items, and any migration export result.
 */
public class BasStructureExportRes implements Data {

    public String base;
    public String dialect;
    public String databaseProductName;
    public String databaseProductVersion;
    public String driverName;
    public String driverVersion;
    public String targetDir;
    public String manifestFile;
    public String exportedAt;
    public List<String> supportedKinds = new ArrayList<>();
    public Integer totalObjects;
    public Map<String, Integer> countsByKind = new LinkedHashMap<>();
    public List<String> createdFiles = new ArrayList<>();
    public List<String> updatedFiles = new ArrayList<>();
    public List<String> unchangedFiles = new ArrayList<>();
    public List<String> removedFiles = new ArrayList<>();
    public List<BasStructureFileInfo> items = new ArrayList<>();
    public MigExportRes migrations;

    public BasStructureExportRes() {
    }

    @Override
    public BasStructureExportRes clone() {
        return (BasStructureExportRes) this.deepClone();
    }

    @Override
    public boolean equals(Object that) {
        return this.deepEquals(that);
    }

    @Override
    public int hashCode() {
        return this.deepHash();
    }

    @Override
    public String toString() {
        return this.toChars();
    }

    public static BasStructureExportRes fromChars(String chars) {
        return Data.fromChars(chars, BasStructureExportRes.class);
    }

}
