package br.com.pointel.qin_sunset.ords;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import br.com.pointel.qin_sunset.core.AirWays;
import br.com.pointel.qin_sunset.core.Allow;
import br.com.pointel.qin_sunset.core.AllowApp;
import br.com.pointel.qin_sunset.core.AllowCmd;
import br.com.pointel.qin_sunset.core.AllowGiz;
import br.com.pointel.qin_sunset.core.AllowReg;
import br.com.pointel.qin_sunset.core.Authed;
import br.com.pointel.qin_sunset.core.Group;
import br.com.pointel.qin_sunset.core.Groups;
import br.com.pointel.qin_sunset.core.Issued;
import br.com.pointel.qin_sunset.core.Setup;
import br.com.pointel.qin_sunset.core.User;
import br.com.pointel.qin_sunset.core.Users;
import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.swap.IssuedQuestion;
import br.com.pointel.qin_sunset.swap.PathKind;
import br.com.pointel.wiz_jarch.data.Bases;
import br.com.pointel.wiz_jarch.data.DataListArray;
import br.com.pointel.wiz_jarch.data.Registry;
import br.com.pointel.wiz_jarch.data.TableHead;

class OrdersPackageTest {

    @Test
    void managesFilesAndDirectoryTrees(@TempDir Path temp) throws Exception {
        var source = temp.resolve("source").toFile();
        OrdersDir.dirNew(source);
        var file = new File(source, "data.txt");
        OrdersDir.fileWrite(file, false, "hello", null);
        OrdersDir.fileAppend(file, true, Base64.getEncoder().encodeToString(new byte[] {33}));
        assertEquals("hello!", OrdersDir.fileRead(file, false, null, null));
        assertEquals("bGxv", OrdersDir.fileRead(file, true, 2, 3));
        assertEquals("ell", OrdersDir.fileRead(file, false, 1, 3));

        var listing = OrdersDir.dirList(temp.toFile());
        assertEquals(temp.toFile().getAbsolutePath(), listing.path);
        assertTrue(listing.list.stream().anyMatch(entry ->
                entry.name.equals("source") && entry.kind == PathKind.Folder));
        assertTrue(OrdersDir.dirList(source).list.stream().anyMatch(entry ->
                entry.name.equals("data.txt") && entry.kind == PathKind.File));

        var copy = new File(source, "copy.txt");
        var moved = new File(source, "moved.txt");
        OrdersDir.fileCopy(file, copy);
        OrdersDir.fileMove(copy, moved);
        assertFalse(copy.exists());
        assertEquals("hello!", Files.readString(moved.toPath()));
        OrdersDir.fileDel(moved);
        assertFalse(moved.exists());

        var treeCopy = temp.resolve("copy").toFile();
        var treeMoved = temp.resolve("moved").toFile();
        OrdersDir.dirCopy(source, treeCopy);
        OrdersDir.dirMove(treeCopy, treeMoved);
        assertFalse(treeCopy.exists());
        assertEquals("hello!", Files.readString(treeMoved.toPath().resolve("data.txt")));
        OrdersDir.dirDel(treeMoved);
        assertFalse(treeMoved.exists());
    }

    @Test
    void writesBytesAtOffsetsAndUsesModifiedUtfForText(@TempDir Path temp) throws Exception {
        var file = temp.resolve("data").toFile();
        OrdersDir.fileWrite(file, true, "QUJDRA==", null);
        OrdersDir.fileWrite(file, true, "Wlo=", 1);
        assertEquals("QVpaRA==", OrdersDir.fileRead(file, true, null, null));

        OrdersDir.fileWrite(file, false, "X", 1);
        assertArrayEquals(new byte[] {'A', 0, 1, 'X'}, Files.readAllBytes(file.toPath()));
    }

    @Test
    void summarizesRegistryGrantsInOrder(@TempDir Path temp) {
        var runtime = runtime(temp);
        var registry = new Registry("main", new TableHead("public", "items"));
        var allows = new DataListArray<Allow>();
        allows.add(regGrant(new AllowReg(new Registry(null, new TableHead("items")),
                null, true, true, null, null, null)));
        allows.add(regGrant(new AllowReg(new Registry("main", new TableHead("public", "items")),
                null, null, false, true, null, null)));
        allows.add(regGrant(new AllowReg(new Registry("other", new TableHead("items")), true)));

        var summary = OrdersReg.regCan(auth(runtime, false, allows), registry);
        assertSame(registry, summary.registry);
        assertFalse(summary.all);
        assertTrue(summary.insert);
        assertFalse(summary.select);
        assertTrue(summary.update);
        assertFalse(summary.delete);
        var unmatched = OrdersReg.regCan(auth(runtime, false, allows),
                new Registry("main", new TableHead("other")));
        assertFalse(unmatched.all);
        assertFalse(unmatched.insert);
        assertFalse(unmatched.select);
        assertFalse(unmatched.update);
        assertFalse(unmatched.delete);
        var master = OrdersReg.regCan(auth(runtime, true, new DataListArray<>()), registry);
        assertTrue(master.all && master.insert && master.select && master.update && master.delete);
    }

    @Test
    void resolvesConfigThroughUserGroupAndServer(@TempDir Path temp) {
        var runtime = runtime(temp);
        runtime.airWays.setup.configMap.putAll(Map.of("key", "server", "server", "only"));
        var user = new User("u", "", "", "", false, new DataListArray<>(),
                new HashMap<>(Map.of("key", "user")), null);
        var group = new Group("g", "", "", false, new DataListArray<>(),
                new HashMap<>(Map.of("key", "group", "group", "only")));
        var authed = new Authed(user, group, runtime);
        assertEquals("user", OrdersUtl.askConfig(runtime, authed, "key"));
        assertEquals("only", OrdersUtl.askConfig(runtime, authed, "group"));
        assertEquals("only", OrdersUtl.askConfig(runtime, authed, "server"));
        assertEquals("server", OrdersUtl.askConfig(runtime, null, "key"));
        assertEquals("", OrdersUtl.askConfig(runtime, authed, "missing"));
    }

    @Test
    void returnsOnlyRequestedIssuedFieldsAndRanges() {
        var issued = new Issued();
        issued.addOutLine("first");
        issued.addOutLine("second");
        issued.addErrLine("problem");
        issued.setResultCode(7);
        issued.setDone();
        var question = new IssuedQuestion();
        question.askIsDone = true;
        question.askResultCode = true;
        question.askOutLinesFrom = 1;
        question.askOutLinesUntil = 2;
        question.askErrLinesFrom = -1;
        question.askHasErr = false;
        var answer = OrdersUtl.askIssued(issued, question);
        assertTrue(answer.isDone);
        assertEquals(7, answer.resultCode);
        assertArrayEquals(new String[] {"second"}, answer.outLinesFrom);
        assertNull(answer.outLines);
        assertNull(answer.errLinesFrom);
        assertNull(answer.hasErr);
        assertNull(answer.createdAt);
    }

    @Test
    void listsExistingGrantedResourcesAndMasterResources(@TempDir Path temp) throws Exception {
        Files.createDirectories(temp.resolve("app").resolve("dashboard"));
        Files.createDirectories(temp.resolve("cmd"));
        Files.createDirectories(temp.resolve("giz").resolve("nested"));
        Files.writeString(temp.resolve("cmd").resolve("tool"), "");
        Files.writeString(temp.resolve("giz").resolve("nested").resolve("task.giz"), "");
        var runtime = runtime(temp);
        var allows = new DataListArray<Allow>();
        allows.add(new Allow(new AllowApp("dashboard"), null, null, null, null, null));
        allows.add(new Allow(new AllowApp("missing"), null, null, null, null, null));
        allows.add(new Allow(null, null, new AllowCmd("tool", null), null, null, null));
        allows.add(new Allow(null, null, null, null, null, new AllowGiz("nested/task.giz")));
        var regular = auth(runtime, false, allows);
        var master = auth(runtime, true, new DataListArray<>());
        assertEquals("dashboard\n", OrdersApp.list(runtime, regular));
        assertEquals("tool\n", OrdersCmd.list(runtime, regular));
        assertEquals("nested/task.giz\n", OrdersGiz.list(runtime, regular));
        assertEquals("dashboard\n", OrdersApp.list(runtime, master));
        assertEquals("tool\n", OrdersCmd.list(runtime, master));
        assertEquals(File.separator + "nested" + File.separator + "task.giz\n",
                OrdersGiz.list(runtime, master));
    }

    private static Allow regGrant(AllowReg reg) {
        return new Allow(null, null, null, null, reg, null);
    }

    private static Authed auth(WayToRun runtime, boolean master, DataListArray<Allow> allows) {
        return new Authed(new User("u", "", "", "", master, allows, new HashMap<>(), null),
                null, runtime);
    }

    private static WayToRun runtime(Path temp) {
        var setup = new Setup();
        setup.serverFolder = temp.toString();
        setup.configMap = new HashMap<>();
        return new WayToRun(new AirWays(setup, null, new Bases(), null,
                new Users(), null, new Groups(), null));
    }
}
