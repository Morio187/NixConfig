import QtQuick
import qs.theme
import qs.components

// A shaker of something to dust on top: tap to put it on, tap again to leave it off.
Prop {
    id: root

    property string topping
    readonly property color tone: ({ cocoa: "#4a2a18", cinnamon: "#a0602a" })[topping] ?? "#999"

    label: topping.charAt(0).toUpperCase() + topping.slice(1)
    artWidth: 48
    artHeight: 92

    Rectangle { // the steel cap with holes
        x: 4
        width: 40
        height: 22
        radius: 8
        color: "#b9b2a8"
        Row {
            anchors.centerIn: parent
            spacing: 4
            Repeater {
                model: 4
                Rectangle {
                    width: 3
                    height: 3
                    radius: 1.5
                    color: "#4b4540"
                }
            }
        }
    }
    Rectangle { // the glass, what is in it showing
        y: 18
        width: root.artWidth
        height: root.artHeight - 18
        radius: 6
        color: "#55e8e2d8"
        border.width: 1
        border.color: "#9a9188"
        Rectangle {
            anchors { left: parent.left; right: parent.right; bottom: parent.bottom; margins: 3 }
            height: parent.height * 0.6
            radius: 4
            color: root.tone
        }
    }
}
