import QtQuick
import qs.theme

// A theme world's still surface tile (the well grid, scanlines…), laid once over a panel. No texture in the house look.
Image {
    readonly property string tile: Theme.world.texture
    visible: tile !== ""
    source: visible ? Qt.resolvedUrl(`../theme/textures/${tile}-${Theme.dark ? "espresso" : "latte"}.svg`) : ""
    fillMode: Image.Tile
    horizontalAlignment: Image.AlignLeft
    verticalAlignment: Image.AlignTop
    smooth: false
    asynchronous: true
}
