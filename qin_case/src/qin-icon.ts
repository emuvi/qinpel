import { QinDimension, QinGrandeur, QinSkin } from "qin_soul";
import { QinAsset, getUrlOfAsset, getAssetOfUrl } from "./qin-assets";
import { QinBase } from "./qin-base";

/** Component that renders a Qindesk asset image. */
export class QinIcon extends QinBase {
    /**
     * Creates an image component for a QinAsset.
     * @param asset Asset to resolve into an image URL.
     * @param size QinDimension or grandeur used to size the image.
     * @param isQindred Optional name prefix used to derive the component ID.
     */
    public constructor(asset: QinAsset, size: QinDimension | QinGrandeur = QinGrandeur.SMALL, isQindred?: string) {
        super((isQindred ? isQindred + "_" : "") + "icon", document.createElement("img"));
        this.castedQine().src = getUrlOfAsset(asset);
        this.styleAsSize(size);
    }

    /** Returns the underlying HTMLImageElement. */
    public override castedQine(): HTMLImageElement {
        return this.qinedHTML as HTMLImageElement;
    }

    /** Gets the asset resolved from the image URL. */
    public get asset(): QinAsset {
        return getAssetOfUrl(this.castedQine().src);
    }

    /** Replaces the displayed asset by resolving a new image URL. */
    public set asset(asset: QinAsset) {
        this.castedQine().src = getUrlOfAsset(asset);
    }

    /** Gets the rendered image dimensions through QinSkin. */
    public get dimension(): QinDimension {
        return QinSkin.getDimension(this.qinedHTML);
    }

    /** Applies CSS declarations and returns this instance for fluent chaining. */
    public override styled(styles: Partial<CSSStyleDeclaration>): QinIcon {
        super.styled(styles);
        return this;
    }
}
