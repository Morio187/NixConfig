import QtQuick
import qs.theme
import qs.components

// The service bell: tap it to hand the cup over. It rings with a little wobble.
Prop {
    id: root

    property real ring: 0

    artWidth: 90
    artHeight: 72
    onClicked: ding.restart()

    SequentialAnimation {
        id: ding
        Anim { target: root; property: "ring"; to: 1; duration: Theme.anim.tap }
        Anim { target: root; property: "ring"; to: -0.6; duration: Theme.anim.fast }
        Anim { target: root; property: "ring"; to: 0; duration: Theme.anim.fast; easing.type: Easing.OutBack }
    }

    Item { // the dome and its button
        x: 9
        y: 14
        width: 72
        height: 48
        transformOrigin: Item.Bottom
        rotation: 6 * root.ring
        Rectangle {
            anchors.horizontalCenter: parent.horizontalCenter
            y: -12 + 4 * Math.max(0, root.ring)
            width: 10
            height: 14
            radius: 4
            color: "#8a7a5e"
        }
        Item {
            anchors.fill: parent
            clip: true
            Rectangle {
                width: parent.width
                height: parent.height * 2
                radius: width / 2
                gradient: Gradient {
                    GradientStop { position: 0; color: "#f0d58a" }
                    GradientStop { position: 0.5; color: "#b98a35" }
                }
            }
            Rectangle { // a highlight
                x: 14
                y: 10
                width: 14
                height: 6
                radius: 3
                color: "#fff6d8"
                opacity: 0.7
            }
        }
    }
    Rectangle { // the base
        y: root.artHeight - 12
        width: root.artWidth
        height: 12
        radius: 6
        color: "#2a2523"
    }
}
