pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Networking
import qs.services as Svc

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
    // 0..1. var, not real: a reload keeps the old shell alive a moment, and a signal update landing then
    // re-runs this binding in the dying generation, which yields undefined ("Unable to assign [undefined] to double").
    readonly property var strength: active?.signalStrength ?? 0

    function toggleWifi(): void {
        Networking.wifiEnabled = !Networking.wifiEnabled;
    }
    function scan(on: bool): void {
        if (wifi)
            wifi.scannerEnabled = on;
    }

    // Sign in, please: NetworkManager's connectivity check (nmcheck.gnome.org) finds a login page in the way.
    // A plain http address, so the portal can catch it and redirect to its sign-in page.
    Process {
        running: true
        command: ["nmcli", "monitor"]
        stdout: SplitParser {
            onRead: line => {
                if (line.includes("Connectivity is now 'portal'"))
                    Svc.Notifs.fake("Sign in, please", `${root.name || "This network"} wants you to sign in before it lets you online.`, "Wi-Fi", {
                        actions: [{ identifier: "open", text: "Open sign-in page", invoke: () => Qt.openUrlExternally("http://nmcheck.gnome.org/check_network_status.txt") }]
                    });
            }
        }
    }

    // Wi-Fi on the receipt: the joined network as a QR code a phone camera understands (WIFI:T:…;S:…;P:…;;).
    // The password never reaches a command line: nmcli prints it, qrencode reads it on stdin.
    property string qr: ""   // file of the code, "" until printed
    function printWifi(): void {
        qr = "";
        if (wifi)
            secret.running = true;
    }
    function forgetQr(): void {
        qr = "";
        Quickshell.execDetached(["rm", "-f", qrPath]);
    }
    readonly property string qrPath: Quickshell.env("XDG_RUNTIME_DIR") + "/crema-wifi.png"
    Process {
        id: secret
        command: ["sh", "-c", 'c=$(nmcli -g GENERAL.CONNECTION device show "$1") && nmcli -s -g 802-11-wireless-security.key-mgmt,802-11-wireless-security.psk connection show id "$c"', "sh", root.wifi?.name ?? ""]
        stdout: StdioCollector {
            onStreamFinished: {
                const [mgmt, psk] = text.split("\n");
                const esc = s => s.replace(/([\\;,:"])/g, "\\$1");
                encode.payload = `WIFI:T:${mgmt && psk ? "WPA" : "nopass"};S:${esc(root.active?.name ?? "")};${psk ? `P:${esc(psk)};` : ""};`;
                encode.running = true;
            }
        }
    }
    Process {
        id: encode
        property string payload: ""
        stdinEnabled: true
        // dark on cream whatever the palette: some phone cameras miss an inverted code
        command: ["qrencode", "-s", "6", "-m", "2", "--foreground=1C1410", "--background=F4ECDF", "-o", root.qrPath]
        onStarted: {
            write(payload);
            payload = "";
            stdinEnabled = false; // end of input
        }
        onExited: code => {
            stdinEnabled = true;
            if (code === 0)
                root.qr = root.qrPath;
        }
    }
}
