package br.com.pointel.qin_sunset.work;

import br.com.pointel.qin_sunset.swap.BasErrorRes;

/** Base-operation failure carrying an HTTP status, error code, and optional base. */
public class BasException extends Exception {

    private static final long serialVersionUID = 1L;

    public final int httpStatus;
    public final String errorCode;
    public final String base;

    public BasException(int httpStatus, String errorCode, String message) {
        this(httpStatus, errorCode, message, null, null);
    }

    public BasException(int httpStatus, String errorCode, String message, String base) {
        this(httpStatus, errorCode, message, base, null);
    }

    public BasException(int httpStatus, String errorCode, String message, String base, Throwable cause) {
        super(message, cause);
        this.httpStatus = httpStatus;
        this.errorCode = errorCode;
        this.base = base;
    }

    /**
     * Converts this failure to its response representation.
     *
     * @return error response with the status, code, message, and base
     */
    public BasErrorRes toErrorRes() {
        return new BasErrorRes(this.httpStatus, this.errorCode, this.getMessage(), this.base);
    }

}
