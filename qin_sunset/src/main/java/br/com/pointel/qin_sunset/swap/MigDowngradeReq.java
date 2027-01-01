package br.com.pointel.qin_sunset.swap;

import br.com.pointel.wiz_jarch.data.Data;

/** Requests a downgrade by steps or target version, with execution options. */
public class MigDowngradeReq implements Data {

    public String base;
    public Integer steps;
    public String toVersion;
    public Boolean confirmDestructive;
    public Integer lockTimeoutMs;
    public Integer statementTimeoutMs;
    public String reason;

    public MigDowngradeReq() {
    }

    @Override
    public MigDowngradeReq clone() {
        return (MigDowngradeReq) this.deepClone();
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

    public static MigDowngradeReq fromChars(String chars) {
        return Data.fromChars(chars, MigDowngradeReq.class);
    }

}
