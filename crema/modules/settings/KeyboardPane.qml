import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.control

// Layout and key repeat, applied to Hyprland at once and kept in Prefs; and the menu of shortcuts.
ColumnLayout {
    id: root

    readonly property var layouts: ["de", "us", "gb", "fr", "es", "it", "ch", "nl", "pl"]
    readonly property var delays: [150, 200, 250, 300, 400, 500, 600, 800]
    readonly property var rates: [15, 20, 25, 30, 35, 40, 50, 60]

    function near(list: var, v: real): int {
        let best = 0;
        list.forEach((x, i) => { if (Math.abs(x - v) < Math.abs(list[best] - v)) best = i; });
        return best;
    }

    spacing: Theme.gap

    HyprValues {
        id: hv
        paths: ["input.kb_layout", "input.repeat_delay", "input.repeat_rate"]
    }

    PageHeader {
        title: "Keyboard"
        backable: false
    }

    Heading { text: "TYPING" }
    Still {
        icon: "language"
        title: "Layout"
        Stepper {
            readonly property int i: Math.max(0, root.layouts.indexOf(hv.value("input.kb_layout") ?? "de"))
            text: (hv.value("input.kb_layout") ?? "…").toUpperCase()
            canDown: i > 0
            canUp: i < root.layouts.length - 1
            onDown: Svc.Prefs.setHypr("input.kb_layout", root.layouts[i - 1])
            onUp: Svc.Prefs.setHypr("input.kb_layout", root.layouts[i + 1])
        }
    }
    Still {
        icon: "hourglass_top"
        title: "Repeat after"
        Stepper {
            readonly property var v: hv.value("input.repeat_delay")
            readonly property int i: root.near(root.delays, v ?? 0)
            text: v === undefined ? "…" : v + " ms"
            canDown: i > 0
            canUp: i < root.delays.length - 1
            onDown: Svc.Prefs.setHypr("input.repeat_delay", root.delays[i - 1])
            onUp: Svc.Prefs.setHypr("input.repeat_delay", root.delays[i + 1])
        }
    }
    Still {
        icon: "fast_forward"
        title: "Repeat rate"
        Stepper {
            readonly property var v: hv.value("input.repeat_rate")
            readonly property int i: root.near(root.rates, v ?? 0)
            text: v === undefined ? "…" : v + "/s"
            canDown: i > 0
            canUp: i < root.rates.length - 1
            onDown: Svc.Prefs.setHypr("input.repeat_rate", root.rates[i - 1])
            onUp: Svc.Prefs.setHypr("input.repeat_rate", root.rates[i + 1])
        }
    }

    Heading { text: "SHORTCUTS" }
    PageRow {
        icon: "keyboard_command_key"
        title: "Keyboard shortcuts"
        sub: Theme.world.props ? "Every key on one card" : "Every key, printed like a menu"
        onClicked: {
            Svc.State.settings = false;
            Svc.State.toggle("cheat");
        }
        MIcon { icon: "chevron_right"; size: 18; color: Theme.c.inkSoft; rightPadding: -6 } // ink, not the glyph box, on the row edge
    }
}
