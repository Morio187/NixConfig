import QtQuick
import QtQuick.Effects
import QtQuick.Layouts
import Quickshell.Wayland
import Quickshell.Widgets
import Quickshell.Services.Notifications
import qs.theme
import qs.components
import qs.services

// Everything on the lock surface: frozen blurred desktop, clock, password beans, media, notifications.
// Used inside the real WlSessionLockSurface and inside the preview window.
Item {
    id: root

    required property var auth        // Auth
    property var screen: null         // ShellScreen to snapshot
    property bool unlocking: false

    // Lock-in progress: the snapshot shrinks and blurs while this runs 0 -> 1.
    property real shown: 0
    readonly property int maxNotifs: 4
    readonly property var notifs: Notifs.list.slice(0, maxNotifs)
    readonly property string status: auth.state === "checking" ? "Checking password"
        : auth.message !== "" ? auth.message
        : auth.capsLock ? "Caps Lock is on"
        : "Type your password, then press Enter"
    readonly property bool statusBad: auth.state === "failed" && auth.message !== ""

    focus: true
    opacity: unlocking ? 0 : 1

    Component.onCompleted: forceActiveFocus()
    Keys.onPressed: event => {
        auth.handleKey(event);
        event.accepted = true;
    }

    Behavior on opacity {
        Anim {
            duration: Theme.anim.normal
            easing.bezierCurve: Theme.anim.exit
        }
    }

    Anim {
        running: true
        target: root
        property: "shown"
        to: 1
        duration: Theme.anim.slow
    }

    // If the snapshot never arrives the palette colour stands in; until then the desktop shows through.
    Timer {
        id: patience
        running: true
        interval: 500
    }
    Rectangle {
        anchors.fill: parent
        color: Theme.c.sunken
        opacity: snapshot.hasContent || !patience.running ? 1 : 0
    }

    ScreencopyView {
        id: snapshot

        anchors.fill: parent
        captureSource: root.screen
        live: false
        scale: 1 - 0.03 * root.shown

        layer.enabled: true
        layer.effect: MultiEffect {
            autoPaddingEnabled: false
            blurEnabled: true
            blur: root.shown
            blurMax: 64
        }
    }

    // Pulls the snapshot toward the palette so both modes keep the text readable.
    Rectangle {
        anchors.fill: parent
        color: Theme.c.surface
        opacity: (Theme.dark ? 0.62 : 0.74) * root.shown
    }

    ColumnLayout {
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.verticalCenter: parent.verticalCenter
        anchors.verticalCenterOffset: -110
        spacing: 0
        opacity: root.shown

        Txt {
            Layout.alignment: Qt.AlignHCenter
            display: true
            text: Time.format("HH:mm")
            font.pixelSize: Theme.size.clock
        }
        Txt {
            Layout.alignment: Qt.AlignHCenter
            text: Time.format("dddd, d MMMM")
            font.pixelSize: Theme.size.large
        }

        Glass {
            Layout.alignment: Qt.AlignHCenter
            Layout.topMargin: 36
            strong: true
            implicitWidth: beans.implicitWidth + 2 * 28
            implicitHeight: col.implicitHeight + 2 * Theme.pad

            ColumnLayout {
                id: col
                anchors.fill: parent
                anchors.margins: Theme.pad
                spacing: 4

                Beans {
                    id: beans
                    Layout.alignment: Qt.AlignHCenter
                    count: root.auth.count
                    failed: root.auth.state === "failed"
                    checking: root.auth.state === "checking"

                    Connections {
                        target: root.auth
                        function onFailSerialChanged(): void {
                            beans.shake();
                        }
                    }
                }
                Txt {
                    Layout.fillWidth: true
                    Layout.preferredHeight: 2 * font.pixelSize * 1.35
                    horizontalAlignment: Text.AlignHCenter
                    verticalAlignment: Text.AlignVCenter
                    wrapMode: Text.WordWrap
                    maximumLineCount: 2
                    font.pixelSize: Theme.size.label
                    text: root.status
                    color: root.statusBad ? Theme.c.cherry : Theme.c.inkSoft
                }
            }
        }
    }

    RowLayout {
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.bottom: parent.bottom
        anchors.bottomMargin: 96
        spacing: 16
        opacity: root.shown

        // Media: only when a player exists.
        Glass {
            id: media
            readonly property var player: Players.active

            Layout.alignment: Qt.AlignTop
            visible: player !== null
            strong: true
            implicitWidth: 400
            implicitHeight: mediaRow.implicitHeight + 2 * Theme.pad

            RowLayout {
                id: mediaRow
                anchors.fill: parent
                anchors.margins: Theme.pad
                spacing: 12

                ClippingRectangle {
                    Layout.preferredWidth: 72
                    Layout.preferredHeight: 72
                    radius: Theme.radius
                    color: Theme.c.sunken

                    Image {
                        id: art
                        anchors.fill: parent
                        source: media.player?.trackArtUrl ?? ""
                        asynchronous: true
                        fillMode: Image.PreserveAspectCrop
                        sourceSize: Qt.size(144, 144)
                        opacity: status === Image.Ready ? 1 : 0

                        Behavior on opacity { Anim { duration: Theme.anim.fast } }
                    }
                    CoffeeIcon {
                        anchors.centerIn: parent
                        name: "cupHot"
                        size: 32
                        color: Theme.c.inkFaint
                        visible: art.status !== Image.Ready
                    }
                }

                ColumnLayout {
                    Layout.fillWidth: true
                    spacing: 2

                    Txt {
                        Layout.fillWidth: true
                        display: true
                        text: media.player?.trackTitle || "Unknown track"
                        font.pixelSize: Theme.size.label
                        font.weight: Font.DemiBold
                    }
                    Txt {
                        Layout.fillWidth: true
                        visible: text !== ""
                        text: media.player?.trackArtist ?? ""
                        color: Theme.c.inkSoft
                    }
                    RowLayout {
                        Layout.topMargin: 4
                        spacing: 4

                        Tap {
                            Layout.preferredWidth: 40
                            Layout.preferredHeight: 36
                            enabled: media.player?.canGoPrevious ?? false
                            onClicked: Players.previous()
                            MIcon { anchors.centerIn: parent; icon: "skip_previous"; size: 22; fill: 1 }
                        }
                        Tap {
                            Layout.preferredWidth: 48
                            Layout.preferredHeight: 36
                            enabled: media.player?.canTogglePlaying ?? false
                            onClicked: Players.toggle()
                            MIcon {
                                anchors.centerIn: parent
                                icon: media.player?.isPlaying ? "pause" : "play_arrow"
                                size: 24
                                fill: 1
                            }
                        }
                        Tap {
                            Layout.preferredWidth: 40
                            Layout.preferredHeight: 36
                            enabled: media.player?.canGoNext ?? false
                            onClicked: Players.next()
                            MIcon { anchors.centerIn: parent; icon: "skip_next"; size: 22; fill: 1 }
                        }
                    }
                }
            }
        }

        // Notifications: the latest few, app and summary only.
        Glass {
            Layout.alignment: Qt.AlignTop
            visible: Notifs.list.length > 0
            strong: true
            implicitWidth: 360
            implicitHeight: notifCol.implicitHeight + 2 * Theme.pad

            ColumnLayout {
                id: notifCol
                anchors.fill: parent
                anchors.margins: Theme.pad
                spacing: 8

                Repeater {
                    model: root.notifs

                    RowLayout {
                        id: row

                        required property var modelData

                        Layout.fillWidth: true
                        spacing: 10

                        CoffeeIcon {
                            name: "ticket"
                            size: 20
                            color: row.modelData.urgency === NotificationUrgency.Critical ? Theme.c.cherry : Theme.c.accent
                        }
                        ColumnLayout {
                            Layout.fillWidth: true
                            spacing: 0

                            Txt {
                                Layout.fillWidth: true
                                text: row.modelData.appName
                                visible: text !== ""
                                font.pixelSize: Theme.size.small
                                color: Theme.c.inkSoft
                            }
                            Txt {
                                Layout.fillWidth: true
                                text: row.modelData.summary
                            }
                        }
                    }
                }
                Txt {
                    visible: Notifs.list.length > root.maxNotifs
                    text: "+" + (Notifs.list.length - root.maxNotifs) + " more"
                    color: Theme.c.inkSoft
                    font.pixelSize: Theme.size.small
                }
            }
        }
    }
}
