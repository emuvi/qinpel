package br.com.pointel.qin_sunset.swap;

import java.util.ArrayList;
import java.util.List;

import br.com.pointel.wiz_jarch.data.Data;

/** Migration validation result, checked count, state, and reported issues. */
public class MigValidateRes implements Data {

    public String base;
    public Boolean valid;
    public String state;
    public Integer checkedCount;
    public List<MigValidateIssue> issues = new ArrayList<>();

    public MigValidateRes() {
    }

    @Override
    public MigValidateRes clone() {
        return (MigValidateRes) this.deepClone();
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

    public static MigValidateRes fromChars(String chars) {
        return Data.fromChars(chars, MigValidateRes.class);
    }

}
