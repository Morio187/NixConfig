import QtQuick
import qs.theme
import qs.components

// The knock box: tap it to knock the handle out, spent puck or a dose gone wrong, and stand it back on the scale.
Prop {
    id: root

    property real knock: 0 // the bar dips when the handle hits it

    artWidth: 96
    artHeight: 84
    onClicked: hit.restart()

    SequentialAnimation {
        id: hit
        Anim { target: root; property: "knock"; to: 1; duration: Theme.anim.tap }
        Anim { target: root; property: "knock"; to: 0; duration: Theme.anim.normal; easing.type: Easing.OutBack }
    }

    Rectangle { // the box
        y: 18
        width: root.artWidth
        height: root.artHeight - 18
        radius: 8
        gradient: Gradient {
            GradientStop { position: 0; color: "#3a3532" }
            GradientStop { position: 1; color: "#211d1b" }
        }
        Rectangle { // the spent pucks inside
            anchors.horizontalCenter: parent.horizontalCenter
            y: 6
            width: parent.width - 20
            height: 10
            radius: 5
            color: "#4a2a18"
        }
    }
    Rectangle { // the rubber bar across it
        x: -4
        y: 14 + 4 * root.knock
        width: root.artWidth + 8
        height: 10
        radius: 5
        color: "#5b534b"
    }
}
