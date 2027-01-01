package br.com.pointel.qin_sunset.core;

import java.io.File;
import java.nio.file.Files;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import br.com.pointel.wiz_jarch.data.Data;
import br.com.pointel.wiz_jarch.data.DataListArray;
import br.com.pointel.wiz_jarch.flow.FixBool;
import br.com.pointel.wiz_jarch.flow.FixObject;

/**
 * A server user and its inherited or directly granted access configuration.
 */
public class User implements Data {

    private static Logger log = LoggerFactory.getLogger(User.class);

    public String name;
    public String pass;
    public String home;
    public String lang;
    @FixBool(false)
    public Boolean master;

    @FixObject(value = "[]", type = DataListArray.class)
    public DataListArray<Allow> allowList;
    @FixObject(value = "{}", type = Map.class)
    public Map<String, String> configMap;
    
    public String group;

    public User() {
    }

    public User(String name, String pass, String home, String lang, Boolean master, DataListArray<Allow> allowList, Map<String, String> configMap, String group) {
        this.name = name;
        this.pass = pass;
        this.home = home;
        this.lang = lang;
        this.master = master;
        this.allowList = allowList;
        this.configMap = configMap;
        this.group = group;
    }

    @Override
    public void fixDefaults() {
        if (this.home == null || this.home.isEmpty()) {
            this.home = "dir/" + (this.name != null ? this.name : "user");
        }
        var homeDir = new File(this.home);
        this.home = homeDir.getAbsolutePath();
        try {
            Files.createDirectories(homeDir.toPath());
        } catch (Exception e) {
            log.error("Error creating user home directory on: " + this.home, e);
        }
    }

    @Override
    public User clone() {
        return (User) this.deepClone();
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

    public static User fromChars(String chars) {
        return Data.fromChars(chars, User.class);
    }

}
