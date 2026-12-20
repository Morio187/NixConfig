import QtQuick
import QtQuick.Layouts
import Quickshell.Io
import Quickshell.Services.UPower
import qs.theme
import qs.components

// Coffee level: the last 24 hours of the battery, drawn as coffee standing in a glass, and how much the
// battery still holds of what it held new. The history is UPower's own; nothing is recorded here.
ColumnLayout {
    id: root

    signal back
    signal room
    signal report
    property bool embedded: false // shown in Settings: no way back, and room for a longer list

    readonly property var dev: UPower.displayDevice
    readonly property var bat: UPower.devices.values.find(d => d.isLaptopBattery) ?? null
    readonly property bool charging: dev.state === UPowerDeviceState.Charging
    readonly property real now: Date.now() / 1000
    property var points: [] // [{ t, v, s }] oldest first, v in percent, s the UPower state (1 charging)

    spacing: Theme.gap

    function span(sec: real): string {
        const m = Math.round(sec / 60);
        return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
    }

    Process {
        running: true
        command: ["sh", "-c", "p=$(upower -e | grep -m1 battery_) && busctl --json=short call org.freedesktop.UPower \"$p\" org.freedesktop.UPower.Device GetHistory suu charge 86400 300"]
        stdout: StdioCollector {
            onStreamFinished: {
                try {
                    const rows = JSON.parse(text).data[0];
                    root.points = rows.filter(r => r[1] > 0).map(r => ({ t: r[0], v: r[1], s: r[2] })).sort((a, b) => a.t - b.t);
                } catch (e) {
                    root.points = [];
                }
            }
        }
    }

    PageHeader {
        title: Theme.world.props ? "Battery" : "Coffee level"
        onBack: root.back()
        backable: !root.embedded
    }

    // the level, large, and how long it lasts
    Column {
        Layout.fillWidth: true
        leftPadding: 6

        Txt {
            display: true
            text: Math.round(root.dev.percentage * 100) + "%"
            font.pixelSize: Theme.size.large
            font.weight: Font.Medium
            font.features: { "tnum": 1 }
        }
        Txt {
            text: root.dev.state === UPowerDeviceState.FullyCharged ? "Full to the brim"
                : root.charging ? (root.dev.timeToFull > 0 ? `Charging · full in ${root.span(root.dev.timeToFull)}` : "Charging")
                : root.dev.timeToEmpty > 0 ? `About ${root.span(root.dev.timeToEmpty)} left` : "On battery"
            color: Theme.c.inkSoft
            font.pixelSize: Theme.size.small
        }
    }

    ChargeGlass { // the day as coffee in a glass
        id: chart
        points: root.points
        now: root.now
        level: root.dev.percentage * 100
        charging: root.charging
        labels: [{ x: 0, t: "24 h ago" }, { x: 1, t: "now" }]
    }

    Row { // the key to the band under the glass
        Layout.alignment: Qt.AlignHCenter
        Layout.topMargin: -chart.height + chart.h - Theme.gap
        Layout.bottomMargin: 2
        spacing: 5
        visible: chart.pts.length > 1
        Rectangle {
            anchors.verticalCenter: parent.verticalCenter
            width: 10
            height: 4
            color: Theme.c.accent
        }
        Txt {
            text: "on the charger"
            color: Theme.c.inkFaint
            font.pixelSize: Theme.size.small
        }
    }

    PageRow {
        visible: !!root.bat?.healthSupported && root.bat.healthPercentage > 0
        tint: false
        cursorShape: Qt.ArrowCursor
        icon: "battery_full"
        title: "Health"
        sub: `Holds ${Math.round(root.bat?.healthPercentage ?? 0)}% of what it held new`
        alert: (root.bat?.healthPercentage ?? 100) < 70
        Txt {
            anchors.verticalCenter: parent.verticalCenter
            display: true
            text: `${(root.bat?.energyCapacity ?? 0).toFixed(1)} Wh`
            font.weight: Font.Medium
        }
    }

    PageRow {
        visible: !root.embedded
        icon: "assignment"
        title: "Battery report"
        sub: "Health, charge cycles, the last 7 days"
        onClicked: root.report()
        MIcon { anchors.verticalCenter: parent.verticalCenter; icon: "chevron_right"; size: 20; color: Theme.c.inkSoft }
    }

    PageRow { // the laptop's own switches; Settings shows them under this page instead
        visible: !root.embedded
        icon: "laptop"
        title: "Machine room"
        sub: "Charge limit, fan, Fn lock, camera"
        onClicked: root.room()
        MIcon { anchors.verticalCenter: parent.verticalCenter; icon: "chevron_right"; size: 20; color: Theme.c.inkSoft }
    }
}
