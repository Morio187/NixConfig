import QtQuick
import qs.theme
import qs.components
import "../../theme/glyphs/Glyphs.js" as Glyphs

// A theme world's workspace marker: one of the world's own props (Themes.js props.pip, a list rotating by workspace:
// donuts, rings, sabres, paw prints…) drawn smooth in its own colours (Glyphs.paintLayers), so it reads as the thing
// at bar size; a prop without colours is drawn solid in ink. Empty it stays the same shape, dimmed (never
// stippled smaller); with windows it is full strength; focused it pops past its size and settles like the house bean.
Item {
    id: root

    property int index: 0
    property bool focused: false
    property bool occupied: false
    readonly property var list: Theme.world.props?.pip ?? []
    readonly property string set: Theme.world.glyphs || "blocks"
    readonly property string prop: list.length ? list[index % list.length] : ""
    // a look may draw the states apart by shape (HouseLooks.js: prop_door_empty, prop_door_active), not only by strength
    readonly property string form: focused ? "_active" : occupied ? "" : "_empty"
    readonly property string glyph: Glyphs.has(set, prop + form) ? prop + form : prop
    readonly property bool active: glyph !== "" && Glyphs.has(set, glyph)
    readonly property var layers: active ? Glyphs.paintLayers(glyph, set) : []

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
            name: root.active ? root.glyph : "add"
            cell: 1.6
            color: root.focused ? Theme.c.accent : Theme.c.ink
        }
    }
}
