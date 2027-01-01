import { Nature } from "qin_soul";
import { QinEditNumber, QinNumberSet } from "./qin-edit-number";

/**
 * Editor for Qinpel numeric values.
 *
 * It inherits the shared number-input implementation and reports `Nature.Numeric`.
 */
export class QinNumeric extends QinEditNumber {
    /**
     * Creates a numeric editor.
     * @param options Initial value, read-only state, and numeric precision specifications.
     * @param isQindred Optional name prefix used to build the editor identity.
     */
    public constructor(options?: QinNumberSet, isQindred?: string) {
        super(options, (isQindred ? isQindred + "_" : "") + "numeric");
    }

    /** Reports this control's Qinpel numeric value nature. */
    public override getNature(): Nature {
        return Nature.Numeric;
    }

    /** Applies CSS styles and returns this control for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinNumeric {
        super.styled(styles);
        return this;
    }
}
