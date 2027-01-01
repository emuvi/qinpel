package br.com.pointel.qin_sunset.swap;

import java.util.ArrayList;
import java.util.List;

import br.com.pointel.wiz_jarch.data.Data;

/** Result of exporting migration state and files for a base. */
public class MigExportRes implements Data {

    public String base;
    public String dialect;
    public String databaseProductName;
    public String databaseProductVersion;
    public String driverName;
    public String driverVersion;
    public String targetDir;
    public String manifestFile;
    public String exportedAt;
    public String state;
    public String currentVersion;
    public Integer definitionsCount;
    public Integer appliedCount;
    public Integer pendingCount;
    public Integer dirtyCount;
    public Integer logCount;
    public Integer runsCount;
    public List<String> createdFiles = new ArrayList<>();
    public List<String> updatedFiles = new ArrayList<>();
    public List<String> unchangedFiles = new ArrayList<>();
    public List<String> removedFiles = new ArrayList<>();
    public List<MigExportFileInfo> files = new ArrayList<>();

    public MigExportRes() {
    }

    @Override
    public MigExportRes clone() {
        return (MigExportRes) this.deepClone();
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

    public static MigExportRes fromChars(String chars) {
        return Data.fromChars(chars, MigExportRes.class);
    }

}
