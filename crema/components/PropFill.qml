import QtQuick
import qs.theme
import "../theme/glyphs/Glyphs.js" as Glyphs

// A theme world's own object (Theme.prop: the battery, a gauge, the emblem) drawn in its icon set, filling to
// `level` from the foot like the house mug fills with coffee: the empty part in the soft ink (3:1 or more on the
// bar, so a near-empty gauge still reads), the full part in the fill colour. Only
// drawn in a world; the house look keeps its coffee drawings.
Item {
    id: root

    property string slot: "emblem"
    property string glyph: Theme.prop(slot)
    property real level: 1
    property int size: 22
    property color color: Theme.c.ink
    property color empty: Theme.c.inkSoft
    property color fill: alert ? Theme.c.cherry : Theme.c.accent
    property bool alert: false
    // a fine style (dotted, stapled, droplets) turns to dust at bar size: take the plain blocks there, like MIcon
    readonly property string set: Glyphs.legible(Theme.world.glyphs, size)
    readonly property bool active: glyph !== "" && Glyphs.has(set, glyph)
    readonly property real cell: Glyphs.style(set).smooth ? size / 11 : Math.max(1, Math.round(size / 11))

    visible: active
    implicitWidth: size
    implicitHeight: size

    PixelGlyph { // the empty part
        id: base
        anchors.centerIn: parent
        set: root.set
        name: root.active ? root.glyph : "add"
        cell: root.cell
        color: root.empty
        opacity: root.level >= 1 ? 0 : 1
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
            set: root.set
            name: root.active ? root.glyph : "add"
            cell: root.cell
            color: root.level >= 1 ? root.color : root.fill
        }
    }
}
