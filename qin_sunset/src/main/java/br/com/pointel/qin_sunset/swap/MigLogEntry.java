package br.com.pointel.qin_sunset.swap;

import br.com.pointel.wiz_jarch.data.Data;

/** Recorded migration statement or operation and its execution outcome. */
public class MigLogEntry implements Data {

    public Long id;
    public String runId;
    public String version;
    public String direction;
    public Integer statementOrder;
    public String sqlExecuted;
    public String sqlChecksum;
    public String status;
    public String errorMessage;
    public Integer executionMs;
    public String reason;
    public String executedBy;
    public String executedAt;

    public MigLogEntry() {
    }

    @Override
    public MigLogEntry clone() {
        return (MigLogEntry) this.deepClone();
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

    public static MigLogEntry fromChars(String chars) {
        return Data.fromChars(chars, MigLogEntry.class);
    }

}
