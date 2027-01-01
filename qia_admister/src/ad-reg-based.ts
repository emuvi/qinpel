import { AdJoined } from "./ad-joined";
import { Filter, Order, Registry } from "qin_soul";

/**
 * Database and default-query configuration for an `AdRegister`.
 *
 * The base registry identifies the primary table; joins, filters, and ordering
 * are reused by the loader when it builds searches and refresh queries.
 */
export class AdRegBased {
    /** Database/base and primary table used for CRUD operations. */
    registry: Registry;
    /** Related tables included in selects. */
    joinList?: AdJoined[];
    /** Additional conditions always applied to register selects. */
    filterList?: Filter[];
    /** Default ordering for register selects. */
    orderList?: Order[];
}
