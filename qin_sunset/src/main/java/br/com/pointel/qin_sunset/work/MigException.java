package br.com.pointel.qin_sunset.work;

import java.util.ArrayList;
import java.util.List;

import br.com.pointel.qin_sunset.swap.MigErrorRes;

/** Migration failure with HTTP status, structured context, and optional details. */
public class MigException extends Exception {

    private static final long serialVersionUID = 1L;

    public final int httpStatus;
    public final String errorCode;
    public final String base;
    public final String runId;
    public final String failedVersion;
    public final Integer statementOrder;
    public final Boolean dirty;
    public final List<String> details;

    public MigException(int httpStatus, String errorCode, String message) {
        this(httpStatus, errorCode, message, null, null, null, null, null, null, null);
    }

    public MigException(int httpStatus, String errorCode, String message, String base) {
        this(httpStatus, errorCode, message, base, null, null, null, null, null, null);
    }

    public MigException(int httpStatus, String errorCode, String message, String base, List<String> details) {
        this(httpStatus, errorCode, message, base, null, null, null, null, details, null);
    }

    public MigException(
            int httpStatus,
            String errorCode,
            String message,
            String base,
            String runId,
            String failedVersion,
            Integer statementOrder,
            Boolean dirty,
            List<String> details,
            Throwable cause) {
        super(message, cause);
        this.httpStatus = httpStatus;
        this.errorCode = errorCode;
        this.base = base;
        this.runId = runId;
        this.failedVersion = failedVersion;
        this.statementOrder = statementOrder;
        this.dirty = dirty;
        this.details = details != null ? new ArrayList<>(details) : new ArrayList<>();
    }

    /**
     * Creates an error response with an independent copy of the details list.
     *
     * @return structured error response
     */
    public MigErrorRes toErrorRes() {
        var res = new MigErrorRes();
        res.status = this.httpStatus;
        res.errorCode = this.errorCode;
        res.message = this.getMessage();
        res.base = this.base;
        res.runId = this.runId;
        res.failedVersion = this.failedVersion;
        res.statementOrder = this.statementOrder;
        res.dirty = this.dirty;
        res.details = new ArrayList<>(this.details);
        return res;
    }

}
