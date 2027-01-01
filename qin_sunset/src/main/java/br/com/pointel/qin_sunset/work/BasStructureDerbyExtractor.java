package br.com.pointel.qin_sunset.work;

import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/** Extracts Derby structure definitions from system catalogs and JDBC metadata. */
public class BasStructureDerbyExtractor extends BasStructureExtractor {

    private static final Set<BasStructureKind> SUPPORTED = Collections.unmodifiableSet(EnumSet.of(
            BasStructureKind.SCHEMA,
            BasStructureKind.TYPE,
            BasStructureKind.SEQUENCE,
            BasStructureKind.TABLE,
            BasStructureKind.INDEX,
            BasStructureKind.VIEW,
            BasStructureKind.FUNCTION,
            BasStructureKind.PROCEDURE,
            BasStructureKind.TRIGGER));

    @Override
    public Set<BasStructureKind> supportedKinds() {
        return SUPPORTED;
    }

    @Override
    public List<BasStructureItem> extract(Connection conn) throws Exception {
        var items = new ArrayList<BasStructureItem>();
        extractSchemas(conn, items);
        extractAliases(conn, items);
        extractSequences(conn, items);
        extractTables(conn, items);
        extractIndexes(conn, items);
        extractViews(conn, items);
        extractTriggers(conn, items);
        return items;
    }

    private static boolean isSystemSchema(String schema) {
        if (schema == null) {
            return true;
        }
        var upper = schema.toUpperCase(Locale.ROOT);
        return upper.startsWith("SYS") || "SQLJ".equals(upper) || "NULLID".equals(upper);
    }

    private void extractSchemas(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT SCHEMANAME FROM SYS.SYSSCHEMAS ORDER BY SCHEMANAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String schema = trimToNull(rs.getString("SCHEMANAME"));
                if (schema == null || isSystemSchema(schema) || "APP".equalsIgnoreCase(schema)) {
                    continue;
                }
                items.add(new BasStructureItem(
                        BasStructureKind.SCHEMA, null, schema, null,
                        "CREATE SCHEMA " + schema + ";"));
            }
        }
    }

    private void extractAliases(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT s.SCHEMANAME, a.ALIAS, a.ALIASTYPE, a.JAVACLASSNAME, a.ALIASINFO "
                + "FROM SYS.SYSALIASES a "
                + "JOIN SYS.SYSSCHEMAS s ON s.SCHEMAID = a.SCHEMAID "
                + "WHERE a.ALIASTYPE IN ('A', 'F', 'P') "
                + "ORDER BY s.SCHEMANAME, a.ALIASTYPE, a.ALIAS";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String schema = trimToNull(rs.getString("SCHEMANAME"));
                String alias = trimToNull(rs.getString("ALIAS"));
                String type = trimToNull(rs.getString("ALIASTYPE"));
                String javaClass = trimToNull(rs.getString("JAVACLASSNAME"));
                String info = trimToNull(readText(rs, "ALIASINFO"));
                if (alias == null || type == null || isSystemSchema(schema)) {
                    continue;
                }
                var fullName = formatTableName(schema, alias);
                if ("A".equalsIgnoreCase(type)) {
                    var ddl = "CREATE TYPE " + fullName + " EXTERNAL NAME '" + (javaClass != null ? javaClass : "") + "' LANGUAGE JAVA;";
                    items.add(new BasStructureItem(BasStructureKind.TYPE, schema, alias, null, ddl));
                } else if ("F".equalsIgnoreCase(type)) {
                    var ddl = buildRoutineDdl("FUNCTION", fullName, javaClass, info);
                    items.add(new BasStructureItem(BasStructureKind.FUNCTION, schema, alias, null, normalizeDdl(ddl)));
                } else if ("P".equalsIgnoreCase(type)) {
                    var ddl = buildRoutineDdl("PROCEDURE", fullName, javaClass, info);
                    items.add(new BasStructureItem(BasStructureKind.PROCEDURE, schema, alias, null, normalizeDdl(ddl)));
                }
            }
        }
    }

    private static String buildRoutineDdl(String kind, String fullName, String javaClass, String info) {
        var sb = new StringBuilder("CREATE ").append(kind).append(" ").append(fullName);
        if (info != null && !info.isBlank()) {
            var trimmed = info.trim();
            if (trimmed.startsWith("(")) {
                sb.append(trimmed);
            } else {
                sb.append("() -- ").append(trimmed);
            }
        } else {
            sb.append("()");
        }
        sb.append("\nLANGUAGE JAVA");
        if (javaClass != null && !javaClass.isBlank()) {
            sb.append("\nEXTERNAL NAME '").append(javaClass).append("'");
        }
        return sb.toString();
    }

    private void extractSequences(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT s.SCHEMANAME, q.SEQUENCENAME, q.SEQUENCEDATATYPE, q.STARTVALUE, q.INCREMENT, "
                + "q.MINIMUMVALUE, q.MAXIMUMVALUE, q.CYCLEOPTION "
                + "FROM SYS.SYSSEQUENCES q "
                + "JOIN SYS.SYSSCHEMAS s ON s.SCHEMAID = q.SCHEMAID "
                + "ORDER BY s.SCHEMANAME, q.SEQUENCENAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String schema = trimToNull(rs.getString("SCHEMANAME"));
                String name = trimToNull(rs.getString("SEQUENCENAME"));
                if (name == null || isSystemSchema(schema)) {
                    continue;
                }
                String dataType = trimToNull(readText(rs, "SEQUENCEDATATYPE"));
                String start = trimToNull(rs.getString("STARTVALUE"));
                String inc = trimToNull(rs.getString("INCREMENT"));
                String minVal = trimToNull(rs.getString("MINIMUMVALUE"));
                String maxVal = trimToNull(rs.getString("MAXIMUMVALUE"));
                String cycle = trimToNull(rs.getString("CYCLEOPTION"));

                var sb = new StringBuilder("CREATE SEQUENCE ").append(formatTableName(schema, name));
                if (dataType != null) {
                    sb.append(" AS ").append(dataType);
                }
                if (start != null) {
                    sb.append(" START WITH ").append(start);
                }
                if (inc != null) {
                    sb.append(" INCREMENT BY ").append(inc);
                }
                if (minVal != null) {
                    sb.append(" MINVALUE ").append(minVal);
                }
                if (maxVal != null) {
                    sb.append(" MAXVALUE ").append(maxVal);
                }
                if ("Y".equalsIgnoreCase(cycle)) {
                    sb.append(" CYCLE");
                }
                sb.append(";");
                items.add(new BasStructureItem(BasStructureKind.SEQUENCE, schema, name, null, sb.toString()));
            }
        }
    }

    private void extractTables(Connection conn, List<BasStructureItem> items) throws Exception {
        record TableRow(String tableId, String schema, String name) {
        }
        var tables = new ArrayList<TableRow>();
        String tSql = "SELECT t.TABLEID, s.SCHEMANAME, t.TABLENAME "
                + "FROM SYS.SYSTABLES t "
                + "JOIN SYS.SYSSCHEMAS s ON s.SCHEMAID = t.SCHEMAID "
                + "WHERE t.TABLETYPE = 'T' "
                + "ORDER BY s.SCHEMANAME, t.TABLENAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(tSql)) {
            while (rs.next()) {
                String schema = trimToNull(rs.getString("SCHEMANAME"));
                String name = trimToNull(rs.getString("TABLENAME"));
                if (name != null && !isSystemSchema(schema)) {
                    tables.add(new TableRow(rs.getString("TABLEID"), schema, name));
                }
            }
        }

        // Preload columns
        var colsByTableId = new HashMap<String, List<String>>();
        String cSql = "SELECT c.REFERENCEID, c.COLUMNNUMBER, c.COLUMNNAME, c.COLUMNDATATYPE, "
                + "c.COLUMNDEFAULT, c.AUTOINCREMENTSTART, c.AUTOINCREMENTINC "
                + "FROM SYS.SYSCOLUMNS c "
                + "JOIN SYS.SYSTABLES t ON t.TABLEID = c.REFERENCEID "
                + "WHERE t.TABLETYPE = 'T' "
                + "ORDER BY c.REFERENCEID, c.COLUMNNUMBER";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(cSql)) {
            while (rs.next()) {
                String tableId = rs.getString("REFERENCEID");
                String colName = rs.getString("COLUMNNAME");
                String dataType = trimToNull(readText(rs, "COLUMNDATATYPE"));
                String defVal = trimToNull(readText(rs, "COLUMNDEFAULT"));
                Long autoStart = getNullableLong(rs, "AUTOINCREMENTSTART");
                Long autoInc = getNullableLong(rs, "AUTOINCREMENTINC");

                boolean isNotNull = false;
                String baseType = dataType != null ? dataType : "VARCHAR";
                if (baseType.toUpperCase(Locale.ROOT).endsWith(" NOT NULL")) {
                    isNotNull = true;
                    baseType = baseType.substring(0, baseType.length() - " NOT NULL".length()).trim();
                }

                var col = new StringBuilder("    ").append(colName).append(" ").append(baseType);
                if (autoStart != null && autoInc != null) {
                    col.append(" GENERATED BY DEFAULT AS IDENTITY (START WITH ")
                            .append(autoStart).append(", INCREMENT BY ").append(autoInc).append(")");
                } else if (defVal != null) {
                    if (defVal.toUpperCase(Locale.ROOT).startsWith("AUTOINCREMENT:")) {
                        col.append(" GENERATED BY DEFAULT AS IDENTITY");
                    } else {
                        col.append(" DEFAULT ").append(defVal);
                    }
                }
                if (isNotNull) {
                    col.append(" NOT NULL");
                }
                colsByTableId.computeIfAbsent(tableId, k -> new ArrayList<>()).add(col.toString());
            }
        }

        // Preload check constraints
        var checksByTableId = new HashMap<String, List<String>>();
        String chSql = "SELECT c.TABLEID, c.CONSTRAINTNAME, ch.CHECKDEFINITION "
                + "FROM SYS.SYSCONSTRAINTS c "
                + "JOIN SYS.SYSCHECKS ch ON ch.CONSTRAINTID = c.CONSTRAINTID "
                + "ORDER BY c.TABLEID, c.CONSTRAINTNAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(chSql)) {
            while (rs.next()) {
                String tableId = rs.getString("TABLEID");
                String name = trimToNull(rs.getString("CONSTRAINTNAME"));
                String def = trimToNull(readText(rs, "CHECKDEFINITION"));
                if (def == null) {
                    continue;
                }
                String prefix = (name != null && !name.toUpperCase(Locale.ROOT).startsWith("SQL"))
                        ? "CONSTRAINT " + name + " "
                        : "";
                checksByTableId.computeIfAbsent(tableId, k -> new ArrayList<>())
                        .add("    " + prefix + "CHECK (" + def + ")");
            }
        }

        var meta = conn.getMetaData();
        for (var t : tables) {
            var lines = new ArrayList<String>();
            lines.addAll(colsByTableId.getOrDefault(t.tableId(), List.of()));

            // Primary Key
            record PkCol(int seq, String name) {
            }
            String pkName = null;
            var pkCols = new ArrayList<PkCol>();
            try (ResultSet rs = meta.getPrimaryKeys(null, t.schema(), t.name())) {
                while (rs.next()) {
                    if (pkName == null) {
                        pkName = trimToNull(rs.getString("PK_NAME"));
                    }
                    pkCols.add(new PkCol(rs.getInt("KEY_SEQ"), rs.getString("COLUMN_NAME")));
                }
            }
            if (!pkCols.isEmpty()) {
                pkCols.sort(Comparator.comparingInt(PkCol::seq));
                var sb = new StringBuilder("    ");
                if (pkName != null && !pkName.toUpperCase(Locale.ROOT).startsWith("SQL")) {
                    sb.append("CONSTRAINT ").append(pkName).append(" ");
                }
                sb.append("PRIMARY KEY (");
                for (int i = 0; i < pkCols.size(); i++) {
                    if (i > 0) {
                        sb.append(", ");
                    }
                    sb.append(pkCols.get(i).name());
                }
                sb.append(")");
                lines.add(sb.toString());
            }

            // Unique constraints (non-PK constraint indexes)
            var uniqueConstraintNames = new LinkedHashMap<String, String>();
            String uSql = "SELECT c.CONSTRAINTNAME, cg.CONGLOMERATENAME "
                    + "FROM SYS.SYSCONSTRAINTS c "
                    + "JOIN SYS.SYSKEYS k ON k.CONSTRAINTID = c.CONSTRAINTID "
                    + "JOIN SYS.SYSCONGLOMERATES cg ON cg.CONGLOMERATEID = k.CONGLOMERATEID "
                    + "WHERE c.TABLEID = '" + t.tableId().replace("'", "''") + "' AND c.TYPE = 'U' "
                    + "ORDER BY c.CONSTRAINTNAME";
            try (Statement stmt = conn.createStatement();
                 ResultSet rs = stmt.executeQuery(uSql)) {
                while (rs.next()) {
                    uniqueConstraintNames.put(
                            trimToNull(rs.getString("CONGLOMERATENAME")),
                            trimToNull(rs.getString("CONSTRAINTNAME")));
                }
            }
            if (!uniqueConstraintNames.isEmpty()) {
                var idxMap = readJdbcIndexes(meta, null, t.schema(), t.name());
                for (var entry : uniqueConstraintNames.entrySet()) {
                    var cols = idxMap.get(entry.getKey());
                    if (cols != null && !cols.isEmpty()) {
                        var sb = new StringBuilder("    ");
                        String uName = entry.getValue();
                        if (uName != null && !uName.toUpperCase(Locale.ROOT).startsWith("SQL")) {
                            sb.append("CONSTRAINT ").append(uName).append(" ");
                        }
                        sb.append("UNIQUE (");
                        for (int i = 0; i < cols.size(); i++) {
                            if (i > 0) {
                                sb.append(", ");
                            }
                            sb.append(cols.get(i).columnName());
                        }
                        sb.append(")");
                        lines.add(sb.toString());
                    }
                }
            }

            // Foreign Keys
            record FkCol(int seq, String fkCol, String pkCol) {
            }
            class FkDef {
                String name;
                String pkSchema;
                String pkTable;
                short updateRule;
                short deleteRule;
                final List<FkCol> columns = new ArrayList<>();
            }
            var fks = new LinkedHashMap<String, FkDef>();
            try (ResultSet rs = meta.getImportedKeys(null, t.schema(), t.name())) {
                while (rs.next()) {
                    String fkName = trimToNull(rs.getString("FK_NAME"));
                    String pkSchema = trimToNull(rs.getString("PKTABLE_SCHEM"));
                    String pkTable = rs.getString("PKTABLE_NAME");
                    String key = fkName != null ? fkName : (pkSchema + "." + pkTable);
                    var fk = fks.computeIfAbsent(key, k -> {
                        var d = new FkDef();
                        d.name = fkName;
                        d.pkSchema = pkSchema;
                        d.pkTable = pkTable;
                        return d;
                    });
                    fk.updateRule = rs.getShort("UPDATE_RULE");
                    fk.deleteRule = rs.getShort("DELETE_RULE");
                    fk.columns.add(new FkCol(rs.getInt("KEY_SEQ"), rs.getString("FKCOLUMN_NAME"), rs.getString("PKCOLUMN_NAME")));
                }
            }
            for (var fk : fks.values()) {
                fk.columns.sort(Comparator.comparingInt(FkCol::seq));
                var sb = new StringBuilder("    ");
                if (fk.name != null && !fk.name.toUpperCase(Locale.ROOT).startsWith("SQL")) {
                    sb.append("CONSTRAINT ").append(fk.name).append(" ");
                }
                sb.append("FOREIGN KEY (");
                for (int i = 0; i < fk.columns.size(); i++) {
                    if (i > 0) {
                        sb.append(", ");
                    }
                    sb.append(fk.columns.get(i).fkCol());
                }
                sb.append(") REFERENCES ").append(formatTableName(fk.pkSchema, fk.pkTable)).append(" (");
                for (int i = 0; i < fk.columns.size(); i++) {
                    if (i > 0) {
                        sb.append(", ");
                    }
                    sb.append(fk.columns.get(i).pkCol());
                }
                sb.append(")");
                var onUpdate = formatFkRule(fk.updateRule);
                if (onUpdate != null) {
                    sb.append(" ON UPDATE ").append(onUpdate);
                }
                var onDelete = formatFkRule(fk.deleteRule);
                if (onDelete != null) {
                    sb.append(" ON DELETE ").append(onDelete);
                }
                lines.add(sb.toString());
            }

            // Check constraints
            lines.addAll(checksByTableId.getOrDefault(t.tableId(), List.of()));

            var sb = new StringBuilder("CREATE TABLE ")
                    .append(formatTableName(t.schema(), t.name()))
                    .append(" (\n")
                    .append(String.join(",\n", lines))
                    .append("\n);");
            items.add(new BasStructureItem(BasStructureKind.TABLE, t.schema(), t.name(), null, sb.toString()));
        }
    }

    private void extractIndexes(Connection conn, List<BasStructureItem> items) throws Exception {
        var meta = conn.getMetaData();
        String sql = "SELECT s.SCHEMANAME, t.TABLENAME, cg.CONGLOMERATENAME "
                + "FROM SYS.SYSCONGLOMERATES cg "
                + "JOIN SYS.SYSTABLES t ON t.TABLEID = cg.TABLEID "
                + "JOIN SYS.SYSSCHEMAS s ON s.SCHEMAID = cg.SCHEMAID "
                + "WHERE cg.ISINDEX = true AND cg.ISCONSTRAINT = false AND t.TABLETYPE = 'T' "
                + "ORDER BY s.SCHEMANAME, t.TABLENAME, cg.CONGLOMERATENAME";
        var cache = new HashMap<String, java.util.Map<String, List<IndexCol>>>();
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String schema = trimToNull(rs.getString("SCHEMANAME"));
                String table = trimToNull(rs.getString("TABLENAME"));
                String indexName = trimToNull(rs.getString("CONGLOMERATENAME"));
                if (table == null || indexName == null || isSystemSchema(schema)) {
                    continue;
                }
                var tKey = schema + "." + table;
                var idxMap = cache.get(tKey);
                if (idxMap == null) {
                    idxMap = readJdbcIndexes(meta, null, schema, table);
                    cache.put(tKey, idxMap);
                }
                var cols = idxMap.get(indexName);
                if (cols != null && !cols.isEmpty()) {
                    var ddl = buildIndexDdl(schema, table, indexName, cols.get(0).unique(), cols);
                    items.add(new BasStructureItem(BasStructureKind.INDEX, schema, indexName, null, ddl));
                }
            }
        }
    }

    private void extractViews(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT s.SCHEMANAME, t.TABLENAME, v.VIEWDEFINITION "
                + "FROM SYS.SYSVIEWS v "
                + "JOIN SYS.SYSTABLES t ON t.TABLEID = v.TABLEID "
                + "JOIN SYS.SYSSCHEMAS s ON s.SCHEMAID = t.SCHEMAID "
                + "ORDER BY s.SCHEMANAME, t.TABLENAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String schema = trimToNull(rs.getString("SCHEMANAME"));
                String name = trimToNull(rs.getString("TABLENAME"));
                String def = trimToNull(readText(rs, "VIEWDEFINITION"));
                if (name == null || def == null || isSystemSchema(schema)) {
                    continue;
                }
                String ddl = def.toUpperCase(Locale.ROOT).startsWith("CREATE ")
                        ? normalizeDdl(def)
                        : normalizeDdl("CREATE VIEW " + formatTableName(schema, name) + " AS\n" + def);
                items.add(new BasStructureItem(BasStructureKind.VIEW, schema, name, null, ddl));
            }
        }
    }

    private void extractTriggers(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT s.SCHEMANAME AS TRIG_SCHEMA, tr.TRIGGERNAME, ts.SCHEMANAME AS TBL_SCHEMA, "
                + "t.TABLENAME, tr.EVENT, tr.FIRINGTIME, tr.TYPE, tr.TRIGGERDEFINITION, "
                + "tr.REFERENCINGOLD, tr.REFERENCINGNEW, tr.OLDREFERENCINGNAME, tr.NEWREFERENCINGNAME "
                + "FROM SYS.SYSTRIGGERS tr "
                + "JOIN SYS.SYSSCHEMAS s ON s.SCHEMAID = tr.SCHEMAID "
                + "JOIN SYS.SYSTABLES t ON t.TABLEID = tr.TABLEID "
                + "JOIN SYS.SYSSCHEMAS ts ON ts.SCHEMAID = t.SCHEMAID "
                + "ORDER BY s.SCHEMANAME, tr.TRIGGERNAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String schema = trimToNull(rs.getString("TRIG_SCHEMA"));
                String name = trimToNull(rs.getString("TRIGGERNAME"));
                if (name == null || isSystemSchema(schema)) {
                    continue;
                }
                String tblSchema = trimToNull(rs.getString("TBL_SCHEMA"));
                String tblName = trimToNull(rs.getString("TABLENAME"));
                String event = trimToNull(rs.getString("EVENT"));
                String firing = trimToNull(rs.getString("FIRINGTIME"));
                String type = trimToNull(rs.getString("TYPE"));
                String def = trimToNull(readText(rs, "TRIGGERDEFINITION"));
                boolean refOld = rs.getBoolean("REFERENCINGOLD");
                boolean refNew = rs.getBoolean("REFERENCINGNEW");
                String oldRefName = trimToNull(rs.getString("OLDREFERENCINGNAME"));
                String newRefName = trimToNull(rs.getString("NEWREFERENCINGNAME"));

                String eventWord = switch (event != null ? event.toUpperCase(Locale.ROOT) : "") {
                    case "I" -> "INSERT";
                    case "U" -> "UPDATE";
                    case "D" -> "DELETE";
                    default -> "INSERT";
                };
                String timeWord = "B".equalsIgnoreCase(firing) ? "NO CASCADE BEFORE" : "AFTER";
                String rowStmt = "R".equalsIgnoreCase(type) ? "ROW" : "STATEMENT";

                var sb = new StringBuilder("CREATE TRIGGER ")
                        .append(formatTableName(schema, name))
                        .append(" ").append(timeWord)
                        .append(" ").append(eventWord)
                        .append(" ON ").append(formatTableName(tblSchema, tblName));
                var refs = new ArrayList<String>();
                if (refOld && oldRefName != null) {
                    refs.add(("R".equalsIgnoreCase(type) ? "OLD AS " : "OLD TABLE AS ") + oldRefName);
                }
                if (refNew && newRefName != null) {
                    refs.add(("R".equalsIgnoreCase(type) ? "NEW AS " : "NEW TABLE AS ") + newRefName);
                }
                if (!refs.isEmpty()) {
                    sb.append(" REFERENCING ").append(String.join(" ", refs));
                }
                sb.append(" FOR EACH ").append(rowStmt);
                if (def != null) {
                    sb.append("\n").append(def);
                }
                items.add(new BasStructureItem(BasStructureKind.TRIGGER, schema, name, null, normalizeDdl(sb.toString())));
            }
        }
    }

    private static Long getNullableLong(ResultSet rs, String col) {
        try {
            long val = rs.getLong(col);
            return rs.wasNull() ? null : val;
        } catch (Exception ignore) {
            return null;
        }
    }

}
