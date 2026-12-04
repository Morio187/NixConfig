import QtQuick
import QtQuick.Layouts
import Quickshell.Io
import qs.theme
import qs.components
import qs.modules.control

// The grounds page (the Nix store and old generations), then every disk and how full it is.
ColumnLayout {
    id: root

    property var disks: [] // [{ at, size, used }] in bytes

    spacing: Theme.gap

    Process {
        running: true
        command: ["df", "-B1", "--output=target,size,used", "-x", "tmpfs", "-x", "devtmpfs", "-x", "efivarfs", "-x", "overlay", "-x", "ramfs"]
        stdout: StdioCollector {
            onStreamFinished: root.disks = text.trim().split("\n").slice(1).map(l => l.trim().split(/\s+/))
                .map(([at, size, used]) => ({ at, size: +size, used: +used }))
        }
    }

    GroundsPage {
        Layout.fillWidth: true
        embedded: true
    }

    Heading { text: "DISKS" }
    Repeater {
        model: root.disks
        Still {
            id: disk
            required property var modelData
            icon: modelData.at === "/" ? "hard_drive" : "folder"
            title: modelData.at
            sub: `${((modelData.size - modelData.used) / 1e9).toFixed(0)} GB free of ${(modelData.size / 1e9).toFixed(0)} GB`
            alert: modelData.used / modelData.size > 0.9
            CremaFill {
                width: 160
                height: 8
                value: disk.modelData.used / disk.modelData.size
            }
        }
    }
}
