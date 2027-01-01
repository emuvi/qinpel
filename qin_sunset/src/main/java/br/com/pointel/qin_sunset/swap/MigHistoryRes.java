package br.com.pointel.qin_sunset.swap;

import java.util.ArrayList;
import java.util.List;

import br.com.pointel.wiz_jarch.data.Data;

/** Page of migration history entries and its total and pagination values. */
public class MigHistoryRes implements Data {

    public String base;
    public Long total;
    public Integer limit;
    public Integer offset;
    public List<MigLogEntry> items = new ArrayList<>();

    public MigHistoryRes() {
    }

    @Override
    public MigHistoryRes clone() {
        return (MigHistoryRes) this.deepClone();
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

    public static MigHistoryRes fromChars(String chars) {
        return Data.fromChars(chars, MigHistoryRes.class);
    }

}
