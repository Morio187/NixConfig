import QtQuick
import qs.theme

// How far along something is: a thin track, filled from the left.
Rectangle {
    property real frac: 0
    property color fill: Theme.c.accent
    implicitHeight: 5
    radius: Theme.r(height / 2)
    color: Theme.c.raised
    Rectangle {
        width: Math.max(parent.height, parent.width * Math.max(0, Math.min(1, parent.frac)))
        height: parent.height
        radius: parent.radius
        color: parent.fill
        visible: parent.frac > 0
    }
}
