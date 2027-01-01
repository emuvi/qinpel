package br.com.pointel.qin_sunset.work;

import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.ResultSet;
import java.util.ArrayList;
import java.util.Collections;
import java.util.EnumSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/** Extracts portable structure information using JDBC metadata. */
public class BasStructureGenericExtractor extends BasStructureExtractor {

    private static final Set<BasStructureKind> SUPPORTED = Collections.unmodifiableSet(EnumSet.of(
            BasStructureKind.TABLE,
            BasStructureKind.INDEX,
            BasStructureKind.VIEW,
            BasStructureKind.FUNCTION,
            BasStructureKind.PROCEDURE));

    @Override
    public Set<BasStructureKind> supportedKinds() {
        return SUPPORTED;
    }

    @Override
    public List<BasStructureItem> extract(Connection conn) throws Exception {
        var items = new ArrayList<BasStructureItem>();
        var meta = conn.getMetaData();
        String catalog = getCatalogSafe(conn);

        // Tables & Indexes
        try (ResultSet rs = meta.getTables(catalog, null, "%", new String[] {"TABLE"})) {
            while (rs.next()) {
                String tblCatalog = trimToNull(rs.getString("TABLE_CAT"));
                String schema = trimToNull(rs.getString("TABLE_SCHEM"));
                String name = trimToNull(rs.getString("TABLE_NAME"));
                if (name == null || isLikelySystemObject(schema, name)) {
                    continue;
                }
                var ddl = buildGenericTableDdl(conn, tblCatalog, schema, name);
                items.add(new BasStructureItem(BasStructureKind.TABLE, schema, name, null, normalizeDdl(ddl)));

                var idxMap = readJdbcIndexes(meta, tblCatalog, schema, name);
                for (var entry : idxMap.entrySet()) {
                    var cols = entry.getValue();
                    if (cols.isEmpty() || isLikelySystemObject(schema, entry.getKey())) {
                        continue;
                    }
                    items.add(new BasStructureItem(
                            BasStructureKind.INDEX, schema, entry.getKey(), null,
                            buildIndexDdl(schema, name, entry.getKey(), cols.get(0).unique(), cols)));
                }
            }
        }

        // Views (metadata only — JDBC standard does not expose view SQL)
        try (ResultSet rs = meta.getTables(catalog, null, "%", new String[] {"VIEW"})) {
            while (rs.next()) {
                String schema = trimToNull(rs.getString("TABLE_SCHEM"));
                String name = trimToNull(rs.getString("TABLE_NAME"));
                if (name == null || isLikelySystemObject(schema, name)) {
                    continue;
                }
                items.add(new BasStructureItem(
                        BasStructureKind.VIEW, schema, name, null,
                        "-- View definition not exposed via generic JDBC DatabaseMetaData for "
                                + formatTableName(schema, name) + ";"));
            }
        }

        // Functions
        try (ResultSet rs = meta.getFunctions(catalog, null, "%")) {
            while (rs.next()) {
                String schema = trimToNull(rs.getString("FUNCTION_SCHEM"));
                String name = trimToNull(rs.getString("FUNCTION_NAME"));
                if (name == null || isLikelySystemObject(schema, name)) {
                    continue;
                }
                items.add(new BasStructureItem(
                        BasStructureKind.FUNCTION, schema, name, null,
                        "-- Function definition not exposed via generic JDBC DatabaseMetaData for "
                                + formatTableName(schema, name) + ";"));
            }
        } catch (Throwable ignore) {
        }

        // Procedures
        try (ResultSet rs = meta.getProcedures(catalog, null, "%")) {
            while (rs.next()) {
                String schema = trimToNull(rs.getString("PROCEDURE_SCHEM"));
                String name = trimToNull(rs.getString("PROCEDURE_NAME"));
                if (name == null || isLikelySystemObject(schema, name)) {
                    continue;
                }
                items.add(new BasStructureItem(
                        BasStructureKind.PROCEDURE, schema, name, null,
                        "-- Procedure definition not exposed via generic JDBC DatabaseMetaData for "
                                + formatTableName(schema, name) + ";"));
            }
        } catch (Throwable ignore) {
        }

        return items;
    }

    private static String getCatalogSafe(Connection conn) {
        try {
            return trimToNull(conn.getCatalog());
        } catch (Throwable ignore) {
            return null;
        }
    }

    private static boolean isLikelySystemObject(String schema, String name) {
        if (name != null) {
            var lowerName = name.toLowerCase(Locale.ROOT);
            if (lowerName.startsWith("sqlite_") || lowerName.startsWith("sys_idx_")) {
                return true;
            }
        }
        if (schema != null) {
            var upperSchema = schema.toUpperCase(Locale.ROOT);
            return upperSchema.equals("INFORMATION_SCHEMA")
                    || upperSchema.equals("PG_CATALOG")
                    || upperSchema.equals("SYSTEM_LOBS")
                    || upperSchema.startsWith("SYS");
        }
        return false;
    }

}
