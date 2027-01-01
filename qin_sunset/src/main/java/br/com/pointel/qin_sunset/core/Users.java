package br.com.pointel.qin_sunset.core;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import br.com.pointel.wiz_jarch.data.Data;
import br.com.pointel.wiz_jarch.data.DataListArray;

public class Users extends DataListArray<User> {

    private static Logger log = LoggerFactory.getLogger(Users.class);

    @Override
    public void fixDefaults() {
        var hasRoot = false;
        for (var user : this) {
            if (user == null) {
                continue;
            }
            user.fixDefaults();
            if ("root".equals(user.name)) {
                hasRoot = true;
            }
        }
        if (!hasRoot) {
            var root = new User();
            root.name = "root";
            root.pass = "14e32f44d229cdb580e90db646f87d78062b79d4";
            root.master = true;
            try {
                root.fixNulls();
            } catch (Exception e) {
                log.error("Error on fixing root user", e);
            }
            this.add(root);
        }
        this.removeIf(user -> user == null || user.name == null || user.name.isEmpty());
    }

    @Override
    public boolean equals(Object that) {
        return this.deepEquals(that);
    }

    @Override
    public int hashCode() {
        return this.deepHash();
    }

    @Override
    public String toString() {
        return this.toChars();
    }

    public static Users fromChars(String chars) {
        return Data.fromChars(chars, Users.class);
    }

}
