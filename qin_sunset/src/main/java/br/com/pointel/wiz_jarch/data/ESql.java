package br.com.pointel.wiz_jarch.data;

import java.io.Closeable;
import java.io.IOException;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

import br.com.pointel.wiz_jarch.mage.WizBased;

/**
 * Small JDBC convenience wrapper for transactions and parameterized SQL.
 */
public class ESql implements Closeable {

    private final Connection link;

    public ESql(Connection link) {
        this.link = link;
    }

    public Connection getLink() {
        return link;
    }

    public void begin() throws Exception {
        this.link.setAutoCommit(false);
    }

    public void commit() throws Exception {
        this.link.commit();
        this.link.setAutoCommit(true);
    }

    public void rollback() throws Exception {
        this.link.rollback();
        this.link.setAutoCommit(true);
    }

    public boolean execute(String sql, Object... params) throws Exception {
        if (params != null && params.length > 0) {
            try (var statement = this.link.prepareStatement(sql)) {
                WizBased.setParams(statement, params);
                return statement.execute();
            }
        } else {
            try (var statement = this.link.createStatement()) {
                return statement.execute(sql);
            }
        }
    }

    public int update(String sql, Object... params) throws Exception {
        if (params != null && params.length > 0) {
            try (var statement = this.link.prepareStatement(sql)) {
                WizBased.setParams(statement, params);
                return statement.executeUpdate();
            }
        } else {
            try (var statement = this.link.createStatement()) {
                return statement.executeUpdate(sql);
            }
        }
    }

    public List<List<Object>> select(String sql, Object... params) throws Exception {
        if (params != null && params.length > 0) {
            try (var statement = this.link.prepareStatement(sql)) {
                WizBased.setParams(statement, params);
                try (var rst = statement.executeQuery()) {
                    return readRows(rst);
                }
            }
        }
        try (var statement = this.link.createStatement();
                var rst = statement.executeQuery(sql)) {
            return readRows(rst);
        }
    }

    private List<List<Object>> readRows(ResultSet rst) throws SQLException {
        List<List<Object>> result = new ArrayList<>();
        var count = rst.getMetaData().getColumnCount();
        while (rst.next()) {
            List<Object> line = new ArrayList<>();
            for (int i = 1; i <= count; i++) {
                line.add(rst.getObject(i));
            }
            result.add(line);
        }
        return result;
    }

    public List<Object> selectRow(String sql, Object... params) throws Exception {
        if (params != null && params.length > 0) {
            try (var statement = this.link.prepareStatement(sql)) {
                WizBased.setParams(statement, params);
                try (var rst = statement.executeQuery()) {
                    return readRow(rst);
                }
            }
        }
        try (var statement = this.link.createStatement();
                var rst = statement.executeQuery(sql)) {
            return readRow(rst);
        }
    }

    private List<Object> readRow(ResultSet rst) throws SQLException {
        List<Object> result = new ArrayList<>();
        var count = rst.getMetaData().getColumnCount();
        if (rst.next()) {
            for (int i = 1; i <= count; i++) {
                result.add(rst.getObject(i));
            }
        }
        return result;
    }

    public Object selectOne(String sql, Object... params) throws Exception {
        if (params != null && params.length > 0) {
            try (var statement = this.link.prepareStatement(sql)) {
                WizBased.setParams(statement, params);
                try (var rst = statement.executeQuery()) {
                    return readOne(rst);
                }
            }
        }
        try (var statement = this.link.createStatement();
                var rst = statement.executeQuery(sql)) {
            return readOne(rst);
        }
    }

    private Object readOne(ResultSet rst) throws SQLException {
        if (rst.next()) {
            return rst.getObject(1);
        }
        return null;
    }

    @Override
    public void close() throws IOException {
        try {
            this.link.close();
        } catch (SQLException e) {
            throw new IOException(e);
        }
    }

}
