import QtQuick
import qs.theme
import qs.components
import "../../theme/glyphs/Glyphs.js" as Glyphs

// A theme world's workspace marker: one of the world's own props (Themes.js props.pip, a list rotating by workspace:
// donuts, rings, sabres, paw prints…) drawn in its icon set. Empty it stands small in the soft ink, with windows full
// size in ink, focused in the accent, popping past its size and settling like the house bean.
Item {
    id: root

    property int index: 0
    property bool focused: false
    property bool occupied: false
    readonly property var list: Theme.world.props?.pip ?? []
    readonly property string glyph: list.length ? list[index % list.length] : ""
    readonly property bool active: glyph !== "" && Glyphs.has(Theme.world.glyphs, glyph)

    visible: active
    implicitWidth: 16
    implicitHeight: 16

    PixelGlyph {
        anchors.centerIn: parent
        set: Theme.world.glyphs
        name: root.active ? root.glyph : "add"
        heavy: Glyphs.heavy(Theme.world.glyphs, 16)
        cell: Glyphs.style(Theme.world.glyphs).smooth ? 2 : 2
        color: root.focused ? Theme.c.accent : root.occupied ? Theme.c.ink : Theme.c.inkSoft
        scale: root.focused ? 1.12 : root.occupied ? 0.92 : 0.72
        Behavior on scale {
            Anim {
                duration: Theme.anim.normal
                easing.bezierCurve: root.focused ? Theme.anim.overshoot : Theme.anim.curve
            }
        }
        Behavior on color { CAnim { duration: Theme.anim.fast } }
    }
}
