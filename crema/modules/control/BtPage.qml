import QtQuick
import QtQuick.Layouts
import Quickshell
import Quickshell.Bluetooth
import qs.theme
import qs.components
import qs.services

// Bluetooth page: the adapter switch, your devices, then devices in range (searched for while the page is open).
// Click a device to connect or disconnect it; a new one pairs first, then connects.
ColumnLayout {
    id: root

    signal back
    property bool embedded: false // shown in Settings: no way back, and room for a longer list

    property BluetoothDevice pairing: null // a new device being paired, to connect once it is

    readonly property var mine: Bt.devices.filter(d => d.paired || d.bonded).sort(rank)
    readonly property var nearby: Bt.devices.filter(d => !d.paired && !d.bonded && d.deviceName !== "").sort(rank)

    function rank(a, b): int {
        return (b.connected - a.connected) || a.name.localeCompare(b.name);
    }
    function glyph(icon: string): string {
        if (icon.startsWith("audio-head"))
            return "headphones";
        if (icon.startsWith("audio"))
            return "speaker";
        return ({
                "input-gaming": "sports_esports",
                "input-mouse": "mouse",
                "input-keyboard": "keyboard",
                "input-tablet": "stylus",
                "phone": "smartphone",
                "computer": "computer",
                "video-display": "tv"
            })[icon] ?? "bluetooth";
    }
    function choose(d): void {
        if (d.connected)
            d.disconnect();
        else if (d.paired || d.bonded)
            d.connect();
        else {
            pairing = d;
            d.pair();
        }
    }
    // Stop only a search this page started: BlueZ refuses (and logs) stopping another client's search.
    property bool searching: false
    function search(on: bool): void {
        if (!Bt.adapter || !Bt.on || on === searching || (on && Bt.adapter.discovering))
            return;
        Bt.adapter.discovering = on;
        searching = on;
    }

    spacing: Theme.gap

    Component.onCompleted: search(true)
    Component.onDestruction: search(false)

    Connections {
        target: Bt
        function onOnChanged(): void {
            if (!Bt.on)
                root.searching = false; // the adapter dropped the search with the power
            root.search(true);
        }
    }
    Connections {
        target: root.pairing
        function onPairedChanged(): void {
            const d = root.pairing;
            if (!d.paired)
                return;
            d.trusted = true; // reconnects on its own next time
            d.connect();
            root.pairing = null;
        }
    }

    PageHeader {
        inset: 8
        title: "Bluetooth"
        onBack: root.back()
        backable: !root.embedded

        BeanSwitch {
            on: Bt.on
            enabled: Bt.adapter !== null
            onClicked: Bt.toggle()
        }
    }

    Flickable {
        id: scroll
        Layout.fillWidth: true
        Layout.preferredHeight: Math.min(contentHeight, root.embedded ? 440 : 360)
        visible: Bt.on && (root.mine.length > 0 || root.nearby.length > 0)
        contentHeight: lists.implicitHeight
        clip: true
        interactive: contentHeight > height
        boundsBehavior: Flickable.StopAtBounds

        ColumnLayout {
            id: lists
            width: scroll.width
            spacing: 0

            Txt {
                visible: root.mine.length > 0
                display: true
                text: "My devices"
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.label
                bottomPadding: 2
            }
            Repeater {
                model: ScriptModel { values: root.mine }
                delegate: deviceRow
            }
            Txt {
                visible: root.nearby.length > 0
                display: true
                text: "Nearby"
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.label
                topPadding: root.mine.length > 0 ? 10 : 0
                bottomPadding: 2
            }
            Repeater {
                model: ScriptModel { values: root.nearby }
                delegate: deviceRow
            }
        }
    }

    Component {
        id: deviceRow

        PageRow {
            id: row

            required property BluetoothDevice modelData
            readonly property int st: modelData.state

            icon: root.glyph(modelData.icon)
            current: modelData.connected
            title: modelData.name
            sub: modelData.pairing ? "Pairing…" : st === BluetoothDeviceState.Connecting ? "Connecting…" : st === BluetoothDeviceState.Disconnecting ? "Disconnecting…" : modelData.connected ? "Connected" : modelData.paired || modelData.bonded ? "Not connected" : ""
            onClicked: root.choose(modelData)

            // battery as a small mug, the way the bar shows the laptop's
            Mug {
                anchors.verticalCenter: parent.verticalCenter
                visible: row.modelData.connected && row.modelData.batteryAvailable
                size: 18
                level: row.modelData.battery
                alert: row.modelData.battery < 0.2
            }
            Txt {
                anchors.verticalCenter: parent.verticalCenter
                visible: row.modelData.connected && row.modelData.batteryAvailable
                display: true
                text: Math.round(row.modelData.battery * 100) + "%"
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.small
            }
        }
    }

    ColumnLayout {
        Layout.alignment: Qt.AlignHCenter
        Layout.topMargin: 8
        Layout.bottomMargin: 8
        visible: !scroll.visible
        spacing: 4

        MIcon {
            Layout.alignment: Qt.AlignHCenter
            icon: Bt.on ? "bluetooth_searching" : "bluetooth_disabled"
            size: 28
            color: Theme.c.inkFaint
        }
        Txt {
            Layout.alignment: Qt.AlignHCenter
            text: Bt.adapter === null ? "No Bluetooth adapter" : Bt.on ? "Looking for devices…" : "Bluetooth is off"
            font.weight: Font.Medium
        }
        Txt {
            Layout.alignment: Qt.AlignHCenter
            visible: Bt.adapter !== null && !Bt.on
            text: "Switch it on to see devices nearby."
            color: Theme.c.inkSoft
        }
    }
}
