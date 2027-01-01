package br.com.pointel.wiz_jarch.data;

/**
 * Result of a DELETE operation.
 */
public class Deleted {

    /** The delete descriptor that was executed. */
    public final Delete delete;
    /** The affected-row count, or an implementation-specific negative value. */
    public final int count;

    /**
     * Creates a delete result.
     *
     * @param delete the delete descriptor
     * @param count the affected-row count
     */
    public Deleted(Delete delete, int count) {
        this.delete = delete;
        this.count = count;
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
