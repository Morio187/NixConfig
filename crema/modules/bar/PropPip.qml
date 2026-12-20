import QtQuick
import qs.theme
import qs.components
import "../../theme/glyphs/Glyphs.js" as Glyphs

// A theme world's workspace marker: one of the world's own props (Themes.js props.pip, a list rotating by workspace:
// donuts, rings, sabres, paw prints…) as crisp pixel art in its own colours (Glyphs.paints), so it reads as the thing
// at bar size; a prop without colours is drawn in solid cells in ink. Empty it stays the same shape, dimmed (never
// stippled smaller); with windows it is full strength; focused it pops past its size and settles like the house bean.
Item {
    id: root

    property int index: 0
    property bool focused: false
    property bool occupied: false
    readonly property var list: Theme.world.props?.pip ?? []
    readonly property string glyph: list.length ? list[index % list.length] : ""
    readonly property bool active: glyph !== "" && Glyphs.has("blocks", glyph)
    readonly property var layers: active ? Glyphs.paintLayers(glyph) : []

    function lum(c: color): real {
        const f = v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
    }
    function contrast(a: color, b: color): real {
        const x = lum(a), y = lum(b);
        return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    }

    // a colour moved in lightness, its hue and saturation kept, until it stands 4.5:1 off the bar (the ink if it never does)
    function standOff(c: color): color {
        const bar = Theme.c.surface, up = lum(bar) < 0.18;
        for (let i = 0, l = c.hslLightness; i <= 14; i++, l += up ? 0.04 : -0.04) {
            const t = Qt.hsla(c.hslHue, c.hslSaturation, Math.max(0, Math.min(1, l)), 1);
            if (contrast(t, bar) >= 4.5)
                return t;
        }
        return Theme.c.ink;
    }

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
                cell: 2
                // the silhouette keeps 4.5:1 on the bar (2:1 still when dimmed): lighter or darker in its own hue
                color: modelData.edge ? root.standOff(modelData.color) : modelData.color
            }
        }
        PixelGlyph { // no colours for this prop: solid cells in the ink
            visible: root.layers.length === 0
            anchors.centerIn: parent
            set: "blocks"
            name: root.active ? root.glyph : "add"
            cell: 2
            color: root.focused ? Theme.c.accent : Theme.c.ink
        }
    }
}
