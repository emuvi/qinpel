import { Filter, Registry } from "qin_soul";

/**
 * Query payload for deleting rows from a registry.
 *
 * The filter list determines which rows are affected; callers should supply
 * the intended identifying filters before passing this payload to the registry.
 */
export type AdDelete = {
    /** Database/base and table being modified. */
    registry: Registry;
    /** Conditions identifying rows to delete. */
    filterList: Filter[];
};
