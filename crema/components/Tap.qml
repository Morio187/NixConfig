import QtQuick
import qs.theme

// Pressable area: tinted on hover, dips to 0.92 on press in 70ms. Put content inside.
// Tab reaches it (an accent ring 3 px out shows where) and Enter or Space clicks it.
MouseArea {
    id: root

    property real radius: Theme.radius
    property bool tint: true

    activeFocusOnTab: enabled
    Keys.onReturnPressed: clicked(null)
    Keys.onEnterPressed: clicked(null)
    Keys.onSpacePressed: clicked(null)
    hoverEnabled: true
    cursorShape: enabled ? Qt.PointingHandCursor : Qt.ArrowCursor
    scale: pressed ? 0.92 : 1
    opacity: enabled ? 1 : 0.4

    Behavior on scale { Anim { duration: Theme.anim.tap } }

    Rectangle {
        anchors.fill: parent
        radius: root.radius
        color: Theme.c.ink
        opacity: !root.tint ? 0 : root.pressed ? 0.14 : root.containsMouse ? 0.08 : 0
        z: -1

        Behavior on opacity { Anim { duration: Theme.anim.tap } }
    }

    Rectangle {
        anchors.fill: parent
        anchors.margins: -3
        radius: root.radius + 3
        color: "transparent"
        border.width: 2
        border.color: Theme.c.accent
        visible: root.activeFocus
    }
}
