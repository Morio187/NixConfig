import QtQuick
import QtQuick.Shapes
import qs.theme

// The café's delivery bike parked outside, its front box in the café's colour: two spoked wheels, the frame,
// the saddle, the bars, the box with the bean on it. Snow on the box when it snows.
Item {
    id: root

    property real light: 1
    property bool snowy: false

    readonly property color steel: Qt.rgba(0.16 + 0.1 * light, 0.14 + 0.1 * light, 0.14 + 0.1 * light, 1)

    width: 96
    height: 52

    Repeater { // the wheels
        model: [16, 78]
        Item {
            id: wheel
            required property real modelData
            x: modelData - 14
            y: root.height - 28
            width: 28
            height: 28
            Rectangle {
                anchors.fill: parent
                radius: 14
                color: "transparent"
                border.width: 3
                border.color: root.steel
            }
            Repeater { // the spokes
                model: 4
                Rectangle {
                    required property int index
                    x: 13.5
                    y: 2
                    width: 1
                    height: 24
                    color: root.steel
                    opacity: 0.6
                    rotation: index * 45
                }
            }
        }
    }
    Shape { // the frame, the fork, the seat post, the bars
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeColor: root.steel
            strokeWidth: 3
            capStyle: ShapePath.RoundCap
            joinStyle: ShapePath.RoundJoin
            fillColor: "transparent"
            PathSvg { path: `M16 ${root.height - 14} L38 ${root.height - 14} L60 ${root.height - 32} L32 ${root.height - 32} L16 ${root.height - 14} M38 ${root.height - 14} L30 ${root.height - 38} M78 ${root.height - 14} L66 ${root.height - 42} L62 ${root.height - 46}` }
        }
    }
    Rectangle { // the saddle
        x: 24
        y: root.height - 42
        width: 14
        height: 4
        radius: 2
        color: "#3a2a22"
    }
    Rectangle { // the box on the front, the café's bean on it
        x: 62
        y: root.height - 46
        width: 32
        height: 20
        radius: 3
        color: Qt.darker(Theme.espresso.accent, 1.8 - 0.8 * root.light)
        Rectangle { // the café's bean
            anchors.centerIn: parent
            width: 9
            height: 12
            radius: 4.5
            rotation: 20
            color: Qt.rgba(0.96, 0.92, 0.84, 0.35 + 0.5 * root.light)
            Rectangle {
                anchors.centerIn: parent
                width: 1.5
                height: 9
                radius: 1
                rotation: 10
                color: Qt.darker(Theme.espresso.accent, 1.8 - 0.8 * root.light)
            }
        }
        Rectangle {
            visible: root.snowy
            x: -1
            y: -3
            width: parent.width + 2
            height: 5
            radius: 2.5
            color: "#f4f6f8"
        }
    }
}
