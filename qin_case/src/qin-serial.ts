import { Nature } from "qin_soul";
import { QinEditNumber, QinNumberSet } from "./qin-edit-number";

/**
 * Editor for Qinpel serial integer values.
 *
 * It uses the shared numeric input implementation and reports `Nature.Serial`.
 */
export class QinSerial extends QinEditNumber {
    /**
     * Creates a serial editor.
     * @param options Initial value, read-only state, and numeric precision specifications.
     * @param isQindred Optional name prefix used to build the editor identity.
     */
    public constructor(options?: QinNumberSet, isQindred?: string) {
        super(options, (isQindred ? isQindred + "_" : "") + "serial");
    }

    /** Reports this control's Qinpel serial value nature. */
    public override getNature(): Nature {
        return Nature.Serial;
    }

    /** Applies CSS styles and returns this control for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinSerial {
        super.styled(styles);
        return this;
    }
}
