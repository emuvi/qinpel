package br.com.pointel.qin_sunset.swap;

import java.util.ArrayList;
import java.util.List;

import br.com.pointel.wiz_jarch.data.Data;

/** Manifest describing a migration export, its source state, and files. */
public class MigExportManifest implements Data {

    public Integer formatVersion = 1;
    public String base;
    public String dialect;
    public String databaseProductName;
    public String databaseProductVersion;
    public String driverName;
    public String driverVersion;
    public String exportedAt;
    public String state;
    public String currentVersion;
    public Integer definitionsCount;
    public Integer appliedCount;
    public Integer pendingCount;
    public Integer dirtyCount;
    public Integer logCount;
    public Integer runsCount;
    public Boolean hasActiveLock;
    public List<MigExportFileInfo> files = new ArrayList<>();

    public MigExportManifest() {
    }

    @Override
    public MigExportManifest clone() {
        return (MigExportManifest) this.deepClone();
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

    public static MigExportManifest fromChars(String chars) {
        return Data.fromChars(chars, MigExportManifest.class);
    }

}
