import QtQuick
import qs.theme

// Frosted panel body. Blur comes from Hyprland's layer rule on the window namespace.
Rectangle {
    property bool strong: false

    color: strong ? Theme.c.glassStrong : Theme.c.glass
    radius: Theme.radius
    border.width: Theme.border
    border.color: Theme.c.brass

    Behavior on color { CAnim {} }
    Behavior on border.color { CAnim {} }
}
