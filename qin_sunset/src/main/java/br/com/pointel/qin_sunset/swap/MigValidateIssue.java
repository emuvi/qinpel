package br.com.pointel.qin_sunset.swap;

import br.com.pointel.wiz_jarch.data.Data;

/** One migration validation issue, optionally including expected and actual checksums. */
public class MigValidateIssue implements Data {

    public String code;
    public String version;
    public String message;
    public String expectedChecksum;
    public String actualChecksum;

    public MigValidateIssue() {
    }

    public MigValidateIssue(String code, String version, String message, String expectedChecksum, String actualChecksum) {
        this.code = code;
        this.version = version;
        this.message = message;
        this.expectedChecksum = expectedChecksum;
        this.actualChecksum = actualChecksum;
    }

    @Override
    public MigValidateIssue clone() {
        return (MigValidateIssue) this.deepClone();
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

    public static MigValidateIssue fromChars(String chars) {
        return Data.fromChars(chars, MigValidateIssue.class);
    }

}
