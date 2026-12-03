import QtQuick
import QtQuick.Effects
import QtQuick.Shapes
import QtQuick.Window
import CremaWin
import qs.theme

// crema/modules/pour/Pour.qml on Windows: GlazeWM's window_managed (Sys.poured, which has already skipped
// dialogs, fullscreen and windows out of sight, and pours only the first window of an app ordered from the
// launcher: no pop-ups, no Steam games) instead of Hyprland's openwindow. Each pour is a
// click-through window of its own over the new window, with room above it for the portafilter.
// The drawing is crema's, unchanged.
QtObject {
    id: root

    property ListModel pours: ListModel {}
    property Connections events: Connections {
        target: Sys
        function onPoured(r) { root.pours.append(r) }
    }

    property Instantiator windows: Instantiator {
        model: root.pours

        delegate: Window {
            id: w

            required property real gx    // the new window, in screen coordinates
            required property real gy
            required property real gw
            required property real gh
            required property real sy    // its screen's top edge
            required property string space
            // the portafilter hangs up to 56 px above the cup and drops in from 24 higher; its grip reaches 125 px right of the middle
            readonly property real top: Math.max(sy, gy - 80)

            // ---- timeline: t runs 0..600 over 6 s (slow motion, 10 ms a unit); every part reads its own window of it ----
            property real t: 0
            NumberAnimation on t {
                from: 0
                to: 600
                duration: 6000
                onFinished: Qt.callLater(() => root.pours.remove(0)) // all pours last as long: the oldest ends first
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

            title: "crema-pour"
            x: gx
            y: top
            width: Math.max(gw, gw / 2 + 135)
            height: gy + gh - top
            color: "transparent"
            flags: Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool | Qt.WindowDoesNotAcceptFocus | Qt.WindowTransparentForInput
            // hidden if you switch away mid-pour, as crema does
            visible: Sys.workspaces.find(s => String(s.id) === space)?.displayed ?? true

            // Deterministic 0..1 noise, so the swirls keep their places for the whole pour.
            function rnd(i: int, k: int): real {
                const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
                return v - Math.floor(v);
            }

            // The window itself is the cup.
            // One layer, masked to the window's rounded corners, so no coffee spills past them.
            // Cel-shaded like a cartoon: flat tones of the palette's coffee, no gradients, no noise.
            Item {
                id: cup
                x: 0
                y: w.gy - w.top
                width: w.gw
                height: w.gh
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

                // Two ribbons from the spouts, lit down one side.
                Shape {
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
            Item {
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
                    shadowBlur: 0.5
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
