import QtQuick
import Quickshell
import Quickshell.Wayland
import Quickshell.Hyprland
import qs.services
import qs.services as Svc // bare State would be QtQuick's State type

// Idle policy: lock after 10 minutes, screen off after 15, never suspend.
// Both timers respect inhibitors (a playing video keeps the screen alive).
// CREMA_IDLE_LOCK / CREMA_IDLE_OFF override the seconds for testing; dry runs never touch the screen.
Scope {
    id: root

    required property bool dry

    readonly property int lockAfter: parseInt(Quickshell.env("CREMA_IDLE_LOCK") ?? "") || 600
    readonly property int offAfter: parseInt(Quickshell.env("CREMA_IDLE_OFF") ?? "") || 900

    // Hyprland's Lua config takes Lua dispatchers; dpms actions are enable / disable.
    function screen(on: bool): void {
        if (dry)
            console.log("crema idle: screen", on ? "on" : "off", "(dry run, not sent)");
        else
            Hyprland.dispatch(`hl.dsp.dpms({ action = "${on ? "enable" : "disable"}" })`);
    }

    IdleMonitor {
        timeout: root.lockAfter
        respectInhibitors: true
        onIsIdleChanged: {
            if (isIdle && !Svc.State.locked)
                Svc.State.lock();
        }
    }

    IdleMonitor {
        timeout: root.offAfter
        respectInhibitors: true
        onIsIdleChanged: root.screen(!isIdle)
    }
}
