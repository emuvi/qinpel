package br.com.pointel.qin_sunset.work;

import java.util.Comparator;

public record BasStructureItem(
        BasStructureKind kind,
        String schema,
        String name,
        String signature,
        String ddl) {

    public static final Comparator<BasStructureItem> DETERMINISTIC_ORDER = Comparator
            .comparingInt((BasStructureItem i) -> i.kind().ordinal())
            .thenComparing(i -> i.schema() == null ? "" : i.schema(), String.CASE_INSENSITIVE_ORDER)
            .thenComparing(i -> i.schema() == null ? "" : i.schema())
            .thenComparing(i -> i.name() == null ? "" : i.name(), String.CASE_INSENSITIVE_ORDER)
            .thenComparing(i -> i.name() == null ? "" : i.name())
            .thenComparing(i -> i.signature() == null ? "" : i.signature(), String.CASE_INSENSITIVE_ORDER)
            .thenComparing(i -> i.signature() == null ? "" : i.signature());

}
