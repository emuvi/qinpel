package br.com.pointel.qin_sunset.mig;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;

import org.junit.jupiter.api.Test;

import br.com.pointel.qin_sunset.work.MigDialect;
import br.com.pointel.wiz_jarch.data.Based;
import br.com.pointel.wiz_jarch.data.BasedLink;
import br.com.pointel.wiz_jarch.data.BasedWays;

public class MigDialectTest {

    @Test
    void detectsAllSupportedDialects() {
        assertEquals(MigDialect.POSTGRESQL, MigDialect.detect(new BasedWays(new BasedLink("pg", Based.PostgreClient)), null));
        assertEquals(MigDialect.MYSQL, MigDialect.detect(new BasedWays(new BasedLink("my", Based.MySQLClient)), null));
        assertEquals(MigDialect.SQLITE, MigDialect.detect(new BasedWays(new BasedLink("sq", Based.SQLiteLocal)), null));
        assertEquals(MigDialect.HSQLDB, MigDialect.detect(new BasedWays(new BasedLink("hs", Based.HSQLDBMemory)), null));
        assertEquals(MigDialect.DERBY, MigDialect.detect(new BasedWays(new BasedLink("db", Based.DerbyInner)), null));
        assertEquals(MigDialect.FIREBIRD, MigDialect.detect(new BasedWays(new BasedLink("fb", Based.FirebirdLocal)), null));
    }

    @Test
    void generatesValidQinpelPrefixedDdlForAllSixDialects() {
        var dialects = EnumSet.of(
                MigDialect.POSTGRESQL,
                MigDialect.MYSQL,
                MigDialect.SQLITE,
                MigDialect.HSQLDB,
                MigDialect.DERBY,
                MigDialect.FIREBIRD);

        for (var dialect : dialects) {
            var defs = dialect.ddlCreateDefinitions();
            var state = dialect.ddlCreateState();
            var log = dialect.ddlCreateLog();
            var lock = dialect.ddlCreateLock();

            assertTrue(defs.contains("CREATE TABLE qinpel_mig_definitions"), dialect.name());
            assertTrue(state.contains("CREATE TABLE qinpel_mig_state"), dialect.name());
            assertTrue(log.contains("CREATE TABLE qinpel_mig_log"), dialect.name());
            assertTrue(lock.contains("CREATE TABLE qinpel_mig_lock"), dialect.name());

            assertTrue(defs.contains("DEFAULT 1 NOT NULL"), dialect.name());
            assertTrue(defs.contains("DEFAULT 0 NOT NULL"), dialect.name());
            assertTrue(state.contains("DEFAULT 'APPLIED' NOT NULL"), dialect.name());
            assertTrue(log.contains("DEFAULT 0 NOT NULL"), dialect.name());
            assertTrue(defs.contains(dialect.textType()), dialect.name());
            assertTrue(log.contains(dialect.autoIncPk()), dialect.name());

            for (var idx : dialect.logIndexes()) {
                assertTrue(idx.name().startsWith("idx_qinpel_mig_log_"), dialect.name());
                assertTrue(idx.ddl().contains("ON qinpel_mig_log"), dialect.name());
            }
        }
    }

    @Test
    void verifiesTransactionalAndAdvisoryCapabilities() {
        assertTrue(MigDialect.POSTGRESQL.supportsTransactionalDdl());
        assertTrue(MigDialect.SQLITE.supportsTransactionalDdl());
        assertTrue(MigDialect.DERBY.supportsTransactionalDdl());
        assertTrue(MigDialect.FIREBIRD.supportsTransactionalDdl());
        assertFalse(MigDialect.MYSQL.supportsTransactionalDdl());
        assertFalse(MigDialect.HSQLDB.supportsTransactionalDdl());

        assertTrue(MigDialect.POSTGRESQL.supportsAdvisoryLock());
        assertTrue(MigDialect.MYSQL.supportsAdvisoryLock());
        assertFalse(MigDialect.SQLITE.supportsAdvisoryLock());
        assertFalse(MigDialect.HSQLDB.supportsAdvisoryLock());
        assertFalse(MigDialect.DERBY.supportsAdvisoryLock());
        assertFalse(MigDialect.FIREBIRD.supportsAdvisoryLock());
    }

    @Test
    void generatesPortablePagination() {
        var pgSql = new StringBuilder("SELECT * FROM qinpel_mig_log ORDER BY id DESC");
        var pgParams = new ArrayList<Object>();
        MigDialect.POSTGRESQL.appendPagination(pgSql, pgParams, 25, 50);
        assertEquals("SELECT * FROM qinpel_mig_log ORDER BY id DESC LIMIT ? OFFSET ?", pgSql.toString());
        assertEquals(List.of(25, 50), pgParams);

        var derbySql = new StringBuilder("SELECT * FROM qinpel_mig_log ORDER BY id DESC");
        var derbyParams = new ArrayList<Object>();
        MigDialect.DERBY.appendPagination(derbySql, derbyParams, 25, 50);
        assertEquals("SELECT * FROM qinpel_mig_log ORDER BY id DESC OFFSET ? ROWS FETCH NEXT ? ROWS ONLY", derbySql.toString());
        assertEquals(List.of(50, 25), derbyParams);

        var fbSql = new StringBuilder("SELECT * FROM qinpel_mig_log ORDER BY id DESC");
        var fbParams = new ArrayList<Object>();
        MigDialect.FIREBIRD.appendPagination(fbSql, fbParams, 10, 0);
        assertEquals("SELECT * FROM qinpel_mig_log ORDER BY id DESC OFFSET ? ROWS FETCH NEXT ? ROWS ONLY", fbSql.toString());
        assertEquals(List.of(0, 10), fbParams);
    }

}
