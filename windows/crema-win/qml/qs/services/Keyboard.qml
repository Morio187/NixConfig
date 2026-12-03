pragma Singleton

import QtQuick
import Quickshell
import CremaWin

// crema/services/Keyboard.qml on Windows: the focused window's layout and the lock keys; hw.py watches them.
Singleton {
    id: root

    readonly property string layout: Hw.layout
    readonly property bool caps: Hw.caps
    readonly property bool num: Hw.num

    signal lockToggled(string key) // "caps" or "num"

    function next(): void { Hw.nextLayout() }

    Connections {
        target: Hw
        function onLockToggled(key: string): void { root.lockToggled(key) }
    }
}
