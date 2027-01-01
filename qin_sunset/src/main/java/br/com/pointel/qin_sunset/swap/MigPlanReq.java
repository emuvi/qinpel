package br.com.pointel.qin_sunset.swap;

import br.com.pointel.wiz_jarch.data.Data;

/** Requests a migration plan for a direction and target version or step count. */
public class MigPlanReq implements Data {

    public String base;
    public String direction;
    public String toVersion;
    public Integer steps;

    public MigPlanReq() {
    }

    public MigPlanReq(String base, String direction, String toVersion, Integer steps) {
        this.base = base;
        this.direction = direction;
        this.toVersion = toVersion;
        this.steps = steps;
    }

    @Override
    public MigPlanReq clone() {
        return (MigPlanReq) this.deepClone();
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

    public static MigPlanReq fromChars(String chars) {
        return Data.fromChars(chars, MigPlanReq.class);
    }

}
