package br.com.pointel.qin_sunset.swap;

import br.com.pointel.wiz_jarch.data.Data;

/** Requests migration definitions for a base, optionally including SQL. */
public class MigDefinitionsReq implements Data {

    public String base;
    public Boolean includeSql;

    public MigDefinitionsReq() {
    }

    public MigDefinitionsReq(String base, Boolean includeSql) {
        this.base = base;
        this.includeSql = includeSql;
    }

    @Override
    public MigDefinitionsReq clone() {
        return (MigDefinitionsReq) this.deepClone();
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

    public static MigDefinitionsReq fromChars(String chars) {
        return Data.fromChars(chars, MigDefinitionsReq.class);
    }

}
