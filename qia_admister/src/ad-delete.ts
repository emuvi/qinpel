import { Filter, Registry } from "qin_soul";

/** Parameters for deleting matching register rows. */
export type AdDelete = {
    registry: Registry;
    filterList: Filter[];
};
