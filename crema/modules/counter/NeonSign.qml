import QtQuick
import QtQuick.Shapes
import qs.theme

// The "open" sign in the window (Counter "sign"): a glass tube on a dark board, on all day and glowing after dark.
Item {
    id: root

    property real night: 0 // 0 day .. 1 night
    readonly property color tube: "#ffb07a"

    width: 112
    height: 46

    Shape { // the glow on the glass round it, after dark
        x: -40
        y: -40
        width: root.width + 80
        height: root.height + 80
        opacity: 0.25 + 0.75 * root.night
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeColor: "transparent"
            fillGradient: RadialGradient {
                centerX: (root.width + 80) / 2; centerY: (root.height + 80) / 2
                focalX: centerX; focalY: centerY
                centerRadius: (root.width + 80) / 2
                GradientStop { position: 0; color: "#60ff9a5a" }
                GradientStop { position: 1; color: "#00ff9a5a" }
            }
            PathAngleArc {
                centerX: (root.width + 80) / 2; centerY: (root.height + 80) / 2
                radiusX: (root.width + 80) / 2; radiusY: (root.height + 80) / 2; sweepAngle: 360
            }
        }
    }
    Rectangle { // the board it is bent on, on two chains
        anchors.fill: parent
        radius: 8
        color: "#cc1d1512"
        border.width: 3
        border.color: Qt.rgba(root.tube.r, root.tube.g, root.tube.b, 0.5 + 0.5 * root.night)
    }
    Repeater {
        model: [18, root.width - 20]
        Rectangle {
            required property real modelData
            x: modelData
            y: -14
            width: 2
            height: 14
            color: "#55302a26"
        }
    }
    Text {
        anchors.centerIn: parent
        anchors.verticalCenterOffset: -2
        text: "open"
        font.family: Theme.display
        font.pixelSize: root.height * 0.62
        font.italic: true
        color: Qt.lighter(root.tube, 1 + 0.25 * root.night)
        style: Text.Outline
        styleColor: Qt.rgba(1, 0.6, 0.35, 0.35 + 0.4 * root.night)
    }
}
