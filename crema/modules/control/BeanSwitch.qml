import QtQuick
import qs.theme
import qs.components

// An on/off switch whose knob is a coffee bean: it rolls across to the roast-filled side when on.
Tap {
    id: root

    property bool on: false

    implicitWidth: 46
    implicitHeight: 26
    radius: Theme.r(height / 2)
    tint: false

    Rectangle {
        anchors.fill: parent
        z: -1
        radius: Theme.r(height / 2)
        color: root.on ? Theme.c.accent : Theme.c.sunken
        border.width: Theme.border
        border.color: root.on ? Theme.c.accent : Theme.c.brass

        Behavior on color { CAnim { duration: Theme.anim.fast } }
        Behavior on border.color { CAnim { duration: Theme.anim.fast } }
    }

    CoffeeIcon {
        name: "bean"
        size: 22
        filled: true
        color: root.on ? Theme.c.accentInk : Theme.c.inkSoft
        cutColor: root.on ? Theme.c.accent : Theme.c.sunken
        anchors.verticalCenter: parent.verticalCenter
        x: root.on ? root.width - width - 2 : 2
        rotation: root.on ? 270 : 90 // lying on its side, half a roll between the ends

        Behavior on x { Anim { duration: Theme.anim.normal; easing.bezierCurve: Theme.anim.overshoot } }
        Behavior on rotation { Anim { duration: Theme.anim.normal } }
    }
}
