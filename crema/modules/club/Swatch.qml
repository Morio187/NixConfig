import QtQuick
import qs.theme
import qs.components
import "../../theme/glyphs/Glyphs.js" as Glyphs

// A theme in small: its surface, a raised card, a line of ink and the accent. A theme world shows itself as it is:
// its corners, edge and texture, a word in its display face, and its emblem and money in its own icon set.
Rectangle {
    id: root

    property var p
    property var w: null // Themes.worldOf(id), or null for the house look
    property bool dark: false
    readonly property bool world: !!w?.props
    readonly property real k: w ? w.round : 1 // the world's corners, times the house's

    width: 96
    height: 80
    radius: 8 * k
    color: p.surface
    border.width: world ? Math.max(1, w.border) : 1
    border.color: world ? (p.brass ?? p.inkSoft) : Qt.rgba(0, 0, 0, 0.08)
    clip: true

    Image { // the world's texture, as on every panel
        visible: root.world && root.w.texture !== ""
        anchors.fill: parent
        anchors.margins: root.border.width
        source: visible ? Qt.resolvedUrl(`../../theme/textures/${root.w.texture}-${root.dark ? "espresso" : "latte"}.svg`) : ""
        fillMode: Image.Tile
        smooth: false
        asynchronous: true
    }
    Rectangle {
        x: 8
        y: 8
        width: parent.width - 16
        height: 30
        radius: 4 * root.k
        color: root.p.raised
        Rectangle { visible: !root.world; x: 6; y: 7; width: 40; height: 5; radius: 2.5 * root.k; color: root.p.ink }
        Rectangle { visible: !root.world; x: 6; y: 17; width: 28; height: 4; radius: 2 * root.k; color: root.p.inkSoft }
        Text { // a word in the world's display face
            visible: root.world
            x: 6
            anchors.verticalCenter: parent.verticalCenter
            text: root.world && root.w.caps ? "AA" : "Aa"
            font.family: root.world ? root.w.display : ""
            font.pixelSize: 17
            font.italic: root.world && root.w.slant
            font.weight: root.world && root.w.weight ? root.w.weight : Font.Normal
            color: root.p.ink
        }
        PixelGlyph { // its money
            visible: root.world && Glyphs.has(root.w.glyphs, root.w.props.money[2])
            anchors.right: parent.right
            anchors.rightMargin: 6
            anchors.verticalCenter: parent.verticalCenter
            set: root.world ? root.w.glyphs : "blocks"
            name: visible ? root.w.props.money[2] : "add"
            cell: Glyphs.style(set).smooth ? 2 : 2
            color: root.p.accent
        }
    }
    Rectangle {
        x: 8
        y: 48
        width: 44
        height: 20
        radius: 10 * root.k
        color: root.p.accent
        Rectangle { anchors.centerIn: parent; width: 22; height: 4; radius: 2 * root.k; color: root.p.accentInk }
    }
    PixelGlyph { // its emblem
        visible: root.world && Glyphs.has(root.w.glyphs, root.w.props.emblem)
        x: root.width - width - 10
        y: 44 + (28 - height) / 2
        set: root.world ? root.w.glyphs : "blocks"
        name: visible ? root.w.props.emblem : "add"
        cell: Glyphs.style(set).smooth ? 2.6 : 3
        color: root.p.ink
    }
}
