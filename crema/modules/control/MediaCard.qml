import QtQuick
import QtQuick.Layouts
import Quickshell.Widgets
import qs.theme
import qs.components
import qs.services

// Now playing: cover, title, artist, transport and a thin crema-line progress.
Rectangle {
    id: root

    required property var player   // an MprisPlayer
    property bool open: false

    function clock(s: real): string {
        const t = Math.max(0, Math.floor(s));
        return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
    }

    Layout.fillWidth: true
    implicitHeight: col.implicitHeight + 2 * 10
    radius: Theme.radius
    color: Theme.c.raised
    border.width: Theme.border
    border.color: Theme.c.brass

    Behavior on color { CAnim {} }
    Behavior on border.color { CAnim {} }

    // MprisPlayer.position only moves when told to.
    Timer {
        interval: 1000
        repeat: true
        running: root.open && (root.player?.isPlaying ?? false)
        onTriggered: root.player.positionChanged()
    }

    ColumnLayout {
        id: col
        anchors.fill: parent
        anchors.margins: 10
        spacing: 8

        RowLayout {
            Layout.fillWidth: true
            spacing: 12

            ClippingRectangle {
                Layout.preferredWidth: 72
                Layout.preferredHeight: 72
                radius: Theme.radius
                color: Theme.c.sunken

                Image {
                    id: art
                    anchors.fill: parent
                    source: root.player?.trackArtUrl ?? ""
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
                    text: root.player?.trackTitle || "Unknown track"
                    font.pixelSize: Theme.size.label
                    font.weight: Font.DemiBold
                }
                Txt {
                    Layout.fillWidth: true
                    text: root.player?.trackArtist ?? ""
                    visible: text !== ""
                    color: Theme.c.inkSoft
                }

                RowLayout {
                    Layout.topMargin: 4
                    spacing: 4

                    Tap {
                        Layout.preferredWidth: 32
                        Layout.preferredHeight: 32
                        enabled: root.player?.canGoPrevious ?? false
                        onClicked: Players.previous()
                        MIcon { anchors.centerIn: parent; icon: "skip_previous"; size: 22; fill: 1 }
                    }
                    Tap {
                        id: play
                        Layout.preferredWidth: 40
                        Layout.preferredHeight: 32
                        enabled: root.player?.canTogglePlaying ?? false
                        onClicked: Players.toggle()

                        Rectangle {
                            anchors.fill: parent
                            z: -2
                            radius: Theme.radius
                            color: Theme.c.accent
                            Behavior on color { CAnim {} }
                        }
                        MIcon {
                            anchors.centerIn: parent
                            icon: root.player?.isPlaying ? "pause" : "play_arrow"
                            size: 22
                            fill: 1
                            color: Theme.c.accentInk
                        }
                    }
                    Tap {
                        Layout.preferredWidth: 32
                        Layout.preferredHeight: 32
                        enabled: root.player?.canGoNext ?? false
                        onClicked: Players.next()
                        MIcon { anchors.centerIn: parent; icon: "skip_next"; size: 22; fill: 1 }
                    }
                }
            }
        }

        CremaFill {
            Layout.fillWidth: true
            Layout.preferredHeight: 6
            value: (root.player?.length ?? 0) > 0 ? root.player.position / root.player.length : 0
        }
        RowLayout {
            Layout.fillWidth: true

            Txt {
                display: true
                text: root.clock(root.player?.position ?? 0)
                font.pixelSize: Theme.size.small
                color: Theme.c.inkSoft
            }
            Item { Layout.fillWidth: true }
            Txt {
                display: true
                text: root.clock(root.player?.length ?? 0)
                font.pixelSize: Theme.size.small
                color: Theme.c.inkSoft
            }
        }
    }
}
