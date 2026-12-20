import QtQuick
import qs.theme

// A block's lit top-left and shaded bottom-right edge, for worlds with `bevel` (Falling blocks).
Item {
    property int edge: Math.max(1, Theme.border - 1)
    readonly property color lit: Theme.dark ? "#38ffffff" : "#d0ffffff"
    readonly property color shade: Theme.dark ? "#70000000" : Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.22)

    Rectangle { width: parent.width; height: parent.edge; color: parent.lit }
    Rectangle { width: parent.edge; height: parent.height; color: parent.lit }
    Rectangle { y: parent.height - height; width: parent.width; height: parent.edge; color: parent.shade }
    Rectangle { x: parent.width - width; width: parent.edge; height: parent.height; color: parent.shade }
}
