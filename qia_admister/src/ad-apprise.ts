/**
 * Describes a standard register notification and its presentation.
 *
 * Notifications are always available to the status area; `popup` controls
 * whether the same message is also shown in a transient dialog.
 */
export class AdApprised {
    /** Text shown to the user. */
    public message: string;
    /** Whether the notification should be displayed as a popup. */
    public popup: boolean;

    /**
     * Creates a notification, showing it as a popup unless explicitly disabled.
     * @param message User-facing text.
     * @param popup Set to `false` for status-only feedback.
     */
    constructor(message: string, popup?: boolean) {
        this.message = message;
        this.popup = popup ?? true;
    }
}

/**
 * Canonical messages used by register workflows.
 *
 * Keeping these values shared lets CRUD flows use consistent wording and
 * popup behavior when reporting success, cancellation, or empty results.
 */
export class AdApprise {
    /** Indicates that a user declined to discard unsaved edits; status only. */
    public static readonly CANCELED_BY_MUTATIONS = 
            new AdApprised("The user canceled this action to not loose his mutations.", false);

    /** Indicates that a select or refresh returned no rows. */
    public static readonly NO_RESULTS_FOUND = 
            new AdApprised("No results found.", true);

    /** Confirms a successful insert; status only. */
    public static readonly INSERTED_REGISTER = 
            new AdApprised("Inserted one register.", false);

    /** Confirms a successful update; status only. */
    public static readonly UPDATED_REGISTER = 
            new AdApprised("Updated one register.", false);

    /** Confirms a successful delete; shown as a popup. */
    public static readonly DELETED_REGISTER = 
            new AdApprised("Row deleted with success.", true);
}
