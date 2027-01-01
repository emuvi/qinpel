import { Nature } from "qin_soul";
import { QinEditNumber, QinNumberSet } from "./qin-edit-number";

/**
 * Editor for arbitrary-precision numeric values.
 *
 * This specialized control inherits the shared HTML number-input behavior and
 * identifies itself as `Nature.BigNumeric` for Qinpel validation and serialization.
 */
export class QinBigNumeric extends QinEditNumber {
    /**
     * Creates a big-numeric editor.
     * @param options Initial value, read-only state, and numeric precision specifications.
     * @param isQindred Optional name prefix used to build the editor identity.
     */
    public constructor(options?: QinNumberSet, isQindred?: string) {
        super(options, (isQindred ? isQindred + "_" : "") + "big-numeric");
    }

    /** Reports the Qinpel nature used when reading, changing, or validating this value. */
    public override getNature(): Nature {
        return Nature.BigNumeric;
    }

    /**
     * Applies CSS styles to the inherited editor and returns this control for chaining.
     * @param styles CSS properties to merge onto the control.
     */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinBigNumeric {
        super.styled(styles);
        return this;
    }
}
