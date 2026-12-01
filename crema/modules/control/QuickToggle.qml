import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components

// One switch. On = filled roast with a filled icon and "On" text; off = raised with an outline icon.
// compact: single row with the state at the end, for the less detailed switches.
Tap {
    id: root

    property string icon
    property string title
    property string sub
    property bool on: false
    property bool compact: false

    readonly property color fg: on ? Theme.c.accentInk : Theme.c.ink

    implicitHeight: compact ? 40 : 56

    Rectangle {
        anchors.fill: parent
        z: -2
        radius: root.radius
        color: root.on ? Theme.c.accent : Theme.c.raised
        border.width: Theme.border
        border.color: root.on ? Theme.c.accent : Theme.c.brass

        Behavior on color { CAnim { duration: Theme.anim.fast } }
        Behavior on border.color { CAnim { duration: Theme.anim.fast } }
    }

    RowLayout {
        anchors.fill: parent
        anchors.leftMargin: 12
        anchors.rightMargin: 12
        spacing: 10

        MIcon {
            icon: root.icon
            size: 22
            fill: root.on ? 1 : 0
            color: root.fg
        }
        ColumnLayout {
            Layout.fillWidth: true
            spacing: 0

            Txt {
                Layout.fillWidth: true
                text: root.title
                color: root.fg
                font.pixelSize: Theme.size.body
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
            visible: root.compact
            text: root.sub
            color: root.fg
            font.pixelSize: Theme.size.small
        }
    }
}
