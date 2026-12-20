import QtQuick
import qs.theme
import "../theme/glyphs/Glyphs.js" as Glyphs

// A theme world's own object (Theme.prop: the battery, a gauge, the emblem) drawn in its icon set, filling to
// `level` from the foot like the house mug fills with coffee: the empty part faint, the full part solid. Only
// drawn in a world; the house look keeps its coffee drawings.
Item {
    id: root

    property string slot: "emblem"
    property string glyph: Theme.prop(slot)
    property real level: 1
    property int size: 22
    property color color: Theme.c.ink
    property color fill: alert ? Theme.c.cherry : Theme.c.accent
    property bool alert: false
    readonly property bool active: glyph !== "" && Glyphs.has(Theme.world.glyphs, glyph)
    readonly property real cell: Glyphs.style(Theme.world.glyphs).smooth ? size / 11 : Math.max(1, Math.round(size / 11))

    visible: active
    implicitWidth: size
    implicitHeight: size

    PixelGlyph { // the empty part
        id: base
        anchors.centerIn: parent
        set: Theme.world.glyphs
        name: root.active ? root.glyph : "add"
        cell: root.cell
        color: root.color
        opacity: root.level >= 1 ? 0 : 0.35
    }
    Item { // the full part, cut off at the level
        x: base.x
        width: base.width
        height: base.height * Math.max(0, Math.min(1, root.level))
        y: base.y + base.height - height
        clip: true
        Behavior on height { Anim {} }
        PixelGlyph {
            y: -(base.height - parent.height)
            set: Theme.world.glyphs
            name: root.active ? root.glyph : "add"
            cell: root.cell
            color: root.level >= 1 ? root.color : root.fill
        }
    }
}
