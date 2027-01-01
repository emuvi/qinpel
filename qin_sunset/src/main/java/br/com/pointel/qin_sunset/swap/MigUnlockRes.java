package br.com.pointel.qin_sunset.swap;

import br.com.pointel.wiz_jarch.data.Data;

/** Outcome of a migration unlock request and the previous lock, if present. */
public class MigUnlockRes implements Data {

    public String base;
    public Boolean unlocked;
    public String runId;
    public MigLockInfo previousLock;

    public MigUnlockRes() {
    }

    @Override
    public MigUnlockRes clone() {
        return (MigUnlockRes) this.deepClone();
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

    public static MigUnlockRes fromChars(String chars) {
        return Data.fromChars(chars, MigUnlockRes.class);
    }

}
