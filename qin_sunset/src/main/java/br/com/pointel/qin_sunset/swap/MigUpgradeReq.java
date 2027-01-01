package br.com.pointel.qin_sunset.swap;

import br.com.pointel.wiz_jarch.data.Data;

/** Requests an upgrade to a target version with execution and safety options. */
public class MigUpgradeReq implements Data {

    public String base;
    public String toVersion;
    public Boolean allowDestructive;
    public Integer lockTimeoutMs;
    public Integer statementTimeoutMs;
    public String reason;

    public MigUpgradeReq() {
    }

    @Override
    public MigUpgradeReq clone() {
        return (MigUpgradeReq) this.deepClone();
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

    public static MigUpgradeReq fromChars(String chars) {
        return Data.fromChars(chars, MigUpgradeReq.class);
    }

}
