package br.com.pointel.qin_sunset.swap;

import java.util.ArrayList;
import java.util.List;

import br.com.pointel.wiz_jarch.data.Data;

/** Outcome and metadata for one imported migration definition. */
public class MigImportItemInfo implements Data {

    public String version;
    public String name;
    public String sourcePath;
    public String status;
    public String upChecksum;
    public String downChecksum;
    public Boolean reversible;
    public Boolean destructiveUp;
    public Boolean destructiveDown;
    public List<String> detectedRisks = new ArrayList<>();

    public MigImportItemInfo() {
    }

    @Override
    public MigImportItemInfo clone() {
        return (MigImportItemInfo) this.deepClone();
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

    public static MigImportItemInfo fromChars(String chars) {
        return Data.fromChars(chars, MigImportItemInfo.class);
    }

}
