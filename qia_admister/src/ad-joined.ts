import { Filter, JoinTies, TableHead } from "qin_soul";
import { AdModule } from "./ad-tools";

/**
 * Describes a related table included in register selects.
 *
 * A join may override its module's table metadata, provide a query alias and
 * filters, and choose join ties. When omitted, the register call layer uses
 * the module table and a left join.
 */
export type AdJoined = {
    /** Module supplying the related table's default metadata. */
    module: AdModule;
    /** Optional explicit table metadata; defaults to `module.tableHead`. */
    tableHead?: TableHead;
    /** SQL/query alias for the joined table and its fields. */
    alias?: string;
    /** Conditions applied to the joined table. */
    filterList?: Filter[];
    /** Join kind; defaults to a left join when the query is built. */
    ties?: JoinTies;
};
