import QtQuick

// The record player on the sill (Counter "music"): a box with a spinning disc and its arm, a sleeve leaned beside it
// for each level. Colours come in already shaded for the hour (CafeBack's d()).
Item {
    id: root

    property int level: 1
    property color wood: "#9a6433"
    property color vinyl: "#1c1816"
    property color label: "#c9785a"

    width: 76 + 8 * level
    height: 40

    Repeater { // the sleeves, leaned behind and beside it
        model: root.level
        Rectangle {
            required property int index
            x: 70 + index * 8
            y: 4
            width: 30
            height: 34
            radius: 2
            rotation: 8
            transformOrigin: Item.BottomLeft
            color: Qt.hsla((0.04 + index * 0.13) % 1, 0.35, 0.45, 1)
        }
    }
    Rectangle { // the box
        y: 22
        width: 70
        height: 18
        radius: 3
        color: root.wood
    }
    Rectangle { // the disc, seen from a little above: an ellipse turning
        x: 6
        y: 12
        width: 50
        height: 16
        radius: 8
        color: root.vinyl
        Rectangle {
            anchors.centerIn: parent
            width: 16
            height: 6
            radius: 3
            color: root.label
            Rectangle { // the mark on the label that shows it turning
                id: mark
                property real a: 0
                x: parent.width / 2 - 1 + 6 * Math.cos(a)
                y: parent.height / 2 - 1 + 2 * Math.sin(a)
                width: 2
                height: 2
                color: root.vinyl
                NumberAnimation on a { from: 0; to: 2 * Math.PI; duration: 1800; loops: Animation.Infinite; running: root.visible }
            }
        }
    }
    Rectangle { // the arm
        x: 50
        y: 8
        width: 3
        height: 18
        rotation: 30
        color: "#b0a89e"
    }
}
