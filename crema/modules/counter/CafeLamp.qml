import QtQuick
import QtQuick.Shapes
import qs.theme

// A lamp hanging from the café's ceiling, the style bought on the board: an enamel dome, a grey moon that is no moon, a
// fat coloured bulb of a string that has something to say, or a bathhouse's red lantern. It sways a little; on (0..1,
// the night) lights its bulb and casts a warm glow.
// Fills its column from the ceiling down: the lamp hangs at the bottom.
Item {
    id: root

    property string kind: "domes"
    property real on: 0
    property color shade: Theme.c.accent
    property color cord: "#2a2523"
    property int phase: 0

    readonly property color bulb: Qt.rgba(0.85 + 0.15 * on, 0.8 + 0.1 * on, 0.66 - 0.06 * on, 1)
    readonly property real hangY: height - 34

    // the coloured bulbs light one after another at night
    readonly property color tint: ["#e2342c", "#f0b428", "#2f9a4c", "#2f7fd0", "#e0669a"][phase % 5]
    property real turn: 0
    readonly property real lit: kind === "edison" ? on * (0.3 + 0.7 * turn) : on
    SequentialAnimation on turn {
        running: root.kind === "edison" && root.on > 0.01 && root.visible
        loops: Animation.Infinite
        PauseAnimation { duration: root.phase * 900 }
        NumberAnimation { to: 1; duration: 160 }
        PauseAnimation { duration: 900 }
        NumberAnimation { to: 0; duration: 420 }
        PauseAnimation { duration: (5 - root.phase) * 900 }
    }
    readonly property color glow: kind === "edison" ? tint : kind === "lanterns" ? "#ff8a50" : kind === "globes" ? "#cfd8e4" : "#f2c46a"
    function a(c: color, k: real): color {
        return Qt.rgba(c.r, c.g, c.b, k);
    }
    function mixed(c: color, e: color, k: real): color {
        return Qt.rgba(c.r + (e.r - c.r) * k, c.g + (e.g - c.g) * k, c.b + (e.b - c.b) * k, 1);
    }

    transformOrigin: Item.Top
    SequentialAnimation on rotation {
        loops: Animation.Infinite
        NumberAnimation { to: 1.2; duration: 3800 + root.phase * 420; easing.type: Easing.InOutSine }
        NumberAnimation { to: -1.2; duration: 3800 + root.phase * 420; easing.type: Easing.InOutSine }
    }

    Rectangle { // the cord
        anchors.horizontalCenter: parent.horizontalCenter
        width: 2
        height: root.hangY + 4
        color: root.cord
    }
    Shape { // the glow, at night
        x: root.width / 2 - 90
        y: root.hangY + 20 - 90
        width: 180
        height: 180
        opacity: root.lit
        visible: opacity > 0.01
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeColor: "transparent"
            fillGradient: RadialGradient {
                centerX: 90; centerY: 90; centerRadius: 90; focalX: 90; focalY: 90
                GradientStop { position: 0; color: root.a(root.glow, 0.4) }
                GradientStop { position: 0.4; color: root.a(root.glow, 0.13) }
                GradientStop { position: 1; color: root.a(root.glow, 0) }
            }
            PathAngleArc { centerX: 90; centerY: 90; radiusX: 90; radiusY: 90; sweepAngle: 360 }
        }
    }

    component Draw: Shape { // one path, filled or a line
        id: one
        property string d
        property color f: "transparent"
        property color s: "transparent"
        property real w: 1
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            fillColor: one.f
            strokeColor: one.s
            strokeWidth: one.w
            capStyle: ShapePath.RoundCap
            joinStyle: ShapePath.RoundJoin
            PathSvg { path: one.d }
        }
    }

    // domes: an enamel shade, white inside, its rim chipped once; the bulb peeps out under it
    Item {
        visible: root.kind === "domes"
        y: root.hangY
        x: root.width / 2
        Draw { d: "M-30 27C-30 17 -23 9.5 -6 6L-5 0H5L6 6C23 9.5 30 17 30 27Q30 30 0 30T-30 27Z"; f: root.shade; s: Qt.darker(root.shade, 1.5) }
        Draw { d: "M-24 20C-20 13 -13 10 -6 8.6"; s: "#80ffffff"; w: 2 }
        Draw { d: "M-28.5 27.500Q-28 24.6 0 24.600T28.5 27.500Q28 31 0 31T-28.5 27.500Z"; f: root.mixed("#d9d3c6", "#fff0c4", root.on); s: Qt.darker(root.shade, 1.5) }
        Draw { d: "M14 24.400L19 25L17 27.600L13 26.600Z"; f: "#4a3c36" }
        Rectangle { x: -7.5; y: 25; width: 15; height: 11; radius: 5.5; color: root.bulb }
    }

    // globes: a grey ball with a trench round its middle and one round dish; small windows light up at night
    Item {
        visible: root.kind === "globes"
        y: root.hangY
        x: root.width / 2
        Rectangle { x: -4; width: 8; height: 5; color: "#565b62" }
        Shape {
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeColor: "#4c5158"
                strokeWidth: 1
                fillGradient: RadialGradient {
                    centerX: -6; centerY: 16; centerRadius: 32; focalX: -8; focalY: 13
                    GradientStop { position: 0; color: root.mixed("#dfe2e4", "#a9b0ba", root.on) }
                    GradientStop { position: 0.55; color: root.mixed("#a3a8ae", "#6e757f", root.on) }
                    GradientStop { position: 1; color: root.mixed("#686d75", "#3f444d", root.on) }
                }
                PathAngleArc { centerX: 0; centerY: 24; radiusX: 20; radiusY: 20; sweepAngle: 360 }
            }
        }
        Draw { d: "M-16.8 13Q0 15.4 16.8 13M-19.2 19Q0 21.6 19.2 19M-18.5 31.500Q0 34.5 18.5 31.500M-13.5 38.500Q0 41 13.5 38.500M4 7.500L5 17M-3 31L-2.5 40M9.5 29V36"; s: "#40383e46"; w: 0.7 }
        Draw { d: "M-19.9 23.600Q0 27 19.9 23.600V26Q0 29.4 -19.9 26Z"; f: "#3b4048" }
        Draw { d: "M-14.8 13.500A6 5.6 -18 1 0 -3.4 9.800A6 5.6 -18 1 0 -14.8 13.500Z"; f: "#7c828a"; s: "#4c5158"; w: 0.9 }
        Draw { d: "M-14 12.800A5 4.6 -18 0 1 -4.6 9.2"; s: "#5a5f67"; w: 1.4 }
        Rectangle { x: -10; y: 10.8; width: 2; height: 2; radius: 1; color: "#3b4048" }
        Repeater {
            model: [[7, 11], [11, 16], [3, 18.5], [-6, 21], [14, 21], [-13, 30.5], [-5, 30], [5, 31.5], [13, 30], [-9, 36], [1, 37.5], [8, 38]]
            Rectangle {
                required property var modelData
                x: modelData[0]
                y: modelData[1]
                width: 1.4
                height: 1.4
                color: "#ffe9a8"
                opacity: root.on
            }
        }
    }

    // edison: one fat coloured bulb, point down, in a brass socket, the cord knotted over it
    Item {
        visible: root.kind === "edison"
        y: root.hangY
        x: root.width / 2
        Draw { d: "M0 -16C-7 -18 -7 -9 0 -11C7 -13 7 -20 0 -18"; s: root.cord; w: 2.2 }
        Rectangle { x: -6; y: -1; width: 12; height: 4; radius: 1.5; color: "#2f4a34" }
        Draw { d: "M-5 3H5V9H-5Z"; f: "#c79b48"; s: "#6e4f1e"; w: 0.8 }
        Draw { d: "M-5 5H5M-5 7H5"; s: "#7e5a22"; w: 0.8 }
        Draw {
            d: "M-5 9C-13 14 -13 26 -6.5 34Q-2.5 39.5 0 41Q2.5 39.5 6.5 34C13 26 13 14 5 9Z"
            f: root.mixed(Qt.darker(root.tint, 1 + 0.35 * root.on), root.mixed(root.tint, "#fff4d8", 0.12), root.lit)
            s: Qt.darker(root.tint, 1.7)
        }
        Draw { d: "M0 14C-5 19 -5 27 0 32C5 27 5 19 0 14Z"; f: "#fff6dc"; opacity: root.lit * 0.75 }
        Draw { d: "M-6.8 15.500C-8.6 19 -8.6 23 -7 27"; s: "#a0ffffff"; w: 2 }
    }

    // lanterns: a red paper barrel between two black rings, ribbed, lit from inside
    Item {
        visible: root.kind === "lanterns"
        y: root.hangY - 10
        x: root.width / 2
        Shape {
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeColor: root.mixed("#7c1a14", "#a82a16", root.on)
                strokeWidth: 1
                fillGradient: LinearGradient {
                    x1: -20; x2: 20
                    GradientStop { position: 0; color: root.mixed("#b02a20", "#d8381e", root.on) }
                    GradientStop { position: 0.4; color: root.mixed("#e0483a", "#ffb060", root.on) }
                    GradientStop { position: 0.62; color: root.mixed("#cf3a2e", "#ff8a48", root.on) }
                    GradientStop { position: 1; color: root.mixed("#8e1e18", "#c02e1a", root.on) }
                }
                PathSvg { path: "M-12 5C-22 11 -22 37 -12 43H12C22 37 22 11 12 5Z" }
            }
        }
        Draw { d: "M-16.5 11H16.500M-18.7 17H18.700M-19.5 24H19.500M-18.7 31H18.700M-16.5 37H16.5"; s: "#50701410"; w: 1 }
        Draw { d: "M-12 1.500H12V6.500H-12ZM-12 41.500H12V46.500H-12Z"; f: "#1e1818"; s: "#0d0a0a"; w: 0.8 }
        Draw { d: "M-10 3H4M-10 43H4"; s: "#605a50"; w: 1 }
        Draw { d: "M0 46.500V50"; s: "#1e1818"; w: 1.6 }
    }
}
