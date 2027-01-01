import { QinAsset, QinButton, QinDivider, QinIcon, QinIconPick, QinLine, QinPopup } from "qin_case";
import { AdApprise } from "./ad-apprise";
import { AdRegMode, AdRegTurn, AdRegTurningMode, AdRegister } from "./ad-register";
import { AdScope } from "./ad-tools";

/**
 * Register command bar for view selection, mode changes, row navigation,
 * confirmation/cancellation, and deletion.
 *
 * The bar listens to register mode events and only displays actions allowed
 * by the current mode and the register's configured scopes.
 */
export class AdRegBar extends QinLine {
    private _reg: AdRegister;

    private _qinMenu = new QinButton({icon: new QinIcon(QinAsset.FaceMenuLines)});
    private _qinMenuViewSingle = new QinButton({icon: new QinIcon(QinAsset.FaceSplitNotView)});
    private _qinMenuViewVertical = new QinButton({icon: new QinIcon(QinAsset.FaceSplitViewVertical)});
    private _qinMenuViewHorizontal = new QinButton({icon: new QinIcon(QinAsset.FaceSplitViewHorizontal)});
    private _qinMenuFocusBody = new QinButton({icon: new QinIcon(QinAsset.FaceListView)});
    private _qinMenuFocusTable = new QinButton({icon: new QinIcon(QinAsset.FaceGridView)});

    private _qinMenuBody = new QinLine({
        items: [
            this._qinMenuViewSingle,
            this._qinMenuViewVertical,
            this._qinMenuViewHorizontal,
            new QinDivider(),
            this._qinMenuFocusBody,
            this._qinMenuFocusTable,
        ],
    });
    private _qinPopup = new QinPopup(this._qinMenuBody);

    private _qinInsert = new QinIcon(QinAsset.FaceAdd);
    private _qinSearch = new QinIcon(QinAsset.FaceSearch);
    private _qinNotice = new QinIcon(QinAsset.FaceEye);

    private _qinMode = new QinIconPick({ readOnly: true });

    private _qinRefresh = new QinButton({icon: new QinIcon(QinAsset.FaceSync)});

    private _qinGoFirst = new QinButton({icon: new QinIcon(QinAsset.FaceRUpChevronPush)});
    private _qinGoPrior = new QinButton({icon: new QinIcon(QinAsset.FaceRLeftChevronPush)});
    private _qinGoNext = new QinButton({icon: new QinIcon(QinAsset.FaceRRightChevronPush)});
    private _qinGoLast = new QinButton({icon: new QinIcon(QinAsset.FaceRDownChevronPush)});

    private _qinMutate = new QinButton({icon: new QinIcon(QinAsset.FacePencil)});
    private _qinConfirm = new QinButton({icon: new QinIcon(QinAsset.FaceConfirm)});
    private _qinCancel = new QinButton({icon: new QinIcon(QinAsset.FaceCancel)});
    private _qinDelete = new QinButton({icon: new QinIcon(QinAsset.FaceTrash)});

    /** Builds controls and wires them to the owning register. */
    public constructor(register: AdRegister) {
        super();
        this._reg = register;
        this.initMenu();
        this.initMode();
        this.initMove();
        this.initMake();
        this.styleAsPaddingBottom(2);
        this.styleAsBorderBottom(2, "#999");
        this.styleAsMarginBottom(2);
    }

    /** Installs the view/focus popup and connects its entries to the register. */
    private initMenu() {
        this._qinMenu.install(this);
        this._qinMenu.styleAsPadding(7);
        this._qinMenu.addActionMain((_) => this._qinPopup.showOnParent(this._qinMenu));
        this._qinMenuViewSingle.addActionMain((_) => {
            this._qinPopup.close();
            this._reg.viewSingle();
        });
        this._qinMenuViewVertical.addActionMain((_) => {
            this._qinPopup.close();
            this._reg.viewVertical();
        });
        this._qinMenuViewHorizontal.addActionMain((_) => {
            this._qinPopup.close();
            this._reg.viewHorizontal();
        });
        this._qinMenuFocusBody.addActionMain((_) => {
            this._qinPopup.close();
            this._reg.focusBody();
        });
        this._qinMenuFocusTable.addActionMain((_) => {
            this._qinPopup.close();
            this._reg.focusTable();
        });
    }

    /** Wires scope/mode controls and updates the mode indicator on transitions. */
    private initMode() {
        this._qinMode.install(this);
        this._qinInsert.addActionMain((_) =>
            this._reg.tryTurnInsert().catch((err) => {
                this._reg.displayError(err, "7c1f5fe5-3d40-442e-ab50-2e25d5f95bd2");
            })
        );
        this._qinSearch.addActionMain((_) =>
            this._reg.tryTurnSearch().catch((err) => {
                this._reg.displayError(err, "8ab985d9-c6d1-4a43-aa94-eb9ea3d35152");
            })
        );
        this._qinNotice.addActionMain((_) =>
            this._reg.tryTurnNotice().catch((err) => {
                this._reg.displayError(err, "4238b3e7-09cb-44f0-a919-5883616428f1");
            })
        );
        this._reg.addListener({
            event: AdRegTurn.TURN_MODE,
            onDid: (turned) => this.setMode((turned as AdRegTurningMode).newMode),
        });
    }

    /** Wires refresh and first/previous/next/last row navigation controls. */
    private initMove() {
        this._qinRefresh.install(this);
        this._qinRefresh.styleAsPadding(7);
        this._qinRefresh.addActionMain((_) => this._reg.tryRefresh());
        this._qinGoFirst.install(this);
        this._qinGoFirst.styleAsPadding(7);
        this._qinGoFirst.addActionMain((_) => this._reg.tryGoFirst());
        this._qinGoPrior.install(this);
        this._qinGoPrior.styleAsPadding(7);
        this._qinGoPrior.addActionMain((_) => this._reg.tryGoPrior());
        this._qinGoNext.install(this);
        this._qinGoNext.styleAsPadding(7);
        this._qinGoNext.addActionMain((_) => this._reg.tryGoNext());
        this._qinGoLast.install(this);
        this._qinGoLast.styleAsPadding(7);
        this._qinGoLast.addActionMain((_) => this._reg.tryGoLast());
    }

    /** Wires edit, confirm, cancel, and delete actions with UI error reporting. */
    private initMake() {
        this._qinMutate.install(this);
        this._qinMutate.styleAsPadding(7);
        this._qinMutate.addActionMain((_) =>
            this._reg
                .tryTurnMutate()
                .catch((err) => this._reg.displayError(err, "4628dcdc-80b3-46c1-b2fa-66e07af59ea7"))
        );
        this._qinConfirm.install(this);
        this._qinConfirm.styleAsPadding(7);
        this._qinConfirm.addActionMain((_) =>
            this._reg
                .tryConfirm()
                .catch((err) => this._reg.displayError(err, "b1943c7f-3be3-40ab-ae26-0182e633c183"))
        );
        this._qinCancel.install(this);
        this._qinCancel.styleAsPadding(7);
        this._qinCancel.addActionMain((_) => this._reg.tryCancel());
        this._qinDelete.install(this);
        this._qinDelete.styleAsPadding(7);
        this._qinDelete.addActionMain((_) =>
            this._reg
                .tryDelete()
                .then((_) => this.qinpel.frame.showInfo(AdApprise.DELETED_REGISTER, "c83bcaa8-dc05-43e0-8420-30b861a8c2aa"))
                .catch((err) => this._reg.displayError(err, "d4278d7f-64fb-497b-952e-fe9aaf4f6733"))
        );
    }

    /**
     * Shows the controls appropriate for the active mode.
     * NOTICE exposes navigation and the mutate action when allowed; edit/search
     * modes expose confirmation and cancellation instead.
     */
    private setMode(mode: AdRegMode) {
        this._qinMode.value = null;
        if (mode) {
            switch (mode) {
                case AdRegMode.INSERT:
                    this._qinMode.value = this._qinInsert.asset;
                    this._qinRefresh.unDisplay();
                    this._qinGoFirst.unDisplay();
                    this._qinGoPrior.unDisplay();
                    this._qinGoNext.unDisplay();
                    this._qinGoLast.unDisplay();
                    this._qinMutate.unDisplay();
                    this._qinConfirm.reDisplay();
                    this._qinCancel.reDisplay();
                    this._qinDelete.unDisplay();
                    break;
                case AdRegMode.SEARCH:
                    this._qinMode.value = this._qinSearch.asset;
                    this._qinRefresh.unDisplay();
                    this._qinGoFirst.unDisplay();
                    this._qinGoPrior.unDisplay();
                    this._qinGoNext.unDisplay();
                    this._qinGoLast.unDisplay();
                    this._qinMutate.unDisplay();
                    this._qinConfirm.reDisplay();
                    this._qinCancel.reDisplay();
                    this._qinDelete.unDisplay();
                    break;
                case AdRegMode.NOTICE:
                    this._qinMode.value = this._qinNotice.asset;
                    this._qinRefresh.reDisplay();
                    this._qinGoFirst.reDisplay();
                    this._qinGoPrior.reDisplay();
                    this._qinGoNext.reDisplay();
                    this._qinGoLast.reDisplay();
                    if (this._reg.hasScope(AdScope.MUTATE)) {
                        this._qinMutate.reDisplay();
                    } else {
                        this._qinMutate.unDisplay();
                    }
                    this._qinConfirm.unDisplay();
                    this._qinCancel.unDisplay();
                    this._qinDelete.unDisplay();
                    break;
                case AdRegMode.MUTATE:
                    this._qinMode.value = this._qinNotice.asset;
                    this._qinRefresh.unDisplay();
                    this._qinGoFirst.unDisplay();
                    this._qinGoPrior.unDisplay();
                    this._qinGoNext.unDisplay();
                    this._qinGoLast.unDisplay();
                    this._qinMutate.unDisplay();
                    this._qinConfirm.reDisplay();
                    this._qinCancel.reDisplay();
                    if (this._reg.hasScope(AdScope.DELETE)) {
                        this._qinDelete.reDisplay();
                    } else {
                        this._qinDelete.unDisplay();
                    }
                    break;
            }
        }
    }

    /** Adds mode choices allowed by scope and synchronizes the initial display. */
    public finish() {
        let canChangeMode = false;
        if (this._reg.hasScope(AdScope.INSERT)) {
            this._qinMode.addIcon(this._qinInsert);
            canChangeMode = true;
        }
        if (this._reg.hasScope(AdScope.SEARCH)) {
            this._qinMode.addIcon(this._qinSearch);
            canChangeMode = true;
        }
        if (this._reg.hasScope(AdScope.NOTICE)) {
            this._qinMode.addIcon(this._qinNotice);
            canChangeMode = true;
        }
        if (!canChangeMode) {
            this._qinMode.unInstall();
        }
        this.setMode(this._reg.regMode);
    }
}
