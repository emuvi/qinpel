import { QinHead } from "qin_soul";
import { QinBase } from "./qin-base";

/** Read-only text label component. */
export class QinLabel extends QinBase {
    
    /**
     * Creates a label and optionally initializes translated text.
     * @param title Text to translate and display.
     * @param isQindred Optional name prefix used to derive the component ID.
     */
    public constructor(title?: string, isQindred?: string) {
        super((isQindred ? isQindred + "_" : "") + "label", document.createElement("label"));
        if (title) {
            this.qinedHTML.textContent = QinHead.tr(title);
        }
    }

    /** Returns the underlying HTMLLabelElement. */
    public override castedQine(): HTMLLabelElement {
        return this.qinedHTML as HTMLLabelElement;
    }

    /** Gets the currently displayed label text. */
    public get title(): string {
        return this.qinedHTML.textContent;
    }

    /** Translates and replaces the displayed label text. */
    public set title(title: string) {
        this.qinedHTML.textContent = QinHead.tr(title);
    }

    /** Gets the native label's "for" target name. */
    public get link(): string {
        return this.qinedHTML.getAttribute("for");
    }

    /** Sets the native label's "for" target name. */
    public set link(name: string) {
        this.qinedHTML.setAttribute("for", name);
    }

    /** Links this label to a QinBase component using that component's required ID. */
    public qinLink(qinComp: QinBase) {
        this.link = qinComp.mustId();
    }

    /** Applies CSS declarations and returns this instance for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinLabel {
        super.styled(styles);
        return this;
    }

}
