/**
 * Mutable data-transfer objects for QinSunset requests, responses, and export
 * files. The objects carry values rather than validate or authorize operations;
 * those responsibilities belong to their consumers.
 *
 * <p>Most types implement {@link br.com.pointel.wiz_jarch.data.Data} and expose
 * JSON conversion and structural operations. Fields may be null unless a
 * consumer or an initializer supplies a value. Authentication and execution
 * objects can contain sensitive data and should be handled accordingly.</p>
 */
package br.com.pointel.qin_sunset.swap;
