import QtQuick
import QtQuick.Effects
import qs.theme
import "../theme/glyphs/Glyphs.js" as Glyphs
import "../theme/glyphs/Brands.js" as Brands

// An app's icon in this world's look (launcher, Alt+Tab rail, bar, tray, notifications).
// A brand app (Firefox, Discord, a JetBrains IDE…) shows its logo as an original drawing in its own colours
// (Brands.js, BrandIcon), in every look, so it reads at a glance whatever the icon theme recolours. Other apps:
// house: the icon as the app ships it. A world with an icon set draws its own tile for the common apps
// (terminal, browser, files, editor, music, chat, settings); other icons keep their own face,
// smooth, and with world.tint in one ink. In a world with props every other app also sits in the world's frame, its own icon
// in its shipped colours inside the frame's opening, so it stays recognisable. The GTK icon theme itself is never touched.
Item {
    id: root

    property string name // icon name or app id: picks the hand-drawn tile
    property alias source: img.source
    property alias sourceSize: img.sourceSize
    readonly property string kind: Glyphs.appKind(name)
    // a drawn tile only where it has room to read (40 px and up: the launcher's shelf); smaller, a world style turns the
    // drawing to noise (a checkered blob for a browser), so the app's own icon sits in the world's frame instead
    // only tools get a drawn tile (a terminal, files, an editor, settings: the function is their face); a browser, a
    // chat or a music app is known by its own icon, and two chat apps on one drawn bubble could not be told apart
    readonly property bool tile: Glyphs.drawnKinds.includes(kind) && width >= 40 && Glyphs.has(Theme.world.glyphs, "app_" + kind)
    readonly property bool framed: tile || !!Theme.world.props // a world frames every app, drawn tile or not
    // the house's fresh brand drawings (no mascot faces, the two Nix apps) also in a look with a set of its own
    readonly property var logo: tile ? null : Brands.of(name, !Theme.world.props || !!rule)
    readonly property int status: tile || logo ? Image.Ready : img.status
    // a tile takes the world's piece colour for that app; without pieces the glyph is drawn in the accent on the screen colour
    readonly property var pieces: Theme.world.pieces
    implicitWidth: img.implicitWidth
    implicitHeight: img.implicitHeight
    // by the app's name, not its kind, so two chat apps on the same tile still differ in colour; a look with a set of its
    // own says which piece each kind of app takes (rule.piece: Great hall's house banners, Light cycle's one neon)
    readonly property var rule: Glyphs.ruleOf(Theme.world.glyphs)
    readonly property color block: !pieces.length ? "transparent" : rule?.piece ? pieces[rule.piece[kind] ?? rule.piece[""]]
        : pieces[[...name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % pieces.length]
    readonly property real share: (width <= 24 ? rule?.appSmall : 0) || (rule?.app ?? 0) // a look's own share of the tile for the app's icon (0: the frame decides)

    Image {
        id: img
        // inside a world's frame the icon shrinks to the frame's opening, but never under 74 % of the tile, where a
        // shipped icon stops reading at list size (a leaf or fish frame may then overlap its edge); bare, it fills the item
        readonly property real inset: !root.framed || root.tile ? 0 : root.width * (1 - (root.share || Math.max(frame.fit * 0.82, 0.74))) / 2
        anchors.fill: parent
        anchors.margins: inset
        anchors.topMargin: inset + root.height * frame.lower // on the frame's optical centre (a banner's body above its tail)
        anchors.bottomMargin: inset - root.height * frame.lower
        z: 1
        visible: !root.tile && !root.logo
        fillMode: Image.PreserveAspectFit
        asynchronous: true
        // never pixelated (the owner: icons stay smooth and high resolution in every world); a world shows in its frame
        layer.enabled: Theme.world.tint !== ""
        layer.effect: Theme.world.tint ? tint : null
    }
    BrandIcon {
        visible: !!root.logo
        anchors.fill: img
        z: 1
        layers: root.logo ?? []
        layer.enabled: Theme.world.tint !== ""
        layer.effect: Theme.world.tint ? tint : null
    }
    // no shipped icon (or it would not load): a plain apps glyph, so no tile is ever an empty frame
    MIcon {
        visible: !root.tile && !root.logo && img.status !== Image.Ready && img.status !== Image.Loading
        anchors.centerIn: parent
        anchors.verticalCenterOffset: root.framed ? root.height * frame.lower : 0
        z: 1
        icon: "apps"
        size: Math.round(root.width * (root.framed ? 0.5 : 0.7))
        color: root.framed ? frame.ink : Theme.c.inkSoft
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
        visible: root.framed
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
            // the drawing's 8 cells span the frame's opening but never under 62 % of the tile: a list row's 24 px tile
            // drew it 8 px wide, an empty-looking frame
            readonly property real span: root.width * Math.max(frame.fit * 0.67, 0.62)
            cell: span / 8.5
            color: frame.ink
        }
    }
}
