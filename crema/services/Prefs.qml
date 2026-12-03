pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io

// The back office: crema's own settings, kept in prefs.json in the shell's state folder and edited on
// the control centre's Back office page. No file means the defaults below.
Singleton {
    id: root

    readonly property bool sun: a.sun             // latte at sunrise, espresso at sunset; else the hours below
    readonly property int dayFrom: a.dayFrom     // latte from this hour
    readonly property int nightFrom: a.nightFrom // espresso from this hour
    readonly property int lockAfter: a.lockAfter // seconds idle
    readonly property int offAfter: a.offAfter
    readonly property bool pour: a.pour
    readonly property bool drain: a.drain
    readonly property bool tickets: a.tickets // printed, or they just appear
    readonly property var hidden: a.hidden       // bar chips put away: stale, music, pressure, net, keyboard

    function set(key: string, value: var): void {
        a[key] = value;
        Qt.callLater(save); // one write for several changes: back-to-back writes lose all but one
    }
    function save(): void {
        file.writeAdapter();
    }
    function showChip(chip: string, on: bool): void {
        set("hidden", on ? a.hidden.filter(c => c !== chip) : [...a.hidden.filter(c => c !== chip), chip]);
    }

    FileView {
        id: file
        path: Quickshell.statePath("prefs.json")
        printErrors: false
        blockLoading: true // the hours count from the first frame, or the palette flips once at start
        adapter: JsonAdapter {
            id: a
            property bool sun: true
            property int dayFrom: 7
            property int nightFrom: 19
            property int lockAfter: 600
            property int offAfter: 900
            property bool pour: true
            property bool drain: true
            property bool tickets: true
            property var hidden: []
        }
    }
}
