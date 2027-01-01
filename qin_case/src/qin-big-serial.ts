import { Nature } from "qin_soul";
import { QinEditNumber, QinNumberSet } from "./qin-edit-number";

/**
 * Editor for 64-bit-style serial numeric values.
 *
 * The control uses the shared number-input implementation while exposing the
 * Qinpel `Nature.BigSerial` type to downstream value handling.
 */
export class QinBigSerial extends QinEditNumber {
    /**
     * Creates a big-serial editor.
     * @param options Initial value, read-only state, and numeric precision specifications.
     * @param isQindred Optional name prefix used to build the editor identity.
     */
    public constructor(options?: QinNumberSet, isQindred?: string) {
        super(options, (isQindred ? isQindred + "_" : "") + "big-serial");
    }

    /** Reports this control's Qinpel big-serial value nature. */
    public override getNature(): Nature {
        return Nature.BigSerial;
    }

    /**
     * Applies CSS styles and preserves fluent subclass-style chaining.
     * @param styles CSS properties to merge onto the control.
     */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinBigSerial {
        super.styled(styles);
        return this;
    }
}
