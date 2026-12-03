import QtQuick
import QtQuick.Effects
import QtQuick.Shapes
import QtQuick.Window
import CremaWin
import qs.theme

// crema/modules/pour/Drain.qml on Windows: GlazeWM's window_unmanaged (Sys.drained, with where the window
// was last seen, already skipping dialogs, fullscreen and windows out of sight) instead of Hyprland's
// closewindow. Each drain is a click-through window of its own where the window was. Windows closes the
// window at once, so there is no early drain from the close keybind. The drawing is crema's, unchanged.
QtObject {
    id: root

    property ListModel drains: ListModel {}
    property Connections events: Connections {
        target: Sys
        function onDrained(r) { root.drains.append(r) }
    }

    property Instantiator windows: Instantiator {
        model: root.drains

        delegate: Window {
            id: w

            required property real gx    // where the window was, in screen coordinates
            required property real gy
            required property real gw
            required property real gh

            // ---- timeline: t runs 0..140 over 1.4 s (10 ms a unit) ----
            property real t: 0
            NumberAnimation on t {
                from: 0
                to: 140
                duration: 1400
                onFinished: Qt.callLater(() => root.drains.remove(0)) // all drains last as long: the oldest ends first
            }
            function seg(a: real, b: real): real {
                return Math.max(0, Math.min(1, (t - a) / (b - a)));
            }
            readonly property real appear: seg(0, 8)
            readonly property real level: {
                const p = seg(10, 130); // easeInOutCubic: slow to start, gone with a rush
                return 1 - (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
            }
            readonly property real end: seg(112, 140) // overlaps the last drops, so no empty cup lingers

            title: "crema-drain"
            x: gx
            y: gy
            width: gw
            height: gh
            color: "transparent"
            flags: Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool | Qt.WindowDoesNotAcceptFocus | Qt.WindowTransparentForInput
            visible: true

            function rnd(i: int, k: int): real {
                const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
                return v - Math.floor(v);
            }

            // The cup where the window was, masked to its rounded corners. Above the coffee it is
            // empty: whatever was behind the window shows through. Same cel-shaded tones as the pour.
            Item {
                id: cup
                width: w.gw
                height: w.gh
                opacity: w.appear * (1 - w.end)
                layer.enabled: true
                layer.effect: MultiEffect {
                    maskEnabled: true
                    maskSource: corners
                }

                readonly property real surface: height * (1 - w.level)
                readonly property real depth: height - surface
                readonly property real cx: width / 2
                // The whirlpool: the middle of the surface is pulled down, deeper and narrower as it
                // drains, until it reaches the hole in the bottom.
                readonly property real funnel: depth * Math.min(1, w.seg(10, 110) * 1.15)
                readonly property real spread: width * (0.2 - 0.08 * w.seg(10, 130))
                readonly property color mid: Qt.darker(Theme.c.liquid, 1.35)
                readonly property color dark: Qt.darker(Theme.c.liquid, 1.7)
                readonly property color deep: Qt.darker(Theme.c.liquid, 2.15)

                function dip(x: real): real {
                    const d = (x - cx) / spread;
                    return funnel * Math.exp(-d * d);
                }
                function wave(x: real, k: real): real {
                    return (2.5 * Math.sin(x / 38 + w.t / 6 + k) + 1.2 * Math.sin(x / 17 - w.t / 4 + 2 * k)) * Math.min(1, w.level * 4);
                }
                function edge(y: real, k: real, s: real): string {
                    let p = "";
                    for (let x = 0; x < width + 8; x += 8)
                        p += ` L${x} ${y + wave(x / s, k) * s + dip(x)}`;
                    return p;
                }
                function fill(y: real, k: real, s: real): string {
                    return `M0 ${height}${edge(y, k, s)} L${width + 8} ${height}Z`;
                }
                // Strokes on the surface, drawn in toward the middle as the whirlpool takes them.
                function swirls(): string {
                    let p = "";
                    for (let i = 0; i < Math.max(3, Math.floor(width / 140)); i++) {
                        const x = cx + (w.rnd(i, 1) * width - cx) * Math.exp(-w.t / 70);
                        const len = (24 + w.rnd(i, 2) * 40) * Math.min(1, Math.abs(x - cx) / spread);
                        if (len < 4)
                            continue;
                        const x2 = x + (x < cx ? len : -len);
                        const y1 = surface + 6 + wave(x, 0) * 0.6 + dip(x), y2 = surface + 6 + wave(x2, 0) * 0.6 + dip(x2);
                        p += `M${x} ${y1}Q${(x + x2) / 2} ${(y1 + y2) / 2 - 3} ${x2} ${y2}`;
                    }
                    return p;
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
                    ShapePath {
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
                    ShapePath {
                        strokeColor: cup.mid
                        strokeWidth: 2
                        fillColor: "transparent"
                        capStyle: ShapePath.RoundCap
                        PathSvg { path: w.level > 0.08 ? cup.swirls() : "" }
                    }
                    ShapePath { // the crema on the rim breaks up as it goes down
                        strokeColor: Qt.rgba(Theme.c.foam.r, Theme.c.foam.g, Theme.c.foam.b, 0.85 * w.level)
                        strokeWidth: 2.5
                        fillColor: "transparent"
                        PathSvg { path: `M0 ${cup.surface + 1}${cup.edge(cup.surface + 1, 0, 1)}` }
                    }
                }

                // The hole in the bottom, once the whirlpool reaches it.
                Rectangle {
                    x: cup.cx - width / 2
                    y: cup.height - height / 2 - 2
                    width: 34
                    height: 10
                    radius: 5
                    color: cup.deep
                    opacity: w.seg(95, 115)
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
        }
    }
}
