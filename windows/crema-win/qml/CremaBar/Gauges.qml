import QtQuick
import QtQuick.Layouts
import CremaWin
import qs.theme
import qs.components

// crema/modules/control/Gauges.qml on Windows: the same kit on its brass shelf, read through psutil (hw.py)
// every two seconds while shown. No milk thermometer: Windows shows no processor heat without a driver.
// The grinder and jar open Task Manager, the knock box Storage settings.
Item {
    id: root

    property bool running: false

    signal open(string page)

    property real cpu: 0
    property real mem: 0
    property real disk: 0

    Layout.fillWidth: true
    implicitHeight: row.implicitHeight + 3

    function read(): void {
        [root.cpu, root.mem, root.disk] = Hw.gauges();
    }

    Timer {
        running: root.running
        interval: 2000
        repeat: true
        triggeredOnStart: true
        onTriggered: root.read()
    }
    // a second look just after opening, so the first reading is not the average of all the time it was shut
    Timer {
        running: root.running
        interval: 300
        onTriggered: root.read()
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
