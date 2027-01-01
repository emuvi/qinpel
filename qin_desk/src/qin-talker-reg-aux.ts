import { AllowReg, Delete, Filter, FilterLikes, FilterSeems, FilterTies, Insert, Join, JoinTies, Linked, Nature, Order, Registry, Select, Strain, TableHead, ToDelete, ToGetID, ToInsert, ToSelect, ToUpdate, Typed, Update, Valued } from "qin_soul";

/**
 * Payload constructors for registry table discovery and structured insert/select/update/delete operations.
 * These helpers primarily normalize positional parameters into the qin_soul request shapes.
 */
export class QinTalkerRegAux {

    /** Constructs a table identity, including optional SQL/catalog/schema and display alias. */
    public newTableHead(catalog: string, schema: string, name: string, alias: string): TableHead {
        return {catalog, schema, name, alias};
    }

    /** Associates a table head with the database base for registry operations. */
    public newRegistry(base: string, tableHead: TableHead): Registry {
        return {base, tableHead};
    }

    /** Builds operation permissions and the registry strain that accompanies a capability result/request. */
    public newAllowReg(registry: Registry, all: boolean, insert: boolean, select: boolean, update: boolean, delety: boolean, strain: Strain): AllowReg {
        return {registry, all, insert, select, update, delete: delety, strain};
    }

    /** Constructs registry string rules controlling restriction, modification, and inclusion. */
    public newStrain(restrict: string, modify: string, include: string): Strain {
        return {restrict, modify, include};
    }

    /** Wraps an insert payload with its target database base. */
    public newToInsert(base: string, insert: Insert): ToInsert {
        return {base, insert};
    }

    /**
     * Builds an insert payload.
     * valuedList supplies column/type/data values and toGetID requests the server to return a selected identifier.
     */
    public newInsert(tableHead: TableHead, valuedList: Array<Valued>, toGetID: ToGetID): Insert {
        return {tableHead, valuedList, toGetID};
    }

    /** Wraps a structured select payload with its target database base. */
    public newToSelect(base: string, select: Select): ToSelect {
        return {base, select};
    }

    /**
     * Builds a structured select with projection fields, joins, filters, ordering, and pagination.
     * offset and limit are forwarded verbatim to the registry engine.
     */
    public newSelect(tableHead: TableHead, fieldList: Array<Typed>, joinList: Array<Join>, filterList: Array<Filter>, orderList: Array<Order>, offset: number, limit: number): Select {
        return {tableHead, fieldList, joinList, filterList, orderList, offset, limit};
    }

    /** Wraps an update payload with its target database base. */
    public newToUpdate(base: string, update: Update): ToUpdate {
        return {base, update};
    }

    /**
     * Builds an update payload containing replacement values, filters, and an execution limit.
     * Filters determine matching rows; limit caps affected-row scope when the server supports it.
     */
    public newUpdate(tableHead: TableHead, valuedList: Array<Valued>, filterList: Array<Filter>, limit: number): Update {
        return {tableHead, valuedList, filterList, limit};
    }

    /** Wraps a delete payload with its target database base. */
    public newToDelete(base: string, delety: Delete): ToDelete {
        return {base, delete: delety};
    }

    /** Builds a delete payload scoped by table and filter list. */
    public newDelete(tableHead: TableHead, filterList: Array<Filter>): Delete {
        return {tableHead, filterList};
    }

    /**
     * Constructs an identifier-return request for inserts.
     * name is the identifier field and filter identifies the inserted row to retrieve.
     */
    public newToGetID(name: string, filter: Valued): ToGetID {
        return {name, filter};
    }

    /**
     * Builds a join payload with table identity, result alias, filters, and join tie semantics.
     * JoinTies carries the join mode/relationship behavior defined by qin_soul.
     */
    public newJoin(tableHead: TableHead, alias: string, filterList: Array<Filter>, ties: JoinTies): Join {
        return {tableHead, alias, filterList, ties};
    }

    /**
     * Builds a filter combining comparison ("seems"), text matching ("likes"), a value,
     * linkage to another field, and filter tie semantics.
     */
    public newFilter(seems: FilterSeems, likes: FilterLikes, valued: Valued, linked: Linked, ties: FilterTies): Filter {
        return {seems, likes, valued, linked, ties};
    }

    /** Associates a linked filter field name with the external field name it is joined upon. */
    public newLinked(name: string, upon: string): Linked {
        return {name, upon};
    }

    /** Constructs an order expression; desc=true requests descending order. */
    public newOrder(name: string, desc: boolean): Order {
        return {name, desc};
    }

    /** Builds a typed value payload preserving its declared data nature and raw data value. */
    public newValued(name: string, type: Nature, data: any): Valued {
        return {name, type, data};
    }

    /** Builds a typed projection field with an optional result alias. */
    public newTyped(name: string, type: Nature, alias: string): Typed {
        return {name, type, alias};
    }

}