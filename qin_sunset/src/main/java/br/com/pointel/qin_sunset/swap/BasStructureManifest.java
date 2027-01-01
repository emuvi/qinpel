package br.com.pointel.qin_sunset.swap;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import br.com.pointel.wiz_jarch.data.Data;

/** Manifest of exported base structure files and source database metadata. */
public class BasStructureManifest implements Data {

    public Integer formatVersion = 1;
    public String base;
    public String dialect;
    public String databaseProductName;
    public String databaseProductVersion;
    public String driverName;
    public String driverVersion;
    public String exportedAt;
    public List<String> supportedKinds = new ArrayList<>();
    public Map<String, Integer> countsByKind = new LinkedHashMap<>();
    public List<BasStructureFileInfo> items = new ArrayList<>();

    public BasStructureManifest() {
    }

    @Override
    public BasStructureManifest clone() {
        return (BasStructureManifest) this.deepClone();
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

    public static BasStructureManifest fromChars(String chars) {
        return Data.fromChars(chars, BasStructureManifest.class);
    }

}
