import QtQuick
import Quickshell
import Quickshell.Wayland
import Quickshell.Hyprland
import Quickshell.Services.SystemTray
import Quickshell.Services.UPower
import qs.theme
import qs.components
import qs.services
import qs.services as Svc // bare State would be QtQuick's State type

// Two glass islands in the top corners; the middle is click-through and unblurred.
Scope {
    PanelWindow {
        id: win

        readonly property int edge: 10 // matches Hyprland gaps_out

        WlrLayershell.namespace: "crema-bar"
        anchors {
            top: true
            left: true
            right: true
        }
        implicitHeight: edge + Theme.barHeight
        exclusionMode: ExclusionMode.Normal
        exclusiveZone: implicitHeight
        color: "transparent"

        // islands are positioned by x/y/width below; bind the regions to them so clicks follow the animation
        mask: Region {
            Region {
                x: left.x
                y: left.y
                width: left.width
                height: left.height
            }
            Region {
                x: right.x
                y: right.y
                width: right.width
                height: right.height
            }
        }

        Glass {
            id: left

            x: win.edge
            y: win.edge
            width: leftRow.implicitWidth + 12
            height: Theme.barHeight
            Behavior on width { Anim { duration: Theme.anim.fast } }

            WheelHandler {
                property real acc: 0
                // scroll down (negative delta) goes to the next workspace
                onWheel: ev => {
                    acc += ev.angleDelta.y;
                    if (Math.abs(acc) >= 120) {
                        spaces.go(spaces.focusedId + (acc < 0 ? 1 : -1));
                        acc = 0;
                    }
                }
            }

            Row {
                id: leftRow
                anchors.verticalCenter: parent.verticalCenter
                x: 6
                spacing: 4

                Slot {
                    onClicked: Svc.State.toggle("launcher")
                    CoffeeIcon {
                        name: "cupHot"
                        size: 22
                    }
                }
                Workspaces { id: spaces }
                Txt {
                    id: title
                    anchors.verticalCenter: parent.verticalCenter
                    leftPadding: 6
                    rightPadding: 6
                    visible: text !== ""
                    // activeToplevel stays null until the first focus event after startup; the workspace knows its last window
                    text: Hyprland.activeToplevel?.title ?? Hyprland.focusedWorkspace?.lastIpcObject?.lastwindowtitle ?? ""
                    font.pixelSize: Theme.size.label
                    width: Math.min(implicitWidth, win.width * 0.4)
                }
            }
        }

        Glass {
            id: right

            anchors.right: parent.right
            anchors.rightMargin: win.edge
            y: win.edge
            width: rightRow.implicitWidth + 12
            height: Theme.barHeight
            Behavior on width { Anim { duration: Theme.anim.fast } }

            Row {
                id: rightRow
                anchors.verticalCenter: parent.verticalCenter
                x: 6
                spacing: 2

                Tray { visible: SystemTray.items.values.length > 0 }

                Slot {
                    onClicked: Svc.State.toggle("control")
                    MIcon {
                        icon: Net.wired ? "lan"
                            : !Net.wifiOn ? "wifi_off"
                            : !Net.online ? "signal_wifi_off"
                            : Net.strength > 0.66 ? "wifi"
                            : Net.strength > 0.33 ? "wifi_2_bar" : "wifi_1_bar"
                    }
                    MIcon {
                        visible: Bt.on
                        icon: Bt.connected.length > 0 ? "bluetooth_connected" : "bluetooth"
                    }
                }

                Slot {
                    onClicked: Audio.toggleMute()
                    WheelHandler {
                        onWheel: ev => Audio.adjust(ev.angleDelta.y / 120 * 0.05)
                    }
                    MIcon {
                        icon: Audio.muted || Audio.volume < 0.01 ? "volume_off"
                            : Audio.volume < 0.34 ? "volume_mute"
                            : Audio.volume < 0.67 ? "volume_down" : "volume_up"
                    }
                }

                Slot {
                    visible: UPower.displayDevice.isPresent
                    onClicked: Svc.State.toggle("control")
                    Battery {}
                }

                Slot {
                    onClicked: Svc.State.toggle("control")
                    Column {
                        spacing: -1
                        Txt {
                            anchors.horizontalCenter: parent.horizontalCenter
                            display: true
                            text: Time.format("hh:mm")
                            font.pixelSize: Theme.size.label
                            font.weight: Font.Medium
                        }
                        Txt {
                            anchors.horizontalCenter: parent.horizontalCenter
                            text: Time.format("ddd d MMM")
                            font.pixelSize: Theme.size.small
                        }
                    }
                }
            }
        }
    }
}
