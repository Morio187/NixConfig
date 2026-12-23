import QtQuick
import qs.theme
import qs.components
import "../../theme/glyphs/Glyphs.js" as Glyphs

// The power menu's icons: the plain lock, moon, power and door (Material Symbols, or the house's own drawings in
// House.js). The café cups they used to be didn't name the action: a takeaway cup for lock, an upturned cup for shut
// down. The house's reboot-into-Windows is a window inside the turning arrow, and so is a world's whose own set draws
// one; any other world keeps the door.
Item {
    id: root

    required property string name
    property int size: 36
    property color color: Theme.c.ink

    Behavior on color { CAnim { duration: Theme.anim.fast } }

    readonly property string own: ({ lid: "lock", moon: "bedtime", upside: "power_settings_new", door: Theme.world.props && !Glyphs.has(Theme.world.glyphs, "boot_other") ? "door_back" : "boot_other" })[name] ?? ""

    implicitWidth: size
    implicitHeight: size

    MIcon {
        anchors.centerIn: parent
        icon: root.own
        size: root.size
        color: root.color
    }
}
