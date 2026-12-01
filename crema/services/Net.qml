pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Networking

Singleton {
    id: root

    readonly property list<NetworkDevice> devices: Networking.devices.values
    readonly property WifiDevice wifi: devices.find(d => d.type === DeviceType.Wifi) ?? null
    readonly property NetworkDevice wired: devices.find(d => d.type === DeviceType.Wired && d.connected) ?? null
    readonly property bool wifiOn: Networking.wifiEnabled
    readonly property list<WifiNetwork> networks: wifi?.networks.values ?? []
    readonly property WifiNetwork active: networks.find(n => n.connected) ?? null
    readonly property bool online: wired !== null || active !== null
    readonly property string name: wired ? "Wired" : active?.name ?? ""
    readonly property real strength: active?.signalStrength ?? 0 // 0..1

    function toggleWifi(): void {
        Networking.wifiEnabled = !Networking.wifiEnabled;
    }
    function scan(on: bool): void {
        if (wifi)
            wifi.scannerEnabled = on;
    }
}
