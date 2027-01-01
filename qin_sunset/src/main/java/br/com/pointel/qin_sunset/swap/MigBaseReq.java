package br.com.pointel.qin_sunset.swap;

import br.com.pointel.wiz_jarch.data.Data;

/** Identifies the base for a migration request. */
public class MigBaseReq implements Data {

    public String base;

    public MigBaseReq() {
    }

    public MigBaseReq(String base) {
        this.base = base;
    }

    @Override
    public MigBaseReq clone() {
        return (MigBaseReq) this.deepClone();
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

    public static MigBaseReq fromChars(String chars) {
        return Data.fromChars(chars, MigBaseReq.class);
    }

}
