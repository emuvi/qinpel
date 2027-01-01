import { Nature } from "qin_soul";
import { QinEditNumber, QinNumberSet } from "./qin-edit-number";

/**
 * Editor for real-number values.
 *
 * It uses the shared numeric input implementation and reports `Nature.Real`.
 */
export class QinReal extends QinEditNumber {
    /**
     * Creates a real-number editor.
     * @param options Initial value, read-only state, and numeric precision specifications.
     * @param isQindred Optional name prefix used to build the editor identity.
     */
    public constructor(options?: QinNumberSet, isQindred?: string) {
        super(options, (isQindred ? isQindred + "_" : "") + "real");
    }

    /** Reports this control's Qinpel real value nature. */
    public override getNature(): Nature {
        return Nature.Real;
    }

    /** Applies CSS styles and returns this control for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinReal {
        super.styled(styles);
        return this;
    }
}
