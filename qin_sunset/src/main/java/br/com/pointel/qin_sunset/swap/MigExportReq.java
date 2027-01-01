package br.com.pointel.qin_sunset.swap;

import br.com.pointel.wiz_jarch.data.Data;

/** Requests a migration export for a base into a folder. */
public class MigExportReq implements Data {

    public String base;
    public String folder;

    public MigExportReq() {
    }

    public MigExportReq(String base, String folder) {
        this.base = base;
        this.folder = folder;
    }

    @Override
    public MigExportReq clone() {
        return (MigExportReq) this.deepClone();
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

    public static MigExportReq fromChars(String chars) {
        return Data.fromChars(chars, MigExportReq.class);
    }

}
