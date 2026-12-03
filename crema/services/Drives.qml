pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import qs.services as Svc // bare State would be QtQuick's State type

// Removable drives through udisks. A stick going in prints a ticket with Open (the back-door delivery);
// while one is mounted, the bar shows an eject bean that unmounts and powers it off.
Singleton {
    id: root

    // hotplug partitions (or whole sticks without a partition table): { path, disk, label, mount, size }
    property var parts: []
    // one entry per disk with something mounted: { disk, label }
    readonly property var mounted: {
        const out = [];
        for (const p of parts)
            if (p.mount && !out.some(d => d.disk === p.disk))
                out.push({ disk: p.disk, label: p.label });
        return out;
    }
    property bool armed: false // drives already in when the shell starts print no ticket

    function name(p: var): string {
        return p.label ? `“${p.label}”` : `${p.size} drive`;
    }
    function open(path: string): void {
        // xdg-open on a folder: the owner's file manager
        Quickshell.execDetached(["sh", "-c", 'findmnt -n "$1" >/dev/null || udisksctl mount -b "$1" >/dev/null && xdg-open "$(findmnt -no TARGET "$1")"', "sh", path]);
    }
    function eject(disk: string): void {
        ejectProc.disk = disk;
        ejectProc.running = true;
    }

    Process {
        running: true
        command: ["stdbuf", "-oL", "udisksctl", "monitor"]
        stdout: SplitParser {
            onRead: settle.restart()
        }
    }
    // udisks reports a stick in a burst of lines; read the drives once it has settled
    Timer {
        id: settle
        interval: 400
        onTriggered: list.running = true
    }
    Process {
        id: list
        running: true
        command: ["lsblk", "-J", "-l", "-o", "PATH,PKNAME,TYPE,HOTPLUG,LABEL,MOUNTPOINT,SIZE"]
        stdout: StdioCollector {
            onStreamFinished: {
                const devs = JSON.parse(text).blockdevices ?? [];
                const now = devs.filter(d => d.hotplug && (d.type === "part" || (d.type === "disk" && !devs.some(c => c.pkname && d.path.endsWith("/" + c.pkname)))))
                    .map(d => ({ path: d.path, disk: d.type === "disk" ? d.path : "/dev/" + d.pkname, label: d.label ?? "", mount: d.mountpoint ?? "", size: d.size }));
                if (root.armed)
                    for (const p of now.filter(p => !root.parts.some(o => o.path === p.path)))
                        Svc.Notifs.fake("Back-door delivery", `USB drive ${root.name(p)} is in.`, "Drives", {
                            actions: [{ identifier: "open", text: "Open", invoke: () => root.open(p.path) }]
                        });
                root.parts = now;
                root.armed = true;
            }
        }
    }
    Process {
        id: ejectProc
        property string disk: ""
        command: ["sh", "-c", 'for m in $(lsblk -lno PATH,MOUNTPOINT "$1" | awk "\\$2 != \\"\\" {print \\$1}"); do udisksctl unmount -b "$m" || exit 1; done; udisksctl power-off -b "$1"', "sh", disk]
        onExited: code => {
            if (code !== 0)
                Svc.Notifs.fake("Still in use", "An app has a file open on the drive. Close it and eject again.", "Drives");
        }
    }
}
