import QtQuick
import qs.theme

// Material Symbols Rounded glyph for generic icons (wifi, volume, power...).
// Coffee objects use CoffeeIcon instead.
Text {
    required property string icon
    property real fill: 0
    property int size: 20

    text: Theme.icons[icon] ?? icon // a café theme may swap the glyph
    color: Theme.c.ink
    font.family: Theme.symbols
    font.pixelSize: size
    font.variableAxes: ({ "FILL": fill, "wght": 400, "opsz": size, "GRAD": 0 })
    renderType: Text.QtRendering

    Behavior on color { CAnim {} }
    Behavior on fill { Anim { duration: Theme.anim.fast } }
}
