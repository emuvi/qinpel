package br.com.pointel.wiz_jarch.data;

/**
 * Result of an INSERT operation.
 */
public class Inserted {

    /** The insert descriptor that was executed. */
    public final Insert insert;
    /** The affected-row count, or an implementation-specific negative value. */
    public final int count;
    /** The generated identifier, when available. */
    public final String id;

    /**
     * Creates an insert result.
     *
     * @param insert the insert descriptor
     * @param count the affected-row count
     * @param id the generated identifier
     */
    public Inserted(Insert insert, int count, String id) {
        this.insert = insert;
        this.count = count;
        this.id = id;
    }

    /**
     * Reports whether the JDBC implementation returned a valid affected-row
     * count.
     *
     * @return {@code true} for a non-negative count
     */
    public boolean hadEffect() {
        return this.count >= 0;
    }

}
