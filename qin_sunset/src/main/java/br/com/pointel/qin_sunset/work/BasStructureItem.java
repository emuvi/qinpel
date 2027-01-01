package br.com.pointel.qin_sunset.work;

import java.util.Comparator;

/**
 * Extracted database object and its DDL.
 *
 * @param kind object category
 * @param schema schema name, if applicable
 * @param name object name
 * @param signature optional overload signature
 * @param ddl extracted definition
 */
public record BasStructureItem(
        BasStructureKind kind,
        String schema,
        String name,
        String signature,
        String ddl) {

    /** Orders by kind, schema, name, and signature, with case-sensitive tie breaks. */
    public static final Comparator<BasStructureItem> DETERMINISTIC_ORDER = Comparator
            .comparingInt((BasStructureItem i) -> i.kind().ordinal())
            .thenComparing(i -> i.schema() == null ? "" : i.schema(), String.CASE_INSENSITIVE_ORDER)
            .thenComparing(i -> i.schema() == null ? "" : i.schema())
            .thenComparing(i -> i.name() == null ? "" : i.name(), String.CASE_INSENSITIVE_ORDER)
            .thenComparing(i -> i.name() == null ? "" : i.name())
            .thenComparing(i -> i.signature() == null ? "" : i.signature(), String.CASE_INSENSITIVE_ORDER)
            .thenComparing(i -> i.signature() == null ? "" : i.signature());

}
