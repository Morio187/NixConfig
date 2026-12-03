pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io

// The phone at the counter, through KDE Connect: the first paired phone in reach, its battery, and sending to it.
// Its notifications need nothing here: kdeconnectd posts them as ordinary tickets.
Singleton {
    id: root

    property string device: "" // empty while no paired phone is in reach
    property string name: ""
    property int charge: -1
    property bool charging: false

    function send(paths: var): void {
        for (const p of paths)
            Quickshell.execDetached(["kdeconnect-cli", "-d", device, "--share", p]);
        Notifs.fake(`Sent to ${name}`, paths.map(p => p.split("/").pop()).join(", "), "Phone");
    }
    function sendClipboard(): void {
        Quickshell.execDetached(["sh", "-c", 'kdeconnect-cli -d "$1" --share-text "$(wl-paste --no-newline)"', "sh", device]);
        Notifs.fake(`Sent to ${name}`, "The clipboard is on the phone now.", "Phone");
    }

    Process {
        id: poll
        running: true
        command: ["sh", "-c", 'd=$(kdeconnect-cli -a --id-name-only 2>/dev/null | head -n1); [ -n "$d" ] || exit 0; echo "$d";'
            + ' busctl --user get-property org.kde.kdeconnect "/modules/kdeconnect/devices/${d%% *}/battery" org.kde.kdeconnect.device.battery charge isCharging']
        stdout: StdioCollector {
            onStreamFinished: {
                const l = text.trim().split("\n");
                const d = l[0] ?? "";
                root.device = d.split(" ")[0];
                root.name = d.slice(root.device.length + 1);
                root.charge = l[1]?.startsWith("i ") ? parseInt(l[1].slice(2)) : -1;
                root.charging = l[2] === "b true";
            }
        }
    }
    Timer {
        interval: 60000
        running: true
        repeat: true
        onTriggered: poll.running = true
    }
}
