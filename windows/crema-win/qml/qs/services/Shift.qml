pragma Singleton

import QtQuick
import Quickshell
import CremaWin

// crema/services/Shift.qml on Windows: the time card from the boot time. No roast date: there is no
// system rebuild to date on Windows.
Singleton {
    readonly property real bootTime: Hw.bootTime
    readonly property real roastTime: 0
    readonly property bool stale: false
    readonly property string roastText: ""
    readonly property string shiftText: {
        const min = Math.floor((Time.now - bootTime) / 60000);
        return min < 60 ? `On shift ${min} min` : `On shift ${Math.floor(min / 60)} h ${min % 60} min`;
    }

    function refresh(): void {}
}
