pragma Singleton

import QtQuick
import Quickshell

// Which panel is open. Only one of launcher/session/control/cheat is open at a time.
Singleton {
    id: root

    property string open: ""   // "", "launcher", "session", "control", "cheat", "tables", "barista"
    property string page: "main" // control centre page: main, wifi, bt, sound, calendar, orders, grounds
    property bool locked: false
    // Double shot: pause the idle lock and screen-off until switched off. Resets on reload, so the safe default returns.
    property bool caffeine: false
    property bool peeking: false // a bar bean shows its live thumbnail (the shell's own capture)

    signal lockRequested
    signal rail(on: bool) // Alt+Tab rail: true on each step, false when Alt is let go

    function toggle(name: string): void {
        open = open === name ? "" : name;
    }
    // Open a panel on one of its pages; asking again for the page that is showing closes it.
    function show(name: string, pg: string): void {
        if (open === name && page === pg) {
            close();
            return;
        }
        page = pg;
        open = name;
    }
    function close(): void {
        open = "";
    }
    function lock(): void {
        close();
        lockRequested();
    }
}
