package br.com.pointel.qin_sunset.work;

import java.io.Closeable;
import java.io.File;
import java.io.IOException;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Collections;

import br.com.pointel.wiz_jarch.mage.WizArray;

/** Shared helpers for tokens, directory listings, paths, and content types. */
public class Utils {
    /**
     * Creates a random UUID string.
     *
     * @return token string
     */
    public static String newRandomToken() {
        return java.util.UUID.randomUUID().toString();
    }

    /**
     * Lists selected immediate children in sorted order, one name per line.
     *
     * @param onDir readable directory; a missing directory yields an empty result
     * @param listDir whether to include directories
     * @param listFile whether to include non-directory entries
     * @param endsWith optional case-sensitive name suffix
     * @return newline-delimited names
     */
    public static String listFolder(File onDir, boolean listDir, boolean listFile, String endsWith) {
        var list = new ArrayList<String>();
        if (onDir.exists()) {
            for (var inside : onDir.listFiles()) {
                var shouldList = false;
                if (listDir && inside.isDirectory()) {
                    shouldList = true;
                }
                if (listFile && !inside.isDirectory()) {
                    shouldList = true;
                }
                if (shouldList && endsWith != null) {
                    shouldList = inside.getName().endsWith(endsWith);
                }
                if (shouldList) {
                    list.add(inside.getName());
                }
            }
        }
        Collections.sort(list);
        var result = new StringBuilder();
        for (var inside : list) {
            result.append(inside);
            result.append("\n");
        }
        return result.toString();
    }

    /**
     * Recursively lists matching files, ignoring extension case. Each result
     * starts with the platform file separator and ends with a newline.
     *
     * @param onDir readable root directory
     * @param extension filename suffix to match
     * @return newline-delimited paths relative to the root
     */
    public static String listFilesWithExtension(File onDir, String extension) {
        var result = new StringBuilder();
        listFilesWithExtension(result, onDir.getAbsolutePath().length(), onDir, extension
                        .toLowerCase());
        return result.toString();
    }

    private static void listFilesWithExtension(StringBuilder making, int rootSize,
                    File onDir, String extension) {
        if (onDir.exists()) {
            for (var inside : onDir.listFiles()) {
                if (!inside.isDirectory()) {
                    if (inside.getName().toLowerCase().endsWith(extension)) {
                        making.append(inside.getAbsolutePath().substring(rootSize));
                        making.append("\n");
                    }
                }
            }
            for (var inside : onDir.listFiles()) {
                if (inside.isDirectory()) {
                    listFilesWithExtension(making, rootSize, new File(onDir, inside
                                    .getName()), extension);
                }
            }
        }
    }

    /**
     * Resolves a path against a parent without normalizing or enforcing containment.
     *
     * @param path path to resolve
     * @param parentIfRelative parent used for relative paths
     * @return resolved file
     */
    public static File resolveFile(String path, String parentIfRelative) {
        var parent = Paths.get(parentIfRelative);
        var child = Paths.get(path);
        var result = parent.resolve(child);
        return result.toFile();
    }

    /**
     * Closes a nullable resource, ignoring {@link IOException}s.
     *
     * @param resource resource to close, or null
     */
    public static void close(Closeable resource) {
        if (resource != null) {
            try {
                resource.close();
            } catch (IOException ignore) {
            }
        }
    }

    private static final String[] TEXT_EXTENSIONS = new String[] {"txt", "htm", "html", "css", "log"};
    private static final String[] IMAGE_EXTENSIONS = new String[] {"jpg", "jpeg", "gif", "png", "ico", "bmp", "svg"};
    private static final String[] AUDIO_EXTENSIONS = new String[] {"mp3", "ogg", "wav", "midi", "mid"};
    private static final String[] VIDEO_EXTENSIONS = new String[] {"mp4", "ogv", "avi", "mpg", "webm", "flv", "mov"};

    /**
     * Derives a content type from a case-sensitive filename extension.
     *
     * @param fileName filename to inspect
     * @return derived content type, or {@code application/octet-stream} without an extension
     */
    public static String getMimeType(String fileName) {
        var dot = fileName.lastIndexOf(".");
        if (dot == -1) {
            return "application/octet-stream";
        }
        var extension = fileName.substring(dot + 1);
        if (extension.equals("js")) {
            return "text/javascript";
        }
        if (WizArray.has(extension, Utils.TEXT_EXTENSIONS)) {
            return "text/" + extension;
        }
        if (WizArray.has(extension, Utils.IMAGE_EXTENSIONS)) {
            return "image/" + extension;
        }

        if (WizArray.has(extension, Utils.AUDIO_EXTENSIONS)) {
            return "audio/" + extension;
        }

        if (WizArray.has(extension, Utils.VIDEO_EXTENSIONS)) {
            return "video/" + extension;
        }
        return "application/" + extension;
    }
}
