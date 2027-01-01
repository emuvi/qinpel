package br.com.pointel.qin_sunset.ords;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import org.apache.commons.io.IOUtils;

import br.com.pointel.qin_sunset.core.Authed;
import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.work.Utils;
import jakarta.servlet.http.HttpServletResponse;

/** Operations for listing applications and sending an application file. */
public class OrdersApp {

    private OrdersApp() {}

    /**
     * Writes an existing application file to the response.
     *
     * @param file file to send
     * @param resp response to populate
     * @throws IOException if the file or response cannot be read or written
     */
    public static void send(File file, HttpServletResponse resp) throws IOException {
        resp.setContentType(Utils.getMimeType(file.getName()));
        resp.setContentLength((int) file.length());
        try (var input = new FileInputStream(file)) {
            IOUtils.copy(input, resp.getOutputStream());
        }
    }

    /**
     * Lists application names visible to the user, one per line.
     *
     * @param wayToRun server runtime
     * @param forAuthed user whose permissions determine visibility
     * @return newline-delimited application names
     */
    public static String list(WayToRun wayToRun, Authed forAuthed) {
        var appsDir = new File(wayToRun.airWays.setup.serverFolder, "app");
        if (forAuthed.isMaster()) {
            return Utils.listFolder(appsDir, true, false, null);
        }
        var result = new StringBuilder();
        for (var access : forAuthed.getAllowList()) {
            if (access.allowApp != null) {
                if (new File(appsDir, access.allowApp.name).exists()) {
                    result.append(access.allowApp.name);
                    result.append("\n");
                }
            }
        }
        return result.toString();
    }

}
