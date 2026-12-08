import QtQuick
import qs.theme
import qs.components

// A thing on the counter that is also a control: it lifts under the pointer, dips when pressed, and carries
// its name on a tag below; picked, the tag turns to the accent. Draw the thing inside, on an art-sized item.
Tap {
    id: root

    property string label
    property bool picked: false
    property bool lifts: true // rises under the pointer
    property real artWidth: 60
    property real artHeight: 60
    default property alias art: body.data

    tint: false
    opacity: 1 // a prop that will not work yet stays solid; its tag says why
    implicitWidth: Math.max(artWidth, tag.width)
    implicitHeight: artHeight + 30

    Item {
        id: body
        anchors.horizontalCenter: parent.horizontalCenter
        width: root.artWidth
        height: root.artHeight
        y: root.lifts && root.containsMouse && root.enabled ? -4 : 0
        Behavior on y { Anim { duration: Theme.anim.fast } }
    }
    Rectangle {
        id: tag
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.bottom: parent.bottom
        width: name.implicitWidth + 14
        height: 20
        radius: 10
        color: root.picked ? Theme.c.accent : root.containsMouse ? Theme.c.surface : "transparent"
        Behavior on color { CAnim { duration: Theme.anim.fast } }
        Txt {
            id: name
            anchors.centerIn: parent
            text: root.label
            font.pixelSize: Theme.size.small
            font.weight: root.picked ? Font.DemiBold : Font.Medium
            color: root.picked ? Theme.c.accentInk : Theme.c.ink
        }
    }
}
