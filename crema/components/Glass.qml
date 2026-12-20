import QtQuick
import qs.theme

// Frosted panel body. Blur comes from Hyprland's layer rule on the window namespace.
// A theme world may make it solid, square, textured and bevelled (Themes.js, worlds).
Rectangle {
    property bool strong: false

    color: strong ? Theme.c.glassStrong : Theme.c.glass
    radius: Theme.radius
    border.width: Theme.world.bevel ? 1 : Theme.border
    border.color: Theme.c.brass

    Texture {
        anchors.fill: parent
        anchors.margins: parent.border.width + parent.radius / 3
    }
    Trim {
        anchors.fill: parent
        strong: parent.strong
        radius: parent.radius
        edge: parent.border.width
    }
    Bevel {
        visible: Theme.world.bevel
        anchors.fill: parent
        anchors.margins: 1
    }

    Behavior on color { CAnim {} }
    Behavior on border.color { CAnim {} }
}
