import { Nature } from "qin_soul";
import { QinEdit } from "./qin-edit";

/** Editable selection control backed by a combo box. */
export class QinCombo extends QinEdit<string> {
    
    private _optGroups = new Array<HTMLOptGroupElement>();

    /**
     * Creates a native select control.
     * @param options Initial items, enum items, selected value, and edit mode.
     * @param isQindred Optional name prefix used to derive the component ID.
     */
    public constructor(options?: QinComboSet, isQindred?: string) {
        super(undefined, (isQindred ? isQindred + "_" : "") + "combo", document.createElement("select"));
        if (options?.items) {
            for (let item of options.items) {
                this.addItem(item);
            }
        }
        if (options?.ofEnum) {
            for (const title in options.ofEnum) {
                const value = options.ofEnum[title];
                this.addItem({title, value});
            }
        }
        if (options?.selected) {
            this._setData(options.selected);
        }
        if (options?.readOnly) {
            this.turnReadOnly();
        }
    }

    /** Returns the underlying HTMLSelectElement. */
    public override castedQine(): HTMLSelectElement {
        return this.qinedHTML as HTMLSelectElement;
    }

    /** Declares that this control stores character data. */
    public override getNature(): Nature {
        return Nature.Chars;
    }

    /** Identifies the native select as the element that can trigger change handling. */
    public override mayChange(): HTMLElement[] {
        return [this.qinedHTML];
    }

    /** Disables selection and applies the read-only visual style. */
    public override turnReadOnly(): void {
        this.castedQine().disabled = true;
        this.styleAsReadOnly();
    }

    /** Enables selection and applies the editable visual style. */
    public override turnEditable(): void {
        this.castedQine().disabled = false;
        this.styleAsEditable();
    }

    /** Reports whether the native select is currently enabled. */
    public override isEditable(): boolean {
        return !this.castedQine().disabled;
    }

    protected override _getData(): string {
        return this.castedQine().value;
    }

    protected override _setData(data: string) {
        this.castedQine().value = data;
    }

    /** Adds an item whose title and value are identical. */
    public addSame(titleAndValue: string) {
        this.addItem({ title: titleAndValue, value: titleAndValue });
    }

    /**
     * Creates and appends an option, optionally placing it in an optgroup.
     * @returns This combo for fluent chaining.
     */
    public addItem(item: QinComboItem): QinCombo {
        const option = document.createElement("option");
        option.text = item.title;
        option.value = item.value;
        if (item.selected != undefined && item.selected != null) {
            option.selected = item.selected;
        }
        let group = this.getGroup(item.group);
        if (group) {
            group.appendChild(option);
        } else {
            this.qinedHTML.appendChild(option);
        }
        return this;
    }

    /** Applies CSS declarations and returns this instance for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinCombo {
        super.styled(styles);
        return this;
    }

    private getGroup(label: string): HTMLOptGroupElement {
        if (!label) {
            return null;
        }
        for (let group of this._optGroups) {
            if (group.label == label) {
                return group;
            }
        }
        let newGroup = document.createElement("optgroup");
        newGroup.label = label;
        this._optGroups.push(newGroup);
        this.qinedHTML.appendChild(newGroup);
        return newGroup;
    }
}

/** Constructor options for QinCombo. */
export type QinComboSet = {
    items?: QinComboItem[];
    ofEnum?: object;
    selected?: string;
    readOnly?: boolean;
};

/** Describes one option or optgroup option in a QinCombo. */
export type QinComboItem = {
    group?: string;
    title: string;
    value: string;
    selected?: boolean;
};
