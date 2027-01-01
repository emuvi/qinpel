package br.com.pointel.qin_sunset.ords;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.RandomAccessFile;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.Base64;
import org.apache.commons.io.FileUtils;
import org.apache.commons.io.IOUtils;
import org.apache.commons.io.output.ByteArrayOutputStream;

import br.com.pointel.qin_sunset.swap.PathKind;
import br.com.pointel.qin_sunset.swap.PathKindName;
import br.com.pointel.qin_sunset.swap.PathList;
import br.com.pointel.qin_sunset.swap.Transfer;
import br.com.pointel.qin_sunset.swap.Where;
import br.com.pointel.wiz_jarch.data.DataListArray;

/**
 * File and directory operations. Callers are responsible for resolving paths
 * and checking access before invoking these methods.
 */
public class OrdersDir {

    private OrdersDir() {}

    /**
     * Lists immediate directory entries and their kinds.
     *
     * @param path an existing readable directory
     * @return its absolute path and entries
     */
    public static PathList dirList(File path) {
        var list = new DataListArray<PathKindName>();
        for (var inside : path.listFiles()) {
            list.add(new PathKindName(inside.isDirectory() ? PathKind.Folder : PathKind.File, inside.getName()));
        }
        return new PathList(path.getAbsolutePath(), list);
    }

    /**
     * Creates a directory and any missing parents.
     *
     * @param path directory to create
     * @return the absolute directory path
     * @throws IOException if creation fails
     */
    public static Where dirNew(File path) throws IOException {
        Files.createDirectories(path.toPath());
        return new Where(path.getAbsolutePath());
    }

    /**
     * Copies a directory tree.
     *
     * @param origin source directory
     * @param destiny destination directory
     * @return the absolute source and destination paths
     * @throws IOException if copying fails
     */
    public static Transfer dirCopy(File origin, File destiny) throws IOException {
        FileUtils.copyDirectory(origin, destiny);
        return new Transfer(origin.getAbsolutePath(), destiny.getAbsolutePath());
    }

    /**
     * Moves a directory tree.
     *
     * @param origin source directory
     * @param destiny destination directory
     * @return the absolute source and destination paths
     * @throws IOException if moving fails
     */
    public static Transfer dirMove(File origin, File destiny) throws IOException {
        FileUtils.moveDirectory(origin, destiny);
        return new Transfer(origin.getAbsolutePath(), destiny.getAbsolutePath());
    }

    /**
     * Deletes a directory tree.
     *
     * @param path directory to delete
     * @return the absolute directory path
     * @throws IOException if deletion fails
     */
    public static Where dirDel(File path) throws IOException {
        FileUtils.deleteDirectory(path);
        return new Where(path.getAbsolutePath());
    }

    /**
     * Reads a whole file or a byte range, optionally encoding the bytes as Base64.
     * Whole-file text uses UTF-8; range text uses the platform default charset.
     *
     * @param path file to read
     * @param base64 whether to return Base64-encoded bytes
     * @param rangeStart byte offset, or {@code null} for the whole file
     * @param rangeLength maximum bytes to read when an offset is supplied
     * @return the requested content
     * @throws IOException if reading fails
     */
    public static String fileRead(File path, boolean base64, Integer rangeStart,
                    Integer rangeLength) throws IOException {
        if (rangeStart != null) {
            try (var input = new FileInputStream(path);
                var output = new ByteArrayOutputStream();) {
                IOUtils.copyLarge(input, output, rangeStart, rangeLength);
                if (base64) {
                    return Base64.getEncoder().encodeToString(output.toByteArray());
                } else {
                    return new String(output.toByteArray());
                }
            }
        } else {
            if (base64) {
                return Base64.getEncoder().encodeToString(Files.readAllBytes(path.toPath()));
            } else {
                return Files.readString(path.toPath());
            }
        }
    }

    /**
     * Writes text or Base64-decoded bytes, replacing the file if no offset is
     * supplied. At an offset, text is written with {@link RandomAccessFile#writeUTF(String)}.
     *
     * @param path file to write
     * @param base64 whether data is Base64-encoded
     * @param data content to write
     * @param rangeStart byte offset, or {@code null} to replace the file
     * @return the absolute file path
     * @throws IOException if writing fails
     */
    public static Where fileWrite(File path, boolean base64, String data,
                    Integer rangeStart) throws IOException {
        if (rangeStart != null) {
            try (var writer = new RandomAccessFile(path, "rw")) {
                writer.seek(rangeStart);
                if (base64) {
                    writer.write(Base64.getDecoder().decode(data));
                } else {
                    writer.writeUTF(data);
                }
            }
        } else {
            if (base64) {
                FileUtils.writeByteArrayToFile(path, Base64.getDecoder().decode(data),
                                false);
            } else {
                FileUtils.writeStringToFile(path, data, StandardCharsets.UTF_8, false);
            }
        }
        return new Where(path.getAbsolutePath());
    }

    /**
     * Appends UTF-8 text or Base64-decoded bytes.
     *
     * @param path file to append to
     * @param base64 whether data is Base64-encoded
     * @param data content to append
     * @return the absolute file path
     * @throws IOException if writing fails
     */
    public static Where fileAppend(File path, boolean base64, String data)
                    throws IOException {
        if (base64) {
            FileUtils.writeByteArrayToFile(path, Base64.getDecoder().decode(data), true);
        } else {
            FileUtils.writeStringToFile(path, data, StandardCharsets.UTF_8, true);
        }
        return new Where(path.getAbsolutePath());
    }

    /**
     * Copies a file.
     *
     * @param origin source file
     * @param destiny destination file
     * @return the absolute source and destination paths
     * @throws IOException if copying fails
     */
    public static Transfer fileCopy(File origin, File destiny) throws IOException {
        FileUtils.copyFile(origin, destiny);
        return new Transfer(origin.getAbsolutePath(), destiny.getAbsolutePath());
    }

    /**
     * Moves a file.
     *
     * @param origin source file
     * @param destiny destination file
     * @return the absolute source and destination paths
     * @throws IOException if moving fails
     */
    public static Transfer fileMove(File origin, File destiny) throws IOException {
        FileUtils.moveFile(origin, destiny);
        return new Transfer(origin.getAbsolutePath(), destiny.getAbsolutePath());
    }

    /**
     * Deletes a file.
     *
     * @param path file to delete
     * @return the absolute file path
     * @throws IOException if deletion fails
     */
    public static Where fileDel(File path) throws IOException {
        FileUtils.delete(path);
        return new Where(path.getAbsolutePath());
    }

}
