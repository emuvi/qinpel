import { QinLabel, QinPanel } from "qin_case";

/**
 * Minimal root panel used by the scaffold application.
 *
 * Applications can use this class as a starting point and replace the label
 * with their own Qinpel UI components.
 */
export class Scaffold extends QinPanel {
    /**
     * Creates the scaffold panel and adds its initial label.
     */
    public constructor() {
        super();
        this.addChild(new QinLabel("Scaffold"));
    }
}

// Mount the application in the document body so the public entry page can run it.
new Scaffold().putAsBody();
