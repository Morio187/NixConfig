import QtQuick
import QtQuick.Effects
import QtQuick.Shapes
import Quickshell
import Quickshell.Hyprland
import Quickshell.Wayland
import qs.theme
import qs.services
import qs.components
import "../../theme/glyphs/Glyphs.js" as Glyphs

// The pour: every new window is brewed. A portafilter drops in above it, two streams fill the
// window like a cup, then the coffee clears to show the window. 6 s in slow motion, a named
// exception (DESIGN.md, Motion). Click-through overlay, so nothing ever waits on it.
// A theme world fills the window in its own liquid, with its emblem over the window instead of the portafilter
// and its money falling in instead of the two streams (coins, rings, snowflakes…).
Scope {
    id: root

    property list<string> pours: []    // addresses of windows being poured

    function done(address: string): void {
        pours = pours.filter(a => a !== address);
    }

    Connections {
        target: Hyprland
        function onRawEvent(event: HyprlandEvent): void {
            // openwindow is "address,workspace,class,title"; swappy is a quick tool and opens at once.
            if (event.name !== "openwindow" || event.data.split(",")[2] === "swappy" || !Prefs.pour || Prefs.still)
                return;
            root.pours = [...root.pours, event.data.split(",")[0]];
            Hyprland.refreshToplevels(); // geometry lands in lastIpcObject ~2 ms later
        }
    }

    Variants {
        model: root.pours

        PanelWindow {
            id: w

            required property string modelData
            readonly property HyprlandToplevel toplevel: Hyprland.toplevels.values.find(t => t.address === modelData) ?? null
            readonly property var ipc: toplevel?.lastIpcObject ?? ({})
            readonly property bool known: ipc.at !== undefined
            property bool pouring: false

            // Skip dialogs, popups, fullscreen and windows that open out of sight.
            onKnownChanged: {
                if (!known)
                    return;
                if (!toplevel.workspace?.active || toplevel.workspace.hasFullscreen || ipc.fullscreen > 0
                        || ipc.hidden || ipc.size[0] < 240 || ipc.size[1] < 160)
                    Qt.callLater(root.done, modelData);
                else
                    pouring = true;
            }
            Timer {
                interval: 300
                running: !w.known
                onTriggered: root.done(w.modelData)
            }

            // ---- timeline: t runs 0..600 over 6 s (slow motion, 10 ms a unit); every part reads its own window of it ----
            property real t: 0
            NumberAnimation on t {
                running: w.pouring
                from: 0
                to: 600
                duration: 6000
                onFinished: Qt.callLater(root.done, w.modelData)
            }
            function seg(a: real, b: real): real {
                return Math.max(0, Math.min(1, (t - a) / (b - a)));
            }
            readonly property real drop: 1 - Math.pow(1 - seg(0, 120), 5)       // easeOutQuint
            readonly property real fall: Math.pow(seg(60, 200), 2)              // gravity
            readonly property real level: 1 - Math.pow(1 - seg(160, 460), 3)   // easeOutCubic
            readonly property real cut: Math.pow(seg(440, 520), 2)
            readonly property real lift: Math.pow(seg(440, 560), 3)             // quick accelerate out
            readonly property real clear: seg(460, 600)
            // a theme world pours its own: its money falling in, its emblem over the window
            readonly property bool world: !!Theme.world.props && Glyphs.has(Theme.world.glyphs, Theme.prop("emblem"))
            readonly property string money: world ? Theme.world.props.money[2] : "add"

            screen: Quickshell.screens.find(s => s.name === toplevel?.monitor?.name) ?? null
            visible: pouring && (toplevel?.workspace?.active ?? false)
            anchors { top: true; bottom: true; left: true; right: true }
            exclusionMode: ExclusionMode.Ignore
            color: "transparent"
            mask: Region {}
            WlrLayershell.namespace: "crema-pour"
            WlrLayershell.layer: WlrLayer.Overlay

            // Deterministic 0..1 noise, so the swirls keep their places for the whole pour.
            function rnd(i: int, k: int): real {
                const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
                return v - Math.floor(v);
            }

            // The window itself is the cup; its Hyprland border stays visible as the cup wall.
            // One layer, masked to the window's rounded corners, so no coffee spills past them.
            // Cel-shaded like a cartoon: flat tones of the palette's coffee, no gradients, no noise.
            Item {
                id: cup
                x: (w.ipc.at?.[0] ?? 0) - (w.toplevel?.monitor?.x ?? 0)
                y: (w.ipc.at?.[1] ?? 0) - (w.toplevel?.monitor?.y ?? 0)
                width: w.ipc.size?.[0] ?? 0
                height: w.ipc.size?.[1] ?? 0
                opacity: 1 - w.clear
                layer.enabled: true
                layer.effect: MultiEffect {
                    maskEnabled: true
                    maskSource: corners
                }

                readonly property real surface: height * (1 - w.level)
                readonly property real head: Math.min(height * w.fall, surface) // where the streams end
                readonly property real depth: height - surface
                // Flat tones, lightest at the surface and darker with depth, like a cartoon coffee.
                readonly property color mid: Qt.darker(Theme.c.liquid, 1.35)
                readonly property color dark: Qt.darker(Theme.c.liquid, 1.7)
                readonly property color deep: Qt.darker(Theme.c.liquid, 2.15)

                // The surface sloshes while the streams hit it and settles once they stop.
                function wave(x: real, k: real): real {
                    return (3 * Math.sin(x / 38 + w.t / 14 + k) + 1.5 * Math.sin(x / 17 - w.t / 9 + 2 * k)) * (1 - 0.7 * w.cut);
                }
                // A wavy edge at y; s stretches the wave, so deeper tones roll longer and slower-looking.
                function edge(y: real, k: real, s: real): string {
                    let p = "";
                    for (let x = 0; x < width + 12; x += 12)
                        p += ` L${x} ${y + wave(x / s, k) * s}`;
                    return p;
                }
                function fill(y: real, k: real, s: real): string {
                    return `M0 ${height}${edge(y, k, s)} L${width + 12} ${height}Z`;
                }
                function swirls(): string {
                    let p = "";
                    for (let i = 0; i < Math.floor(width / 110); i++) {
                        const x = w.rnd(i, 1) * width + Math.sin(w.t / 30 + i) * 6, n = 30 + w.rnd(i, 2) * 50;
                        const y = surface + 5 + w.rnd(i, 3) * 3 + wave(x, 0) * 0.6;
                        p += `M${x} ${y}Q${x + n / 2} ${y - 3} ${x + n} ${y + 1}`;
                    }
                    return p;
                }
                // A ribbon from a spout to the head: steady at the spout, wobbling and thinning as it falls,
                // with a round drop on the head until it lands.
                function ribbon(cx: real, k: real): string {
                    const a = surface * w.cut, b = head;
                    if (b - a < 1)
                        return "";
                    const at = y => cx + Math.sin(y / 23 - w.t / 5 + k) * 1.6 * Math.min(1, y / 120);
                    const half = y => 3 - 0.9 * y / height;
                    let l = [], r = [];
                    for (let y = a; ; y = Math.min(b, y + 8)) {
                        l.push(`${at(y) - half(y)} ${y}`);
                        r.unshift(`${at(y) + half(y)} ${y}`);
                        if (y >= b)
                            break;
                    }
                    let p = `M${l.join(" L")} L${r.join(" L")}Z`;
                    if (b < surface - 1) {
                        const x = at(b), s = half(b) + 0.9;
                        p += `M${x - s} ${b}A${s} ${s} 0 1 0 ${x + s} ${b}A${s} ${s} 0 1 0 ${x - s} ${b}Z`;
                    }
                    return p;
                }
                function shine(cx: real, k: real): string {
                    const a = surface * w.cut + 4, b = head - 4;
                    let p = "";
                    for (let y = a; y < b; y += 8)
                        p += `${p ? " L" : "M"}${cx - 1 + Math.sin(y / 23 - w.t / 5 + k) * 1.6 * Math.min(1, y / 120)} ${y}`;
                    return p;
                }

                Rectangle {
                    anchors.fill: parent
                    color: Theme.c.sunken
                }

                Shape {
                    anchors.fill: parent
                    visible: w.level > 0
                    preferredRendererType: Shape.CurveRenderer

                    ShapePath { // the lit surface band
                        strokeWidth: -1
                        fillColor: Theme.c.liquid
                        PathSvg { path: cup.fill(cup.surface, 0, 1) }
                    }
                    ShapePath { // the body in three tones, each over the last
                        strokeWidth: -1
                        fillColor: cup.mid
                        PathSvg { path: cup.fill(cup.surface + 13, 1.7, 1) }
                    }
                    ShapePath {
                        strokeWidth: -1
                        fillColor: cup.dark
                        PathSvg { path: cup.fill(cup.surface + 13 + Math.max(8, cup.depth * 0.2), 3.1, 2.5) }
                    }
                    ShapePath {
                        strokeWidth: -1
                        fillColor: cup.deep
                        PathSvg { path: cup.fill(cup.surface + 13 + cup.depth * 0.62, 4.4, 4) }
                    }
                    ShapePath { // swirl strokes in the band
                        strokeColor: cup.mid
                        strokeWidth: 2
                        fillColor: "transparent"
                        capStyle: ShapePath.RoundCap
                        PathSvg { path: cup.swirls() }
                    }
                    ShapePath { // the crema line on the rim
                        strokeColor: Qt.rgba(Theme.c.foam.r, Theme.c.foam.g, Theme.c.foam.b, 0.85)
                        strokeWidth: 2.5
                        fillColor: "transparent"
                        PathSvg { path: `M0 ${cup.surface + 1}${cup.edge(cup.surface + 1, 0, 1)}` }
                    }
                }

                // A theme world's money falls in where the streams would pour, each piece turning as it drops.
                Repeater {
                    model: w.world ? 7 : 0
                    PixelGlyph {
                        required property int index
                        readonly property real p: (w.t / 34 + index / 7) % 1 // this piece's fall, 0..1
                        x: cup.width / 2 + (index - 3) * 9 - width / 2
                        y: -height + p * (cup.surface + height)
                        visible: w.fall > 0 && w.cut < 0.5 && y < cup.surface
                        rotation: (index % 2 ? 1 : -1) * p * 160
                        set: Theme.world.glyphs
                        name: w.money
                        cell: Glyphs.style(Theme.world.glyphs).smooth ? 2.4 : 2
                        color: Qt.lighter(Theme.c.liquid, 1.25)
                    }
                }
                // Two ribbons from the spouts, lit down one side.
                Shape {
                    visible: !w.world
                    anchors.fill: parent
                    preferredRendererType: Shape.CurveRenderer
                    ShapePath {
                        strokeWidth: -1
                        fillColor: cup.mid
                        fillRule: ShapePath.WindingFill // the head drop overlaps the ribbon
                        PathSvg { path: cup.ribbon(cup.width / 2 - 5, 0) + cup.ribbon(cup.width / 2 + 5, 2) }
                    }
                    ShapePath {
                        strokeColor: Qt.lighter(Theme.c.liquid, 1.3)
                        strokeWidth: 1
                        fillColor: "transparent"
                        capStyle: ShapePath.RoundCap
                        PathSvg { path: cup.shine(cup.width / 2 - 5, 0) + cup.shine(cup.width / 2 + 5, 2) }
                    }
                }

                // Splash: drops hop off the surface where the ribbons land.
                Repeater {
                    model: 6
                    Rectangle {
                        required property int index
                        readonly property real p: (w.t / 28 + index / 6) % 1 // this drop's hop, 0..1
                        x: cup.width / 2 + (index % 2 ? 1 : -1) * (7 + p * (10 + index * 3)) - width / 2
                        y: cup.surface - Math.sin(p * Math.PI) * (8 + index % 3 * 5) - height / 2
                        width: 3 + index % 3
                        height: width
                        radius: width / 2
                        color: cup.mid
                        visible: w.level > 0 && cup.head >= cup.surface - 0.5 && w.cut < 0.5
                    }
                }
            }
            Rectangle {
                id: corners
                width: cup.width
                height: cup.height
                radius: Theme.radius
                visible: false
                layer.enabled: true
            }

            // Portafilter, drawn in code on a 148x45 grid at 1.25x: milk metal shaded like a cylinder
            // and a wood grip, like everything on the wallpaper. Spout tips sit on the cup's top edge.
            // a theme world's emblem hangs over the window while it fills, where the portafilter would be
            PixelGlyph {
                visible: w.world
                x: cup.x + cup.width / 2 - width / 2
                y: Math.max(2, cup.y - height - 6) - 24 * (1 - w.drop) - 24 * w.lift
                opacity: w.drop * (1 - w.lift)
                set: Theme.world.glyphs
                name: w.world ? Theme.prop("emblem") : "add"
                cell: Glyphs.style(Theme.world.glyphs).smooth ? 5 : 5
                color: Theme.c.ink
            }
            Item {
                visible: !w.world
                x: cup.x + cup.width / 2 - 60
                y: Math.max(2, cup.y - 56) - 24 * (1 - w.drop) - 24 * w.lift
                width: 185
                height: 56
                opacity: w.drop * (1 - w.lift)
                layer.enabled: true
                layer.effect: MultiEffect {
                    shadowEnabled: true
                    shadowColor: "#000000"
                    shadowOpacity: 0.5
                    shadowBlur: Theme.blur(0.5)
                    shadowVerticalOffset: 3
                }

                Shape {
                    scale: 1.25
                    transformOrigin: Item.TopLeft
                    width: 148
                    height: 45
                    preferredRendererType: Shape.CurveRenderer

                    ShapePath { // rim, basket and spouts: dark at the sides, a bright band left of centre
                        strokeWidth: -1
                        fillRule: ShapePath.WindingFill // parts overlap by 1 so no seams show
                        fillGradient: LinearGradient {
                            x1: 6; x2: 90
                            GradientStop { position: 0; color: "#c4ad8a" }
                            GradientStop { position: 0.12; color: "#e6d8c0" }
                            GradientStop { position: 0.3; color: "#fffbf3" }
                            GradientStop { position: 0.46; color: "#f6ecda" }
                            GradientStop { position: 0.78; color: "#dccab0" }
                            GradientStop { position: 1; color: "#b39a76" }
                        }
                        PathSvg {
                            path: "M6 2.5Q6 1 7.5 1H88.5Q90 1 90 2.5V7.5Q90 9 88.5 9H7.5Q6 9 6 7.5Z"
                                + "M11 8H85L79.5 27Q78 31 74 31H22Q18 31 16.5 27Z"
                                + "M38 30H58V35Q58 38 55 38H41Q38 38 38 35Z"
                                + "M40.5 37H47.5L46 45H42ZM48.5 37H55.5L54 45H50Z"
                        }
                    }
                    ShapePath { // the basket's underside falls into shadow
                        strokeWidth: -1
                        fillGradient: LinearGradient {
                            y1: 12; y2: 31
                            GradientStop { position: 0; color: "#00603c1c" }
                            GradientStop { position: 1; color: "#55603c1c" }
                        }
                        PathSvg { path: "M11 9H85L79.5 27Q78 31 74 31H22Q18 31 16.5 27Z" }
                    }
                    ShapePath { // shadow under the rim, a machined groove, and the rim's top highlight
                        strokeColor: "#99846a48"
                        strokeWidth: 1.2
                        fillColor: "transparent"
                        capStyle: ShapePath.RoundCap
                        PathSvg { path: "M12 9.6H84M13 16H83" }
                    }
                    ShapePath {
                        strokeColor: "#b3fffbf3"
                        strokeWidth: 0.8
                        fillColor: "transparent"
                        capStyle: ShapePath.RoundCap
                        PathSvg { path: "M8 2.2H88M13.4 17.2H82.6" }
                    }
                    ShapePath { // neck and the collar that holds the grip
                        strokeWidth: -1
                        fillRule: ShapePath.WindingFill
                        fillGradient: LinearGradient {
                            y1: 2.5; y2: 11.5
                            GradientStop { position: 0; color: "#fffbf3" }
                            GradientStop { position: 0.5; color: "#e6d6bc" }
                            GradientStop { position: 1; color: "#b39a76" }
                        }
                        PathSvg {
                            path: "M88 3L102 4.3V9.2L88 8Z"
                                + "M101 3.2Q101 2.6 101.6 2.6H105.4Q106 2.6 106 3.2V10.8Q106 11.4 105.4 11.4H101.6Q101 11.4 101 10.8Z"
                        }
                    }
                    ShapePath { // grip: warm wood, lit from above
                        strokeWidth: -1
                        fillGradient: LinearGradient {
                            y1: 1.5; y2: 12.5
                            GradientStop { position: 0; color: "#e2bd88" }
                            GradientStop { position: 0.35; color: "#c9a26b" }
                            GradientStop { position: 1; color: "#8c6638" }
                        }
                        PathSvg { path: "M105.5 3.3L142 1.5Q148 1.5 148 7Q148 12.5 142 12.5L105.5 10.7Z" }
                    }
                    ShapePath { // wood grain along the grip
                        strokeColor: "#737a5230"
                        strokeWidth: 0.55
                        fillColor: "transparent"
                        capStyle: ShapePath.RoundCap
                        PathSvg {
                            path: "M108 5C115 4.3 121 5.6 128 4.6S140 3.5 146 4.5"
                                + "M107.5 7.3C114 6.7 120 8 127 7.1S139 6.4 147 7.2"
                                + "M108 9.4C115 8.9 122 10.1 129 9.3S140 9 146 9.9"
                        }
                    }
                    ShapePath {
                        strokeColor: "#59fff3dc"
                        strokeWidth: 0.9
                        fillColor: "transparent"
                        capStyle: ShapePath.RoundCap
                        PathSvg { path: "M107.5 3.9L141.5 2.4" }
                    }
                }
            }
        }
    }
}
