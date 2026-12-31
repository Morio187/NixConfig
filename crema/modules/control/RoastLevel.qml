import QtQuick
import QtQuick.Layouts
import Quickshell.Services.UPower
import qs.theme
import qs.components

// Power profile as roast strength: one, two or three beans (power saver, balanced, performance).
// Tap a bean to pick that strength. Same tile as a compact QuickToggle.
Rectangle {
    id: root

    // how much of the title fits at the body size (1: all of it), and the scale the row's siblings agreed on
    readonly property real fit: titleText.width > 0 && natural.width > 0 ? Math.min(1, titleText.width / natural.width) : 1
    property real titleScale: 1
    TextMetrics {
        id: natural
        text: titleText.text
        font.family: Theme.ui // as Txt's, from the theme (titleText.font would loop through its own size)
        font.weight: Font.Medium
        font.pixelSize: Theme.size.body
    }

    readonly property int level: PowerProfiles.profile === PowerProfile.Performance ? 3
        : PowerProfiles.profile === PowerProfile.Balanced ? 2 : 1
    // a theme world names the profiles plainly; its money glyph stands in for the beans (CoffeeIcon)
    readonly property var names: Theme.world.props ? ["Power saver", "Balanced", "Performance"] : ["Light roast", "Medium roast", "Dark roast"]
    readonly property var subs: Theme.world.props ? ["Quiet and cool", "Day to day", "Full speed"] : ["Power saver", "Balanced", "Performance"]

    implicitHeight: Theme.world.switch ? 48 : 40 // as tall as the switch tiles beside it (QuickToggle)
    readonly property string button: Theme.world.button // the look's button shape, as QuickToggle's
    radius: button === "pill" ? height / 2 : button === "square" ? 0 : Theme.radius
    color: face.drawn ? "transparent" : Theme.c.raised
    border.width: face.drawn ? 0 : button === "bevel" ? 2 : Theme.border
    border.color: Theme.c.brass
    Behavior on color { CAnim { duration: Theme.anim.fast } }

    Outline { // a button drawn as one of the outlines (QuickToggle's face)
        id: face
        anchors.fill: parent
        z: -1
        kind: root.button
        fill: Theme.c.raised
        edge: Theme.border
        radius: root.radius
        tallFrom: Infinity
        eyelet: false
        plain: true
    }

    Bevel {
        visible: root.button === "bevel"
        anchors.fill: parent
        anchors.margins: 2
        edge: 3
    }
    RowLayout {
        anchors.fill: parent
        anchors.topMargin: ["rooftile", "timbered", "tracery", "girder", "turf", "collar", "awning"].includes(root.button) ? face.rise : 0 // two lines of text, clear of the tiles
        anchors.bottomMargin: root.button === "outrigger" ? 7 : 0 // in the hull, above its float
        anchors.leftMargin: root.button === "pill" ? 12 : 6
        anchors.rightMargin: root.button === "pill" ? 16 : 12
        spacing: 8

        Row {
            spacing: 0

            Repeater {
                model: 3

                Tap {
                    id: bean

                    required property int index
                    readonly property int strength: index + 1

                    width: 24
                    height: 32
                    radius: Theme.radiusSmall
                    enabled: strength < 3 || PowerProfiles.hasPerformanceProfile
                    onClicked: PowerProfiles.profile = [PowerProfile.PowerSaver, PowerProfile.Balanced, PowerProfile.Performance][index]

                    CoffeeIcon {
                        anchors.centerIn: parent
                        name: "bean"
                        size: 18
                        filled: bean.strength <= root.level
                        color: filled ? Theme.c.accent : Theme.c.inkFaint
                        cutColor: Theme.c.raised
                        scale: bean.strength === root.level ? 1.12 : 1
                        Behavior on scale { Anim { duration: Theme.anim.fast; easing.bezierCurve: Theme.anim.overshoot } }
                    }
                }
            }
        }

        ColumnLayout {
            Layout.fillWidth: true
            spacing: 0

            Txt {
                Layout.fillWidth: true
                id: titleText
                text: root.names[root.level - 1]
                font.pixelSize: Math.max(Theme.size.body - 3, Math.floor(Theme.size.body * root.titleScale))
                // a wide face's name shrinks to fit before it is cut
                fontSizeMode: Text.HorizontalFit
                minimumPixelSize: Theme.size.small - 2
                elide: Text.ElideRight
                font.weight: Font.Medium
            }
            Txt {
                Layout.fillWidth: true
                text: root.subs[root.level - 1]
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.small
            }
        }
    }
}
