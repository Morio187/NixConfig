import QtQuick
import Quickshell
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services

// Dynamic wallpaper: a thin wash over the wallpaper that follows the day, from the same sunrise and
// sunset (or Back office hours) as latte and espresso. Dawn and dusk are the 45 min each side of them.
// It sits on the Bottom layer (above the wallpaper engine, under every window), takes no input, and
// stays mapped while the pref is on so the counter, made later on the same layer, stays above it.
Scope {
    id: root

    readonly property int now: Time.hours * 60 + Time.minutes
    readonly property int rise: Prefs.sun ? Theme.sun[0] : Prefs.dayFrom * 60
    readonly property int fall: Prefs.sun ? Theme.sun[1] : Prefs.nightFrom * 60
    readonly property string phase: Math.abs(now - rise) < 45 ? "dawn"
        : Math.abs(now - fall) < 45 ? "dusk"
        : now > rise && now < fall ? "day" : "night"
    // rose-gold at dawn, nothing by day, amber at dusk, a deep roast at night
    readonly property color wash: phase === "dawn" ? Qt.rgba(0.91, 0.63, 0.48, 0.14)
        : phase === "dusk" ? Qt.rgba(0.85, 0.47, 0.23, 0.18)
        : phase === "night" ? Qt.rgba(0.08, 0.05, 0.10, 0.38)
        : "transparent"

    Variants {
        model: Prefs.wallTint ? Quickshell.screens : []

        PanelWindow {
            required property var modelData
            screen: modelData
            WlrLayershell.namespace: "crema-tint"
            WlrLayershell.layer: WlrLayer.Bottom
            anchors { top: true; bottom: true; left: true; right: true }
            exclusionMode: ExclusionMode.Ignore
            mask: Region {}
            color: root.wash
            Behavior on color { CAnim {} }
        }
    }
}
