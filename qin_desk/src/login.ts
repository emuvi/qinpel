import { Qinpel } from "./qinpel";

// The login page runs inside the Qinpel frame and authenticates through the host runtime.
const qinpel = (window.frameElement as any).qinpel as Qinpel;
qinpel.frame.statusInfo(qinpel.tr("You must inform your user and pass to enter."), "3d1fb739-d098-4057-a5d3-17bba39ab732");
const inputUser = document.getElementById("loginUser") as HTMLInputElement;
const inputPass = document.getElementById("loginPass") as HTMLInputElement;
const buttonEnter = document.getElementById("loginEnter") as HTMLButtonElement;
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
