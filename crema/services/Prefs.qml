pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Hyprland

// The back office: crema's own settings, kept in prefs.json in the shell's state folder and edited on
// the control centre's Back office page and in Settings. No file means the defaults below.
Singleton {
    id: root

    readonly property bool sun: a.sun             // latte at sunrise, espresso at sunset; else the hours below
    readonly property int dayFrom: a.dayFrom     // latte from this hour
    readonly property int nightFrom: a.nightFrom // espresso from this hour
    readonly property int lockAfter: a.lockAfter // seconds idle
    readonly property int offAfter: a.offAfter
    readonly property int saverAfter: a.saverAfter // seconds idle before the screensaver, 0: none
    readonly property bool pour: a.pour
    readonly property bool drain: a.drain
    readonly property bool tickets: a.tickets // printed, or they just appear
    readonly property var hidden: a.hidden       // bar chips put away: stale, music, pressure, net, keyboard
    // Hyprland options changed in Settings, { "input.repeat_rate": 40 }: laid over the config at start and
    // after each config reload, since the Lua config in the Nix store cannot be written
    readonly property var hypr: a.hypr
    readonly property string cafeTheme: a.cafeTheme // a café theme bought in the club (theme/Themes.js), "" for the house colours
    readonly property real scale: a.scale // the screen's scale while unfolded (Tablet.qml)
    readonly property bool nightLight: a.nightLight // warmer screen 21:00–07:00 (NightLight.qml)
    readonly property bool sounds: a.sounds // Sounds.qml: off mutes them all
    readonly property bool findMouse: a.findMouse // Ctrl twice rings the pointer (FindMouse.qml)
    readonly property bool still: a.still // less motion: every Theme.anim duration is 0 and the bar's loops rest
    readonly property bool wallRest: a.wallRest // stop the wallpaper engine while on battery (Wall.qml)
    readonly property bool wallTint: a.wallTint // the wallpaper's wash follows dawn, day, dusk and night (WallTint.qml)
    readonly property bool wallGrade: a.wallGrade // the wallpaper leans toward the café theme's colours (WallGrade.qml)
    readonly property real wallGradeStrength: a.wallGradeStrength // 0.5 subtle … 1.5 strong, times the measured need
    readonly property bool screenTime: a.screenTime // count each app's focused time, on this laptop only (ScreenTime.qml)

    readonly property bool sendText: a.sendText // text and links to and from the phone, through the sync (Send.qml)

    function set(key: string, value: var): void {
        a[key] = value;
        Qt.callLater(save); // one write for several changes: back-to-back writes lose all but one
    }
    function save(): void {
        file.writeAdapter();
    }
    function setHypr(path: string, value: var): void {
        set("hypr", Object.assign({}, a.hypr, { [path]: value }));
        Quickshell.execDetached(["hyprctl", "eval", lua({ [path]: value })]);
    }
    function setScale(s: real): void {
        set("scale", s);
        Tablet.apply();
    }
    // Big order (Super+Alt+plus / minus): the next step up or down; the OSD says where it landed, also at the ends
    signal scaleStepped
    function stepScale(up: bool): void {
        const steps = [1, 1.25, 1.5];
        const s = up ? steps.find(x => x > a.scale) : steps.filter(x => x < a.scale).pop();
        if (s !== undefined)
            setScale(s);
        scaleStepped();
    }
    // { "input.touchpad.tap_to_click": false } → hl.config({input={touchpad={tap_to_click=false}}})
    function lua(opts: var): string {
        const tree = {};
        for (const [path, v] of Object.entries(opts)) {
            const keys = path.split(".");
            let t = tree;
            for (const k of keys.slice(0, -1))
                t = t[k] = t[k] ?? {};
            t[keys[keys.length - 1]] = v;
        }
        const out = o => typeof o === "object" ? "{" + Object.entries(o).map(([k, v]) => `${k}=${out(v)}`).join(",") + "}"
            : typeof o === "string" ? JSON.stringify(o) : String(o);
        return `hl.config(${out(tree)})`;
    }
    function applyHypr(): void {
        if (Object.keys(a.hypr).length > 0)
            Quickshell.execDetached(["hyprctl", "eval", lua(a.hypr)]);
        if (a.scale !== 1)
            Tablet.apply();
    }
    Connections {
        target: Hyprland
        function onRawEvent(e: HyprlandEvent): void {
            if (e.name === "configreloaded")
                root.applyHypr();
        }
    }

    function showChip(chip: string, on: bool): void {
        set("hidden", on ? a.hidden.filter(c => c !== chip) : [...a.hidden.filter(c => c !== chip), chip]);
    }

    FileView {
        id: file
        path: Vault.kept("prefs.json")
        printErrors: false
        blockLoading: true // the hours count from the first frame, or the palette flips once at start
        watchChanges: true // crema sync (crema/sync/laptop.mjs) writes the phone's changes in here
        onFileChanged: reload()
        onLoaded: root.applyHypr() // not on completed: that runs before the file is read, with the defaults
        adapter: JsonAdapter {
            id: a
            property bool sun: true
            property int dayFrom: 7
            property int nightFrom: 19
            property int lockAfter: 900
            property int offAfter: 1200
            property int saverAfter: 600
            property bool pour: true
            property bool drain: true
            property bool tickets: true
            property var hidden: []
            property var hypr: ({})
            property real scale: 1
            property bool nightLight: true
            property bool sounds: true
            property bool wallTint: false
            property bool wallGrade: true
            property real wallGradeStrength: 0.75
            property bool wallRest: false
            property bool still: false
            property bool findMouse: true
            property bool screenTime: true
            property string cafeTheme: ""
            property bool sendText: false
        }
    }
}
