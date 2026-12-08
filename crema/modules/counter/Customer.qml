import QtQuick
import qs.theme
import qs.components
import "../bar"
import "../../services/Counter.js" as K

// One customer in the counter's line: a regular from the bar's rim, big, with its order on a slip above it.
// Click to make its order the one being made.
Tap {
    id: root

    required property var modelData
    property bool up: false // its order is the one on the ticket
    readonly property var d: K.drinkById[modelData.order.drink]

    width: 84
    z: containsMouse || up ? 1 : 0
    height: 150
    tint: false

    // in through the door: a short rise and fade
    opacity: 0
    property real rise: 12
    Component.onCompleted: {
        opacity = 1;
        rise = 0;
    }
    Behavior on opacity { Anim { duration: Theme.anim.slow } }
    Behavior on rise { Anim { duration: Theme.anim.slow } }

    Rectangle {
        id: slip
        anchors.horizontalCenter: parent.horizontalCenter
        y: root.rise
        width: 80
        height: 44
        radius: Theme.radiusSmall
        color: root.up ? Theme.c.accent : Theme.c.raised
        border.width: root.containsMouse && !root.up ? 1 : 0
        border.color: Theme.c.inkFaint
        Behavior on color { CAnim { duration: Theme.anim.fast } }
        Column {
            anchors.centerIn: parent
            Txt {
                anchors.horizontalCenter: parent.horizontalCenter
                text: root.d.name
                font.pixelSize: Theme.size.small
                font.weight: Font.DemiBold
                color: root.up ? Theme.c.accentInk : Theme.c.ink
            }
            Txt {
                anchors.horizontalCenter: parent.horizontalCenter
                text: root.modelData.order.size + (root.modelData.order.shots > 1 ? ` · ${root.modelData.order.shots} shots` : "")
                font.pixelSize: Theme.size.small
                color: root.up ? Theme.c.accentInk : Theme.c.inkSoft
            }
        }
    }
    // the regular itself, feet on the counter's edge
    PropShape {
        kind: root.modelData.kind
        x: root.width / 2
        y: root.height - 14 + root.rise
        scale: 11
    }
}
