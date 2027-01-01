package br.com.pointel.qin_sunset.swap;

import br.com.pointel.wiz_jarch.data.Data;

/** Filters and paginates migration history for a base. */
public class MigHistoryReq implements Data {

    public String base;
    public String version;
    public String direction;
    public String status;
    public String runId;
    public String executedBy;
    public String from;
    public String to;
    public Integer limit;
    public Integer offset;

    public MigHistoryReq() {
    }

    @Override
    public MigHistoryReq clone() {
        return (MigHistoryReq) this.deepClone();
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

    public static MigHistoryReq fromChars(String chars) {
        return Data.fromChars(chars, MigHistoryReq.class);
    }

}
