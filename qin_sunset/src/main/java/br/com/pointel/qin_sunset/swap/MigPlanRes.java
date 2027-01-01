package br.com.pointel.qin_sunset.swap;

import java.util.ArrayList;
import java.util.List;

import br.com.pointel.wiz_jarch.data.Data;

/** Migration plan with ordered items, warnings, and reasons execution is blocked. */
public class MigPlanRes implements Data {

    public String base;
    public String dialect;
    public String direction;
    public String fromVersion;
    public String toVersion;
    public Boolean canExecute;
    public List<String> blockedReasons = new ArrayList<>();
    public List<String> warnings = new ArrayList<>();
    public List<MigPlanItem> items = new ArrayList<>();

    public MigPlanRes() {
    }

    @Override
    public MigPlanRes clone() {
        return (MigPlanRes) this.deepClone();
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

    public static MigPlanRes fromChars(String chars) {
        return Data.fromChars(chars, MigPlanRes.class);
    }

}
