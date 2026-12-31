import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components

// One switch. On = filled roast with a filled icon and "On" text; off = raised with an outline icon.
// compact: single row with the state at the end, for the less detailed switches.
// more: the tile opens a page (chevron at the end) and only the round icon button toggles.
Tap {
    id: root

    // how much of the title fits at the body size (1: all of it), and the scale the row's siblings agreed on
    readonly property real fit: words.width > 0 && natural.width > 0 ? Math.min(1, words.width / natural.width) : 1
    property real titleScale: 1
    TextMetrics {
        id: natural
        text: titleText.text
        font.family: Theme.ui // as Txt's, from the theme (titleText.font would loop through its own size)
        font.weight: Font.Medium
        font.pixelSize: Theme.size.body
    }

    property string icon
    property string title
    property string sub
    property bool on: false
    property bool compact: false
    property bool more: false
    signal iconClicked

    readonly property color fg: on ? Theme.c.accentInk : Theme.c.ink

    Accessible.role: Accessible.Button
    Accessible.name: root.title + (root.sub ? ", " + root.sub : "")

    implicitHeight: compact ? (Theme.world.switch ? 48 : 40) : 56 // a switch mark (33) with even room above and below
    // a look's buttons (Theme.world.button): soft pills, square and calm, heavy bevelled plates, or one of the
    // outlines (inked, pricked, a gable, skewed: Outline.qml draws the face)
    readonly property string button: Theme.world.button
    radius: button === "pill" ? height / 2 : button === "square" ? 0 : Theme.radius

    Rectangle {
        anchors.fill: parent
        z: -2
        radius: root.radius
        color: face.drawn ? "transparent" : root.on ? Theme.c.accent : Theme.c.raised
        border.width: face.drawn ? 0 : root.button === "bevel" ? 2 : Theme.border
        border.color: root.on ? Theme.c.accent : Theme.c.brass

        Outline {
            id: face
            anchors.fill: parent
            kind: root.button
            turn: root.title.length
            fill: root.on ? Theme.c.accent : Theme.c.raised
            line: parent.border.color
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

        Behavior on color { CAnim { duration: Theme.anim.fast } }
        Behavior on border.color { CAnim { duration: Theme.anim.fast } }
    }

    RowLayout {
        anchors.fill: parent
        anchors.topMargin: ["ogee", "ironwork", "airlock", "carton", "ruin", "jigsaw", "noren", "rooftile", "crooked", "timbered", "tracery", "girder", "turf", "collar", "awning"].includes(root.button) ? face.rise : 0 // centred in the body under the point
        anchors.bottomMargin: root.button === "outrigger" ? 7 : 0 // in the hull, above its float
        anchors.leftMargin: root.button === "pill" ? 16 : 12 // clear of a pill's round ends
        anchors.rightMargin: root.button === "pill" ? 16 : 12
        spacing: 10

        // with `more` the icon is its own round button; otherwise clicks fall through to the tile
        Tap {
            Layout.preferredWidth: root.more ? 32 : 22
            Layout.preferredHeight: 32
            Layout.leftMargin: root.more ? -5 : 0
            radius: Theme.r(width / 2)
            enabled: root.more
            opacity: 1
            onClicked: root.iconClicked()

            Rectangle {
                anchors.fill: parent
                z: -2
                visible: root.more
                radius: Theme.r(width / 2)
                color: root.on ? Qt.alpha(Theme.c.accentInk, 0.16) : Theme.c.sunken

                Behavior on color { CAnim { duration: Theme.anim.fast } }
            }
            MIcon {
                anchors.centerIn: parent
                icon: root.icon
                size: 22
                fill: root.on ? 1 : 0
                color: root.fg
            }
        }
        ColumnLayout {
            id: words
            Layout.fillWidth: true
            Layout.preferredWidth: 0 // the row's free width only, never the title's own: its size is read from this width
            spacing: 0

            Txt {
                Layout.fillWidth: true
                Layout.preferredWidth: 0 // its own width never feeds back into the column it is sized from
                Layout.preferredHeight: Math.ceil(natural.height) // nor its height: the size follows the width, and a new line height mid-layout made the row arrange itself again
                verticalAlignment: Text.AlignVCenter
                id: titleText
                text: root.title
                // never under the state beside it (small) while it fits there; below that only when it truly doesn't, to the floor in house x-height (Theme.size.k)
                font.pixelSize: {
                    const s = Math.floor(Theme.size.body * root.titleScale);
                    if (s >= Theme.size.small) return s;
                    if (natural.width * Theme.size.small / Theme.size.body <= words.width) return Theme.size.small;
                    return Math.max(Math.round(Theme.size.body - 3 * Theme.size.k), s);
                }
                elide: Text.ElideRight
                color: root.fg
                font.weight: Font.Medium
            }
            Txt {
                Layout.fillWidth: true
                visible: !root.compact
                text: root.sub
                color: root.fg
                font.pixelSize: Theme.size.small
            }
        }
        Txt {
            visible: root.compact && !mark.visible // the switch shows the state; its word stays for screen readers (Accessible.name)
            Layout.leftMargin: -6 // the state sits closer to its title, so a long title keeps its size
            text: root.sub
            color: root.fg
            font.pixelSize: Theme.size.small
        }
        // a shaped look's switch: the state as a shape too, not only the tile's fill (SwitchMark.qml). In the compact tiles
        // only, in place of the state's word; the tall ones keep the word, and "Bluetooth" its width
        SwitchMark {
            id: mark
            visible: root.compact && kind !== ""
            Layout.preferredWidth: implicitWidth
            Layout.preferredHeight: implicitHeight
            Layout.rightMargin: root.button === "ledges" ? 9 : 0 // the palm clear of the ledge
            on: root.on
            color: root.fg
            ground: root.on ? Theme.c.accent : Theme.c.raised
        }
        MIcon {
            visible: root.more
            Layout.rightMargin: -4
            icon: "chevron_right"
            size: 20
            color: root.fg
        }
    }
}
