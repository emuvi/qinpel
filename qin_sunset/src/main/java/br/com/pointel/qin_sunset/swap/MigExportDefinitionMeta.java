package br.com.pointel.qin_sunset.swap;

import java.util.ArrayList;
import java.util.List;

import br.com.pointel.wiz_jarch.data.Data;

/** Exported migration definition metadata, SQL file paths, and applied state. */
public class MigExportDefinitionMeta implements Data {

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
    public String registeredBy;
    public String registeredAt;
    public List<String> detectedRisks = new ArrayList<>();
    public String upFile;
    public String downFile;
    public MigAppliedInfo appliedState;

    public MigExportDefinitionMeta() {
    }

    @Override
    public MigExportDefinitionMeta clone() {
        return (MigExportDefinitionMeta) this.deepClone();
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

    public static MigExportDefinitionMeta fromChars(String chars) {
        return Data.fromChars(chars, MigExportDefinitionMeta.class);
    }

}
