pragma Singleton

import QtQuick
import Quickshell

Singleton {
    // ?? because on a hot reload the old clock goes first and these read undefined once
    readonly property date now: clock.date ?? new Date()
    readonly property int hours: clock.hours ?? 0
    readonly property int minutes: clock.minutes ?? 0

    function format(fmt: string): string {
        return Qt.formatDateTime(clock.date, fmt);
    }

    SystemClock {
        id: clock
        precision: SystemClock.Seconds
    }
}
