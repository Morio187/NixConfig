import QtQuick
import QtQuick.Layouts
import Quickshell.Io
import qs.theme
import qs.components
import qs.services
import qs.modules.control

// The screen: how bright, the keyboard's light, and how large everything is drawn (saved in Prefs, and
// never below the 1.25 that tablet mode needs).
ColumnLayout {
    id: root

    readonly property var scales: [1, 1.25, 1.5, 2]
    property string mode: ""

    spacing: Theme.gap

    Process {
        running: true
        command: ["hyprctl", "monitors", "-j"]
        stdout: StdioCollector {
            onStreamFinished: {
                try {
                    const m = JSON.parse(text).find(m => m.name === "eDP-1") ?? JSON.parse(text)[0];
                    root.mode = `${m.width} × ${m.height}, ${Math.round(m.refreshRate)} Hz`;
                } catch (e) {}
            }
        }
    }

    PageHeader {
        title: "Display"
        backable: false
    }

    Heading { text: "BRIGHTNESS" }
    LevelSlider {
        Layout.fillWidth: true
        Layout.rightMargin: 8 // the percentage ends with the rows' values
        icon: Brightness.value < 0.34 ? "brightness_low" : Brightness.value < 0.67 ? "brightness_medium" : "brightness_high"
        value: Brightness.value
        enabled: Brightness.available
        opacity: enabled ? 1 : 0.5
        onMoved: v => Brightness.set(v)
    }
    PageRow {
        visible: Brightness.kbdMax > 0
        icon: "keyboard"
        title: "Keyboard light"
        onClicked: Brightness.cycleKbd()
        Txt {
            text: Brightness.kbd === 0 ? "Off" : `${Brightness.kbd} of ${Brightness.kbdMax}`
            color: Theme.c.inkSoft
        }
    }

    Heading { text: "SCREEN" }
    Still {
        icon: "aspect_ratio"
        title: "Scale"
        sub: Tablet.on ? "Tablet mode draws at 1.25 at least" : ""
        Stepper {
            readonly property int i: root.scales.indexOf(Prefs.scale)
            text: Prefs.scale + "×"
            canDown: i > 0
            canUp: i < root.scales.length - 1
            onDown: Prefs.setScale(root.scales[i - 1])
            onUp: Prefs.setScale(root.scales[i < 0 ? 0 : i + 1])
        }
    }
    Still {
        icon: "monitor"
        title: "Built-in screen"
        Txt {
            text: root.mode
            color: Theme.c.inkSoft
        }
    }
}
