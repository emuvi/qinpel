import { Registry, ToGetID, Valued } from "qin_soul";

/** Parameters for inserting one register and optionally retrieving its generated key. */
export type AdInsert = {
    registry: Registry;
    valuedList: Valued[];
    toGetID: ToGetID;
};
