package br.com.pointel.qin_sunset.swap;

import java.util.ArrayList;
import java.util.List;

import br.com.pointel.wiz_jarch.data.Data;

/** Migration error response with optional run, version, statement, and dirty state. */
public class MigErrorRes implements Data {

    public Integer status;
    public String errorCode;
    public String message;
    public String base;
    public String runId;
    public String failedVersion;
    public Integer statementOrder;
    public Boolean dirty;
    public List<String> details = new ArrayList<>();

    public MigErrorRes() {
    }

    @Override
    public MigErrorRes clone() {
        return (MigErrorRes) this.deepClone();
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

    public static MigErrorRes fromChars(String chars) {
        return Data.fromChars(chars, MigErrorRes.class);
    }

}
