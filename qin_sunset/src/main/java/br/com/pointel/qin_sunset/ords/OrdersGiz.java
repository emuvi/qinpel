package br.com.pointel.qin_sunset.ords;

import java.io.File;

import br.com.pointel.qin_sunset.core.Authed;
import br.com.pointel.qin_sunset.core.Issued;
import br.com.pointel.qin_sunset.core.IssuedLogger;
import br.com.pointel.qin_sunset.core.IssuedWriter;
import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.core.IssuedWriter.Destiny;
import br.com.pointel.qin_sunset.swap.Execute;
import br.com.pointel.qin_sunset.work.Utils;
import br.com.pointel.wiz_jarch.flow.Pace;

/** Lists and runs Giz scripts. */
public class OrdersGiz {

    private OrdersGiz() {}
    
    /**
     * Lists script paths visible to the user, one per line. Master listings
     * recursively include Giz files with a leading file separator; other
     * listings include existing granted paths as configured.
     *
     * @param wayToRun server runtime
     * @param forAuthed user whose permissions determine visibility
     * @return newline-delimited script paths
     */
    public static String list(WayToRun wayToRun, Authed forAuthed) {
        var gizDir = new File(wayToRun.airWays.setup.serverFolder, "giz");
        if (forAuthed.isMaster()) {
            return Utils.listFilesWithExtension(gizDir, ".giz");
        }
        var result = new StringBuilder();
        for (var access : forAuthed.getAllowList()) {
            if (access.allowGiz != null) {
                if (new File(gizDir, access.allowGiz.path).exists()) {
                    result.append(access.allowGiz.path);
                    result.append("\n");
                }
            }
        }
        return result.toString();
    }

    /**
     * Loads a script and starts it asynchronously. The caller must authorize
     * the requested script before invoking this method.
     *
     * @param forAuthed user context and script cache
     * @param execute script path, arguments, and execution options
     * @return task state capturing output and the eventual result
     * @throws Exception if the script cannot be loaded
     */
    public static Issued run(Authed forAuthed, Execute execute) throws Exception {
        var gizMap = forAuthed.getGizMap();
        var script = gizMap.getScript(execute.name);
        var joinErrs = execute.joinErrs != null ? execute.joinErrs : false;
        var issued = new Issued(joinErrs);
        var logger = new IssuedLogger(issued, execute.logLevel);
        var pace = new Pace(logger);
        issued.setPace(pace);
        new Thread() {
            @Override
            public void run() {
                synchronized (script) {
                    try {
                        var binding = script.getBinding();
                        binding.setVariable("args", execute.argList);
                        try (var out = new IssuedWriter(issued, Destiny.OUT);
                                var err = new IssuedWriter(issued, Destiny.ERR);) {
                            binding.setProperty("out", out);
                            binding.setProperty("err", err);
                            binding.setProperty("pace", pace);
                            var result = script.run();
                                
                            if (result instanceof Integer resultCode) {
                                issued.setResultCode(resultCode);
                            } else {
                                issued.setResultCode(0);
                            }
                        }
                    } catch (Exception e) {
                        issued.addErrLine(e.getMessage());
                        issued.setResultCode(-1);
                    } finally {
                        issued.setDone();
                    }
                }
            };
        }.start();
        return issued;
    }
    
}
