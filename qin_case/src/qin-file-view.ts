
import { PathKind, QinActionableStyles, FilesNature, Nature, QinSoul, QinStylesPicker} from "qin_soul";
import { QinEdit } from "./qin-edit";
import { QinLine } from "./qin-line";
import { QinPanel } from "./qin-panel";
import { QinColumn } from "./qin-column";

/** Read-oriented file browser that emits loaded file paths. */
export class QinFileView extends QinEdit<string[]> {
    
    private _bodyLine = new QinLine();
    private _stretchPanel = new QinPanel();

    private _filesNature: FilesNature;
    private _filesExtensionList: string[];
    private _singleSelection: boolean;
    private _canNavigate: boolean;
    private _readOnly = false;

    private _onLoaded: OnFileViewLoaded[] = [];

    private _folderSelected: string = "";

    private _items: Item[] = [];

    /**
     * Creates a file and directory browser.
     * @param options Entry kinds, extension filters, selection mode, navigation, and edit state.
     * @param isQindred Optional name prefix used to derive the component ID.
     */
    public constructor(options?: QinFileViewSet, isQindred?: string) {
        super(undefined, (isQindred ? isQindred + "_" : "") + "file-view", new QinColumn());
        this._filesNature = options?.filesNature ? options.filesNature : FilesNature.Both;
        this._filesExtensionList = options?.filesExtensionList ? options.filesExtensionList : [];
        this._singleSelection = options?.singleSelection ?? false;
        this._canNavigate = options?.canNavigate ?? false;
        this.initMain();
        if (options?.readOnly) {
            this.turnReadOnly();
        }
        this._stretchPanel.styleAsWhole();
        this._bodyLine.install(this);
        this._stretchPanel.install(this);
        this.bodyBase = this._bodyLine;
    }

    /** Returns the QinPanel wrapper used to host the browser. */
    public override castedQine(): QinPanel {
        return this.qinedBase as QinPanel;
    }

    /** Declares that this control stores character-based path data. */
    public override getNature(): Nature {
        return Nature.Chars;
    }

    /** This read-oriented browser does not expose separate change elements. */
    public override mayChange(): HTMLElement[] {
        return [];
    }

    /** Applies read-only styling and prevents item interaction. */
    public override turnReadOnly(): void {
        this._readOnly = true;
        this.styleAsReadOnly();
    }

    /** Applies editable styling and permits item interaction. */
    public override turnEditable(): void {
        this._readOnly = false;
        this.styleAsEditable();
    }

    /** Reports whether item interaction is currently enabled. */
    public override isEditable(): boolean {
        return !this._readOnly;
    }

    protected override _getData(): string[] {
        let result = [];
        this._items.forEach((item) => {
            if (item.isPicked()) {
                result.push(QinSoul.foot.getPathJoin(this._folderSelected, item.getName()));
            }
        });
        return result;
    }

    protected override _setData(data: string[]) {
        this.clean();
        if (data && data.length > 0) {
            let dataFolder = QinSoul.foot.getParent(data[0]);
            this.load(dataFolder, (_) => {
                for (const itemPath of data) {
                    let itemRoot = QinSoul.foot.getParent(itemPath);
                    let itemName = QinSoul.foot.getStem(itemPath);
                    if (itemRoot !== dataFolder) {
                        this.qinpel.frame.statusError(
                            `The item '${itemPath}' is not on the root '${dataFolder}'.`,
                            "656bb7a2-6b7a-488c-a02b-33210a084be0"
                        );
                    } else {
                        if (!this.select(itemName)) {
                            this.qinpel.frame.statusError(
                                `Does not have the item '${itemName}' on the folder '${dataFolder}'`,
                                "eae6058a-6e72-4e9b-8ac7-4e4ffc75b8ed"
                            );
                        }
                    }
                }
            });
        }
    }

    /** Gets the kind of entries to display. */
    public get filesNature(): FilesNature {
        return this._filesNature;
    }

    /** Sets the kind of entries to display. */
    public set filesNature(value: FilesNature) {
        this._filesNature = value;
    }

    /** Gets the extension allow-list; an empty list permits all extensions. */
    public get filesExtensionList(): string[] {
        return this._filesExtensionList;
    }

    /** Sets the extension allow-list; an empty list permits all extensions. */
    public set filesExtensionList(value: string[]) {
        this._filesExtensionList = value;
    }

    /** Reports whether only one item may remain selected. */
    public get singleSelection(): boolean {
        return this._singleSelection;
    }

    /** Enables or disables single-item selection and reconciles existing selections. */
    public set singleSelection(value: boolean) {
        this._singleSelection = value;
        this.updateSingleSelection();
    }

    /** Reports whether folder items can navigate to another folder. */
    public get canNavigate(): boolean {
        return this._canNavigate;
    }

    /** Enables or disables double/master navigation behavior for folder items. */
    public set canNavigate(value: boolean) {
        this._canNavigate = value;
    }

    /** Gets the currently resolved folder path. */
    public get folderSelected(): string {
        return this._folderSelected;
    }

    /**
     * Registers a callback invoked after every successful folder load.
     * @returns This file view for fluent chaining.
     */
    public addOnLoaded(onLoaded: OnFileViewLoaded): QinFileView {
        this._onLoaded.push(onLoaded);
        return this;
    }

    /**
     * Loads a folder, rebuilds visible items, and reports the resolved path.
     * @param folder Folder path to request.
     * @param onLoaded Optional one-shot callback for this load.
     */
    public load(folder: string, onLoaded?: OnFileViewLoaded) {
        this.clean();
        this.qinpel.talk.dir
            .dirList({ path: folder })
            .then((res) => {
                this._folderSelected = res.path;
                if (this._canNavigate) {
                    this.newDir("..");
                }
                for (let inside of res.list) {
                    if (inside.kind === PathKind.Folder) {
                        if (this._filesNature == FilesNature.Both || this._filesNature == FilesNature.Directories) {
                            this.newDir(inside.name);
                        }
                    } else if (inside.kind === PathKind.File) {
                        if (this._filesNature == FilesNature.Both || this._filesNature == FilesNature.Files) {
                            let extension = QinSoul.foot.getFileExtension(inside.name);
                            let passedExtension = true;
                            if (this._filesExtensionList && this._filesExtensionList.length > 0) {
                                passedExtension = this._filesExtensionList.indexOf(extension) > -1;
                            }
                            if (passedExtension) {
                                this.newFile(inside.name, extension);
                            }
                        }
                    }
                }
                this.sendOnLoaded(onLoaded);
            })
            .catch((err) => this.qinpel.frame.statusError(err, "7e31032b-776f-4197-a95e-b8270b4c2615"));
    }

    /** Reloads the currently selected folder. */
    public reload(onLoaded?: OnFileViewLoaded) {
        this.load(this._folderSelected, onLoaded);
    }

    /** Navigates to a child folder, or to the parent when name is "..". */
    public goFolder(name: string, onLoaded?: OnFileViewLoaded) {
        if (name == "..") {
            this.goFolderUp();
        } else {
            this.load(QinSoul.foot.getPathJoin(this._folderSelected, name), onLoaded);
        }
    }

    /** Navigates to the parent of the selected folder. */
    public goFolderUp(onLoaded?: OnFileViewLoaded) {
        this.load(QinSoul.foot.getParent(this._folderSelected), onLoaded);
    }

    /** Removes every displayed item and resets the selected folder path. */
    public clean() {
        this._bodyLine.qinedHTML.innerHTML = "";
        this._items = [];
        this._folderSelected = "";
    }

    /** Clears every item selection without unloading the folder. */
    public cleanSelection() {
        for (const item of this._items) {
            item.unPick();
        }
    }

    /** Selects an item by name and reports whether it exists. */
    public select(itemName: string): boolean {
        let item = this._items.find((inside) => inside.getName() == itemName);
        if (item) {
            item.pick();
            return true;
        } else {
            return false;
        }
    }

    /** Unselects an item by name and reports whether it exists. */
    public unselect(itemName: string): boolean {
        let item = this._items.find((inside) => inside.getName() == itemName);
        if (item) {
            item.unPick();
            return true;
        } else {
            return false;
        }
    }

    /** Applies CSS declarations and returns this instance for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinFileView {
        super.styled(styles);
        return this;
    }

    private initMain() {
        this.styleAsEditable();
        styles.applyOnMain(this.qinedHTML);
        this.qinedBase.addActionMain((_) => {
            if (!this._readOnly) {
                this.cleanSelection();
            }
        });
        this.qinedBase.disabledSelection();
    }

    private newDir(name: string) {
        this.newItem(name, IconName.EXPLORER_DIR);
    }

    private newFile(name: string, extension: string) {
        this.newItem(name, getIconName(extension));
    }

    private newItem(name: string, icon: IconName) {
        const item = new Item(this, name, icon);
        item.install(this._bodyLine.qinedHTML);
        this._items.push(item);
    }

    private sendOnLoaded(onLoaded?: OnFileViewLoaded) {
        if (onLoaded) {
            onLoaded(this._folderSelected);
        }
        for (const funOnLoaded of this._onLoaded) {
            funOnLoaded(this._folderSelected);
        }
    }

    private updateSingleSelection() {
        if (this._singleSelection) {
            let alreadyHas = false;
            for (const item of this._items) {
                if (item.isPicked()) {
                    if (alreadyHas) {
                        item.unPick();
                    } else {
                        alreadyHas = true;
                    }
                }
            }
        }
    }
}

/** Constructor options for QinFileView. */
export type QinFileViewSet = {
    filesNature?: FilesNature;
    filesExtensionList?: string[];
    singleSelection?: boolean;
    readOnly?: boolean;
    canNavigate?: boolean;
};

/** Callback invoked after a folder has loaded, with its resolved path. */
export type OnFileViewLoaded = (loadedPath: string) => void;

class Item {
    private _view: QinFileView;
    private _styles: QinActionableStyles;
    private _itemDiv = document.createElement("div");
    private _bodyDiv = document.createElement("div");
    private _iconSpan = document.createElement("span");
    private _iconImg = document.createElement("img");
    private _textSpan = document.createElement("span");
    private _fileName: string;
    private _iconName: IconName;
    private _isFolder: boolean;
    private _picked: boolean = false;

    public constructor(view: QinFileView, fileName: string, iconName: IconName) {
        this._view = view;
        this._styles = {
            ColorForeground: QinStylesPicker.ColorPickerForeground,
            ColorAccentAct: QinStylesPicker.ColorPickerAccentAct,
            ColorInactiveAct: QinStylesPicker.ColorUnPickedInactiveAct,
            ColorActiveAct: QinStylesPicker.ColorUnPickedActiveAct,
        };
        this._fileName = fileName;
        this._iconName = iconName;
        this._isFolder = this._iconName == IconName.EXPLORER_DIR;
        this.initItem();
    }

    private initItem() {
        this._itemDiv.tabIndex = 0;
        styles.applyOnItemDiv(this._itemDiv, this._styles);
        styles.applyOnItemBodyDiv(this._bodyDiv);
        this._itemDiv.appendChild(this._bodyDiv);
        styles.applyOnItemIconSpan(this._iconSpan);
        this._bodyDiv.appendChild(this._iconSpan);
        this._iconImg.src = "/pub/qin_desk/assets/" + this._iconName;
        this._iconSpan.appendChild(this._iconImg);
        this._textSpan.innerText = this._fileName;
        styles.applyOnItemTextSpan(this._textSpan);
        this._bodyDiv.appendChild(this._textSpan);
        QinSoul.arms.addActionMain(this._itemDiv, (ev) => {
            if (this._view.isEditable()) {
                this._itemDiv.focus();
                this.toggle();
                // A master action also forces this item picked and, for folders,
                // starts navigation when folder navigation is enabled.
                if (ev.isMaster) {
                    this.pick();
                    if (this._isFolder && this._view.canNavigate) {
                        this._view.goFolder(this._fileName);
                    }
                }
            }
        });
    }

    public install(on: HTMLElement) {
        on.appendChild(this._itemDiv);
    }

    public toggle() {
        if (this._view.singleSelection) {
            this._view.cleanSelection();
        }
        this._picked = !this._picked;
        this.updateStyles();
    }

    public pick() {
        if (this._view.singleSelection) {
            this._view.cleanSelection();
        }
        this._picked = true;
        this.updateStyles();
    }

    public unPick() {
        this._picked = false;
        this.updateStyles();
    }

    private updateStyles() {
        this._styles.ColorInactiveAct = this._picked ? QinStylesPicker.ColorPickedInactiveAct : QinStylesPicker.ColorUnPickedInactiveAct;
        this._styles.ColorActiveAct = this._picked ? QinStylesPicker.ColorPickedActiveAct : QinStylesPicker.ColorUnPickedActiveAct;
        if (this._itemDiv == document.activeElement) {
            this._itemDiv.style.backgroundColor = this._styles.ColorActiveAct;
        } else {
            this._itemDiv.style.backgroundColor = this._styles.ColorInactiveAct;
        }
    }

    public isPicked(): boolean {
        return this._picked;
    }

    public getName(): string {
        return this._fileName;
    }
}

enum IconName {
    EXPLORER_DIR = "explorer-dir.png",
    EXPLORER_FILE = "explorer-file.png",
    EXPLORER_APPS = "explorer-apps.png",
    EXPLORER_CMDS = "explorer-cmds.png",
    EXPLORER_EXEC = "explorer-exec.png",
    EXPLORER_IMAGE = "explorer-image.png",
    EXPLORER_MUSIC = "explorer-music.png",
    EXPLORER_MOVIE = "explorer-movie.png",
    EXPLORER_ZIPPED = "explorer-zipped.png"
}

function getIconName(fromExtension: string): IconName {
    let result = IconName.EXPLORER_FILE;
    if (QinSoul.foot.isFileApp(fromExtension)) {
        result = IconName.EXPLORER_APPS;
    } else if (QinSoul.foot.isFileCmd(fromExtension)) {
        result = IconName.EXPLORER_CMDS;
    } else if (QinSoul.foot.isFileExec(fromExtension)) {
        result = IconName.EXPLORER_EXEC;
    } else if (QinSoul.foot.isFileImage(fromExtension)) {
        result = IconName.EXPLORER_IMAGE;
    } else if (QinSoul.foot.isFileVector(fromExtension)) {
        result = IconName.EXPLORER_IMAGE;
    } else if (QinSoul.foot.isFileMusic(fromExtension)) {
        result = IconName.EXPLORER_MUSIC;
    } else if (QinSoul.foot.isFileMovie(fromExtension)) {
        result = IconName.EXPLORER_MOVIE;
    } else if (QinSoul.foot.isFileZipped(fromExtension)) {
        result = IconName.EXPLORER_ZIPPED;
    }
    return result;
}

const styles = {
    applyOnMain: (el: HTMLElement) => {
        el.style.overflow = "auto";
        el.style.minWidth = "160px";
        el.style.minHeight = "160px";
        el.tabIndex = 0;
    },
    applyOnItemDiv: (el: HTMLElement, styles: QinActionableStyles) => {
        QinSoul.skin.styleAsActionable(el, styles);
        el.style.margin = "2px";
        el.style.padding = "9px";
        el.style.maxHeight = "fit-content";
        el.style.display = "inline-block";
    },
    applyOnItemBodyDiv: (el: HTMLElement) => {
        el.style.display = "flex";
        el.style.flexDirection = "column";
        el.style.width = "96px";
        el.style.maxHeight = "fit-content";
    },
    applyOnItemIconSpan: (el: HTMLElement) => {
        el.style.textAlign = "center";
    },
    applyOnItemTextSpan: (el: HTMLElement) => {
        el.style.textAlign = "center";
        el.style.wordWrap = "break-word";
    },
};
