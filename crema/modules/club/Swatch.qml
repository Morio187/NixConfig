import QtQuick
import qs.theme

// A theme in small: its surface, a raised card, a line of ink and the accent.
Rectangle {
    property var p
    width: 96
    height: 80
    radius: Theme.radius
    color: p.surface
    border.width: 1
    border.color: Qt.rgba(0, 0, 0, 0.08)
    Rectangle {
        x: 8
        y: 8
        width: parent.width - 16
        height: 30
        radius: Theme.r(4)
        color: parent.p.raised
        Rectangle { x: 6; y: 7; width: 40; height: 5; radius: Theme.r(2.5); color: parent.parent.p.ink }
        Rectangle { x: 6; y: 17; width: 28; height: 4; radius: Theme.r(2); color: parent.parent.p.inkSoft }
    }
    Rectangle {
        x: 8
        y: 48
        width: 44
        height: 20
        radius: Theme.r(10)
        color: parent.p.accent
        Rectangle { anchors.centerIn: parent; width: 22; height: 4; radius: Theme.r(2); color: parent.parent.p.accentInk }
    }
}
