pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Bluetooth

Singleton {
    readonly property BluetoothAdapter adapter: Bluetooth.defaultAdapter
    readonly property bool on: adapter?.enabled ?? false
    readonly property list<BluetoothDevice> devices: adapter?.devices.values ?? []
    readonly property list<BluetoothDevice> connected: devices.filter(d => d.connected)

    function toggle(): void {
        if (adapter)
            adapter.enabled = !adapter.enabled;
    }
}
