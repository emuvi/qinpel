package br.com.pointel.wiz_jarch.data;

import java.sql.Connection;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;
import org.apache.commons.dbcp2.BasicDataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import br.com.pointel.wiz_jarch.mage.WizString;

/**
 * Pool and connection manager for the databases described by a {@link Bases}
 * collection.
 */
public class Storage {

    private static final Logger log = LoggerFactory.getLogger(Storage.class);

    private final Map<String, BasicDataSource> stores;
    private final Bases bases;

    public Storage(Bases bases) {
        this.stores = new HashMap<>();
        this.bases = bases;
    }

    public Connection getLink(String ofBaseName) throws Exception {
        var dataSource = getSource(ofBaseName);
        return dataSource.getConnection();
    }

    public EOrm getEOrm(String onBaseName) throws Exception {
        BasicDataSource dataSource;
        Class<? extends EOrm> eOrmClass;
        synchronized (this.bases) {
            dataSource = getSource(onBaseName);
            var dataWay = this.bases.getFromName(onBaseName);
            if (dataWay == null) {
                throw new Exception("Base " + onBaseName + " not found");
            }
            eOrmClass = dataWay.getEOrmClass();
            if (eOrmClass == null) {
                throw new Exception("ORM class not found for base " + onBaseName);
            }
        }
        var link = dataSource.getConnection();
        link.setAutoCommit(true);
        return eOrmClass.getConstructor(Connection.class).newInstance(link);
    }

    public ESql getESql(String onBaseName) throws Exception {
        var dataSource = getSource(onBaseName);
        var link = dataSource.getConnection();
        link.setAutoCommit(true);
        return new ESql(link);
    }

    private BasicDataSource getSource(String onBaseName) throws Exception {
        synchronized (this.bases) {
            if (this.stores.containsKey(onBaseName)) {
                return this.stores.get(onBaseName);
            }
            var dataWay = this.bases.getFromName(onBaseName);
            if (dataWay == null) {
                throw new Exception("Base " + onBaseName + " not found");
            }
            return this.newSourceOnStore(dataWay);
        }
    }

    private BasicDataSource newSourceOnStore(BasedWays dataWays) throws Exception {
        if (dataWays == null) {
            throw new Exception("DataWays cannot be null.");
        }
        var name = dataWays.getName();
        if (WizString.isEmpty(name)) {
            throw new Exception("DataWays name cannot be empty.");
        }
        var url = dataWays.getUrl();
        if (WizString.isEmpty(url)) {
            throw new Exception("DataWays URL cannot be empty.");
        }
        if (dataWays.dataJdbc == null && dataWays.dataLink == null) {
            throw new Exception("Either dataJdbc or dataLink must be provided in DataWays.");
        }
        if (dataWays.dataJdbc != null && dataWays.dataLink != null) {
            throw new Exception("Only one of dataJdbc or dataLink should be provided in DataWays.");
        }
        var newSource = new BasicDataSource();
        newSource.setUrl(url);
        var user = dataWays.getUser();
        if (!WizString.isEmpty(user)) {
            newSource.setUsername(user);
        }
        var pass = dataWays.getPass();
        if (!WizString.isEmpty(pass)) {
            newSource.setPassword(pass);
        }
        newSource.setMinIdle(dataWays.poolMinIdle != null ? dataWays.poolMinIdle : 1);
        newSource.setMaxIdle(dataWays.poolMaxIdle != null ? dataWays.poolMaxIdle : 5);
        newSource.setMaxTotal(dataWays.poolMaxTotal != null ? dataWays.poolMaxTotal : 10);
        this.stores.put(name, newSource);
        return newSource;
    }

    public void closeSource(String ofBaseName) {
        if (ofBaseName == null) {
            return;
        }
        BasicDataSource removed;
        synchronized (this.bases) {
            removed = this.stores.remove(ofBaseName);
        }
        if (removed != null) {
            try {
                removed.close();
            } catch (Exception e) {
                log.warn("Could not close data source for base '{}'.", ofBaseName, e);
            }
        }
    }

    public void closeAll() {
        ArrayList<Map.Entry<String, BasicDataSource>> entries;
        synchronized (this.bases) {
            entries = new ArrayList<>(this.stores.entrySet());
            this.stores.clear();
        }
        for (var entry : entries) {
            try {
                entry.getValue().close();
            } catch (Exception e) {
                log.warn("Could not close data source for base '{}'.", entry.getKey(), e);
            }
        }
    }

}
