package br.com.pointel.qin_sunset.work;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;

/** Normalizes migration SQL and splits it into executable statements. */
public final class MigSqlSplitter {

    private MigSqlSplitter() {
    }

    /**
     * Normalizes CRLF and CR line endings to LF.
     *
     * @param sql SQL text, possibly null
     * @return normalized text, or an empty string for null
     */
    public static String normalizeSql(String sql) {
        if (sql == null) {
            return "";
        }
        return sql.replace("\r\n", "\n").replace('\r', '\n');
    }

    /**
     * Computes the SHA-256 checksum of normalized UTF-8 text.
     *
     * @param text text to checksum, possibly null
     * @return lowercase hexadecimal checksum
     * @throws IllegalStateException if SHA-256 is unavailable
     */
    public static String sha256(String text) {
        try {
            var digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(normalizeSql(text).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm not available", e);
        }
    }

    /**
     * Splits on semicolons outside recognized comments, quotes, and
     * PostgreSQL dollar-quoted blocks. Comment-only fragments are omitted;
     * retained statements are trimmed and exclude their terminating semicolon.
     *
     * @param sql SQL text, possibly null
     * @return statements in input order
     */
    public static List<String> split(String sql) {
        var result = new ArrayList<String>();
        if (sql == null || sql.isEmpty()) {
            return result;
        }
        var norm = normalizeSql(sql);
        var len = norm.length();
        var current = new StringBuilder();
        var hasCode = false;

        int i = 0;
        while (i < len) {
            char ch = norm.charAt(i);
            char next = (i + 1 < len) ? norm.charAt(i + 1) : '\0';

            if (ch == '-' && next == '-') {
                int end = norm.indexOf('\n', i + 2);
                if (end < 0) {
                    current.append(norm, i, len);
                    i = len;
                } else {
                    current.append(norm, i, end + 1);
                    i = end + 1;
                }
                continue;
            }

            if (ch == '/' && next == '*') {
                int end = norm.indexOf("*/", i + 2);
                if (end < 0) {
                    current.append(norm, i, len);
                    i = len;
                } else {
                    current.append(norm, i, end + 2);
                    i = end + 2;
                }
                continue;
            }

            if (ch == '\'') {
                hasCode = true;
                current.append(ch);
                i++;
                while (i < len) {
                    char c = norm.charAt(i);
                    current.append(c);
                    i++;
                    if (c == '\'') {
                        if (i < len && norm.charAt(i) == '\'') {
                            current.append('\'');
                            i++;
                        } else {
                            break;
                        }
                    }
                }
                continue;
            }

            if (ch == '"' || ch == '`') {
                char quote = ch;
                hasCode = true;
                current.append(quote);
                i++;
                while (i < len) {
                    char c = norm.charAt(i);
                    current.append(c);
                    i++;
                    if (c == quote) {
                        if (i < len && norm.charAt(i) == quote) {
                            current.append(quote);
                            i++;
                        } else {
                            break;
                        }
                    }
                }
                continue;
            }

            if (ch == '$') {
                String tag = matchDollarTag(norm, i);
                if (tag != null) {
                    hasCode = true;
                    current.append(tag);
                    int startAfterTag = i + tag.length();
                    int closePos = norm.indexOf(tag, startAfterTag);
                    if (closePos < 0) {
                        current.append(norm, startAfterTag, len);
                        i = len;
                    } else {
                        int afterClose = closePos + tag.length();
                        current.append(norm, startAfterTag, afterClose);
                        i = afterClose;
                    }
                    continue;
                }
            }

            if (ch == ';') {
                if (hasCode) {
                    String trimmed = current.toString().trim();
                    if (!trimmed.isEmpty()) {
                        result.add(trimmed);
                    }
                }
                current.setLength(0);
                hasCode = false;
                i++;
                continue;
            }

            current.append(ch);
            if (!Character.isWhitespace(ch)) {
                hasCode = true;
            }
            i++;
        }

        if (hasCode) {
            String trimmed = current.toString().trim();
            if (!trimmed.isEmpty()) {
                result.add(trimmed);
            }
        }

        return result;
    }

    private static String matchDollarTag(String sql, int start) {
        int len = sql.length();
        if (start + 1 >= len) {
            return null;
        }
        char second = sql.charAt(start + 1);
        if (second == '$') {
            return "$$";
        }
        if (!(Character.isLetter(second) || second == '_')) {
            return null;
        }
        int pos = start + 2;
        while (pos < len) {
            char c = sql.charAt(pos);
            if (c == '$') {
                return sql.substring(start, pos + 1);
            }
            if (!(Character.isLetterOrDigit(c) || c == '_')) {
                return null;
            }
            pos++;
        }
        return null;
    }

}
