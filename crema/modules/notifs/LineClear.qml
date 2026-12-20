import QtQuick
import qs.theme

// Falling blocks' signature: a dismissed ticket clears like a completed row. It lights up cell by cell
// (`flash` 0..1, blinked by the view's remove transition), then the ticket squashes flat and the rows
// below drop into its place. Sits over the ticket's body, between its teeth. Other worlds borrow the flash
// without the cells: Light cycle's derez lights in its accent, Eighty-eight's jump goes white.
Item {
    id: root

    property real flash: 0
    readonly property int cell: 24

    visible: flash > 0
    opacity: flash

    Rectangle {
        anchors.fill: parent
        color: Theme.world.signature === "derez" ? Theme.c.accent : Theme.dark ? "#ffffff" : Theme.c.accentInk
        border.width: Theme.border
        border.color: Theme.c.ink
    }
    // the row's cells, as seams
    Repeater {
        model: Theme.world.signature === "lineclear" ? Math.max(0, Math.ceil(root.width / root.cell) - 1) : 0

        Rectangle {
            required property int index
            x: (index + 1) * root.cell
            width: Theme.border
            height: root.height
            color: Theme.c.inkFaint
            opacity: 0.35
        }
    }
}
