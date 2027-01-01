import { Filter, Registry, Valued } from "qin_soul";

/**
 * Query payload for updating matching rows in a registry.
 *
 * `valuedList` contains the columns to change; `filterList` identifies the
 * target rows, and `limit` can constrain the number of affected rows.
 */
export type AdUpdate = {
    /** Database/base and table being modified. */
    registry: Registry;
    /** New values to write to the selected rows. */
    valuedList: Valued[];
    /** Conditions identifying rows to update. */
    filterList?: Filter[];
    /** Optional cap on the number of affected rows. */
    limit?: number;
};
