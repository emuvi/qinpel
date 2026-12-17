package br.com.pointel.qin_sunset.ords;

import br.com.pointel.qin_sunset.core.Authed;
import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.swap.MigBaselineReq;
import br.com.pointel.qin_sunset.swap.MigDefinitionInfo;
import br.com.pointel.qin_sunset.swap.MigDefinitionsRes;
import br.com.pointel.qin_sunset.swap.MigDowngradeReq;
import br.com.pointel.qin_sunset.swap.MigExecRes;
import br.com.pointel.qin_sunset.swap.MigHistoryReq;
import br.com.pointel.qin_sunset.swap.MigHistoryRes;
import br.com.pointel.qin_sunset.swap.MigInitRes;
import br.com.pointel.qin_sunset.swap.MigPlanReq;
import br.com.pointel.qin_sunset.swap.MigPlanRes;
import br.com.pointel.qin_sunset.swap.MigRegisterReq;
import br.com.pointel.qin_sunset.swap.MigRepairReq;
import br.com.pointel.qin_sunset.swap.MigStatusRes;
import br.com.pointel.qin_sunset.swap.MigUnlockReq;
import br.com.pointel.qin_sunset.swap.MigUnlockRes;
import br.com.pointel.qin_sunset.swap.MigUpgradeReq;
import br.com.pointel.qin_sunset.swap.MigValidateRes;
import br.com.pointel.qin_sunset.work.MigEngine;

public class OrdersMig {

    private static final MigEngine ENGINE = new MigEngine();

    private OrdersMig() {
    }

    public static MigInitRes init(WayToRun wayToRun, Authed authed, String base) throws Exception {
        return ENGINE.init(wayToRun, authed, base);
    }

    public static MigDefinitionInfo register(WayToRun wayToRun, Authed authed, MigRegisterReq req) throws Exception {
        return ENGINE.register(wayToRun, authed, req);
    }

    public static MigDefinitionsRes definitions(WayToRun wayToRun, String base, boolean includeSql) throws Exception {
        return ENGINE.listDefinitions(wayToRun, base, includeSql);
    }

    public static MigStatusRes status(WayToRun wayToRun, String base) throws Exception {
        return ENGINE.status(wayToRun, base);
    }

    public static MigPlanRes plan(WayToRun wayToRun, MigPlanReq req) throws Exception {
        return ENGINE.plan(wayToRun, req);
    }

    public static MigExecRes upgrade(WayToRun wayToRun, Authed authed, MigUpgradeReq req) throws Exception {
        return ENGINE.upgrade(wayToRun, authed, req);
    }

    public static MigExecRes downgrade(WayToRun wayToRun, Authed authed, MigDowngradeReq req) throws Exception {
        return ENGINE.downgrade(wayToRun, authed, req);
    }

    public static MigValidateRes validate(WayToRun wayToRun, String base) throws Exception {
        return ENGINE.validate(wayToRun, base);
    }

    public static MigHistoryRes history(WayToRun wayToRun, MigHistoryReq req) throws Exception {
        return ENGINE.history(wayToRun, req);
    }

    public static MigExecRes baseline(WayToRun wayToRun, Authed authed, MigBaselineReq req) throws Exception {
        return ENGINE.baseline(wayToRun, authed, req);
    }

    public static MigExecRes repair(WayToRun wayToRun, Authed authed, MigRepairReq req) throws Exception {
        return ENGINE.repair(wayToRun, authed, req);
    }

    public static MigUnlockRes unlock(WayToRun wayToRun, Authed authed, MigUnlockReq req) throws Exception {
        return ENGINE.unlock(wayToRun, authed, req);
    }

}
