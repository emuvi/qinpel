import { Nature } from "qin_soul";
import { QinEditNumber, QinNumberSet } from "./qin-edit-number";

/**
 * Editor for 64-bit-style integer values.
 *
 * It uses the shared numeric input implementation and reports `Nature.Long`.
 */
export class QinLong extends QinEditNumber {
    /**
     * Creates a long-integer editor.
     * @param options Initial value, read-only state, and numeric precision specifications.
     * @param isQindred Optional name prefix used to build the editor identity.
     */
    public constructor(options?: QinNumberSet, isQindred?: string) {
        super(options, (isQindred ? isQindred + "_" : "") + "long");
    }

    /** Reports this control's Qinpel long value nature. */
    public override getNature(): Nature {
        return Nature.Long;
    }

    /** Applies CSS styles and returns this control for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinLong {
        super.styled(styles);
        return this;
    }
}
