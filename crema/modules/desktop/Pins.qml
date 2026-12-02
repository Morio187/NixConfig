import QtQuick
import QtQuick.Shapes
import Quickshell
import Quickshell.Wayland
import Quickshell.Hyprland
import qs.theme
import qs.components

// A brass pin pushed through the top edge of every floating or pinned window. Hyprland sends no event
// while a window is dragged, so the pins look again four times a second while any are up; a pin whose
// window moved is pulled out, and pushed back in once the window rests.
Scope {
    id: root

    readonly property bool any: Hyprland.toplevels.values.some(t => (t.lastIpcObject?.floating || t.lastIpcObject?.pinned) && t.workspace?.active)

    Connections {
        target: Hyprland
        function onRawEvent(ev: HyprlandEvent): void {
            if (["openwindow", "closewindow", "movewindowv2", "changefloatingmode", "pin", "workspacev2", "fullscreen", "activespecial"].includes(ev.name)
                    || (ev.name === "custom" && ev.data.startsWith("crema-drain "))) // a window starts draining
                Hyprland.refreshToplevels();
        }
    }
    Timer {
        running: root.any
        interval: 250
        repeat: true
        onTriggered: Hyprland.refreshToplevels()
    }

    Variants {
        model: Quickshell.screens

        PanelWindow {
            id: win

            required property ShellScreen modelData

            screen: modelData
            anchors {
                top: true
                bottom: true
                left: true
                right: true
            }
            exclusionMode: ExclusionMode.Ignore
            color: "transparent"
            mask: Region {}
            WlrLayershell.namespace: "crema-pins"
            WlrLayershell.layer: WlrLayer.Top
            WlrLayershell.keyboardFocus: WlrKeyboardFocus.None

            Repeater {
                model: Hyprland.toplevels

                Item {
                    id: pin

                    required property HyprlandToplevel modelData
                    readonly property var o: modelData.lastIpcObject ?? ({})
                    readonly property real wx: (o.at?.[0] ?? 0) - (modelData.monitor?.x ?? 0)
                    readonly property real wy: (o.at?.[1] ?? 0) - (modelData.monitor?.y ?? 0)
                    readonly property real ww: o.size?.[0] ?? 0
                    readonly property bool up: !!(o.floating || o.pinned) && modelData.workspace?.active === true
                        && !(o.fullscreen > 0) && ww >= 120 && (o.size?.[1] ?? 0) >= 80
                        && modelData.monitor?.name === win.modelData.name
                        && !(o.tags ?? []).includes("crema-drain") // its window is being drained (keybinds.lua)
                    property bool resting: true

                    function moved(): void {
                        resting = false;
                        settle.restart();
                    }
                    onWxChanged: moved()
                    onWyChanged: moved()

                    Timer {
                        id: settle
                        interval: 400
                        onTriggered: pin.resting = true
                    }

                    x: wx + ww / 2 - width / 2
                    y: wy - 8
                    width: 18
                    height: 18
                    opacity: up && resting ? 1 : 0
                    scale: resting ? 1 : 1.35 // lifted off the window, then pressed back in
                    Behavior on opacity { Anim { duration: Theme.anim.fast } }
                    Behavior on scale { Anim { easing.bezierCurve: Theme.anim.overshoot } }

                    Shape {
                        id: head
                        anchors.fill: parent
                        preferredRendererType: Shape.CurveRenderer

                        readonly property color brass: Qt.rgba(Theme.c.brass.r, Theme.c.brass.g, Theme.c.brass.b, 1)

                        // its shadow on the window
                        ShapePath {
                            strokeColor: "transparent"
                            fillColor: Theme.c.shadow
                            PathAngleArc { centerX: 10.5; centerY: 11; radiusX: 5.5; radiusY: 4.5; startAngle: 0; sweepAngle: 360 }
                        }
                        // the domed head
                        ShapePath {
                            strokeColor: Qt.darker(head.brass, 1.5)
                            strokeWidth: 1
                            fillGradient: RadialGradient {
                                centerX: 7.5
                                centerY: 6.5
                                centerRadius: 6
                                focalX: 7
                                focalY: 6
                                GradientStop { position: 0; color: Qt.lighter(head.brass, 1.45) }
                                GradientStop { position: 1; color: head.brass }
                            }
                            PathAngleArc { centerX: 9; centerY: 8.5; radiusX: 5; radiusY: 5; startAngle: 0; sweepAngle: 360 }
                        }
                    }
                }
            }
        }
    }
}
