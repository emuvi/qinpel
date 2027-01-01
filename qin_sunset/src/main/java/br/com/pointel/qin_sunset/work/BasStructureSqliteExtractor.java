package br.com.pointel.qin_sunset.work;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.Collections;
import java.util.EnumSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/** Extracts SQLite object definitions from the schema catalog. */
public class BasStructureSqliteExtractor extends BasStructureExtractor {

    private static final Set<BasStructureKind> SUPPORTED = Collections.unmodifiableSet(EnumSet.of(
            BasStructureKind.TABLE,
            BasStructureKind.INDEX,
            BasStructureKind.VIEW,
            BasStructureKind.TRIGGER));

    @Override
    public Set<BasStructureKind> supportedKinds() {
        return SUPPORTED;
    }

    @Override
    public List<BasStructureItem> extract(Connection conn) throws Exception {
        var items = new ArrayList<BasStructureItem>();
        String sql = "SELECT type, name, sql FROM sqlite_master "
                + "WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' "
                + "ORDER BY type, name";
        try (Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                String type = rs.getString("type");
                String name = rs.getString("name");
                String ddl = normalizeDdl(readText(rs, "sql"));
                if (type == null || name == null || ddl.isEmpty()) {
                    continue;
                }
                BasStructureKind kind = switch (type.toLowerCase(Locale.ROOT)) {
                    case "table" -> BasStructureKind.TABLE;
                    case "index" -> BasStructureKind.INDEX;
                    case "view" -> BasStructureKind.VIEW;
                    case "trigger" -> BasStructureKind.TRIGGER;
                    default -> null;
                };
                if (kind != null) {
                    items.add(new BasStructureItem(kind, null, name, null, ddl));
                }
            }
        }
        return items;
    }

}
