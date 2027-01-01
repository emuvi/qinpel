package br.com.pointel.qin_sunset.swap;

import br.com.pointel.wiz_jarch.data.Data;

/** Requests removal of a migration lock, optionally forcing it with a reason. */
public class MigUnlockReq implements Data {

    public String base;
    public Boolean force;
    public String reason;

    public MigUnlockReq() {
    }

    public MigUnlockReq(String base, Boolean force, String reason) {
        this.base = base;
        this.force = force;
        this.reason = reason;
    }

    @Override
    public MigUnlockReq clone() {
        return (MigUnlockReq) this.deepClone();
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

    public static MigUnlockReq fromChars(String chars) {
        return Data.fromChars(chars, MigUnlockReq.class);
    }

}
