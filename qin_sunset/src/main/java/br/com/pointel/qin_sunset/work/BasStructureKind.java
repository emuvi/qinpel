package br.com.pointel.qin_sunset.work;

import java.util.LinkedHashSet;
import java.util.Set;

/** Object categories and folder names used by structure exports. */
public enum BasStructureKind {

    SCHEMA("01_schemas", "SCHEMA"),
    EXTENSION("02_extensions", "EXTENSION"),
    DOMAIN("03_domains", "DOMAIN"),
    TYPE("04_types", "TYPE"),
    SEQUENCE("05_sequences", "SEQUENCE"),
    EXCEPTION("06_exceptions", "EXCEPTION"),
    TABLE("07_tables", "TABLE"),
    INDEX("08_indexes", "INDEX"),
    VIEW("09_views", "VIEW"),
    MATERIALIZED_VIEW("10_materialized_views", "MATERIALIZED VIEW"),
    FUNCTION("11_functions", "FUNCTION"),
    PROCEDURE("12_procedures", "PROCEDURE"),
    PACKAGE("13_packages", "PACKAGE"),
    TRIGGER("14_triggers", "TRIGGER"),
    EVENT("15_events", "EVENT");

    public final String folderName;
    public final String label;

    BasStructureKind(String folderName, String label) {
        this.folderName = folderName;
        this.label = label;
    }

    /**
     * Returns all category folder names in declaration order.
     *
     * @return a new set of folder names
     */
    public static Set<String> allFolderNames() {
        var names = new LinkedHashSet<String>();
        for (var kind : values()) {
            names.add(kind.folderName);
        }
        return names;
    }

}
