import QtQuick
import qs.theme
import qs.components
import qs.modules.bar
import qs.services as Svc // bare State would be QtQuick's State type
import "../../theme/Themes.js" as Themes
import "../../theme/glyphs/Glyphs.js" as Glyphs

// One look on the theme selector's shelf: its wallpaper (Steam's preview of the first one downloaded for it, else its
// own colours), its emblem in its own drawing, its name and four of its colours. The card under the pointer or the
// arrow keys is lifted and ringed; the look worn when the shelf opened has a dot; one not bought yet shows its price.
Tap {
    id: root

    property var look
    property bool current: false
    property bool worn: false
    property var previews: ({}) // Workshop id -> preview file (ThemeSelector lists them)
    readonly property string preview: walls.length && previews[walls[0]] ? previews[walls[0]] : ""
    readonly property bool shown: wall.visible || gif.visible
    signal hovered
    signal chosen

    readonly property var world: Themes.worldOf(look.id)
    readonly property var pal: (Theme.dark ? look.espresso : look.latte) ?? Theme.c
    readonly property var walls: Svc.Wall.walls[look.id || "house"] ?? []
    readonly property string emblem: world.props?.emblem ?? ""
    readonly property var layers: emblem ? Glyphs.paintLayers(emblem, world.glyphs) : []

    width: 200
    radius: Theme.radius
    opacity: look.owned ? 1 : 0.7
    onContainsMouseChanged: if (containsMouse) hovered()
    onClicked: chosen()
    Accessible.role: Accessible.Button
    Accessible.name: look.name + (look.owned ? "" : `, ${look.price} ${Theme.moneyMany}, not bought yet`)

    transform: Translate { y: root.current ? -6 : 0; Behavior on y { Anim { duration: Theme.anim.fast } } }

    Rectangle {
        anchors.fill: parent
        z: -1
        radius: root.radius
        color: Theme.c.raised
        border.width: root.current ? 2 : Theme.border
        border.color: root.current ? Theme.c.accent : Theme.c.brass
    }

    // the wallpaper's preview, or where none is downloaded the look's own colours and its world's texture, never a
    // blank card. A gif stands still a third of the way in: many fade in from a black first frame (renowned's did)
    Rectangle {
        id: pane
        x: 8
        y: 8
        width: parent.width - 16
        height: Math.round((parent.height - 70) * 0.9)
        radius: Theme.r(4)
        clip: true
        color: root.pal.surface ?? Theme.c.surface
        Image {
            anchors.fill: parent
            visible: !root.shown && !!root.world.texture
            source: visible ? Qt.resolvedUrl(`../../theme/textures/${root.world.texture}-${Theme.dark ? "espresso" : "latte"}.svg`) : ""
            fillMode: Image.Tile
            opacity: 0.9
        }
        Rectangle {
            anchors.bottom: parent.bottom
            width: parent.width
            height: parent.height * 0.35
            visible: !root.shown
            color: root.pal.accent ?? Theme.c.accent
            opacity: 0.85
        }
        Image {
            id: wall
            anchors.fill: parent
            fillMode: Image.PreserveAspectCrop
            asynchronous: true
            sourceSize: Qt.size(368, 208)
            source: root.preview && !root.preview.endsWith(".gif") ? "file://" + root.preview : ""
            visible: status === Image.Ready
        }
        AnimatedImage {
            id: gif
            anchors.fill: parent
            fillMode: Image.PreserveAspectCrop
            source: root.preview.endsWith(".gif") ? "file://" + root.preview : ""
            playing: false // never animated on the shelf
            visible: status === AnimatedImage.Ready
            // set once loaded: a binding is read while frameCount is still 0, and the load resets it
            onStatusChanged: if (status === AnimatedImage.Ready && frameCount > 2) currentFrame = Math.floor(frameCount / 3)
        }
    }

    // the emblem: a world's prop in its own colours (or its icon set), the house's cup
    Item {
        anchors.horizontalCenter: pane.horizontalCenter
        anchors.verticalCenter: pane.bottom
        width: 40
        height: 40
        Rectangle { anchors.fill: parent; radius: Theme.r(20); color: Theme.c.raised; border.width: 1; border.color: Theme.c.brass }
        Repeater {
            model: root.layers
            PixelGlyph {
                required property var modelData
                anchors.centerIn: parent
                set: "paint"
                name: modelData.name
                cell: 2.4
                color: modelData.color
            }
        }
        PixelGlyph {
            visible: root.emblem !== "" && root.layers.length === 0 && Glyphs.has(root.world.glyphs, root.emblem)
            anchors.centerIn: parent
            set: root.world.glyphs || "blocks"
            name: visible ? root.emblem : "add"
            cell: 2.4
            color: Theme.c.ink
        }
        CoffeeIcon {
            visible: !root.world.props && !root.world.sign
            anchors.centerIn: parent
            name: "cup"
            own: false
            size: 24
            color: Theme.c.ink
        }
        ShapePip {
            visible: !!root.world.sign
            anchors.centerIn: parent
            kind: root.world.sign
            focused: true
        }
    }

    Txt {
        x: 10
        y: pane.y + pane.height + 24
        width: parent.width - 20
        horizontalAlignment: Text.AlignHCenter
        text: root.look.name
        elide: Text.ElideRight
        font.weight: root.current ? Font.DemiBold : Font.Normal
    }
    Row { // four of its colours, or its price when it isn't bought yet
        visible: root.look.owned
        anchors.horizontalCenter: parent.horizontalCenter
        y: pane.y + pane.height + 46
        spacing: 4
        Repeater {
            model: ["surface", "raised", "accent", "ink"]
            Rectangle {
                required property string modelData
                width: 12
                height: 12
                radius: Theme.r(6)
                color: root.pal[modelData] ?? "transparent"
                border.width: 1
                border.color: Theme.c.brass
            }
        }
        Rectangle { visible: root.worn; width: 6; height: 6; radius: 3; color: Theme.c.accent; anchors.verticalCenter: parent.verticalCenter }
    }
    Txt {
        visible: !root.look.owned
        anchors.horizontalCenter: parent.horizontalCenter
        y: pane.y + pane.height + 44
        text: `${root.look.price} ${Theme.moneyMany} · in the club`
        color: Theme.c.inkSoft
        font.pixelSize: Theme.size.small
    }
}
