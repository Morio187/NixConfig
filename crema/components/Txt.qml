import QtQuick
import qs.theme

// Serif text in the current palette. Set `display: true` for Besley numerals/headings.
Text {
    property bool display: false
    // a look whose display face is for titles only (figures: "all") shows every number in its ui face, and one whose
    // display face is hard to read small (displayFrom) its smaller titles too
    readonly property bool titled: display && !(Theme.world.figures === "all" && /\d/.test(text)) && px >= (Theme.world.displayFrom ?? 0)
    property real px: 0 // its size, copied: a binding on font.pixelSize would hang on the whole font, which titled itself changes (a loop)
    onFontChanged: f => px = f.pixelSize
    Component.onCompleted: px = font.pixelSize

    color: Theme.c.ink
    font.family: titled ? Theme.display : Theme.ui
    font.pixelSize: Theme.size.body
    font.features: display ? { "lnum": 1, "tnum": 1 } : {}
    font.capitalization: display && Theme.world.caps ? Font.AllUppercase : Font.MixedCase
    font.letterSpacing: titled ? Theme.world.track : 0
    font.italic: titled && Theme.world.slant
    font.weight: titled && Theme.world.weight ? Theme.world.weight : display && !titled ? Font.Bold : Font.Normal
    renderType: Text.QtRendering
    elide: Text.ElideRight

    Behavior on color { CAnim {} }
}
