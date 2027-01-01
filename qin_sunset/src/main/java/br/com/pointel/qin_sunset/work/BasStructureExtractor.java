package br.com.pointel.qin_sunset.work;

import java.sql.Clob;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

/**
 * Extracts database objects and their definitions using an existing JDBC
 * connection. Implementations do not close the supplied connection.
 */
public abstract class BasStructureExtractor {

    /**
     * Returns the kinds this extractor can report.
     *
     * @return supported object kinds
     */
    public abstract Set<BasStructureKind> supportedKinds();

    /**
     * Reads object definitions from the database.
     *
     * @param conn open JDBC connection
     * @return extracted objects
     * @throws Exception if extraction fails
     */
    public abstract List<BasStructureItem> extract(Connection conn) throws Exception;

    protected static String normalizeDdl(String sql) {
        if (sql == null) {
            return "";
        }
        var normalized = sql.replace("\r\n", "\n").replace("\r", "\n");
        var lines = normalized.split("\n", -1);
        int end = lines.length;
        while (end > 0 && lines[end - 1].isBlank()) {
            end--;
        }
        var sb = new StringBuilder();
        int start = 0;
        while (start < end && lines[start].isBlank()) {
            start++;
        }
        for (int i = start; i < end; i++) {
            if (i > start) {
                sb.append('\n');
            }
            sb.append(lines[i].stripTrailing());
        }
        var result = sb.toString().trim();
        if (!result.isEmpty() && !result.endsWith(";")) {
            result = result + ";";
        }
        return result;
    }

    protected static String readText(ResultSet rs, int index) throws SQLException {
        Object value = rs.getObject(index);
        return extractText(value);
    }

    protected static String readText(ResultSet rs, String columnLabel) throws SQLException {
        Object value = rs.getObject(columnLabel);
        return extractText(value);
    }

    private static String extractText(Object value) throws SQLException {
        if (value == null) {
            return null;
        }
        if (value instanceof Clob clob) {
            long len = clob.length();
            return len == 0 ? "" : clob.getSubString(1, (int) Math.min(len, Integer.MAX_VALUE));
        }
        return value.toString();
    }

    protected static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        var trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    protected static String formatTableName(String schema, String name) {
        if (schema != null && !schema.isBlank()) {
            return schema + "." + name;
        }
        return name;
    }

    protected static String formatFkRule(short rule) {
        return switch (rule) {
            case DatabaseMetaData.importedKeyCascade -> "CASCADE";
            case DatabaseMetaData.importedKeySetNull -> "SET NULL";
            case DatabaseMetaData.importedKeySetDefault -> "SET DEFAULT";
            case DatabaseMetaData.importedKeyRestrict -> "RESTRICT";
            default -> null;
        };
    }

    protected static String buildGenericTableDdl(Connection conn, String catalog, String schema, String tableName)
            throws SQLException {
        var meta = conn.getMetaData();
        var colDefs = new ArrayList<String>();
        record ColEntry(int pos, String def) {
        }
        var cols = new ArrayList<ColEntry>();
        try (ResultSet rs = meta.getColumns(catalog, schema, tableName, "%")) {
            while (rs.next()) {
                int pos = rs.getInt("ORDINAL_POSITION");
                String colName = rs.getString("COLUMN_NAME");
                String typeName = rs.getString("TYPE_NAME");
                int size = rs.getInt("COLUMN_SIZE");
                boolean sizeNull = rs.wasNull();
                int digits = rs.getInt("DECIMAL_DIGITS");
                boolean digitsNull = rs.wasNull();
                String defVal = rs.getString("COLUMN_DEF");
                String isNullable = rs.getString("IS_NULLABLE");
                String isAutoInc = getStringSafe(rs, "IS_AUTOINCREMENT");

                var col = new StringBuilder();
                col.append("    ").append(colName).append(" ").append(typeName != null ? typeName : "VARCHAR");
                if (typeName != null && needsSize(typeName) && !sizeNull && size > 0) {
                    col.append("(").append(size);
                    if (needsPrecision(typeName) && !digitsNull && digits >= 0) {
                        col.append(", ").append(digits);
                    }
                    col.append(")");
                }
                if (defVal != null && !defVal.isBlank()) {
                    col.append(" DEFAULT ").append(defVal.trim());
                }
                if ("NO".equalsIgnoreCase(isNullable)) {
                    col.append(" NOT NULL");
                }
                if ("YES".equalsIgnoreCase(isAutoInc)) {
                    col.append(" GENERATED BY DEFAULT AS IDENTITY");
                }
                cols.add(new ColEntry(pos, col.toString()));
            }
        }
        cols.sort(Comparator.comparingInt(ColEntry::pos));
        for (var c : cols) {
            colDefs.add(c.def());
        }

        // Primary key
        record PkCol(int seq, String name) {
        }
        String pkName = null;
        var pkCols = new ArrayList<PkCol>();
        try (ResultSet rs = meta.getPrimaryKeys(catalog, schema, tableName)) {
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
            if (pkName != null) {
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
            colDefs.add(sb.toString());
        }

        // Foreign keys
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
        try (ResultSet rs = meta.getImportedKeys(catalog, schema, tableName)) {
            while (rs.next()) {
                String fkName = trimToNull(rs.getString("FK_NAME"));
                String pkSchema = trimToNull(rs.getString("PKTABLE_SCHEM"));
                String pkTable = rs.getString("PKTABLE_NAME");
                String key = fkName != null ? fkName : (pkSchema + "." + pkTable + "#" + rs.getString("FKCOLUMN_NAME"));
                var fk = fks.computeIfAbsent(key, k -> {
                    var def = new FkDef();
                    def.name = fkName;
                    def.pkSchema = pkSchema;
                    def.pkTable = pkTable;
                    return def;
                });
                fk.updateRule = safeShort(rs, "UPDATE_RULE");
                fk.deleteRule = safeShort(rs, "DELETE_RULE");
                fk.columns.add(new FkCol(rs.getInt("KEY_SEQ"), rs.getString("FKCOLUMN_NAME"), rs.getString("PKCOLUMN_NAME")));
            }
        }
        for (var fk : fks.values()) {
            fk.columns.sort(Comparator.comparingInt(FkCol::seq));
            var sb = new StringBuilder("    ");
            if (fk.name != null) {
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
            colDefs.add(sb.toString());
        }

        var ddl = new StringBuilder();
        ddl.append("CREATE TABLE ").append(formatTableName(schema, tableName)).append(" (\n");
        ddl.append(String.join(",\n", colDefs));
        ddl.append("\n);");
        return ddl.toString();
    }

    protected static Map<String, List<IndexCol>> readJdbcIndexes(
            DatabaseMetaData meta, String catalog, String schema, String tableName) throws SQLException {
        var map = new TreeMap<String, List<IndexCol>>(String.CASE_INSENSITIVE_ORDER);
        try (ResultSet rs = meta.getIndexInfo(catalog, schema, tableName, false, true)) {
            while (rs.next()) {
                short type = rs.getShort("TYPE");
                if (type == DatabaseMetaData.tableIndexStatistic) {
                    continue;
                }
                String idxName = trimToNull(rs.getString("INDEX_NAME"));
                String colName = trimToNull(rs.getString("COLUMN_NAME"));
                if (idxName == null || colName == null) {
                    continue;
                }
                boolean nonUnique = rs.getBoolean("NON_UNIQUE");
                int pos = rs.getInt("ORDINAL_POSITION");
                String ascDesc = trimToNull(rs.getString("ASC_OR_DESC"));
                map.computeIfAbsent(idxName, k -> new ArrayList<>())
                        .add(new IndexCol(pos, colName, !nonUnique, ascDesc));
            }
        }
        for (var list : map.values()) {
            list.sort(Comparator.comparingInt(IndexCol::position));
        }
        return map;
    }

    protected record IndexCol(int position, String columnName, boolean unique, String ascOrDesc) {
    }

    protected static String buildIndexDdl(String schema, String tableName, String indexName, boolean unique, List<IndexCol> cols) {
        var sb = new StringBuilder("CREATE ");
        if (unique) {
            sb.append("UNIQUE ");
        }
        sb.append("INDEX ").append(formatTableName(schema, indexName))
                .append(" ON ").append(formatTableName(schema, tableName)).append(" (");
        for (int i = 0; i < cols.size(); i++) {
            if (i > 0) {
                sb.append(", ");
            }
            var c = cols.get(i);
            sb.append(c.columnName());
            if ("D".equalsIgnoreCase(c.ascOrDesc())) {
                sb.append(" DESC");
            }
        }
        sb.append(");");
        return sb.toString();
    }

    private static boolean needsSize(String typeName) {
        var upper = typeName.toUpperCase(Locale.ROOT);
        return upper.contains("CHAR")
                || upper.contains("VARCHAR")
                || upper.contains("BINARY")
                || upper.contains("NUMERIC")
                || upper.contains("DECIMAL")
                || upper.contains("NUMBER");
    }

    private static boolean needsPrecision(String typeName) {
        var upper = typeName.toUpperCase(Locale.ROOT);
        return upper.contains("NUMERIC") || upper.contains("DECIMAL") || upper.contains("NUMBER");
    }

    private static String getStringSafe(ResultSet rs, String col) {
        try {
            return rs.getString(col);
        } catch (SQLException ignore) {
            return null;
        }
    }

    private static short safeShort(ResultSet rs, String col) {
        try {
            return rs.getShort(col);
        } catch (SQLException ignore) {
            return DatabaseMetaData.importedKeyNoAction;
        }
    }

}
