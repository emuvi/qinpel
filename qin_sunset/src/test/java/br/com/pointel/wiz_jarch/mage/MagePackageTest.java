package br.com.pointel.wiz_jarch.mage;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotSame;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.Serializable;
import java.nio.file.Files;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

public class MagePackageTest {

    private static class Sample implements Serializable {
        private static final long serialVersionUID = 1L;
        private String name;
        private int count;

        Sample(String name, int count) {
            this.name = name;
            this.count = count;
        }
    }

    @Test
    void convertsArraysCollectionsAndPrimitiveArrays() {
        assertTrue(WizArray.is(new int[] {1, 2}));
        assertTrue(WizArray.is(List.of("a", "b")));
        assertTrue(WizArray.is(Map.of("a", 1)));
        assertFalse(WizArray.is(null));

        assertArrayEquals(new Object[] {1, 2, 3}, WizArray.get(new int[] {1, 2, 3}));
        assertArrayEquals(new Object[] {"a", "b"}, WizArray.get(List.of("a", "b")));
        assertEquals(1, WizArray.get(Map.of("a", 1)).length);
    }

    @Test
    void performsDeepCloneEqualityAndHash() {
        var original = new Sample("Pointel", 7);
        var same = new Sample("Pointel", 7);
        var clone = WizLang.deepClone(original);

        assertNotSame(original, clone);
        assertTrue(WizLang.deepEquals(original, same));
        assertTrue(WizLang.deepEquals(original, clone));
        assertEquals(WizLang.deepHash(original), WizLang.deepHash(same));
        assertEquals(int.class, WizLang.getPrimitive(Integer.class));
        assertEquals(Integer.class, WizLang.stripPrimitive(int.class));
    }

    @Test
    void formatsAndNormalizesStrings() throws Exception {
        assertEquals("POINTEL_NAME", WizString.getParameterName("pointelName"));
        assertEquals("Pointel Name", WizString.capitalizeWords("pointel name"));
        assertEquals("Portel", WizString.removeAccents("Po\u0304rtel"));
        assertEquals(2, WizString.count("banana", "an"));
        assertEquals("P", WizString.left("Pointel", 1));
        assertEquals("el", WizString.right("Pointel", 2));
        assertEquals("pointel", WizString.toLowerCase("POINTEL"));
        assertEquals("a-b-c", WizString.join("-", "a", "b", "c"));
        assertTrue(WizString.isEmpty(""));
        assertFalse(WizString.isEmpty("  "));
        assertEquals(null, WizString.trimToNull("   "));
    }

    @Test
    void convertsIntegersSafely() throws Exception {
        assertEquals(Integer.valueOf(42), WizInteger.get("42"));
        assertEquals(Integer.valueOf(1), WizInteger.get(true));
        assertEquals(Integer.valueOf(0), WizInteger.get(false));
        assertEquals(Integer.valueOf(-1), WizInteger.get("not a number", -1));
        assertEquals(7, WizInteger.toPrimitive(7));
        assertEquals(9, WizInteger.toPrimitive(null, 9));
    }

    @Test
    void serializesObjectsWithJsonBytesAndBase64() throws Exception {
        var original = new Sample("Pointel", 7);

        var bytes = WizData.toBytes(original);
        assertEquals(original.name, WizData.fromBytes(bytes, Sample.class).name);

        var base64 = WizData.toBase64(original);
        assertEquals(original.name, WizData.fromBase64(base64, Sample.class).name);

        var json = WizData.toJson(original);
        var fromJson = WizData.fromJson(json, Sample.class);
        assertEquals(original.name, fromJson.name);
        assertEquals(original.count, fromJson.count);
        assertTrue(json.contains("\"name\":\"Pointel\""));
    }

    @Test
    void writesAndReadsUtf8Text(@TempDir java.nio.file.Path temp) throws Exception {
        var file = temp.resolve("nested").resolve("sample.txt").toFile();
        WizText.write(file, "Olá\nMundo");

        assertEquals("Olá\nMundo", WizText.read(file));
        assertEquals(List.of("Olá", "Mundo"), WizText.readLines(file));
        assertNull(WizText.read((java.io.File) null));
        assertNull(WizText.readLines((java.io.File) null));
    }

    @Test
    void handlesRandomRangesAndCollections() {
        for (int i = 0; i < 100; i++) {
            assertTrue(WizRand.getInt(10) >= 0 && WizRand.getInt(10) < 10);
            assertTrue(WizRand.getInt(5, 10) >= 5 && WizRand.getInt(5, 10) < 10);
        }
        assertEquals(Integer.valueOf(-1), WizRand.getInt(0));
        assertEquals(Integer.valueOf(-1), WizRand.getInt(10, 10));
        assertTrue(WizRand.getUUID().contains("-"));

        var values = new java.util.ArrayList<>(List.of(1, 2, 3, 4));
        WizRand.shuffle(values);
        assertEquals(4, values.size());
        assertTrue(values.containsAll(List.of(1, 2, 3, 4)));
    }

    @Test
    void providesNullSafeObjectUtilities() {
        assertTrue(WizObject.isNull(null));
        assertFalse(WizObject.isNotNull(null));
        assertEquals("", WizObject.toString(null));
        assertEquals("fallback", WizObject.toString(null, "fallback"));
        assertEquals(Integer.valueOf(42), WizObject.getFirstNonNull(null, 42));
        assertThrows(NullPointerException.class, () -> WizObject.requireNotNull(null));
    }
}
