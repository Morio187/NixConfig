pragma Singleton

import QtQuick
import CremaWin

// Stand-in for the Quickshell calls crema's shared QML makes. On Windows, windows/theme/apply.ps1 restyles
// the system (run by Auto Dark Mode or the latte/espresso switch), so Theme.qml's commands do nothing here.
QtObject {
    function env(name: string): var {
        return undefined;
    }
    // the Wi-Fi page's "Network settings…" opens Windows' own; the polaroid's swappy is Paint
    function execDetached(command: var): void {
        if (command[0] === "nm-connection-editor")
            Sys.open("ms-settings:network-wifi");
        else if (command[0] === "swappy")
            Capture.edit(command[2]);
    }
    // crema-win's icons are image://icon/ URLs already (apps.py); anything else has none, so the glyph shows
    function iconPath(icon: string, check: bool): string {
        return (icon ?? "").startsWith("image://") ? icon : "";
    }
    function statePath(name: string): string {
        return Apps.statePath(name);
    }
}
