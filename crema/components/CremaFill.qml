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
    // Cup and saucer's slider is a bendy straw (Theme.world.slider "straw"): ink stripes slanting across it every 10 px,
    // over the liquid and the trough alike
    Repeater {
        model: Theme.world.slider === "straw" ? Math.ceil((root.vertical ? root.height : root.width) / 10) + 2 : 0
        Rectangle {
            required property int index
            readonly property real across: root.vertical ? root.width : root.height
            width: 4
            height: across * 3
            rotation: root.vertical ? 55 : 35
            x: root.vertical ? (root.width - width) / 2 : index * 10 - 10
            y: root.vertical ? index * 10 - 10 - height / 2 : (root.height - height) / 2
            color: Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.28)
        }
    }
    // Matcha's slider is a bamboo stalk (Theme.world.slider): a node across it every 36 px or so, a dark ring and a
    // light one beside it, over the liquid and the trough alike
    Repeater {
        id: nodes
        readonly property real length: root.vertical ? root.height : root.width
        readonly property int n: Math.max(1, Math.round(length / 36))
        model: Theme.world.slider === "bamboo" ? n - 1 : 0
        Item {
            required property int index
            readonly property real at: Math.round((index + 1) * nodes.length / nodes.n)
            x: root.vertical ? 0 : at
            y: root.vertical ? at : 0
            width: root.vertical ? root.width : 3
            height: root.vertical ? 3 : root.height
            Rectangle {
                width: root.vertical ? parent.width : 2
                height: root.vertical ? 2 : parent.height
                color: Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.45)
            }
            Rectangle {
                x: root.vertical ? 0 : 2
                y: root.vertical ? 2 : 0
                width: root.vertical ? parent.width : 1
                height: root.vertical ? 1 : parent.height
                color: Qt.rgba(Theme.c.foam.r, Theme.c.foam.g, Theme.c.foam.b, 0.6)
            }
        }
    }
}
