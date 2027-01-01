import { Filter, JoinTies, TableHead } from "qin_soul";
import { AdModule } from "./ad-tools";

/** Join metadata used to load and filter a related register table. */
export type AdJoined = {
    module: AdModule;
    tableHead?: TableHead;
    alias?: string;
    filterList?: Filter[];
    ties?: JoinTies;
};
