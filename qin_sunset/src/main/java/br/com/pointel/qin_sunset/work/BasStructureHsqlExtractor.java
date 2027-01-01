package br.com.pointel.qin_sunset.work;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

/** Extracts HSQLDB structure definitions from system catalogs and JDBC metadata. */
public class BasStructureHsqlExtractor extends BasStructureExtractor {

    private static final Set<BasStructureKind> SUPPORTED = Collections.unmodifiableSet(EnumSet.of(
            BasStructureKind.SCHEMA,
            BasStructureKind.DOMAIN,
            BasStructureKind.TYPE,
            BasStructureKind.SEQUENCE,
            BasStructureKind.TABLE,
            BasStructureKind.INDEX,
            BasStructureKind.VIEW,
            BasStructureKind.FUNCTION,
            BasStructureKind.PROCEDURE,
            BasStructureKind.TRIGGER));

    private static final Set<String> SYSTEM_SCHEMAS = Set.of("INFORMATION_SCHEMA", "SYSTEM_LOBS");

    @Override
    public Set<BasStructureKind> supportedKinds() {
        return SUPPORTED;
    }

    @Override
    public List<BasStructureItem> extract(Connection conn) throws Exception {
        var items = new ArrayList<BasStructureItem>();
        extractSchemas(conn, items);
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

    private static boolean isSystemSchema(String schema) {
        return schema == null || SYSTEM_SCHEMAS.contains(schema.toUpperCase(Locale.ROOT));
    }

    private void extractSchemas(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA ORDER BY SCHEMA_NAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String schema = trimToNull(rs.getString("SCHEMA_NAME"));
                if (schema == null || isSystemSchema(schema) || "PUBLIC".equalsIgnoreCase(schema)) {
                    continue;
                }
                items.add(new BasStructureItem(
                        BasStructureKind.SCHEMA, null, schema, null,
                        "CREATE SCHEMA " + schema + ";"));
            }
        }
    }

    private void extractDomains(Connection conn, List<BasStructureItem> items) throws Exception {
        var checksByDomain = new HashMap<String, List<String>>();
        String checkSql = "SELECT dc.DOMAIN_SCHEMA, dc.DOMAIN_NAME, cc.CHECK_CLAUSE "
                + "FROM INFORMATION_SCHEMA.DOMAIN_CONSTRAINTS dc "
                + "JOIN INFORMATION_SCHEMA.CHECK_CONSTRAINTS cc "
                + "ON cc.CONSTRAINT_SCHEMA = dc.CONSTRAINT_SCHEMA AND cc.CONSTRAINT_NAME = dc.CONSTRAINT_NAME "
                + "ORDER BY dc.DOMAIN_SCHEMA, dc.DOMAIN_NAME, dc.CONSTRAINT_NAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(checkSql)) {
            while (rs.next()) {
                String schema = trimToNull(rs.getString("DOMAIN_SCHEMA"));
                String name = trimToNull(rs.getString("DOMAIN_NAME"));
                String clause = trimToNull(readText(rs, "CHECK_CLAUSE"));
                if (schema != null && name != null && clause != null && !isSystemSchema(schema)) {
                    checksByDomain.computeIfAbsent(schema + "." + name, k -> new ArrayList<>())
                            .add(wrapCheckClause(clause));
                }
            }
        }

        String sql = "SELECT DOMAIN_SCHEMA, DOMAIN_NAME, DTD_IDENTIFIER, DOMAIN_DEFAULT "
                + "FROM INFORMATION_SCHEMA.DOMAINS ORDER BY DOMAIN_SCHEMA, DOMAIN_NAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String schema = trimToNull(rs.getString("DOMAIN_SCHEMA"));
                String name = trimToNull(rs.getString("DOMAIN_NAME"));
                if (name == null || isSystemSchema(schema)) {
                    continue;
                }
                String dtd = trimToNull(rs.getString("DTD_IDENTIFIER"));
                String def = trimToNull(readText(rs, "DOMAIN_DEFAULT"));
                var sb = new StringBuilder("CREATE DOMAIN ")
                        .append(formatTableName(schema, name))
                        .append(" AS ").append(dtd != null ? dtd : "VARCHAR");
                if (def != null) {
                    sb.append(" DEFAULT ").append(def);
                }
                var checks = checksByDomain.get(schema + "." + name);
                if (checks != null) {
                    for (var check : checks) {
                        sb.append(" CHECK ").append(check);
                    }
                }
                sb.append(";");
                items.add(new BasStructureItem(BasStructureKind.DOMAIN, schema, name, null, sb.toString()));
            }
        }
    }

    private void extractTypes(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT USER_DEFINED_TYPE_SCHEMA, USER_DEFINED_TYPE_NAME, SOURCE_DTD_IDENTIFIER "
                + "FROM INFORMATION_SCHEMA.USER_DEFINED_TYPES "
                + "ORDER BY USER_DEFINED_TYPE_SCHEMA, USER_DEFINED_TYPE_NAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String schema = trimToNull(rs.getString("USER_DEFINED_TYPE_SCHEMA"));
                String name = trimToNull(rs.getString("USER_DEFINED_TYPE_NAME"));
                if (name == null || isSystemSchema(schema)) {
                    continue;
                }
                String source = trimToNull(rs.getString("SOURCE_DTD_IDENTIFIER"));
                var ddl = "CREATE TYPE " + formatTableName(schema, name)
                        + " AS " + (source != null ? source : "OBJECT") + ";";
                items.add(new BasStructureItem(BasStructureKind.TYPE, schema, name, null, ddl));
            }
        }
    }

    private void extractSequences(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT SEQUENCE_SCHEMA, SEQUENCE_NAME, DATA_TYPE, START_WITH, INCREMENT, "
                + "MINIMUM_VALUE, MAXIMUM_VALUE, CYCLE_OPTION "
                + "FROM INFORMATION_SCHEMA.SEQUENCES ORDER BY SEQUENCE_SCHEMA, SEQUENCE_NAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String schema = trimToNull(rs.getString("SEQUENCE_SCHEMA"));
                String name = trimToNull(rs.getString("SEQUENCE_NAME"));
                if (name == null || isSystemSchema(schema)) {
                    continue;
                }
                String dataType = trimToNull(rs.getString("DATA_TYPE"));
                String startWith = trimToNull(rs.getString("START_WITH"));
                String increment = trimToNull(rs.getString("INCREMENT"));
                String minVal = trimToNull(rs.getString("MINIMUM_VALUE"));
                String maxVal = trimToNull(rs.getString("MAXIMUM_VALUE"));
                String cycle = trimToNull(rs.getString("CYCLE_OPTION"));

                var sb = new StringBuilder("CREATE SEQUENCE ").append(formatTableName(schema, name));
                if (dataType != null) {
                    sb.append(" AS ").append(dataType);
                }
                if (startWith != null) {
                    sb.append(" START WITH ").append(startWith);
                }
                if (increment != null) {
                    sb.append(" INCREMENT BY ").append(increment);
                }
                if (minVal != null) {
                    sb.append(" MINVALUE ").append(minVal);
                }
                if (maxVal != null) {
                    sb.append(" MAXVALUE ").append(maxVal);
                }
                if ("YES".equalsIgnoreCase(cycle)) {
                    sb.append(" CYCLE");
                }
                sb.append(";");
                items.add(new BasStructureItem(BasStructureKind.SEQUENCE, schema, name, null, sb.toString()));
            }
        }
    }

    private void extractTables(Connection conn, List<BasStructureItem> items) throws Exception {
        record TableRef(String schema, String name) {
        }
        var tables = new ArrayList<TableRef>();
        String tSql = "SELECT TABLE_SCHEMA, TABLE_NAME FROM INFORMATION_SCHEMA.TABLES "
                + "WHERE TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_SCHEMA, TABLE_NAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(tSql)) {
            while (rs.next()) {
                String schema = trimToNull(rs.getString("TABLE_SCHEMA"));
                String name = trimToNull(rs.getString("TABLE_NAME"));
                if (name != null && !isSystemSchema(schema)) {
                    tables.add(new TableRef(schema, name));
                }
            }
        }

        // Preload columns
        var columnsByTable = new HashMap<String, List<String>>();
        var notNullColsByTable = new HashMap<String, Set<String>>();
        String cSql = "SELECT TABLE_SCHEMA, TABLE_NAME, COLUMN_NAME, ORDINAL_POSITION, COLUMN_DEFAULT, "
                + "IS_NULLABLE, DTD_IDENTIFIER, IS_IDENTITY, IDENTITY_GENERATION, IDENTITY_START, IDENTITY_INCREMENT, "
                + "IS_GENERATED, GENERATION_EXPRESSION "
                + "FROM INFORMATION_SCHEMA.COLUMNS ORDER BY TABLE_SCHEMA, TABLE_NAME, ORDINAL_POSITION";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(cSql)) {
            while (rs.next()) {
                String schema = trimToNull(rs.getString("TABLE_SCHEMA"));
                String table = trimToNull(rs.getString("TABLE_NAME"));
                if (table == null || isSystemSchema(schema)) {
                    continue;
                }
                String colName = rs.getString("COLUMN_NAME");
                String dtd = trimToNull(rs.getString("DTD_IDENTIFIER"));
                String defVal = trimToNull(readText(rs, "COLUMN_DEFAULT"));
                String isNullable = rs.getString("IS_NULLABLE");
                String isIdentity = rs.getString("IS_IDENTITY");
                String idGen = trimToNull(rs.getString("IDENTITY_GENERATION"));
                String idStart = trimToNull(rs.getString("IDENTITY_START"));
                String idInc = trimToNull(rs.getString("IDENTITY_INCREMENT"));
                String isGenerated = rs.getString("IS_GENERATED");
                String genExpr = trimToNull(readText(rs, "GENERATION_EXPRESSION"));

                var col = new StringBuilder("    ").append(colName).append(" ").append(dtd != null ? dtd : "VARCHAR");
                if ("YES".equalsIgnoreCase(isIdentity)) {
                    col.append(" GENERATED ").append(idGen != null ? idGen : "BY DEFAULT").append(" AS IDENTITY");
                    if (idStart != null || idInc != null) {
                        col.append("(");
                        if (idStart != null) {
                            col.append("START WITH ").append(idStart);
                        }
                        if (idInc != null) {
                            if (idStart != null) {
                                col.append(" ");
                            }
                            col.append("INCREMENT BY ").append(idInc);
                        }
                        col.append(")");
                    }
                } else if ("ALWAYS".equalsIgnoreCase(isGenerated) && genExpr != null) {
                    col.append(" GENERATED ALWAYS AS (").append(genExpr).append(")");
                } else if (defVal != null) {
                    col.append(" DEFAULT ").append(defVal);
                }
                if ("NO".equalsIgnoreCase(isNullable)) {
                    col.append(" NOT NULL");
                    notNullColsByTable.computeIfAbsent(schema + "." + table, k -> new HashSet<>())
                            .add(colName.toUpperCase(Locale.ROOT));
                }
                columnsByTable.computeIfAbsent(schema + "." + table, k -> new ArrayList<>()).add(col.toString());
            }
        }

        // Preload key column usage
        record UsageCol(int pos, String col) {
        }
        var keyCols = new HashMap<String, List<UsageCol>>();
        var uniqueTarget = new HashMap<String, String[]>();
        String kSql = "SELECT CONSTRAINT_SCHEMA, CONSTRAINT_NAME, TABLE_SCHEMA, TABLE_NAME, COLUMN_NAME, ORDINAL_POSITION "
                + "FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE "
                + "ORDER BY CONSTRAINT_SCHEMA, CONSTRAINT_NAME, ORDINAL_POSITION";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(kSql)) {
            while (rs.next()) {
                String cSchema = trimToNull(rs.getString("CONSTRAINT_SCHEMA"));
                String cName = trimToNull(rs.getString("CONSTRAINT_NAME"));
                String tSchema = trimToNull(rs.getString("TABLE_SCHEMA"));
                String tName = trimToNull(rs.getString("TABLE_NAME"));
                if (cName == null || isSystemSchema(cSchema)) {
                    continue;
                }
                String key = cSchema + "." + cName;
                keyCols.computeIfAbsent(key, k -> new ArrayList<>())
                        .add(new UsageCol(rs.getInt("ORDINAL_POSITION"), rs.getString("COLUMN_NAME")));
                uniqueTarget.putIfAbsent(key, new String[] {tSchema, tName});
            }
        }
        for (var list : keyCols.values()) {
            list.sort(Comparator.comparingInt(UsageCol::pos));
        }

        // Preload referential constraints
        record RefInfo(String uSchema, String uName, String updateRule, String deleteRule) {
        }
        var refMap = new HashMap<String, RefInfo>();
        String rSql = "SELECT CONSTRAINT_SCHEMA, CONSTRAINT_NAME, UNIQUE_CONSTRAINT_SCHEMA, UNIQUE_CONSTRAINT_NAME, "
                + "UPDATE_RULE, DELETE_RULE FROM INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(rSql)) {
            while (rs.next()) {
                String cSchema = trimToNull(rs.getString("CONSTRAINT_SCHEMA"));
                String cName = trimToNull(rs.getString("CONSTRAINT_NAME"));
                if (cName == null || isSystemSchema(cSchema)) {
                    continue;
                }
                refMap.put(cSchema + "." + cName, new RefInfo(
                        trimToNull(rs.getString("UNIQUE_CONSTRAINT_SCHEMA")),
                        trimToNull(rs.getString("UNIQUE_CONSTRAINT_NAME")),
                        trimToNull(rs.getString("UPDATE_RULE")),
                        trimToNull(rs.getString("DELETE_RULE"))));
            }
        }

        // Preload check constraints
        var checkMap = new HashMap<String, String>();
        String chSql = "SELECT CONSTRAINT_SCHEMA, CONSTRAINT_NAME, CHECK_CLAUSE FROM INFORMATION_SCHEMA.CHECK_CONSTRAINTS";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(chSql)) {
            while (rs.next()) {
                String cSchema = trimToNull(rs.getString("CONSTRAINT_SCHEMA"));
                String cName = trimToNull(rs.getString("CONSTRAINT_NAME"));
                String clause = trimToNull(readText(rs, "CHECK_CLAUSE"));
                if (cName != null && clause != null && !isSystemSchema(cSchema)) {
                    checkMap.put(cSchema + "." + cName, clause);
                }
            }
        }

        // Preload table constraints
        var constraintsByTable = new HashMap<String, List<String>>();
        String tcSql = "SELECT CONSTRAINT_SCHEMA, CONSTRAINT_NAME, TABLE_SCHEMA, TABLE_NAME, CONSTRAINT_TYPE "
                + "FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS "
                + "ORDER BY TABLE_SCHEMA, TABLE_NAME, "
                + "CASE CONSTRAINT_TYPE WHEN 'PRIMARY KEY' THEN 1 WHEN 'UNIQUE' THEN 2 WHEN 'FOREIGN KEY' THEN 3 ELSE 4 END, "
                + "CONSTRAINT_NAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(tcSql)) {
            while (rs.next()) {
                String cSchema = trimToNull(rs.getString("CONSTRAINT_SCHEMA"));
                String cName = trimToNull(rs.getString("CONSTRAINT_NAME"));
                String tSchema = trimToNull(rs.getString("TABLE_SCHEMA"));
                String tName = trimToNull(rs.getString("TABLE_NAME"));
                String cType = trimToNull(rs.getString("CONSTRAINT_TYPE"));
                if (tName == null || cType == null || isSystemSchema(tSchema)) {
                    continue;
                }
                String cKey = cSchema + "." + cName;
                String tKey = tSchema + "." + tName;
                String prefix = (cName != null && !cName.toUpperCase(Locale.ROOT).startsWith("SYS_"))
                        ? "CONSTRAINT " + cName + " "
                        : "";
                if ("PRIMARY KEY".equalsIgnoreCase(cType) || "UNIQUE".equalsIgnoreCase(cType)) {
                    var cols = keyCols.get(cKey);
                    if (cols != null && !cols.isEmpty()) {
                        var sb = new StringBuilder("    ").append(prefix)
                                .append(cType.toUpperCase(Locale.ROOT)).append(" (");
                        appendUsageCols(sb, cols);
                        sb.append(")");
                        constraintsByTable.computeIfAbsent(tKey, k -> new ArrayList<>()).add(sb.toString());
                    }
                } else if ("FOREIGN KEY".equalsIgnoreCase(cType)) {
                    var cols = keyCols.get(cKey);
                    var ref = refMap.get(cKey);
                    if (cols != null && !cols.isEmpty() && ref != null) {
                        var uKey = ref.uSchema() + "." + ref.uName();
                        var uCols = keyCols.get(uKey);
                        var uTarget = uniqueTarget.get(uKey);
                        if (uCols != null && uTarget != null) {
                            var sb = new StringBuilder("    ").append(prefix).append("FOREIGN KEY (");
                            appendUsageCols(sb, cols);
                            sb.append(") REFERENCES ").append(formatTableName(uTarget[0], uTarget[1])).append(" (");
                            appendUsageCols(sb, uCols);
                            sb.append(")");
                            if (ref.updateRule() != null && !"NO ACTION".equalsIgnoreCase(ref.updateRule())) {
                                sb.append(" ON UPDATE ").append(ref.updateRule());
                            }
                            if (ref.deleteRule() != null && !"NO ACTION".equalsIgnoreCase(ref.deleteRule())) {
                                sb.append(" ON DELETE ").append(ref.deleteRule());
                            }
                            constraintsByTable.computeIfAbsent(tKey, k -> new ArrayList<>()).add(sb.toString());
                        }
                    }
                } else if ("CHECK".equalsIgnoreCase(cType)) {
                    String clause = checkMap.get(cKey);
                    if (clause == null || isSyntheticNotNullCheck(cName, clause, notNullColsByTable.get(tKey))) {
                        continue;
                    }
                    constraintsByTable.computeIfAbsent(tKey, k -> new ArrayList<>())
                            .add("    " + prefix + "CHECK " + wrapCheckClause(clause));
                }
            }
        }

        for (var t : tables) {
            String key = t.schema() + "." + t.name();
            var lines = new ArrayList<String>();
            var cols = columnsByTable.get(key);
            if (cols != null) {
                lines.addAll(cols);
            }
            var cons = constraintsByTable.get(key);
            if (cons != null) {
                lines.addAll(cons);
            }
            var sb = new StringBuilder("CREATE TABLE ")
                    .append(formatTableName(t.schema(), t.name()))
                    .append(" (\n")
                    .append(String.join(",\n", lines))
                    .append("\n);");
            items.add(new BasStructureItem(BasStructureKind.TABLE, t.schema(), t.name(), null, sb.toString()));
        }
    }

    private void extractIndexes(Connection conn, List<BasStructureItem> items) throws Exception {
        record IdxKey(String schema, String table, String index) {
        }
        var indexes = new LinkedHashMap<IdxKey, List<IndexCol>>();
        String sql = "SELECT idx.TABLE_SCHEM, idx.TABLE_NAME, idx.NON_UNIQUE, idx.INDEX_NAME, "
                + "idx.ORDINAL_POSITION, idx.COLUMN_NAME, idx.ASC_OR_DESC "
                + "FROM INFORMATION_SCHEMA.SYSTEM_INDEXINFO idx "
                + "WHERE idx.INDEX_NAME NOT LIKE 'SYS_IDX_%' "
                + "AND NOT EXISTS ("
                + "SELECT 1 FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc "
                + "WHERE tc.TABLE_SCHEMA = idx.TABLE_SCHEM "
                + "AND tc.TABLE_NAME = idx.TABLE_NAME "
                + "AND tc.CONSTRAINT_NAME = idx.INDEX_NAME "
                + "AND tc.CONSTRAINT_TYPE IN ('PRIMARY KEY', 'UNIQUE', 'FOREIGN KEY')"
                + ") "
                + "ORDER BY idx.TABLE_SCHEM, idx.TABLE_NAME, idx.INDEX_NAME, idx.ORDINAL_POSITION";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String schema = trimToNull(rs.getString("TABLE_SCHEM"));
                String table = trimToNull(rs.getString("TABLE_NAME"));
                String indexName = trimToNull(rs.getString("INDEX_NAME"));
                String colName = trimToNull(rs.getString("COLUMN_NAME"));
                if (table == null || indexName == null || colName == null || isSystemSchema(schema)) {
                    continue;
                }
                boolean nonUnique = rs.getBoolean("NON_UNIQUE");
                int pos = rs.getInt("ORDINAL_POSITION");
                String ascDesc = trimToNull(rs.getString("ASC_OR_DESC"));
                indexes.computeIfAbsent(new IdxKey(schema, table, indexName), k -> new ArrayList<>())
                        .add(new IndexCol(pos, colName, !nonUnique, ascDesc));
            }
        }
        for (var entry : indexes.entrySet()) {
            var k = entry.getKey();
            var cols = entry.getValue();
            cols.sort(Comparator.comparingInt(IndexCol::position));
            boolean unique = cols.get(0).unique();
            var ddl = buildIndexDdl(k.schema(), k.table(), k.index(), unique, cols);
            items.add(new BasStructureItem(BasStructureKind.INDEX, k.schema(), k.index(), null, ddl));
        }
    }

    private void extractViews(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT TABLE_SCHEMA, TABLE_NAME, VIEW_DEFINITION FROM INFORMATION_SCHEMA.VIEWS "
                + "ORDER BY TABLE_SCHEMA, TABLE_NAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String schema = trimToNull(rs.getString("TABLE_SCHEMA"));
                String name = trimToNull(rs.getString("TABLE_NAME"));
                String def = trimToNull(readText(rs, "VIEW_DEFINITION"));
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

    private void extractRoutines(Connection conn, List<BasStructureItem> items) throws Exception {
        record ParamInfo(int pos, String mode, String name, String dtd) {
        }
        var paramsBySpecific = new HashMap<String, List<ParamInfo>>();
        String pSql = "SELECT SPECIFIC_SCHEMA, SPECIFIC_NAME, ORDINAL_POSITION, PARAMETER_MODE, PARAMETER_NAME, DTD_IDENTIFIER "
                + "FROM INFORMATION_SCHEMA.PARAMETERS "
                + "WHERE ORDINAL_POSITION > 0 "
                + "ORDER BY SPECIFIC_SCHEMA, SPECIFIC_NAME, ORDINAL_POSITION";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(pSql)) {
            while (rs.next()) {
                String sSchema = trimToNull(rs.getString("SPECIFIC_SCHEMA"));
                String sName = trimToNull(rs.getString("SPECIFIC_NAME"));
                if (sName == null || isSystemSchema(sSchema)) {
                    continue;
                }
                paramsBySpecific.computeIfAbsent(sSchema + "." + sName, k -> new ArrayList<>())
                        .add(new ParamInfo(
                                rs.getInt("ORDINAL_POSITION"),
                                trimToNull(rs.getString("PARAMETER_MODE")),
                                trimToNull(rs.getString("PARAMETER_NAME")),
                                trimToNull(rs.getString("DTD_IDENTIFIER"))));
            }
        }

        // Count routines per schema.name to detect overloads
        var nameCounts = new TreeMap<String, Integer>(String.CASE_INSENSITIVE_ORDER);
        record RoutineRow(String specificSchema, String specificName, String schema, String name, String type,
                          String returnType, String body, String definition, String dataAccess, String deterministic,
                          String externalName, String paramStyle) {
        }
        var routines = new ArrayList<RoutineRow>();
        String sql = "SELECT SPECIFIC_SCHEMA, SPECIFIC_NAME, ROUTINE_SCHEMA, ROUTINE_NAME, ROUTINE_TYPE, "
                + "DATA_TYPE, ROUTINE_BODY, ROUTINE_DEFINITION, SQL_DATA_ACCESS, IS_DETERMINISTIC, "
                + "EXTERNAL_NAME, PARAMETER_STYLE "
                + "FROM INFORMATION_SCHEMA.ROUTINES ORDER BY ROUTINE_SCHEMA, ROUTINE_NAME, SPECIFIC_NAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String schema = trimToNull(rs.getString("ROUTINE_SCHEMA"));
                String name = trimToNull(rs.getString("ROUTINE_NAME"));
                if (name == null || isSystemSchema(schema)) {
                    continue;
                }
                var row = new RoutineRow(
                        trimToNull(rs.getString("SPECIFIC_SCHEMA")),
                        trimToNull(rs.getString("SPECIFIC_NAME")),
                        schema,
                        name,
                        trimToNull(rs.getString("ROUTINE_TYPE")),
                        trimToNull(rs.getString("DATA_TYPE")),
                        trimToNull(rs.getString("ROUTINE_BODY")),
                        readText(rs, "ROUTINE_DEFINITION"),
                        trimToNull(rs.getString("SQL_DATA_ACCESS")),
                        trimToNull(rs.getString("IS_DETERMINISTIC")),
                        trimToNull(rs.getString("EXTERNAL_NAME")),
                        trimToNull(rs.getString("PARAMETER_STYLE")));
                routines.add(row);
                nameCounts.merge(schema + "." + name, 1, Integer::sum);
            }
        }

        for (var r : routines) {
            boolean isFunction = "FUNCTION".equalsIgnoreCase(r.type());
            var kind = isFunction ? BasStructureKind.FUNCTION : BasStructureKind.PROCEDURE;
            var params = paramsBySpecific.getOrDefault(r.specificSchema() + "." + r.specificName(), List.of());
            var paramListSb = new StringBuilder();
            var sigSb = new StringBuilder();
            for (int i = 0; i < params.size(); i++) {
                if (i > 0) {
                    paramListSb.append(", ");
                    sigSb.append(", ");
                }
                var p = params.get(i);
                if (!isFunction && p.mode() != null) {
                    paramListSb.append(p.mode()).append(" ");
                }
                if (p.name() != null) {
                    paramListSb.append(p.name()).append(" ");
                }
                paramListSb.append(p.dtd() != null ? p.dtd() : "OBJECT");
                sigSb.append(p.dtd() != null ? p.dtd() : "OBJECT");
            }

            var sb = new StringBuilder("CREATE ").append(isFunction ? "FUNCTION " : "PROCEDURE ")
                    .append(formatTableName(r.schema(), r.name()))
                    .append("(").append(paramListSb).append(")");
            if (isFunction && r.returnType() != null) {
                sb.append("\nRETURNS ").append(r.returnType());
            }
            if (r.body() != null) {
                sb.append("\nLANGUAGE ").append(r.body());
            }
            if ("YES".equalsIgnoreCase(r.deterministic())) {
                sb.append("\nDETERMINISTIC");
            }
            if (r.dataAccess() != null) {
                sb.append("\n").append(r.dataAccess());
            }
            if ("EXTERNAL".equalsIgnoreCase(r.body()) && r.externalName() != null) {
                if (r.paramStyle() != null) {
                    sb.append("\nPARAMETER STYLE ").append(r.paramStyle());
                }
                sb.append("\nEXTERNAL NAME '").append(r.externalName()).append("'");
            } else if (r.definition() != null && !r.definition().isBlank()) {
                sb.append("\n").append(r.definition().trim());
            }
            String signature = nameCounts.getOrDefault(r.schema() + "." + r.name(), 0) > 1
                    ? sigSb.toString()
                    : null;
            items.add(new BasStructureItem(kind, r.schema(), r.name(), signature, normalizeDdl(sb.toString())));
        }
    }

    private void extractTriggers(Connection conn, List<BasStructureItem> items) throws Exception {
        String sql = "SELECT TRIGGER_SCHEMA, TRIGGER_NAME, EVENT_MANIPULATION, EVENT_OBJECT_SCHEMA, "
                + "EVENT_OBJECT_TABLE, ACTION_CONDITION, ACTION_STATEMENT, ACTION_ORIENTATION, ACTION_TIMING, "
                + "ACTION_REFERENCE_OLD_ROW, ACTION_REFERENCE_NEW_ROW, ACTION_REFERENCE_OLD_TABLE, ACTION_REFERENCE_NEW_TABLE "
                + "FROM INFORMATION_SCHEMA.TRIGGERS ORDER BY TRIGGER_SCHEMA, TRIGGER_NAME";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String schema = trimToNull(rs.getString("TRIGGER_SCHEMA"));
                String name = trimToNull(rs.getString("TRIGGER_NAME"));
                if (name == null || isSystemSchema(schema)) {
                    continue;
                }
                String event = trimToNull(rs.getString("EVENT_MANIPULATION"));
                String objSchema = trimToNull(rs.getString("EVENT_OBJECT_SCHEMA"));
                String objTable = trimToNull(rs.getString("EVENT_OBJECT_TABLE"));
                String timing = trimToNull(rs.getString("ACTION_TIMING"));
                String orientation = trimToNull(rs.getString("ACTION_ORIENTATION"));
                String condition = trimToNull(readText(rs, "ACTION_CONDITION"));
                String action = trimToNull(readText(rs, "ACTION_STATEMENT"));
                String oldRow = trimToNull(rs.getString("ACTION_REFERENCE_OLD_ROW"));
                String newRow = trimToNull(rs.getString("ACTION_REFERENCE_NEW_ROW"));
                String oldTable = trimToNull(rs.getString("ACTION_REFERENCE_OLD_TABLE"));
                String newTable = trimToNull(rs.getString("ACTION_REFERENCE_NEW_TABLE"));

                var sb = new StringBuilder("CREATE TRIGGER ")
                        .append(formatTableName(schema, name))
                        .append(" ").append(timing != null ? timing : "BEFORE")
                        .append(" ").append(event != null ? event : "INSERT")
                        .append(" ON ").append(formatTableName(objSchema, objTable));
                var refs = new ArrayList<String>();
                if (oldRow != null) {
                    refs.add("OLD ROW AS " + oldRow);
                }
                if (newRow != null) {
                    refs.add("NEW ROW AS " + newRow);
                }
                if (oldTable != null) {
                    refs.add("OLD TABLE AS " + oldTable);
                }
                if (newTable != null) {
                    refs.add("NEW TABLE AS " + newTable);
                }
                if (!refs.isEmpty()) {
                    sb.append(" REFERENCING ").append(String.join(" ", refs));
                }
                sb.append(" FOR EACH ").append(orientation != null ? orientation : "ROW");
                if (condition != null) {
                    sb.append(" WHEN (").append(condition).append(")");
                }
                if (action != null) {
                    sb.append("\n").append(action);
                }
                items.add(new BasStructureItem(BasStructureKind.TRIGGER, schema, name, null, normalizeDdl(sb.toString())));
            }
        }
    }

    private static void appendUsageCols(StringBuilder sb, List<?> cols) {
        for (int i = 0; i < cols.size(); i++) {
            if (i > 0) {
                sb.append(", ");
            }
            var item = cols.get(i);
            try {
                var method = item.getClass().getMethod("col");
                sb.append(method.invoke(item));
            } catch (Exception e) {
                sb.append(item);
            }
        }
    }

    private static String wrapCheckClause(String clause) {
        var trimmed = clause.trim();
        if (trimmed.startsWith("(") && trimmed.endsWith(")")) {
            return trimmed;
        }
        return "(" + trimmed + ")";
    }

    private static boolean isSyntheticNotNullCheck(String constraintName, String clause, Set<String> notNullCols) {
        if (constraintName == null || !constraintName.toUpperCase(Locale.ROOT).startsWith("SYS_CT_")) {
            return false;
        }
        if (notNullCols == null || notNullCols.isEmpty()) {
            return false;
        }
        var upper = clause.trim().toUpperCase(Locale.ROOT);
        while (upper.startsWith("(") && upper.endsWith(")")) {
            upper = upper.substring(1, upper.length() - 1).trim();
        }
        if (!upper.endsWith(" IS NOT NULL")) {
            return false;
        }
        var colPart = upper.substring(0, upper.length() - " IS NOT NULL".length()).trim();
        if (colPart.contains(".")) {
            colPart = colPart.substring(colPart.lastIndexOf('.') + 1).trim();
        }
        colPart = colPart.replace("\"", "");
        return notNullCols.contains(colPart);
    }

}
