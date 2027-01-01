package br.com.pointel.qin_sunset.swap;

import br.com.pointel.wiz_jarch.data.Data;

/** Describes an exported database object and its relative file path and checksum. */
public class BasStructureFileInfo implements Data {

    public String kind;
    public String schema;
    public String name;
    public String signature;
    public String relativePath;
    public String checksum;

    public BasStructureFileInfo() {
    }

    public BasStructureFileInfo(String kind, String schema, String name, String signature, String relativePath, String checksum) {
        this.kind = kind;
        this.schema = schema;
        this.name = name;
        this.signature = signature;
        this.relativePath = relativePath;
        this.checksum = checksum;
    }

    @Override
    public BasStructureFileInfo clone() {
        return (BasStructureFileInfo) this.deepClone();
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

    public static BasStructureFileInfo fromChars(String chars) {
        return Data.fromChars(chars, BasStructureFileInfo.class);
    }

}
