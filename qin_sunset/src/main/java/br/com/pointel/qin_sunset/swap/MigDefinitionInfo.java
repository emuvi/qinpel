package br.com.pointel.qin_sunset.swap;

import java.util.ArrayList;
import java.util.List;

import br.com.pointel.wiz_jarch.data.Data;

/** Registered migration metadata, checksums, and optionally included SQL. */
public class MigDefinitionInfo implements Data {

    public String version;
    public String name;
    public String description;
    public String author;
    public Boolean transactional;
    public Boolean reversible;
    public Boolean destructiveUp;
    public Boolean destructiveDown;
    public String upChecksum;
    public String downChecksum;
    public String upSql;
    public String downSql;
    public String registeredBy;
    public String registeredAt;
    public Boolean alreadyExisted;
    public List<String> detectedRisks = new ArrayList<>();

    public MigDefinitionInfo() {
    }

    @Override
    public MigDefinitionInfo clone() {
        return (MigDefinitionInfo) this.deepClone();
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

    public static MigDefinitionInfo fromChars(String chars) {
        return Data.fromChars(chars, MigDefinitionInfo.class);
    }

}
