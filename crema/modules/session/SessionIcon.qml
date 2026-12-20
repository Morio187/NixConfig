import QtQuick
import QtQuick.Shapes
import qs.theme
import qs.components
import "../../theme/glyphs/Glyphs.js" as Glyphs

// Power-menu cups on the same 24 grid and 2px round strokes as CoffeeIcon.
//   lid:   takeaway cup with its lid on (lock)
//   moon:  a moon over a resting cup (suspend)
//   upside: cup turned over on the counter (shut down)
//   door:  out of the shop's door to the one next door (reboot into Windows)
// A theme world draws the plain lock, moon, power and door in its own icon set instead of cups.
Item {
    id: root

    required property string name
    property int size: 36
    property color color: Theme.c.ink

    Behavior on color { CAnim { duration: Theme.anim.fast } }

    readonly property var paths: ({
        lid: "M4.5 7h15v3h-15ZM6 10l1.2 10.5h9.6L18 10M10 4h4M7 15h10",
        moon: "M16.5 6.4A4.5 4.5 0 1 1 11.6 1.5 3.5 3.5 0 0 0 16.5 6.4ZM5 13h11v2.5A5.5 5.5 0 0 1 10.5 21h0A5.5 5.5 0 0 1 5 15.5ZM16 14.5h1.2a2.2 2.2 0 0 1 0 4.4H16",
        upside: "M5 19v-5a5.5 5.5 0 0 1 11 0v5ZM16 12h1.2a2.2 2.2 0 0 1 0 4.4H16M3.5 21.5h15",
        door: "M14 21V3H5v18M2.5 21h12M11.5 12v1M16.5 12H22M19.5 9.5 22 12l-2.5 2.5"
    })

    readonly property string own: ({ lid: "lock", moon: "bedtime", upside: "power_settings_new", door: "door_back" })[name] ?? ""
    readonly property bool world: !!Theme.world.props && Glyphs.has(Theme.world.glyphs, own)

    implicitWidth: size
    implicitHeight: size

    PixelGlyph {
        visible: root.world
        anchors.centerIn: parent
        set: Theme.world.glyphs
        name: root.world ? root.own : "add"
        cell: Glyphs.style(Theme.world.glyphs).smooth ? root.size / 9 : Math.max(2, Math.round(root.size / 10))
        color: root.color
    }
    Shape {
        visible: !root.world
        width: 24
        height: 24
        scale: root.size / 24
        transformOrigin: Item.TopLeft
        preferredRendererType: Shape.CurveRenderer

        ShapePath {
            strokeColor: root.color
            strokeWidth: 2
            fillColor: "transparent"
            capStyle: ShapePath.RoundCap
            joinStyle: ShapePath.RoundJoin
            PathSvg { path: root.paths[root.name] ?? "" }
        }
    }
}
