import QtQuick
import qs.theme
import qs.components

// A syrup bottle with a pump: tap to add its syrup to the cup, tap again to take it out. The pump stays down
// while it is in.
Prop {
    id: root

    property string syrup
    readonly property color tone: ({ vanilla: "#f3e2a0", caramel: "#c8823a", chocolate: "#5a3320" })[syrup] ?? "#999"

    label: syrup.charAt(0).toUpperCase() + syrup.slice(1)
    artWidth: 56
    artHeight: 150

    Rectangle { // the pump: a nozzle off to the side on a stem
        x: 23
        y: root.picked ? 14 : 0
        width: 10
        height: 34
        radius: 3
        color: "#2a2523"
        Behavior on y { Anim { duration: Theme.anim.fast } }
        Rectangle {
            x: -14
            y: 2
            width: 20
            height: 7
            radius: 3
            color: "#2a2523"
        }
    }
    Rectangle { // the neck
        x: 19
        y: 30
        width: 18
        height: 24
        radius: 3
        color: "#2a2523"
    }
    Rectangle { // the bottle, the syrup showing through
        y: 50
        width: root.artWidth
        height: 100
        radius: 10
        color: Qt.rgba(root.tone.r, root.tone.g, root.tone.b, 0.85)
        border.width: 1
        border.color: Qt.darker(root.tone, 1.4)
        Rectangle { // the label
            anchors.centerIn: parent
            width: parent.width - 10
            height: 34
            radius: 3
            color: "#f6efe4"
            Txt {
                anchors.centerIn: parent
                text: root.syrup.slice(0, 3).toUpperCase()
                display: true
                font.pixelSize: Theme.size.small
                font.weight: Font.Bold
                font.letterSpacing: 1
                color: "#3a271a"
            }
        }
    }
}
