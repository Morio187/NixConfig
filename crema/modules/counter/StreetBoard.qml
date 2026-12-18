import QtQuick
import QtQuick.Shapes

// The chalk A-board on the pavement outside (Counter "board"): a line of chalk on it for each level.
Item {
    id: root

    property int level: 1
    property real light: 1

    width: 38
    height: 50

    Shape { // the frame, legs apart
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeColor: Qt.rgba(0.25 + 0.25 * root.light, 0.16 + 0.17 * root.light, 0.1 + 0.1 * root.light, 1)
            strokeWidth: 3
            fillColor: Qt.rgba(0.07 + 0.08 * root.light, 0.08 + 0.09 * root.light, 0.08 + 0.08 * root.light, 1)
            joinStyle: ShapePath.RoundJoin
            PathSvg { path: "M12 2 L26 2 L36 50 L2 50 Z" }
        }
    }
    Repeater { // the chalk
        model: root.level
        Rectangle {
            required property int index
            x: 11 - index * 1.5
            y: 12 + index * 8
            width: 16 + index * 3 - (index % 2) * 5
            height: 2
            radius: 1
            color: Qt.rgba(0.95, 0.93, 0.88, 0.45 + 0.4 * root.light)
        }
    }
}
