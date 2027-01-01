package br.com.pointel.qin_sunset.swap;

import br.com.pointel.wiz_jarch.data.Data;

/** Identifies a migration export file and its relative path and checksum. */
public class MigExportFileInfo implements Data {

    public String kind;
    public String version;
    public String name;
    public String runId;
    public String relativePath;
    public String checksum;

    public MigExportFileInfo() {
    }

    public MigExportFileInfo(String kind, String version, String name, String runId, String relativePath, String checksum) {
        this.kind = kind;
        this.version = version;
        this.name = name;
        this.runId = runId;
        this.relativePath = relativePath;
        this.checksum = checksum;
    }

    @Override
    public MigExportFileInfo clone() {
        return (MigExportFileInfo) this.deepClone();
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

    public static MigExportFileInfo fromChars(String chars) {
        return Data.fromChars(chars, MigExportFileInfo.class);
    }

}
