import QtQuick
import qs.theme
import qs.components

// The open-front milk chiller at the back of the counter: a steel case with a cold blue light along its top, its
// heat on a little display, the cartons (its children) standing on a glass shelf, their tags on the label strip
// under it, and the cold spilling out over the lip as a slow mist.
Item {
    id: root

    default property alias shelf: row.data
    readonly property real side: 9

    implicitWidth: row.implicitWidth + side * 2 + 12
    implicitHeight: 18 + 120 + 30

    // ---- the case ----
    Rectangle {
        anchors.fill: parent
        radius: 6
        border.width: 1
        border.color: "#6f675e"
        gradient: Gradient {
            orientation: Gradient.Horizontal
            GradientStop { position: 0; color: "#9a9188" }
            GradientStop { position: 0.15; color: "#e6e1da" }
            GradientStop { position: 0.5; color: "#c9c2b9" }
            GradientStop { position: 1; color: "#8f867b" }
        }
    }
    Rectangle { // the display, its heat in blue
        anchors.horizontalCenter: parent.horizontalCenter
        y: 3
        width: 46
        height: 12
        radius: 3
        color: "#14181c"
        Txt {
            anchors.centerIn: parent
            text: "4 °C"
            font.pixelSize: 9
            font.weight: Font.DemiBold
            font.letterSpacing: 1
            color: "#8fd3ff"
        }
    }
    // the inside: dark, cold, ribbed at the back, lit from a strip under the top
    Rectangle {
        id: inside
        x: root.side
        y: 18
        width: parent.width - root.side * 2
        height: 120
        radius: 3
        clip: true
        gradient: Gradient {
            GradientStop { position: 0; color: "#2c4150" }
            GradientStop { position: 1; color: "#17222b" }
        }
        Row { // the ribs of the back wall
            x: 4
            spacing: 9
            Repeater {
                model: Math.ceil(inside.width / 11)
                Rectangle {
                    width: 2
                    height: inside.height
                    color: "#12ffffff"
                }
            }
        }
        Rectangle { // the light strip and its glow falling down the back
            width: parent.width
            height: 46
            gradient: Gradient {
                GradientStop { position: 0; color: "#808fd3ff" }
                GradientStop { position: 1; color: "#008fd3ff" }
            }
        }
        Rectangle {
            x: 6
            y: 2
            width: parent.width - 12
            height: 3
            radius: 1.5
            color: "#e6f6ff"
        }
    }
    Row {
        id: row
        x: root.side + 6
        y: 18 + 120 - 108 - 6 // the cartons' feet on the shelf
        spacing: 6
        z: 1 // the tags over the label strip
    }
    // the glass shelf they stand on, and the steel lip in front of it
    Rectangle {
        x: root.side
        y: 18 + 120 - 6
        width: parent.width - root.side * 2
        height: 4
        color: "#70cfe8f2"
    }
    Rectangle { // the label strip, where the tags hang
        x: root.side - 2
        y: 18 + 120 - 2
        width: parent.width - root.side * 2 + 4
        height: 30
        radius: 3
        color: Theme.c.surface // the tags read as they do on the counter
        border.width: 1
        border.color: "#8f867b"
    }

    // the cold spilling out over the lip
    Repeater {
        model: 3
        Rectangle {
            id: mist
            required property int index
            property real t: 0
            x: (inside.width - width) * ((t + index / 3) % 1) + root.side
            y: 18 + 120 - 12 + Math.sin(((t + index / 3) % 1) * Math.PI * 2) * 2
            width: 60
            height: 12
            radius: 6
            color: "#ffffff"
            opacity: 0.12 * Math.sin(((t + index / 3) % 1) * Math.PI)
            NumberAnimation on t {
                loops: Animation.Infinite
                from: 0
                to: 1
                duration: 9000 + mist.index * 1700
            }
        }
    }
}
