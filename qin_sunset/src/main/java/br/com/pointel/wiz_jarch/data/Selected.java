package br.com.pointel.wiz_jarch.data;

import java.sql.ResultSet;
import java.util.List;

import br.com.pointel.wiz_jarch.mage.WizBased;

/**
 * A SELECT descriptor paired with the JDBC result set produced for it.
 */
public class Selected {
    
    /** The select descriptor that produced this result. */
    public final Select select;
    /** The JDBC result set. */
    public final ResultSet resultSet;

    /**
     * Creates a selected-result wrapper.
     *
     * @param select the select descriptor
     * @param resultSet the JDBC result set
     */
    public Selected(Select select, ResultSet resultSet) {
        this.select = select;
        this.resultSet = resultSet;
    }

    /**
     * Reports whether the result set is currently positioned before one or
     * more rows.
     *
     * @return {@code true} if at least one row is available
     * @throws Exception if the JDBC result-set position cannot be read
     */
    public boolean hasResults() throws Exception {
        return this.resultSet != null && this.resultSet.isBeforeFirst();
    }

    /**
     * Maps the next row to the requested class.
     *
     * @param onClass the target class
     * @param <T> the target value type
     * @return the mapped row, or {@code null} if no row remains
     * @throws Exception if the row cannot be read or mapped
     */
    public <T> T mapResult(Class<T> onClass) throws Exception {
        if (resultSet.next()) {
            return WizBased.mapResult(resultSet, select.fieldList, onClass);
        } else {
            return null;
        }
    }

    public <T> List<T> mapResults(Class<T> onClass) throws Exception {
        return WizBased.mapResults(resultSet, select.fieldList, onClass);
    }
    
}
