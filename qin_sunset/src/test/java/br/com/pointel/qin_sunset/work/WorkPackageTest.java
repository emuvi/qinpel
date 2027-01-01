package br.com.pointel.qin_sunset.work;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class WorkPackageTest {

    @Test
    void listsImmediateChildrenByTypeAndSuffix(@TempDir Path temp) throws Exception {
        Files.createDirectory(temp.resolve("folder.txt"));
        Files.writeString(temp.resolve("z.txt"), "");
        Files.writeString(temp.resolve("a.txt"), "");
        Files.writeString(temp.resolve("other.TXT"), "");

        assertEquals("a.txt\nz.txt\n", Utils.listFolder(temp.toFile(), false, true, ".txt"));
        assertEquals("folder.txt\n", Utils.listFolder(temp.toFile(), true, false, null));
        assertEquals("", Utils.listFolder(temp.resolve("missing").toFile(), true, true, null));
    }

    @Test
    void listsNestedExtensionsAndResolvesPaths(@TempDir Path temp) throws Exception {
        Files.createDirectory(temp.resolve("nested"));
        Files.writeString(temp.resolve("one.GIZ"), "");
        Files.writeString(temp.resolve("nested").resolve("two.giz"), "");
        Files.writeString(temp.resolve("nested").resolve("ignored.txt"), "");
        var paths = Set.of(Utils.listFilesWithExtension(temp.toFile(), ".giz").split("\n"));
        assertEquals(Set.of(File.separator + "one.GIZ",
                File.separator + "nested" + File.separator + "two.giz"), paths);
        assertEquals(temp.resolve("nested").resolve("two.giz").toFile(),
                Utils.resolveFile(Path.of("nested", "two.giz").toString(), temp.toString()));
        assertEquals(temp.resolve("one.GIZ").toFile(),
                Utils.resolveFile(temp.resolve("one.GIZ").toString(), temp.resolve("nested").toString()));
        assertEquals("text/javascript", Utils.getMimeType("tool.js"));
        assertEquals("application/octet-stream", Utils.getMimeType("README"));
        assertEquals("application/PNG", Utils.getMimeType("image.PNG"));
    }

    @Test
    void classifiesDistinctRisksAndIgnoresQuotedOrCommentedText() {
        var risks = MigRiskAnalyzer.analyze("""
                -- DROP TABLE ignored
                DELETE FROM audit;
                DELETE FROM audit;
                DROP INDEX old_index;
                INSERT INTO log VALUES ('TRUNCATE TABLE x');
                """);
        assertEquals(List.of("DELETE_WITHOUT_WHERE", "DROP_INDEX"), risks);
        assertFalse(MigRiskAnalyzer.isDestructive(risks));
        assertTrue(MigRiskAnalyzer.isDestructiveSql("ALTER TABLE users DROP legacy;"));
        assertTrue(MigRiskAnalyzer.analyze(null).isEmpty());
    }

    @Test
    void splitsBacktickIdentifiersAndIgnoresCommentOnlyFragments() {
        var statements = MigSqlSplitter.split(
                "/* ignored; */; SELECT `semi;colon` FROM items;\r\n-- trailing;");
        assertEquals(1, statements.size());
        assertEquals("SELECT `semi;colon` FROM items", statements.get(0));
        assertTrue(MigSqlSplitter.split("-- comment only;\r\n/* still comment; */").isEmpty());
        assertEquals("a\nb\nc", MigSqlSplitter.normalizeSql("a\rb\r\nc"));
    }

    @Test
    void jvmLocksConflictAcrossThreadsAndAreReleased() throws Exception {
        var manager = new MigLockManager();
        try (var executor = Executors.newSingleThreadExecutor();
             var handle = manager.acquireJvmOnly("main")) {
            var conflict = executor.submit(() -> assertThrows(MigException.class,
                    () -> manager.acquireJvmOnly("main"))).get(5, TimeUnit.SECONDS);
            assertEquals(409, conflict.httpStatus);
            assertEquals("LOCK_CONFLICT", conflict.errorCode);
            assertTrue(executor.submit(() -> {
                try (var other = manager.acquireJvmOnly("other")) {
                    return true;
                }
            }).get(5, TimeUnit.SECONDS));
            handle.close();
            assertTrue(executor.submit(() -> {
                try (var acquired = manager.acquireJvmOnly("main")) {
                    return true;
                }
            }).get(5, TimeUnit.SECONDS));
        }
    }

    @Test
    void migrationErrorResponseCopiesDetailsAndContext() {
        var details = new ArrayList<>(List.of("first"));
        var cause = new IllegalStateException("cause");
        var error = new MigException(409, "FAILED", "message", "base", "run",
                "v1", 2, true, details, cause);
        details.add("outside");
        var response = error.toErrorRes();
        response.details.add("response only");
        assertEquals(List.of("first"), error.details);
        assertEquals(409, response.status);
        assertEquals("FAILED", response.errorCode);
        assertEquals("base", response.base);
        assertEquals("run", response.runId);
        assertEquals("v1", response.failedVersion);
        assertEquals(2, response.statementOrder);
        assertTrue(response.dirty);
        assertEquals(cause, error.getCause());
    }
}
