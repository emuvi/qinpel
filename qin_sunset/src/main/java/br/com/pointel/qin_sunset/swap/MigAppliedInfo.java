package br.com.pointel.qin_sunset.swap;

import br.com.pointel.wiz_jarch.data.Data;

/** Metadata and recorded application state for a migration version. */
public class MigAppliedInfo implements Data {

    public String version;
    public String name;
    public String checksum;
    public Long appliedOrder;
    public Integer executionMs;
    public String appliedBy;
    public String appliedAt;
    public String status;

    public MigAppliedInfo() {
    }

    @Override
    public MigAppliedInfo clone() {
        return (MigAppliedInfo) this.deepClone();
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

    public static MigAppliedInfo fromChars(String chars) {
        return Data.fromChars(chars, MigAppliedInfo.class);
    }

}
