import QtQuick
import QtQuick.Layouts
import QtQuick.Window
import CremaWin
import qs.theme
import qs.components
import qs.services
import qs.services as Svc

// crema/modules/control/ControlCentre.qml on Windows: date and latte/espresso switch, quick toggles,
// volume and brightness, the kit on its shelf, the napkin. Drops from under the right bar island.
// Wi-Fi, Bluetooth, sound and calendar open as pages; notifications hand over to Windows' own settings.
Panel {
    id: win

    readonly property bool opening: shown
    property real t: opening ? 1 : 0   // 0..1 open progress, drives the fade

    Behavior on t {
        Anim {
            duration: win.opening ? Theme.anim.normal : Theme.anim.fast
            easing.bezierCurve: win.opening ? Theme.anim.curve : Theme.anim.exit
        }
    }

    // Page push: the main column slides left and fades while the page slides in from the right.
    readonly property string page: Svc.State.page
    property string sub: ""
    property real pg: page !== "main" ? 1 : 0
    onPageChanged: if (page !== "main") sub = page

    Behavior on pg {
        enabled: win.t > 0
        Anim {}
    }

    function settings(uri: string): void {
        Svc.State.close();
        Sys.open(uri);
    }

    title: "crema-control"
    shown: Svc.State.open === "control"
    fading: t > 0
    width: panel.width
    height: panel.height
    x: Screen.virtualX + Screen.width - width - 10
    y: Screen.virtualY + 10 + Theme.barHeight + 6

    onVisibleChanged: {
        if (!visible) {
            Svc.State.page = "main";
            catcher.forceActiveFocus(); // a pen left in the napkin would swallow the next Escape
        }
    }

    Item {
        id: catcher
        anchors.fill: parent
        focus: true
        Keys.onEscapePressed: win.page !== "main" ? Svc.State.page = "main" : Svc.State.close()

        Glass {
            id: panel
            strong: true
            width: 400
            height: stage.height + 2 * Theme.pad
            opacity: win.t

            Item {
                id: stage
                x: Theme.pad
                y: Theme.pad
                width: parent.width - 2 * Theme.pad
                readonly property real subHeight: pageLoader.item ? pageLoader.item.implicitHeight : col.implicitHeight
                height: col.implicitHeight + (subHeight - col.implicitHeight) * win.pg
                clip: win.pg > 0 && win.pg < 1

                Behavior on height {
                    enabled: win.pg === 0 || win.pg === 1
                    Anim { duration: Theme.anim.fast }
                }

                ColumnLayout {
                    id: col
                    width: parent.width
                    x: -48 * win.pg
                    opacity: 1 - win.pg
                    visible: win.pg < 1
                    spacing: 16

                    Section {
                        order: 0
                        open: win.opening

                        RowLayout {
                            Layout.fillWidth: true

                            // the date opens the month's stamp card
                            Tap {
                                Layout.leftMargin: -6
                                implicitWidth: date.implicitWidth + 12
                                implicitHeight: date.implicitHeight + 4
                                onClicked: Svc.State.page = "calendar"

                                ColumnLayout {
                                    id: date
                                    x: 6
                                    y: 2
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
                                more: true
                                onIconClicked: Net.toggleWifi()
                                onClicked: Svc.State.page = "wifi"
                            }
                            QuickToggle {
                                Layout.fillWidth: true
                                icon: Bt.on ? "bluetooth" : "bluetooth_disabled"
                                title: "Bluetooth"
                                sub: !Bt.on ? "Off" : Bt.connected.length > 0 ? Bt.connected.length + " connected" : "On"
                                on: Bt.on
                                enabled: Bt.adapter !== null
                                more: true
                                onIconClicked: Bt.toggle()
                                onClicked: Svc.State.page = "bt"
                            }
                        }
                        RowLayout {
                            Layout.fillWidth: true
                            spacing: Theme.gap

                            QuickToggle {
                                Layout.fillWidth: true
                                Layout.preferredWidth: 1
                                compact: true
                                icon: Audio.micMuted ? "mic_off" : "mic"
                                title: "Microphone"
                                sub: Audio.micMuted ? "Muted" : "On"
                                on: !Audio.micMuted
                                enabled: Audio.source !== null
                                onClicked: Audio.toggleMic()
                            }
                            QuickToggle {
                                Layout.fillWidth: true
                                Layout.preferredWidth: 1
                                compact: true
                                icon: "coffee"
                                title: "Double shot"
                                sub: Svc.State.caffeine ? "Awake" : "Off"
                                on: Svc.State.caffeine
                                onClicked: Svc.State.caffeine = !Svc.State.caffeine
                            }
                        }
                        RoastLevel {
                            Layout.fillWidth: true
                        }
                    }

                    Section {
                        order: 2
                        open: win.opening

                        // the sound settings sit after the volume; brightness keeps the same gap so the tracks line up
                        RowLayout {
                            Layout.fillWidth: true
                            spacing: 2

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
                            Tap {
                                Layout.preferredWidth: 34
                                Layout.preferredHeight: 34
                                onClicked: Svc.State.page = "sound"

                                MIcon {
                                    anchors.centerIn: parent
                                    icon: Audio.outputGlyph
                                    size: 20
                                }
                                MIcon {
                                    anchors.right: parent.right
                                    anchors.bottom: parent.bottom
                                    anchors.margins: 1
                                    icon: "chevron_right"
                                    size: 14
                                    color: Theme.c.inkSoft
                                }
                            }
                        }
                        RowLayout {
                            Layout.fillWidth: true
                            spacing: 2
                            visible: Brightness.available

                            LevelSlider {
                                icon: Brightness.value < 0.34 ? "brightness_low" : Brightness.value < 0.67 ? "brightness_medium" : "brightness_high"
                                value: Brightness.value
                                onMoved: v => Brightness.set(v)
                            }
                            Item {
                                Layout.preferredWidth: 34
                            }
                        }
                    }

                    Section {
                        order: 3
                        open: win.opening

                        Gauges {
                            running: win.shown && win.pg < 1
                            onOpen: pg => win.settings(pg === "grounds" ? "ms-settings:storagesense" : "file:///C:/Windows/System32/Taskmgr.exe")
                        }
                    }

                    Section {
                        order: 4
                        open: win.opening
                        visible: Players.active !== null

                        MediaCard {
                            player: Players.active
                            open: win.opening
                        }
                    }

                    Section {
                        order: 5
                        open: win.opening

                        Napkin {}
                    }

                    Section {
                        order: 6
                        open: win.opening

                        // Windows keeps the notifications; this hands over to its list
                        Tap {
                            Layout.fillWidth: true
                            implicitHeight: 36
                            onClicked: win.settings("ms-actioncenter:")

                            RowLayout {
                                anchors.fill: parent
                                anchors.leftMargin: 6
                                anchors.rightMargin: 6

                                Txt {
                                    display: true
                                    text: "Notifications"
                                    font.pixelSize: Theme.size.title
                                    font.weight: Font.Medium
                                }
                                Item { Layout.fillWidth: true }
                                Txt {
                                    text: "Open"
                                    color: Theme.c.accent
                                    font.weight: Font.Medium
                                }
                                MIcon {
                                    icon: "chevron_right"
                                    size: 18
                                    color: Theme.c.accent
                                }
                            }
                        }
                    }
                }

                Loader {
                    id: pageLoader
                    width: parent.width
                    x: 48 * (1 - win.pg)
                    opacity: win.pg
                    visible: win.pg > 0
                    active: win.page !== "main" || win.pg > 0
                    sourceComponent: ({ wifi: wifiPage, bt: btPage, sound: soundPage, calendar: calendarPage })[win.sub] ?? null
                }
            }
        }
    }

    Component {
        id: wifiPage
        WifiPage {
            onBack: Svc.State.page = "main"
        }
    }
    Component {
        id: soundPage
        SoundPage {
            onBack: Svc.State.page = "main"
        }
    }
    Component {
        id: btPage
        BtPage {
            onBack: Svc.State.page = "main"
        }
    }
    Component {
        id: calendarPage
        CalendarPage {
            onBack: Svc.State.page = "main"
        }
    }
}
