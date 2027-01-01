package br.com.pointel.qin_sunset.swap;

import java.util.ArrayList;
import java.util.List;

import br.com.pointel.wiz_jarch.data.Data;

/** Summary of a migration run, its direction, status, and version range. */
public class MigExecRes implements Data {

    public String runId;
    public String base;
    public String direction;
    public String status;
    public String fromVersion;
    public String toVersion;
    public List<String> versions = new ArrayList<>();
    public Integer executionMs;

    public MigExecRes() {
    }

    @Override
    public MigExecRes clone() {
        return (MigExecRes) this.deepClone();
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

    public static MigExecRes fromChars(String chars) {
        return Data.fromChars(chars, MigExecRes.class);
    }

}
