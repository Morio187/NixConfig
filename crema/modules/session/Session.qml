import QtQuick
import Quickshell
import Quickshell.Hyprland
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services as Svc

// Closing time: six ways to end the session, one tray over a dimmed desktop.
Scope {
    id: root

    readonly property bool open: Svc.State.open === "session"
    readonly property int tileW: 124
    readonly property int tileH: 116
    readonly property int tileGap: 6
    readonly property int trayPad: 20

    // Order matters: focus starts on the first (Lock) so a stray Enter is harmless.
    readonly property var actions: [
        { label: "Lock", note: "lid on", cup: "lid", run: () => Svc.State.lock() },
        { label: "Suspend", note: "kept warm", cup: "moon", run: () => { Svc.State.lock(); suspendTimer.start(); } },
        // Lua dispatch form; the legacy "exit" string is a syntax error under the Lua config.
        { label: "Log out", note: "settle up", symbol: "logout", run: () => { Svc.State.close(); Hyprland.dispatch("hl.dsp.exit()"); } },
        { label: "Reboot", note: "fresh pot", symbol: "restart_alt", run: () => { Svc.State.close(); Quickshell.execDetached(["systemctl", "reboot"]); } },
        // The firmware boots Windows once (systemd-boot's auto-windows entry); the next start is back to NixOS.
        { label: "Windows", note: "next door", cup: "door", run: () => { Svc.State.close(); Quickshell.execDetached(["systemctl", "reboot", "--boot-loader-entry=auto-windows"]); } },
        { label: "Shut down", note: "lights out", cup: "upside", run: () => { Svc.State.close(); Quickshell.execDetached(["systemctl", "poweroff"]); } }
    ]

    property int sel: 0

    // Panel presence 0..1. Opening eases out over 200ms, closing leaves in 120ms.
    property real p: open ? 1 : 0
    Behavior on p {
        Anim {
            duration: root.open ? Theme.anim.normal : Theme.anim.fast
            easing.bezierCurve: root.open ? Theme.anim.curve : Theme.anim.exit
        }
    }

    // Tile stagger clock in ms: tile i starts at i * 15.
    property real t: 200
    NumberAnimation { id: stagger; target: root; property: "t"; from: 0; to: 200; duration: 200 }

    // Mouse position (window coords) of the last hover select; a cursor resting where the tray appears must not pick a tile.
    property real mx: -1
    property real my: -1

    // Give the lock screen a moment to cover the display before sleeping.
    Timer {
        id: suspendTimer
        interval: 700
        onTriggered: Quickshell.execDetached(["systemctl", "suspend"])
    }

    onOpenChanged: if (open) {
        sel = 0;
        stagger.restart();
        keys.forceActiveFocus();
    }

    function move(d: int): void {
        sel = Math.max(0, Math.min(actions.length - 1, sel + d));
    }

    PanelWindow {
        visible: root.open || root.p > 0
        color: "transparent"
        anchors { top: true; bottom: true; left: true; right: true }
        exclusionMode: ExclusionMode.Ignore
        WlrLayershell.namespace: "crema-session"
        WlrLayershell.layer: WlrLayer.Overlay
        WlrLayershell.keyboardFocus: root.open ? WlrKeyboardFocus.Exclusive : WlrKeyboardFocus.None

        // Roasted-brown scrim; Hyprland blurs what is under it (alpha stays above 0.4).
        Rectangle {
            anchors.fill: parent
            color: Theme.dark ? Qt.alpha(Theme.c.sunken, 0.62) : Qt.alpha(Theme.c.ink, 0.5)
            opacity: root.p
            Behavior on color { CAnim {} }
        }

        // Click on the scrim to close.
        MouseArea {
            anchors.fill: parent
            onClicked: Svc.State.close()
        }

        Item {
            id: keys

            focus: true
            Keys.onPressed: event => {
                switch (event.key) {
                case Qt.Key_Escape: Svc.State.close(); break;
                case Qt.Key_Right: case Qt.Key_Down: case Qt.Key_Tab: root.move(1); break;
                case Qt.Key_Left: case Qt.Key_Up: case Qt.Key_Backtab: root.move(-1); break;
                case Qt.Key_Home: root.sel = 0; break;
                case Qt.Key_End: root.sel = root.actions.length - 1; break;
                case Qt.Key_Return: case Qt.Key_Enter: case Qt.Key_Space: root.actions[root.sel].run(); break;
                default: return;
                }
                event.accepted = true;
            }
        }

        Glass {
            id: tray

            strong: true
            anchors.centerIn: parent
            width: root.actions.length * root.tileW + (root.actions.length - 1) * root.tileGap + 2 * root.trayPad
            height: heading.height + 14 + root.tileH + 2 * root.trayPad - 4 + (slip.visible ? slip.height + 18 : 0)
            opacity: root.p
            scale: 0.97 + 0.03 * root.p
            transform: Translate { y: (1 - root.p) * 6 }

            MouseArea { anchors.fill: parent }

            Txt {
                id: heading
                x: root.trayPad + 4
                y: root.trayPad - 4
                display: true
                text: "Closing time"
                font.pixelSize: Theme.size.large
            }

            // One accent block slides to the chosen action; tiles it covers flip to light text.
            Rectangle {
                id: slider
                x: tiles.x + root.sel * (root.tileW + root.tileGap)
                y: tiles.y
                width: root.tileW
                height: root.tileH
                radius: Theme.radius
                color: Theme.c.accent
                Behavior on x { Anim { duration: Theme.anim.fast } }
                Behavior on color { CAnim {} }
            }

            Row {
                id: tiles
                x: root.trayPad
                y: heading.y + heading.height + 14
                spacing: root.tileGap

                Repeater {
                    model: root.actions

                    delegate: Item {
                        id: tile

                        required property var modelData
                        required property int index
                        readonly property bool lit: Math.abs(slider.x - tiles.x - index * (root.tileW + root.tileGap)) < (root.tileW + root.tileGap) / 2
                        readonly property color ink: lit ? Theme.c.accentInk : Theme.c.ink
                        readonly property real a: {
                            const x = Math.max(0, Math.min(1, (root.t - index * 15) / 140));
                            return 1 - Math.pow(1 - x, 3);
                        }

                        width: root.tileW
                        height: root.tileH
                        opacity: a
                        scale: area.pressed ? 0.94 : 1
                        Behavior on scale { Anim { duration: Theme.anim.tap } }

                        Column {
                            anchors.centerIn: parent
                            spacing: 6
                            transform: Translate { y: (1 - tile.a) * 6 }

                            Item {
                                width: 40
                                height: 40
                                anchors.horizontalCenter: parent.horizontalCenter

                                SessionIcon {
                                    anchors.centerIn: parent
                                    visible: !!tile.modelData.cup
                                    name: tile.modelData.cup ?? "lid"
                                    size: 40
                                    color: tile.ink
                                }
                                MIcon {
                                    anchors.centerIn: parent
                                    visible: !!tile.modelData.symbol
                                    icon: tile.modelData.symbol ?? "logout"
                                    size: 38
                                    color: tile.ink
                                }
                            }
                            Txt {
                                width: root.tileW - 12
                                horizontalAlignment: Text.AlignHCenter
                                text: tile.modelData.label
                                font.pixelSize: Theme.size.label
                                font.weight: Font.DemiBold
                                color: tile.ink
                            }
                            Txt {
                                width: root.tileW - 12
                                horizontalAlignment: Text.AlignHCenter
                                text: tile.modelData.note
                                font.pixelSize: Theme.size.small
                                font.italic: true
                                color: tile.lit ? Qt.alpha(Theme.c.accentInk, 0.8) : Theme.c.inkSoft
                            }
                        }

                        MouseArea {
                            id: area
                            anchors.fill: parent
                            hoverEnabled: true
                            cursorShape: Qt.PointingHandCursor
                            onPositionChanged: mouse => {
                                const g = mapToItem(null, mouse.x, mouse.y);
                                if (g.x === root.mx && g.y === root.my)
                                    return;
                                root.mx = g.x;
                                root.my = g.y;
                                root.sel = tile.index;
                            }
                            onClicked: tile.modelData.run()
                        }
                    }
                }
            }

            // The day's receipt under the tiles: how long the café was open today and its three busiest apps.
            Column {
                id: slip

                visible: Svc.Shift.openMinutes > 0
                x: root.trayPad + 4
                y: tiles.y + tiles.height + 18
                width: tiles.width - 8
                spacing: 10

                // the perforation along the tear
                Row {
                    spacing: 4
                    Repeater {
                        model: Math.max(0, Math.floor(slip.width / 8))
                        Rectangle { width: 4; height: 1; color: Theme.c.inkSoft }
                    }
                }
                Row {
                    spacing: 24

                    Txt {
                        text: `Open ${Svc.Shift.span(Svc.Shift.openMinutes)} today`
                        font.pixelSize: Theme.size.label
                        font.weight: Font.DemiBold
                    }
                    Repeater {
                        model: Svc.Shift.topApps

                        Txt {
                            required property var modelData
                            text: `${modelData[0]} ${Svc.Shift.span(modelData[1])}`
                            font.pixelSize: Theme.size.label
                            color: Theme.c.inkSoft
                        }
                    }
                }
            }
        }
    }
}
