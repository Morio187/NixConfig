import QtQuick
import qs.theme
import qs.components
import "../../services/Counter.js" as K

// The tray at the back of the counter, where a group's drinks wait until the last is made: a walnut tray with
// brass handles, the cups on it small, the paper ones lidded, and a tag that counts them.
Item {
    id: root

    property var made: [] // the cups made so far, as served
    property int total: 0 // all the group's drinks
    readonly property real scaleTo: Math.min(0.6, (tray.width - 24) / Math.max(1, cups.implicitWidth))

    implicitWidth: 300
    implicitHeight: 150

    // the tray, a little from above: its floor behind the cups, its front lip over their feet, brass handles
    Item {
        id: tray
        anchors.horizontalCenter: parent.horizontalCenter
        y: root.height - 58
        width: root.width - 24
        height: 28
        Rectangle { // the shadow on the counter
            x: 4
            y: parent.height - 5
            width: parent.width - 8
            height: 10
            radius: 5
            color: "#40000000"
        }
        Rectangle { // the back rim and the floor, lit toward the front
            width: parent.width
            height: 20
            radius: 7
            gradient: Gradient {
                GradientStop { position: 0; color: "#5e3720" }
                GradientStop { position: 0.3; color: "#7e4c2c" }
                GradientStop { position: 1; color: "#9a6238" }
            }
            border.width: 1
            border.color: "#3a2010"
            Repeater { // the grain, across
                model: 4
                Rectangle {
                    required property int index
                    x: 14 + (index * 37) % 60
                    y: 6 + index * 3
                    width: parent.width - 40 - (index * 23) % 50
                    height: 1
                    radius: 0.5
                    color: "#5a321a"
                    opacity: 0.5
                }
            }
        }
    }
    Row {
        id: cups
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.bottom: tray.top
        anchors.bottomMargin: -16 // on its floor
        spacing: 2
        scale: root.scaleTo
        transformOrigin: Item.Bottom
        Repeater {
            model: root.made
            CupView {
                required property var modelData
                anchors.bottom: parent.bottom
                ware: modelData.ware ?? "glass"
                size: modelData.size ?? "M"
                shotFill: (modelData.shots?.length ?? 0) * K.shotOf(ware)
                liquid: modelData.liquid ?? ""
                fill: modelData.fill ?? 0
                syrup: modelData.syrup ?? ""
                topping: modelData.topping ?? ""
                dust: modelData.dust ?? 1
                ice: !!modelData.ice
                tea: modelData.tea ?? ""
                temp: modelData.temp ?? 62
                foam: modelData.foam ?? 0.3
                lid: ware === "paper"
                shadow: false
                opacity: 0
                Component.onCompleted: opacity = 1
                Behavior on opacity { Anim { duration: Theme.anim.normal } }
            }
        }
    }
    Item { // the front lip, over the cups' feet
        x: tray.x
        y: tray.y + 12
        width: tray.width
        height: 14
        Rectangle {
            anchors.fill: parent
            radius: 6
            gradient: Gradient {
                GradientStop { position: 0; color: "#a26a40" }
                GradientStop { position: 0.25; color: "#7a4a2a" }
                GradientStop { position: 1; color: "#4a2a16" }
            }
            border.width: 1
            border.color: "#3a2010"
        }
        Rectangle { // light along its top edge
            x: 6
            y: 1.5
            width: parent.width - 12
            height: 1.5
            radius: 1
            color: "#d09a68"
            opacity: 0.8
        }
        Repeater { // the brass handles
            model: 2
            Rectangle {
                required property int index
                x: index ? parent.width - 5 : -11
                y: -2
                width: 16
                height: 13
                radius: 6
                color: "transparent"
                border.width: 3
                border.color: "#c9a25a"
                Rectangle { // their shine
                    x: 3
                    y: 1
                    width: 6
                    height: 1.5
                    radius: 1
                    color: "#f3dca0"
                }
            }
        }
    }

    // its tag, like the props'
    Rectangle {
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.bottom: parent.bottom
        width: tag.implicitWidth + 14
        height: 20
        radius: 10
        color: root.made.length ? Theme.c.accent : "transparent"
        Behavior on color { CAnim { duration: Theme.anim.fast } }
        Txt {
            id: tag
            anchors.centerIn: parent
            font.pixelSize: Theme.size.small
            font.weight: root.made.length ? Font.DemiBold : Font.Medium
            color: root.made.length ? Theme.c.accentInk : Theme.c.ink
            text: root.made.length ? `On the tray: ${root.made.length} of ${root.total}` : "Tray, for groups"
        }
    }
}
