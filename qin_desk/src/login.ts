import { Qinpel } from "./qinpel";

/**
 * Runtime bridge inherited from the containing Qinpel frame. Login performs
 * authentication through the host QinWindow rather than creating independent
 * desktop or token state.
 */
const qinpel = (window.frameElement as any).qinpel as Qinpel;
qinpel.frame.statusInfo(qinpel.tr("You must inform your user and pass to enter."), "3d1fb739-d098-4057-a5d3-17bba39ab732");
/** User-name input bound to the login form. */
const inputUser = document.getElementById("loginUser") as HTMLInputElement;
/** Password input bound to the login form. */
const inputPass = document.getElementById("loginPass") as HTMLInputElement;
/** Submit control that starts the login request. */
const buttonEnter = document.getElementById("loginEnter") as HTMLButtonElement;
/**
 * Binds the login action to the form control. On success the host stores the
 * returned token/language and navigates this frame back to the desk; failures
 * are reported in the frame status UI and include the server error details.
 */
qinpel.ours.soul.arms.addActionsMain([buttonEnter], (_) => {
    const user = inputUser.value;
    const pass = inputPass.value;
    qinpel.window
        .tryEnter(user, pass)
        .then((_) => {
            qinpel.frame.statusInfo(qinpel.tr("Successfully entry with user ") + user, "e84f7a4e-4731-49d4-9b2f-caffb7051085");
            qinpel.frame.navigate("./desk.html");
        })
        .catch((err) => qinpel.frame.showAlert(qinpel.tr("Problem on enter:") + "\n" + 
                qinpel.ours.soul.head.getErrorMessage(err, "7044ff42-4e36-4e25-853a-f52c716dcce4")));
});
