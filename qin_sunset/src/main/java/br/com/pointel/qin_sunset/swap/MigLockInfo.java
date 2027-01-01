package br.com.pointel.qin_sunset.swap;

import br.com.pointel.wiz_jarch.data.Data;

/** Migration lock ownership, acquisition, expiration, and run metadata. */
public class MigLockInfo implements Data {

    public String lockKey;
    public String ownerToken;
    public String runId;
    public String acquiredBy;
    public String acquiredAt;
    public String expiresAt;
    public Boolean expired;

    public MigLockInfo() {
    }

    @Override
    public MigLockInfo clone() {
        return (MigLockInfo) this.deepClone();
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

    public static MigLockInfo fromChars(String chars) {
        return Data.fromChars(chars, MigLockInfo.class);
    }

}
