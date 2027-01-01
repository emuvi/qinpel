package br.com.pointel.qin_sunset.core;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.File;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import br.com.pointel.wiz_jarch.data.Bases;
import br.com.pointel.wiz_jarch.data.DataListArray;

public class CorePackageTest {

    @Test
    void createsSetupDefaultsAndJsonRoundTrip() throws Exception {
        var setup = new Setup();
        setup.serverFolder = null;
        setup.fixNulls();

        assertEquals("QinSunset", setup.serverName);
        assertEquals("localhost", setup.serverHost);
        assertEquals(Integer.valueOf(5490), setup.serverPort);
        assertFalse(setup.servesPub);
        assertNotNull(setup.configMap);
        assertNotNull(setup.redirectMap);
        assertTrue(new File(setup.serverFolder).isAbsolute());

        var restored = Setup.fromChars(setup.toChars());
        assertEquals(setup, restored);
    }

    @Test
    void createsUserAndGroupHomesAndJson(@TempDir java.nio.file.Path temp) throws Exception {
        var user = new User();
        user.name = "alice";
        user.home = null;
        user.pass = "secret";
        user.lang = "en";
        user.fixDefaults();

        assertTrue(new File(user.home).isAbsolute());
        assertTrue(new File(user.home).isDirectory());
        assertEquals(user, User.fromChars(user.toChars()));

        var group = new Group("dev", temp.resolve("dev").toString(), "pt", false, new DataListArray<>(), null);
        group.fixDefaults();
        assertEquals(group, Group.fromChars(group.toChars()));
    }

    @Test
    void addsRootUserAndRemovesInvalidEntries() {
        var users = new Users();
        users.add(null);
        users.add(new User("", null, null, null, false, new DataListArray<>(), null, null));
        users.fixDefaults();

        assertEquals(1, users.size());
        assertEquals("root", users.get(0).name);
        assertTrue(users.get(0).master);

        var groups = new Groups();
        groups.add(null);
        groups.add(new Group("", null, null, false, null, null));
        groups.fixDefaults();
        assertTrue(groups.isEmpty());
    }

    @Test
    void comparesPermissionsAndAppliesUserOverrides() {
        var appA = new Allow(new AllowApp("console"), null, null, null, null, null);
        var appB = new Allow(new AllowApp("console"), null, null, null, null, null);
        var appC = new Allow(new AllowApp("admin"), null, null, null, null, null);

        assertTrue(appA.isOnSameResource(appB));
        assertFalse(appA.isOnSameResource(appC));
        assertFalse(appA.isOnSameResource(null));

        var dir = new Allow();
        dir.allowDir = new AllowDir("relative", null);
        dir.fixDefaults();
        assertTrue(new File(dir.allowDir.path).isAbsolute());
        assertFalse(dir.allowDir.mutate);
    }

    @Test
    void capturesIssuedOutputErrorsAndCompletion() {
        var issued = new Issued();
        issued.addOutLine("first");
        issued.addOutLine("second");
        issued.addErrLine("error");

        assertEquals("first\nsecond", issued.getOutLines());
        assertEquals("error", issued.getErrLines());
        assertArrayEquals(new String[] {"second"}, issued.getOutLinesFrom(1));
        assertArrayEquals(new String[] {}, issued.getErrLinesFrom(1));
        assertEquals(2, issued.getOutLinesSize());
        assertEquals(1, issued.getErrLinesSize());
        assertTrue(issued.hasOut());
        assertTrue(issued.hasErr());

        issued.setResultCode(0);
        issued.setDone();
        assertEquals(Integer.valueOf(0), issued.getResultCode());
        assertTrue(issued.isDone());
        assertNotNull(issued.getFinishedAt());
    }

    @Test
    void joinsErrorsIntoOutputWhenConfigured() {
        var issued = new Issued(true);
        issued.addOutLine("out");
        issued.addErrLine("err");

        assertEquals("out\nerr", issued.getOutLines());
        assertNull(issued.getErrLines());
        assertArrayEquals(new String[] {"err"}, issued.getOutLinesFrom(1));
        assertEquals(0, issued.getErrLinesSize());
    }

    @Test
    void authorizesMasterAndRegularUsers() {
        var setup = new Setup();
        setup.servesBas = true;
        var airWays = new AirWays(setup, null, new Bases(), null, new Users(), null, new Groups(), null);
        var wayToRun = new WayToRun(airWays);

        var master = new User("root", "x", null, "en", true, new DataListArray<>(), null, null);
        var masterAuth = new Authed(master, null, wayToRun);
        assertTrue(masterAuth.isMaster());
        assertTrue(masterAuth.isAllowedApp("any-app"));
        assertTrue(masterAuth.isAllowedCmd("any-command"));

        var allows = new DataListArray<Allow>();
        allows.add(new Allow(new AllowApp("console"), null, null, null, null, null));
        var regular = new User("alice", "x", "/tmp/alice", "en", false, allows, null, null);
        var regularAuth = new Authed(regular, null, wayToRun);
        assertFalse(regularAuth.isMaster());
        assertTrue(regularAuth.isAllowedApp("console"));
        assertFalse(regularAuth.isAllowedApp("admin"));
        assertEquals("/tmp/alice", regularAuth.getHome());
    }
}
