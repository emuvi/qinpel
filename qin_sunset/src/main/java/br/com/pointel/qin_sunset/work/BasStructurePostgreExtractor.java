package br.com.pointel.qin_sunset.work;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.Collections;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.List;
import java.util.Set;

/** Extracts PostgreSQL structure definitions from system catalogs. */
public class BasStructurePostgreExtractor extends BasStructureExtractor {

    private static final Set<BasStructureKind> SUPPORTED = Collections.unmodifiableSet(EnumSet.of(
            BasStructureKind.SCHEMA,
            BasStructureKind.EXTENSION,
            BasStructureKind.DOMAIN,
            BasStructureKind.TYPE,
            BasStructureKind.SEQUENCE,
            BasStructureKind.TABLE,
            BasStructureKind.INDEX,
            BasStructureKind.VIEW,
            BasStructureKind.MATERIALIZED_VIEW,
            BasStructureKind.FUNCTION,
            BasStructureKind.PROCEDURE,
            BasStructureKind.TRIGGER));

    private static final String SCHEMA_FILTER =
            "nspname NOT IN ('pg_catalog', 'information_schema', 'pg_toast') "
                    + "AND nspname NOT LIKE 'pg_temp_%' "
                    + "AND nspname NOT LIKE 'pg_toast_temp_%'";

    @Override
    public Set<BasStructureKind> supportedKinds() {
        return SUPPORTED;
    }

    @Override
    public List<BasStructureItem> extract(Connection conn) throws Exception {
        var items = new ArrayList<BasStructureItem>();
        extractSchemas(conn, items);
        extractExtensions(conn, items);
        extractDomains(conn, items);
        extractTypes(conn, items);
        extractSequences(conn, items);
        extractTables(conn, items);
        extractIndexes(conn, items);
        extractViews(conn, items);
        extractRoutines(conn, items);
        extractTriggers(conn, items);
        return items;
    }

    private void extractSchemas(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT nspname FROM pg_namespace WHERE " + SCHEMA_FILTER
                + " AND nspname <> 'public' ORDER BY nspname";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String schema = rs.getString(1);
                items.add(new BasStructureItem(
                        BasStructureKind.SCHEMA, null, schema, null,
                        "CREATE SCHEMA " + quoteIdent(schema) + ";"));
            }
        }
    }

    private void extractExtensions(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT e.extname, n.nspname, e.extversion "
                + "FROM pg_extension e "
                + "JOIN pg_namespace n ON n.oid = e.extnamespace "
                + "WHERE e.extname <> 'plpgsql' "
                + "ORDER BY e.extname";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String name = rs.getString(1);
                String schema = rs.getString(2);
                var ddl = "CREATE EXTENSION IF NOT EXISTS " + quoteIdent(name)
                        + " WITH SCHEMA " + quoteIdent(schema) + ";";
                items.add(new BasStructureItem(BasStructureKind.EXTENSION, null, name, null, ddl));
            }
        }
    }

    private void extractDomains(Connection conn, List<BasStructureItem> items) throws Exception {
        var constraintsByType = new HashMap<Long, List<String>>();
        String cSql = "SELECT contypid, pg_get_constraintdef(oid, true) "
                + "FROM pg_constraint WHERE contypid <> 0 ORDER BY contypid, conname";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(cSql)) {
            while (rs.next()) {
                constraintsByType.computeIfAbsent(rs.getLong(1), k -> new ArrayList<>())
                        .add(rs.getString(2));
            }
        }

        String sql = "SELECT t.oid, n.nspname, t.typname, pg_catalog.format_type(t.typbasetype, t.typtypmod) AS base_type, "
                + "t.typdefault, t.typnotnull "
                + "FROM pg_type t "
                + "JOIN pg_namespace n ON n.oid = t.typnamespace "
                + "WHERE t.typtype = 'd' AND " + SCHEMA_FILTER + " "
                + "AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = t.oid AND d.deptype = 'e') "
                + "ORDER BY n.nspname, t.typname";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                long oid = rs.getLong("oid");
                String schema = rs.getString("nspname");
                String name = rs.getString("typname");
                String baseType = rs.getString("base_type");
                String defVal = trimToNull(rs.getString("typdefault"));
                boolean notNull = rs.getBoolean("typnotnull");
                var sb = new StringBuilder("CREATE DOMAIN ")
                        .append(formatTableName(schema, name))
                        .append(" AS ").append(baseType);
                if (defVal != null) {
                    sb.append(" DEFAULT ").append(defVal);
                }
                if (notNull) {
                    sb.append(" NOT NULL");
                }
                var cons = constraintsByType.get(oid);
                if (cons != null) {
                    for (var c : cons) {
                        sb.append(" ").append(c);
                    }
                }
                sb.append(";");
                items.add(new BasStructureItem(BasStructureKind.DOMAIN, schema, name, null, sb.toString()));
            }
        }
    }

    private void extractTypes(Connection conn, List<BasStructureItem> items) throws Exception {
        // Enum values
        var enumVals = new HashMap<Long, List<String>>();
        String eSql = "SELECT enumtypid, enumlabel FROM pg_enum ORDER BY enumtypid, enumsortorder";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(eSql)) {
            while (rs.next()) {
                enumVals.computeIfAbsent(rs.getLong(1), k -> new ArrayList<>())
                        .add("'" + rs.getString(2).replace("'", "''") + "'");
            }
        }

        // Composite attributes
        var compAttrs = new HashMap<Long, List<String>>();
        String aSql = "SELECT a.attrelid, a.attname, pg_catalog.format_type(a.atttypid, a.atttypmod) "
                + "FROM pg_attribute a "
                + "JOIN pg_class c ON c.oid = a.attrelid "
                + "WHERE c.relkind = 'c' AND a.attnum > 0 AND NOT a.attisdropped "
                + "ORDER BY a.attrelid, a.attnum";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(aSql)) {
            while (rs.next()) {
                compAttrs.computeIfAbsent(rs.getLong(1), k -> new ArrayList<>())
                        .add("    " + rs.getString(2) + " " + rs.getString(3));
            }
        }

        // Range subtypes
        var rangeSubtypes = new HashMap<Long, String>();
        String rSql = "SELECT rngtypid, pg_catalog.format_type(rngsubtype, -1) FROM pg_range";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(rSql)) {
            while (rs.next()) {
                rangeSubtypes.put(rs.getLong(1), rs.getString(2));
            }
        }

        String sql = "SELECT t.oid, t.typrelid, n.nspname, t.typname, t.typtype "
                + "FROM pg_type t "
                + "JOIN pg_namespace n ON n.oid = t.typnamespace "
                + "LEFT JOIN pg_class c ON c.oid = t.typrelid "
                + "WHERE " + SCHEMA_FILTER + " "
                + "AND (t.typtype IN ('e', 'r') OR (t.typtype = 'c' AND c.relkind = 'c')) "
                + "AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = t.oid AND d.deptype = 'e') "
                + "ORDER BY n.nspname, t.typname";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                long oid = rs.getLong("oid");
                long relid = rs.getLong("typrelid");
                String schema = rs.getString("nspname");
                String name = rs.getString("typname");
                String typtype = rs.getString("typtype");
                String fullName = formatTableName(schema, name);
                String ddl;
                if ("e".equals(typtype)) {
                    var vals = enumVals.getOrDefault(oid, List.of());
                    ddl = "CREATE TYPE " + fullName + " AS ENUM (" + String.join(", ", vals) + ");";
                } else if ("c".equals(typtype)) {
                    var attrs = compAttrs.getOrDefault(relid, List.of());
                    ddl = "CREATE TYPE " + fullName + " AS (\n" + String.join(",\n", attrs) + "\n);";
                } else {
                    String subtype = rangeSubtypes.getOrDefault(oid, "text");
                    ddl = "CREATE TYPE " + fullName + " AS RANGE (\n    subtype = " + subtype + "\n);";
                }
                items.add(new BasStructureItem(BasStructureKind.TYPE, schema, name, null, ddl));
            }
        }
    }

    private void extractSequences(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT n.nspname, c.relname, pg_catalog.format_type(s.seqtypid, -1) AS data_type, "
                + "s.seqstart, s.seqincrement, s.seqmin, s.seqmax, s.seqcache, s.seqcycle "
                + "FROM pg_sequence s "
                + "JOIN pg_class c ON c.oid = s.seqrelid "
                + "JOIN pg_namespace n ON n.oid = c.relnamespace "
                + "WHERE c.relkind = 'S' AND " + SCHEMA_FILTER + " "
                + "AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = c.oid AND d.deptype = 'e') "
                + "ORDER BY n.nspname, c.relname";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String schema = rs.getString("nspname");
                String name = rs.getString("relname");
                var sb = new StringBuilder("CREATE SEQUENCE ")
                        .append(formatTableName(schema, name))
                        .append(" AS ").append(rs.getString("data_type"))
                        .append(" START WITH ").append(rs.getLong("seqstart"))
                        .append(" INCREMENT BY ").append(rs.getLong("seqincrement"))
                        .append(" MINVALUE ").append(rs.getLong("seqmin"))
                        .append(" MAXVALUE ").append(rs.getLong("seqmax"))
                        .append(" CACHE ").append(rs.getLong("seqcache"));
                if (rs.getBoolean("seqcycle")) {
                    sb.append(" CYCLE");
                }
                sb.append(";");
                items.add(new BasStructureItem(BasStructureKind.SEQUENCE, schema, name, null, sb.toString()));
            }
        }
    }

    private void extractTables(Connection conn, List<BasStructureItem> items) throws Exception {
        var colsByTable = new HashMap<Long, List<String>>();
        String cSql = "SELECT a.attrelid, a.attname, pg_catalog.format_type(a.atttypid, a.atttypmod) AS col_type, "
                + "a.attnotnull, pg_get_expr(ad.adbin, ad.adrelid) AS col_def, a.attidentity, a.attgenerated "
                + "FROM pg_attribute a "
                + "JOIN pg_class c ON c.oid = a.attrelid "
                + "JOIN pg_namespace n ON n.oid = c.relnamespace "
                + "LEFT JOIN pg_attrdef ad ON ad.adrelid = a.attrelid AND ad.adnum = a.attnum "
                + "WHERE c.relkind IN ('r', 'p') AND " + SCHEMA_FILTER + " "
                + "AND a.attnum > 0 AND NOT a.attisdropped "
                + "ORDER BY a.attrelid, a.attnum";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(cSql)) {
            while (rs.next()) {
                long relid = rs.getLong("attrelid");
                String colName = rs.getString("attname");
                String colType = rs.getString("col_type");
                boolean notNull = rs.getBoolean("attnotnull");
                String colDef = trimToNull(rs.getString("col_def"));
                String identity = trimToNull(rs.getString("attidentity"));
                String generated = trimToNull(rs.getString("attgenerated"));

                var col = new StringBuilder("    ").append(colName).append(" ").append(colType);
                if ("a".equals(identity)) {
                    col.append(" GENERATED ALWAYS AS IDENTITY");
                } else if ("d".equals(identity)) {
                    col.append(" GENERATED BY DEFAULT AS IDENTITY");
                } else if ("s".equals(generated) && colDef != null) {
                    col.append(" GENERATED ALWAYS AS (").append(colDef).append(") STORED");
                } else if (colDef != null) {
                    col.append(" DEFAULT ").append(colDef);
                }
                if (notNull) {
                    col.append(" NOT NULL");
                }
                colsByTable.computeIfAbsent(relid, k -> new ArrayList<>()).add(col.toString());
            }
        }

        var consByTable = new HashMap<Long, List<String>>();
        String conSql = "SELECT con.conrelid, con.conname, con.contype, pg_get_constraintdef(con.oid, true) AS condef "
                + "FROM pg_constraint con "
                + "JOIN pg_class c ON c.oid = con.conrelid "
                + "JOIN pg_namespace n ON n.oid = c.relnamespace "
                + "WHERE c.relkind IN ('r', 'p') AND " + SCHEMA_FILTER + " "
                + "ORDER BY con.conrelid, "
                + "CASE con.contype WHEN 'p' THEN 1 WHEN 'u' THEN 2 WHEN 'f' THEN 3 WHEN 'c' THEN 4 ELSE 5 END, "
                + "con.conname";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(conSql)) {
            while (rs.next()) {
                long relid = rs.getLong("conrelid");
                String conName = rs.getString("conname");
                String conDef = rs.getString("condef");
                consByTable.computeIfAbsent(relid, k -> new ArrayList<>())
                        .add("    CONSTRAINT " + conName + " " + conDef);
            }
        }

        String tSql = "SELECT c.oid, n.nspname, c.relname, c.relkind, "
                + "pg_get_partkeydef(c.oid) AS partkey "
                + "FROM pg_class c "
                + "JOIN pg_namespace n ON n.oid = c.relnamespace "
                + "WHERE c.relkind IN ('r', 'p') AND " + SCHEMA_FILTER + " "
                + "AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = c.oid AND d.deptype = 'e') "
                + "ORDER BY n.nspname, c.relname";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(tSql)) {
            while (rs.next()) {
                long oid = rs.getLong("oid");
                String schema = rs.getString("nspname");
                String name = rs.getString("relname");
                String partKey = trimToNull(rs.getString("partkey"));
                var lines = new ArrayList<String>();
                lines.addAll(colsByTable.getOrDefault(oid, List.of()));
                lines.addAll(consByTable.getOrDefault(oid, List.of()));
                var sb = new StringBuilder("CREATE TABLE ")
                        .append(formatTableName(schema, name))
                        .append(" (\n")
                        .append(String.join(",\n", lines))
                        .append("\n)");
                if (partKey != null) {
                    sb.append(" PARTITION BY ").append(partKey);
                }
                sb.append(";");
                items.add(new BasStructureItem(BasStructureKind.TABLE, schema, name, null, sb.toString()));
            }
        }
    }

    private void extractIndexes(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT n.nspname, ic.relname, pg_get_indexdef(i.indexrelid) AS idxdef "
                + "FROM pg_index i "
                + "JOIN pg_class ic ON ic.oid = i.indexrelid "
                + "JOIN pg_class tc ON tc.oid = i.indrelid "
                + "JOIN pg_namespace n ON n.oid = tc.relnamespace "
                + "WHERE " + SCHEMA_FILTER + " "
                + "AND NOT EXISTS (SELECT 1 FROM pg_constraint con WHERE con.conindid = i.indexrelid) "
                + "AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = ic.oid AND d.deptype = 'e') "
                + "ORDER BY n.nspname, ic.relname";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String schema = rs.getString("nspname");
                String name = rs.getString("relname");
                String def = normalizeDdl(rs.getString("idxdef"));
                items.add(new BasStructureItem(BasStructureKind.INDEX, schema, name, null, def));
            }
        }
    }

    private void extractViews(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT n.nspname, c.relname, c.relkind, pg_get_viewdef(c.oid, true) AS viewdef "
                + "FROM pg_class c "
                + "JOIN pg_namespace n ON n.oid = c.relnamespace "
                + "WHERE c.relkind IN ('v', 'm') AND " + SCHEMA_FILTER + " "
                + "AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = c.oid AND d.deptype = 'e') "
                + "ORDER BY n.nspname, c.relname";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String schema = rs.getString("nspname");
                String name = rs.getString("relname");
                String relkind = rs.getString("relkind");
                String def = rs.getString("viewdef");
                if ("m".equals(relkind)) {
                    var ddl = normalizeDdl("CREATE MATERIALIZED VIEW " + formatTableName(schema, name) + " AS\n" + def);
                    items.add(new BasStructureItem(BasStructureKind.MATERIALIZED_VIEW, schema, name, null, ddl));
                } else {
                    var ddl = normalizeDdl("CREATE VIEW " + formatTableName(schema, name) + " AS\n" + def);
                    items.add(new BasStructureItem(BasStructureKind.VIEW, schema, name, null, ddl));
                }
            }
        }
    }

    private void extractRoutines(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT n.nspname, p.proname, p.prokind, "
                + "pg_get_function_identity_arguments(p.oid) AS sig, "
                + "pg_get_functiondef(p.oid) AS def "
                + "FROM pg_proc p "
                + "JOIN pg_namespace n ON n.oid = p.pronamespace "
                + "WHERE p.prokind IN ('f', 'p', 'w') AND " + SCHEMA_FILTER + " "
                + "AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = p.oid AND d.deptype = 'e') "
                + "ORDER BY n.nspname, p.proname, sig";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String schema = rs.getString("nspname");
                String name = rs.getString("proname");
                String kindFlag = rs.getString("prokind");
                String sig = trimToNull(rs.getString("sig"));
                String def = normalizeDdl(readText(rs, "def"));
                var kind = "p".equals(kindFlag) ? BasStructureKind.PROCEDURE : BasStructureKind.FUNCTION;
                items.add(new BasStructureItem(kind, schema, name, sig, def));
            }
        }
    }

    private void extractTriggers(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT n.nspname, t.tgname, pg_get_triggerdef(t.oid, true) AS tgdef "
                + "FROM pg_trigger t "
                + "JOIN pg_class c ON c.oid = t.tgrelid "
                + "JOIN pg_namespace n ON n.oid = c.relnamespace "
                + "WHERE NOT t.tgisinternal AND " + SCHEMA_FILTER + " "
                + "ORDER BY n.nspname, c.relname, t.tgname";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String schema = rs.getString("nspname");
                String name = rs.getString("tgname");
                String def = normalizeDdl(rs.getString("tgdef"));
                items.add(new BasStructureItem(BasStructureKind.TRIGGER, schema, name, null, def));
            }
        }
    }

    private static String quoteIdent(String ident) {
        return "\"" + ident.replace("\"", "\"\"") + "\"";
    }

}
