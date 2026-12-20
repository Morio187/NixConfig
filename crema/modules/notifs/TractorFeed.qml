import QtQuick
import qs.theme

// Green rain's ticket edge: continuous printout paper. A column of round sprocket holes down each side,
// a dotted perforation inside them, and on the paper between, faint green bars every two lines (by day).
Item {
    id: root

    readonly property int pitch: 16 // one hole per sixth of an inch, give or take

    Repeater {
        model: Math.max(0, Math.floor((root.height - 6) / root.pitch)) * 2

        Rectangle {
            required property int index
            readonly property int row: Math.floor(index / 2)
            x: index % 2 ? root.width - 13 : 7
            y: 8 + row * root.pitch
            width: 6
            height: 6
            radius: 3
            color: Theme.c.sunken
            border.width: 1
            border.color: Theme.c.inkFaint
        }
    }
    // the perforations the margins tear off along
    Repeater {
        model: Math.max(0, Math.floor(root.height / 6)) * 2

        Rectangle {
            required property int index
            x: index % 2 ? root.width - 20 : 19
            y: 2 + Math.floor(index / 2) * 6
            width: 1
            height: 3
            color: Theme.c.inkFaint
            opacity: 0.6
        }
    }
    // green bars, the printout's ruled bands
    Repeater {
        model: Theme.dark ? 0 : Math.max(0, Math.floor(root.height / 36))

        Rectangle {
            required property int index
            x: 21
            y: 4 + index * 36
            width: root.width - 42
            height: 18
            color: Theme.c.accentSoft
            opacity: 0.45
        }
    }
}
