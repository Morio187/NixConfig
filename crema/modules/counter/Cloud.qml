import QtQuick

// A cloud for the café window: a flat base and three puffs over it, the light catching its top (glow, at sunrise
// and sunset). Street drifts them.
Item {
    id: root

    property real w: 120
    property color tone: "white"
    property color glow: "transparent"

    width: w
    height: w * 0.42

    Repeater {
        model: [[0.08, 0.42, 0.34], [0.28, 0.08, 0.46], [0.56, 0.24, 0.38]] // x, y, size, as parts of w
        Rectangle {
            required property var modelData
            x: root.w * modelData[0]
            y: root.w * modelData[1] * 0.42
            width: root.w * modelData[2]
            height: width
            radius: width / 2
            color: root.tone
            Rectangle { // the lit top
                anchors.fill: parent
                radius: width / 2
                gradient: Gradient {
                    GradientStop { position: 0; color: root.glow }
                    GradientStop { position: 0.55; color: "transparent" }
                }
            }
        }
    }
    Rectangle { // the flat base
        x: root.w * 0.04
        y: root.height - height
        width: root.w * 0.92
        height: root.height * 0.42
        radius: height / 2
        color: root.tone
    }
}
