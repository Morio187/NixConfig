import QtQuick
import Quickshell
import Quickshell.Hyprland
import Quickshell.Wayland
import qs.theme
import qs.services

// Find the pointer: Ctrl tapped twice within 400 ms draws a ring that closes in on it, holds, and
// fades, about 1 s in all. Hyprland passes every Ctrl release on to the app and tells crema as a
// custom "crema-ctrl x y" event (hypr-user.lua). Never over a fullscreen window. Click-through
// overlay, up only while the ring shows. Off with the Back office's "Find the pointer".
Scope {
    id: root

    property real last: 0

    Connections {
        target: Hyprland
        function onRawEvent(ev: HyprlandEvent): void {
            if (ev.name !== "custom" || !ev.data.startsWith("crema-ctrl ") || !Prefs.findMouse)
                return;
            const now = Date.now();
            if (now - root.last > 400) {
                root.last = now;
                return;
            }
            root.last = 0;
            const [x, y] = ev.data.slice(11).split(" ").map(Number);
            for (const w of screens.instances) {
                const s = w.modelData;
                if (x >= s.x && x < s.x + s.width && y >= s.y && y < s.y + s.height
                        && !Hyprland.monitorFor(s)?.activeWorkspace?.hasFullscreen)
                    w.show(x - s.x, y - s.y);
            }
        }
    }

    Variants {
        id: screens
        model: Quickshell.screens

        PanelWindow {
            id: win

            required property ShellScreen modelData

            function show(x: real, y: real): void {
                ring.cx = x;
                ring.cy = y;
                run.restart();
            }

            screen: modelData
            visible: run.running
            anchors { top: true; bottom: true; left: true; right: true }
            exclusionMode: ExclusionMode.Ignore
            color: "transparent"
            mask: Region {}
            WlrLayershell.namespace: "crema-findmouse"
            WlrLayershell.layer: WlrLayer.Overlay
            WlrLayershell.keyboardFocus: WlrKeyboardFocus.None

            // A coffee ring with a foam ring inside, like the click ring, but wide and slow to leave.
            Rectangle {
                id: ring
                property real cx: 0
                property real cy: 0
                property real r: 120

                x: cx - r
                y: cy - r
                width: 2 * r
                height: 2 * r
                radius: r
                color: "transparent"
                border.width: 3
                border.color: Theme.c.accent

                Rectangle {
                    anchors.centerIn: parent
                    width: parent.width - 10
                    height: width
                    radius: width / 2
                    color: "transparent"
                    border.width: 2
                    border.color: Theme.c.foam
                }
            }

            SequentialAnimation {
                id: run
                ParallelAnimation {
                    NumberAnimation { target: ring; property: "r"; from: 120; to: 30; duration: Theme.anim.slow; easing.type: Easing.OutCubic }
                    NumberAnimation { target: ring; property: "opacity"; from: 0; to: 0.95; duration: Theme.anim.fast }
                }
                PauseAnimation { duration: 520 }
                NumberAnimation { target: ring; property: "opacity"; to: 0; duration: Theme.anim.normal; easing.type: Easing.InCubic }
            }
        }
    }
}
