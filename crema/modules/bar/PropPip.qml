import QtQuick
import qs.theme
import qs.components
import "../../theme/glyphs/Glyphs.js" as Glyphs

// A theme world's workspace marker: one of the world's own props (Themes.js props.pip, a list rotating by workspace:
// donuts, rings, sabres, paw prints…) drawn smooth in its own colours (Glyphs.paintLayers), so it reads as the thing
// at bar size; a prop without colours is drawn solid in ink. Empty it stays the same shape, dimmed (never
// stippled smaller); with windows it is full strength; focused it pops past its size and settles like the house bean.
// A set that draws a mark's empty and active forms (name_empty, name_active: the house family) shows them.
Item {
    id: root

    property int index: 0
    property bool focused: false
    property bool occupied: false
    readonly property var list: Theme.world.props?.pip ?? []
    readonly property string glyph: list.length ? list[index % list.length] : ""
    readonly property string set: Theme.world.glyphs || "blocks"
    readonly property bool active: glyph !== "" && Glyphs.has(set, glyph)
    // a set of its own shows an empty workspace in one colour, its colours only where there are windows
    readonly property var layers: active && (focused || occupied || !Glyphs.ruleOf(set)) ? Glyphs.paintLayers(glyph, set, 16) : []
    readonly property string form: glyph + (focused ? "_active" : occupied ? "" : "_empty")

    visible: active
    implicitWidth: 16
    implicitHeight: 16

    Item {
        anchors.centerIn: parent
        width: 16
        height: 16
        opacity: root.focused || root.occupied ? 1 : 0.62
        scale: root.focused ? 1.15 : root.occupied ? 1 : 0.9
        Behavior on opacity { Anim { duration: Theme.anim.fast } }
        Behavior on scale {
            Anim {
                duration: Theme.anim.normal
                easing.bezierCurve: root.focused ? Theme.anim.overshoot : Theme.anim.curve
            }
        }

        Repeater {
            model: root.layers
            PixelGlyph {
                required property var modelData
                anchors.centerIn: parent
                set: "paint"
                name: modelData.name
                cell: 1.6
                // the silhouette keeps 4.5:1 on the bar (2:1 still when dimmed): lighter or darker in its own hue
                color: modelData.edge ? Theme.standOff(modelData.color, Theme.c.surface) : modelData.color
            }
        }
        PixelGlyph { // no colours for this prop: solid in the ink
            solid: true
            visible: root.layers.length === 0
            anchors.centerIn: parent
            set: root.set
            name: !root.active ? "add" : Glyphs.has(root.set, root.form) ? root.form : root.glyph
            cell: 1.6
            // an empty workspace of a family drawn in its pen (paint true: the nib and painted families) recedes in a grey
            // half way to the bar, on either ground; the pen's full ink outshone the painted ones beside it
            color: root.focused ? Theme.c.accent : !root.occupied && Glyphs.of(root.set, root.glyph)?.paint === true
                ? Qt.tint(Theme.c.surface, Qt.rgba(Theme.c.ink.r, Theme.c.ink.g, Theme.c.ink.b, 0.5)) : Theme.c.ink
        }
    }
}
