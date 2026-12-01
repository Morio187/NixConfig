pragma Singleton

import QtQuick
import Quickshell

// Which panel is open. Only one of launcher/session/control is open at a time.
Singleton {
    id: root

    property string open: ""   // "", "launcher", "session", "control"
    property bool locked: false

    signal lockRequested

    function toggle(name: string): void {
        open = open === name ? "" : name;
    }
    function close(): void {
        open = "";
    }
    function lock(): void {
        close();
        lockRequested();
    }
}
