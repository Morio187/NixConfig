import QtQuick
import QtQuick.Layouts
import Quickshell
import Quickshell.Io
import qs.theme
import qs.components

// The counter's kit on a brass shelf: the grinder works as hard as the processor, the bean jar holds
// the memory in use, the milk thermometer reads the processor's heat, the knock box fills like the disk.
// Read every two seconds (the disk once per opening), only while shown.
Item {
    id: root

    property bool running: false

    signal open(string page) // the grinder, jar and thermometer open the orders, the knock box the grounds

    property real cpu: 0
    property real mem: 0
    property real temp: 0
    property real disk: 0
    property string thermPath: ""
    property var last: null // idle and total jiffies at the previous look

    Layout.fillWidth: true
    implicitHeight: row.implicitHeight + 3

    onRunningChanged: if (running) {
        last = null;
        df.running = true;
    }

    Timer {
        running: root.running
        interval: 2000
        repeat: true
        triggeredOnStart: true
        onTriggered: {
            stat.reload();
            meminfo.reload();
            if (root.thermPath !== "")
                therm.reload();
        }
    }
    // a second look just after opening, so the first reading is not the average of all the time it was shut
    Timer {
        running: root.running
        interval: 300
        onTriggered: stat.reload()
    }

    FileView {
        id: stat
        path: "/proc/stat"
        onLoaded: {
            const f = text().split("\n")[0].trim().split(/\s+/).slice(1).map(Number);
            const idle = f[3] + f[4];
            const total = f.reduce((a, b) => a + b, 0);
            if (root.last && total > root.last[1])
                root.cpu = 1 - (idle - root.last[0]) / (total - root.last[1]);
            root.last = [idle, total];
        }
    }
    FileView {
        id: meminfo
        path: "/proc/meminfo"
        onLoaded: {
            const kb = k => Number(text().match(new RegExp(k + ":\\s+(\\d+)"))?.[1] ?? 0);
            const total = kb("MemTotal");
            if (total > 0)
                root.mem = 1 - kb("MemAvailable") / total;
        }
    }
    FileView {
        id: therm
        path: root.thermPath
        printErrors: false
        onLoaded: root.temp = parseInt(text()) / 1000
    }
    Process {
        id: df
        command: ["df", "--output=pcent", "/home"] // / is a tmpfs here
        stdout: StdioCollector {
            onStreamFinished: root.disk = parseInt(text.split("\n")[1]) / 100
        }
    }
    // the processor's sensor; its hwmon number changes between boots
    Process {
        running: true
        command: ["sh", "-c", "for d in /sys/class/hwmon/hwmon*; do case $(cat $d/name) in k10temp|coretemp|zenpower) echo $d/temp1_input; exit;; esac; done"]
        stdout: StdioCollector {
            onStreamFinished: root.thermPath = text.trim()
        }
    }

    RowLayout {
        id: row
        width: parent.width
        spacing: Theme.gap

        Tap {
            Layout.fillWidth: true
            Layout.preferredWidth: 1
            implicitHeight: g0.implicitHeight
            onClicked: root.open("orders")
            Gauge {
                id: g0
                width: parent.width
                // a box mill: crank on top, the drawer filling with grounds
                detail: "M7 11a5 3.5 0 0 1 10 0M12 7.5V4h5.5M11 16.5h2"
                body: "M5 11h14v10H5Z"
                rim: 11
                floor: 21
                level: root.cpu
                value: Math.round(root.cpu * 100) + "%"
                label: "CPU"
            }
        }
        Tap {
            Layout.fillWidth: true
            Layout.preferredWidth: 1
            implicitHeight: g1.implicitHeight
            onClicked: root.open("orders")
            Gauge {
                id: g1
                width: parent.width
                detail: "M7 3h10v3H7Z"
                body: "M6 6h12v12.5a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 6 18.5Z"
                rim: 6
                floor: 21
                level: root.mem
                hot: root.mem > 0.9
                value: Math.round(root.mem * 100) + "%"
                label: "Memory"
            }
        }
        Tap {
            Layout.fillWidth: true
            Layout.preferredWidth: 1
            visible: root.thermPath !== ""
            implicitHeight: g2.implicitHeight
            onClicked: root.open("orders")
            Gauge {
                id: g2
                width: parent.width
                dial: true
                detail: "M12 14v7M12 17h2.5M12.4 8a.4.4 0 1 1-.8 0a.4.4 0 1 1 .8 0"
                body: "M6 8a6 6 0 1 0 12 0a6 6 0 1 0-12 0Z"
                level: (root.temp - 30) / 70 // the dial reads 30 to 100 °C
                hot: root.temp >= 85
                value: Math.round(root.temp) + "°"
                label: "Temp"
            }
        }
        Tap {
            Layout.fillWidth: true
            Layout.preferredWidth: 1
            implicitHeight: g3.implicitHeight
            onClicked: root.open("grounds")
            Gauge {
                id: g3
                width: parent.width
                // a knock box: the bar across its mouth, spent pucks piling up inside
                detail: "M3 8.5h18"
                body: "M5 8.5h14l-1 11a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19.5Z"
                rim: 8.5
                floor: 21
                level: root.disk
                hot: root.disk > 0.9
                value: Math.round(root.disk * 100) + "%"
                label: "Disk"
            }
        }
    }

    // the shelf they stand on
    Rectangle {
        anchors.bottom: parent.bottom
        width: parent.width
        height: 3
        radius: 1.5
        color: Theme.c.brass
    }
}
