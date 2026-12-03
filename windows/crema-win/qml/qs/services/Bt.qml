pragma Singleton

import QtQuick
import Quickshell
import CremaWin

// crema/services/Bt.qml on Windows, with the same names; radio.py reads the radio and the devices.
Singleton {
    readonly property var adapter: Blue.present ? Blue : null
    readonly property bool on: Blue.on
    readonly property var devices: Blue.devices
    readonly property var connected: devices.filter(d => d.connected)

    function toggle(): void { Blue.toggle() }
}
