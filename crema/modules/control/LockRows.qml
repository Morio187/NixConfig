import QtQuick
import QtQuick.Layouts
import qs.theme
import qs.services

// How long the counter waits before locking, then before the screen goes dark: the back office's and
// Settings' battery pane's.
ColumnLayout {
    id: root

    readonly property var minutes: [1, 2, 3, 5, 10, 15, 20, 30, 45, 60]

    // the next value in the list from the current one, either way, held inside the list
    function step(list: var, now: int, dir: int): int {
        const i = dir > 0 ? list.findIndex(v => v > now) : list.findLastIndex(v => v < now);
        return i < 0 ? now : list[i];
    }

    Layout.fillWidth: true
    spacing: Theme.gap

    Still {
        icon: "lock"
        title: "Lock after"
        Stepper {
            readonly property int m: Math.round(Prefs.lockAfter / 60)
            text: m + " min"
            canDown: m > root.minutes[0]
            canUp: m < root.minutes[root.minutes.length - 1]
            onDown: Prefs.set("lockAfter", root.step(root.minutes, m, -1) * 60)
            onUp: {
                const v = root.step(root.minutes, m, 1) * 60;
                Prefs.set("lockAfter", v);
                if (Prefs.offAfter < v) // the screen never goes dark before the lock
                    Prefs.set("offAfter", v);
            }
        }
    }
    Still {
        icon: "monitor"
        title: "Screen off after"
        Stepper {
            readonly property int m: Math.round(Prefs.offAfter / 60)
            text: m + " min"
            canDown: m > Math.round(Prefs.lockAfter / 60)
            canUp: m < root.minutes[root.minutes.length - 1]
            onDown: Prefs.set("offAfter", root.step(root.minutes, m, -1) * 60)
            onUp: Prefs.set("offAfter", root.step(root.minutes, m, 1) * 60)
        }
    }
}
