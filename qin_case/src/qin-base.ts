import { Qinpel } from "qin_desk/types/qinpel";
import { QinAction, QinArms, QinBody, QinSkin } from "qin_soul";
import { QinBaseStyle } from "./qin-base-style";
import { Qine } from "./qin-tools";

/**
 * Foundation for every QinCase visual component.
 *
 * A QinBase owns its mounted HTML element, tracks its parent and children,
 * provides component installation helpers, and forwards shared styling and
 * input-action operations.
 */
export abstract class QinBase extends QinBaseStyle {
    
    /** Logical name prefix used to generate and qualify DOM identities. */
    private _qindred: string;
    /** Element or nested QinBase whose concrete HTMLElement owns this component. */
    private _qined: HTMLElement | QinBase;
    /** Optional body-level destination used to redirect child attachment. */
    private _bodyBase: QinBase = null;

    /**
     * Creates a base component around an element or another QinBase.
     *
     * When wrapping a QinBase, the nested element's id is qualified by
     * `qindred`; standalone elements receive a generated `base_*` id. The
     * constructor also applies the shared base skin immediately.
     */
    public constructor(qindred: string, qined: HTMLElement | QinBase) {
        super(qined);
        this._qindred = qindred;
        if (qined instanceof QinBase) {
            qined.qinedHTML.id = qindred + "_" + qined.qinedHTML.id;
        } else {
            qined.id = "base_" + QinBody.makeQindredUID(qindred);
        }
        this._qined = qined;
        this.styleAsBase();
    }

    /** Returns the concrete DOM element or nested QinBase exposed by a component. */
    public abstract castedQine(): HTMLElement | QinBase;

    /** Returns the current Qinpel runtime attached to the host frame. */
    public get qinpel(): Qinpel {
        return Qine.qinpel;
    }

    /** Gets the concrete mounted HTMLElement, dereferencing a nested QinBase if needed. */
    public get qinedHTML(): HTMLElement {
        if (this._qined instanceof QinBase) {
            return this._qined.qinedHTML;
        } else {
            return this._qined;
        }
    }

    /** Gets the nested QinBase host, or `null` when this component owns a direct HTMLElement. */
    public get qinedBase(): QinBase {
        if (this._qined instanceof QinBase) {
            return this._qined;
        } else {
            return null;
        }
    }

    /** Gets the logical component name used for id qualification and generated ids. */
    public get qindred(): string {
        return this._qindred;
    }

    /** Gets the body-level redirect used for child attachment, if configured. */
    public get bodyBase(): QinBase {
        return this._bodyBase;
    }

    /** Sets the body-level redirect used to route subsequently attached children. */
    public set bodyBase(base: QinBase) {
        this._bodyBase = base;
    }

    /** Gets or sets the concrete root element's DOM id. */
    public get id(): string {
        return this.qinedHTML.id;
    }

    public set id(id: string) {
        this.qinedHTML.id = id;
    }

    /** Gets or sets keyboard tab order for the concrete root element. */
    public get tabIndex(): number {
        return this.qinedHTML.tabIndex;
    }

    public set tabIndex(index: number) {
        this.qinedHTML.tabIndex = index;
    }

    /**
     * Returns the current DOM id, generating and assigning a Qin UID first when it is empty.
     * @returns The existing or newly generated id.
     */
    public mustId(): string {
        let result = this.id;
        if (!result) {
            result = QinBody.makeQinUID();
            this.id = result;
        }
        return result;
    }

    /** Direct parent currently containing this base, or `null` while uninstalled. */
    protected _baseParent: QinBase = null;
    /** Last parent from which this base was uninstalled, retained for reinstallation. */
    protected _pastParent: QinBase = null;
    /** QinBase children tracked by this component unless `bodyBase` redirects them. */
    protected _baseChildren: QinBase[] = [];
    /** Display value saved before `unDisplay()` hides the component. */
    protected _baseDisplay: string = null;
    /** Visibility value saved before `unVisible()` hides the component. */
    protected _baseVisibility: string = null;

    /**
     * Installs a child beneath this base and returns this base for fluent chaining.
     * @param item Child component to install.
     */
    public put(item: QinBase): QinBase {
        item.install(this);
        return this;
    }

    /**
     * Moves this component to another parent.
     *
     * It first uninstalls from its current parent, so repeated installation
     * cannot leave duplicate DOM/child registrations.
     */
    public install(onBase: QinBase): QinBase {
        this.unInstall();
        this._baseParent = onBase;
        this._baseParent.addChild(this);
        return this;
    }

    /**
     * Removes this component from its current parent.
     *
     * The previous parent is remembered as `_pastParent` for `reInstall()`.
     */
    public unInstall(): QinBase {
        if (this._baseParent != null) {
            this._baseParent.delChild(this);
            this._pastParent = this._baseParent;
            this._baseParent = null;
        }
        return this;
    }

    /**
     * Restores this component to its last parent.
     *
     * This method uninstalls first as a safety step, then reattaches the
     * remembered `_pastParent` if one exists.
     */
    public reInstall(): QinBase {
        this.unInstall();
        if (this._pastParent != null) {
            this._pastParent.addChild(this);
            this._baseParent = this._pastParent;
        }
        return this;
    }

    /** Uninstalls all tracked children, in reverse order, and returns this base. */
    public unInstallChildren(): QinBase {
        for (let i = this._baseChildren.length - 1; i >= 0; i--) {
            this._baseChildren[i].unInstall();
        }
        return this;
    }

    /**
     * Hides the component with `display: none`, remembering its current display value.
     *
     * Calling it again while already hidden does not overwrite the saved value.
     */
    public unDisplay(): QinBase {
        if (this.qinedHTML.style.display !== "none") {
            this._baseDisplay = this.qinedHTML.style.display;
            this.qinedHTML.style.display = "none";
        }
        return this;
    }

    /** Restores the display value saved by `unDisplay()`, if one was captured. */
    public reDisplay(): QinBase {
        if (this._baseDisplay != null) {
            this.qinedHTML.style.display = this._baseDisplay;
        }
        return this;
    }

    /**
     * Hides the component with `visibility: hidden`, remembering its visibility value.
     *
     * Unlike `unDisplay`, this preserves layout space. The DOM check compares
     * display by mistake with `"hidden"`; the visibility state is still saved
     * and reapplied by `reVisible`.
     */
    public unVisible(): QinBase {
        if (this.qinedHTML.style.display !== "hidden") {
            this._baseVisibility = this.qinedHTML.style.visibility;
            this.qinedHTML.style.visibility = "hidden";
        }
        return this;
    }

    /** Restores the visibility value saved by `unVisible()`, if one was captured. */
    public reVisible(): QinBase {
        if (this._baseVisibility != null) {
            this.qinedHTML.style.visibility = this._baseVisibility;
        }
        return this;
    }

    /** Gets the live array of directly tracked QinBase children. */
    public get baseChildren(): QinBase[] {
        return this._baseChildren;
    }

    /**
     * Tracks and mounts a child below this base.
     *
     * If `bodyBase` is set, attachment is delegated to that base and this
     * base neither adds to `_baseChildren` nor appends its own HTMLElement.
     */
    public addChild(child: QinBase): QinBase {
        if (this._bodyBase) {
            this._bodyBase.addChild(child);
        } else {
            this._baseChildren.push(child);
            this.qinedHTML.appendChild(child.qinedHTML);
        }
        return this;
    }

    /**
     * Removes a tracked child and detaches its HTMLElement.
     *
     * If `bodyBase` is set, this implementation delegates through `addChild`
     * rather than removing the child; that existing body-redirection behavior
     * should be accounted for by callers.
     */
    public delChild(child: QinBase): QinBase {
        if (this._bodyBase) {
            this._bodyBase.addChild(child);
        } else {
            let index = this._baseChildren.indexOf(child);
            if (index > -1) {
                this._baseChildren.splice(index, 1);
            }
            this.qinedHTML.removeChild(child.qinedHTML);
        }
        return this;
    }

    /**
     * Applies a partial CSSStyleDeclaration directly to the concrete root element.
     * @param styles CSS properties to apply through QinSkin.
     */
    public styled(styles: Partial<CSSStyleDeclaration>): QinBase {
        QinSkin.applyStyles(this.qinedHTML, styles);
        return this;
    }

    /** Moves browser focus to the concrete root element and returns this base. */
    public focus(): QinBase {
        this.qinedHTML.focus();
        return this;
    }

    /** Returns whether the concrete root element is currently `document.activeElement`. */
    public hasFocus(): boolean {
        return this.qinedHTML == document.activeElement;
    }

    /** Registers an action through QinArms on the concrete root element. */
    public addAction(action: QinAction): QinBase {
        QinArms.addAction(this.qinedHTML, action);
        return this;
    }

    /** Registers a main action on the concrete root element. */
    public addActionMain(action: QinAction): QinBase {
        QinArms.addActionMain(this.qinedHTML, action);
        return this;
    }

    /** Registers a keyboard-specific main action on the root element. */
    public addActionMainKey(action: QinAction): QinBase {
        QinArms.addActionMainKey(this.qinedHTML, action);
        return this;
    }

    /** Registers a mouse-specific main action on the root element. */
    public addActionMainMouse(action: QinAction): QinBase {
        QinArms.addActionMainMouse(this.qinedHTML, action);
        return this;
    }

    /** Registers a touch-specific main action on the root element. */
    public addActionMainTouch(action: QinAction): QinBase {
        QinArms.addActionMainTouch(this.qinedHTML, action);
        return this;
    }

    /** Registers a pointer-specific main action on the root element. */
    public addActionMainPoint(action: QinAction): QinBase {
        QinArms.addActionMainPoint(this.qinedHTML, action);
        return this;
    }

    /** Registers a MIDI action on the root element. */
    public addActionMidi(action: QinAction): QinBase {
        QinArms.addActionMidi(this.qinedHTML, action);
        return this;
    }

    /** Registers a keyboard-specific MIDI action on the root element. */
    public addActionMidiKey(action: QinAction): QinBase {
        QinArms.addActionMidiKey(this.qinedHTML, action);
        return this;
    }

    /** Registers a mouse-specific MIDI action on the root element. */
    public addActionMidiMouse(action: QinAction): QinBase {
        QinArms.addActionMidiMouse(this.qinedHTML, action);
        return this;
    }

    /** Registers a touch-specific MIDI action on the root element. */
    public addActionMidiTouch(action: QinAction): QinBase {
        QinArms.addActionMidiTouch(this.qinedHTML, action);
        return this;
    }

    /** Registers a pointer-specific MIDI action on the root element. */
    public addActionMidiPoint(action: QinAction): QinBase {
        QinArms.addActionMidiPoint(this.qinedHTML, action);
        return this;
    }

    /** Registers a menu action on the root element. */
    public addActionMenu(action: QinAction): QinBase {
        QinArms.addActionMenu(this.qinedHTML, action);
        return this;
    }

    /** Registers a keyboard-specific menu action on the root element. */
    public addActionMenuKey(action: QinAction): QinBase {
        QinArms.addActionMenuKey(this.qinedHTML, action);
        return this;
    }

    /** Registers a mouse-specific menu action on the root element. */
    public addActionMenuMouse(action: QinAction): QinBase {
        QinArms.addActionMenuMouse(this.qinedHTML, action);
        return this;
    }

    /** Registers a touch-specific menu action on the root element. */
    public addActionMenuTouch(action: QinAction): QinBase {
        QinArms.addActionMenuTouch(this.qinedHTML, action);
        return this;
    }

    /** Registers a pointer-specific menu action on the root element. */
    public addActionMenuPoint(action: QinAction): QinBase {
        QinArms.addActionMenuPoint(this.qinedHTML, action);
        return this;
    }

    /**
     * Registers an action restricted to the supplied key list.
     * @param keyList Keys that activate the action; interpretation is delegated to QinArms.
     * @param action QinAction to register on the root element.
     */
    public addActionKey(keyList: string[], action: QinAction): QinBase {
        QinArms.addActionKey(keyList, this.qinedHTML, action);
        return this;
    }
}
