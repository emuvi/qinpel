package br.com.pointel.qin_sunset.swap;

import br.com.pointel.wiz_jarch.data.Data;

/** Requests a baseline through a target version, with a reason. */
public class MigBaselineReq implements Data {

    public String base;
    public String toVersion;
    public String reason;

    public MigBaselineReq() {
    }

    public MigBaselineReq(String base, String toVersion, String reason) {
        this.base = base;
        this.toVersion = toVersion;
        this.reason = reason;
    }

    @Override
    public MigBaselineReq clone() {
        return (MigBaselineReq) this.deepClone();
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

    public static MigBaselineReq fromChars(String chars) {
        return Data.fromChars(chars, MigBaselineReq.class);
    }

}
