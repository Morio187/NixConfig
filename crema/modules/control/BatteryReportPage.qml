import QtQuick
import QtQuick.Layouts
import Quickshell.Io
import Quickshell.Services.UPower
import qs.theme
import qs.components

// Battery report: how much the battery holds now against what it was built to hold, how many times it has
// been through a full charge, and the last 7 days of its charge. Read-only; everything comes from UPower.
ColumnLayout {
    id: root

    signal back

    readonly property var dev: UPower.displayDevice
    readonly property bool charging: dev.state === UPowerDeviceState.Charging
    readonly property real now: Date.now() / 1000
    property var points: [] // [{ t, v, s }] oldest first
    property real full: 0 // Wh it holds when full, now
    property real design: 0 // Wh it was built to hold
    property int cycles: 0 // 0 when the firmware doesn't count them
    readonly property int health: design > 0 ? Math.round(full / design * 100) : 0

    // the week's midnights, oldest first, and a weekday under the middle of each day
    readonly property var midnights: {
        const d = new Date(now * 1000);
        d.setHours(0, 0, 0, 0);
        const out = [];
        for (let t = d.getTime() / 1000; t > now - 604800; t -= 86400)
            out.unshift(t);
        return out;
    }

    spacing: Theme.gap

    Process {
        running: true
        command: ["sh", "-c", "p=$(upower -e | grep -m1 battery_) || exit 1; busctl --json=short get-property org.freedesktop.UPower \"$p\" org.freedesktop.UPower.Device EnergyFull EnergyFullDesign ChargeCycles; echo; busctl --json=short call org.freedesktop.UPower \"$p\" org.freedesktop.UPower.Device GetHistory suu charge 604800 400"]
        stdout: StdioCollector {
            onStreamFinished: {
                const lines = text.split("\n").filter(l => l.trim());
                try {
                    root.full = JSON.parse(lines[0]).data;
                    root.design = JSON.parse(lines[1]).data;
                    root.cycles = Math.max(0, JSON.parse(lines[2]).data);
                    const rows = JSON.parse(lines[3]).data[0];
                    root.points = rows.filter(r => r[1] > 0).map(r => ({ t: r[0], v: r[1], s: r[2] })).sort((a, b) => a.t - b.t);
                } catch (e) {}
            }
        }
    }

    PageHeader {
        title: "Battery report"
        onBack: root.back()
    }

    Column {
        Layout.fillWidth: true
        leftPadding: 6

        Txt {
            display: true
            text: root.health > 0 ? root.health + "%" : "–"
            font.pixelSize: Theme.size.large
            font.weight: Font.Medium
            font.features: { "tnum": 1 }
        }
        Txt {
            text: root.health > 100 ? "Holds a little more than it was built for"
                : root.health > 0 ? `Holds ${root.health}% of what it was built for`
                : "The battery doesn't say what it was built for"
            color: Theme.c.inkSoft
            font.pixelSize: Theme.size.small
        }
    }

    ChargeGlass {
        points: root.points
        span: 604800
        now: root.now
        level: root.dev.percentage * 100
        charging: root.charging
        lines: root.midnights.map(t => (t - (root.now - 604800)) / 604800)
        labels: root.midnights.map(t => ({ t: Qt.formatDate(new Date(t * 1000), "ddd"), x: (Math.min(t + 43200, root.now) - (root.now - 604800)) / 604800, a: 0.5 }))
    }

    PageRow {
        tint: false
        cursorShape: Qt.ArrowCursor
        icon: "battery_full"
        title: "Full charge"
        sub: "What it holds today"
        Txt {
            anchors.verticalCenter: parent.verticalCenter
            display: true
            text: `${root.full.toFixed(1)} Wh`
            font.weight: Font.Medium
        }
    }
    PageRow {
        tint: false
        cursorShape: Qt.ArrowCursor
        icon: "factory"
        title: "Design capacity"
        sub: "What it held new"
        Txt {
            anchors.verticalCenter: parent.verticalCenter
            display: true
            text: `${root.design.toFixed(1)} Wh`
            font.weight: Font.Medium
        }
    }
    PageRow {
        visible: root.cycles > 0
        tint: false
        cursorShape: Qt.ArrowCursor
        icon: "autorenew"
        title: "Charge cycles"
        sub: "Full charges it has been through"
        Txt {
            anchors.verticalCenter: parent.verticalCenter
            display: true
            text: root.cycles
            font.weight: Font.Medium
        }
    }
}
