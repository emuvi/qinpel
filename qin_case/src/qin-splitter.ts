import { QinStyles, QinWaiter, QinWaiters } from "qin_soul";
import { QinBase } from "./qin-base";

/**
 * Resizable two-pane layout supporting horizontal or vertical arrangement.
 *
 * Side A and Side B contents are kept in separate DOM containers. Dragging the
 * divider or calling setBalance changes the relative pane size. The divider
 * supports both mouse and touch pointers and clamps drag percentages to 5-95%.
 * The constructor defaults to vertical because `horizontal` is only enabled by
 * an explicit truthy option.
 */
export class QinSplitter extends QinBase {    
    /** Scrollable DOM container for Side A. */
    private readonly _elSideA = document.createElement("div");
    /** Six-pixel drag handle shared across the two orientation modes. */
    private readonly _elMover = document.createElement("div");
    /** Scrollable DOM container for Side B. */
    private readonly _elSideB = document.createElement("div");

    /** False indicates a column layout, with pane A above pane B. */
    private _isHorizontal = true;

    /** QinBase wrapper currently mounted in Side A, if any. */
    private _qinSideA: QinBase | null = null;
    /** QinBase wrapper currently mounted in Side B, if any. */
    private _qinSideB: QinBase | null = null;

    /** Subscribers notified with the measured balance after a completed drag. */
    private readonly _changedWaiters = new QinWaiters<QinSplitterBalance>();

    /** Pointer coordinate captured when a drag begins. */
    private _dragStartPos: number = 0;
    /** Side-A dimension captured when a drag begins. */
    private _dragStartSizeA: number = 0;
    /** Stable bound handler for document-level drag updates. */
    private readonly _dragHandler = this.onDrag.bind(this);
    /** Stable bound handler for document-level drag completion. */
    private readonly _dragEndHandler = this.stopDrag.bind(this);

    /**
     * Builds the root flex container, drag handle, and optional initial panes.
     * @param options Initial Side A/B components and optional horizontal mode.
     * @param isQindred Optional style-key namespace prepended to `splitter`.
     */
    public constructor(options?: QinSplitterSet, isQindred?: string) {
        super((isQindred ? isQindred + "_" : "") + "splitter", document.createElement("div"));
        this.qinedHTML.appendChild(this._elSideA);
        this.qinedHTML.appendChild(this._elMover);
        this.qinedHTML.appendChild(this._elSideB);
        
        this.qinedHTML.style.display = "flex";
        this.qinedHTML.style.width = "100%";
        this.qinedHTML.style.height = "100%";
        this.qinedHTML.style.overflow = "hidden";

        this._elSideA.style.flex = "1 1 50%";
        this._elSideA.style.overflow = "auto";
        this._elSideA.style.position = "relative";
        this._elSideA.style.minWidth = "0";
        this._elSideA.style.minHeight = "0";

        this._elSideB.style.flex = "1 1 50%";
        this._elSideB.style.overflow = "auto";
        this._elSideB.style.position = "relative";
        this._elSideB.style.minWidth = "0";
        this._elSideB.style.minHeight = "0";

        this._elMover.style.flex = "0 0 6px";
        this._elMover.style.background = QinStyles.ColorResize;
        this._elMover.style.userSelect = "none";
        this._elMover.style.zIndex = "10";

        this._elMover.addEventListener("mousedown", (e) => this.startDrag(e));
        this._elMover.addEventListener("touchstart", (e) => this.startDrag(e));

        if (options) {
            if (options.sideA) {
                this.setSideA(options.sideA);
            }
            if (options.sideB) {
                this.setSideB(options.sideB);
            }
        }
        if (options?.horizontal) {
            this.setHorizontal();
        } else {
            this.setVertical();
        }
    }

    /** Returns the root DOM element with its HTMLDivElement type. */
    public override castedQine(): HTMLDivElement {
        return this.qinedHTML as HTMLDivElement;
    }

    /**
     * Switches to a left/right row layout and sets the handle to column resize.
     */
    public setHorizontal() {
        this._isHorizontal = true;
        this.qinedHTML.style.flexDirection = "row";
        
        this._elMover.style.cursor = "col-resize";
        this._elMover.style.width = "6px";
        this._elMover.style.height = "100%";
        
        this._elSideA.style.width = "50%";
        this._elSideA.style.height = "100%";
        this._elSideB.style.width = "50%";
        this._elSideB.style.height = "100%";
    }

    /**
     * Switches to a top/bottom column layout and sets the handle to row resize.
     */
    public setVertical() {
        this._isHorizontal = false;
        this.qinedHTML.style.flexDirection = "column";
        
        this._elMover.style.cursor = "row-resize";
        this._elMover.style.width = "100%";
        this._elMover.style.height = "6px";

        this._elSideA.style.width = "100%";
        this._elSideA.style.height = "50%";
        this._elSideB.style.width = "100%";
        this._elSideB.style.height = "50%";
    }

    /**
     * Replaces Side A, uninstalling the previous component first.
     * @param side Component to mount in the first pane.
     */
    public setSideA(side: QinBase) {
        if (this._qinSideA !== null) {
            this._qinSideA.unInstall();
            this._qinSideA = null;
        }
        this._qinSideA = side;
        this._elSideA.appendChild(side.qinedHTML);
    }

    /**
     * Replaces Side B, uninstalling the previous component first.
     * @param side Component to mount in the second pane.
     */
    public setSideB(side: QinBase) {
        if (this._qinSideB !== null) {
            this._qinSideB.unInstall();
            this._qinSideB = null;
        }
        this._qinSideB = side;
        this._elSideB.appendChild(side.qinedHTML);
    }

    /**
     * Registers a callback for the final percentage balance after dragging.
     * @param waiter Callback receiving Side A and Side B percentages.
     */
    public addOnChanged(waiter: QinWaiter<QinSplitterBalance>) {
        this._changedWaiters.put(waiter);
    }

    /**
     * Sets Side A's percentage allocation; Side B consumes the remaining flex space.
     * @param balance Desired percentage split, normally summing to 100.
     */
    public setBalance(balance: QinSplitterBalance) {
        if (this._isHorizontal) {
            this._elSideA.style.flex = `0 0 ${balance.sideA}%`;
            this._elSideA.style.width = `${balance.sideA}%`;
            this._elSideB.style.flex = `1 1 auto`;
        } else {
            this._elSideA.style.flex = `0 0 ${balance.sideA}%`;
            this._elSideA.style.height = `${balance.sideA}%`;
            this._elSideB.style.flex = `1 1 auto`;
        }
    }

    /** Begins drag tracking and attaches mouse/touch listeners to the document. */
    private startDrag(e: MouseEvent | TouchEvent) {
        e.preventDefault();
        const clientPos = this.getClientPos(e);
        this._dragStartPos = this._isHorizontal ? clientPos.x : clientPos.y;
        
        const rectA = this._elSideA.getBoundingClientRect();
        this._dragStartSizeA = this._isHorizontal ? rectA.width : rectA.height;

        document.addEventListener("mousemove", this._dragHandler);
        document.addEventListener("mouseup", this._dragEndHandler);
        document.addEventListener("touchmove", this._dragHandler);
        document.addEventListener("touchend", this._dragEndHandler);
    }

    /** Updates Side A live while the divider is dragged, clamped to 5-95%. */
    private onDrag(e: MouseEvent | TouchEvent) {
        const clientPos = this.getClientPos(e);
        const currentPos = this._isHorizontal ? clientPos.x : clientPos.y;
        const delta = currentPos - this._dragStartPos;
        
        const containerRect = this.qinedHTML.getBoundingClientRect();
        const totalSize = this._isHorizontal ? containerRect.width : containerRect.height;
        
        let newSizeA = this._dragStartSizeA + delta;
        let percentA = (newSizeA / totalSize) * 100;
        
        if (percentA < 5) percentA = 5;
        if (percentA > 95) percentA = 95;

        if (this._isHorizontal) {
            this._elSideA.style.flex = `0 0 ${percentA}%`;
            this._elSideA.style.width = `${percentA}%`;
        } else {
            this._elSideA.style.flex = `0 0 ${percentA}%`;
            this._elSideA.style.height = `${percentA}%`;
        }
    }

    /** Removes drag listeners and emits the measured final pane percentages. */
    private stopDrag() {
        document.removeEventListener("mousemove", this._dragHandler);
        document.removeEventListener("mouseup", this._dragEndHandler);
        document.removeEventListener("touchmove", this._dragHandler);
        document.removeEventListener("touchend", this._dragEndHandler);

        const rectA = this._elSideA.getBoundingClientRect();
        const rectContainer = this.qinedHTML.getBoundingClientRect();
        const total = this._isHorizontal ? rectContainer.width : rectContainer.height;
        const sizeA = this._isHorizontal ? rectA.width : rectA.height;
        const percentA = (sizeA / total) * 100;
        
        this._changedWaiters.send({ sideA: percentA, sideB: 100 - percentA });
    }

    /** Extracts a mouse or touch contact position consistently for both axes. */
    private getClientPos(e: MouseEvent | TouchEvent) {
        if ((e as TouchEvent).touches && (e as TouchEvent).touches.length > 0) {
            return { x: (e as TouchEvent).touches[0].clientX, y: (e as TouchEvent).touches[0].clientY };
        }
        return { x: (e as MouseEvent).clientX, y: (e as MouseEvent).clientY };
    }

    /**
     * Mounts the first child in Side A and later children in Side B.
     * A second child replaces Side B; this also tracks wrappers in `_baseChildren`.
     */
    public override addChild(child: QinBase): this {
        if (this._qinSideA === null) {
            this._qinSideA = child;
            this._elSideA.appendChild(child.qinedHTML);
        } else {
            if (this._qinSideB !== null) {
                this._qinSideB.unInstall();
                this._qinSideB = null;
            }
            this._qinSideB = child;
            this._elSideB.appendChild(child.qinedHTML);
        }
        this._baseChildren.push(child);
        return this;
    }

    /**
     * Removes a tracked child and clears whichever pane still references it.
     */
    public override delChild(child: QinBase): this {
        let index = this._baseChildren.indexOf(child);
        if (index > -1) {
            this._baseChildren.splice(index, 1);
        }
        child.qinedHTML.remove();
        if (this._qinSideA === child) {
            this._qinSideA = null;
        } else if (this._qinSideB === child) {
            this._qinSideB = null;
        }
        return this;
    }

    /** Applies CSS declarations and preserves fluent splitter chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): this {
        super.styled(styles);
        return this;
    }

}

/** Constructor options for {@link QinSplitter}. */
export type QinSplitterSet = {
    /** Optional initial component for Side A. */
    sideA?: QinBase;
    /** Optional initial component for Side B. */
    sideB?: QinBase;
    /** When true, use left/right layout; otherwise use top/bottom layout. */
    horizontal?: boolean;
};

/** Percentage allocation for the two splitter panes. */
export type QinSplitterBalance = {
    /** Percentage allocated to Side A. */
    sideA: number;
    /** Percentage allocated to Side B. */
    sideB: number;
};
