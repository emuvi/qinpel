import { Nature } from "qin_soul";
import { QinEditNumber, QinNumberSet } from "./qin-edit-number";

/**
 * Number editor constrained to byte-sized integer values.
 *
 * It inherits HTML number-input and Qinpel number conversion behavior and
 * reports `Nature.Byte` as its value type.
 */
export class QinByte extends QinEditNumber {
    /**
     * Creates a byte editor.
     * @param options Initial value, read-only state, and numeric precision specifications.
     * @param isQindred Optional name prefix used to build the editor identity.
     */
    public constructor(options?: QinNumberSet, isQindred?: string) {
        super(options, (isQindred ? isQindred + "_" : "") + "byte");
    }

    /** Reports this control's Qinpel byte value nature. */
    public override getNature(): Nature {
        return Nature.Byte;
    }

    /** Applies CSS styles and returns this control for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinByte {
        super.styled(styles);
        return this;
    }
}
