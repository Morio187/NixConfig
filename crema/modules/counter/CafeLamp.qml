import QtQuick
import QtQuick.Shapes
import qs.theme

// A lamp hanging from the café's ceiling, the style bought on the board: an enamel dome, a glass globe, a bare
// Edison bulb, or a round paper lantern. It sways a little; on (0..1, the night) lights its bulb and casts a warm glow.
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
        opacity: root.on
        visible: opacity > 0.01
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeColor: "transparent"
            fillGradient: RadialGradient {
                centerX: 90; centerY: 90; centerRadius: 90; focalX: 90; focalY: 90
                GradientStop { position: 0; color: "#66f2c46a" }
                GradientStop { position: 0.4; color: "#22f2c46a" }
                GradientStop { position: 1; color: "#00f2c46a" }
            }
            PathAngleArc { centerX: 90; centerY: 90; radiusX: 90; radiusY: 90; sweepAngle: 360 }
        }
    }

    // domes: an enamel shade, the bulb peeping under it
    Item {
        visible: root.kind === "domes"
        y: root.hangY
        width: root.width
        height: 34
        Rectangle {
            x: root.width / 2 - 8
            y: 22
            width: 16
            height: 10
            radius: 5
            color: root.bulb
        }
        Shape {
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeColor: "transparent"
                fillColor: root.shade
                PathSvg { path: `M${root.width / 2 - 5} 0 L${root.width / 2 + 5} 0 L${root.width / 2 + 6} 6 C${root.width - 6} 10 ${root.width} 18 ${root.width} 28 L0 28 C0 18 6 10 ${root.width / 2 - 6} 6 Z` }
            }
            ShapePath { // the rim, a shade darker, and the white inside
                strokeColor: Qt.darker(root.shade, 1.3)
                strokeWidth: 2
                fillColor: "transparent"
                PathSvg { path: `M0 28 L${root.width} 28` }
            }
        }
    }

    // globes: a frosted sphere with a warm core
    Item {
        visible: root.kind === "globes"
        y: root.hangY
        width: root.width
        height: 40
        Rectangle { x: root.width / 2 - 5; width: 10; height: 6; radius: 1; color: "#b8944a" }
        Rectangle {
            x: root.width / 2 - 18
            y: 4
            width: 36
            height: 36
            radius: 18
            gradient: Gradient {
                GradientStop { position: 0; color: Qt.rgba(0.95, 0.94, 0.9, 0.85) }
                GradientStop { position: 1; color: Qt.rgba(0.86 + 0.14 * root.on, 0.84 + 0.08 * root.on, 0.8 - 0.1 * root.on, 0.95) }
            }
            Rectangle {
                anchors.centerIn: parent
                width: 14; height: 14; radius: 7
                color: "#ffe6a0"
                opacity: root.on * 0.9
            }
            Rectangle { x: 7; y: 6; width: 7; height: 10; radius: 3.5; rotation: 30; color: "#70ffffff" }
        }
    }

    // edison: a brass cap and a clear bulb, its filament glowing
    Item {
        visible: root.kind === "edison"
        y: root.hangY
        width: root.width
        height: 40
        Rectangle { x: root.width / 2 - 5; width: 10; height: 10; radius: 2; color: "#b8944a" }
        Rectangle {
            x: root.width / 2 - 10
            y: 9
            width: 20
            height: 28
            radius: 10
            color: Qt.rgba(0.95, 0.85, 0.6, 0.25 + 0.5 * root.on)
            border.width: 1
            border.color: "#60f0e0c0"
            Shape {
                anchors.fill: parent
                preferredRendererType: Shape.CurveRenderer
                ShapePath {
                    strokeColor: Qt.rgba(0.6 + 0.4 * root.on, 0.4 + 0.45 * root.on, 0.2 + 0.3 * root.on, 1)
                    strokeWidth: 1.2
                    fillColor: "transparent"
                    PathSvg { path: "M7 2 L7 10 L8.5 14 L10 10 L11.5 14 L13 10 L13 2" }
                }
            }
        }
    }

    // lanterns: a round paper lantern, ribbed, lit from inside
    Item {
        visible: root.kind === "lanterns"
        y: root.hangY - 10
        width: root.width
        height: 48
        Rectangle { x: root.width / 2 - 6; width: 12; height: 5; radius: 1; color: "#3a3330" }
        Rectangle {
            id: paper
            x: root.width / 2 - 22
            y: 4
            width: 44
            height: 40
            radius: 20
            gradient: Gradient {
                GradientStop { position: 0; color: Qt.rgba(0.93 + 0.07 * root.on, 0.88 + 0.06 * root.on, 0.78 - 0.04 * root.on, 1) }
                GradientStop { position: 0.5; color: Qt.rgba(0.96 + 0.04 * root.on, 0.9 + 0.04 * root.on, 0.76 - 0.12 * root.on, 1) }
                GradientStop { position: 1; color: Qt.rgba(0.82 + 0.13 * root.on, 0.76 + 0.08 * root.on, 0.66 - 0.06 * root.on, 1) }
            }
            Repeater { // the wire ribs
                model: 5
                Rectangle {
                    required property int index
                    readonly property real k: (index + 1) / 6
                    x: paper.width / 2 - width / 2
                    y: paper.height * k - 0.5
                    width: paper.width * 2 * Math.sqrt(k * (1 - k)) - 2
                    height: 1
                    color: Qt.rgba(0.55, 0.45, 0.35, 0.35)
                }
            }
        }
        Rectangle { x: root.width / 2 - 6; y: 43; width: 12; height: 4; radius: 1; color: "#3a3330" }
    }
}
