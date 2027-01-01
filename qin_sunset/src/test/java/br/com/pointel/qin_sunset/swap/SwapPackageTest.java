package br.com.pointel.qin_sunset.swap;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotSame;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.google.gson.JsonParser;
import com.google.gson.JsonSyntaxException;

class SwapPackageTest {

    @Test
    void serializesFileRequestsWithOptionalRanges() {
        var write = new PathWrite("notes.txt", true, "YWJj", 2);
        var json = JsonParser.parseString(write.toString()).getAsJsonObject();
        assertEquals("notes.txt", json.get("path").getAsString());
        assertTrue(json.get("base64").getAsBoolean());
        assertEquals("YWJj", json.get("data").getAsString());
        assertEquals(2, json.get("rangeStart").getAsInt());
        assertEquals(write, PathWrite.fromChars(write.toString()));

        var read = PathRead.fromChars("{\"path\":\"notes.txt\",\"rangeStart\":0,\"rangeLength\":3}");
        assertNull(read.base64);
        assertEquals(0, read.rangeStart);
        assertEquals(3, read.rangeLength);
        assertFalse(JsonParser.parseString(read.toString()).getAsJsonObject().has("base64"));
        assertThrows(JsonSyntaxException.class, () -> PathRead.fromChars("{invalid"));
    }

    @Test
    void preservesExecutionArgumentsAndCopiesThemIndependently() {
        var request = new Execute("task", new ArrayList<>(List.of("one", "two")),
                new ArrayList<>(List.of("input")), true, 3);
        var restored = Execute.fromChars(request.toString());
        assertEquals(List.of("one", "two"), restored.argList);
        assertEquals(List.of("input"), restored.inputList);
        assertTrue(restored.joinErrs);
        assertEquals(3, restored.logLevel);

        var clone = request.clone();
        assertEquals(request, clone);
        assertNotSame(request.argList, clone.argList);
        clone.argList.add("three");
        clone.inputList.clear();
        assertEquals(List.of("one", "two"), request.argList);
        assertEquals(List.of("input"), request.inputList);
    }

    @Test
    void roundTripsNestedStructureExportAndClonesItsContents() {
        var result = new BasStructureExportRes();
        result.base = "main";
        result.countsByKind.put("table", 1);
        result.items.add(new BasStructureFileInfo("table", "public", "item",
                null, "tables/item.sql", "checksum"));
        result.migrations = new MigExportRes();
        result.migrations.files.add(new MigExportFileInfo("up", "1", "initial",
                null, "migrations/1.sql", "checksum"));
        var json = JsonParser.parseString(result.toString()).getAsJsonObject();
        assertEquals(1, json.getAsJsonObject("countsByKind").get("table").getAsInt());
        assertEquals("tables/item.sql",
                json.getAsJsonArray("items").get(0).getAsJsonObject().get("relativePath").getAsString());
        assertEquals("migrations/1.sql", json.getAsJsonObject("migrations")
                .getAsJsonArray("files").get(0).getAsJsonObject().get("relativePath").getAsString());

        var restored = BasStructureExportRes.fromChars(result.toString());
        assertEquals(result, restored);
        var clone = result.clone();
        clone.items.get(0).name = "changed";
        clone.migrations.files.clear();
        clone.countsByKind.put("table", 2);
        assertEquals("item", result.items.get(0).name);
        assertEquals(1, result.migrations.files.size());
        assertEquals(1, result.countsByKind.get("table"));
    }

    @Test
    void preservesManifestDefaultsAndExplicitNulls() {
        var omitted = MigExportManifest.fromChars("{\"base\":\"main\"}");
        assertEquals(1, omitted.formatVersion);
        assertTrue(omitted.files.isEmpty());
        var explicit = MigExportManifest.fromChars("{\"formatVersion\":null,\"files\":null}");
        assertNull(explicit.formatVersion);
        assertNull(explicit.files);
        var first = new BasStructureManifest();
        var second = new BasStructureManifest();
        first.countsByKind.put("table", 1);
        assertTrue(second.countsByKind.isEmpty());
    }

    @Test
    void roundTripsIssuedAnswersWithNullAndArrayFields() {
        var answer = new IssuedAnswer();
        answer.isDone = false;
        answer.outLinesFrom = new String[] {"one", "two"};
        var restored = IssuedAnswer.fromChars(answer.toString());
        assertFalse(restored.isDone);
        assertNull(restored.resultCode);
        assertArrayEquals(new String[] {"one", "two"}, restored.outLinesFrom);
        var clone = answer.clone();
        clone.outLinesFrom[0] = "changed";
        assertEquals("one", answer.outLinesFrom[0]);
    }
}
