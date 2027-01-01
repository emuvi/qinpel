package br.com.pointel.qin_sunset.work;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Heuristically tags migration SQL risks after removing comments and
 * single-quoted literals. This is not a full SQL parser.
 */
public final class MigRiskAnalyzer {

    private static final Pattern DROP_TABLE = Pattern.compile("\\bDROP\\s+TABLE\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern DROP_COLUMN = Pattern.compile("\\bDROP\\s+COLUMN\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern TRUNCATE = Pattern.compile("\\bTRUNCATE\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern DROP_SCHEMA = Pattern.compile("\\bDROP\\s+SCHEMA\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern DROP_DATABASE = Pattern.compile("\\bDROP\\s+DATABASE\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern DROP_MATERIALIZED_VIEW = Pattern.compile("\\bDROP\\s+MATERIALIZED\\s+VIEW\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern DROP_VIEW = Pattern.compile("\\bDROP\\s+VIEW\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern ALTER_TABLE_DROP = Pattern.compile(
            "\\bALTER\\s+TABLE\\b[^;]*\\bDROP\\s+(?:IF\\s+EXISTS\\s+)?(?!(?:DEFAULT|COLUMN|CONSTRAINT|PRIMARY\\s+KEY|FOREIGN\\s+KEY|INDEX|KEY|CHECK)\\b)[A-Za-z_\"`\\[]",
            Pattern.CASE_INSENSITIVE);

    private static final Pattern DROP_INDEX = Pattern.compile("\\bDROP\\s+INDEX\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern DROP_CONSTRAINT = Pattern.compile("\\bDROP\\s+CONSTRAINT\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern DELETE_FROM = Pattern.compile("\\bDELETE\\s+FROM\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern WHERE_CLAUSE = Pattern.compile("\\bWHERE\\b", Pattern.CASE_INSENSITIVE);

    private static final Set<String> DESTRUCTIVE_TAGS = Set.of(
            "DROP_TABLE",
            "DROP_COLUMN",
            "TRUNCATE",
            "DROP_SCHEMA",
            "DROP_DATABASE",
            "DROP_VIEW",
            "DROP_MATERIALIZED_VIEW",
            "ALTER_TABLE_DROP"
    );

    private MigRiskAnalyzer() {
    }

    /**
     * Identifies recognized risk tags in statement order without duplicates.
     *
     * @param sql SQL text, possibly null
     * @return detected risk tags
     */
    public static List<String> analyze(String sql) {
        var risks = new LinkedHashSet<String>();
        if (sql == null || sql.isBlank()) {
            return new ArrayList<>();
        }
        var statements = MigSqlSplitter.split(sql);
        for (var stmt : statements) {
            var cleaned = stripCommentsAndLiterals(stmt);
            if (DROP_TABLE.matcher(cleaned).find()) {
                risks.add("DROP_TABLE");
            }
            if (DROP_COLUMN.matcher(cleaned).find()) {
                risks.add("DROP_COLUMN");
            }
            if (TRUNCATE.matcher(cleaned).find()) {
                risks.add("TRUNCATE");
            }
            if (DROP_SCHEMA.matcher(cleaned).find()) {
                risks.add("DROP_SCHEMA");
            }
            if (DROP_DATABASE.matcher(cleaned).find()) {
                risks.add("DROP_DATABASE");
            }
            if (DROP_MATERIALIZED_VIEW.matcher(cleaned).find()) {
                risks.add("DROP_MATERIALIZED_VIEW");
            }
            if (DROP_VIEW.matcher(cleaned).find()) {
                risks.add("DROP_VIEW");
            }
            if (ALTER_TABLE_DROP.matcher(cleaned).find()) {
                risks.add("ALTER_TABLE_DROP");
            }
            if (DROP_INDEX.matcher(cleaned).find()) {
                risks.add("DROP_INDEX");
            }
            if (DROP_CONSTRAINT.matcher(cleaned).find()) {
                risks.add("DROP_CONSTRAINT");
            }
            if (DELETE_FROM.matcher(cleaned).find() && !WHERE_CLAUSE.matcher(cleaned).find()) {
                risks.add("DELETE_WITHOUT_WHERE");
            }
        }
        return new ArrayList<>(risks);
    }

    /**
     * Checks whether any tag belongs to the destructive category. Some
     * reported risks, such as unqualified deletes, are not in that category.
     *
     * @param risks risk tags, possibly null
     * @return whether a destructive tag is present
     */
    public static boolean isDestructive(List<String> risks) {
        if (risks == null || risks.isEmpty()) {
            return false;
        }
        for (var risk : risks) {
            if (DESTRUCTIVE_TAGS.contains(risk)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Analyzes SQL and checks its tags for destructive operations.
     *
     * @param sql SQL text, possibly null
     * @return whether a destructive tag is detected
     */
    public static boolean isDestructiveSql(String sql) {
        return isDestructive(analyze(sql));
    }

    /**
     * Removes line and block comments and replaces single-quoted literals.
     *
     * @param sql SQL text, possibly null
     * @return normalized text with comments and literals removed
     */
    public static String stripCommentsAndLiterals(String sql) {
        if (sql == null || sql.isEmpty()) {
            return "";
        }
        var norm = MigSqlSplitter.normalizeSql(sql);
        var len = norm.length();
        var out = new StringBuilder(len);
        int i = 0;
        while (i < len) {
            char ch = norm.charAt(i);
            char next = (i + 1 < len) ? norm.charAt(i + 1) : '\0';

            if (ch == '-' && next == '-') {
                int end = norm.indexOf('\n', i + 2);
                out.append(' ');
                i = (end < 0) ? len : end + 1;
                continue;
            }
            if (ch == '/' && next == '*') {
                int end = norm.indexOf("*/", i + 2);
                out.append(' ');
                i = (end < 0) ? len : end + 2;
                continue;
            }
            if (ch == '\'') {
                out.append("''");
                i++;
                while (i < len) {
                    char c = norm.charAt(i);
                    i++;
                    if (c == '\'') {
                        if (i < len && norm.charAt(i) == '\'') {
                            i++;
                        } else {
                            break;
                        }
                    }
                }
                continue;
            }
            out.append(ch);
            i++;
        }
        return out.toString();
    }

}
