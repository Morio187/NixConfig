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

    Rectangle { // the box: dark, a steel band round the top
        y: 18
        width: root.artWidth
        height: root.artHeight - 18
        radius: 8
        gradient: Gradient {
            orientation: Gradient.Horizontal
            GradientStop { position: 0; color: "#1c1917" }
            GradientStop { position: 0.3; color: "#45403c" }
            GradientStop { position: 1; color: "#1e1a18" }
        }
        Item { // the spent pucks inside, heaped
            x: 8
            y: 2
            width: parent.width - 16
            height: 14
            clip: true
            Repeater {
                model: 5
                Rectangle {
                    required property int index
                    x: index * 15 - 4
                    y: 2 + (index % 2) * 3
                    width: 24
                    height: 12
                    radius: 6
                    gradient: Gradient {
                        GradientStop { position: 0; color: "#7a5236" }
                        GradientStop { position: 1; color: "#3a2214" }
                    }
                    border.width: 1
                    border.color: "#2a180e"
                }
            }
        }
        Rectangle { // the steel band
            y: 10
            width: parent.width
            height: 8
            gradient: Gradient {
                orientation: Gradient.Horizontal
                GradientStop { position: 0; color: "#8f877d" }
                GradientStop { position: 0.3; color: "#ebe6df" }
                GradientStop { position: 1; color: "#7f766c" }
            }
        }
        Rectangle { // a highlight down the front
            x: 22
            y: 24
            width: 3
            height: parent.height - 32
            radius: 1.5
            color: "#30ffffff"
        }
    }
    Rectangle { // the rubber bar across it
        x: -4
        y: 14 + 4 * root.knock
        width: root.artWidth + 8
        height: 10
        radius: 5
        gradient: Gradient {
            GradientStop { position: 0; color: "#6f675e" }
            GradientStop { position: 1; color: "#3a3532" }
        }
        Rectangle {
            x: 6
            y: 2
            width: parent.width - 12
            height: 1.5
            radius: 1
            color: "#40ffffff"
        }
    }
}
