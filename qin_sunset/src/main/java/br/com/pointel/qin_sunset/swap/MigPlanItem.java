package br.com.pointel.qin_sunset.swap;

import java.util.ArrayList;
import java.util.List;

import br.com.pointel.wiz_jarch.data.Data;

/** One migration step in a plan, including direction and execution attributes. */
public class MigPlanItem implements Data {

    public String version;
    public String name;
    public String direction;
    public String checksum;
    public Boolean transactional;
    public Boolean reversible;
    public Boolean destructive;
    public List<String> statements = new ArrayList<>();
    public List<String> risks = new ArrayList<>();

    public MigPlanItem() {
    }

    @Override
    public MigPlanItem clone() {
        return (MigPlanItem) this.deepClone();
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

    public static MigPlanItem fromChars(String chars) {
        return Data.fromChars(chars, MigPlanItem.class);
    }

}
