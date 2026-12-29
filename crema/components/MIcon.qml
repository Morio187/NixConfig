import QtQuick
import qs.theme
import "../theme/glyphs/Glyphs.js" as Glyphs
import "../theme/glyphs/House.js" as House
import "../theme/glyphs/Skeleton.js" as Sk

// Material Symbols Rounded glyph for generic icons (wifi, volume, power...).
// Coffee objects use CoffeeIcon instead.
// A theme world draws its own prop (a smooth drawing, PixelGlyph) where the icon names one;
// the Material glyph stays laid out but transparent, so every row keeps its spacing.
Text {
    id: root

    required property string icon
    property real fill: 0
    property int size: 20

    readonly property bool house: !Theme.world.props // the house look and the café themes that only recolour it
    readonly property string glyph: Theme.icons[icon] ?? (house ? House.swap[icon] : undefined) ?? icon // a café theme may swap the glyph
    // the house draws its own where a Material Symbol doesn't name its thing at 16 px (House.js), and the shared
    // skeletons it names in its pen (House.pen, Skeleton.js), so the bar is one hand
    // the world's set may draw the plain name itself (a look's own set redraws what its swap got wrong), or the swapped one
    readonly property string drawn: Glyphs.has(Theme.world.glyphs, icon) ? icon : Glyphs.has(Theme.world.glyphs, glyph) ? glyph : ""
    // a café look's own set (Matcha's nib) draws over the house's hand, never both
    readonly property bool own: house && drawn === "" && (!!House.of(glyph) || House.pen.includes(glyph) && Sk.has(glyph))
    readonly property var rule: Glyphs.ruleOf(Theme.world.glyphs) // a look's own set also picks its Material Symbols style
    readonly property bool pixel: drawn !== ""

    // hidden under a drawing, a Material glyph still sizes the row (a house drawing's name may be no Material glyph)
    text: pixel || own ? "<font color=\"#00000000\">" + (own ? "circle" : glyph) + "</font>" : glyph
    textFormat: pixel || own ? Text.StyledText : Text.PlainText
    color: Theme.c.ink
    font.family: rule?.font ?? Theme.symbols
    font.pixelSize: size
    font.variableAxes: ({ "FILL": fill, "wght": rule?.weight ?? 400, "opsz": size, "GRAD": 0 })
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
    Loader {
        active: root.own
        x: Math.round((root.width - width) / 2)
        y: Math.round((root.height - height) / 2)
        sourceComponent: HouseGlyph {
            name: root.glyph
            size: root.size
            color: root.color
        }
    }
}
