import QtQuick
import QtQuick.Effects
import QtQuick.Shapes
import Quickshell.Services.UPower
import qs.theme
import qs.components

// Battery as a mug: a crema line level clipped inside the outline. Steam rises while charging.
// The mug is drawn here (24 grid, 2px round strokes like CoffeeIcon) because the stock cup is too shallow to read a level in.
Item {
    id: root

    readonly property var dev: UPower.displayDevice
    property real level: dev.percentage
    property bool charging: dev.state === UPowerDeviceState.Charging
    readonly property int size: 26
    readonly property real k: size / 24 // the cup is drawn on a 24 grid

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

    CremaFill {
        x: cupMask.x
        y: cupMask.y
        width: cupMask.width
        height: cupMask.height
        radius: 0
        vertical: true
        foamWidth: 1
        value: root.level
        readonly property bool low: root.level < 0.15
        liquid: low ? Theme.c.cherry : Theme.c.liquid
        foam: low ? Theme.c.cherry : Theme.c.foam
        layer.enabled: true
        layer.effect: MultiEffect {
            maskEnabled: true
            maskSource: cupMask
        }
        Behavior on liquid { CAnim {} }
        Behavior on foam { CAnim {} }
    }

    Shape {
        width: 24
        height: 24
        scale: root.k
        transformOrigin: Item.TopLeft
        preferredRendererType: Shape.CurveRenderer

        ShapePath {
            strokeColor: Theme.c.ink
            strokeWidth: 2
            fillColor: "transparent"
            capStyle: ShapePath.RoundCap
            joinStyle: ShapePath.RoundJoin
            PathSvg { path: "M5 6.5h11v9a3.5 3.5 0 0 1-3.5 3.5h-4A3.5 3.5 0 0 1 5 15.5ZM16 8.5h1.4a2.6 2.6 0 0 1 0 5.2H16M3.5 21.5h15" }
        }
    }

    component Wisp: Shape {
        id: wisp

        property string d
        property int delay: 0

        width: 24
        height: 24
        scale: root.k
        transformOrigin: Item.TopLeft
        preferredRendererType: Shape.CurveRenderer
        visible: root.charging
        opacity: 0

        ShapePath {
            strokeColor: Theme.c.ink
            strokeWidth: 1.8
            fillColor: "transparent"
            capStyle: ShapePath.RoundCap
            PathSvg { path: wisp.d }
        }

        // the only looping animation: steam rising off a charging cup
        SequentialAnimation {
            running: root.charging
            loops: Animation.Infinite
            PauseAnimation { duration: wisp.delay }
            ParallelAnimation {
                NumberAnimation { target: wisp; property: "y"; from: 2; to: -2; duration: 1500 }
                SequentialAnimation {
                    NumberAnimation { target: wisp; property: "opacity"; to: 1; duration: 500 }
                    NumberAnimation { target: wisp; property: "opacity"; to: 0; duration: 1000 }
                }
            }
        }
    }

    Wisp { d: "M8.5 1.2c-.9 1.1.9 2.1 0 3.4" }
    Wisp { d: "M12.5 1.2c-.9 1.1.9 2.1 0 3.4"; delay: 750 }
}
