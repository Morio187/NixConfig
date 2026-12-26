import QtQuick
import qs.theme
import "../theme/glyphs/Glyphs.js" as Glyphs

// A theme world's own object (Theme.prop: the battery, a gauge, the emblem) drawn in its icon set, filling to
// `level` from the foot like the house mug fills with coffee: the empty part in a grey half way from the ink to the
// bar (as an empty workspace), the full part in the fill colour, the look's accent or its own gauge colour
// (Themes.js worlds' gauge, where the accent sits too near that grey). Only
// drawn in a world; the house look keeps its coffee drawings.
Item {
    id: root

    property string slot: "emblem"
    property string glyph: Theme.prop(slot)
    property real level: 1
    property int size: 22
    property color color: Theme.c.ink
    property color empty: Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.5))
    property color fill: alert ? Theme.c.cherry : Theme.world.gauge || Theme.c.accent
    property bool alert: false
    readonly property string set: Theme.world.glyphs
    readonly property bool active: glyph !== "" && Glyphs.has(set, glyph)
    readonly property real cell: size / 10
    // a family's Props.js prop (paint true) fills as the plain Props.js silhouette, so its level reads at bar size
    readonly property string pen: Glyphs.of(set, glyph)?.paint === true ? "props" : set

    // shown whole (the emblem, the counter's button, the tray's holder), a prop with its own colours is drawn as the
    // workspaces' painted drawing; a gauge part way full keeps the fill in the world's style
    readonly property var paint: active && level >= 1 ? Glyphs.paintLayers(glyph, set, size) : []

    visible: active
    implicitWidth: size
    implicitHeight: size

    PixelGlyph { // the empty part
        id: base
        anchors.centerIn: parent
        set: root.pen
        solid: true
        name: root.active ? root.glyph : "add"
        cell: root.cell
        color: root.empty
        gilt: Qt.lighter(root.empty, Theme.dark ? 1.4 : 1.2) // a glint where the cup is empty must not read as fill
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
            cell: root.cell
            color: modelData.edge ? Theme.standOff(modelData.color, Theme.c.surface) : modelData.color
        }
    }
    Item { // the full part: what the prop holds (Glyphs.span), filled from its foot up to the level
        // full, the whole drawing in the ink (the base is hidden then)
        readonly property var span: root.level >= 1 ? ({ top: 0, bottom: 24 }) : Glyphs.span(root.pen, root.glyph, root.size)
        readonly property real px: base.height / 24
        property real cut: (span.bottom - (span.bottom - span.top) * Math.max(0, Math.min(1, root.level))) * px
        visible: root.paint.length === 0 && root.level > 0 // an empty clip would not cut at all
        x: base.x
        y: base.y + cut
        width: base.width
        height: (span.bottom + 1) * px - cut // and the outline under the foot
        clip: true
        Behavior on cut { Anim {} }
        PixelGlyph {
            y: -parent.cut
            set: root.pen
            solid: true
            name: root.active ? root.glyph : "add"
            cell: root.cell
            color: root.level >= 1 ? root.color : root.fill
            gilt: root.level >= 1 ? undefined : Glyphs.lit(root.pen, root.glyph, root.size, root.level).gilt ? root.fill : "transparent"
        }
    }
}
