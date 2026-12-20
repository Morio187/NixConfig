import QtQuick
import QtQuick.Layouts
import Quickshell
import Quickshell.Networking
import qs.theme
import qs.components
import qs.services
import qs.services as Svc

// Wi-Fi page, laid out like a phone's settings: the radio switch, saved networks, then the rest in range.
// A secured network asks for its password, which is typed as a row of beans. The joined network can be
// shared as a QR code printed on a receipt.
ColumnLayout {
    id: root

    signal back
    property bool embedded: false // shown in Settings: no way back, and room for a longer list

    // the network whose password is being asked for; the lists step aside while it is set
    property WifiNetwork joining: null
    property bool sent: false // password handed over, waiting for the answer
    property string error: ""
    property bool reveal: false
    property bool sharing: false

    readonly property var named: Net.networks.filter(n => n.name !== "")
    readonly property var saved: named.filter(n => n.known || n.connected).sort(rank)
    readonly property var nearby: named.filter(n => !n.known && !n.connected).sort(rank)

    // connected first, then by bars (so a flickering signal does not reshuffle), then by name
    function rank(a, b): int {
        return (b.connected - a.connected) || (Math.ceil(b.signalStrength * 3) - Math.ceil(a.signalStrength * 3)) || a.name.localeCompare(b.name);
    }
    function isOpen(n): bool {
        return n.security === WifiSecurityType.Open || n.security === WifiSecurityType.Owe;
    }
    function needsPsk(n): bool {
        return [WifiSecurityType.WpaPsk, WifiSecurityType.Wpa2Psk, WifiSecurityType.Sae].includes(n.security);
    }
    function choose(n): void {
        if (n.connected)
            return;
        if (n.known || isOpen(n))
            n.connect();
        else if (needsPsk(n))
            ask(n, "");
        else
            settings(); // enterprise and WEP need more than a password
    }
    function ask(n, why: string): void {
        error = why;
        sent = false;
        reveal = false;
        pass.text = "";
        joining = n;
        Qt.callLater(() => pass.forceActiveFocus());
    }
    function cancel(): void {
        joining = null;
        root.forceActiveFocus(); // Escape travels up to the panel again
    }
    function join(): void {
        if (!joining || pass.text.length < 8 || sent)
            return;
        sent = true;
        error = "";
        joining.connectWithPsk(pass.text);
    }
    function settings(): void {
        Quickshell.execDetached(["nm-connection-editor"]);
        Svc.State.close();
    }
    function reason(r): string {
        switch (r) {
        case ConnectionFailReason.NoSecrets:
            return "Wrong password. Try again.";
        case ConnectionFailReason.WifiAuthTimeout:
            return "The network did not answer. Try again.";
        case ConnectionFailReason.WifiNetworkLost:
            return "The network went out of range.";
        default:
            return "Could not join this network.";
        }
    }

    spacing: Theme.gap

    Component.onCompleted: Net.scan(true)
    Component.onDestruction: {
        Net.scan(false);
        Net.forgetQr();
    }
    function share(on: bool): void {
        sharing = on;
        if (on)
            Net.printWifi();
        else
            Net.forgetQr();
    }

    Connections {
        target: Net
        function onWifiOnChanged(): void {
            Net.scan(Net.wifiOn);
        }
    }
    Connections {
        target: root.joining
        function onConnectionFailed(r): void {
            root.sent = false;
            pass.text = "";
            root.error = root.reason(r);
            shake.restart();
            pass.forceActiveFocus();
        }
        function onConnectedChanged(): void {
            if (root.joining?.connected)
                root.cancel();
        }
    }

    PageHeader {
        inset: 8
        title: root.joining ? root.joining.name : root.sharing ? "Share Wi-Fi" : "Wi-Fi"
        onBack: root.joining ? root.cancel() : root.sharing ? root.share(false) : root.back()
        backable: !root.embedded || root.joining !== null || root.sharing

        BeanSwitch {
            visible: !root.joining && !root.sharing
            on: Net.wifiOn
            onClicked: Net.toggleWifi()
        }
    }

    // ---- networks ----
    Flickable {
        id: scroll
        Layout.fillWidth: true
        Layout.preferredHeight: Math.min(contentHeight, root.embedded ? 440 : 360)
        visible: !root.joining && !root.sharing && Net.wifiOn && root.named.length > 0
        contentHeight: lists.implicitHeight
        clip: true
        interactive: contentHeight > height
        boundsBehavior: Flickable.StopAtBounds

        ColumnLayout {
            id: lists
            width: scroll.width
            spacing: 0

            Txt {
                visible: root.saved.length > 0
                display: true
                text: "Saved"
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.label
                bottomPadding: 2
            }
            Repeater {
                model: ScriptModel { values: root.saved }
                delegate: netRow
            }
            Txt {
                visible: root.nearby.length > 0
                display: true
                text: "Nearby"
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.label
                topPadding: root.saved.length > 0 ? 10 : 0
                bottomPadding: 2
            }
            Repeater {
                model: ScriptModel { values: root.nearby }
                delegate: netRow
            }
        }
    }

    Component {
        id: netRow

        PageRow {
            id: row

            required property WifiNetwork modelData
            property string fail: ""
            readonly property bool busy: modelData.state === ConnectionState.Connecting

            icon: modelData.connected ? "check" : ""
            current: modelData.connected
            title: modelData.name
            sub: modelData.connected ? "Connected" : busy ? "Joining…" : fail
            alert: !modelData.connected && !busy && fail !== ""
            tint: !current
            cursorShape: current ? Qt.ArrowCursor : Qt.PointingHandCursor
            onClicked: {
                fail = "";
                root.choose(modelData);
            }

            Connections {
                target: row.modelData
                function onConnectionFailed(r): void {
                    if (root.joining === row.modelData)
                        return;
                    // a saved password that stopped working: ask for the new one
                    if (r === ConnectionFailReason.NoSecrets && root.needsPsk(row.modelData))
                        root.ask(row.modelData, "The saved password did not work.");
                    else
                        row.fail = root.reason(r);
                }
            }

            MIcon {
                anchors.verticalCenter: parent.verticalCenter
                visible: !root.isOpen(row.modelData)
                icon: "lock"
                size: 14
                color: Theme.c.inkSoft
            }
            MIcon {
                anchors.verticalCenter: parent.verticalCenter
                readonly property real s: row.modelData.signalStrength
                icon: s > 0.66 ? "wifi" : s > 0.33 ? "wifi_2_bar" : "wifi_1_bar"
                size: 18
            }
        }
    }

    // ---- empty states ----
    ColumnLayout {
        Layout.alignment: Qt.AlignHCenter
        Layout.topMargin: 8
        Layout.bottomMargin: 8
        visible: !root.joining && !root.sharing && !scroll.visible
        spacing: 4

        MIcon {
            Layout.alignment: Qt.AlignHCenter
            icon: Net.wifiOn ? "wifi_find" : "wifi_off"
            size: 28
            color: Theme.c.inkFaint
        }
        Txt {
            Layout.alignment: Qt.AlignHCenter
            text: Net.wifiOn ? "Looking for networks…" : "Wi-Fi is off"
            font.weight: Font.Medium
        }
        Txt {
            Layout.alignment: Qt.AlignHCenter
            visible: !Net.wifiOn
            text: "Switch it on to see networks nearby."
            color: Theme.c.inkSoft
        }
    }

    PageRow {
        visible: !root.joining && !root.sharing && Net.active !== null && Net.wired === null
        icon: "qr_code_2"
        title: "Share this Wi-Fi"
        sub: "Print it as a code for a phone to scan"
        onClicked: root.share(true)
    }

    // ---- the Wi-Fi receipt: it feeds out of a slot once the code is printed ----
    Item {
        Layout.fillWidth: true
        Layout.preferredHeight: receipt.height + 8
        visible: root.sharing
        clip: true

        Txt {
            anchors.centerIn: parent
            visible: Net.qr === ""
            text: "Printing…"
            color: Theme.c.inkSoft
        }
        Paper {
            id: receipt
            x: (parent.width - width) / 2
            width: 220
            height: col.implicitHeight + 28
            y: Net.qr !== "" ? 0 : -height
            Behavior on y { Anim { duration: Theme.anim.slow } }

            Column {
                id: col
                anchors.horizontalCenter: parent.horizontalCenter
                y: 14
                spacing: 6

                Txt {
                    anchors.horizontalCenter: parent.horizontalCenter
                    display: true
                    text: "Wi-Fi"
                    color: Theme.c.inkSoft
                    font.pixelSize: Theme.size.label
                }
                Txt {
                    anchors.horizontalCenter: parent.horizontalCenter
                    width: Math.min(implicitWidth, 190)
                    text: Net.active?.name ?? ""
                    font.weight: Font.DemiBold
                }
                Image {
                    anchors.horizontalCenter: parent.horizontalCenter
                    width: 160
                    height: 160
                    source: Net.qr !== "" ? "file://" + Net.qr : ""
                    cache: false
                    smooth: false // a soft-edged code scans worse
                    fillMode: Image.PreserveAspectFit
                }
                Txt {
                    anchors.horizontalCenter: parent.horizontalCenter
                    text: "Point a phone's camera here"
                    color: Theme.c.inkSoft
                    font.pixelSize: Theme.size.small
                }
            }
        }
    }

    PageRow {
        visible: !root.joining && !root.sharing
        icon: "settings"
        title: "Network settings…"
        onClicked: root.settings()

        MIcon {
            anchors.verticalCenter: parent.verticalCenter
            icon: "open_in_new"
            size: 16
            color: Theme.c.inkSoft
            rightPadding: -2 // ink, not the glyph box, on the row edge
        }
    }

    // ---- password ----
    ColumnLayout {
        Layout.fillWidth: true
        visible: root.joining !== null
        spacing: Theme.gap

        Txt {
            Layout.fillWidth: true
            text: "Enter the password"
            color: Theme.c.inkSoft
        }

        // One bean per character, roasting in as they are typed. The eye shows the text instead.
        Rectangle {
            id: field
            Layout.fillWidth: true
            implicitHeight: 44
            radius: Theme.radius
            color: Theme.c.sunken
            border.width: Theme.border
            border.color: root.error !== "" ? Theme.c.cherry : pass.activeFocus ? Theme.c.accent : Theme.c.brass
            transform: Translate { id: nudge }

            readonly property int fit: Math.floor((width - 64) / 15)

            Behavior on border.color { CAnim { duration: Theme.anim.fast } }

            SequentialAnimation {
                id: shake
                Anim { target: nudge; property: "x"; to: -8; duration: Theme.pace * 45 }
                Anim { target: nudge; property: "x"; to: 8; duration: Theme.pace * 45 }
                Anim { target: nudge; property: "x"; to: -6; duration: Theme.pace * 45 }
                Anim { target: nudge; property: "x"; to: 6; duration: Theme.pace * 45 }
                Anim { target: nudge; property: "x"; to: -3; duration: Theme.pace * 45 }
                Anim { target: nudge; property: "x"; to: 0; duration: Theme.pace * 45 }
            }

            MouseArea {
                anchors.fill: parent
                cursorShape: Qt.IBeamCursor
                onClicked: pass.forceActiveFocus()
            }

            TextInput {
                activeFocusOnTab: true
                id: pass
                anchors.left: parent.left
                anchors.right: eye.left
                anchors.leftMargin: 12
                anchors.rightMargin: 4
                anchors.verticalCenter: parent.verticalCenter
                opacity: root.reveal ? 1 : 0 // still takes the keys while hidden
                echoMode: root.reveal ? TextInput.Normal : TextInput.Password
                enabled: !root.sent
                clip: true
                color: Theme.c.ink
                selectionColor: Theme.c.accentSoft
                selectedTextColor: Theme.c.ink
                font.family: Theme.ui
                font.pixelSize: Theme.size.label
                maximumLength: 63
                onTextChanged: if (text !== "") root.error = ""
                onAccepted: root.join()
                Keys.onEscapePressed: root.cancel()
            }

            Txt {
                anchors.left: pass.left
                anchors.verticalCenter: parent.verticalCenter
                visible: pass.text === ""
                text: "Password"
                color: Theme.c.inkFaint
                font.pixelSize: Theme.size.label
            }

            Row {
                anchors.left: pass.left
                anchors.verticalCenter: parent.verticalCenter
                visible: !root.reveal
                spacing: 3

                Repeater {
                    model: Math.max(0, Math.min(pass.text.length, field.fit))

                    CoffeeIcon {
                        required property int index
                        name: "bean"
                        size: 12
                        filled: true
                        color: root.error !== "" ? Theme.c.cherry : Theme.c.accent
                        cutColor: Theme.c.sunken
                        rotation: index % 2 ? 24 : -18 // tipped out of a scoop, not lined up

                        Anim on scale { from: 0.2; to: 1; duration: Theme.anim.fast; easing.bezierCurve: Theme.anim.overshoot }
                    }
                }
            }

            Tap {
                id: eye
                anchors.right: parent.right
                anchors.rightMargin: 4
                anchors.verticalCenter: parent.verticalCenter
                width: 36
                height: 36
                onClicked: root.reveal = !root.reveal

                MIcon {
                    anchors.centerIn: parent
                    icon: root.reveal ? "visibility_off" : "visibility"
                    size: 20
                    color: Theme.c.inkSoft
                }
            }
        }

        Txt {
            Layout.fillWidth: true
            visible: root.error !== ""
            text: root.error
            color: Theme.c.cherry
            font.pixelSize: Theme.size.small
        }

        RowLayout {
            Layout.fillWidth: true
            Layout.topMargin: 4
            spacing: Theme.gap

            Txt {
                Layout.fillWidth: true
                visible: pass.text.length > 0 && pass.text.length < 8
                text: (8 - pass.text.length) + " more to go"
                color: Theme.c.inkFaint
                font.pixelSize: Theme.size.small
            }
            Item { Layout.fillWidth: true; visible: !(pass.text.length > 0 && pass.text.length < 8) }

            Tap {
                implicitWidth: cancelText.implicitWidth + 24
                implicitHeight: 34
                onClicked: root.cancel()

                Txt {
                    id: cancelText
                    anchors.centerIn: parent
                    text: "Cancel"
                    color: Theme.c.accent
                    font.weight: Font.Medium
                }
            }
            Tap {
                implicitWidth: joinText.implicitWidth + 28
                implicitHeight: 34
                enabled: pass.text.length >= 8 && !root.sent
                onClicked: root.join()

                Rectangle {
                    anchors.fill: parent
                    z: -2
                    radius: Theme.radius
                    color: Theme.c.accent
                }
                Txt {
                    id: joinText
                    anchors.centerIn: parent
                    text: root.sent ? "Joining…" : "Join"
                    color: Theme.c.accentInk
                    font.weight: Font.Medium
                }
            }
        }
    }
}
