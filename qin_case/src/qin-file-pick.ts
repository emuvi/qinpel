import { FilesDescriptor, FilesNature, FilesOperation, Nature } from "qin_soul";
import { QinAsset } from "./qin-assets";
import { QinButton } from "./qin-button";
import { QinColumn } from "./qin-column";
import { QinCombo } from "./qin-combo";
import { QinEdit } from "./qin-edit";
import { QinFileView } from "./qin-file-view";
import { QinIcon } from "./qin-icon";
import { QinLine } from "./qin-line";
import { QinPanel } from "./qin-panel";
import { QinChars } from "./qin-chars";

/** Control that lets the user choose one or more filesystem paths. */
export class QinFilePick extends QinEdit<string[]> {
    
    private _upperLine = new QinLine();
    private _confirmButton = new QinButton({icon: new QinIcon(QinAsset.FaceConfirm)});
    private _folderString = new QinChars();
    private _extensionsCombo = new QinCombo();
    private _searchButton = new QinButton({icon: new QinIcon(QinAsset.FaceSearch)});
    private _underPanel = new QinPanel();
    private _fileView = new QinFileView();

    private _filesNature: FilesNature;
    private _filesOperation: FilesOperation;
    private _fileDescriptorList: FilesDescriptor[];
    private _singleSelection: boolean;
    private _readOnly = false;

    private _onChosen: QinFilePickChosen[] = [];

    /**
     * Creates a folder browser and confirmation control.
     * @param options Filesystem nature, operation, descriptors, selection mode, and read-only state.
     * @param isQindred Optional name prefix used to derive the component ID.
     */
    public constructor(options?: QinFilePickSet, isQindred?: string) {
        super(undefined, (isQindred ? isQindred + "_" : "") + "file-pick", new QinColumn());
        this._filesNature = options?.filesNature ? options.filesNature : FilesNature.Both;
        this._filesOperation = options?.fileOperation ? options.fileOperation : FilesOperation.Open;
        this._fileDescriptorList = options?.filesDescriptorList ? options.filesDescriptorList : [];
        this._singleSelection = options?.singleSelection ?? false;
        this.initMain();
        this.initUpper();
        this.initUnder();
        if (options?.readOnly) {
            this.turnReadOnly();
        }
    }

    /** Returns the QinColumn wrapper used to host the picker. */
    public override castedQine(): QinColumn {
        return this.qinedBase as QinColumn;
    }

    /** Declares that this control stores character-based path data. */
    public override getNature(): Nature {
        return Nature.Chars;
    }

    /** Includes the file view elements in change detection. */
    public override mayChange(): HTMLElement[] {
        return [...this._fileView.mayChange()];
    }

    /** Disables folder entry and file selection and applies read-only styling. */
    public override turnReadOnly(): void {
        this._readOnly = true;
        this._folderString.turnReadOnly();
        this._extensionsCombo.turnReadOnly();
        this._fileView.turnReadOnly();
    }

    /** Restores folder entry and file selection. */
    public override turnEditable(): void {
        this._readOnly = false;
        this._folderString.turnEditable();
        this._extensionsCombo.turnEditable();
        this._fileView.turnEditable();
    }

    /** Reports whether the picker is currently editable. */
    public override isEditable(): boolean {
        return !this._readOnly;
    }

    protected override _getData(): string[] {
        return this._fileView.value;
    }

    protected override _setData(data: string[]) {
        this._fileView.value = data;
    }

    /** Gets the kind of filesystem entries displayed. */
    public get filesNature(): FilesNature {
        return this._filesNature;
    }

    /** Sets the kind of filesystem entries and forwards it to the file view. */
    public set filesNature(value: FilesNature) {
        this._filesNature = value;
        this._fileView.filesNature = value;
    }

    /** Gets the operation hint used to configure the picker. */
    public get filesOperation(): FilesOperation {
        return this._filesOperation;
    }

    /** Sets the operation hint used to configure the picker. */
    public set filesOperation(value: FilesOperation) {
        this._filesOperation = value;
    }

    /** Gets the file extension descriptors shown in the extension combo. */
    public get filesDescriptorList(): FilesDescriptor[] {
        return this._fileDescriptorList;
    }

    /** Sets the file extension descriptors without rebuilding the existing combo. */
    public set filesDescriptorList(value: FilesDescriptor[]) {
        this._fileDescriptorList = value;
    }

    /** Reports whether only one path may be selected. */
    public get singleSelection(): boolean {
        return this._singleSelection;
    }

    /** Enables or disables single-selection behavior in the file view. */
    public set singleSelection(value: boolean) {
        this._singleSelection = value;
        this._fileView.singleSelection = value;
    }

    /**
     * Registers a callback invoked with the confirmed selected paths.
     * @returns This picker for fluent chaining.
     */
    public addOnChosen(onChosen: QinFilePickChosen): QinFilePick {
        this._onChosen.push(onChosen);
        return this;
    }

    /** Applies CSS declarations and returns this instance for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinFilePick {
        super.styled(styles);
        return this;
    }

    private initMain() {
        this._upperLine.install(this.qinedBase);
        this._underPanel.install(this.qinedBase);
    }

    private initUpper() {
        this._upperLine.styleAsFlexMin();
        this._confirmButton.install(this._upperLine);
        this._confirmButton.addActionMain((_) => {
            let data = this._getData();
            for (const chosen of this._onChosen) {
                chosen(data);
            }
        });
        this._folderString.install(this._upperLine);
        this._folderString.styleAsMinWidth(100);
        this._folderString.styleAsFlexMax();
        this._folderString.addActionMain((_) => {
            if (this.isEditable()) {
                this.loadFolder();
            }
        });
        this._extensionsCombo.install(this._upperLine);
        this._extensionsCombo.styleAsMinWidth(100);
        this.initExtensions();
        this._searchButton.install(this._upperLine);
        this._searchButton.addAction((_) => {
            if (this.isEditable()) {
                this.loadFolder();
            }
        });
    }

    private initUnder() {
        this._underPanel.styleAsScroll();
        this._underPanel.styleAsFlexMax();
        this._fileView.install(this._underPanel);
        this._fileView.filesNature = this._filesNature;
        this._fileView.singleSelection = this._singleSelection;
    }

    private initExtensions() {
        if (this._fileDescriptorList.length == 0) {
            this._extensionsCombo.addItem({
                title: this.qinpel.tr("All files") + " (*.*)",
                value: "*",
                selected: true,
            });
            this._fileView.filesExtensionList = [];
        } else {
            for (let index = 0; index < this._fileDescriptorList.length; index++) {
                const descriptor = this._fileDescriptorList[index];
                this._extensionsCombo.addItem({
                    title: descriptor.description,
                    value: descriptor.extensions.join(";"),
                    selected: index == 0,
                });
            }
            this._fileView.filesExtensionList = this._fileDescriptorList[0].extensions;
        }
    }

    private loadFolder() {
        this._fileView.load(this._folderString.value, (loaded) => {
            this._folderString.value = loaded;
        });
    }
}

/** Constructor options for QinFilePick. */
export type QinFilePickSet = {
    filesNature?: FilesNature;
    fileOperation?: FilesOperation;
    filesDescriptorList?: FilesDescriptor[];
    singleSelection?: boolean;
    readOnly?: boolean;
};

/** Callback invoked after the user confirms one or more selected paths. */
export type QinFilePickChosen = (chosenPaths: string[]) => void;
