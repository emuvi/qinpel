package br.com.pointel.qin_sunset.swap;

import java.util.ArrayList;
import java.util.List;

import br.com.pointel.wiz_jarch.data.Data;

/** Result of initializing migration support for a base. */
public class MigInitRes implements Data {

    public String base;
    public String dialect;
    public Boolean initialized;
    public List<String> createdTables = new ArrayList<>();
    public List<String> existingTables = new ArrayList<>();
    public String runId;

    public MigInitRes() {
    }

    @Override
    public MigInitRes clone() {
        return (MigInitRes) this.deepClone();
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

    public static MigInitRes fromChars(String chars) {
        return Data.fromChars(chars, MigInitRes.class);
    }

}
