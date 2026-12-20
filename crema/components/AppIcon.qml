import QtQuick
import QtQuick.Effects
import qs.theme
import "../theme/glyphs/Glyphs.js" as Glyphs

// An app's icon in this world's look (launcher, Alt+Tab rail, bar, tray, notifications).
// House: the icon as the app ships it. A world with an icon set draws its own tile for the common apps
// (terminal, browser, files, editor, music, chat, settings); other icons are redrawn on world.pixel cells
// and, with world.tint, in one ink. The GTK icon theme itself is never touched.
Item {
    id: root

    property string name // icon name or app id: picks the hand-drawn tile
    property alias source: img.source
    property alias sourceSize: img.sourceSize
    readonly property string kind: Glyphs.appKind(name)
    readonly property bool tile: kind !== "" && Glyphs.has(Theme.world.glyphs, "app_" + kind)
    readonly property int status: tile ? Image.Ready : img.status
    // a tile takes the world's piece colour for that app; without pieces the glyph is drawn in the accent on the screen colour
    readonly property var pieces: Theme.world.pieces
    implicitWidth: img.implicitWidth
    implicitHeight: img.implicitHeight
    readonly property color block: pieces.length ? pieces[Math.max(0, Glyphs.apps.findIndex(a => a[0] === kind)) % pieces.length] : "transparent"

    Image {
        id: img
        anchors.fill: parent
        visible: !root.tile
        fillMode: Image.PreserveAspectFit
        asynchronous: true
        layer.enabled: Theme.world.pixel > 0 || Theme.world.tint !== ""
        layer.textureSize: Theme.world.pixel > 0 ? Qt.size(Theme.world.pixel, Theme.world.pixel) : Qt.size(0, 0)
        layer.smooth: Theme.world.pixel === 0
        layer.effect: Theme.world.tint ? tint : null
    }
    Component {
        id: tint
        MultiEffect {
            colorization: 1
            colorizationColor: Theme.c.accent
        }
    }

    // with pieces, a lit block; without, a small terminal window: the screen colour edged in the accent
    Rectangle {
        visible: root.tile
        anchors.fill: parent
        radius: Theme.r(4)
        color: root.pieces.length ? root.block : Theme.c.sunken
        border.width: 1
        border.color: root.pieces.length ? Qt.darker(root.block, 1.7) : Theme.c.accent
        antialiasing: false
        Rectangle {
            visible: root.pieces.length > 0
            x: 1
            y: 1
            width: parent.width - 3
            height: Math.max(1, Math.round(parent.height / 12))
            color: Qt.lighter(root.block, 1.45)
        }
    }
    Loader {
        active: root.tile
        x: Math.round((root.width - width) / 2)
        y: Math.round((root.height - height) / 2)
        sourceComponent: PixelGlyph {
            set: Theme.world.glyphs
            name: "app_" + root.kind
            cell: Math.max(1, Math.floor(root.width / 12))
            color: root.pieces.length ? (root.block.hslLightness > 0.55 ? "#15122b" : "#ffffff") : Theme.c.accent
        }
    }
}
