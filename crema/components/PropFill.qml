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
    readonly property string set: Theme.world.glyphs
    readonly property bool heavy: Glyphs.heavy(set, size) // a fine style drawn fattened at bar size, like MIcon
    readonly property bool active: glyph !== "" && Glyphs.has(set, glyph)
    readonly property real cell: Glyphs.style(set).smooth ? size / 11 : Math.max(1, Math.round(size / 11))

    // shown whole (the emblem, the counter's button, the tray's holder), a prop with its own colours is drawn as the
    // workspaces' painted pixel art; a gauge part way full keeps the fill in the world's style
    readonly property var paint: active && level >= 1 ? Glyphs.paintLayers(glyph) : []

    visible: active
    implicitWidth: size
    implicitHeight: size

    PixelGlyph { // the empty part
        id: base
        anchors.centerIn: parent
        set: root.set
        heavy: root.heavy
        name: root.active ? root.glyph : "add"
        cell: root.cell
        color: root.empty
        opacity: root.level >= 1 ? 0 : 1
        visible: root.paint.length === 0
    }
    Repeater {
        model: root.paint
        PixelGlyph {
            required property var modelData
            anchors.centerIn: parent
            set: "paint"
            name: modelData.name
            cell: Math.max(1, Math.round(root.size / 9))
            color: modelData.edge ? Theme.standOff(modelData.color, Theme.c.surface) : modelData.color
        }
    }
    Item { // the full part, cut off at the level
        visible: root.paint.length === 0
        x: base.x
        width: base.width
        height: base.height * Math.max(0, Math.min(1, root.level))
        y: base.y + base.height - height
        clip: true
        Behavior on height { Anim {} }
        PixelGlyph {
            y: -(base.height - parent.height)
            set: root.set
            heavy: root.heavy
            name: root.active ? root.glyph : "add"
            cell: root.cell
            color: root.level >= 1 ? root.color : root.fill
        }
    }
}
