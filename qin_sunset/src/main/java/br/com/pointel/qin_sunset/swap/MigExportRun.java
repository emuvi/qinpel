package br.com.pointel.qin_sunset.swap;

import java.util.ArrayList;
import java.util.List;

import br.com.pointel.wiz_jarch.data.Data;

/** Exported summary of a migration run and its associated log entries. */
public class MigExportRun implements Data {

    public Integer runNumber;
    public String runId;
    public String direction;
    public String status;
    public List<String> versions = new ArrayList<>();
    public String executedBy;
    public String startedAt;
    public String finishedAt;
    public Integer totalExecutionMs;
    public Integer entryCount;
    public String reason;
    public List<MigLogEntry> entries = new ArrayList<>();

    public MigExportRun() {
    }

    @Override
    public MigExportRun clone() {
        return (MigExportRun) this.deepClone();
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

    public static MigExportRun fromChars(String chars) {
        return Data.fromChars(chars, MigExportRun.class);
    }

}
