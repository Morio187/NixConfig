import QtQuick
import QtQuick.Layouts
import QtQuick.Shapes
import qs.theme
import qs.components

// One counter object reading out a 0..1 value, then its number and name beside it.
// The `body` outline fills with coffee up to the level, crema line on top, like CremaFill;
// with `dial` it stays empty and a needle sweeps across it instead (the milk thermometer).
RowLayout {
    id: root

    property string body   // 24px-grid outline that holds the level
    property string detail // lines drawn around it that never fill
    property real rim: 3     // the body's top and bottom on the grid, so the level spans exactly the inside
    property real floor: 21
    property bool dial: false
    property real level: 0
    property bool hot: false // past the safe mark: the coffee or the needle turns cherry
    property string value
    property string label

    property real shown: Math.max(0, Math.min(1, level))
    readonly property real line: 1 - shown // where the crema line sits, 0 = brim
    readonly property real angle: (-135 + 270 * shown) * Math.PI / 180

    Behavior on shown { Anim { duration: Theme.anim.slow } }

    spacing: 8

    Item {
        Layout.preferredWidth: 32
        Layout.preferredHeight: 32
        Layout.alignment: Qt.AlignBottom

        // a theme world draws its own object for the reading (its CPU, memory, heat or disk), filling the same way
        PropFill {
            id: own
            anchors.centerIn: parent
            slot: root.label.toLowerCase()
            size: 30
            level: root.shown
            alert: root.hot
        }
        // every object ends at y 21 on the grid; shifted down so it stands on this item's bottom edge
        Shape {
            visible: !own.active
            y: 3
            width: 24
            height: 24
            scale: 32 / 24
            transformOrigin: Item.TopLeft
            preferredRendererType: Shape.CurveRenderer

            ShapePath {
                strokeColor: Theme.c.ink
                strokeWidth: 1.5 // 2px once scaled, like the icons
                joinStyle: ShapePath.RoundJoin
                capStyle: ShapePath.RoundCap
                fillGradient: LinearGradient {
                    y1: root.rim
                    y2: root.floor
                    GradientStop { position: 0; color: Theme.c.sunken }
                    GradientStop { position: root.dial ? 1 : Math.max(0, root.line - 0.001); color: Theme.c.sunken }
                    GradientStop { position: root.dial ? 1 : root.line; color: Theme.c.foam }
                    GradientStop { position: root.dial ? 1 : Math.min(1, root.line + 0.12); color: root.hot ? Theme.c.cherry : Theme.c.liquid }
                    GradientStop { position: 1; color: root.dial ? Theme.c.sunken : root.hot ? Theme.c.cherry : Theme.c.liquid }
                }
                PathSvg { path: root.body }
            }
            ShapePath {
                strokeColor: Theme.c.ink
                strokeWidth: 1.5
                fillColor: "transparent"
                joinStyle: ShapePath.RoundJoin
                capStyle: ShapePath.RoundCap
                PathSvg { path: root.detail }
            }
            // the needle, pivoting at the dial's centre (12, 8)
            ShapePath {
                strokeColor: root.dial ? (root.hot ? Theme.c.cherry : Theme.c.accent) : "transparent"
                strokeWidth: 1.5
                capStyle: ShapePath.RoundCap
                startX: 12
                startY: 8
                PathLine { x: 12 + 4.5 * Math.sin(root.angle); y: 8 - 4.5 * Math.cos(root.angle) }
            }
        }
    }

    ColumnLayout {
        Layout.alignment: Qt.AlignBottom
        Layout.bottomMargin: 4 // the object stands on the shelf, the words' descenders keep off it
        spacing: Theme.world.props ? 1 : -2 // a world's display face may stand taller than the house serif

        Txt {
            display: (Theme.world.weight ?? 400) >= 400 // a thin face loses its strokes at this size
            text: root.value
            color: root.hot ? Theme.c.cherry : Theme.c.ink
            font.pixelSize: Theme.size.label
            font.weight: Font.Medium
        }
        Txt {
            text: root.label
            color: Theme.c.inkSoft
            font.pixelSize: Theme.size.small
        }
    }
}
