import { Filter, Order, Registry, Typed } from "qin_soul";
import { AdJoined } from "./ad-joined";

/** Parameters for querying one or more register rows. */
export type AdSelect = {
    registry: Registry;
    fieldList?: Typed[];
    joinList?: AdJoined[];
    filterList?: Filter[];
    orderList?: Order[];
    offset?: number;
    limit?: number;
};
