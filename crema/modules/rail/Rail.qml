import QtQuick
import QtQuick.Effects
import QtQuick.Shapes
import Quickshell
import Quickshell.Hyprland
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type

// Alt+Tab: the windows on this workspace hang as order tickets on the kitchen rail, in the order
// Alt+Tab walks them. The focused one is pulled down off the rail. Hyprland still does the cycling;
// this only shows where it is. Letting go of Alt takes the rail away (Svc.State.rail(false)).
Scope {
    id: root

    property bool shown: false
    property bool touch: false // swiped in (Svc.State.railTouch): no Alt to let go, so a tapped ticket is focused
    property real p: 0 // 0 gone, 1 shown
    readonly property var windows: Hyprland.toplevels.values.filter(t => t.workspace && t.workspace === Hyprland.focusedWorkspace)
    // the last window closed while the rail is up: take the empty rail away
    onWindowsChanged: if (shown && !windows.length) show(false)
    readonly property int ticketW: Math.min(176, Math.floor((1600 - 12 * windows.length) / Math.max(1, windows.length)))

    function show(on: bool): void {
        shown = on && windows.length > 0;
        if (shown)
            fallback.restart();
        fade.to = shown ? 1 : 0;
        fade.easing.bezierCurve = shown ? Theme.anim.curve : Theme.anim.exit;
        fade.restart();
    }
    Connections {
        target: Svc.State
        function onRail(on: bool): void {
            root.touch = false;
            root.show(on);
        }
        function onRailTouch(): void {
            root.touch = true;
            root.show(true);
        }
    }
    // If the Alt release is missed (focus grab, layout switch), the rail still goes; swiped in, it waits for a tap.
    Timer {
        id: fallback
        interval: root.touch ? 6000 : 4000
        onTriggered: Svc.State.rail(false)
    }
    Anim { id: fade; target: root; property: "p"; duration: Theme.anim.fast }

    LazyLoader {
        active: root.shown || root.p > 0

        PanelWindow {

            WlrLayershell.namespace: "crema-rail"
            WlrLayershell.layer: WlrLayer.Overlay
            WlrLayershell.keyboardFocus: WlrKeyboardFocus.None
            anchors.top: true
            margins.top: Theme.barTop + Theme.barHeight + Theme.gap
            implicitWidth: row.width + 2 * 48
            implicitHeight: 262
            exclusionMode: ExclusionMode.Ignore
            color: "transparent"
            mask: Region { item: root.touch ? row : null }

            Item {
                anchors.fill: parent
                opacity: root.p
                transform: [
                    Translate { y: (1 - root.p) * -8 },
                    Arrive { p: root.p; w: row.width + 96; h: parent.height }
                ]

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
                            // Until the first focus event after a reload, Hyprland's focus history stands in.
                            readonly property bool current: Hyprland.activeToplevel ? modelData.activated : modelData.lastIpcObject?.focusHistoryID === 0
                            readonly property var entry: DesktopEntries.applications.values && DesktopEntries.heuristicLookup(modelData.lastIpcObject?.class ?? modelData.wayland?.appId ?? "")

                            width: root.ticketW
                            height: 236

                            TapHandler {
                                enabled: root.touch
                                onTapped: {
                                    slot.modelData.wayland?.activate();
                                    Svc.State.rail(false);
                                }
                            }

                            Item {
                                id: ticket
                                width: parent.width
                                height: 190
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
                                    shadowBlur: Theme.blur(slot.current ? 0.8 : 0.5)
                                    shadowVerticalOffset: slot.current ? 6 : 3
                                }

                                AppIcon {
                                    id: appIcon
                                    name: slot.entry?.icon ?? ""
                                    x: 12
                                    y: 16
                                    width: 24
                                    height: 24
                                    sourceSize: Qt.size(48, 48)
                                    source: Quickshell.iconPath(slot.entry?.icon ?? "", true)
                                    visible: status === Image.Ready
                                }
                                MIcon {
                                    anchors.centerIn: appIcon
                                    visible: !appIcon.visible
                                    icon: "web_asset"
                                    size: 22
                                    color: Theme.c.inkSoft
                                }
                                Txt {
                                    x: 44
                                    width: parent.width - 56
                                    anchors.verticalCenter: appIcon.verticalCenter
                                    text: slot.entry?.name ?? slot.modelData.lastIpcObject?.class ?? ""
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

                                // The window itself, live while the rail is up, fitted into the ticket's lower half.
                                Item {
                                    id: shot
                                    x: 12
                                    y: 96
                                    width: parent.width - 24
                                    height: 80
                                    readonly property var size: slot.modelData.lastIpcObject?.size ?? [16, 10]
                                    readonly property real s: Math.min(width / Math.max(1, size[0]), height / Math.max(1, size[1]))

                                    Rectangle {
                                        anchors.fill: view
                                        anchors.margins: -1
                                        radius: Theme.r(3)
                                        color: Theme.c.sunken
                                        border.width: 1
                                        border.color: slot.current ? Theme.c.accent : Qt.darker(Theme.c.raised, 1.35)
                                    }
                                    ScreencopyView {
                                        id: view
                                        anchors.horizontalCenter: parent.horizontalCenter
                                        width: shot.size[0] * shot.s
                                        height: shot.size[1] * shot.s
                                        captureSource: slot.modelData.wayland
                                        live: root.shown
                                    }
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
                    radius: Theme.r(6)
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
                            radius: Theme.r(3)
                            color: Qt.darker(bar.metal, 1.6)
                        }
                    }
                }
            }
        }
    }
}
