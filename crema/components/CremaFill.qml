import QtQuick
import qs.theme

// The crema line: a liquid level with a foam edge. Shows any 0..1 value
// (volume, brightness, battery, progress). Set `live` while a finger drags it so it tracks 1:1.
Rectangle {
    id: root

    property real value: 0
    property bool vertical: false
    property bool live: false
    property color liquid: Theme.c.liquid
    property color foam: Theme.c.foam
    property int foamWidth: 3

    readonly property real level: Math.max(0, Math.min(1, value))
    property real shown: level

    color: Theme.c.sunken
    radius: Theme.radiusSmall
    clip: true

    Behavior on shown {
        enabled: !root.live
        Anim { duration: Theme.anim.normal; easing.bezierCurve: Theme.anim.overshoot }
    }
    Behavior on color { CAnim {} }

    Rectangle {
        id: body
        color: root.liquid
        radius: root.radius // follow the trough's corners; clip alone is square
        x: 0
        y: root.vertical ? root.height * (1 - root.shown) : 0
        width: root.vertical ? root.width : root.width * root.shown
        height: root.vertical ? root.height * root.shown : root.height
        visible: root.shown > 0.001

        Behavior on color { CAnim {} }

        Rectangle {
            color: root.foam
            width: root.vertical ? parent.width : Math.min(root.foamWidth, parent.width)
            height: root.vertical ? Math.min(root.foamWidth, parent.height) : parent.height
            x: root.vertical ? 0 : parent.width - width
            y: 0

            Behavior on color { CAnim {} }
        }
    }
}
