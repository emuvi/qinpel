import { QinPoint, QinSkin } from "./qin-skin";

/** Callback invoked with a normalized Qinpel event result. */
export type QinWaiter<T> = (result: T) => void;

/**
 * An ordered, reusable collection of callbacks for a single shared result.
 * `put` and `del` mutate the collection in place and return it, allowing
 * waiters to be composed in small configuration chains. `send` iterates
 * snapshot-independent live callback order and forwards the supplied result
 * without changing or clearing the registered callbacks.
 *
 * @typeParam T - Result value delivered to every registered waiter.
 */
export class QinWaiters<T> {
    /** Callbacks retained by this collection, in registration order. */
    private _waiters: QinWaiter<T>[];

    /**
     * Creates a waiter collection, optionally seeding it with existing callbacks.
     * @param initial Optional callbacks to retain from creation.
     */
    public constructor(initial?: QinWaiter<T>[]) {
        this._waiters = initial ? initial : [];
    }

    /**
     * Appends a callback and returns this collection for fluent configuration.
     * Duplicate callback references are retained unless removed explicitly.
     */
    public put(waiter: QinWaiter<T>): QinWaiters<T> {
        this._waiters.push(waiter);
        return this;
    }

    /**
     * Removes the first matching callback reference, if present.
     * @returns This collection to support chained configuration.
     */
    public del(waiter: QinWaiter<T>): QinWaiters<T> {
        const index = this._waiters.indexOf(waiter);
        if (index !== -1) {
            this._waiters.splice(index, 1);
        }
        return this;
    }

    /**
     * Reports whether a callback is registered.
     * @remarks The implementation checks for an index greater than zero, so
     * a callback at index zero is not considered present. This observable
     * behavior is preserved for compatibility.
     */
    public has(waiter: QinWaiter<T>): boolean {
        return this._waiters.indexOf(waiter) > 0;
    }

    /** Removes every callback and returns this collection for reuse. */
    public clean(): QinWaiters<T> {
        this._waiters.length = 0;
        return this;
    }

    /**
     * Sends one shared result to each registered callback in array order.
     * Callbacks are invoked synchronously; exceptions propagate to the caller.
     * @param result Value forwarded to every waiter.
     */
    public send(result: any) {
        for (const waiter of this._waiters) {
            waiter(result);
        }
    }
}

/**
 * Interaction category resolved from native keyboard, mouse, or touch input.
 * Main, MIDI, and menu gestures are intentionally independent transport
 * channels, so wrappers may consume only the category they expose.
 */
export enum QinActionKind {
    /** Primary activation: Enter/Return, left mouse, or one touch. */
    MAIN = "MAIN",
    /** Secondary transport shortcut: Ctrl+Alt+Space, middle mouse, or three touches. */
    MIDI = "MIDI",
    /** Context/auxiliary transport: Ctrl+Space, right mouse, or two touches. */
    MENU = "MENU",
}

/**
 * Transport-neutral view of a native keyboard, mouse, or touch event.
 *
 * Instances distinguish whether the native event begins or ends a gesture,
 * retain the element where the Qinpel listener was attached, expose the
 * native event target, and normalize button/finger, modifier, key, point,
 * double, and long classifications. Specialized action wrappers consume
 * these properties and mark `stop` on matching start/end phases.
 */
export class QinEvent {
    /** Element on which the Qinpel listener was registered. */
    private _origin: HTMLElement;
    /** True for down/start native events and false for up/end native events. */
    private _start: boolean;
    /** Native keyboard event, or null when this instance represents pointing. */
    private _eventKey: KeyboardEvent = null;
    /** Native mouse event, or null for other input kinds. */
    private _eventMouse: MouseEvent = null;
    /** Native touch event, or null for other input kinds. */
    private _eventTouch: TouchEvent = null;
    /** Normalized client-space position for mouse or touch input. */
    private _point: QinPoint = null;
    /** Native-event propagation suppression flag set by `done`. */
    private _stop: boolean = false;

    /**
     * Wraps native input for an attached origin element.
     * @param origin Element whose listener created this normalized event.
     * @param isStart True for keydown/mousedown/touchstart; false for release/end.
     * @param kind One native event variant and no more than one active variant.
     */
    public constructor(origin: HTMLElement, isStart: boolean, kind: QinEventType) {
        this._origin = origin;
        this._start = isStart;
        this._eventKey = kind?.eventKey ?? null;
        this._eventMouse = kind?.eventMouse ?? null;
        this._eventTouch = kind?.eventTouch ?? null;
        if (this._eventMouse) {
            this._point = getEventMousePoint(isStart, this._eventMouse);
        } else if (this._eventTouch) {
            this._point = getEventTouchPoint(isStart, this._eventTouch);
        }
    }

    /** True while handling a start/down phase; false while handling end/up. */
    public get isStart(): boolean {
        return this._start;
    }

    /** The element where this normalized event's listener was attached. */
    public get fromOrigin(): any {
        return this._origin;
    }

    /** Native event target: keyboard, mouse, or touch target, whichever is present. */
    public get fromTarget(): any {
        if (this._eventKey) {
            return this._eventKey.target;
        } else if (this._eventMouse) {
            return this._eventMouse.target;
        } else if (this._eventTouch) {
            return this._eventTouch.target;
        }
        return null;
    }

    /** True when this event is backed by a keyboard event. */
    public get isTyping(): boolean {
        return !!this._eventKey;
    }

    /** True when this event contains mouse or touch input. */
    public get isPointing(): boolean {
        return !!(this._eventMouse || this._eventTouch);
    }

    /** True when a mouse/touch position could be normalized into `point`. */
    public get hasPointing(): boolean {
        return !!this._point;
    }

    /** Alt modifier state, or false when no supported native event exposes it. */
    public get hasAlt(): boolean {
        if (this._eventKey) {
            return this._eventKey.altKey;
        } else if (this._eventMouse) {
            return this._eventMouse.altKey;
        } else if (this._eventTouch) {
            return this._eventTouch.altKey;
        }
        return false;
    }

    /** Control modifier state for keyboard or pointing input. */
    public get hasCtrl(): boolean {
        if (this._eventKey) {
            return this._eventKey.ctrlKey;
        } else if (this._eventMouse) {
            return this._eventMouse.ctrlKey;
        } else if (this._eventTouch) {
            return this._eventTouch.ctrlKey;
        }
        return false;
    }

    /** Shift modifier state for keyboard or pointing input. */
    public get hasShift(): boolean {
        if (this._eventKey) {
            return this._eventKey.shiftKey;
        } else if (this._eventMouse) {
            return this._eventMouse.shiftKey;
        } else if (this._eventTouch) {
            return this._eventTouch.shiftKey;
        }
        return false;
    }

    /** Meta/command modifier state for keyboard or pointing input. */
    public get hasMeta(): boolean {
        if (this._eventKey) {
            return this._eventKey.metaKey;
        } else if (this._eventMouse) {
            return this._eventMouse.metaKey;
        } else if (this._eventTouch) {
            return this._eventTouch.metaKey;
        }
        return false;
    }

    /** Uppercase keyboard key name, or null for non-keyboard input. */
    public get keyPressed(): string {
        if (this._eventKey) {
            return this._eventKey.key.toUpperCase();
        }
        return null;
    }

    /** True for Enter or the legacy `keyCode === 13` form. */
    public get isEnter(): boolean {
        return isKeyEnter(this._eventKey);
    }

    /** True for Escape/Esc or the legacy `keyCode === 27` form. */
    public get isEscape(): boolean {
        return isKeyEscape(this._eventKey);
    }

    /** True for Space/Spacebar or the legacy `keyCode === 32` form. */
    public get isSpace(): boolean {
        return isKeySpace(this._eventKey);
    }

    /** True when mouse/touch timing is within the normalized double threshold. */
    public get isDouble(): boolean {
        if (this._eventMouse) {
            return isEventMouseDouble(this._start, this._eventMouse);
        } else if (this._eventTouch) {
            return isEventTouchDouble(this._start, this._eventTouch);
        }
        return false;
    }

    /** True when mouse/touch timing is beyond the normalized long threshold. */
    public get isLong(): boolean {
        if (this._eventMouse) {
            return isEventMouseLong(this._start, this._eventMouse);
        } else if (this._eventTouch) {
            return isEventTouchLong(this._start, this._eventTouch);
        }
        return false;
    }

    /** Normalized point for mouse or touch input, or null. */
    public get point(): QinPoint {
        return this._point;
    }

    /** X coordinate of the normalized point, or undefined if absent. */
    public get pointX(): number {
        return this._point?.posX;
    }

    /** Y coordinate of the normalized point, or undefined if absent. */
    public get pointY(): number {
        return this._point?.posY;
    }

    /** True for mouse button 0 (normally primary/left). */
    public get isFirstButton(): boolean {
        return isFirstButton(this._eventMouse);
    }

    /** True for mouse button 1 (normally middle). */
    public get isMiddleButton(): boolean {
        return isMiddleButton(this._eventMouse);
    }

    /** True for mouse button 2 (normally secondary/right). */
    public get isSecondButton(): boolean {
        return isSecondButton(this._eventMouse);
    }

    /** True when the touch event reports one changed finger. */
    public get isOneFinger(): boolean {
        return isOneFinger(this._eventTouch);
    }

    /** True when the touch event reports two changed fingers. */
    public get isTwoFingers(): boolean {
        return isTwoFingers(this._eventTouch);
    }

    /** True when the touch event reports three changed fingers. */
    public get isThreeFingers(): boolean {
        return isThreeFingers(this._eventTouch);
    }

    /** True when the touch event reports four changed fingers. */
    public get isFourFingers(): boolean {
        return isFourFingers(this._eventTouch);
    }

    /** Master gesture: Ctrl+Enter for keyboard, or primary double for pointing. */
    public get isMaster(): boolean {
        if (this.isTyping) {
            return this.hasCtrl && this.isEnter;
        } else if (this.isPointing) {
            return this.isFirstButton && this.isDouble;
        } else {
            return false;
        }
    }

    /** True when this event belongs to the primary MAIN channel. */
    public get isMain(): boolean {
        if (this._eventKey) {
            return isMainKey(this._eventKey);
        } else if (this._eventMouse) {
            return isMainMouse(this._eventMouse);
        } else if (this._eventTouch) {
            return isMainTouch(this._eventTouch);
        }
        return false;
    }

    /** True only for a keyboard Enter/Return MAIN event. */
    public get isMainKey(): boolean {
        return isMainKey(this._eventKey);
    }

    /** True only for a primary-mouse MAIN event. */
    public get isMainMouse(): boolean {
        return isMainMouse(this._eventMouse);
    }

    /** True only for a one-finger MAIN event. */
    public get isMainTouch(): boolean {
        return isMainTouch(this._eventTouch);
    }

    /** True for primary-mouse or one-finger pointing channels. */
    public get isMainPoint(): boolean {
        return isMainMouse(this._eventMouse) || isMainTouch(this._eventTouch);
    }

    /** True when this event belongs to the MIDI channel. */
    public get isMidi(): boolean {
        if (this._eventKey) {
            return isMidiKey(this._eventKey);
        } else if (this._eventMouse) {
            return isMidiMouse(this._eventMouse);
        } else if (this._eventTouch) {
            return isMidiTouch(this._eventTouch);
        }
        return false;
    }

    /** True for Ctrl+Alt+Space MIDI keyboard input. */
    public get isMidiKey(): boolean {
        return isMidiKey(this._eventKey);
    }

    /** True for middle-mouse MIDI input. */
    public get isMidiMouse(): boolean {
        return isMidiMouse(this._eventMouse);
    }

    /** True for three-finger MIDI touch input. */
    public get isMidiTouch(): boolean {
        return isMidiTouch(this._eventTouch);
    }

    /** True for middle-mouse or three-finger MIDI pointing. */
    public get isMidiPoint(): boolean {
        if (this._eventMouse) {
            return isMidiMouse(this._eventMouse);
        } else if (this._eventTouch) {
            return isMidiTouch(this._eventTouch);
        }
        return false;
    }

    /** True when this event belongs to the MENU channel. */
    public get isMenu(): boolean {
        if (this._eventKey) {
            return isMenuKey(this._eventKey);
        } else if (this._eventMouse) {
            return isMenuMouse(this._eventMouse);
        } else if (this._eventTouch) {
            return isMenuTouch(this._eventTouch);
        }
        return false;
    }

    /** True for Ctrl+Space MENU keyboard input. */
    public get isMenuKey(): boolean {
        return isMenuKey(this._eventKey);
    }

    /** True for right-mouse MENU input. */
    public get isMenuMouse(): boolean {
        return isMenuMouse(this._eventMouse);
    }

    /** True for two-finger MENU touch input. */
    public get isMenuTouch(): boolean {
        return isMenuTouch(this._eventTouch);
    }

    /** True for right-mouse or two-finger MENU pointing. */
    public get isMenuPoint(): boolean {
        if (this._eventMouse) {
            return isMenuMouse(this._eventMouse);
        } else if (this._eventTouch) {
            return isMenuTouch(this._eventTouch);
        }
        return false;
    }

    /** True after `done()` requests cancellation of native propagation. */
    public get stop(): boolean {
        return this._stop;
    }

    /**
     * Marks this event as consumed, causing the native listener wrapper to
     * prevent the default action and stop propagation.
     */
    public done() {
        this._stop = true;
    }

    /**
     * Tests the native keyboard key against a caller-provided uppercase key list.
     * @param list Key names or values to match case-insensitively by uppercase.
     */
    public isKeyIn(list: string[]): boolean {
        return isKeyInList(this._eventKey, list);
    }
}

/**
 * Optional native events accepted while constructing a QinEvent.
 * Normally exactly one variant is supplied; the constructor reads keyboard,
 * mouse, and touch variants independently and prioritizes mouse before touch
 * for the normalized point.
 */
export type QinEventType = {
    eventKey?: KeyboardEvent;
    eventMouse?: MouseEvent;
    eventTouch?: TouchEvent;
};

/**
 * Callback contract for an action attached through QinArms.
 * The callback receives one normalized event and may call `done()` to suppress
 * the corresponding native event's default behavior and propagation.
 */
export type QinAction = (event: QinEvent) => void;

/** Pointer callback receiving the native mouse/touch event, or no argument for scroller start. */
type QinPointerCaller = (event?: MouseEvent | TouchEvent) => void | boolean;

/**
 * Optional callbacks for pointer gesture phases and recognition.
 * - `onDouble` is checked at gesture start and close.
 * - `onLong` is checked at gesture start and close.
 * - `onStart`/`onMove`/`onEnd` wrap drag, resize, and scroll transport.
 */
export class QinPointerCalls {
    /** Called when a pointer sequence matches the double-timing threshold. */
    onDouble?: QinPointerCaller;
    /** Called when a pointer sequence matches the long-timing threshold. */
    onLong?: QinPointerCaller;
    /** Called once after a successful drag/resize/scroll gesture begins. */
    onStart?: QinPointerCaller;
    /** Called after each document-level pointer-move update. */
    onMove?: QinPointerCaller;
    /** Called after pointer release closes an active transform gesture. */
    onEnd?: QinPointerCaller;
}

/**
 * Cancels both the native default action and event propagation.
 * `preventDefault` is attempted first, followed by `stopPropagation`; the
 * implementation also sets `cancelBubble` for the legacy bubbling transport.
 * @returns Always false so callers can conveniently return this result.
 */
function stopEvent(event: any) {
    if (event.preventDefault) {
        event.preventDefault();
    }
    return stopPropagation(event);
}

/**
 * Stops native propagation and marks the legacy bubble flag.
 * This helper does not call `preventDefault`.
 * @returns Always false.
 */
function stopPropagation(event: any) {
    if (event.stopPropagation) {
        event.stopPropagation();
    }
    event.cancelBubble = true;
    return false;
}

/** Previous mouse event used to derive double/long timing and pointer history. */
let lastEventMouse: MouseEvent = null;
/** Previous touch event used to derive double/long timing and pointer history. */
let lastEventTouch: TouchEvent = null;
/** Most recently observed mouse event during non-start point normalization. */
let actualEventMouse: MouseEvent = null;
/** Most recently observed touch event during non-start point normalization. */
let actualEventTouch: TouchEvent = null;

function getEventPointerPoint(isStart: boolean, ev: MouseEvent | TouchEvent): QinPoint {
    if (ev instanceof MouseEvent) {
        return getEventMousePoint(isStart, ev);
    } else if (ev instanceof TouchEvent) {
        return getEventTouchPoint(isStart, ev);
    } else {
        return null;
    }
}

function getEventMousePoint(isStart: boolean, ev: MouseEvent): QinPoint {
    if (!ev) {
        return null;
    }
    const result = {
        posX: 0,
        posY: 0,
    };
    if (ev.clientX || ev.clientY) {
        result.posX = ev.clientX;
        result.posY = ev.clientY;
    }
    if (!isStart) {
        lastEventMouse = actualEventMouse;
        actualEventMouse = ev;
    }
    return result;
}

function getEventTouchPoint(isStart: boolean, ev: TouchEvent): QinPoint {
    if (!ev) {
        return null;
    }
    const result = {
        posX: 0,
        posY: 0,
    };
    if (ev.changedTouches && ev.changedTouches.length >= 1) {
        let index = Math.floor(ev.changedTouches.length / 2);
        result.posX = ev.changedTouches[index].clientX;
        result.posY = ev.changedTouches[index].clientY;
    }
    if (!isStart) {
        lastEventTouch = actualEventTouch;
        actualEventTouch = ev;
    }
    return result;
}

function isEventPointerDouble(isStart: boolean, ev: MouseEvent | TouchEvent): boolean {
    if (ev instanceof MouseEvent) {
        return isEventMouseDouble(isStart, ev);
    } else if (ev instanceof TouchEvent) {
        return isEventTouchDouble(isStart, ev);
    } else {
        return false;
    }
}

function isEventMouseDouble(isStart: boolean, ev: MouseEvent): boolean {
    if (isStart || lastEventMouse == null || ev == null) {
        return false;
    }
    const timeDif = ev.timeStamp - lastEventMouse.timeStamp;
    return timeDif < 450;
}

function isEventTouchDouble(isStart: boolean, ev: TouchEvent): boolean {
    if (isStart || lastEventTouch == null || ev == null) {
        return false;
    }
    const timeDif = ev.timeStamp - lastEventTouch.timeStamp;
    return timeDif < 450;
}

function isEventPointerLong(isStart: boolean, ev: MouseEvent | TouchEvent): boolean {
    if (ev instanceof MouseEvent) {
        return isEventMouseLong(isStart, ev);
    } else if (ev instanceof TouchEvent) {
        return isEventTouchLong(isStart, ev);
    } else {
        return false;
    }    
}

function isEventMouseLong(isStart: boolean, ev: MouseEvent): boolean {
    if (isStart || lastEventMouse == null || ev == null) {
        return false;
    }
    const timeDif = ev.timeStamp - lastEventMouse.timeStamp;
    return timeDif > 840;
}

function isEventTouchLong(isStart: boolean, ev: TouchEvent): boolean {
    if (isStart || lastEventTouch == null || ev == null) {
        return false;
    }
    const timeDif = ev.timeStamp - lastEventTouch.timeStamp;
    return timeDif > 840;
}

function isKeyInList(ev: KeyboardEvent, list: string[]): boolean {
    if (!ev) {
        return false;
    }
    let keyUpper = ev.key.toUpperCase();
    return list.indexOf(keyUpper) > -1;
}

function isKeyEnter(ev: KeyboardEvent): boolean {
    if (!ev) {
        return false;
    }
    return isKeyInList(ev, ["ENTER", "RETURN"]) || ev.keyCode === 13;
}

function isKeyEscape(ev: KeyboardEvent): boolean {
    if (!ev) {
        return false;
    }
    return isKeyInList(ev, ["ESC", "ESCAPE"]) || ev.keyCode === 27;
}

function isKeySpace(ev: KeyboardEvent): boolean {
    if (!ev) {
        return false;
    }
    return isKeyInList(ev, [" ", "SPACE", "SPACEBAR"]) || ev.keyCode === 32;
}

function isFirstButton(ev: MouseEvent): boolean {
    if (!ev) {
        return false;
    }
    return ev?.button == 0;
}

function isMiddleButton(ev: MouseEvent): boolean {
    if (!ev) {
        return false;
    }
    return ev?.button == 1;
}

function isSecondButton(ev: MouseEvent): boolean {
    if (!ev) {
        return false;
    }
    return ev?.button == 2;
}

function isOneFinger(ev: TouchEvent): boolean {
    if (!ev) {
        return false;
    }
    return ev?.changedTouches.length == 1;
}

function isTwoFingers(ev: TouchEvent): boolean {
    if (!ev) {
        return false;
    }
    return ev?.changedTouches.length == 2;
}

function isThreeFingers(ev: TouchEvent): boolean {
    if (!ev) {
        return false;
    }
    return ev?.changedTouches.length == 3;
}

function isFourFingers(ev: TouchEvent): boolean {
    if (!ev) {
        return false;
    }
    return ev?.changedTouches.length == 4;
}

function isMainKey(ev: KeyboardEvent): boolean {
    if (!ev) {
        return false;
    }
    return isKeyEnter(ev);
}

function isMidiKey(ev: KeyboardEvent): boolean {
    if (!ev) {
        return false;
    }
    return ev.ctrlKey && ev.altKey && isKeySpace(ev);
}

function isMenuKey(ev: KeyboardEvent): boolean {
    if (!ev) {
        return false;
    }
    return ev.ctrlKey && !ev.altKey && isKeySpace(ev);
}

function isMainMouse(ev: MouseEvent): boolean {
    if (!ev) {
        return false;
    }
    return isFirstButton(ev);
}

function isMainTouch(ev: TouchEvent): boolean {
    if (!ev) {
        return false;
    }
    return isOneFinger(ev);
}

function isMidiMouse(ev: MouseEvent): boolean {
    if (!ev) {
        return false;
    }
    return isMiddleButton(ev);
}

function isMidiTouch(ev: TouchEvent): boolean {
    if (!ev) {
        return false;
    }
    return isThreeFingers(ev);
}

function isMenuMouse(ev: MouseEvent): boolean {
    if (!ev) {
        return false;
    }
    return isSecondButton(ev);
}

function isMenuTouch(ev: TouchEvent): boolean {
    if (!ev) {
        return false;
    }
    return isTwoFingers(ev);
}

/**
 * Registers the complete keyboard, mouse, and touch transport on one element.
 * Each native start/end phase becomes a `QinEvent`; the callback is invoked
 * directly for every phase, and only `done()` suppresses that native event.
 */
function addAction(origin: HTMLElement, action: QinAction) {
    origin.addEventListener("keydown", actKeyDown);
    origin.addEventListener("keyup", actKeyUp);
    origin.addEventListener("mousedown", actMouseDown);
    origin.addEventListener("mouseup", actMouseUp);
    origin.addEventListener("touchstart", actTouchStart);
    origin.addEventListener("touchend", actTouchEnd);

    function actKeyDown(ev: KeyboardEvent) {
        let qinEvent = new QinEvent(origin, true, { eventKey: ev });
        action(qinEvent);
        if (qinEvent.stop) {
            return stopEvent(ev);
        }
    }

    function actKeyUp(ev: KeyboardEvent) {
        let qinEvent = new QinEvent(origin, false, { eventKey: ev });
        action(qinEvent);
        if (qinEvent.stop) {
            return stopEvent(ev);
        }
    }

    function actMouseDown(ev: MouseEvent) {
        let qinEvent = new QinEvent(origin, true, { eventMouse: ev });
        action(qinEvent);
        if (qinEvent.stop) {
            return stopEvent(ev);
        }
    }

    function actMouseUp(ev: MouseEvent) {
        let qinEvent = new QinEvent(origin, false, { eventMouse: ev });
        action(qinEvent);
        if (qinEvent.stop) {
            return stopEvent(ev);
        }
    }

    function actTouchStart(ev: TouchEvent) {
        let qinEvent = new QinEvent(origin, true, { eventTouch: ev });
        action(qinEvent);
        if (qinEvent.stop) {
            return stopEvent(ev);
        }
    }

    function actTouchEnd(ev: TouchEvent) {
        let qinEvent = new QinEvent(origin, false, { eventTouch: ev });
        action(qinEvent);
        if (qinEvent.stop) {
            return stopEvent(ev);
        }
    }
}

function addActionMain(origin: HTMLElement, action: QinAction) {
    addAction(origin, (qinEvent: QinEvent) => {
        if (qinEvent.isStart && qinEvent.isMain) {
            qinEvent.done();
        }
        if (!qinEvent.isStart && qinEvent.isMain) {
            action(qinEvent);
            qinEvent.done();
        }
    });
}

function addActionMainKey(origin: HTMLElement, action: QinAction) {
    addAction(origin, (qinEvent: QinEvent) => {
        if (qinEvent.isStart && qinEvent.isMainKey) {
            qinEvent.done();
        }
        if (!qinEvent.isStart && qinEvent.isMainKey) {
            action(qinEvent);
            qinEvent.done();
        }
    });
}

function addActionMainMouse(origin: HTMLElement, action: QinAction) {
    addAction(origin, (qinEvent: QinEvent) => {
        if (qinEvent.isStart && qinEvent.isMainMouse) {
            qinEvent.done();
        }
        if (!qinEvent.isStart && qinEvent.isMainMouse) {
            action(qinEvent);
            qinEvent.done();
        }
    });
}

function addActionMainTouch(origin: HTMLElement, action: QinAction) {
    addAction(origin, (qinEvent: QinEvent) => {
        if (qinEvent.isStart && qinEvent.isMainTouch) {
            qinEvent.done();
        }
        if (!qinEvent.isStart && qinEvent.isMainTouch) {
            action(qinEvent);
            qinEvent.done();
        }
    });
}

function addActionMainPoint(origin: HTMLElement, action: QinAction) {
    addAction(origin, (qinEvent: QinEvent) => {
        if (qinEvent.isStart && qinEvent.isMainPoint) {
            qinEvent.done();
        }
        if (!qinEvent.isStart && qinEvent.isMainPoint) {
            action(qinEvent);
            qinEvent.done();
        }
    });
}

function addActionMidi(origin: HTMLElement, action: QinAction) {
    addAction(origin, (qinEvent: QinEvent) => {
        if (qinEvent.isStart && qinEvent.isMidi) {
            qinEvent.done();
        }
        if (!qinEvent.isStart && qinEvent.isMidi) {
            action(qinEvent);
            qinEvent.done();
        }
    });
}

function addActionMidiKey(origin: HTMLElement, action: QinAction) {
    addAction(origin, (qinEvent: QinEvent) => {
        if (qinEvent.isStart && qinEvent.isMidiKey) {
            qinEvent.done();
        }
        if (!qinEvent.isStart && qinEvent.isMidiKey) {
            action(qinEvent);
            qinEvent.done();
        }
    });
}

function addActionMidiMouse(origin: HTMLElement, action: QinAction) {
    addAction(origin, (qinEvent: QinEvent) => {
        if (qinEvent.isStart && qinEvent.isMidiMouse) {
            qinEvent.done();
        }
        if (!qinEvent.isStart && qinEvent.isMidiMouse) {
            action(qinEvent);
            qinEvent.done();
        }
    });
}

function addActionMidiTouch(origin: HTMLElement, action: QinAction) {
    addAction(origin, (qinEvent: QinEvent) => {
        if (qinEvent.isStart && qinEvent.isMidiTouch) {
            qinEvent.done();
        }
        if (!qinEvent.isStart && qinEvent.isMidiTouch) {
            action(qinEvent);
            qinEvent.done();
        }
    });
}

function addActionMidiPoint(origin: HTMLElement, action: QinAction) {
    addAction(origin, (qinEvent: QinEvent) => {
        if (qinEvent.isStart && qinEvent.isMidiPoint) {
            qinEvent.done();
        }
        if (!qinEvent.isStart && qinEvent.isMidiPoint) {
            action(qinEvent);
            qinEvent.done();
        }
    });
}

function addActionMenu(origin: HTMLElement, action: QinAction) {
    addAction(origin, (qinEvent: QinEvent) => {
        if (qinEvent.isStart && qinEvent.isMenu) {
            qinEvent.done();
        }
        if (!qinEvent.isStart && qinEvent.isMenu) {
            action(qinEvent);
            qinEvent.done();
        }
    });
}

function addActionMenuKey(origin: HTMLElement, action: QinAction) {
    addAction(origin, (qinEvent: QinEvent) => {
        if (qinEvent.isStart && qinEvent.isMenuKey) {
            qinEvent.done();
        }
        if (!qinEvent.isStart && qinEvent.isMenuKey) {
            action(qinEvent);
            qinEvent.done();
        }
    });
}

function addActionMenuMouse(origin: HTMLElement, action: QinAction) {
    addAction(origin, (qinEvent: QinEvent) => {
        if (qinEvent.isStart && qinEvent.isMenuMouse) {
            qinEvent.done();
        }
        if (!qinEvent.isStart && qinEvent.isMenuMouse) {
            action(qinEvent);
            qinEvent.done();
        }
    });
}

function addActionMenuTouch(origin: HTMLElement, action: QinAction) {
    addAction(origin, (qinEvent: QinEvent) => {
        if (qinEvent.isStart && qinEvent.isMenuTouch) {
            qinEvent.done();
        }
        if (!qinEvent.isStart && qinEvent.isMenuTouch) {
            action(qinEvent);
            qinEvent.done();
        }
    });
}

function addActionMenuPoint(origin: HTMLElement, action: QinAction) {
    addAction(origin, (qinEvent: QinEvent) => {
        if (qinEvent.isStart && qinEvent.isMenuPoint) {
            qinEvent.done();
        }
        if (!qinEvent.isStart && qinEvent.isMenuPoint) {
            action(qinEvent);
            qinEvent.done();
        }
    });
}

function addActionKey(keyList: string[], origin: HTMLElement, action: QinAction) {
    addAction(origin, (qinEvent: QinEvent) => {
        if (qinEvent.isStart && qinEvent.isKeyIn(keyList)) {
            qinEvent.done();
        }
        if (!qinEvent.isStart && qinEvent.isKeyIn(keyList)) {
            action(qinEvent);
            qinEvent.done();
        }
    });
}

function addActions(origins: HTMLElement[], action: QinAction) {
    for (const element of origins) {
        addAction(element, action);
    }
}

function addActionsMain(origins: HTMLElement[], action: QinAction) {
    for (const element of origins) {
        addActionMain(element, action);
    }
}

function addActionsMainKey(origins: HTMLElement[], action: QinAction) {
    for (const element of origins) {
        addActionMainKey(element, action);
    }
}

function addActionsMainMouse(origins: HTMLElement[], action: QinAction) {
    for (const element of origins) {
        addActionMainMouse(element, action);
    }
}

function addActionsMainTouch(origins: HTMLElement[], action: QinAction) {
    for (const element of origins) {
        addActionMainTouch(element, action);
    }
}

function addActionsMainPoint(origins: HTMLElement[], action: QinAction) {
    for (const element of origins) {
        addActionMainPoint(element, action);
    }
}

function addActionsMidi(origins: HTMLElement[], action: QinAction) {
    for (const element of origins) {
        addActionMidi(element, action);
    }
}

function addActionsMidiKey(origins: HTMLElement[], action: QinAction) {
    for (const element of origins) {
        addActionMidiKey(element, action);
    }
}

function addActionsMidiMouse(origins: HTMLElement[], action: QinAction) {
    for (const element of origins) {
        addActionMidiMouse(element, action);
    }
}

function addActionsMidiTouch(origins: HTMLElement[], action: QinAction) {
    for (const element of origins) {
        addActionMidiTouch(element, action);
    }
}

function addActionsMidiPoint(origins: HTMLElement[], action: QinAction) {
    for (const element of origins) {
        addActionMidiPoint(element, action);
    }
}

function addActionsMenu(origins: HTMLElement[], action: QinAction) {
    for (const element of origins) {
        addActionMenu(element, action);
    }
}

function addActionsMenuKey(origins: HTMLElement[], action: QinAction) {
    for (const element of origins) {
        addActionMenuKey(element, action);
    }
}

function addActionsMenuMouse(origins: HTMLElement[], action: QinAction) {
    for (const element of origins) {
        addActionMenuMouse(element, action);
    }
}

function addActionsMenuTouch(origins: HTMLElement[], action: QinAction) {
    for (const element of origins) {
        addActionMenuTouch(element, action);
    }
}

function addActionsMenuPoint(origins: HTMLElement[], action: QinAction) {
    for (const element of origins) {
        addActionMenuPoint(element, action);
    }
}

function addActionsKey(keyList: string[], origins: HTMLElement[], action: QinAction) {
    for (const element of origins) {
        addActionKey(keyList, element, action);
    }
}

/**
 * Attaches mouse/touch document-level drag transport to one target.
 * On start it snapshots target left/top and pointer position, hides iframes,
 * and clamps subsequent target coordinates to zero or greater. Dragging ends
 * by clearing document handlers and restoring QinSkin frame/selection state.
 */
function addMover(sources: HTMLElement[], target: HTMLElement, pointerCalls?: QinPointerCalls) {
    let dragInitEventX = 0;
    let dragInitEventY = 0;
    let dragInitPosX = 0;
    let dragInitPosY = 0;

    for (let source of sources) {
        source.onmousedown = onMoverPointerInit;
        source.ontouchstart = onMoverPointerInit;
        source.ondragstart = stopEvent;
    }

    function onMoverPointerInit(ev: MouseEvent | TouchEvent) {
        if (document.onmousemove || document.ontouchmove) {
            return;
        }
        if (pointerCalls && pointerCalls.onDouble && isEventPointerDouble(true, ev)) {
            pointerCalls.onDouble(ev);
        }
        if (pointerCalls && pointerCalls.onLong && isEventPointerLong(true, ev)) {
            pointerCalls.onLong(ev);
        }
        const pointer = getEventPointerPoint(true, ev);
        dragInitEventX = pointer.posX;
        dragInitEventY = pointer.posY;
        dragInitPosX = parseInt(target.style.left, 10);
        dragInitPosY = parseInt(target.style.top, 10);
        document.onmousemove = onMoverPointerMove;
        document.ontouchmove = onMoverPointerMove;
        document.onmouseup = onMoverClose;
        document.ontouchend = onMoverClose;
        QinSkin.hideAllIFrames();
        if (pointerCalls && pointerCalls.onStart) {
            pointerCalls.onStart(ev);
        }
        return stopEvent(ev);
    }

    function onMoverPointerMove(ev: MouseEvent | TouchEvent) {
        const pointer = getEventPointerPoint(false, ev);
        let dragDifX = pointer.posX - dragInitEventX;
        let dragDifY = pointer.posY - dragInitEventY;
        let dragFinalX = dragInitPosX + dragDifX;
        let dragFinalY = dragInitPosY + dragDifY;
        if (dragFinalX < 0) {
            dragFinalX = 0;
        }
        if (dragFinalY < 0) {
            dragFinalY = 0;
        }
        target.style.left = dragFinalX + "px";
        target.style.top = dragFinalY + "px";
        if (pointerCalls && pointerCalls.onMove) {
            pointerCalls.onMove(ev);
        }
        return stopEvent(ev);
    }

    function onMoverClose(ev: MouseEvent | TouchEvent) {
        return onTransformCloser(ev, pointerCalls);
    }
}

/**
 * Attaches mouse/touch document-level resize transport to one target.
 * It snapshots initial width/height and pointer position, updates size with
 * a 10-pixel minimum per dimension, and routes closure through QinSkin cleanup.
 */
function addResizer(sources: HTMLElement[], target: HTMLElement, pointerCalls?: QinPointerCalls) {
    let dragInitEventX = 0;
    let dragInitEventY = 0;
    let dragInitWidth = 0;
    let dragInitHeight = 0;
    
    for (let source of sources) {
        source.onmousedown = onResizerPointerInit;
        source.ontouchstart = onResizerPointerInit;
        source.ondragstart = stopEvent;
    }

    function onResizerPointerInit(ev: MouseEvent | TouchEvent) {
        if (document.onmousemove || document.ontouchmove) {
            return;
        }
        if (pointerCalls && pointerCalls.onDouble && isEventPointerDouble(true, ev)) {
            pointerCalls.onDouble(ev);
        }
        if (pointerCalls && pointerCalls.onLong && isEventPointerLong(true, ev)) {
            pointerCalls.onLong(ev);
        }
        const pointer = getEventPointerPoint(true, ev);
        dragInitEventX = pointer.posX;
        dragInitEventY = pointer.posY;
        dragInitWidth = parseInt(target.style.width, 10);
        dragInitHeight = parseInt(target.style.height, 10);
        document.onmousemove = onResizerPointerMove;
        document.ontouchmove = onResizerPointerMove;
        document.onmouseup = onResizerClose;
        document.ontouchend = onResizerClose;
        QinSkin.hideAllIFrames();
        if (pointerCalls && pointerCalls.onStart) {
            pointerCalls.onStart(ev);
        }
        return stopEvent(ev);
    }

    function onResizerPointerMove(ev: MouseEvent | TouchEvent) {
        const pointer = getEventPointerPoint(false, ev);
        let frameDragDifX = pointer.posX - dragInitEventX;
        let frameDragDifY = pointer.posY - dragInitEventY;
        let frameDragFinalWidth = dragInitWidth + frameDragDifX;
        let frameDragFinalHeight = dragInitHeight + frameDragDifY;
        if (frameDragFinalWidth < 10) {
            frameDragFinalWidth = 10;
        }
        if (frameDragFinalHeight < 10) {
            frameDragFinalHeight = 10;
        }
        QinSkin.styleAsSize(target, {width: frameDragFinalWidth, height: frameDragFinalHeight});
        if (pointerCalls && pointerCalls.onMove) {
            pointerCalls.onMove(ev);
        }
        return stopEvent(ev);
    }

    function onResizerClose(ev: MouseEvent | TouchEvent) {
        return onTransformCloser(ev, pointerCalls);
    }
}

/**
 * Converts pointer movement over a target into scroll-position transport.
 * Start snapshots pointer and scroll coordinates; movement reverses pointer
 * delta into `scrollLeft`/`scrollTop`, preserving native drag prevention.
 */
function addScroller(target: HTMLElement, pointerCalls?: QinPointerCalls) {
    let dragInitX = 0;
    let dragInitY = 0;
    let dragScrollX = 0;
    let dragScrollY = 0;

    target.ondragstart = stopEvent;
    target.onmousedown = onScrollerPointerInit;
    target.ontouchstart = onScrollerPointerInit;

    function onScrollerPointerInit(ev: MouseEvent | TouchEvent) {
        if (document.onmousemove || document.ontouchmove) {
            return;
        }
        if (pointerCalls && pointerCalls.onDouble && isEventPointerDouble(true, ev)) {
            pointerCalls.onDouble(ev);
            return;
        }
        if (pointerCalls && pointerCalls.onLong && isEventPointerLong(true, ev)) {
            pointerCalls.onLong(ev);
            return;
        }
        const pointer = getEventPointerPoint(true, ev);
        dragInitX = pointer.posX;
        dragInitY = pointer.posY;
        dragScrollX = target.scrollLeft;
        dragScrollY = target.scrollTop;
        document.onmousemove = onScrollerPointerMove;
        document.ontouchmove = onScrollerPointerMove;
        document.ontouchend = onScrollerClose;
        document.onmouseup = onScrollerClose;
        QinSkin.hideAllIFrames();
        if (pointerCalls && pointerCalls.onStart) {
            pointerCalls.onStart();
        }
        return stopEvent(ev);
    }

    function onScrollerPointerMove(ev: MouseEvent | TouchEvent) {
        const pointer = getEventPointerPoint(false, ev);
        let dragDifX = pointer.posX - dragInitX;
        let dragDifY = pointer.posY - dragInitY;
        let dragNewX = dragScrollX - dragDifX;
        let dragNewY = dragScrollY - dragDifY;
        target.scrollTo(dragNewX, dragNewY);
        if (pointerCalls && pointerCalls.onMove) {
            pointerCalls.onMove(ev);
        }
        return stopEvent(ev);
    }

    function onScrollerClose(ev: MouseEvent | TouchEvent) {
        return onTransformCloser(ev, pointerCalls);
    }
}

/**
 * Shared pointer-transform close sequence.
 * Removes document move/end handlers, restores QinSkin iframe/selection state,
 * checks end-phase double/long callbacks, invokes `onEnd`, and cancels the native event.
 */
function onTransformCloser(ev: MouseEvent | TouchEvent, pointerCalls?: QinPointerCalls) {
    document.ontouchmove = null;
    document.onmousemove = null;
    document.ontouchend = null;
    document.onmouseup = null;
    QinSkin.showAllIFrames();
    QinSkin.clearSelection();
    if (pointerCalls && pointerCalls.onDouble && isEventPointerDouble(false, ev)) {
        pointerCalls.onDouble(ev);
    }
    if (pointerCalls && pointerCalls.onLong && isEventPointerLong(false, ev)) {
        pointerCalls.onLong(ev);
    }
    if (pointerCalls && pointerCalls.onEnd) {
        pointerCalls.onEnd(ev);
    }
    return stopEvent(ev);
}

/**
 * Recursively attaches focus-in and focus-out listeners to tab-indexed elements.
 * Descendants are visited regardless of the parent's tab-stop status.
 * @param el Root element to inspect.
 * @param actIn Optional focus-in listener.
 * @param actOut Optional focus-out listener.
 */
function putOnAllTabStop(el: HTMLElement, actIn: (this: HTMLElement, ev: FocusEvent) => any, actOut: (this: HTMLElement, ev: FocusEvent) => any) {
    if (el.tabIndex != null && el.tabIndex != undefined) {
        if (actIn) {
            el.addEventListener("focusin", actIn);
        }
        if (actOut) {
            el.addEventListener("focusout", actOut);
        }
    }
    for (const child of el.children) {
        if (child instanceof HTMLElement) {
            putOnAllTabStop(child, actIn, actOut);
        }
    }
}

/**
 * Public keyboard, mouse, touch, drag, resize, scroll, and tab-stop API.
 *
 * The object is a function registry, not a stateful class: action helpers add
 * native listeners, pointer helpers install document-level transform handlers,
 * and classification helpers are pure reads of the supplied native event except
 * for point and gesture timing functions that maintain module-level history.
 */
export const QinArms = {
    /** Cancels native default behavior and propagation. */
    stopEvent,
    /** Dispatches mouse or touch point normalization by native event type. */
    getEventPointerPoint,
    /** Normalizes mouse client coordinates and advances mouse gesture history. */
    getEventMousePoint,
    /** Normalizes the midpoint of changed touch coordinates and advances touch history. */
    getEventTouchPoint,
    /** Dispatches the double-timing classifier for mouse or touch. */
    isEventPointerDouble,
    /** Reports mouse events less than 450 ms after prior mouse history. */
    isEventMouseDouble,
    /** Reports touch events less than 450 ms after prior touch history. */
    isEventTouchDouble,
    /** Dispatches the long-timing classifier for mouse or touch. */
    isEventPointerLong,
    /** Reports mouse events more than 840 ms after prior mouse history. */
    isEventMouseLong,
    /** Reports touch events more than 840 ms after prior touch history. */
    isEventTouchLong,
    /** Tests whether a keyboard event key is present in the supplied list. */
    isKeyInList,
    /** Recognizes Enter/Return by key name or legacy key code 13. */
    isKeyEnter,
    /** Recognizes Escape/Esc by key name or legacy key code 27. */
    isKeyEscape,
    /** Recognizes Space/Spacebar by key name or legacy key code 32. */
    isKeySpace,
    /** Reports native mouse button 0. */
    isFirstButton,
    /** Reports native mouse button 1. */
    isMiddleButton,
    /** Reports native mouse button 2. */
    isSecondButton,
    /** Reports one changed touch finger. */
    isOneFinger,
    /** Reports two changed touch fingers. */
    isTwoFingers,
    /** Reports three changed touch fingers. */
    isThreeFingers,
    /** Reports four changed touch fingers. */
    isFourFingers,
    /** Reports primary-mouse MAIN transport. */
    isMainMouse,
    /** Reports one-finger MAIN transport. */
    isMainTouch,
    /** Reports middle-mouse MIDI transport. */
    isMidiMouse,
    /** Reports three-finger MIDI transport. */
    isMidiTouch,
    /** Reports right-mouse MENU transport. */
    isMenuMouse,
    /** Reports two-finger MENU transport. */
    isMenuTouch,
    /** Registers every keyboard, mouse, and touch phase on one element. */
    addAction,
    /** Registers MAIN completion actions for keyboard, mouse, or touch. */
    addActionMain,
    /** Registers Enter/Return MAIN keyboard completion. */
    addActionMainKey,
    /** Registers left-mouse MAIN completion. */
    addActionMainMouse,
    /** Registers one-finger MAIN touch completion. */
    addActionMainTouch,
    /** Registers left-mouse or one-finger MAIN pointing completion. */
    addActionMainPoint,
    /** Registers MIDI completion across keyboard, mouse, or touch. */
    addActionMidi,
    /** Registers Ctrl+Alt+Space MIDI keyboard completion. */
    addActionMidiKey,
    /** Registers middle-mouse MIDI completion. */
    addActionMidiMouse,
    /** Registers three-finger MIDI touch completion. */
    addActionMidiTouch,
    /** Registers middle-mouse or three-finger MIDI pointing completion. */
    addActionMidiPoint,
    /** Registers MENU completion across keyboard, mouse, or touch. */
    addActionMenu,
    /** Registers Ctrl+Space MENU keyboard completion. */
    addActionMenuKey,
    /** Registers right-mouse MENU completion. */
    addActionMenuMouse,
    /** Registers two-finger MENU touch completion. */
    addActionMenuTouch,
    /** Registers right-mouse or two-finger MENU pointing completion. */
    addActionMenuPoint,
    /** Registers completion when key-up or key-down matches a key list. */
    addActionKey,
    /** Registers an action across multiple origin elements. */
    addActions,
    /** Registers MAIN completion actions across multiple origins. */
    addActionsMain,
    /** Registers MAIN keyboard completion across multiple origins. */
    addActionsMainKey,
    /** Registers MAIN mouse completion across multiple origins. */
    addActionsMainMouse,
    /** Registers MAIN touch completion across multiple origins. */
    addActionsMainTouch,
    /** Registers MAIN pointing completion across multiple origins. */
    addActionsMainPoint,
    /** Registers MIDI completion actions across multiple origins. */
    addActionsMidi,
    /** Registers MIDI keyboard completion across multiple origins. */
    addActionsMidiKey,
    /** Registers MIDI mouse completion across multiple origins. */
    addActionsMidiMouse,
    /** Registers MIDI touch completion across multiple origins. */
    addActionsMidiTouch,
    /** Registers MIDI pointing completion across multiple origins. */
    addActionsMidiPoint,
    /** Registers MENU completion actions across multiple origins. */
    addActionsMenu,
    /** Registers MENU keyboard completion across multiple origins. */
    addActionsMenuKey,
    /** Registers MENU mouse completion across multiple origins. */
    addActionsMenuMouse,
    /** Registers MENU touch completion across multiple origins. */
    addActionsMenuTouch,
    /** Registers MENU pointing completion across multiple origins. */
    addActionsMenuPoint,
    /** Registers key-list completion across multiple origins. */
    addActionsKey,
    /** Installs move/resize-like position dragging for mouse or touch sources. */
    addMover,
    /** Installs minimum-bounded sizing transport for mouse or touch sources. */
    addResizer,
    /** Installs pointer-to-scroll transport for a scroll target. */
    addScroller,
    /** Recursively attaches focus listeners to tab stops and their HTMLElement descendants. */
    putOnAllTabStop,
};
