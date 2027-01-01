package br.com.pointel.qin_sunset.work;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Set;

/** Extracts MySQL and MariaDB structure definitions. */
public class BasStructureMySqlExtractor extends BasStructureExtractor {

    private static final Set<BasStructureKind> BASE_SUPPORTED = Collections.unmodifiableSet(EnumSet.of(
            BasStructureKind.TABLE,
            BasStructureKind.INDEX,
            BasStructureKind.VIEW,
            BasStructureKind.FUNCTION,
            BasStructureKind.PROCEDURE,
            BasStructureKind.TRIGGER,
            BasStructureKind.EVENT));

    private static final Set<BasStructureKind> WITH_SEQUENCE_SUPPORTED = Collections.unmodifiableSet(EnumSet.of(
            BasStructureKind.SEQUENCE,
            BasStructureKind.TABLE,
            BasStructureKind.INDEX,
            BasStructureKind.VIEW,
            BasStructureKind.FUNCTION,
            BasStructureKind.PROCEDURE,
            BasStructureKind.TRIGGER,
            BasStructureKind.EVENT));

    @Override
    public Set<BasStructureKind> supportedKinds() {
        return BASE_SUPPORTED;
    }

    /**
     * Includes sequence support when the connection identifies MariaDB.
     * Metadata failures fall back to the MySQL set.
     *
     * @param conn open JDBC connection
     * @return supported object kinds
     */
    public Set<BasStructureKind> supportedKinds(Connection conn) {
        try {
            if (isMariaDb(conn)) {
                return WITH_SEQUENCE_SUPPORTED;
            }
        } catch (SQLException ignore) {
        }
        return BASE_SUPPORTED;
    }

    @Override
    public List<BasStructureItem> extract(Connection conn) throws Exception {
        var items = new ArrayList<BasStructureItem>();
        String schema = currentDatabase(conn);
        if (schema == null || schema.isBlank()) {
            return items;
        }
        if (isMariaDb(conn)) {
            extractSequences(conn, schema, items);
        }
        extractTables(conn, schema, items);
        extractIndexes(conn, schema, items);
        extractViews(conn, schema, items);
        extractRoutines(conn, schema, "FUNCTION", BasStructureKind.FUNCTION, items);
        extractRoutines(conn, schema, "PROCEDURE", BasStructureKind.PROCEDURE, items);
        extractTriggers(conn, schema, items);
        extractEvents(conn, schema, items);
        return items;
    }

    private static boolean isMariaDb(Connection conn) throws SQLException {
        var product = conn.getMetaData().getDatabaseProductName();
        return product != null && product.toLowerCase(java.util.Locale.ROOT).contains("mariadb");
    }

    private static String currentDatabase(Connection conn) throws SQLException {
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery("SELECT DATABASE()")) {
            return rs.next() ? trimToNull(rs.getString(1)) : null;
        }
    }

    private void extractSequences(Connection conn, String schema, List<BasStructureItem> items) throws Exception {
        var names = new ArrayList<String>();
        String sql = "SELECT TABLE_NAME FROM information_schema.TABLES "
                + "WHERE TABLE_SCHEMA = ? AND TABLE_TYPE = 'SEQUENCE' ORDER BY TABLE_NAME";
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, schema);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    names.add(rs.getString(1));
                }
            }
        } catch (SQLException ignore) {
            return;
        }
        for (var name : names) {
            var ddl = showCreate(conn, "SHOW CREATE SEQUENCE " + backtick(schema) + "." + backtick(name), 2);
            if (ddl != null) {
                items.add(new BasStructureItem(BasStructureKind.SEQUENCE, schema, name, null, normalizeDdl(ddl)));
            }
        }
    }

    private void extractTables(Connection conn, String schema, List<BasStructureItem> items) throws Exception {
        var names = new ArrayList<String>();
        String sql = "SELECT TABLE_NAME FROM information_schema.TABLES "
                + "WHERE TABLE_SCHEMA = ? AND TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME";
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, schema);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    names.add(rs.getString(1));
                }
            }
        }
        for (var name : names) {
            String ddl = showCreate(conn, "SHOW CREATE TABLE " + backtick(schema) + "." + backtick(name), 2);
            if (ddl == null) {
                ddl = buildGenericTableDdl(conn, schema, null, name);
            }
            items.add(new BasStructureItem(BasStructureKind.TABLE, schema, name, null, normalizeDdl(ddl)));
        }
    }

    private void extractIndexes(Connection conn, String schema, List<BasStructureItem> items) throws Exception {
        record IdxKey(String table, String index) {
        }
        var indexes = new LinkedHashMap<IdxKey, List<IndexCol>>();
        String sql = "SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE, SEQ_IN_INDEX, COLUMN_NAME, COLLATION "
                + "FROM information_schema.STATISTICS "
                + "WHERE TABLE_SCHEMA = ? AND INDEX_NAME <> 'PRIMARY' "
                + "ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX";
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, schema);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    String table = rs.getString("TABLE_NAME");
                    String indexName = rs.getString("INDEX_NAME");
                    String colName = rs.getString("COLUMN_NAME");
                    if (colName == null) {
                        continue;
                    }
                    boolean nonUnique = rs.getInt("NON_UNIQUE") != 0;
                    int seq = rs.getInt("SEQ_IN_INDEX");
                    String collation = rs.getString("COLLATION");
                    indexes.computeIfAbsent(new IdxKey(table, indexName), k -> new ArrayList<>())
                            .add(new IndexCol(seq, colName, !nonUnique, collation));
                }
            }
        }
        for (var entry : indexes.entrySet()) {
            var k = entry.getKey();
            var cols = entry.getValue();
            cols.sort(Comparator.comparingInt(IndexCol::position));
            boolean unique = cols.get(0).unique();
            var ddl = buildIndexDdl(schema, k.table(), k.index(), unique, cols);
            items.add(new BasStructureItem(BasStructureKind.INDEX, schema, k.index(), null, ddl));
        }
    }

    private void extractViews(Connection conn, String schema, List<BasStructureItem> items) throws Exception {
        var names = new ArrayList<String>();
        String sql = "SELECT TABLE_NAME FROM information_schema.VIEWS WHERE TABLE_SCHEMA = ? ORDER BY TABLE_NAME";
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, schema);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    names.add(rs.getString(1));
                }
            }
        }
        for (var name : names) {
            String ddl = showCreate(conn, "SHOW CREATE VIEW " + backtick(schema) + "." + backtick(name), 2);
            if (ddl != null) {
                items.add(new BasStructureItem(BasStructureKind.VIEW, schema, name, null, normalizeDdl(ddl)));
            }
        }
    }

    private void extractRoutines(
            Connection conn, String schema, String routineType, BasStructureKind kind, List<BasStructureItem> items)
            throws Exception {
        var rows = new ArrayList<String[]>();
        String sql = "SELECT ROUTINE_NAME, ROUTINE_DEFINITION FROM information_schema.ROUTINES "
                + "WHERE ROUTINE_SCHEMA = ? AND ROUTINE_TYPE = ? ORDER BY ROUTINE_NAME";
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, schema);
            stmt.setString(2, routineType);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    rows.add(new String[] {rs.getString(1), readText(rs, 2)});
                }
            }
        }
        for (var row : rows) {
            String name = row[0];
            String ddl = showCreate(conn, "SHOW CREATE " + routineType + " " + backtick(schema) + "." + backtick(name), 3);
            if (ddl == null && row[1] != null) {
                ddl = "CREATE " + routineType + " " + formatTableName(schema, name) + "()\n" + row[1];
            }
            if (ddl != null) {
                items.add(new BasStructureItem(kind, schema, name, null, normalizeDdl(ddl)));
            }
        }
    }

    private void extractTriggers(Connection conn, String schema, List<BasStructureItem> items) throws Exception {
        var rows = new ArrayList<String[]>();
        String sql = "SELECT TRIGGER_NAME, ACTION_TIMING, EVENT_MANIPULATION, EVENT_OBJECT_TABLE, ACTION_STATEMENT "
                + "FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA = ? ORDER BY TRIGGER_NAME";
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, schema);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    rows.add(new String[] {
                            rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), readText(rs, 5)
                    });
                }
            }
        }
        for (var row : rows) {
            String name = row[0];
            String ddl = showCreate(conn, "SHOW CREATE TRIGGER " + backtick(schema) + "." + backtick(name), 3);
            if (ddl == null) {
                ddl = "CREATE TRIGGER " + formatTableName(schema, name) + " " + row[1] + " " + row[2]
                        + " ON " + formatTableName(schema, row[3]) + " FOR EACH ROW\n" + row[4];
            }
            items.add(new BasStructureItem(BasStructureKind.TRIGGER, schema, name, null, normalizeDdl(ddl)));
        }
    }

    private void extractEvents(Connection conn, String schema, List<BasStructureItem> items) throws Exception {
        var names = new ArrayList<String>();
        String sql = "SELECT EVENT_NAME FROM information_schema.EVENTS WHERE EVENT_SCHEMA = ? ORDER BY EVENT_NAME";
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, schema);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    names.add(rs.getString(1));
                }
            }
        } catch (SQLException ignore) {
            return;
        }
        for (var name : names) {
            String ddl = showCreate(conn, "SHOW CREATE EVENT " + backtick(schema) + "." + backtick(name), 4);
            if (ddl != null) {
                items.add(new BasStructureItem(BasStructureKind.EVENT, schema, name, null, normalizeDdl(ddl)));
            }
        }
    }

    private static String showCreate(Connection conn, String sql, int colIndex) {
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            if (rs.next()) {
                return readText(rs, colIndex);
            }
        } catch (SQLException ignore) {
        }
        return null;
    }

    private static String backtick(String ident) {
        return "`" + ident.replace("`", "``") + "`";
    }

}
