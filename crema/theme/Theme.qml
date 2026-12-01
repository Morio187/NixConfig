pragma Singleton

import QtQuick
import Quickshell
import qs.services

// Palettes, type and motion for crema. Latte by day (07-19), espresso by night.
Singleton {
    id: root

    // ---- day / night ----
    readonly property bool scheduleDark: Time.hours < 7 || Time.hours >= 19
    property bool dark: scheduleDark
    // A manual toggle holds until the schedule next flips.
    onScheduleDarkChanged: dark = scheduleDark
    onDarkChanged: applyScheme()

    function toggle(): void {
        dark = !dark;
    }

    // Keep GTK/Qt/terminal colours in step through the caelestia CLI.
    // CREMA_DEV=1 skips it so test instances do not restyle the session.
    function applyScheme(): void {
        if (Quickshell.env("CREMA_DEV"))
            return;
        Quickshell.execDetached(["/run/current-system/sw/bin/caelestia", "scheme", "set", "-n", "coffee",
            "-f", dark ? "espresso" : "latte", "-m", dark ? "dark" : "light"]);
    }

    Component.onCompleted: applyScheme()

    // ---- colour ----
    readonly property QtObject latte: QtObject {
        readonly property color glass: "#c8f2e8da"       // milk foam, 78%
        readonly property color glassStrong: "#ebf2e8da" // popups that hold text blocks
        readonly property color surface: "#f2e8da"
        readonly property color raised: "#e6d8c4"
        readonly property color sunken: "#d8c7af"
        readonly property color ink: "#3a271a"
        readonly property color inkSoft: "#5e4632"
        readonly property color inkFaint: "#735c43"
        readonly property color accent: "#784620"        // roast brown
        readonly property color accentInk: "#f6efe4"
        readonly property color accentSoft: "#dcbd98"
        readonly property color liquid: "#9a6433"        // coffee body
        readonly property color foam: "#f7efe3"          // crema line on top of the liquid
        readonly property color brass: "#9cb08a55"
        readonly property color cherry: "#a1221a"
        readonly property color sage: "#445b20"
        readonly property color shadow: "#38000000"
    }
    readonly property QtObject espresso: QtObject {
        readonly property color glass: "#b81c1410"
        readonly property color glassStrong: "#e61c1410"
        readonly property color surface: "#1c1410"
        readonly property color raised: "#30231b"
        readonly property color sunken: "#140e0a"
        readonly property color ink: "#ebdfcc"
        readonly property color inkSoft: "#cdb9a0"
        readonly property color inkFaint: "#9a8068"
        readonly property color accent: "#d9a877"        // crema
        readonly property color accentInk: "#2a1a0e"
        readonly property color accentSoft: "#5a3a1c"
        readonly property color liquid: "#7a4a24"
        readonly property color foam: "#e8cfa8"
        readonly property color brass: "#73c9a26b"
        readonly property color cherry: "#e8796b"
        readonly property color sage: "#a8bf7e"
        readonly property color shadow: "#66000000"
    }
    readonly property QtObject c: dark ? espresso : latte

    // ---- type ----
    readonly property string display: "Besley"     // numerals, clock, headings
    readonly property string ui: "Literata"        // labels and body
    readonly property string symbols: "Material Symbols Rounded"

    readonly property QtObject size: QtObject {
        readonly property int small: 11
        readonly property int body: 13
        readonly property int label: 14
        readonly property int title: 17
        readonly property int large: 24
        readonly property int huge: 44
        readonly property int clock: 112
    }

    // ---- shape ----
    readonly property int radius: 6
    readonly property int radiusSmall: 4
    readonly property int border: 1
    readonly property int gap: 8
    readonly property int pad: 12
    readonly property int barHeight: 38

    // ---- motion: fast, exponential ease-out, never delays input ----
    readonly property QtObject anim: QtObject {
        readonly property int tap: 70      // press / hover feedback
        readonly property int fast: 120
        readonly property int normal: 200  // panel open, matches Hyprland windows
        readonly property int slow: 280    // the longest anything may take
        readonly property list<real> curve: [0.23, 1, 0.32, 1, 1, 1]       // easeOutQuint
        readonly property list<real> exit: [0.5, 0, 0.75, 0, 1, 1]          // quick accelerate out
        readonly property list<real> overshoot: [0.34, 1.56, 0.64, 1, 1, 1] // small settle past target
        // Named exception (DESIGN.md, Motion): a ticket feeding out of the printer in slow motion, five line feeds.
        readonly property int printTime: 4200
        readonly property int printerSlide: 600 // the printer sliding in, and back out to tear the ticket off
        readonly property list<real> feed: [0.03, 0.14, 0.1, 0.2, 0.2, 0.2, 0.23, 0.34, 0.3, 0.4, 0.4, 0.4,
            0.43, 0.54, 0.5, 0.6, 0.6, 0.6, 0.63, 0.74, 0.7, 0.8, 0.8, 0.8, 0.83, 0.94, 0.9, 1, 1, 1]
    }
}
