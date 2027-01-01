import { Nature } from "qin_soul";
import { QinEditNumber, QinNumberSet } from "./qin-edit-number";

/**
 * Editor for small integer values.
 *
 * It uses the shared numeric input implementation and reports `Nature.Small`.
 */
export class QinSmall extends QinEditNumber {
    /**
     * Creates a small-integer editor.
     * @param options Initial value, read-only state, and numeric precision specifications.
     * @param isQindred Optional name prefix used to build the editor identity.
     */
    public constructor(options?: QinNumberSet, isQindred?: string) {
        super(options, (isQindred ? isQindred + "_" : "") + "small");
    }

    /** Reports this control's Qinpel small value nature. */
    public override getNature(): Nature {
        return Nature.Small;
    }

    /** Applies CSS styles and returns this control for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinSmall {
        super.styled(styles);
        return this;
    }
}
