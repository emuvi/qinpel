
import { QinAsset } from "qin_case";

/** Module names accepted by the AbDesk frame's `Module` option. */
export enum Modules {
    APP = "APP",
    BAS = "BAS",
    CMD = "CMD",
    DIR = "DIR",
    GIZ = "GIZ",
    MIG = "MIG",
    REG = "REG",
    UTL = "UTL",
    WAY = "WAY"
}

export const MODULE_ICONS: Record<Modules, QinAsset> = {
    [Modules.APP]: QinAsset.FaceAbdeskApp,
    [Modules.BAS]: QinAsset.FaceAbdeskBas,
    [Modules.CMD]: QinAsset.FaceAbdeskCmd,
    [Modules.DIR]: QinAsset.FaceAbdeskDir,
    [Modules.GIZ]: QinAsset.FaceAbdeskGiz,
    [Modules.MIG]: QinAsset.FaceAbdeskMig,
    [Modules.REG]: QinAsset.FaceAbdeskReg,
    [Modules.UTL]: QinAsset.FaceAbdeskUtl,
    [Modules.WAY]: QinAsset.FaceAbdeskWay
};