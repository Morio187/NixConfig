pragma Singleton

import QtQuick
import Quickshell
import qs.services
import "Themes.js" as Themes

// Palettes, type and motion for crema. Latte by day, espresso by night: from Berlin's sunrise to sunset, or the back office's hours.
Singleton {
    id: root

    // ---- day / night ----
    readonly property string today: Time.now.toDateString()
    property var sun: sunTimes(Time.now) // [sunrise, sunset] in minutes after midnight, worked out once a day
    onTodayChanged: sun = sunTimes(Time.now)
    readonly property bool scheduleDark: Prefs.sun ? Time.hours * 60 + Time.minutes < sun[0] || Time.hours * 60 + Time.minutes >= sun[1]
                                                   : Time.hours < Prefs.dayFrom || Time.hours >= Prefs.nightFrom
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
        applyCursor();
    }
    // The cursor follows too (./cursors-crema): Hyprland's own now, GTK's through dconf (gsettings is not on PATH).
    // A café theme with its own world cursor (crema-blocks-latte, ...) wears it; every other theme gets the house one back.
    readonly property string cursorSet: (world.cursor ? `crema-${world.cursor}-` : "crema-") + (dark ? "espresso" : "latte")
    onCursorSetChanged: if (preview === null) applyCursor() // not on every card the selector passes over
    function applyCursor(): void {
        if (Quickshell.env("CREMA_DEV"))
            return;
        Quickshell.execDetached(["hyprctl", "setcursor", cursorSet, Quickshell.env("XCURSOR_SIZE") ?? "24"]);
        Quickshell.execDetached(["dconf", "write", "/org/gnome/desktop/interface/cursor-theme", `'${cursorSet}'`]);
    }

    Component.onCompleted: applyScheme()

    // The sunrise equation (Wikipedia) for Berlin, in local time. Within 2 min of published times.
    function sunTimes(day: date): var {
        const r = Math.PI / 180, lat = 52.52, lon = 13.405;
        const noon = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12);
        const n = Math.round(noon.getTime() / 86400000 + 2440587.5 - 2451545 + 0.0008);
        const j = n - lon / 360;
        const m = (357.5291 + 0.98560028 * j) % 360;
        const c = 1.9148 * Math.sin(m * r) + 0.02 * Math.sin(2 * m * r) + 0.0003 * Math.sin(3 * m * r);
        const l = (m + c + 180 + 102.9372) % 360;
        const transit = 2451545 + j + 0.0053 * Math.sin(m * r) - 0.0069 * Math.sin(2 * l * r);
        const dec = Math.asin(Math.sin(l * r) * Math.sin(23.4397 * r));
        const w = Math.acos((Math.sin(-0.833 * r) - Math.sin(lat * r) * Math.sin(dec)) / (Math.cos(lat * r) * Math.cos(dec))) / r;
        const local = jd => {
            const d = new Date((jd - 2440587.5) * 86400000);
            return d.getHours() * 60 + d.getMinutes();
        };
        return [local(transit - w / 360), local(transit + w / 360)];
    }
    function clockOf(min: int): string {
        return String(Math.floor(min / 60)).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0");
    }

    // ---- seasonal blend: the accent shifts a little each month, always inside the roast browns ----
    readonly property int month: Time.now.getMonth() // 0 = January
    readonly property var blend: blends[month]
    readonly property var blends: [
        { name: "House roast", latte: "#784620", espresso: "#d9a877" },
        { name: "Mocha", latte: "#6a3e28", espresso: "#d09c80" },
        { name: "Hazelnut", latte: "#6e4a26", espresso: "#d2ac80" },
        { name: "Honey", latte: "#7a5216", espresso: "#dcb468" },
        { name: "Vanilla", latte: "#74522e", espresso: "#dcb88e" },
        { name: "Cold brew", latte: "#5c4434", espresso: "#c9ac94" },
        { name: "Caramel", latte: "#80501c", espresso: "#e0ae6c" },
        { name: "Peach", latte: "#86462a", espresso: "#e8a682" },
        { name: "Maple", latte: "#7e4818", espresso: "#dca468" },
        { name: "Pumpkin spice", latte: "#8a4214", espresso: "#e89c5c" },
        { name: "Chestnut", latte: "#6c3820", espresso: "#d29c7c" },
        { name: "Gingerbread", latte: "#80401e", espresso: "#e2a272" }
    ]

    // ---- colour: the house roast, or a café theme from the club, key by key ----
    // a look tried on in the theme selector (null: none, "": the house): the shell wears it while the pointer or the
    // arrow keys rest on its card; the saved theme (Prefs.cafeTheme), the wallpaper and the cursor wait for a pick
    property var preview: null
    readonly property string active: preview !== null ? preview : Prefs.cafeTheme
    readonly property var cafe: Themes.byId[active] ?? null
    readonly property var icons: cafe?.icons ?? ({}) // glyphs a theme swaps (MIcon)
    // the theme's world: shape, type, texture, icons, cursor and motion beyond colour (Themes.js, worlds)
    readonly property var world: Themes.worldOf(active)
    // A world's own object for a slot (emblem, tool, battery, cpu, memory, temp, disk) as a glyph name in its icon
    // set, or "" in the house look, which keeps its coffee drawings. The gauges fall back to the set's standard glyph.
    function prop(slot: string): string {
        if (!world.props)
            return "";
        return world.props[slot] ?? ({ cpu: "prop_chip", memory: "prop_ram", temp: "prop_flame", disk: "prop_drive" })[slot] ?? "";
    }
    // contrast (WCAG) between two colours, and a colour moved in lightness, hue and saturation kept, until it stands
    // 4.5:1 off a background (the ink if it never does): a painted prop's silhouette on the bar
    function lum(c: color): real {
        const f = v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
    }
    function contrast(a: color, b: color): real {
        const x = lum(a), y = lum(b);
        return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    }
    function standOff(c: color, on: color): color {
        const up = lum(on) < 0.18;
        for (let i = 0, l = c.hslLightness; i <= 14; i++, l += up ? 0.04 : -0.04) {
            const t = Qt.hsla(c.hslHue, c.hslSaturation, Math.max(0, Math.min(1, l)), 1);
            if (contrast(t, on) >= 4.5)
                return t;
        }
        return root.c.ink;
    }
    // The money's name: beans in the house look, the world's own coins, rings or gems otherwise. The save still
    // counts beans; only the word changes.
    // a world's own word for something the café names its own way (Themes.js words); plain where it has none
    function word(key: string, plain: var): var {
        return world.props ? (world.words?.[key] ?? plain) : plain;
    }
    readonly property string moneyOne: world.props?.money?.[0] ?? "bean"
    readonly property string moneyMany: world.props?.money?.[1] ?? "beans"
    function money(n: real): string {
        return `${n} ${n === 1 ? moneyOne : moneyMany}`;
    }
    // a house corner radius in this world's shape: square worlds give 0
    // a shadow's blur in this world: a hard world drops flat offset blocks
    function blur(n: real): real {
        return world.shadow === "hard" ? 0 : n;
    }
    function r(n: real): real {
        return n * world.round;
    }
    function pick(mode: string, key: string, house: color): color {
        return cafe?.[mode][key] ?? house;
    }
    readonly property QtObject latte: QtObject {
        readonly property color glass: root.pick("latte", "glass", "#c8f2e8da")       // milk foam, 78%
        readonly property color glassStrong: root.pick("latte", "glassStrong", "#ebf2e8da") // popups that hold text blocks
        readonly property color surface: root.pick("latte", "surface", "#f2e8da")
        readonly property color raised: root.pick("latte", "raised", "#e6d8c4")
        readonly property color sunken: root.pick("latte", "sunken", "#d8c7af")
        readonly property color ink: root.pick("latte", "ink", "#3a271a")
        readonly property color inkSoft: root.pick("latte", "inkSoft", "#5e4632")
        readonly property color inkFaint: root.pick("latte", "inkFaint", "#735c43")
        readonly property color accent: root.pick("latte", "accent", root.blend.latte)     // roast brown, by the month
        readonly property color accentInk: root.pick("latte", "accentInk", "#f6efe4")
        readonly property color accentSoft: root.pick("latte", "accentSoft", "#dcbd98")
        readonly property color liquid: root.pick("latte", "liquid", "#9a6433")        // coffee body
        readonly property color foam: root.pick("latte", "foam", "#f7efe3")          // crema line on top of the liquid
        readonly property color brass: root.pick("latte", "brass", "#9cb08a55")
        readonly property color cherry: root.pick("latte", "cherry", "#a1221a")
        readonly property color sage: root.pick("latte", "sage", "#445b20")
        readonly property color shadow: root.pick("latte", "shadow", "#38000000")
    }
    readonly property QtObject espresso: QtObject {
        readonly property color glass: root.pick("espresso", "glass", "#b81c1410")
        readonly property color glassStrong: root.pick("espresso", "glassStrong", "#e61c1410")
        readonly property color surface: root.pick("espresso", "surface", "#1c1410")
        readonly property color raised: root.pick("espresso", "raised", "#30231b")
        readonly property color sunken: root.pick("espresso", "sunken", "#140e0a")
        readonly property color ink: root.pick("espresso", "ink", "#ebdfcc")
        readonly property color inkSoft: root.pick("espresso", "inkSoft", "#cdb9a0")
        readonly property color inkFaint: root.pick("espresso", "inkFaint", "#9a8068")
        readonly property color accent: root.pick("espresso", "accent", root.blend.espresso)  // crema, by the month
        readonly property color accentInk: root.pick("espresso", "accentInk", "#2a1a0e")
        readonly property color accentSoft: root.pick("espresso", "accentSoft", "#5a3a1c")
        readonly property color liquid: root.pick("espresso", "liquid", "#7a4a24")
        readonly property color foam: root.pick("espresso", "foam", "#e8cfa8")
        readonly property color brass: root.pick("espresso", "brass", "#73c9a26b")
        readonly property color cherry: root.pick("espresso", "cherry", "#e8796b")
        readonly property color sage: root.pick("espresso", "sage", "#a8bf7e")
        readonly property color shadow: root.pick("espresso", "shadow", "#66000000")
    }
    readonly property QtObject c: dark ? espresso : latte

    // ---- type ----
    readonly property string display: world.display // numerals, clock, headings (house: Besley)
    readonly property string ui: world.ui           // labels and body (house: Literata)
    readonly property string symbols: "Material Symbols Rounded"

    readonly property QtObject size: QtObject {
        readonly property var w: root.world.sizes ?? ({})
        readonly property real k: root.world.text ?? 1 // a ui face with a small x-height, set to the house's
        readonly property int small: Math.round((w.small ?? 11) * k)
        readonly property int body: Math.round((w.body ?? 13) * k)
        readonly property int label: Math.round((w.label ?? 14) * k)
        readonly property int title: w.title ?? 17
        readonly property int large: w.large ?? 24
        readonly property int huge: w.huge ?? 44
        readonly property int clock: w.clock ?? 112
    }

    // ---- shape ----
    readonly property int radius: r(6)
    readonly property int radiusSmall: r(4)
    readonly property int border: world.border
    readonly property int gap: 8
    readonly property int pad: 12
    readonly property int barHeight: 38
    readonly property int barTop: 20 // the bars sit this far down; their exclusive zone grows with it, so windows (and their group tags) start below

    // ---- motion: fast, exponential ease-out, never delays input. A café theme may make it snappier, floatier
    // (longer, a gentle sine) or bouncier (the settle past target everywhere), never past 280 ms ----
    readonly property string motion: cafe?.motion ?? ""
    readonly property real pace: Prefs.still ? 0 : 1 // Less motion (Back office): everything snaps
    readonly property QtObject anim: QtObject {
        readonly property int tap: root.pace * (root.motion === "snappy" ? 50 : 70)     // press / hover feedback
        readonly property int fast: root.pace * (root.motion === "snappy" ? 90 : root.motion === "floaty" ? 160 : 120)
        readonly property int normal: root.pace * (root.motion === "snappy" ? 150 : root.motion === "floaty" ? 250 : 200) // panel open, matches Hyprland windows
        readonly property int slow: root.pace * (root.motion === "snappy" ? 210 : 280)   // the longest anything may take
        readonly property list<real> curve: root.world.steps ? Themes.steps(root.world.steps) : root.motion === "floaty" ? [0.37, 0, 0.63, 1, 1, 1] : root.motion === "bouncy" ? [0.34, 1.56, 0.64, 1, 1, 1] : [0.23, 1, 0.32, 1, 1, 1] // easeOutQuint
        readonly property list<real> exit: [0.5, 0, 0.75, 0, 1, 1]          // quick accelerate out
        readonly property list<real> overshoot: [0.34, 1.56, 0.64, 1, 1, 1] // small settle past target
        // Named exception (DESIGN.md, Motion): a ticket feeding out of the printer in slow motion, five line feeds.
        readonly property int printTime: root.pace * 4200
        readonly property int printerSlide: root.pace * 600 // the printer sliding in, and back out to tear the ticket off
        // Named exception (DESIGN.md, Motion): the café shutter, down on lock, up on unlock and at login.
        readonly property int shutter: root.pace * 640
        readonly property list<real> feed: [0.03, 0.14, 0.1, 0.2, 0.2, 0.2, 0.23, 0.34, 0.3, 0.4, 0.4, 0.4,
            0.43, 0.54, 0.5, 0.6, 0.6, 0.6, 0.63, 0.74, 0.7, 0.8, 0.8, 0.8, 0.83, 0.94, 0.9, 1, 1, 1]
    }
}
