import QtQuick
import QtQuick.Shapes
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

                // The cup: click for the launcher, right-click for the brew timer.
                // It drains while a brew runs; beans hop out of it while music plays.
                Slot {
                    id: cup
                    acceptedButtons: Qt.LeftButton | Qt.RightButton
                    onClicked: mouse => {
                        if (mouse.button === Qt.RightButton)
                            brew.picking = !brew.picking;
                        else
                            Svc.State.toggle("launcher");
                    }
                    Item {
                        width: 22
                        height: 22
                        // seen from above, with the day's latte art poured in
                        LatteCup {
                            visible: !Brew.running
                            size: 22
                            art: ["heart", "tulip", "rosetta"][Math.floor((Time.now - new Date(Time.now.getFullYear(), 0, 0)) / 86400000) % 3]
                        }
                        Mug {
                            visible: Brew.running
                            size: 22
                            level: Brew.level
                        }
                        BeanPop {
                            x: 4
                            y: -3
                            width: 14
                            height: 10
                            running: !Brew.running && (Players.active?.isPlaying ?? false)
                        }
                    }
                }
                Row {
                    id: brew

                    property bool picking: false

                    anchors.verticalCenter: parent.verticalCenter
                    visible: picking || Brew.running
                    spacing: 2
                    onPickingChanged: if (picking) pickTimeout.restart()

                    Timer { id: pickTimeout; interval: 5000; onTriggered: brew.picking = false }

                    Txt {
                        anchors.verticalCenter: parent.verticalCenter
                        visible: Brew.running
                        leftPadding: 2
                        rightPadding: 4
                        display: true
                        text: Brew.left >= 60 ? Math.ceil(Brew.left / 60) + " min" : Brew.left + " s"
                        font.pixelSize: Theme.size.label
                        font.weight: Font.Medium
                    }
                    Repeater {
                        model: brew.picking ? (Brew.running ? ["Stop"] : [5, 25, 50]) : []

                        Slot {
                            required property var modelData
                            onClicked: {
                                if (modelData === "Stop")
                                    Brew.stop();
                                else
                                    Brew.start(modelData);
                                brew.picking = false;
                            }
                            NumberAnimation on opacity { from: 0; to: 1; duration: Theme.anim.fast }
                            Txt {
                                text: typeof modelData === "number" ? modelData + " min" : modelData
                                font.pixelSize: Theme.size.body
                                font.weight: Font.Medium
                            }
                        }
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

                // An app is listening to the microphone: a red cherry bean, like a phone's recording dot.
                // Click to see the sound page and which app it is.
                Slot {
                    id: listening
                    visible: Audio.recorders.length > 0
                    onClicked: Svc.State.show("control", "sound")
                    CoffeeIcon {
                        name: "bean"
                        size: 14
                        filled: true
                        color: Theme.c.cherry
                        cutColor: Theme.c.surface
                        rotation: -24
                        scale: listening.visible ? 1 : 0.3
                        Behavior on scale { Anim { easing.bezierCurve: Theme.anim.overshoot } }
                    }
                }

                // Double shot is on: the idle lock is paused. Click to switch it off.
                Slot {
                    visible: Svc.State.caffeine
                    onClicked: Svc.State.caffeine = false
                    MIcon {
                        icon: "coffee"
                        fill: 1
                        color: Theme.c.accent
                    }
                }

                // What's playing: hover to lower the specials board, click to play or pause.
                Slot {
                    id: music
                    visible: Players.active !== null
                    onClicked: Players.toggle()
                    MIcon {
                        icon: "music_note"
                        fill: (Players.active?.isPlaying ?? false) ? 1 : 0
                    }
                }

                // hover for the pour rate: how fast the network flows in and out
                Slot {
                    id: net
                    onClicked: Svc.State.show("control", "wifi")
                    PourRate {
                        running: net.containsMouse
                        visible: running
                    }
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

                // The keyboard layout on a price tag; click for the next layout.
                Slot {
                    visible: Keyboard.layout !== ""
                    onClicked: Keyboard.next()
                    Item {
                        id: tag
                        implicitWidth: tagText.implicitWidth + 14
                        implicitHeight: 18
                        Shape {
                            anchors.fill: parent
                            preferredRendererType: Shape.CurveRenderer
                            ShapePath {
                                strokeColor: Theme.c.inkSoft
                                strokeWidth: 1.4
                                fillColor: "transparent"
                                joinStyle: ShapePath.RoundJoin
                                PathSvg { path: `M5.5 1.5H${tag.width - 3.5}a2 2 0 0 1 2 2V14.5a2 2 0 0 1-2 2H5.5L1 9Z` }
                            }
                            ShapePath {
                                strokeColor: Theme.c.inkSoft
                                strokeWidth: 1.2
                                fillColor: "transparent"
                                PathAngleArc { centerX: 5.6; centerY: 9; radiusX: 1.1; radiusY: 1.1; startAngle: 0; sweepAngle: 360 }
                            }
                        }
                        Txt {
                            id: tagText
                            x: 9
                            anchors.verticalCenter: parent.verticalCenter
                            text: Keyboard.layout.toUpperCase()
                            font.pixelSize: Theme.size.small
                            font.weight: Font.DemiBold
                            font.letterSpacing: 0.6
                        }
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
                        spacing: 0
                        topPadding: 4 // the date's fixed line leaves room under its glyphs: centre what shows
                        // the time on split-flap cards, like a café order board
                        Row {
                            anchors.horizontalCenter: parent.horizontalCenter
                            spacing: 1
                            Repeater {
                                model: 5
                                Item {
                                    required property int index
                                    implicitWidth: index === 2 ? colon.implicitWidth + 2 : card.implicitWidth
                                    implicitHeight: card.implicitHeight
                                    FlapDigit {
                                        id: card
                                        pixelSize: 12 // a size under body, so cards and date fit the island
                                        visible: parent.index !== 2
                                        char: Time.format("hh:mm")[parent.index]
                                    }
                                    Txt {
                                        id: colon
                                        visible: parent.index === 2
                                        anchors.centerIn: parent
                                        display: true
                                        text: ":"
                                        font.pixelSize: card.pixelSize
                                        font.weight: Font.Medium
                                    }
                                }
                            }
                        }
                        Txt {
                            anchors.horizontalCenter: parent.horizontalCenter
                            text: Time.format("ddd d MMM")
                            font.pixelSize: Theme.size.small
                            lineHeightMode: Text.FixedHeight
                            lineHeight: 12 // the glyphs without Literata's tall line gap
                        }
                    }
                }
            }
        }
    }

    MediaBoard {
        cx: right.x + rightRow.x + music.x + music.width / 2
        hangY: win.edge + Theme.barHeight
        slotHovered: music.containsMouse
    }
}
