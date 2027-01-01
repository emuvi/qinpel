package br.com.pointel.qin_sunset.ords;

import java.io.File;
import java.nio.file.Path;

import br.com.pointel.qin_sunset.core.Authed;
import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.swap.MigBaselineReq;
import br.com.pointel.qin_sunset.swap.MigDefinitionInfo;
import br.com.pointel.qin_sunset.swap.MigDefinitionsRes;
import br.com.pointel.qin_sunset.swap.MigDowngradeReq;
import br.com.pointel.qin_sunset.swap.MigExecRes;
import br.com.pointel.qin_sunset.swap.MigExportRes;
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
import br.com.pointel.qin_sunset.work.MigException;
import br.com.pointel.qin_sunset.work.MigExporter;
import br.com.pointel.qin_sunset.work.Utils;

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

    public static MigExportRes export(WayToRun wayToRun, String base, Path folder) throws MigException {
        return MigExporter.export(wayToRun, base, folder);
    }

    public static MigExportRes export(WayToRun wayToRun, String base, File folder) throws MigException {
        if (folder == null) {
            throw new MigException(400, "INVALID_REQUEST", "Target folder must not be empty", base);
        }
        return MigExporter.export(wayToRun, base, folder.toPath());
    }

    public static MigExportRes export(WayToRun wayToRun, String base, String folder) throws MigException {
        if (folder == null || folder.isBlank()) {
            throw new MigException(400, "INVALID_REQUEST", "Target folder must not be empty", base);
        }
        var trimmed = folder.trim();
        Path resolved;
        if (wayToRun != null && wayToRun.airWays != null && wayToRun.airWays.setup != null
                && wayToRun.airWays.setup.serverFolder != null && !wayToRun.airWays.setup.serverFolder.isBlank()) {
            resolved = Utils.resolveFile(trimmed, wayToRun.airWays.setup.serverFolder).toPath();
        } else {
            resolved = Path.of(trimmed);
        }
        return MigExporter.export(wayToRun, base, resolved);
    }

}
