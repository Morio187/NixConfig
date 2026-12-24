import QtQuick
import QtQuick.Effects
import QtQuick.Shapes
import qs.theme

// A mug with a crema line level clipped inside the outline (battery, brew timer).
// Drawn on a 24 grid with 2px round strokes like CoffeeIcon; the stock cup is too shallow to read a level in.
// In a theme world the mug gives way to the world's own battery object (PropFill), filling the same way.
Item {
    id: root

    property real level: 0
    property real shown: level
    Behavior on shown { Anim {} }
    property bool alert: false // cherry liquid
    property int size: 26
    property string slot: "battery" // the world prop it fills: the battery, or the emblem for the brew timer
    readonly property real k: size / 24
    readonly property real rim: 6.5 * k // y of the mug's mouth, for things that hop out of it

    implicitWidth: size
    implicitHeight: size

    // mug interior, inset 1px from the 2px outline: x 6..15, y 7.5..18, round bottom
    Rectangle {
        id: cupMask
        x: 6 * root.k
        y: 7.5 * root.k
        width: 9 * root.k
        height: 10.5 * root.k
        bottomLeftRadius: 2.5 * root.k
        bottomRightRadius: 2.5 * root.k
        layer.enabled: true
        visible: false
    }

    PropFill {
        anchors.centerIn: parent
        slot: root.slot
        size: root.size
        level: root.level
        alert: root.alert
    }

    CremaFill {
        visible: !Theme.world.props && root.slot !== "battery"
        x: cupMask.x
        y: cupMask.y
        width: cupMask.width
        height: cupMask.height
        radius: 0
        vertical: true
        foamWidth: 1
        value: root.level
        liquid: root.alert ? Theme.c.cherry : Theme.c.liquid
        foam: root.alert ? Theme.c.cherry : Theme.c.foam
        layer.enabled: true
        layer.effect: MultiEffect {
            maskEnabled: true
            maskSource: cupMask
        }
        Behavior on liquid { CAnim {} }
        Behavior on foam { CAnim {} }
    }

    Shape {
        visible: !Theme.world.props
        width: 24
        height: 24
        scale: root.k
        transformOrigin: Item.TopLeft
        preferredRendererType: Shape.CurveRenderer

        ShapePath { // the battery's level, solid like a battery gauge, from the foot (brown crema went unseen on the bar at 16 px)
            id: levelPath
            readonly property real top: 18 - 10.5 * Math.max(0, Math.min(1, root.shown))
            strokeWidth: -1
            fillColor: root.slot !== "battery" || root.shown <= 0 ? "transparent" : root.alert ? Theme.c.cherry : Theme.c.ink
            PathSvg { path: "M6 " + Math.min(levelPath.top, 15.5) + "H15V15.5A2.5 2.5 0 0 1 12.5 18H8.5A2.5 2.5 0 0 1 6 15.5Z" }
        }
        ShapePath {
            strokeColor: Theme.c.ink
            strokeWidth: 2
            fillColor: "transparent"
            capStyle: ShapePath.RoundCap
            joinStyle: ShapePath.RoundJoin
            // the battery adds a terminal on the rim, so it is told from the launcher's plain cup
            PathSvg { path: "M5 6.5h11v9a3.5 3.5 0 0 1-3.5 3.5h-4A3.5 3.5 0 0 1 5 15.5ZM16 8.5h1.4a2.6 2.6 0 0 1 0 5.2H16M3.5 21.5h15" + (root.slot === "battery" ? "M8.5 3.5h4" : "") }
        }
    }
}
