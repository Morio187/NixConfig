import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Wayland
import qs.theme
import qs.services
import qs.services as Svc // bare State would be QtQuick's State type

// The lock screen. Real mode: WlSessionLock + PAM. Preview mode (CREMA_LOCK_PREVIEW=1, and always
// under CREMA_DEV=1): the same content in a normal window with a fake password check ("ok" unlocks),
// so a dev instance can never lock the real session.
Scope {
    id: root

    readonly property bool preview: !!Quickshell.env("CREMA_LOCK_PREVIEW") || !!Quickshell.env("CREMA_DEV")
    property bool previewLocked: false
    property bool unlocking: false   // content is fading out; the lock drops when it ends
    readonly property bool locked: preview ? previewLocked : sessionLock.locked

    function lock(): void {
        if (locked)
            return;
        unlocking = false;
        checker.reset();
        if (preview)
            previewLocked = true;
        else
            sessionLock.locked = true;
    }

    function unlock(): void {
        if (preview)
            previewLocked = false;
        else
            sessionLock.locked = false;
        unlocking = false;
        greet();
    }

    // The first unlock of the day prints a ticket: when the doors opened and how fresh the roast is.
    function greet(): void {
        const now = new Date();
        const today = now.toDateString();
        if (lastOpen.text().trim() === today)
            return;
        lastOpen.setText(today);
        const h = now.getHours();
        const hello = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
        const roast = Shift.roastText === "" ? "" : Shift.roastText + (Shift.stale ? ": time for a fresh roast (rebuild the system)." : ".");
        Notifs.fake(hello, `Doors open at ${Qt.formatTime(now, "hh:mm")}. ${roast}`.trim(), "crema");
    }

    FileView {
        id: lastOpen
        path: Quickshell.statePath("last-open")
        printErrors: false
    }

    onLockedChanged: Svc.State.locked = locked

    Connections {
        target: Svc.State
        function onLockRequested(): void {
            root.lock();
        }
    }

    Auth {
        id: checker // not "auth": LockContent { auth: auth } would bind to itself
        preview: root.preview
        onSucceeded: {
            root.unlocking = true;
            unlockTimer.start();
        }
    }

    // A timer, not an animation callback: nothing can stop the unlock once the password was accepted.
    Timer {
        id: unlockTimer
        interval: Theme.anim.shutter // the shutter rolls up first
        onTriggered: root.unlock()
    }

    Idle {
        dry: root.preview
    }

    WlSessionLock {
        id: sessionLock

        WlSessionLockSurface {
            id: surface
            color: "transparent"

            LockContent {
                anchors.fill: parent
                auth: checker
                screen: surface.screen
                unlocking: root.unlocking
            }
        }
    }

    LazyLoader {
        active: root.preview && root.previewLocked

        FloatingWindow {
            title: "crema lock preview"
            implicitWidth: 1920
            implicitHeight: 1200
            color: "transparent"

            LockContent {
                anchors.fill: parent
                auth: checker
                screen: Quickshell.screens[0]
                unlocking: root.unlocking
            }
        }
    }

    // Capturing the screen the first time can be slow; the lock surface must not be the first request.
    Loader {
        property bool done: false

        active: !root.preview && !done
        asynchronous: true
        onLoaded: done = true
        sourceComponent: ScreencopyView {
            captureSource: Quickshell.screens[0]
        }
    }
}
