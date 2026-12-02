import QtQuick
import Quickshell
import Quickshell.Hyprland
import Quickshell.Wayland
import qs.theme
import qs.services

// A click leaves a ring where it landed, like a cup lifted off the counter, gone in 280 ms. Hyprland
// passes every left click on to the app and tells crema as a custom "crema-click x y" event
// (hypr-user.lua). Never over a fullscreen window. Click-through overlay, up only while a ring shows.
Scope {
    Connections {
        target: Hyprland
        function onRawEvent(ev: HyprlandEvent): void {
            if (ev.name !== "custom" || !ev.data.startsWith("crema-click ") || Capture.busy)
                return;
            const [x, y] = ev.data.slice(12).split(" ").map(Number);
            for (const w of screens.instances) {
                const s = w.modelData;
                if (x >= s.x && x < s.x + s.width && y >= s.y && y < s.y + s.height
                        && !Hyprland.monitorFor(s)?.activeWorkspace?.hasFullscreen)
                    w.rings.append({ rx: x - s.x, ry: y - s.y });
            }
        }
    }

    Variants {
        id: screens
        model: Quickshell.screens

        PanelWindow {
            id: win

            required property ShellScreen modelData
            readonly property ListModel rings: ListModel {}

            screen: modelData
            visible: rings.count > 0
            anchors { top: true; bottom: true; left: true; right: true }
            exclusionMode: ExclusionMode.Ignore
            color: "transparent"
            mask: Region {}
            WlrLayershell.namespace: "crema-click"
            WlrLayershell.layer: WlrLayer.Overlay
            WlrLayershell.keyboardFocus: WlrKeyboardFocus.None

            Repeater {
                model: win.rings

                // The coffee ring, and the foam ring inside it.
                Rectangle {
                    id: ring
                    required property real rx
                    required property real ry
                    property real p: 0
                    readonly property real r: 5 + 21 * p

                    x: rx - r
                    y: ry - r
                    width: 2 * r
                    height: 2 * r
                    radius: r
                    color: "transparent"
                    border.width: 2
                    border.color: Theme.c.accent
                    opacity: 0.85 * (1 - p)

                    Rectangle {
                        anchors.centerIn: parent
                        width: parent.width * 0.6
                        height: width
                        radius: width / 2
                        color: "transparent"
                        border.width: 1.5
                        border.color: Theme.c.foam
                    }

                    // All rings last the same time, so the one finishing is always the oldest.
                    NumberAnimation on p {
                        from: 0
                        to: 1
                        duration: Theme.anim.slow
                        easing.type: Easing.OutCubic
                        onFinished: win.rings.remove(0)
                    }
                }
            }
        }
    }
}
