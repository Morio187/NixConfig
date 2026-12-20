import QtQuick
import qs.theme
import "../theme/glyphs/Glyphs.js" as Glyphs

// Material Symbols Rounded glyph for generic icons (wifi, volume, power...).
// Coffee objects use CoffeeIcon instead.
// A theme world with its own icon set draws that set's pixel glyph in the same box instead;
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

    // a world without a glyph for this icon still gets its hard pixel edge
    layer.enabled: !pixel && Theme.world.pixel > 0 && width > 0
    layer.textureSize: Qt.size(Math.ceil(width / 2), Math.ceil(height / 2))
    layer.smooth: false

    Behavior on color { CAnim {} }
    Behavior on fill { Anim { duration: Theme.anim.fast } }

    Loader {
        active: root.pixel
        x: Math.round((root.width - width) / 2)
        y: Math.round((root.height - height) / 2)
        sourceComponent: PixelGlyph {
            readonly property string at: Glyphs.legible(Theme.world.glyphs, root.size) // fine styles read as plain cells when small
            set: at
            name: Glyphs.has(at, root.drawn) ? root.drawn : root.glyph
            cell: Glyphs.style(at).smooth ? root.size / 9 : Math.max(2, Math.round(root.size / 10))
            color: root.color
        }
    }
}
