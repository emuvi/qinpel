import { QinStyles } from "qin_soul";
import { QinBase } from "./qin-base";
import { QinButtonPick } from "./qin-button-pick";
import { QinColumn } from "./qin-column";
import { QinLabel } from "./qin-label";
import { QinLine } from "./qin-line";
import { QinPanel } from "./qin-panel";

/**
 * Tab container backed by a button line and a replaceable body panel.
 *
 * Tabs are mounted only in the body when selected: `showViewer` clears existing
 * body children, installs the requested viewer, and synchronizes button selection.
 * Adding the first tab selects it automatically.
 */
export class QinTabs extends QinColumn {

    /** Row containing one pick button for each registered tab. */
    private _buttonsLine = new QinLine();
    /** Panel whose children are replaced by the selected tab viewer. */
    private _bodyPanel = new QinPanel();
    /** Ordered title/viewer/button records for public tab operations. */
    private _tabsRef: QinTabRef[] = [];
    /** Title of the currently selected tab, or null before a selection matches. */
    private _selected: string = null;

    /**
     * Creates a tab column and registers any initial tabs.
     * @param options Optional tabs to add during construction.
     * @param isQindred Optional style-key namespace prepended to `tabs`.
     */
    public constructor(options?: QinTabsSet, isQindred?: string) {
        super(null, (isQindred ? isQindred + "_" : "") + "tabs");
        this._buttonsLine.styleAsMargin(0);
        this._buttonsLine.styleAsPaddingLeft(5);
        this._bodyPanel.styleAsMargin(0);
        this._bodyPanel.styleAsBorder(1, QinStyles.ColorForeground);
        this._bodyPanel.styleAsBorderRadius(3);
        this._bodyPanel.styleAsPadding(5);
        if (options?.initial) {
            for (const tab of options.initial) {
                this.addTab(tab);
            }
        }
        this._buttonsLine.install(this);
        this._bodyPanel.install(this);
    }

    /** The button row exposed for layout customization. */
    public get buttonsLine(): QinLine {
        return this._buttonsLine;
    }

    /** The body panel exposed for layout customization. */
    public get bodyPanel(): QinPanel {
        return this._bodyPanel;
    }

    /** Title of the currently selected tab, or null if no title is selected. */
    public get selected(): string {
        return this._selected;
    }

    /** Selects a tab by title only when the requested title differs. */
    public set selected(title: string) {
        if (this._selected !== title) {
            this.showTab(title);
        }
    }

    /**
     * Creates a pick button and registers a title/viewer pair.
     * The first tab is shown immediately.
     * @param tab Title and viewer component to register.
     * @returns This tabs component for fluent chaining.
     */
    public addTab(tab: QinTab): QinTabs {
        const button = new QinButtonPick({label: new QinLabel(tab.title)});
        button.styleAsMargin(0);
        button.styleAsMarginRight(1);
        button.styleAsBorderBottomRightRadius(0);
        button.styleAsBorderBottomLeftRadius(0);
        button.addActionMain((_) => this.showViewer(tab.viewer));
        button.install(this._buttonsLine);
        let first = this._tabsRef.length === 0;
        let tabRef = {
            title: tab.title,
            viewer: tab.viewer,
            button,
        };
        this._tabsRef.push(tabRef);
        if (first) {
            this.showViewer(tab.viewer);
        }
        return this;
    }

    /**
     * Finds a tab title and shows its associated viewer.
     * Unknown titles leave the current viewer unchanged.
     * @param title Registered tab title.
     * @returns This tabs component for fluent chaining.
     */
    public showTab(title: string): QinTabs {
        for (const tab of this._tabsRef) {
            if (tab.title == title) {
                this.showViewer(tab.viewer);
                break;
            }
        }
        return this;
    }

    /**
     * Replaces body children with the viewer and synchronizes the picked button.
     * `_selected` is updated from the matching tab record, or remains null.
     * @param viewer Component to install in the body panel.
     * @returns This tabs component for fluent chaining.
     */
    public showViewer(viewer: QinBase): QinTabs {
        this._bodyPanel.unInstallChildren();
        viewer.install(this._bodyPanel);
        this._selected = null;
        for (const tab of this._tabsRef) {
            if (tab.viewer === viewer) {
                tab.button.pick();
                this._selected = tab.title;
            } else {
                tab.button.unPick();
            }
        }
        return this;
    }

    /**
     * Applies CSS declarations and preserves fluent QinTabs chaining.
     * @param styles CSS properties to merge onto the root element.
     */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinTabs {
        super.styled(styles);
        return this;
    }

    /** Applies whole-component sizing to both the tabs and their body panel. */
    public override styleAsWhole() {
        super.styleAsWhole();
        this._bodyPanel.styleAsWhole();
    }

}

/** Constructor options for {@link QinTabs}. */
export type QinTabsSet = {
    /** Tabs to register during construction. */
    initial?: QinTab[];
};

/** A tab title and the QinBase component shown for that tab. */
export type QinTab = {
    /** Visible title and public selection key. */
    title: string;
    /** Viewer component installed in the body when selected. */
    viewer: QinBase;
};

/** Internal registry record pairing a tab definition with its pick button. */
type QinTabRef = {
    title: string;
    viewer: QinBase;
    button: QinButtonPick;
};
