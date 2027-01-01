import { QinTable } from "qin_case";
import { AdRegister } from "./ad-register";

/**
 * Single-selection table for register results.
 *
 * Activating a row delegates to the owning register, which applies its
 * selection checks and enters NOTICE mode (or returns the row to a RELATE caller).
 */
export class AdRegTable extends QinTable {
    private _reg: AdRegister;

    /** Creates the table and connects row activation to register selection. */
    public constructor(register: AdRegister) {
        super({ singleSelection: true });
        this._reg = register;
        this.styleAsWhiteSpaceNoWrap();
        this.addOnLineMainAct((row, values: string[]) => {
            this._reg.tryTurnNoticeRow(row, values);
        });
    }
}
