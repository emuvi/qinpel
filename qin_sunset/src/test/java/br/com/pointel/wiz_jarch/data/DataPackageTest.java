package br.com.pointel.wiz_jarch.data;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNotSame;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.sql.DriverManager;
import java.util.List;

import org.junit.jupiter.api.Test;

public class DataPackageTest {

    @Test
    void resolvesDatabasePresetsFromJdbcUrls() {
        assertEquals(Based.SQLiteLocal, Based.fromURL("jdbc:sqlite:test.db"));
        assertEquals(Based.PostgreClient, Based.fromURL("jdbc:postgresql://localhost/app"));
        assertEquals(Based.MySQLClient, Based.fromURL("jdbc:mysql://localhost/app"));
        assertNull(Based.fromURL("jdbc:unknown://localhost/app"));
        assertEquals(Based.SQLiteLocal.getUrlIdentity(), "jdbc:sqlite:");
        assertEquals(Based.PostgreClient.defaultPort, Integer.valueOf(5432));
    }

    @Test
    void createsDeepCopiesAndPreservesJsonValues() {
        var valued = new Valued("name", Nature.Chars, "pointel");
        var original = new Filter(valued);

        var clone = original.clone();

        assertNotSame(original, clone);
        assertNotSame(original.valued, clone.valued);
        assertEquals(original, clone);
        assertEquals(original.hashCode(), clone.hashCode());
        assertEquals(original.valued.value, clone.valued.value);

        var restored = Filter.fromChars(original.toChars());
        assertEquals(original, restored);
    }

    @Test
    void filterMutatorsChangeTheInstanceWhileUponMethodsClone() {
        var original = new Filter(new Valued("name", Nature.Chars, "alpha"));

        var changed = original.withLikes(FilterLikes.StartsWith);
        assertEquals(original, changed);
        assertEquals(FilterLikes.StartsWith, original.likes);

        var copied = original.uponLikes(FilterLikes.Contains);
        assertNotSame(original, copied);
        assertEquals(FilterLikes.StartsWith, original.likes);
        assertEquals(FilterLikes.Contains, copied.likes);
        assertTrue(original.hasValued());
        assertFalse(original.withNoValued().hasValued());
    }

    @Test
    void operationResultsReportJDBCCounts() {
        var deleted = new Deleted(new Delete(), 0);
        var unknown = new Deleted(new Delete(), -1);

        assertTrue(deleted.hadEffect());
        assertFalse(unknown.hadEffect());
    }

    @Test
    void executesParameterizedSqlWithESql() throws Exception {
        try (var connection = DriverManager.getConnection("jdbc:sqlite::memory:");
                var sql = new ESql(connection)) {
            assertEquals(connection, sql.getLink());

            sql.update("CREATE TABLE example (id INTEGER PRIMARY KEY, name TEXT)");
            assertEquals(1, sql.update("INSERT INTO example (name) VALUES (?)", "first"));
            assertEquals(1, sql.update("INSERT INTO example (name) VALUES (?)", "second"));

            assertEquals(List.of("first"), sql.selectRow("SELECT name FROM example WHERE id = ?", 1));
            assertEquals("second", sql.selectOne("SELECT name FROM example WHERE name = ?", "second"));

            var rows = sql.select("SELECT id, name FROM example ORDER BY id");
            assertEquals(2, rows.size());
            assertEquals(List.of(1, "first"), rows.get(0));
            assertEquals(List.of(2, "second"), rows.get(1));
        }
    }

    @Test
    void rollsTransactionsBackAndClosesTheESqlConnection() throws Exception {
        var connection = DriverManager.getConnection("jdbc:sqlite::memory:");
        var sql = new ESql(connection);
        sql.update("CREATE TABLE example (name TEXT)");

        sql.begin();
        sql.update("INSERT INTO example (name) VALUES (?)", "rolled back");
        sql.rollback();

        assertEquals(List.of(), sql.select("SELECT name FROM example"));
        assertNotNull(sql.getLink());

        sql.close();
        assertTrue(connection.isClosed());
    }
}
