import QtQuick
import QtQuick.Layouts
import Quickshell
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services
import qs.services as Svc

// Control centre: date and latte/espresso switch, quick toggles, volume and brightness,
// now playing and notification history. Drops from under the top-right bar island.
PanelWindow {
    id: win

    readonly property bool shown: Svc.State.open === "control"
    // Opening waits for the first presented frame so the compositor does not show it mid-animation.
    property bool presented: false
    readonly property bool opening: shown && presented
    property real t: opening ? 1 : 0   // 0..1 open progress, drives the drop and fade

    Behavior on t {
        Anim {
            duration: win.opening ? Theme.anim.normal : Theme.anim.fast
            easing.bezierCurve: win.opening ? Theme.anim.curve : Theme.anim.exit
        }
    }

    visible: shown || t > 0
    onVisibleChanged: if (!visible) presented = false
    Connections {
        target: catcher.Window.window
        function onFrameSwapped(): void {
            if (win.visible)
                win.presented = true;
        }
    }
    Timer {
        running: win.shown && !win.presented
        interval: 80
        onTriggered: win.presented = true
    }
    color: "transparent"
    anchors { top: true; bottom: true; left: true; right: true }
    exclusionMode: ExclusionMode.Ignore
    WlrLayershell.namespace: "crema-control"
    WlrLayershell.layer: WlrLayer.Overlay
    WlrLayershell.keyboardFocus: shown ? WlrKeyboardFocus.Exclusive : WlrKeyboardFocus.None
    // While it fades out, clicks already belong to whatever is underneath.
    mask: Region { item: win.shown ? catcher : null }

    Item {
        id: catcher
        anchors.fill: parent
        focus: true
        Keys.onEscapePressed: Svc.State.close()

        MouseArea {
            anchors.fill: parent
            onPressed: Svc.State.close()
        }

        Glass {
            id: panel
            strong: true
            width: 400
            height: col.implicitHeight + 2 * Theme.pad
            x: parent.width - width - 10
            y: 10 + Theme.barHeight + 6 - (1 - win.t) * 10
            opacity: win.t

            // Clicks on the panel body must not fall through to the catcher.
            MouseArea { anchors.fill: parent }

            ColumnLayout {
                id: col
                anchors.fill: parent
                anchors.margins: Theme.pad
                spacing: 16

                Section {
                    order: 0
                    open: win.opening

                    RowLayout {
                        Layout.fillWidth: true

                        ColumnLayout {
                            spacing: 0

                            Txt {
                                display: true
                                text: Time.format("dddd")
                                font.pixelSize: Theme.size.large
                                font.weight: Font.Medium
                            }
                            Txt {
                                display: true
                                text: Time.format("d MMMM yyyy")
                                font.pixelSize: Theme.size.label
                                color: Theme.c.inkSoft
                            }
                        }
                        Item { Layout.fillWidth: true }
                        DayNightSwitch {}
                    }
                }

                Section {
                    order: 1
                    open: win.opening

                    RowLayout {
                        id: netRow
                        Layout.fillWidth: true
                        spacing: Theme.gap

                        QuickToggle {
                            Layout.preferredWidth: (netRow.width - netRow.spacing) * 0.58
                            icon: Net.wifiOn ? "wifi" : "wifi_off"
                            title: "Wi-Fi"
                            sub: !Net.wifiOn ? "Off" : Net.name !== "" ? Net.name : "Not connected"
                            on: Net.wifiOn
                            onClicked: Net.toggleWifi()
                        }
                        QuickToggle {
                            Layout.fillWidth: true
                            icon: Bt.on ? "bluetooth" : "bluetooth_disabled"
                            title: "Bluetooth"
                            sub: !Bt.on ? "Off" : Bt.connected.length > 0 ? Bt.connected.length + " connected" : "On"
                            on: Bt.on
                            enabled: Bt.adapter !== null
                            onClicked: Bt.toggle()
                        }
                    }
                    RowLayout {
                        Layout.fillWidth: true
                        spacing: Theme.gap

                        QuickToggle {
                            Layout.fillWidth: true
                            compact: true
                            icon: Notifs.dnd ? "notifications_off" : "notifications"
                            title: "Do not disturb"
                            sub: Notifs.dnd ? "On" : "Off"
                            on: Notifs.dnd
                            onClicked: Notifs.dnd = !Notifs.dnd
                        }
                        QuickToggle {
                            Layout.fillWidth: true
                            compact: true
                            icon: Audio.micMuted ? "mic_off" : "mic"
                            title: "Microphone"
                            sub: Audio.micMuted ? "Muted" : "On"
                            on: !Audio.micMuted
                            enabled: Audio.source !== null
                            onClicked: Audio.toggleMic()
                        }
                    }
                }

                Section {
                    order: 2
                    open: win.opening

                    LevelSlider {
                        icon: Audio.muted || Audio.volume <= 0 ? "volume_off" : Audio.volume < 0.34 ? "volume_mute" : Audio.volume < 0.67 ? "volume_down" : "volume_up"
                        value: Audio.volume
                        dimmed: Audio.muted
                        iconActive: true
                        enabled: Audio.ready
                        opacity: enabled ? 1 : 0.5
                        onMoved: v => Audio.setVolume(v)
                        onIconClicked: Audio.toggleMute()
                    }
                    LevelSlider {
                        icon: Brightness.value < 0.34 ? "brightness_low" : Brightness.value < 0.67 ? "brightness_medium" : "brightness_high"
                        value: Brightness.value
                        enabled: Brightness.available
                        opacity: enabled ? 1 : 0.5
                        onMoved: v => Brightness.set(v)
                    }
                }

                Section {
                    order: 3
                    open: win.opening
                    visible: Players.active !== null

                    MediaCard {
                        player: Players.active
                        open: win.opening
                    }
                }

                Section {
                    order: 4
                    open: win.opening

                    RowLayout {
                        Layout.fillWidth: true

                        Txt {
                            display: true
                            text: "Notifications"
                            font.pixelSize: Theme.size.title
                            font.weight: Font.Medium
                        }
                        Item { Layout.fillWidth: true }
                        Tap {
                            visible: Notifs.list.length > 0
                            implicitWidth: clear.implicitWidth + 16
                            implicitHeight: 28
                            onClicked: Notifs.clear()

                            Txt {
                                id: clear
                                anchors.centerIn: parent
                                text: "Clear all"
                                color: Theme.c.accent
                                font.weight: Font.Medium
                            }
                        }
                    }

                    // Empty state
                    Item {
                        Layout.fillWidth: true
                        implicitHeight: empty.implicitHeight + 8
                        visible: Notifs.list.length === 0

                        ColumnLayout {
                            id: empty
                            anchors.horizontalCenter: parent.horizontalCenter
                            y: 4
                            spacing: 4

                            CoffeeIcon {
                                Layout.alignment: Qt.AlignHCenter
                                name: "cup"
                                size: 28
                                color: Theme.c.inkFaint
                            }
                            Txt {
                                Layout.alignment: Qt.AlignHCenter
                                text: "No notifications"
                                font.weight: Font.Medium
                            }
                            Txt {
                                Layout.alignment: Qt.AlignHCenter
                                text: "The rail is clear."
                                color: Theme.c.inkSoft
                            }
                        }
                    }

                    ListView {
                        id: history
                        Layout.fillWidth: true
                        Layout.preferredHeight: Math.min(contentHeight, 248)
                        visible: Notifs.list.length > 0
                        clip: true
                        boundsBehavior: Flickable.StopAtBounds
                        model: ScriptModel { values: Notifs.list.slice() }
                        delegate: NotifRow {}
                        displaced: Transition { Anim { property: "y"; duration: Theme.anim.fast } }

                        // Scroll position, drawn from the palette.
                        Rectangle {
                            visible: history.visibleArea.heightRatio < 1
                            x: parent.width - width
                            y: history.visibleArea.yPosition * history.height
                            width: 3
                            height: history.visibleArea.heightRatio * history.height
                            radius: 1.5
                            color: Theme.c.inkFaint
                            opacity: 0.6
                        }
                    }
                }
            }
        }
    }
}
