package br.com.pointel.qin_sunset.swap;

import br.com.pointel.wiz_jarch.data.Data;

/** Migration definition and SQL submitted for registration in a base. */
public class MigRegisterReq implements Data {

    public String base;
    public String version;
    public String name;
    public String description;
    public String author;
    public Boolean transactional;
    public Boolean reversible;
    public Boolean destructiveUp;
    public Boolean destructiveDown;
    public String upSql;
    public String downSql;

    public MigRegisterReq() {
    }

    @Override
    public MigRegisterReq clone() {
        return (MigRegisterReq) this.deepClone();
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

    public static MigRegisterReq fromChars(String chars) {
        return Data.fromChars(chars, MigRegisterReq.class);
    }

}
