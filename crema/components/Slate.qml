import QtQuick
import qs.theme

// A small chalkboard in the specials board's colours; put chalk-coloured text on it.
Rectangle {
    readonly property color chalk: Theme.espresso.ink

    radius: Theme.r(4)
    color: "#2e2c2b"
    border.color: "#4b4845"
    border.width: 2
}
