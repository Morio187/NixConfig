pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io

// The shop's day: when the machine was switched on (the time card) and when the system was last
// rebuilt (the roast date: the system profile link changes on every switch).
Singleton {
    id: root

    property real bootTime: 0  // ms since the epoch
    property real roastTime: 0 // ms since the epoch; 0 until read
    readonly property int roastDays: roastTime > 0 ? Math.floor((Time.now - roastTime) / 86400000) : -1
    readonly property bool stale: roastDays > 14
    readonly property string roastText: roastDays < 0 ? "" : roastDays === 0 ? "Roasted today" : roastDays === 1 ? "Roasted yesterday" : `Roasted ${roastDays} days ago`
    readonly property string shiftText: {
        const min = bootTime > 0 ? Math.floor((Time.now - bootTime) / 60000) : 0;
        return min < 60 ? `On shift ${min} min` : `On shift ${Math.floor(min / 60)} h ${min % 60} min`;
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
