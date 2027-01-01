import { Registry, ToGetID, Valued } from "qin_soul";

/**
 * Query payload for inserting a register row.
 *
 * The registry call uses `toGetID` to obtain the generated key when the key
 * value is not already present in `valuedList`.
 */
export type AdInsert = {
    /** Database/base and destination table. */
    registry: Registry;
    /** Column values to write for the new row. */
    valuedList: Valued[];
    /** Instructions for identifying and returning the inserted row's key. */
    toGetID: ToGetID;
};
