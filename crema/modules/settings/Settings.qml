import QtQuick
import QtQuick.Layouts
import Quickshell
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.control

// Settings: a window with the groups down the left and one pane on the right, as on macOS. Opened from the
// control centre's gear, Super+O or `qs ipc call crema settings <pane>`. The radio, sound and battery panes
// are the control centre's own pages, shown without their way back.
LazyLoader {
    id: root

    active: Svc.State.settings

    readonly property var groups: [
        { name: "ESSENTIALS", panes: [
            { key: "wifi", icon: "wifi", title: "Wi-Fi" },
            { key: "bt", icon: "bluetooth", title: "Bluetooth" },
            { key: "sound", icon: "volume_up", title: "Sound" },
            { key: "display", icon: "brightness_medium", title: "Display" },
            { key: "appearance", icon: "palette", title: "Appearance" },
            { key: "notifs", icon: "notifications", title: "Notifications" },
            { key: "power", icon: "battery_full", title: "Battery & power" }
        ] },
        { name: "INPUT", panes: [
            { key: "keyboard", icon: "keyboard", title: "Keyboard" },
            { key: "pointer", icon: "mouse", title: "Mouse & touchpad" }
        ] },
        { name: "SYSTEM", panes: [
            { key: "about", icon: "info", title: "About" },
            { key: "storage", icon: "hard_drive", title: "Storage" },
            { key: "time", icon: "schedule", title: "Date & time" },
            { key: "apps", icon: "apps", title: "Default apps" },
            { key: "users", icon: "person", title: "Users" }
        ] },
        { name: "PRIVACY", panes: [
            { key: "privacy", icon: "shield", title: "Privacy" }
        ] }
    ]

    FloatingWindow {
        id: win

        title: "Settings"
        implicitWidth: 920
        implicitHeight: 700
        color: Theme.c.surface

        onVisibleChanged: if (!visible) Svc.State.settings = false
        onClosed: Svc.State.settings = false

        Item {
            anchors.fill: parent
            focus: true
            Keys.onEscapePressed: Svc.State.settings = false

            // the groups
            Rectangle {
                id: side
                width: 232
                height: parent.height
                color: Theme.c.sunken

                Flickable {
                    anchors.fill: parent
                    contentHeight: list.implicitHeight + 2 * Theme.pad
                    boundsBehavior: Flickable.StopAtBounds
                    clip: true

                    ColumnLayout {
                        id: list
                        x: Theme.pad
                        y: Theme.pad
                        width: parent.width - 2 * Theme.pad
                        spacing: 2

                        Txt {
                            Layout.leftMargin: 8
                            Layout.topMargin: 4
                            Layout.bottomMargin: 6
                            display: true
                            text: "Settings"
                            font.pixelSize: Theme.size.title
                            font.weight: Font.Medium
                        }
                        Repeater {
                            model: root.groups
                            ColumnLayout {
                                id: group
                                required property var modelData
                                Layout.fillWidth: true
                                Layout.bottomMargin: 6
                                spacing: 2

                                Heading { text: group.modelData.name }
                                Repeater {
                                    model: group.modelData.panes
                                    Tap {
                                        id: entry
                                        required property var modelData
                                        readonly property bool on: Svc.State.pane === modelData.key
                                        Layout.fillWidth: true
                                        implicitHeight: 32
                                        tint: !on
                                        onClicked: Svc.State.pane = modelData.key

                                        Rectangle {
                                            anchors.fill: parent
                                            radius: Theme.radius
                                            color: Theme.c.accent
                                            visible: entry.on
                                        }
                                        RowLayout {
                                            anchors.fill: parent
                                            anchors.leftMargin: 8
                                            spacing: 10
                                            MIcon {
                                                icon: entry.modelData.icon
                                                size: 18
                                                fill: entry.on ? 1 : 0
                                                color: entry.on ? Theme.c.accentInk : Theme.c.inkSoft
                                            }
                                            Txt {
                                                Layout.fillWidth: true
                                                text: entry.modelData.title
                                                color: entry.on ? Theme.c.accentInk : Theme.c.ink
                                                font.weight: entry.on ? Font.Medium : Font.Normal
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // the pane
            Flickable {
                id: detail
                anchors.left: side.right
                anchors.right: parent.right
                height: parent.height
                contentHeight: pane.height + 2 * 28
                boundsBehavior: Flickable.StopAtBounds
                clip: true

                Loader {
                    id: pane
                    x: 36
                    y: 28
                    width: Math.min(560, detail.width - 72)
                    sourceComponent: ({ wifi: wifi, bt: bt, sound: sound, display: display, appearance: appearance, notifs: notifs, power: power, keyboard: keyboard, pointer: pointer, about: about, storage: storage, time: time, apps: apps, users: users, privacy: privacy })[Svc.State.pane] ?? wifi
                    onSourceComponentChanged: detail.contentY = 0
                }
            }

            Component { id: wifi; WifiPage { embedded: true } }
            Component { id: bt; BtPage { embedded: true } }
            Component { id: sound; SoundPage { embedded: true } }
            Component { id: display; DisplayPane {} }
            Component { id: appearance; AppearancePane {} }
            Component { id: notifs; NotifPane {} }
            Component { id: power; PowerPane {} }
            Component { id: keyboard; KeyboardPane {} }
            Component { id: pointer; PointerPane {} }
            Component { id: about; AboutPane {} }
            Component { id: storage; StoragePane {} }
            Component { id: time; TimePane {} }
            Component { id: apps; AppsPane {} }
            Component { id: users; UsersPane {} }
            Component { id: privacy; PrivacyPane {} }
        }
    }
}
