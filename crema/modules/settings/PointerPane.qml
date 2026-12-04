import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services
import qs.modules.control

// Pointer speed and scrolling for mice, then the touchpad's own; applied to Hyprland at once, kept in Prefs.
ColumnLayout {
    id: root

    spacing: Theme.gap

    HyprValues {
        id: hv
        paths: ["input.sensitivity", "input.natural_scroll", "input.touchpad.natural_scroll", "input.touchpad.tap_to_click",
            "input.touchpad.disable_while_typing", "input.touchpad.scroll_factor"]
    }

    PageHeader {
        title: "Mouse & touchpad"
        backable: false
    }

    Heading { text: "POINTER" }
    Still {
        icon: "speed"
        title: "Speed"
        sub: "For mice and the touchpad alike"
        Stepper {
            readonly property real v: hv.value("input.sensitivity") ?? 0
            text: (v > 0.05 ? "+" : "") + v.toFixed(1)
            canDown: v > -0.95
            canUp: v < 0.95
            onDown: Prefs.setHypr("input.sensitivity", Math.round(v * 10 - 1) / 10)
            onUp: Prefs.setHypr("input.sensitivity", Math.round(v * 10 + 1) / 10)
        }
    }
    Toggle {
        icon: "swap_vert"
        title: "Natural scrolling with a mouse"
        on: hv.value("input.natural_scroll") ?? false
        onFlip: v => Prefs.setHypr("input.natural_scroll", v)
    }

    Heading { text: "TOUCHPAD" }
    Toggle {
        icon: "swipe_vertical"
        title: "Natural scrolling"
        sub: "The page follows your fingers"
        on: hv.value("input.touchpad.natural_scroll") ?? false
        onFlip: v => Prefs.setHypr("input.touchpad.natural_scroll", v)
    }
    Toggle {
        icon: "touch_app"
        title: "Tap to click"
        on: hv.value("input.touchpad.tap_to_click") ?? false
        onFlip: v => Prefs.setHypr("input.touchpad.tap_to_click", v)
    }
    Toggle {
        icon: "keyboard_hide"
        title: "Off while typing"
        on: hv.value("input.touchpad.disable_while_typing") ?? false
        onFlip: v => Prefs.setHypr("input.touchpad.disable_while_typing", v)
    }
    Still {
        icon: "unfold_more"
        title: "Scroll speed"
        Stepper {
            readonly property real v: hv.value("input.touchpad.scroll_factor") ?? 1
            text: v.toFixed(1) + "×"
            canDown: v > 0.15
            canUp: v < 1.95
            onDown: Prefs.setHypr("input.touchpad.scroll_factor", Math.round(v * 10 - 1) / 10)
            onUp: Prefs.setHypr("input.touchpad.scroll_factor", Math.round(v * 10 + 1) / 10)
        }
    }
}
