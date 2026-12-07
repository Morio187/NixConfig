pragma Singleton

import QtQuick
import Quickshell

Singleton {
    id: root

    // Set by the clock's tick, not bound to the clock: a hot reload invalidates the old context first, and a binding
    // the next tick re-runs then writes undefined (the expression is skipped, so ?? can't help). A handler just doesn't run.
    property date now: new Date()
    readonly property int hours: now.getHours()
    readonly property int minutes: now.getMinutes()

    function format(fmt: string): string {
        return Qt.formatDateTime(now, fmt);
    }

    SystemClock {
        precision: SystemClock.Seconds
        onDateChanged: root.now = date
    }
}
