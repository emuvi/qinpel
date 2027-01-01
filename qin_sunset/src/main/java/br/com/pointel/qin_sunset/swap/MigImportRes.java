package br.com.pointel.qin_sunset.swap;

import java.util.ArrayList;
import java.util.List;

import br.com.pointel.wiz_jarch.data.Data;

/** Result counts and individual outcomes for a migration import. */
public class MigImportRes implements Data {

    public String base;
    public String dialect;
    public String sourceDir;
    public Integer totalFound;
    public Integer importedCount;
    public Integer alreadyExistedCount;
    public List<MigImportItemInfo> items = new ArrayList<>();

    public MigImportRes() {
    }

    @Override
    public MigImportRes clone() {
        return (MigImportRes) this.deepClone();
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

    public static MigImportRes fromChars(String chars) {
        return Data.fromChars(chars, MigImportRes.class);
    }

}
