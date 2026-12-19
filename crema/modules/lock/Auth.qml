import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Services.Pam
import qs.services as Svc

// Password buffer and the check behind it, shared by every lock surface.
// Preview mode swaps PAM for a fake check: "ok" unlocks, "err" and "max" show those errors,
// anything else is a wrong password.
Scope {
    id: root

    required property bool preview

    // idle | checking | failed | success
    property string state: "idle"
    property string buffer: ""
    property int failedCount: 0       // beans still shown (in cherry) after a failed try
    property int failSerial: 0        // bumps on every failure so the UI can shake
    property string message: ""
    property string pamNote: ""       // last error line PAM itself printed
    property bool capsLock: false
    property bool useSystem: false    // fell back to the system "passwd" PAM service

    readonly property int count: state === "failed" ? failedCount : buffer.length

    signal succeeded

    function reset(): void {
        buffer = "";
        message = "";
        state = "idle";
        failedCount = 0;
        useSystem = false;
        caps.running = true;
    }

    function handleKey(event: var): void {
        if (state === "checking" || state === "success")
            return;
        const ctrl = event.modifiers & Qt.ControlModifier;
        const k = event.key;
        if (k === Qt.Key_Enter || k === Qt.Key_Return)
            return submit();
        if (k === Qt.Key_CapsLock) {
            capsLock = !capsLock;
            return;
        }
        if (k === Qt.Key_Escape || (ctrl && (k === Qt.Key_U || k === Qt.Key_Backspace)))
            buffer = "";
        else if (k === Qt.Key_Backspace)
            buffer = buffer.slice(0, -1);
        else if (event.text.length > 0 && /^[^\x00-\x1F\x7F-\x9F]+$/.test(event.text)) {
            buffer += event.text;
            // A letter that is upper case without Shift (or lower with it) means Caps Lock is on.
            const t = event.text;
            if (t.length === 1 && t.toLowerCase() !== t.toUpperCase())
                capsLock = (t === t.toUpperCase()) !== !!(event.modifiers & Qt.ShiftModifier);
        } else
            return;
        message = "";
        if (state === "failed")
            state = "idle";
    }

    function submit(): void {
        if (buffer.length === 0 && !face.loaded)
            return fail("Type your password, then press Enter.");
        message = "";
        pamNote = "";
        state = "checking";
        watchdog.restart();
        if (preview)
            fakeTimer.restart();
        else if (!pam.start())
            finish(PamResult.Error);
    }

    function fail(text: string): void {
        failedCount = buffer.length;
        buffer = "";
        message = text + (capsLock ? " Caps Lock is on." : "");
        state = "failed";
        failSerial++;
        Svc.Sounds.play("error");
        settle.restart();
    }

    function finish(res: int): void {
        if (state !== "checking")
            return;
        watchdog.stop();
        if (res === PamResult.Success) {
            buffer = "";
            state = "success";
            succeeded();
            return;
        }
        // The bundled PAM stack broke (not a wrong password): try the system "passwd" service once.
        if (res === PamResult.Error && !useSystem && !preview) {
            useSystem = true;
            if (pam.start())
                return;
        }
        const note = pamNote ? "\n" + pamNote : "";
        if (res === PamResult.Error)
            fail("Couldn't check the password. Try again." + note);
        else if (res === PamResult.MaxTries)
            fail("Too many wrong attempts. Wait a few seconds, then try again." + note);
        else
            fail("Wrong password. Try again." + note);
    }

    // Beans stay cherry briefly after a failure, then the field is empty again.
    Timer {
        id: settle
        interval: 700
        onTriggered: if (root.state === "failed")
            root.state = "idle"
    }

    // A hung PAM conversation must not leave the lock without a working input.
    Timer {
        id: watchdog
        interval: 10000
        onTriggered: {
            pam.abort();
            root.useSystem = true;   // the retry in finish() is skipped for a timeout
            root.finish(PamResult.Error);
        }
    }

    Timer {
        id: fakeTimer
        interval: 450
        onTriggered: root.finish(root.buffer === "ok" ? PamResult.Success : root.buffer === "err" ? PamResult.Error : root.buffer === "max" ? PamResult.MaxTries : PamResult.Failed)
    }

    // Face unlock: once NixOS writes /etc/pam.d/crema-lock (howdy, then the password), the lock uses it, and
    // Enter with no password just looks at the IR camera.
    FileView {
        id: face
        path: "/etc/pam.d/crema-lock"
        printErrors: false
    }

    PamContext {
        id: pam

        config: root.useSystem ? "passwd" : "crema-lock"
        configDirectory: root.useSystem || face.loaded ? "/etc/pam.d" : Quickshell.shellPath("modules/lock/pam.d")

        onResponseRequiredChanged: if (responseRequired)
            respond(root.buffer)
        onMessageChanged: if (messageIsError && message)
            root.pamNote = message.trim()
        onCompleted: res => root.finish(res)
        onError: err => {
            console.warn("crema lock: PAM error", PamError.toString(err));
            root.finish(PamResult.Error);
        }
    }

    // Initial Caps Lock state; afterwards it is tracked from the keys typed.
    Process {
        id: caps
        command: ["hyprctl", "-j", "devices"]
        stdout: StdioCollector {
            onStreamFinished: {
                try {
                    const kb = JSON.parse(text).keyboards.find(k => k.main);
                    if (kb)
                        root.capsLock = !!kb.capsLock;
                } catch (e) {}
            }
        }
    }
}
