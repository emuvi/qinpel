import { Filter, Order, Registry, Typed } from "qin_soul";
import { AdJoined } from "./ad-joined";

/**
 * Query payload for selecting register rows.
 *
 * Optional joins, filters, and ordering are combined by the register loader;
 * `offset` and `limit` control paging at the registry layer.
 */
export type AdSelect = {
    /** Database/base and primary table to query. */
    registry: Registry;
    /** Requested fields, including their types and aliases. */
    fieldList?: Typed[];
    /** Related tables to include in the query. */
    joinList?: AdJoined[];
    /** Conditions restricting the returned rows. */
    filterList?: Filter[];
    /** Sort order for returned rows. */
    orderList?: Order[];
    /** Number of rows to skip before returning results. */
    offset?: number;
    /** Maximum number of rows to return. */
    limit?: number;
};
