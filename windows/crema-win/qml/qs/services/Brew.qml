pragma Singleton

import QtQuick
import Quickshell
import CremaWin

// Brew timer: a countdown started from the bar cup. The cup drains while it runs; a ticket prints when it ends.
// On Windows: crema/services/Brew.qml, with the ticket sent to Windows as a toast.
Singleton {
    id: root

    property int minutes: 0
    property real end: 0     // ms since epoch
    property int left: 0     // seconds remaining
    readonly property bool running: left > 0
    readonly property real level: minutes > 0 ? left / (minutes * 60) : 0

    function start(min: int): void {
        minutes = min;
        end = Date.now() + min * 60000;
        tick();
    }
    function stop(): void {
        left = 0;
        minutes = 0;
    }
    function tick(): void {
        left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
        if (left === 0) {
            Sys.notify("Your brew is ready", `The ${minutes}-minute timer is done.`);
            minutes = 0;
        }
    }

    Timer {
        running: root.running
        interval: 1000
        repeat: true
        onTriggered: root.tick()
    }
}
