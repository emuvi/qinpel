package br.com.pointel.qin_sunset.swap;

import java.util.ArrayList;
import java.util.List;

import br.com.pointel.wiz_jarch.data.Data;

/** Exported snapshot of migration status, versions, and lock information. */
public class MigExportState implements Data {

    public String base;
    public String dialect;
    public String state;
    public String currentVersion;
    public Integer appliedCount;
    public Integer pendingCount;
    public Integer dirtyCount;
    public List<MigAppliedInfo> applied = new ArrayList<>();
    public List<MigAppliedInfo> dirty = new ArrayList<>();
    public List<MigDefinitionInfo> pending = new ArrayList<>();
    public MigLockInfo lock;

    public MigExportState() {
    }

    @Override
    public MigExportState clone() {
        return (MigExportState) this.deepClone();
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

    public static MigExportState fromChars(String chars) {
        return Data.fromChars(chars, MigExportState.class);
    }

}
