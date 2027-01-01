import { Nature } from "qin_soul";
import { QinEditNumber, QinNumberSet } from "./qin-edit-number";

/**
 * Editor for double-precision floating-point values.
 *
 * It inherits HTML number-input parsing, precision specifications, focus-out
 * normalization, and Qinpel valued conversion while reporting `Nature.Double`.
 */
export class QinDouble extends QinEditNumber {
    /**
     * Creates a double editor.
     * @param options Initial value, read-only state, and numeric precision specifications.
     * @param isQindred Optional name prefix used to build the editor identity.
     */
    public constructor(options?: QinNumberSet, isQindred?: string) {
        super(options, (isQindred ? isQindred + "_" : "") + "double");
    }

    /** Reports this control's Qinpel double value nature. */
    public override getNature(): Nature {
        return Nature.Double;
    }

    /** Applies CSS styles and returns this control for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinDouble {
        super.styled(styles);
        return this;
    }
}
