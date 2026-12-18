import QtQuick
import QtQuick.Shapes
import qs.theme

// The coffee cart out on the square (Counter's "cart" kit): a box on two wheels in the café's colour, a striped
// umbrella over it, a cup painted on the side. Snow on the umbrella when it snows.
Item {
    id: root

    property real light: 1
    property bool snowy: false

    readonly property color body: Qt.rgba(Theme.c.accent.r * (0.4 + 0.6 * light), Theme.c.accent.g * (0.4 + 0.6 * light), Theme.c.accent.b * (0.4 + 0.6 * light), 1)
    readonly property color cream: Qt.rgba(0.35 + 0.6 * light, 0.33 + 0.59 * light, 0.3 + 0.55 * light, 1)
    readonly property color steel: Qt.rgba(0.11 + 0.13 * light, 0.11 + 0.13 * light, 0.13 + 0.14 * light, 1)

    width: 84
    height: 86

    Shape { // the umbrella
        width: root.width
        height: 26
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeColor: "transparent"
            fillColor: root.cream
            PathSvg { path: "M4 24 Q42 -6 80 24 Z" }
        }
        ShapePath {
            strokeColor: "transparent"
            fillColor: root.body
            PathSvg { path: "M4 24 Q14 12 24 7 L30 24 Z M42 4 L36 24 L48 24 Z M60 7 Q70 12 80 24 L54 24 Z" }
        }
    }
    Rectangle { // snow on it
        visible: root.snowy
        x: 22
        y: 4
        width: 40
        height: 6
        radius: 3
        color: "#eef2f4"
    }
    Rectangle { // its pole
        x: 41
        y: 22
        width: 2
        height: 22
        color: root.steel
    }
    Rectangle { // the box
        x: 8
        y: 44
        width: 68
        height: 28
        radius: 4
        color: root.body
        Rectangle { // the counter top
            y: -4
            x: -3
            width: parent.width + 6
            height: 5
            radius: 2
            color: root.cream
        }
        Rectangle { // a cup on the side
            x: 26
            y: 8
            width: 14
            height: 12
            radius: 3
            color: root.cream
            Rectangle {
                x: parent.width - 2
                y: 3
                width: 6
                height: 6
                radius: 3
                color: "transparent"
                border.width: 2
                border.color: root.cream
            }
        }
    }
    Repeater { // the wheels
        model: [18, 62]
        Rectangle {
            required property real modelData
            x: modelData - 8
            y: root.height - 16
            width: 16
            height: 16
            radius: 8
            color: root.steel
            Rectangle {
                anchors.centerIn: parent
                width: 4
                height: 4
                radius: 2
                color: root.cream
            }
        }
    }
}
