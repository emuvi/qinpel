package br.com.pointel.qin_sunset.ords;

import br.com.pointel.qin_sunset.core.Authed;
import br.com.pointel.qin_sunset.core.Issued;
import br.com.pointel.qin_sunset.core.WayToRun;
import br.com.pointel.qin_sunset.swap.IssuedAnswer;
import br.com.pointel.qin_sunset.swap.IssuedQuestion;

/** Resolves configuration values and selects issued-task status fields. */
public class OrdersUtl {

    private OrdersUtl() {}

    /**
     * Resolves a setting from the user/group first and then server configuration.
     *
     * @param wayToRun server runtime
     * @param authed user context, or {@code null}
     * @param name setting name
     * @return the matching value, or an empty string if none exists
     */
    public static String askConfig(WayToRun wayToRun, Authed authed, String name) {
        String result = null;
        if (authed != null) {
            result = authed.getConfig(name);
        }
        if (result == null) {
            result = wayToRun.airWays.setup.configMap.get(name);
        }
        if (result == null) {
            result = "";
        }
        return result;
    }

    /**
     * Copies the fields requested by a question from an issued task.
     * Fields not requested remain {@code null}.
     *
     * @param issued task state
     * @param question requested fields and output ranges
     * @return selected task state
     */
    public static IssuedAnswer askIssued(Issued issued, IssuedQuestion question) {
        var answer = new IssuedAnswer();
        if (question.askIsDone != null && question.askIsDone) {
            answer.isDone = issued.isDone();
        }
        if (question.askResultCode != null && question.askResultCode) {
            answer.resultCode = issued.getResultCode();
        }
        if (question.askFinishedAt != null && question.askFinishedAt) {
            answer.finishedAt = issued.getFinishedAt();
        }
        if (question.askCreatedAt != null && question.askCreatedAt) {
            answer.createdAt = issued.getCreatedAt();
        }
        if (question.askHasOut != null && question.askHasOut) {
            answer.hasOut = issued.hasOut();
        }
        if (question.askOutLines != null && question.askOutLines) {
            answer.outLines = issued.getOutLines();
        }
        if (question.askOutLinesFrom != null && question.askOutLinesFrom > -1) {
            answer.outLinesFrom = issued.getOutLinesFrom(question.askOutLinesFrom,
                            question.askOutLinesUntil);
        }
        if (question.askOutLinesSize != null && question.askOutLinesSize) {
            answer.outLinesSize = issued.getOutLinesSize();
        }
        if (question.askHasErr != null && question.askHasErr) {
            answer.hasErr = issued.hasErr();
        }
        if (question.askErrLines != null && question.askErrLines) {
            answer.errLines = issued.getErrLines();
        }
        if (question.askErrLinesFrom != null && question.askErrLinesFrom > -1) {
            answer.errLinesFrom = issued.getErrLinesFrom(question.askErrLinesFrom,
                            question.askErrLinesUntil);
        }
        if (question.askErrLinesSize != null && question.askErrLinesSize) {
            answer.errLinesSize = issued.getErrLinesSize();
        }
        return answer;
    }

}
