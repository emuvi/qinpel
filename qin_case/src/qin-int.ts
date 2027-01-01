import { Nature } from "qin_soul";
import { QinEditNumber, QinNumberSet } from "./qin-edit-number";

/**
 * Editor for integer values.
 *
 * It inherits the native number-input implementation and reports `Nature.Int`.
 */
export class QinInt extends QinEditNumber {
    /**
     * Creates an integer editor.
     * @param options Initial value, read-only state, and numeric precision specifications.
     * @param isQindred Optional name prefix used to build the editor identity.
     */
    public constructor(options?: QinNumberSet, isQindred?: string) {
        super(options, (isQindred ? isQindred + "_" : "") + "int");
    }

    /** Reports this control's Qinpel integer value nature. */
    public override getNature(): Nature {
        return Nature.Int;
    }

    /** Applies CSS styles and returns this control for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinInt {
        super.styled(styles);
        return this;
    }
}
