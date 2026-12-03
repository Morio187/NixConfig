pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Hyprland
import qs.services as Svc // bare State would be QtQuick's State type

// The shop's day: when the machine was switched on (the time card) and when the system was last
// rebuilt (the roast date: the system profile link changes on every switch). Also the day's receipt.
Singleton {
    id: root

    property real bootTime: 0  // ms since the epoch
    property real roastTime: 0 // ms since the epoch; 0 until read
    readonly property int roastDays: roastTime > 0 ? Math.floor((Time.now - roastTime) / 86400000) : -1
    readonly property bool stale: roastDays > 14
    readonly property string roastText: roastDays < 0 ? "" : roastDays === 0 ? "Roasted today" : roastDays === 1 ? "Roasted yesterday" : `Roasted ${roastDays} days ago`
    readonly property string shiftText: "On shift " + span(bootTime > 0 ? Math.floor((Time.now - bootTime) / 60000) : 0)

    function span(min: int): string {
        return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`;
    }

    // The day's receipt: minutes with the screen unlocked today, and the apps that had focus, sampled each minute.
    // shortcut: an unlocked screen left alone counts too; read the idle time if that skews it.
    readonly property bool receiptToday: receipt.day === Qt.formatDate(Time.now, "yyyy-MM-dd")
    readonly property int openMinutes: receiptToday ? receipt.minutes : 0
    readonly property var topApps: receiptToday ? Object.entries(receipt.apps).sort((a, b) => b[1] - a[1]).slice(0, 3) : [] // [[name, minutes]]
    FileView {
        id: receiptFile
        path: Quickshell.statePath("receipt.json")
        printErrors: false // missing until the first minute
        adapter: JsonAdapter {
            id: receipt
            property string day
            property int minutes
            property var apps: ({})
        }
    }
    Timer {
        interval: 60000
        running: true
        repeat: true
        onTriggered: {
            if (Svc.State.locked)
                return;
            const today = Qt.formatDate(new Date(), "yyyy-MM-dd");
            const apps = receipt.day === today ? Object.assign({}, receipt.apps) : {};
            receipt.minutes = receipt.day === today ? receipt.minutes + 1 : 1;
            receipt.day = today;
            const t = Hyprland.activeToplevel;
            const id = t?.wayland?.appId ?? t?.lastIpcObject?.class ?? "";
            if (id) {
                const name = DesktopEntries.heuristicLookup(id)?.name ?? id;
                apps[name] = (apps[name] ?? 0) + 1;
            }
            receipt.apps = apps;
            receiptFile.writeAdapter();
        }
    }

    function refresh(): void {
        roast.running = true;
    }

    FileView {
        path: "/proc/uptime"
        onLoaded: root.bootTime = Date.now() - parseFloat(text()) * 1000
    }
    Process {
        id: roast
        running: true
        command: ["stat", "-c", "%Y", "/nix/var/nix/profiles/system"]
        stdout: StdioCollector {
            onStreamFinished: root.roastTime = parseInt(text) * 1000
        }
    }
}
