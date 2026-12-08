import QtQuick
import qs.theme
import qs.components

// The pedal bin: tap it, or drop the glass on it, to tip the drink out and start again. The lid lifts while a
// glass hangs over it, and flaps once when something goes in.
Prop {
    id: root

    property bool open: false // a glass is held over it
    property real held: open ? 1 : 0
    property real flapped: 0
    readonly property real lid: Math.max(held, flapped) // 0 shut .. 1 up

    artWidth: 66
    artHeight: 86
    Behavior on held { Anim { duration: Theme.anim.fast } }

    function tip(): void {
        flap.restart();
    }
    SequentialAnimation {
        id: flap
        Anim { target: root; property: "flapped"; to: 1; duration: Theme.anim.tap }
        PauseAnimation { duration: 60 }
        Anim { target: root; property: "flapped"; to: 0; duration: Theme.anim.normal; easing.type: Easing.OutBack }
    }

    Rectangle { // the inside, dark, seen when the lid is up
        x: 6
        y: 12
        width: root.artWidth - 12
        height: 8
        radius: 4
        color: "#14110f"
        opacity: root.lid
    }
    Rectangle { // the can: brushed steel, a seam near the top
        y: 16
        width: root.artWidth
        height: root.artHeight - 16
        radius: 7
        gradient: Gradient {
            orientation: Gradient.Horizontal
            GradientStop { position: 0; color: "#6f6860" }
            GradientStop { position: 0.28; color: "#e4ded6" }
            GradientStop { position: 0.55; color: "#a59d93" }
            GradientStop { position: 1; color: "#5c564f" }
        }
        Rectangle { // the seam
            y: 8
            width: parent.width
            height: 1.5
            color: "#40000000"
        }
        Rectangle { // a highlight down the front
            x: 16
            y: 14
            width: 3
            height: parent.height - 26
            radius: 1.5
            color: "#50ffffff"
        }
        Rectangle { // the foot ring
            anchors.bottom: parent.bottom
            width: parent.width
            height: 6
            radius: 3
            color: "#3a3532"
        }
    }
    Rectangle { // the pedal, pressed down with the lid
        anchors.horizontalCenter: parent.horizontalCenter
        y: root.artHeight - 8 + 2 * root.lid
        width: 26
        height: 6
        radius: 3
        gradient: Gradient {
            GradientStop { position: 0; color: "#9a9188" }
            GradientStop { position: 1; color: "#4a443e" }
        }
    }
    Item { // the lid, hinged at the back right: it swings up and over
        x: -2
        y: 8
        width: root.artWidth + 4
        height: 10
        transformOrigin: Item.Right
        rotation: -58 * root.lid
        Rectangle {
            anchors.fill: parent
            radius: 5
            gradient: Gradient {
                GradientStop { position: 0; color: "#f0ebe4" }
                GradientStop { position: 1; color: "#857d74" }
            }
        }
        Rectangle { // a highlight along it
            x: 8
            y: 2
            width: parent.width - 16
            height: 1.5
            radius: 1
            color: "#70ffffff"
        }
    }
}
