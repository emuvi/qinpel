import { QinArms, QinConstants, QinSkin, QinSoul } from "qin_soul";
import { QinDesk, QinDeskSet } from "./qin-desk";
import { QinFrame } from "./qin-frame";
import { QinTalker } from "./qin-talker";
import { Qinpel } from "./qinpel";

import { TranslationsPtBR } from "./dics/pt-BR";

/**
 * Root desktop workspace and host runtime for Qinpel frames.
 *
 * It owns the desktop DOM, open-frame z-order and tracking, authentication
 * state, server/user language resolution, local desktop configuration,
 * translation setup, and the shared QinTalker API client. A QinWindow is not
 * generally application state: it is the host context that QinFrame and
 * Qinpel bind to their iframe lifecycles.
 */
export class QinWindow {
    private _divBody = document.createElement("div");
    private _divMenu = document.createElement("div");
    private _imgMenu = document.createElement("img");
    private _frames: QinFrame[] = [];
    private _framesTopZ = 1;

    private _serverLang = null;
    private _userLang = null;
    private _userToken = null;

    private _talker = new QinTalker(this);

    private _menuFrame: QinFrame = null;

    /**
     * Initializes desktop DOM, launcher menu, scroll behavior, and server
     * language discovery. The workspace is not attached to document.body until
     * putInDocument is called.
     */
    public constructor() {
        this.initBody();
        this.initMenu();
        this.initScroll();
        this.initServerLang();
    }

    private initBody() {
        this._divBody.className = "QinpelWindowBody";
        this._divBody.style.backgroundImage = "url('./assets/background.png')";
        this._divBody.style.backgroundAttachment = "local";
        this._divBody.style.fontWeight = "bold";
        this._divBody.style.fontSize = "12px";
        this._divBody.style.position = "relative";
        this._divBody.style.width = "100%";
        this._divBody.style.height = "100vh";
        this._divBody.style.overflow = "scroll";
        this._divBody.style.touchAction = "none";
    }

    private initMenu() {
        this._divMenu.id = "QinpelMenuID0";
        this._divMenu.style.backgroundColor = "#180027";
        this._divMenu.style.border = "2px solid #180027";
        this._divMenu.style.borderRadius = "4px";
        this._divMenu.style.position = "absolute";
        this._divMenu.style.overflow = "hidden";
        this._divMenu.style.top = "18px";
        this._divMenu.style.left = "18px";
        this._divMenu.style.width = "48px";
        this._divMenu.style.height = "48px";
        this._imgMenu.src = "./assets/qinpel.png";
        this._imgMenu.style.width = "48px";
        this._imgMenu.style.height = "48px";
        this._imgMenu.alt = "Menu";
        this._divMenu.appendChild(this._imgMenu);
        this._divBody.appendChild(this._divMenu);
        QinArms.addActionMain(this._divMenu, (ev) => {
            if (ev.hasShift) {
                document.body.requestFullscreen();
            } else if (this._menuFrame == null || this._menuFrame.wasClosed) {
                this._menuFrame = this.newFrame("Qinpel", "/pub/qin_desk/desk.html");
            } else {
                this._menuFrame.show();
            }
        });
    }

    private initScroll() {
        QinArms.addScroller(this._divBody, {
            onEnd: () => QinSkin.clearSelection()
        });
    }

    private initServerLang() {
        this.talk.utl
            .getLang()
            .then((res) => {
                this._serverLang = res;
                this.loadTranslations();
            })
            .catch((err) => {
                console.log("Could not get the server language. Error: " + err);
            });
    }

    /**
     * Mounts the desktop body and disables text selection. This is normally
     * called once by the root index entry point.
     */
    public putInDocument() {
        document.body.appendChild(this._divBody);
        QinSoul.skin.disableSelection(document.body);
    }

    /** Appends an element directly to the desktop workspace body. */
    public addChild(child: HTMLElement) {
        this._divBody.appendChild(child);
    }

    /** Removes a direct desktop child previously mounted by addChild. */
    public delChild(child: HTMLElement) {
        this._divBody.removeChild(child);
    }

    /** Reports whether the supplied element is contained by the desktop body. */
    public hasChild(child: HTMLElement) {
        return this._divBody.contains(child);
    }

    /**
     * Creates a QinDesk launcher bound to the supplied runtime. The returned
     * instance is not mounted until the caller invokes putInDocBody.
     */
    public newDesk(qinpel: Qinpel, options?: QinDeskSet): QinDesk {
        return new QinDesk(qinpel, options);
    }

    /**
     * Creates and installs an application frame.
     * @param title Display title; duplicate titles receive an automatic suffix.
     * @param appNameOrAddress Application name or absolute `/app`/`/pub` URL.
     */
    public newFrame(title: string, appNameOrAddress: string, options?: any): QinFrame {
        let result = new QinFrame(this, title, appNameOrAddress, options);
        result.install();
        this._frames.push(result);
        return result;
    }

    /**
     * Finds an open frame by display title. Duplicate titles are allowed only
     * as resolved by QinFrame's title handling; this method returns the first
     * matching frame in desktop tracking order.
     */
    public getFrame(withTitle: string): QinFrame {
        for (const frame of this._frames) {
            if (frame.title === withTitle) {
                return frame;
            }
        }
        return null;
    }

    /** Finds a tracked frame by its DOM/frame identifier. */
    public getFrameFromID(fromID: string): QinFrame {
        for (const jobber of this._frames) {
            if (jobber.getFrameID() === fromID) {
                return jobber;
            }
        }
        return null;
    }

    /** Returns a tracked frame's desktop-order index, or -1 when absent. */
    public getFrameIndexFromID(fromID: string): number {
        for (let i = 0; i < this._frames.length; i++) {
            if (this._frames[i].getFrameID() === fromID) {
                return i;
            }
        }
        return -1;
    }

    /** Removes a frame from desktop frame tracking. */
    public delFrame(frame: QinFrame) {
        const index = this._frames.indexOf(frame);
        if (index > -1) {
            this._frames.splice(index, 1);
        }
    }

    /** Reports whether frame is currently tracked as an open desktop frame. */
    public hasFrame(frame: QinFrame) {
        const index = this._frames.indexOf(frame);
        return index > -1;
    }

    /** Raises an element and, for frames, refreshes focus order. */
    public showElement(element: HTMLElement) {
        setTimeout(() => {
            element.style.zIndex = String(++this._framesTopZ);
            if (!QinSoul.skin.isElementVisibleInScroll(element)) {
                element.parentElement.scrollTo(element.offsetLeft, element.offsetTop);
            }
            if (element.id.indexOf("QinpelFrameID") === 0) {
                const index = this.getFrameIndexFromID(element.id);
                if (index > 0) {
                    const jobber = this._frames[index];
                    this._frames.splice(index, 1);
                    this._frames.unshift(jobber);
                }
            }
        }, 360);
    }

    /**
     * Scrolls to the launcher and raises it above open frames. The z-index
     * increase is intentionally deferred to showElement's 360 ms lifecycle.
     */
    public showMenu() {
        this._divBody.scrollTo(0, 0);
        this.showElement(this._divMenu);
    }

    /** Returns the desktop body's current client width. */
    public getBodyWidth() {
        return this._divBody.clientWidth;
    }

    /** Returns the desktop body's current client height. */
    public getBodyHeight() {
        return this._divBody.clientHeight;
    }

    /** Reports whether a login token is present in the runtime. */
    public hasToken() {
        return !!this._userToken;
    }

    /** Reports whether the current session needs to authenticate. */
    public async needToEnter(): Promise<boolean> {
        return new Promise<boolean>((resolve) => {
            this.talk.utl
                .isLogged()
                .then((res) => {
                    resolve(!res);
                })
                .catch((_) => {
                    resolve(true);
                });
        });
    }

    /**
     * Builds Axios configuration with Qinpel authentication and language
     * headers. It mutates the supplied headers object, adding Qinpel-Token and
     * Accept-Language values even when no token or explicit headers exist.
     */
    public getAxiosConfig(headers: any) {
        if (!headers) {
            headers = {};
        }
        headers["Qinpel-Token"] = this._userToken;
        headers["Accept-Language"] = this.getLang();
        let configs = {
            headers,
        };
        return configs;
    }

    /** Persists a desktop setting in localStorage. */
    public saveConfig(key: string, value: string) {
        window.localStorage.setItem(key, value);
    }

    /** Reads a desktop setting, optionally returning a default. */
    public loadConfig(key: string, orDefault?: string): string {
        return window.localStorage.getItem(key) || orDefault;
    }

    /** Shared API talker bound to this QinWindow and used by all frames. */
    public get talk(): QinTalker {
        return this._talker;
    }

    /** Authenticates and stores the resulting language and token. */
    public tryEnter(name: string, pass: string): Promise<string> {
        return new Promise((resolve, reject) => {
            this.talk.utl
                .tryEnter({ name, pass })
                .then((res) => {
                    this._userLang = res.lang;
                    this._userToken = res.token;
                    this.loadTranslations();
                    resolve(this._userLang);
                })
                .catch((err) => reject(err));
        });
    }

    /**
     * Resolves the active language in priority order: authenticated user
     * preference, server preference, then navigator.language. This function is
     * also used by Axios and translation setup.
     */
    public getLang(): string {
        if (this._userLang) {
            return this._userLang;
        } else if (this._serverLang) {
            return this._serverLang;
        } else {
            return navigator.language;
        }
    }

    /**
     * Loads the packaged dictionary for the resolved language. Currently
     * Portuguese (pt-BR) is explicitly mapped; other languages rely on no-op
     * QinSoul defaults.
     */
    public loadTranslations() {
        const lang = this.getLang();
        if (lang == QinConstants.LANG_PT_BR) {
            QinSoul.head.loadDictionary(TranslationsPtBR);
        }
    }

    /**
     * Clears in-memory user language/token state and removes Qinpel language
     * and authentication cookies. It does not unmount the desktop or close
     * frames; callers should treat this as session invalidation only.
     */
    public exit() {
        this._userLang = "";
        this._userToken = "";
        QinSoul.head.delCookie("Qinpel-Lang");
        QinSoul.head.delCookie("Qinpel-Token");
    }
}
