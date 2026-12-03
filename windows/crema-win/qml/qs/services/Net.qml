pragma Singleton

import QtQuick
import Quickshell
import CremaWin

// crema/services/Net.qml on Windows, with the same names: Wi-Fi's radio and networks from radio.py,
// wired and online from Qt's network information (main.py).
Singleton {
    readonly property var wifi: Wlan.present ? Wlan : null
    readonly property bool wired: Sys.wired
    readonly property bool wifiOn: Wlan.wifiOn
    readonly property var networks: Wlan.networks
    readonly property var active: networks.find(n => n.connected) ?? null
    readonly property bool online: Sys.online
    readonly property string name: wired ? "Wired" : active?.name ?? ""
    readonly property real strength: active?.signalStrength ?? 0 // 0..1

    function toggleWifi(): void { Wlan.toggleWifi() }
    function scan(on: bool): void { Wlan.scan(on) }
}
