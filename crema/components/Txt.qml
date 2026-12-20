import QtQuick
import qs.theme

// Serif text in the current palette. Set `display: true` for Besley numerals/headings.
Text {
    property bool display: false

    color: Theme.c.ink
    font.family: display ? Theme.display : Theme.ui
    font.pixelSize: Theme.size.body
    font.features: display ? { "lnum": 1, "tnum": 1 } : {}
    font.capitalization: display && Theme.world.caps ? Font.AllUppercase : Font.MixedCase
    font.letterSpacing: display ? Theme.world.track : 0
    font.italic: display && Theme.world.slant
    font.weight: display && Theme.world.weight ? Theme.world.weight : Font.Normal
    renderType: Text.QtRendering
    elide: Text.ElideRight

    Behavior on color { CAnim {} }
}
