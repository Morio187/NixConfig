pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Wayland

// Which panel is open. Only one of launcher/session/control/cheat is open at a time.
Singleton {
    id: root

    property string open: ""   // "", "launcher", "session", "control", "cheat", "tables", "barista", "house", "pad", "dash", "ruler"
    property string page: "main" // control centre page: main, wifi, bt, sound, calendar, orders, grounds, battery, office, wardrobe
    property bool locked: false
    property bool dark: false // the idle policy turned the screen off (modules/lock/Idle.qml): looping decoration rests
    // no key or pointer for two minutes (an idle inhibitor such as a playing video does not hold it off): the cat's twinkles rest, back on the next touch
    readonly property bool still: stillWatch.isIdle
    IdleMonitor {
        id: stillWatch
        timeout: 120
        respectInhibitors: false
    }
    // Double shot: pause the idle lock and screen-off until switched off. Resets on reload, so the safe default returns.
    property bool caffeine: false
    property string sign: ""     // a launcher menu sign to open on, set by a shortcut (Shortcuts.qml)
    property bool peeking: false // a bar bean shows its live thumbnail (the shell's own capture)
    // The Settings window: an ordinary window beside the panels, not one of them.
    property bool settings: false
    property string pane: "wifi"
    // The café club window (modules/club): tins, collection, sets, achievements, themes, profile.
    property bool club: false
    property string clubTab: "tins"
    property var clubOwned: ({}) // OwnedFilter.qml's pick per club tab, for the session only
    // The house guide window (modules/guide): every feature, by section.
    property bool guide: false
    property string guideSection: "start"
    // The cat's place (modules/catplace): the bar cat's corner zoomed up to the whole screen, to play in.
    property bool catPlace: false
    // the bar, its boards and the notifications sit over it (Overlay instead of Top) while its window is up; set by
    // CatPlace.qml, after the window shows, so they land above it
    property bool overPlace: false

    // Table names from the café floor (double-click a brass token), by workspace id; kept across restarts.
    readonly property var names: tableNames.names

    signal lockRequested
    signal closingUp // Reboot or Shut down: every window drains at once (Drain.qml)
    signal themeStep(n: int) // the theme selector moves its pick by n, as ← → do (scripts, testing)
    signal rail(on: bool) // Alt+Tab rail: true on each step, false when Alt is let go
    signal railTouch // the rail swiped in from the left edge in tablet mode: it stays a while and its tickets take taps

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
    // Settings on one of its panes; "" keeps the last one. Opening it puts the panels away.
    function showSettings(p: string): void {
        if (p)
            pane = p;
        settings = true;
        catPlace = false; // a window would open behind its overlay
        close();
    }
    function showClub(t: string): void {
        if (t)
            clubTab = t;
        club = true;
        catPlace = false; // a window would open behind its overlay
        close();
    }
    function showGuide(s: string): void {
        if (s)
            guideSection = s;
        guide = true;
        catPlace = false; // a window would open behind its overlay
        close();
    }
    function lock(): void {
        close();
        lockRequested();
    }
    function nameTable(ws: int, name: string): void {
        const n = Object.assign({}, tableNames.names);
        if (name.trim())
            n[ws] = name.trim();
        else
            delete n[ws];
        tableNames.names = n;
        namesFile.writeAdapter();
    }

    FileView {
        id: namesFile
        path: Vault.kept("tables.json")
        printErrors: false // missing until a table is first named
        adapter: JsonAdapter {
            id: tableNames
            property var names: ({})
        }
    }
}
