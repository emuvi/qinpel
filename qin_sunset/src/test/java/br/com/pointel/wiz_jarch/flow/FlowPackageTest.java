package br.com.pointel.wiz_jarch.flow;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.StringReader;
import java.io.StringWriter;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.slf4j.LoggerFactory;

public class FlowPackageTest {

    @Test
    void convertsValuesToAndFromBase36() {
        assertEquals("0", Base36.fromBase10(0));
        assertEquals("10", Base36.fromBase10(36));
        assertEquals("ZZ", Base36.fromBase10(1295));
        assertEquals(Integer.valueOf(0), Base36.toBase10("a"));
        assertEquals(Integer.valueOf(36), Base36.toBase10("10"));
        assertEquals(Long.valueOf(1295), Base36.toBase10Lon("zz"));
    }

    @Test
    void readsAndWritesCsvRows() throws Exception {
        var source = "name,role\n\"A, Inc\",engineer\nplain,value\n";
        try (var csv = new CSVRead(new StringReader(source))) {
            assertArrayEquals(new String[] {"name", "role"}, csv.readLine());
            assertArrayEquals(new String[] {"A, Inc", "engineer"}, csv.readLine());
            assertArrayEquals(new String[] {"plain", "value"}, csv.readLine());
            assertEquals(null, csv.readLine());
        }

        var output = new StringWriter();
        try (var csv = new CSVWrite(output)) {
            csv.writeLine("name", "role");
            csv.writeLine("A, Inc", "engineer");
            csv.flush();
        }
        assertTrue(output.toString().startsWith("name,role"));
        assertTrue(output.toString().contains("\"A, Inc\",engineer"));
    }

    @Test
    void parsesAndFormatsNamedCharSections() {
        var sections = new CharsSectionsMap();
        sections.setString("", "Header");
        sections.setString("Users", "Alice\nBob");

        var formatted = CharsSections.format(sections);
        var parsed = CharsSections.parse(formatted);

        assertEquals("Header", parsed.getString(""));
        assertEquals("Alice\nBob", parsed.getString("Users"));
        assertTrue(formatted.contains("---\n# Users\n---"));
    }

    @Test
    void readsAndWritesSectionFiles(@TempDir java.nio.file.Path temp) throws Exception {
        var file = temp.resolve("sections.txt").toFile();
        var sections = new CharsSectionsMap();
        sections.setString("Status", "ready");

        var helper = new CharsSections(file);
        helper.write(sections);
        assertEquals("ready", helper.read().getString("Status"));
    }

    @Test
    void tracksTextHistoryWithUndoRedoAndLimit(@TempDir java.nio.file.Path temp) throws Exception {
        var file = temp.resolve("history.txt").toFile();
        Files.writeString(file.toPath(), "one", StandardCharsets.UTF_8);
        var history = new TextHistory(3);

        history.push(file, "one");
        history.push(file, "two");
        history.push(file, "three");
        assertTrue(history.canUndo(file));
        assertEquals("two", history.peekUndo(file));

        history.undo(file);
        assertEquals("two", Files.readString(file.toPath(), StandardCharsets.UTF_8));
        assertTrue(history.canRedo(file));
        history.redo(file);
        assertEquals("three", Files.readString(file.toPath(), StandardCharsets.UTF_8));

        history.push(file, "four");
        assertEquals(3, history.getHistorySize(file));
        assertEquals(java.util.List.of("two", "three", "four"), history.getSources(file));
    }

    @Test
    void extractsRequiredAndOptionalDatexNodes() throws Exception {
        var name = DatexNode.must("name", DatexToken.literal("Name="), DatexToken.literal(";"));
        var age = DatexNode.may("age", DatexToken.literal("Age="), DatexToken.textEnd());
        var datex = new Datex(new DatexNode[] { name, age });

        datex.parse("Name=Alice;Age=42");
        assertEquals("Alice", datex.getValue("name"));
        assertEquals(42, datex.getAsInt("age", -1));
        assertTrue(datex.hasValue("name"));

        datex.parse("Name=Bob;");
        assertEquals("Bob", datex.getValue("name"));
        assertFalse(datex.hasValue("age"));
    }

    @Test
    void resolvesMimeTypesByExtension() {
        assertEquals(MimeType.JSON, MimeType.of("data.json"));
        assertEquals(MimeType.PDF, MimeType.of("manual.PDF"));
        assertEquals(MimeType.CSV, MimeType.of("/tmp/report.csv"));
        assertEquals(null, MimeType.of("unknown.unknown"));
    }

    @Test
    void controlsPaceStateAndCheckpoints() throws Exception {
        var pace = new Pace(LoggerFactory.getLogger(FlowPackageTest.class));
        pace.check();
        pace.pause();
        assertTrue(pace.isPaused());
        pace.resume();
        assertFalse(pace.isPaused());

        pace.stop();
        assertTrue(pace.isStopped());
        assertThrows(Exception.class, pace::check);

        pace.reset();
        assertFalse(pace.isStopped());
        pace.close();
        assertTrue(pace.isClosed());
        assertThrows(Exception.class, pace::throwIfClosed);
    }
}
