import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Hyprland
import qs.theme
// Qualified: the implicit same-folder State loses to QtQuick's State type.
import qs.services as Svc

// Hyprland keybinds call `global caelestia:<name>`; keep those names so binds keep working.
// Under CREMA_DEV=1 the appid is "crema-dev" so a test instance does not steal them.
Scope {
    id: root

    readonly property string appid: Quickshell.env("CREMA_DEV") ? "crema-dev" : "caelestia"
    property bool launcherInterrupted: false

    component Key: GlobalShortcut {
        appid: root.appid
    }

    Key {
        name: "launcher"
        description: "Toggle launcher (on release)"
        onPressed: root.launcherInterrupted = false
        onReleased: {
            if (!root.launcherInterrupted)
                Svc.State.toggle("launcher");
            root.launcherInterrupted = false;
        }
    }
    Key {
        name: "launcherInterrupt"
        description: "Cancel the launcher toggle"
        onPressed: root.launcherInterrupted = true
    }
    Key { name: "session"; description: "Power menu"; onPressed: Svc.State.toggle("session") }
    Key { name: "sidebar"; description: "Control centre"; onPressed: Svc.State.toggle("control") }
    Key { name: "showall"; description: "Control centre"; onPressed: Svc.State.toggle("control") }
    Key { name: "clearNotifs"; description: "Clear notifications"; onPressed: Notifs.clear() }
    Key { name: "lock"; description: "Lock"; onPressed: Svc.State.lock() }
    Key { name: "brightnessUp"; description: "Brightness up"; onPressed: Brightness.adjust(0.05) }
    Key { name: "brightnessDown"; description: "Brightness down"; onPressed: Brightness.adjust(-0.05) }
    Key { name: "mediaToggle"; description: "Play/pause"; onPressed: Players.toggle() }
    Key { name: "mediaNext"; description: "Next track"; onPressed: Players.next() }
    Key { name: "mediaPrev"; description: "Previous track"; onPressed: Players.previous() }
    Key { name: "mediaStop"; description: "Stop"; onPressed: Players.stop() }
    Key { name: "screenshot"; description: "Region screenshot"; onPressed: root.shot() }
    Key { name: "screenshotFreeze"; description: "Region screenshot"; onPressed: root.shot() }

    function shot(): void {
        Quickshell.execDetached(["sh", "-c", "grim -g \"$(slurp)\" - | swappy -f -"]);
    }

    // `qs -p <crema> ipc call crema <fn> [args]` for scripts and testing.
    IpcHandler {
        target: "crema"

        function toggle(name: string): void {
            Svc.State.toggle(name);
        }
        function close(): void {
            Svc.State.close();
        }
        function lock(): void {
            Svc.State.lock();
        }
        function theme(): void {
            Theme.toggle();
        }
        function notify(summary: string, body: string): void {
            Notifs.fake(summary, body, "crema");
        }
    }
}
