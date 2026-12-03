pragma Singleton

import QtQuick

// crema/services/Time.qml without Quickshell's SystemClock: the same now / hours / minutes / format().
QtObject {
    id: root

    property date now: new Date()
    readonly property int hours: now.getHours()
    readonly property int minutes: now.getMinutes()

    function format(fmt: string): string {
        return Qt.formatDateTime(now, fmt);
    }

    property Timer tick: Timer {
        interval: 1000
        running: true
        repeat: true
        onTriggered: root.now = new Date()
    }
}
