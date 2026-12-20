import QtQuick
import Quickshell
import Quickshell.Hyprland
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services as Svc

// Screen ruler (Super + Alt + M): drag between two points to read the distance in screen pixels.
// A new drag starts a new measure; Esc or a right click puts the ruler away.
Scope {
    id: root

    readonly property bool open: Svc.State.open === "ruler"
    property real p: 0

    onOpenChanged: {
        fade.to = open ? 1 : 0;
        fade.easing.bezierCurve = open ? Theme.anim.curve : Theme.anim.exit;
        fade.restart();
    }
    Anim { id: fade; target: root; property: "p"; duration: Theme.anim.fast }

    LazyLoader {
        active: root.open || root.p > 0

        PanelWindow {
            id: win

            readonly property real scale: Hyprland.focusedMonitor?.scale ?? 1
            property point a
            property point b
            property bool measured: false
            readonly property int dx: Math.round(Math.abs(b.x - a.x) * scale)
            readonly property int dy: Math.round(Math.abs(b.y - a.y) * scale)

            screen: Quickshell.screens.find(s => s.name === Hyprland.focusedMonitor?.name) ?? null
            WlrLayershell.namespace: "crema-ruler"
            WlrLayershell.layer: WlrLayer.Overlay
            WlrLayershell.keyboardFocus: root.open ? WlrKeyboardFocus.Exclusive : WlrKeyboardFocus.None
            anchors { top: true; bottom: true; left: true; right: true }
            exclusionMode: ExclusionMode.Ignore
            color: "transparent"

            Item {
                anchors.fill: parent
                focus: true
                opacity: root.p
                Keys.onEscapePressed: Svc.State.close()

                // A faint wash, so it is clear the screen is being measured, not clicked.
                Rectangle {
                    anchors.fill: parent
                    color: Theme.c.surface
                    opacity: 0.12
                }

                MouseArea {
                    anchors.fill: parent
                    acceptedButtons: Qt.LeftButton | Qt.RightButton
                    cursorShape: Qt.CrossCursor
                    onPressed: m => {
                        if (m.button === Qt.RightButton) {
                            Svc.State.close();
                            return;
                        }
                        win.a = win.b = Qt.point(m.x, m.y);
                        win.measured = true;
                    }
                    onPositionChanged: m => {
                        if (pressed)
                            win.b = Qt.point(m.x, m.y);
                    }
                }

                // The two legs, dashed, then the measure itself.
                Rectangle {
                    visible: win.measured && win.dx > 0 && win.dy > 0
                    x: Math.min(win.a.x, win.b.x)
                    y: win.a.y - 0.5
                    width: Math.abs(win.b.x - win.a.x)
                    height: 1
                    color: Theme.c.inkSoft
                    opacity: 0.6
                }
                Rectangle {
                    visible: win.measured && win.dx > 0 && win.dy > 0
                    x: win.b.x - 0.5
                    y: Math.min(win.a.y, win.b.y)
                    width: 1
                    height: Math.abs(win.b.y - win.a.y)
                    color: Theme.c.inkSoft
                    opacity: 0.6
                }
                Rectangle {
                    visible: win.measured
                    x: win.a.x
                    y: win.a.y - 1
                    width: Math.hypot(win.b.x - win.a.x, win.b.y - win.a.y)
                    height: 2
                    color: Theme.c.accent
                    transformOrigin: Item.Left
                    rotation: Math.atan2(win.b.y - win.a.y, win.b.x - win.a.x) * 180 / Math.PI
                    antialiasing: true
                }
                Repeater {
                    model: win.measured ? [win.a, win.b] : []
                    Rectangle {
                        required property point modelData
                        x: modelData.x - 4
                        y: modelData.y - 4
                        width: 8
                        height: 8
                        radius: Theme.r(4)
                        color: Theme.c.accent
                        border.width: 2
                        border.color: Theme.c.surface
                    }
                }

                // The reading, beside the end point, kept on screen.
                Glass {
                    strong: true
                    width: reading.implicitWidth + 20
                    height: reading.implicitHeight + 12
                    x: win.measured ? Math.min(win.b.x + 14, parent.width - width - 8) : (parent.width - width) / 2
                    y: win.measured ? Math.min(win.b.y + 14, parent.height - height - 8) : parent.height / 2 - height / 2
                    Txt {
                        id: reading
                        anchors.centerIn: parent
                        text: win.measured ? `${win.dx} × ${win.dy} px · ${Math.round(Math.hypot(win.dx, win.dy))} px` : "Drag to measure · Esc puts the ruler away"
                        font.pixelSize: Theme.size.small
                        font.features: { "tnum": 1 }
                        color: Theme.c.ink
                    }
                }
            }
        }
    }
}
