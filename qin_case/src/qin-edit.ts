import { Nature, QinArms, QinFoot, QinWaiter, QinWaiters } from "qin_soul";
import { QinBase } from "./qin-base";

/**
 * Base class for typed QinCase form controls.
 *
 * Subclasses translate between their DOM representation and a typed value,
 * report Qinpel value metadata, and expose entered, changed, and exited
 * waiter callbacks.
 */
export abstract class QinEdit<T> extends QinBase {
    /** Optional type-specific specifications supplied by a control subclass. */
    private readonly _specs;
    
    /**
     * Creates the base edit wrapper around an existing DOM element or QinBase.
     * @param specs Optional type/precision specifications.
     * @param isQindred Qinpel identity prefix for the wrapper.
     * @param qined DOM element or QinBase that renders the control.
     *
     * It starts in editable styling and installs a load listener that lazily
     * attaches change/tab-stop waiter behavior after the element loads.
     */
    public constructor(specs: any, isQindred: string, qined: HTMLElement | QinBase) {
        super((isQindred ? isQindred + "_" : "") + "edit", qined);
        this._specs = specs;
        this.styleAsEditable();
        this.qinedHTML.addEventListener("load", () => this.prepareEdit());
    }

    /** Returns the Qinpel data nature used to serialize and validate the value. */
    public abstract getNature(): Nature;
    /** Returns DOM elements whose change events should notify edit waiters. */
    public abstract mayChange(): HTMLElement[];
    /** Locks the control against user edits. */
    public abstract turnReadOnly(): void;
    /** Allows the control to be edited again. */
    public abstract turnEditable(): void;
    /** Reports whether the control is currently editable. */
    public abstract isEditable(): boolean;

    /** Reads the control's native representation and converts it to the typed value. */
    protected abstract _getData(): T | null;
    /** Converts a typed value to the control's native representation. */
    protected abstract _setData(data: T | null): void;

    /** Additional specifications supplied to QinFoot and control implementations. */
    public get specs(): any {
        return this._specs;
    }

    /** Gets the typed value currently represented by the control. */
    public get value(): T | null {
        return this._getData();
    }

    /** Sets the typed value and notifies changed-value waiters. */
    public set value(data: T | null) {
        this._setData(data);
        this._changedWaiters.send(data);
    }

    /** Gets the serialized/valued representation used by Qinpel. */
    public get valued(): any {
        return QinFoot.getValued(this.getNature(), this.value, this.specs);
    }

    private readonly _enteredWaiters = new QinWaiters<T>();
    private readonly _changedWaiters = new QinWaiters<T>();
    private readonly _exitedWaiters = new QinWaiters<T>();

    /**
     * Registers a callback for focus entering the control.
     * The callback receives the control's current typed value.
     */
    public addOnEntered(waiter: QinWaiter<T>) {
        this._enteredWaiters.put(waiter);
    }

    /**
     * Registers a callback for value changes.
     * Programmatic assignment and native change events both feed this waiter.
     */
    public addOnChanged(waiter: QinWaiter<T>) {
        this._changedWaiters.put(waiter);
    }

    /**
     * Registers a callback for focus leaving the control.
     * The callback receives the control's current typed value.
     */
    public addOnExited(waiter: QinWaiter<T>) {
        this._exitedWaiters.put(waiter);
    }

    /**
     * Attaches native change and tab-stop listeners after the wrapped element loads.
     * This method is intentionally invoked from the load event rather than constructor time.
     */
    private prepareEdit() {
        for (let element of this.mayChange()) {
            element.addEventListener("change", () => {
                this._changedWaiters.send(this._getData());
            });
        }
        QinArms.putOnAllTabStop(this.qinedHTML,
            () => {
                this._enteredWaiters.send(this._getData());
            },
            () => {
                this._exitedWaiters.send(this._getData());
            }
        );
    }
}
