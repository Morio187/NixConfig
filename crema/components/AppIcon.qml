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

    // the tile's frame in this world: a lit block, a terminal window, a riveted block, a slot… (AppFrame)
    AppFrame {
        id: frame
        visible: root.tile
        anchors.fill: parent
        block: root.pieces.length ? root.block : Theme.c.accent
    }
    Loader {
        active: root.tile
        x: Math.round((root.width - width) / 2)
        y: Math.round((root.height - height) / 2 + root.height * frame.lower)
        sourceComponent: PixelGlyph {
            set: Theme.world.glyphs
            name: "app_" + root.kind
            cell: Glyphs.style(Theme.world.glyphs).smooth ? root.width * frame.fit / 12 : Math.max(1, Math.floor(root.width * frame.fit / 12))
            color: frame.ink
        }
    }
}
