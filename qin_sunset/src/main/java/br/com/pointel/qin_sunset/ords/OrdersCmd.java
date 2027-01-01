package br.com.pointel.qin_sunset.ords;

import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.File;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;

import br.com.pointel.qin_sunset.core.Authed;
import br.com.pointel.qin_sunset.core.Issued;
import br.com.pointel.qin_sunset.core.IssuedLogger;
import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.swap.Execute;
import br.com.pointel.qin_sunset.work.Utils;
import br.com.pointel.wiz_jarch.flow.Pace;

/** Lists available commands and starts command processes. */
public class OrdersCmd {

    private OrdersCmd() {}

    /**
     * Lists command names visible to the user, one per line.
     *
     * @param wayToRun server runtime
     * @param forAuthed user whose permissions determine visibility
     * @return newline-delimited command names
     */
    public static String list(WayToRun wayToRun, Authed forAuthed) {
        var cmdsDir = new File(wayToRun.airWays.setup.serverFolder, "cmd");
        if (forAuthed.isMaster()) {
            return Utils.listFolder(cmdsDir, false, true, null);
        }
        var result = new StringBuilder();
        for (var access : forAuthed.getAllowList()) {
            if (access.allowCmd != null) {
                if (new File(cmdsDir, access.allowCmd.name).exists()) {
                    result.append(access.allowCmd.name);
                    result.append("\n");
                }
            }
        }
        return result.toString();
    }

    /**
     * Starts a command and captures its output and result asynchronously.
     * The caller must authorize the command before calling this method.
     *
     * @param wayToRun server runtime
     * @param execution command name, arguments, and execution options
     * @return mutable task state for the started process
     * @throws Exception if the process cannot be started
     */
    public static Issued run(WayToRun wayToRun, Execute execution) throws Exception {
        var joinErrs = execution.joinErrs != null ? execution.joinErrs : false;
        var issued = new Issued(joinErrs);
        var logger = new IssuedLogger(issued, execution.logLevel);
        var pace = new Pace(logger);
        issued.setPace(pace);
        var builder = new ProcessBuilder();
        var cmdsDir = new File(wayToRun.airWays.setup.serverFolder, "cmd");
        var cmdPath = new File(cmdsDir, execution.name);
        builder.command().add(cmdPath.getAbsolutePath());
        if (execution.argList != null) {
            builder.command().addAll(execution.argList);
        }
        builder.redirectErrorStream(false);
        var process = builder.start();
        if (execution.inputList != null) {
            new Thread("Cmd " + execution.name + " Input") {
                @Override
                public void run() {
                    try {
                        var writer = new BufferedWriter(new OutputStreamWriter(process.getOutputStream()));
                        for (var input : execution.inputList) {
                            writer.write(input);
                            writer.newLine();
                            writer.flush();
                        }
                    } catch (Exception e) {
                        issued.addErrLine("Exception on put Input: " + e.getMessage());
                    }
                }
            }.start();
        }
        new Thread("Cmd " + execution.name + " Output") {
            public void run() {
                var reader = new BufferedReader(new InputStreamReader(process.getInputStream()));
                try {
                    String line;
                    while ((line = reader.readLine()) != null) {
                        issued.addOutLine(line);
                    }
                } catch (Exception e) {
                    issued.addErrLine("Exception on get Output: " + e.getMessage());
                }
            }
        }.start();
        new Thread("Cmd " + execution.name + " Error") {
            @Override
            public void run() {
                var reader = new BufferedReader(new InputStreamReader(process.getErrorStream()));
                try {
                    String line;
                    while ((line = reader.readLine()) != null) {
                        issued.addErrLine(line);
                    }
                } catch (Exception e) {
                    issued.addErrLine("Exception on get Error: " + e.getMessage());
                }
            }
        }.start();
        new Thread("Cmd " + execution.name + " Result") {
            @Override
            public void run() {
                try {
                    var resultCode = process.waitFor();
                    issued.setResultCode(resultCode);
                } catch (Exception e) {
                    issued.addErrLine("Exception on get Result Code: " + e.getMessage());
                } finally {
                    issued.setDone();
                }
            }
        }.start();
        return issued;
    }

}
