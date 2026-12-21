import QtQuick
import qs.theme
import "../theme/glyphs/Glyphs.js" as Glyphs

// Material Symbols Rounded glyph for generic icons (wifi, volume, power...).
// Coffee objects use CoffeeIcon instead.
// A theme world draws its own prop (a smooth drawing, PixelGlyph) where the icon names one;
// the Material glyph stays laid out but transparent, so every row keeps its spacing.
Text {
    id: root

    required property string icon
    property real fill: 0
    property int size: 20

    readonly property string glyph: Theme.icons[icon] ?? icon // a café theme may swap the glyph
    // the world's set may draw the swapped glyph, or else the plain one
    readonly property string drawn: Glyphs.has(Theme.world.glyphs, glyph) ? glyph : Glyphs.has(Theme.world.glyphs, icon) ? icon : ""
    readonly property bool pixel: drawn !== ""

    text: pixel ? "<font color=\"#00000000\">" + glyph + "</font>" : glyph
    textFormat: pixel ? Text.StyledText : Text.PlainText
    color: Theme.c.ink
    font.family: Theme.symbols
    font.pixelSize: size
    font.variableAxes: ({ "FILL": fill, "wght": 400, "opsz": size, "GRAD": 0 })
    renderType: Text.QtRendering

    Behavior on color { CAnim {} }
    Behavior on fill { Anim { duration: Theme.anim.fast } }

    Loader {
        active: root.pixel
        x: Math.round((root.width - width) / 2)
        y: Math.round((root.height - height) / 2)
        sourceComponent: PixelGlyph {
            readonly property string at: Theme.world.glyphs
            set: at
            name: Glyphs.has(at, root.drawn) ? root.drawn : root.glyph
            cell: root.size / 10
            color: root.color
        }
    }
}
