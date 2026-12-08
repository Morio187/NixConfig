import QtQuick
import QtQuick.Shapes

// A carved pumpkin for Halloween: ribbed, a green stalk, a face that glows from inside after dark (glow, 0..1).
// dim darkens the skin with the room.
Item {
    id: root

    property real glow: 0
    property real dim: 0
    property int face: 0 // which carving

    function dimmed(c: color): color {
        return Qt.rgba(c.r + (0.07 - c.r) * dim, c.g + (0.03 - c.g) * dim, c.b + (0.02 - c.b) * dim, c.a);
    }

    width: 40
    height: 34

    Shape { // the glow round it, soft to nothing
        anchors.centerIn: parent
        width: root.width * 2.4
        height: width
        visible: root.glow > 0
        opacity: root.glow
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeColor: "transparent"
            fillGradient: RadialGradient {
                centerX: root.width * 1.2; centerY: root.width * 1.2; centerRadius: root.width * 1.2
                focalX: root.width * 1.2; focalY: root.width * 1.2
                GradientStop { position: 0; color: "#55ff9a30" }
                GradientStop { position: 0.4; color: "#22ff9a30" }
                GradientStop { position: 1; color: "#00ff9a30" }
            }
            PathAngleArc { centerX: root.width * 1.2; centerY: root.width * 1.2; radiusX: root.width * 1.2; radiusY: root.width * 1.2; sweepAngle: 360 }
        }
    }
    Shape {
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath { // the stalk
            strokeColor: "transparent"
            fillColor: root.dimmed("#5a6a2a")
            scale: Qt.size(root.width / 40, root.height / 34)
            PathSvg { path: "M18 7 C18 3 19 1 22 0 L23 2 C21 3 21 5 22 7 Z" }
        }
        ShapePath { // the body, three lobes
            strokeColor: root.dimmed("#a84a10")
            strokeWidth: 1
            fillColor: root.dimmed("#e8792a")
            scale: Qt.size(root.width / 40, root.height / 34)
            PathSvg { path: "M20 6 C10 4 0 9 0 20 C0 30 9 34 20 34 C31 34 40 30 40 20 C40 9 30 4 20 6 Z" }
        }
        ShapePath { // the ribs
            strokeColor: root.dimmed("#b85a18")
            strokeWidth: 1.2
            fillColor: "transparent"
            scale: Qt.size(root.width / 40, root.height / 34)
            PathSvg { path: "M13 7 C8 14 8 26 13 33 M27 7 C32 14 32 26 27 33 M20 6 L20 34" }
        }
        ShapePath { // the face, dark by day and lit at night
            strokeColor: "transparent"
            fillColor: Qt.rgba(0.17 + 0.83 * root.glow, 0.09 + 0.75 * root.glow, 0.04 + 0.3 * root.glow, 1)
            scale: Qt.size(root.width / 40, root.height / 34)
            PathSvg {
                path: root.face % 2
                    ? "M9 14 L15 14 L12 19 Z M25 14 L31 14 L28 19 Z M18 20 L22 20 L20 23 Z M9 25 C14 31 26 31 31 25 L27 26 L25 29 L23 26 L17 26 L15 29 L13 26 Z"
                    : "M10 18 L13 13 L16 18 Z M24 18 L27 13 L30 18 Z M10 24 L14 26 L17 24 L20 27 L23 24 L26 26 L30 24 C28 30 12 30 10 24 Z"
            }
        }
    }
}
