import QtQuick
import qs.theme
import qs.components
import qs.services

// The service bell: tap it to hand the cup over. It rings with a little wobble.
Prop {
    id: root

    property real ring: 0

    artWidth: 90
    artHeight: 72
    onClicked: {
        ding.restart();
        Sounds.play("bell");
    }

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
            gradient: Gradient {
                orientation: Gradient.Horizontal
                GradientStop { position: 0; color: "#8a7a5e" }
                GradientStop { position: 0.4; color: "#f0e2b8" }
                GradientStop { position: 1; color: "#7a6a4e" }
            }
        }
        Item {
            anchors.fill: parent
            clip: true
            Rectangle {
                width: parent.width
                height: parent.height * 2
                radius: width / 2
                gradient: Gradient {
                    orientation: Gradient.Horizontal
                    GradientStop { position: 0; color: "#8a6224" }
                    GradientStop { position: 0.28; color: "#f6dc94" }
                    GradientStop { position: 0.5; color: "#d4a84c" }
                    GradientStop { position: 1; color: "#7a5420" }
                }
            }
            Rectangle { // the window's light on it
                x: 15
                y: 9
                width: 12
                height: 7
                radius: 3.5
                color: "#fffaea"
                opacity: 0.8
                rotation: -30
            }
            Rectangle {
                x: 12
                y: 22
                width: 3
                height: 14
                radius: 1.5
                color: "#fffaea"
                opacity: 0.45
                rotation: -12
            }
        }
        Rectangle { // the rolled edge at its foot
            anchors.bottom: parent.bottom
            width: parent.width
            height: 4
            radius: 2
            color: "#9a7030"
        }
    }
    Rectangle { // the base, black lacquer
        y: root.artHeight - 12
        width: root.artWidth
        height: 12
        radius: 6
        gradient: Gradient {
            GradientStop { position: 0; color: "#4b4540" }
            GradientStop { position: 0.4; color: "#2a2523" }
            GradientStop { position: 1; color: "#161312" }
        }
    }
}
