package br.com.pointel.qin_sunset.mig;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

import br.com.pointel.qin_sunset.work.MigRiskAnalyzer;
import br.com.pointel.qin_sunset.work.MigSqlSplitter;

public class MigSqlSplitterTest {

    @Test
    void splitsMultipleStatementsIgnoringCommentsAndTrailingSemicolons() {
        var sql = """
                -- header comment; not a split
                CREATE TABLE users (id INT PRIMARY KEY);
                /* block comment ; still ignored */
                INSERT INTO users (id) VALUES (1);
                -- trailing comment only;
                """;
        var stmts = MigSqlSplitter.split(sql);
        assertEquals(2, stmts.size());
        assertTrue(stmts.get(0).contains("CREATE TABLE users"));
        assertTrue(stmts.get(1).contains("INSERT INTO users (id) VALUES (1)"));
    }

    @Test
    void preservesSemicolonsInsideLiteralsAndIdentifiers() {
        var sql = """
                INSERT INTO notes (body) VALUES ('hello; world ''quoted;''');
                CREATE TABLE "my;table" ("col;1" VARCHAR(20));
                """;
        var stmts = MigSqlSplitter.split(sql);
        assertEquals(2, stmts.size());
        assertEquals("INSERT INTO notes (body) VALUES ('hello; world ''quoted;''')", stmts.get(0));
        assertEquals("CREATE TABLE \"my;table\" (\"col;1\" VARCHAR(20))", stmts.get(1));
    }

    @Test
    void preservesPostgresDollarQuotedBlocks() {
        var sql = """
                CREATE FUNCTION fn_test() RETURNS void AS $$
                BEGIN
                    INSERT INTO logs VALUES ('a;b');
                    PERFORM 1;
                END;
                $$ LANGUAGE plpgsql;
                CREATE FUNCTION fn_named() RETURNS void AS $fn$
                BEGIN
                    PERFORM 2;
                END;
                $fn$ LANGUAGE plpgsql;
                """;
        var stmts = MigSqlSplitter.split(sql);
        assertEquals(2, stmts.size());
        assertTrue(stmts.get(0).contains("$$ LANGUAGE plpgsql"));
        assertTrue(stmts.get(1).contains("$fn$ LANGUAGE plpgsql"));
    }

    @Test
    void normalizesLineEndingsForChecksum() {
        var unix = "CREATE TABLE a (id INT);\nCREATE TABLE b (id INT);\n";
        var windows = "CREATE TABLE a (id INT);\r\nCREATE TABLE b (id INT);\r\n";
        assertEquals(MigSqlSplitter.sha256(unix), MigSqlSplitter.sha256(windows));
        assertEquals(64, MigSqlSplitter.sha256(unix).length());
    }

    @Test
    void analyzesRisksIgnoringCommentsAndStringLiterals() {
        var safeSql = """
                -- DROP TABLE should not trigger inside comment
                /* TRUNCATE TABLE also ignored */
                INSERT INTO audit (note) VALUES ('DROP COLUMN test; TRUNCATE');
                ALTER TABLE orders ALTER COLUMN status DROP DEFAULT;
                DELETE FROM logs WHERE id = 10;
                """;
        var safeRisks = MigRiskAnalyzer.analyze(safeSql);
        assertTrue(safeRisks.isEmpty(), "Expected no risks, got: " + safeRisks);
        assertFalse(MigRiskAnalyzer.isDestructive(safeRisks));

        var riskySql = """
                DROP INDEX idx_orders;
                DROP TABLE old_orders;
                ALTER TABLE customers DROP COLUMN legacy_code;
                TRUNCATE TABLE temp_data;
                """;
        var risks = MigRiskAnalyzer.analyze(riskySql);
        assertTrue(risks.contains("DROP_INDEX"));
        assertTrue(risks.contains("DROP_TABLE"));
        assertTrue(risks.contains("DROP_COLUMN"));
        assertTrue(risks.contains("TRUNCATE"));
        assertTrue(MigRiskAnalyzer.isDestructive(risks));

        var moderateOnly = MigRiskAnalyzer.analyze("DROP INDEX idx_only;");
        assertEquals(1, moderateOnly.size());
        assertEquals("DROP_INDEX", moderateOnly.get(0));
        assertFalse(MigRiskAnalyzer.isDestructive(moderateOnly));
    }

}
