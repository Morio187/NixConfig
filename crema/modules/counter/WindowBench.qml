import QtQuick

// The bench under the window (Counter "bench"): a cushion for each level along a plank on two legs. Drawn under the
// clock's shade, so its colours are the room's own.
Item {
    id: root

    property int level: 1
    property color wood: "#9a6433"
    property color woodDark: "#7a4a24"
    property color cushion: "#8a5a3a"

    readonly property real seat: 64 // one cushion's width

    width: 24 + seat * level
    height: 46

    Repeater {
        model: root.level
        Rectangle {
            required property int index
            x: 12 + index * root.seat + 2
            width: root.seat - 4
            height: 12
            radius: 6
            color: index % 2 ? Qt.lighter(root.cushion, 1.15) : root.cushion
        }
    }
    Rectangle { // the plank
        y: 10
        width: root.width
        height: 10
        radius: 3
        color: root.wood
    }
    Rectangle { // its front, in the dark wood
        x: 8
        y: 20
        width: root.width - 16
        height: root.height - 20
        color: root.woodDark
        opacity: 0.8
    }
}
