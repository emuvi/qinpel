package br.com.pointel.qin_sunset.swap;

import java.util.ArrayList;
import java.util.List;

import br.com.pointel.wiz_jarch.data.Data;

/** Current migration state, version counts, lock, and latest log entry. */
public class MigStatusRes implements Data {

    public String base;
    public String dialect;
    public Boolean initialized;
    public String state;
    public String currentVersion;
    public Integer appliedCount;
    public Integer pendingCount;
    public Integer dirtyCount;
    public List<MigAppliedInfo> applied = new ArrayList<>();
    public List<MigDefinitionInfo> pending = new ArrayList<>();
    public List<MigAppliedInfo> dirty = new ArrayList<>();
    public MigLockInfo lock;
    public MigLogEntry lastLog;

    public MigStatusRes() {
    }

    @Override
    public MigStatusRes clone() {
        return (MigStatusRes) this.deepClone();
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

    public static MigStatusRes fromChars(String chars) {
        return Data.fromChars(chars, MigStatusRes.class);
    }

}
