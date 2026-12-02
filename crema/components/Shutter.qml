import QtQuick
import qs.theme

// The café's roller shutter, drawn in code: painted steel slats hanging from a bottom rail.
// `down` runs 0 (rolled up out of sight) to 1 (closed over the whole item); the curtain moves as one piece.
Item {
    id: root

    property real down: 1
    readonly property int pitch: 30 // one slat
    readonly property color paint: Theme.c.raised

    clip: true
    visible: down > 0

    Item {
        id: curtain

        width: parent.width
        height: parent.height
        y: (root.down - 1) * height

        Column {
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.bottom: rail.top

            Repeater {
                model: Math.ceil(root.height / root.pitch)

                // One corrugated slat: a dark seam, a lit upper bend, then the face curving away into shade.
                Rectangle {
                    width: curtain.width
                    height: root.pitch
                    gradient: Gradient {
                        GradientStop { position: 0; color: Qt.darker(root.paint, 1.5) }
                        GradientStop { position: 0.07; color: Qt.lighter(root.paint, 1.07) }
                        GradientStop { position: 0.5; color: root.paint }
                        GradientStop { position: 0.85; color: Qt.darker(root.paint, 1.1) }
                        GradientStop { position: 1; color: Qt.darker(root.paint, 1.22) }
                    }
                }
            }
        }

        // The bottom rail: a heavier bar with a pull handle and a padlock tab at each end.
        Rectangle {
            id: rail

            anchors.left: parent.left
            anchors.right: parent.right
            anchors.bottom: parent.bottom
            height: 22
            color: Qt.darker(root.paint, 1.32)

            Rectangle {
                width: parent.width
                height: 2
                color: Qt.lighter(root.paint, 1.05)
            }
            Rectangle {
                anchors.horizontalCenter: parent.horizontalCenter
                y: 8
                width: 72
                height: 8
                radius: 4
                color: Qt.darker(root.paint, 1.8)
            }
            Repeater {
                model: [0.1, 0.9]

                Rectangle {
                    required property real modelData
                    x: rail.width * modelData - width / 2
                    y: 6
                    width: 18
                    height: 12
                    radius: 2
                    color: Qt.darker(root.paint, 1.6)
                }
            }
        }

        // Its shadow on whatever the shutter has uncovered.
        Rectangle {
            anchors.top: parent.bottom
            anchors.left: parent.left
            anchors.right: parent.right
            height: 18
            gradient: Gradient {
                GradientStop { position: 0; color: Theme.c.shadow }
                GradientStop { position: 1; color: "transparent" }
            }
        }
    }
}
