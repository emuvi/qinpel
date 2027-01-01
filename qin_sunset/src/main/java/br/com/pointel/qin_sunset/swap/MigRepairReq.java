package br.com.pointel.qin_sunset.swap;

import br.com.pointel.wiz_jarch.data.Data;

/** Requests a repair action for a migration version, with a reason. */
public class MigRepairReq implements Data {

    public String base;
    public String version;
    public String action;
    public String reason;

    public MigRepairReq() {
    }

    public MigRepairReq(String base, String version, String action, String reason) {
        this.base = base;
        this.version = version;
        this.action = action;
        this.reason = reason;
    }

    @Override
    public MigRepairReq clone() {
        return (MigRepairReq) this.deepClone();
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

    public static MigRepairReq fromChars(String chars) {
        return Data.fromChars(chars, MigRepairReq.class);
    }

}
