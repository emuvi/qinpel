import { Nature } from "qin_soul";
import { QinEditNumber, QinNumberSet } from "./qin-edit-number";

/**
 * Editor for single-precision floating-point values.
 *
 * It uses the shared numeric input implementation and reports `Nature.Float`.
 */
export class QinFloat extends QinEditNumber {
    /**
     * Creates a float editor.
     * @param options Initial value, read-only state, and numeric precision specifications.
     * @param isQindred Optional name prefix used to build the editor identity.
     */
    public constructor(options?: QinNumberSet, isQindred?: string) {
        super(options, (isQindred ? isQindred + "_" : "") + "float");
    }

    /** Reports this control's Qinpel float value nature. */
    public override getNature(): Nature {
        return Nature.Float;
    }

    /** Applies CSS styles and returns this control for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinFloat {
        super.styled(styles);
        return this;
    }
}
