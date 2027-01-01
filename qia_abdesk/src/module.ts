import { QinPanel } from "qin_case";

/** Base panel for every full-size AbDesk module. */
export class Module extends QinPanel {
    public constructor() {
        super();
        this.styleAsWhole();
    }
}
