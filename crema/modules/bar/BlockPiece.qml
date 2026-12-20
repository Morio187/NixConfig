import QtQuick
import qs.theme
import qs.components

// A falling-blocks workspace marker: one of the seven four-cell pieces in its own colour.
// ghost: an empty table, cells outlined only. Each filled cell has a lit top-left and a dark rim.
Item {
    id: root

    property int kind: 0 // 0–6: bar, square, tee, ess, zed, jay, ell
    property int cell: 5
    property bool ghost: false
    readonly property color hue: Theme.world.pieces[kind % 7] ?? Theme.c.accent
    readonly property var cells: [
        [[0, 0], [1, 0], [2, 0], [3, 0]],
        [[0, 0], [1, 0], [0, 1], [1, 1]],
        [[0, 0], [1, 0], [2, 0], [1, 1]],
        [[1, 0], [2, 0], [0, 1], [1, 1]],
        [[0, 0], [1, 0], [1, 1], [2, 1]],
        [[0, 0], [0, 1], [1, 1], [2, 1]],
        [[2, 0], [0, 1], [1, 1], [2, 1]]
    ][kind % 7]

    implicitWidth: (Math.max(...cells.map(c => c[0])) + 1) * cell
    implicitHeight: (Math.max(...cells.map(c => c[1])) + 1) * cell

    Repeater {
        model: root.cells

        Rectangle {
            required property var modelData
            x: modelData[0] * root.cell
            y: modelData[1] * root.cell
            width: root.cell
            height: root.cell
            color: root.ghost ? "transparent" : root.hue
            border.width: 1
            border.color: root.ghost ? Theme.c.inkSoft : Qt.darker(root.hue, 1.7)
            antialiasing: false

            Rectangle {
                visible: !root.ghost
                x: 1
                y: 1
                width: root.cell - 3
                height: 1
                color: Qt.lighter(root.hue, 1.45)
            }

            Behavior on color { CAnim { duration: Theme.anim.fast } }
        }
    }
}
