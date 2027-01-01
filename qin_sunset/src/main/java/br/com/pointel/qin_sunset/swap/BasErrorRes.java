package br.com.pointel.qin_sunset.swap;

import br.com.pointel.wiz_jarch.data.Data;

/** Error response for a base operation, including its status, code, and base. */
public class BasErrorRes implements Data {

    public Integer status;
    public String errorCode;
    public String message;
    public String base;

    public BasErrorRes() {
    }

    public BasErrorRes(Integer status, String errorCode, String message, String base) {
        this.status = status;
        this.errorCode = errorCode;
        this.message = message;
        this.base = base;
    }

    @Override
    public BasErrorRes clone() {
        return (BasErrorRes) this.deepClone();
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

    public static BasErrorRes fromChars(String chars) {
        return Data.fromChars(chars, BasErrorRes.class);
    }

}
