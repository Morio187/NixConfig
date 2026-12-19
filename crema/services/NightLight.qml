pragma Singleton

import QtQuick
import Quickshell

// Night light: gammastep with assets/gammastep.ini, warm from 21:00 to 07:00. Crema starts it (not Hyprland)
// so the Back office toggle can stop it; stopping gammastep puts the colours back. Off in dev copies.
Singleton {
    id: root

    readonly property string pattern: "(^|/)gammastep( |$)"

    function set(on: bool): void {
        Prefs.set("nightLight", on);
        apply();
    }
    function apply(): void {
        if (Quickshell.env("CREMA_DEV"))
            return;
        // one gammastep only: a reload or a second start finds the running one. Matched on the command line,
        // since Nix's wrapper names the process .gammastep-wrap
        if (Prefs.nightLight)
            Quickshell.execDetached(["sh", "-c", 'pgrep -f "$2" >/dev/null || exec gammastep -c "$1"', "sh", Quickshell.shellPath("assets/gammastep.ini"), root.pattern]);
        else
            Quickshell.execDetached(["pkill", "-f", root.pattern]);
    }
    Component.onCompleted: apply()
}
