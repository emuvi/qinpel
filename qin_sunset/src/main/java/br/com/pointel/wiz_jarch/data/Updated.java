package br.com.pointel.wiz_jarch.data;

/**
 * Result of an UPDATE operation.
 */
public class Updated {

    /** The update descriptor that was executed. */
    public final Update update;
    /** The affected-row count, or an implementation-specific negative value. */
    public final int count;

    /**
     * Creates an update result.
     *
     * @param update the update descriptor
     * @param count the affected-row count
     */
    public Updated(Update update, int count) {
        this.update = update;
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
