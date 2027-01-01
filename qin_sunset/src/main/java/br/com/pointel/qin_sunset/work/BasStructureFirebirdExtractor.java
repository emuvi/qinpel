package br.com.pointel.qin_sunset.work;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.Collections;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/** Extracts Firebird structure definitions from system catalogs. */
public class BasStructureFirebirdExtractor extends BasStructureExtractor {

    private static final Set<BasStructureKind> SUPPORTED = Collections.unmodifiableSet(EnumSet.of(
            BasStructureKind.DOMAIN,
            BasStructureKind.SEQUENCE,
            BasStructureKind.EXCEPTION,
            BasStructureKind.TABLE,
            BasStructureKind.INDEX,
            BasStructureKind.VIEW,
            BasStructureKind.FUNCTION,
            BasStructureKind.PROCEDURE,
            BasStructureKind.PACKAGE,
            BasStructureKind.TRIGGER));

    @Override
    public Set<BasStructureKind> supportedKinds() {
        return SUPPORTED;
    }

    @Override
    public List<BasStructureItem> extract(Connection conn) throws Exception {
        var items = new ArrayList<BasStructureItem>();
        extractDomains(conn, items);
        extractSequences(conn, items);
        extractExceptions(conn, items);
        extractTables(conn, items);
        extractIndexes(conn, items);
        extractViews(conn, items);
        extractFunctions(conn, items);
        extractProcedures(conn, items);
        extractPackages(conn, items);
        extractTriggers(conn, items);
        return items;
    }

    private void extractDomains(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT RDB$FIELD_NAME, RDB$FIELD_TYPE, RDB$FIELD_SUB_TYPE, RDB$FIELD_LENGTH, "
                + "RDB$FIELD_PRECISION, RDB$FIELD_SCALE, RDB$NULL_FLAG, RDB$DEFAULT_SOURCE, RDB$VALIDATION_SOURCE "
                + "FROM RDB$FIELDS "
                + "WHERE COALESCE(RDB$SYSTEM_FLAG, 0) = 0 AND RDB$FIELD_NAME NOT STARTING WITH 'RDB$' "
                + "ORDER BY RDB$FIELD_NAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String name = trimToNull(rs.getString("RDB$FIELD_NAME"));
                if (name == null) {
                    continue;
                }
                String type = mapFirebirdType(
                        rs.getInt("RDB$FIELD_TYPE"),
                        rs.getInt("RDB$FIELD_SUB_TYPE"),
                        rs.getInt("RDB$FIELD_LENGTH"),
                        rs.getInt("RDB$FIELD_PRECISION"),
                        rs.getInt("RDB$FIELD_SCALE"));
                var sb = new StringBuilder("CREATE DOMAIN ").append(name).append(" AS ").append(type);
                String defSrc = trimToNull(readText(rs, "RDB$DEFAULT_SOURCE"));
                if (defSrc != null) {
                    sb.append(" ").append(defSrc);
                }
                if (rs.getInt("RDB$NULL_FLAG") == 1) {
                    sb.append(" NOT NULL");
                }
                String valSrc = trimToNull(readText(rs, "RDB$VALIDATION_SOURCE"));
                if (valSrc != null) {
                    sb.append(" ").append(valSrc);
                }
                sb.append(";");
                items.add(new BasStructureItem(BasStructureKind.DOMAIN, null, name, null, sb.toString()));
            }
        }
    }

    private void extractSequences(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT RDB$GENERATOR_NAME FROM RDB$GENERATORS "
                + "WHERE COALESCE(RDB$SYSTEM_FLAG, 0) = 0 ORDER BY RDB$GENERATOR_NAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String name = trimToNull(rs.getString(1));
                if (name != null) {
                    items.add(new BasStructureItem(
                            BasStructureKind.SEQUENCE, null, name, null,
                            "CREATE SEQUENCE " + name + ";"));
                }
            }
        }
    }

    private void extractExceptions(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT RDB$EXCEPTION_NAME, RDB$MESSAGE FROM RDB$EXCEPTIONS "
                + "WHERE COALESCE(RDB$SYSTEM_FLAG, 0) = 0 ORDER BY RDB$EXCEPTION_NAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String name = trimToNull(rs.getString(1));
                String msg = rs.getString(2) != null ? rs.getString(2).trim() : "";
                if (name != null) {
                    items.add(new BasStructureItem(
                            BasStructureKind.EXCEPTION, null, name, null,
                            "CREATE EXCEPTION " + name + " '" + msg.replace("'", "''") + "';"));
                }
            }
        }
    }

    private void extractTables(Connection conn, List<BasStructureItem> items) throws Exception {
        var tables = new ArrayList<String>();
        String tSql = "SELECT RDB$RELATION_NAME FROM RDB$RELATIONS "
                + "WHERE COALESCE(RDB$SYSTEM_FLAG, 0) = 0 AND RDB$VIEW_BLR IS NULL "
                + "ORDER BY RDB$RELATION_NAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(tSql)) {
            while (rs.next()) {
                String name = trimToNull(rs.getString(1));
                if (name != null) {
                    tables.add(name);
                }
            }
        }

        // Columns
        var colsByTable = new HashMap<String, List<String>>();
        String cSql = "SELECT rf.RDB$RELATION_NAME, rf.RDB$FIELD_NAME, rf.RDB$FIELD_SOURCE, "
                + "f.RDB$FIELD_TYPE, f.RDB$FIELD_SUB_TYPE, f.RDB$FIELD_LENGTH, f.RDB$FIELD_PRECISION, f.RDB$FIELD_SCALE, "
                + "rf.RDB$NULL_FLAG, rf.RDB$DEFAULT_SOURCE, f.RDB$COMPUTED_SOURCE "
                + "FROM RDB$RELATION_FIELDS rf "
                + "JOIN RDB$FIELDS f ON f.RDB$FIELD_NAME = rf.RDB$FIELD_SOURCE "
                + "JOIN RDB$RELATIONS r ON r.RDB$RELATION_NAME = rf.RDB$RELATION_NAME "
                + "WHERE COALESCE(r.RDB$SYSTEM_FLAG, 0) = 0 AND r.RDB$VIEW_BLR IS NULL "
                + "ORDER BY rf.RDB$RELATION_NAME, rf.RDB$FIELD_POSITION";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(cSql)) {
            while (rs.next()) {
                String table = trimToNull(rs.getString("RDB$RELATION_NAME"));
                String colName = trimToNull(rs.getString("RDB$FIELD_NAME"));
                String fieldSource = trimToNull(rs.getString("RDB$FIELD_SOURCE"));
                if (table == null || colName == null) {
                    continue;
                }
                String computed = trimToNull(readText(rs, "RDB$COMPUTED_SOURCE"));
                var col = new StringBuilder("    ").append(colName).append(" ");
                if (computed != null) {
                    col.append("COMPUTED BY ").append(computed);
                } else {
                    if (fieldSource != null && !fieldSource.startsWith("RDB$")) {
                        col.append(fieldSource);
                    } else {
                        col.append(mapFirebirdType(
                                rs.getInt("RDB$FIELD_TYPE"),
                                rs.getInt("RDB$FIELD_SUB_TYPE"),
                                rs.getInt("RDB$FIELD_LENGTH"),
                                rs.getInt("RDB$FIELD_PRECISION"),
                                rs.getInt("RDB$FIELD_SCALE")));
                    }
                    String defSrc = trimToNull(readText(rs, "RDB$DEFAULT_SOURCE"));
                    if (defSrc != null) {
                        col.append(" ").append(defSrc);
                    }
                    if (rs.getInt("RDB$NULL_FLAG") == 1) {
                        col.append(" NOT NULL");
                    }
                }
                colsByTable.computeIfAbsent(table, k -> new ArrayList<>()).add(col.toString());
            }
        }

        // Index columns map
        var indexCols = new HashMap<String, List<String>>();
        String icSql = "SELECT RDB$INDEX_NAME, RDB$FIELD_NAME FROM RDB$INDEX_SEGMENTS "
                + "ORDER BY RDB$INDEX_NAME, RDB$FIELD_POSITION";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(icSql)) {
            while (rs.next()) {
                String idx = trimToNull(rs.getString(1));
                String col = trimToNull(rs.getString(2));
                if (idx != null && col != null) {
                    indexCols.computeIfAbsent(idx, k -> new ArrayList<>()).add(col);
                }
            }
        }

        // Ref constraints
        record RefInfo(String constNameUq, String updateRule, String deleteRule) {
        }
        var refs = new HashMap<String, RefInfo>();
        var constTableIdx = new HashMap<String, String[]>();
        String rcSql = "SELECT rc.RDB$CONSTRAINT_NAME, rc.RDB$RELATION_NAME, rc.RDB$INDEX_NAME, "
                + "ref.RDB$CONST_NAME_UQ, ref.RDB$UPDATE_RULE, ref.RDB$DELETE_RULE "
                + "FROM RDB$RELATION_CONSTRAINTS rc "
                + "LEFT JOIN RDB$REF_CONSTRAINTS ref ON ref.RDB$CONSTRAINT_NAME = rc.RDB$CONSTRAINT_NAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(rcSql)) {
            while (rs.next()) {
                String cName = trimToNull(rs.getString(1));
                String tName = trimToNull(rs.getString(2));
                String iName = trimToNull(rs.getString(3));
                if (cName != null) {
                    constTableIdx.put(cName, new String[] {tName, iName});
                    String uq = trimToNull(rs.getString(4));
                    if (uq != null) {
                        refs.put(cName, new RefInfo(uq, trimToNull(rs.getString(5)), trimToNull(rs.getString(6))));
                    }
                }
            }
        }

        var consByTable = new HashMap<String, List<String>>();
        String conSql = "SELECT RDB$CONSTRAINT_NAME, RDB$CONSTRAINT_TYPE, RDB$RELATION_NAME, RDB$INDEX_NAME "
                + "FROM RDB$RELATION_CONSTRAINTS "
                + "WHERE RDB$CONSTRAINT_TYPE IN ('PRIMARY KEY', 'UNIQUE', 'FOREIGN KEY') "
                + "ORDER BY RDB$RELATION_NAME, RDB$CONSTRAINT_TYPE, RDB$CONSTRAINT_NAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(conSql)) {
            while (rs.next()) {
                String cName = trimToNull(rs.getString(1));
                String cType = trimToNull(rs.getString(2));
                String tName = trimToNull(rs.getString(3));
                String iName = trimToNull(rs.getString(4));
                if (cName == null || cType == null || tName == null) {
                    continue;
                }
                var cols = iName != null ? indexCols.getOrDefault(iName, List.of()) : List.<String>of();
                if (cols.isEmpty()) {
                    continue;
                }
                String prefix = !cName.startsWith("INTEG_") ? "CONSTRAINT " + cName + " " : "";
                if ("PRIMARY KEY".equalsIgnoreCase(cType) || "UNIQUE".equalsIgnoreCase(cType)) {
                    consByTable.computeIfAbsent(tName, k -> new ArrayList<>())
                            .add("    " + prefix + cType + " (" + String.join(", ", cols) + ")");
                } else if ("FOREIGN KEY".equalsIgnoreCase(cType)) {
                    var ref = refs.get(cName);
                    if (ref != null) {
                        var uqInfo = constTableIdx.get(ref.constNameUq());
                        if (uqInfo != null) {
                            var uqCols = uqInfo[1] != null ? indexCols.getOrDefault(uqInfo[1], List.of()) : List.<String>of();
                            var sb = new StringBuilder("    ").append(prefix)
                                    .append("FOREIGN KEY (").append(String.join(", ", cols))
                                    .append(") REFERENCES ").append(uqInfo[0])
                                    .append(" (").append(String.join(", ", uqCols)).append(")");
                            if (ref.updateRule() != null && !"RESTRICT".equalsIgnoreCase(ref.updateRule())) {
                                sb.append(" ON UPDATE ").append(ref.updateRule());
                            }
                            if (ref.deleteRule() != null && !"RESTRICT".equalsIgnoreCase(ref.deleteRule())) {
                                sb.append(" ON DELETE ").append(ref.deleteRule());
                            }
                            consByTable.computeIfAbsent(tName, k -> new ArrayList<>()).add(sb.toString());
                        }
                    }
                }
            }
        }

        for (var table : tables) {
            var lines = new ArrayList<String>();
            lines.addAll(colsByTable.getOrDefault(table, List.of()));
            lines.addAll(consByTable.getOrDefault(table, List.of()));
            var ddl = "CREATE TABLE " + table + " (\n" + String.join(",\n", lines) + "\n);";
            items.add(new BasStructureItem(BasStructureKind.TABLE, null, table, null, ddl));
        }
    }

    private void extractIndexes(Connection conn, List<BasStructureItem> items) throws Exception {
        record IdxMeta(String table, boolean unique, boolean descending) {
        }
        var metaMap = new LinkedHashMap<String, IdxMeta>();
        var colsMap = new HashMap<String, List<String>>();
        String sql = "SELECT i.RDB$INDEX_NAME, i.RDB$RELATION_NAME, i.RDB$UNIQUE_FLAG, i.RDB$INDEX_TYPE, s.RDB$FIELD_NAME "
                + "FROM RDB$INDICES i "
                + "JOIN RDB$INDEX_SEGMENTS s ON s.RDB$INDEX_NAME = i.RDB$INDEX_NAME "
                + "WHERE COALESCE(i.RDB$SYSTEM_FLAG, 0) = 0 "
                + "AND NOT EXISTS (SELECT 1 FROM RDB$RELATION_CONSTRAINTS rc WHERE rc.RDB$INDEX_NAME = i.RDB$INDEX_NAME) "
                + "ORDER BY i.RDB$INDEX_NAME, s.RDB$FIELD_POSITION";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String idx = trimToNull(rs.getString(1));
                String tbl = trimToNull(rs.getString(2));
                boolean unique = rs.getInt(3) == 1;
                boolean desc = rs.getInt(4) == 1;
                String col = trimToNull(rs.getString(5));
                if (idx == null || tbl == null || col == null) {
                    continue;
                }
                metaMap.putIfAbsent(idx, new IdxMeta(tbl, unique, desc));
                colsMap.computeIfAbsent(idx, k -> new ArrayList<>()).add(col);
            }
        }
        for (var entry : metaMap.entrySet()) {
            var m = entry.getValue();
            var cols = colsMap.getOrDefault(entry.getKey(), List.of());
            var sb = new StringBuilder("CREATE ");
            if (m.unique()) {
                sb.append("UNIQUE ");
            }
            if (m.descending()) {
                sb.append("DESCENDING ");
            }
            sb.append("INDEX ").append(entry.getKey()).append(" ON ").append(m.table())
                    .append(" (").append(String.join(", ", cols)).append(");");
            items.add(new BasStructureItem(BasStructureKind.INDEX, null, entry.getKey(), null, sb.toString()));
        }
    }

    private void extractViews(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT RDB$RELATION_NAME, RDB$VIEW_SOURCE FROM RDB$RELATIONS "
                + "WHERE COALESCE(RDB$SYSTEM_FLAG, 0) = 0 AND RDB$VIEW_BLR IS NOT NULL "
                + "ORDER BY RDB$RELATION_NAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String name = trimToNull(rs.getString(1));
                String src = trimToNull(readText(rs, 2));
                if (name != null && src != null) {
                    var ddl = src.toUpperCase(Locale.ROOT).startsWith("CREATE ")
                            ? normalizeDdl(src)
                            : normalizeDdl("CREATE VIEW " + name + " AS\n" + src);
                    items.add(new BasStructureItem(BasStructureKind.VIEW, null, name, null, ddl));
                }
            }
        }
    }

    private void extractFunctions(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT RDB$FUNCTION_NAME, RDB$FUNCTION_SOURCE FROM RDB$FUNCTIONS "
                + "WHERE COALESCE(RDB$SYSTEM_FLAG, 0) = 0 AND RDB$PACKAGE_NAME IS NULL "
                + "ORDER BY RDB$FUNCTION_NAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String name = trimToNull(rs.getString(1));
                String src = trimToNull(readText(rs, 2));
                if (name != null && src != null) {
                    var ddl = src.toUpperCase(Locale.ROOT).startsWith("CREATE ")
                            ? normalizeDdl(src)
                            : normalizeDdl("CREATE FUNCTION " + name + "\nAS\n" + src);
                    items.add(new BasStructureItem(BasStructureKind.FUNCTION, null, name, null, ddl));
                }
            }
        } catch (SQLException ignore) {
            // Older Firebird versions may not expose RDB$FUNCTION_SOURCE / RDB$PACKAGE_NAME
        }
    }

    private void extractProcedures(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT RDB$PROCEDURE_NAME, RDB$PROCEDURE_SOURCE FROM RDB$PROCEDURES "
                + "WHERE COALESCE(RDB$SYSTEM_FLAG, 0) = 0 "
                + "ORDER BY RDB$PROCEDURE_NAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String name = trimToNull(rs.getString(1));
                String src = trimToNull(readText(rs, 2));
                if (name != null && src != null) {
                    var ddl = src.toUpperCase(Locale.ROOT).startsWith("CREATE ")
                            ? normalizeDdl(src)
                            : normalizeDdl("CREATE PROCEDURE " + name + "\nAS\n" + src);
                    items.add(new BasStructureItem(BasStructureKind.PROCEDURE, null, name, null, ddl));
                }
            }
        }
    }

    private void extractPackages(Connection conn, List<BasStructureItem> items) {
        String sql = "SELECT RDB$PACKAGE_NAME, RDB$PACKAGE_HEADER_SOURCE, RDB$PACKAGE_BODY_SOURCE "
                + "FROM RDB$PACKAGES WHERE COALESCE(RDB$SYSTEM_FLAG, 0) = 0 ORDER BY RDB$PACKAGE_NAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String name = trimToNull(rs.getString(1));
                String header = trimToNull(readText(rs, 2));
                String body = trimToNull(readText(rs, 3));
                if (name == null) {
                    continue;
                }
                var sb = new StringBuilder();
                if (header != null) {
                    sb.append("CREATE PACKAGE ").append(name).append("\nAS\n").append(header).append(";\n");
                }
                if (body != null) {
                    sb.append("\nCREATE PACKAGE BODY ").append(name).append("\nAS\n").append(body).append(";");
                }
                if (!sb.isEmpty()) {
                    items.add(new BasStructureItem(BasStructureKind.PACKAGE, null, name, null, normalizeDdl(sb.toString())));
                }
            }
        } catch (SQLException ignore) {
            // Firebird < 3 does not have RDB$PACKAGES
        }
    }

    private void extractTriggers(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT RDB$TRIGGER_NAME, RDB$RELATION_NAME, RDB$TRIGGER_SEQUENCE, "
                + "RDB$TRIGGER_TYPE, RDB$TRIGGER_SOURCE, RDB$TRIGGER_INACTIVE "
                + "FROM RDB$TRIGGERS "
                + "WHERE COALESCE(RDB$SYSTEM_FLAG, 0) = 0 "
                + "AND RDB$TRIGGER_NAME NOT IN (SELECT RDB$TRIGGER_NAME FROM RDB$CHECK_CONSTRAINTS) "
                + "ORDER BY RDB$TRIGGER_NAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String name = trimToNull(rs.getString(1));
                String table = trimToNull(rs.getString(2));
                int seq = rs.getInt(3);
                String src = trimToNull(readText(rs, 5));
                boolean inactive = rs.getInt(6) == 1;
                if (name == null || src == null) {
                    continue;
                }
                var sb = new StringBuilder("CREATE TRIGGER ").append(name);
                if (table != null) {
                    sb.append(" FOR ").append(table);
                }
                sb.append(inactive ? " INACTIVE" : " ACTIVE");
                sb.append(" POSITION ").append(seq).append("\n").append(src);
                items.add(new BasStructureItem(BasStructureKind.TRIGGER, null, name, null, normalizeDdl(sb.toString())));
            }
        }
    }

    private static String mapFirebirdType(int type, int subType, int length, int precision, int scale) {
        return switch (type) {
            case 7 -> scale < 0 ? "NUMERIC(" + (precision > 0 ? precision : 4) + "," + (-scale) + ")" : "SMALLINT";
            case 8 -> scale < 0 ? "NUMERIC(" + (precision > 0 ? precision : 9) + "," + (-scale) + ")" : "INTEGER";
            case 10 -> "FLOAT";
            case 12 -> "DATE";
            case 13 -> "TIME";
            case 14 -> "CHAR(" + length + ")";
            case 16 -> scale < 0 ? "NUMERIC(" + (precision > 0 ? precision : 18) + "," + (-scale) + ")" : "BIGINT";
            case 23 -> "BOOLEAN";
            case 27 -> "DOUBLE PRECISION";
            case 35 -> "TIMESTAMP";
            case 37 -> "VARCHAR(" + length + ")";
            case 261 -> subType == 1 ? "BLOB SUB_TYPE TEXT" : "BLOB";
            default -> "VARCHAR(" + Math.max(1, length) + ")";
        };
    }

}
