import { Filter, Registry, Valued } from "qin_soul";

/** Parameters for updating matching register rows. */
export type AdUpdate = {
    registry: Registry;
    valuedList: Valued[];
    filterList?: Filter[];
    limit?: number;
};
