import QtQuick
import qs.theme
import qs.components

// The cup in hand, drawn from the side: espresso at the bottom, what was poured over it, a line where the order
// wants it to reach, the syrup as a ribbon and the topping dusted on top. No cup yet: a dashed outline.
Item {
    id: root

    property string size: "" // "" no cup, S, M, L
    property int shots: 0
    property real shotFill: 0 // of the cup the shots take
    property string liquid: ""
    property real fill: 0 // all of it, 0..1
    property string syrup: ""
    property string topping: ""
    property real target: -1 // the order's line, -1 none

    readonly property real h: ({ S: 120, M: 150, L: 180 })[size] ?? 150
    readonly property real w: ({ S: 96, M: 112, L: 128 })[size] ?? 112
    readonly property color pour: ({ water: Qt.lighter(Theme.c.liquid, 1.35), whole: Theme.c.foam, oat: "#e6d2ae", mixed: Theme.c.inkFaint })[liquid] ?? "transparent"

    implicitWidth: 180
    implicitHeight: 206

    // the saucer it stands on, and the handle on its right
    Rectangle {
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.bottom: parent.bottom
        width: body.width + 44
        height: 10
        radius: 5
        color: Theme.c.surface
        border.width: 1
        border.color: Theme.c.brass
    }
    Rectangle {
        x: body.x + body.width - 8
        y: body.y + body.height * 0.22
        width: 30
        height: body.height * 0.4
        radius: width / 2
        color: "transparent"
        border.width: 4
        border.color: body.border.color
        opacity: body.opacity
    }
    Rectangle {
        id: body
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.bottom: parent.bottom
        anchors.bottomMargin: 6
        width: root.w
        height: root.h
        radius: Theme.radius * 2
        color: Theme.c.sunken
        border.width: 2
        border.color: root.size ? Theme.c.ink : Theme.c.inkFaint
        opacity: root.size ? 1 : 0.5
        clip: true
        Behavior on width { Anim { duration: Theme.anim.normal } }
        Behavior on height { Anim { duration: Theme.anim.normal } }

        // what was poured, under it the shots
        Rectangle {
            anchors { left: parent.left; right: parent.right; bottom: parent.bottom; margins: 2 }
            height: (parent.height - 4) * root.fill
            color: root.pour
            Behavior on height { Anim { duration: Theme.anim.tap } }
        }
        Rectangle {
            anchors { left: parent.left; right: parent.right; bottom: parent.bottom; margins: 2 }
            height: (parent.height - 4) * root.shotFill
            color: Theme.c.liquid
            Behavior on height { Anim { duration: Theme.anim.fast } }
        }
        // the syrup: a ribbon through it
        Rectangle {
            visible: root.syrup !== ""
            anchors.horizontalCenter: parent.horizontalCenter
            anchors.bottom: parent.bottom
            anchors.bottomMargin: 6
            width: 6
            height: Math.max(12, (parent.height - 4) * root.fill - 10)
            radius: 3
            color: ({ vanilla: "#f3e2a0", caramel: "#c8823a", chocolate: "#5a3320" })[root.syrup] ?? "transparent"
            opacity: 0.8
        }
        // the topping, dusted where the drink ends
        Row {
            visible: root.topping !== ""
            anchors.horizontalCenter: parent.horizontalCenter
            y: (parent.height - 2) * (1 - root.fill) - 4
            spacing: 6
            Repeater {
                model: 6
                Rectangle {
                    width: 4
                    height: 4
                    radius: 2
                    color: root.topping === "cocoa" ? "#4a2a18" : "#a0602a"
                }
            }
        }
        // the order's line
        Row {
            visible: root.target > 0 && root.size !== ""
            y: (parent.height - 4) * (1 - root.target) + 2
            x: 4
            spacing: 4
            Repeater {
                model: Math.max(0, Math.floor((body.width - 8) / 8))
                Rectangle {
                    width: 4
                    height: 2
                    color: Theme.c.cherry
                }
            }
        }
    }
    Txt {
        visible: !root.size
        anchors.centerIn: body
        text: "Pick a cup"
        color: Theme.c.inkSoft
    }
}
