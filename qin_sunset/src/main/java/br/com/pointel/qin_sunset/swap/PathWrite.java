package br.com.pointel.qin_sunset.swap;

import com.google.gson.Gson;

import br.com.pointel.wiz_jarch.data.Data;

/**
 * File-write or append request with text or Base64 data. For writes, an
 * optional byte offset selects a positional write; offset text writes use
 * {@link java.io.RandomAccessFile#writeUTF(String)}. Appends ignore the offset.
 */
public class PathWrite implements Data {

    /** File path to write. */
    public String path;
    /** Whether data is Base64-encoded. */
    public Boolean base64;
    /** Text or Base64-encoded content. */
    public String data;
    /** Zero-based write offset, or null to replace the file; ignored for appends. */
    public Integer rangeStart;

    public PathWrite() {
    }

    public PathWrite(String path, Boolean base64, String data, Integer rangeStart) {
        this.path = path;
        this.base64 = base64;
        this.data = data;
        this.rangeStart = rangeStart;
    }

    @Override
    public PathWrite clone() {
        return (PathWrite) this.deepClone();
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

    public static PathWrite fromChars(String chars) {
        return Data.fromChars(chars, PathWrite.class);
    }
    
}
