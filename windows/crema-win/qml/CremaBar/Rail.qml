import QtQuick
import QtQuick.Effects
import QtQuick.Shapes
import QtQuick.Window
import CremaWin
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type

// crema/modules/rail/Rail.qml on Windows: Alt+Tab comes from crema-win's keyboard hook instead of Windows'
// own switcher, and GlazeWM does the focusing (Sys.cycle, in the order the tickets hang). The windows of the
// focused workspace hang as order tickets on the kitchen rail, the focused one pulled down off it. Letting go
// of Alt takes the rail away (Svc.State.rail(false)). The drawing is crema's, unchanged.
QtObject {
    id: root

    property bool shown: false
    property real p: 0 // 0 gone, 1 shown
    readonly property string here: String(Sys.workspaces.find(s => s.focused)?.id ?? "")
    readonly property var windows: Sys.windows.filter(t => t.space === here)
    readonly property int ticketW: Math.min(176, Math.floor((1600 - 12 * windows.length) / Math.max(1, windows.length)))

    property Connections steps: Connections {
        target: Svc.State
        function onRail(on: bool): void {
            root.shown = on && root.windows.length > 0;
            if (root.shown)
                fallback.restart();
            fade.to = root.shown ? 1 : 0;
            fade.easing.bezierCurve = root.shown ? Theme.anim.curve : Theme.anim.exit;
            fade.restart();
        }
    }
    // If the Alt release is missed (an elevated window has the keyboard), the rail still goes.
    property Timer fallbackTimer: Timer {
        id: fallback
        interval: 4000
        onTriggered: Svc.State.rail(false)
    }
    property Anim fadeAnim: Anim { id: fade; target: root; property: "p"; duration: Theme.anim.fast }

    property Window win: Window {
        readonly property var mon: (root.windows.find(t => t.focused) ?? root.windows[0])?.mon ?? ({ gx: Screen.virtualX, gy: Screen.virtualY, gw: Screen.width, gh: Screen.height })

        title: "crema-rail"
        x: mon.gx + (mon.gw - width) / 2
        y: mon.gy + 10 + Theme.barHeight + Theme.gap
        width: row.width + 2 * 48
        height: 176
        color: "transparent"
        flags: Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool | Qt.WindowDoesNotAcceptFocus | Qt.WindowTransparentForInput
        visible: root.shown || root.p > 0

        Item {
            anchors.fill: parent
            opacity: root.p
            transform: Translate { y: (1 - root.p) * -8 }

            Row {
                id: row
                x: 48
                y: 6
                spacing: 12

                Repeater {
                    model: root.windows

                    Item {
                        id: slot

                        required property var modelData
                        required property int index
                        readonly property bool current: modelData.focused

                        width: root.ticketW
                        height: 150

                        Item {
                            id: ticket
                            width: parent.width
                            height: 104
                            y: slot.current ? 22 : 4
                            Behavior on y { Anim { duration: Theme.anim.fast } }
                            transform: Rotation {
                                origin.x: ticket.width / 2
                                angle: slot.current ? 0 : (slot.index % 2 ? 0.8 : -0.6)
                                Behavior on angle { Anim { duration: Theme.anim.fast } }
                            }

                            // Straight top (it hangs under the rail), torn zigzag foot.
                            Shape {
                                id: paper
                                anchors.fill: parent
                                visible: false
                                preferredRendererType: Shape.CurveRenderer
                                ShapePath {
                                    fillColor: Theme.c.glassStrong
                                    strokeColor: Theme.c.brass
                                    strokeWidth: Theme.border
                                    joinStyle: ShapePath.RoundJoin
                                    PathSvg {
                                        path: {
                                            const w = ticket.width, h = ticket.height, n = Math.round(w / 12), t = (w - 2) / n;
                                            let p = `M1 0 H${w - 1} V${h - 5}`;
                                            for (let i = 1; i <= n; i++)
                                                p += ` L${w - 1 - (i - 0.5) * t} ${h - 1} L${w - 1 - i * t} ${h - 5}`;
                                            return p + " Z";
                                        }
                                    }
                                }
                            }
                            MultiEffect {
                                source: paper
                                anchors.fill: paper
                                shadowEnabled: true
                                shadowColor: Theme.c.shadow
                                shadowBlur: slot.current ? 0.8 : 0.5
                                shadowVerticalOffset: slot.current ? 6 : 3
                            }

                            Image {
                                id: icon
                                x: 12
                                y: 16
                                width: 24
                                height: 24
                                sourceSize: Qt.size(48, 48)
                                source: slot.modelData.icon
                                visible: status === Image.Ready
                            }
                            MIcon {
                                anchors.centerIn: icon
                                visible: !icon.visible
                                icon: "web_asset"
                                size: 22
                                color: Theme.c.inkSoft
                            }
                            Txt {
                                x: 44
                                width: parent.width - 56
                                anchors.verticalCenter: icon.verticalCenter
                                text: slot.modelData.app
                                font.pixelSize: Theme.size.small
                                color: Theme.c.inkSoft
                            }
                            Txt {
                                x: 12
                                y: 48
                                width: parent.width - 24
                                text: slot.modelData.title
                                wrapMode: Text.Wrap
                                maximumLineCount: 2
                                lineHeight: 1.1
                                font.pixelSize: Theme.size.label
                                font.weight: slot.current ? Font.DemiBold : Font.Normal
                                color: slot.current ? Theme.c.ink : Theme.c.inkSoft
                            }
                        }
                    }
                }
            }

            // The rail: a brass bar on two brackets, drawn over the tickets' tops.
            Rectangle {
                id: bar
                x: 24
                y: 2
                width: row.width + 48
                height: 12
                radius: 6
                readonly property color metal: Qt.rgba(Theme.c.brass.r, Theme.c.brass.g, Theme.c.brass.b, 1)
                gradient: Gradient {
                    GradientStop { position: 0; color: Qt.lighter(bar.metal, 1.35) }
                    GradientStop { position: 0.45; color: bar.metal }
                    GradientStop { position: 1; color: Qt.darker(bar.metal, 1.35) }
                }
                border.width: 1
                border.color: Qt.darker(metal, 1.5)

                Repeater {
                    model: 2
                    Rectangle { // bracket screws at each end
                        required property int index
                        x: index ? parent.width - 14 : 8
                        anchors.verticalCenter: parent.verticalCenter
                        width: 6
                        height: 6
                        radius: 3
                        color: Qt.darker(bar.metal, 1.6)
                    }
                }
            }
        }
    }
}
