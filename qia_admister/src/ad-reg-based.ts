import { AdJoined } from "./ad-joined";
import { Filter, Order, Registry } from "qin_soul";

/** Database and query configuration shared by one register implementation. */
export class AdRegBased {
    registry: Registry;
    joinList?: AdJoined[];
    filterList?: Filter[];
    orderList?: Order[];
}
