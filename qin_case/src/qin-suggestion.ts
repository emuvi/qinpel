import { QinBody } from "qin_soul";
import { QinChars } from "./qin-chars";

/** Text editor that provides Qinpel-backed suggestions. */
export class QinSuggestion extends QinChars {
    private _dataList = document.createElement("datalist");

    /**
     * Creates a text input with native HTML datalist suggestions.
     * @param options Standard QinChars options plus suggestion items.
     * @param isQindred Optional name prefix used to derive the component ID.
     * @remarks A unique datalist ID is generated and linked through the input's list attribute.
     */
    public constructor(options?: QinSuggestionSet, isQindred?: string) {
        super(options, (isQindred ? isQindred + "_" : "") + "suggestion");
        this.castedQine().appendChild(this._dataList);
        this._dataList.id = QinBody.makeQinUID();
        this.castedQine().setAttribute("list", this._dataList.id);
        if (options?.items) {
            for (const item of options.items) {
                const option = document.createElement("option");
                option.value = item;
                this._dataList.appendChild(option);
            }
        }
    }

    /** Applies CSS declarations and returns this instance for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinSuggestion {
        super.styled(styles);
        return this;
    }
}

/** Constructor options for QinSuggestion. */
export type QinSuggestionSet = {
    initial?: string;
    maxLength?: number;
    readOnly?: boolean;
    items?: string[];
};
