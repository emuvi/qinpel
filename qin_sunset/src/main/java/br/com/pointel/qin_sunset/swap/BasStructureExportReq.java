package br.com.pointel.qin_sunset.swap;

import br.com.pointel.wiz_jarch.data.Data;

/** Requests a base structure export to the specified folder. */
public class BasStructureExportReq implements Data {

    public String base;
    public String folder;

    public BasStructureExportReq() {
    }

    public BasStructureExportReq(String base, String folder) {
        this.base = base;
        this.folder = folder;
    }

    @Override
    public BasStructureExportReq clone() {
        return (BasStructureExportReq) this.deepClone();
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

    public static BasStructureExportReq fromChars(String chars) {
        return Data.fromChars(chars, BasStructureExportReq.class);
    }

}
