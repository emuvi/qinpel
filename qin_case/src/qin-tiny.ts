import { Nature } from "qin_soul";
import { QinEditNumber, QinNumberSet } from "./qin-edit-number";

/**
 * Editor for very small integer values.
 *
 * It uses the shared numeric input implementation and reports `Nature.Tiny`.
 */
export class QinTiny extends QinEditNumber {
    /**
     * Creates a tiny-integer editor.
     * @param options Initial value, read-only state, and numeric precision specifications.
     * @param isQindred Optional name prefix used to build the editor identity.
     */
    public constructor(options?: QinNumberSet, isQindred?: string) {
        super(options, (isQindred ? isQindred + "_" : "") + "tiny");
    }

    /** Reports this control's Qinpel tiny value nature. */
    public override getNature(): Nature {
        return Nature.Tiny;
    }

    /** Applies CSS styles and returns this control for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinTiny {
        super.styled(styles);
        return this;
    }
}
