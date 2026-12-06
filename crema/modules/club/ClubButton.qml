import QtQuick
import qs.theme
import qs.components

// A button in the club: the accent for the thing to do, an outline for the rest (it sits on raised cards).
Tap {
    id: b
    property string text
    property bool primary: false
    implicitWidth: label.implicitWidth + 24
    implicitHeight: 32
    opacity: enabled ? 1 : 0.45
    Rectangle {
        anchors.fill: parent
        z: -2
        radius: Theme.radius
        color: b.primary ? Theme.c.accent : "transparent"
        border.width: b.primary ? 0 : 1
        border.color: Theme.c.inkFaint
    }
    Txt {
        id: label
        anchors.centerIn: parent
        text: b.text
        color: b.primary ? Theme.c.accentInk : Theme.c.ink
        font.weight: Font.Medium
        font.features: { "tnum": 1 }
    }
}
