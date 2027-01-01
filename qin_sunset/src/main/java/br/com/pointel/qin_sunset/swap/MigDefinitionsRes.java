package br.com.pointel.qin_sunset.swap;

import java.util.ArrayList;
import java.util.List;

import br.com.pointel.wiz_jarch.data.Data;

/** Migration definitions returned for a base and their count. */
public class MigDefinitionsRes implements Data {

    public String base;
    public Integer count;
    public List<MigDefinitionInfo> definitions = new ArrayList<>();

    public MigDefinitionsRes() {
    }

    @Override
    public MigDefinitionsRes clone() {
        return (MigDefinitionsRes) this.deepClone();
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

    public static MigDefinitionsRes fromChars(String chars) {
        return Data.fromChars(chars, MigDefinitionsRes.class);
    }

}
