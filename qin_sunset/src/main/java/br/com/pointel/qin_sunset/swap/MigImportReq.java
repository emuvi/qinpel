package br.com.pointel.qin_sunset.swap;

import br.com.pointel.wiz_jarch.data.Data;

/**
 * Requests migration definitions from a folder. A null
 * {@code verifyChecksums} value enables verification in the import operation.
 */
public class MigImportReq implements Data {

    public String base;
    public String folder;
    /** Whether to verify checksums; null selects the import operation's default. */
    public Boolean verifyChecksums;

    public MigImportReq() {
    }

    public MigImportReq(String base, String folder, Boolean verifyChecksums) {
        this.base = base;
        this.folder = folder;
        this.verifyChecksums = verifyChecksums;
    }

    @Override
    public MigImportReq clone() {
        return (MigImportReq) this.deepClone();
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

    public static MigImportReq fromChars(String chars) {
        return Data.fromChars(chars, MigImportReq.class);
    }

}
