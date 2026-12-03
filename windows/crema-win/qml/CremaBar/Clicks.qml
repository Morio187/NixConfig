import QtQuick
import QtQuick.Window
import CremaWin
import qs.theme

// crema/modules/desktop/Clicks.qml on Windows: a low-level mouse hook (Desk.clicked, which skips
// fullscreen monitors) instead of Hyprland's custom "crema-click" event. A click leaves a ring where it
// landed, like a cup lifted off the counter, gone in 280 ms. A click-through window per screen, up only
// while a ring shows.
QtObject {
    id: root

    property Connections events: Connections {
        target: Desk
        function onClicked(x, y) {
            for (let i = 0; i < root.screens.count; i++) {
                const w = root.screens.objectAt(i);
                const s = w.modelData;
                if (x >= s.virtualX && x < s.virtualX + s.width && y >= s.virtualY && y < s.virtualY + s.height)
                    w.rings.append({ rx: x - s.virtualX, ry: y - s.virtualY });
            }
        }
    }

    property Instantiator screens: Instantiator {
        model: Qt.application.screens

        delegate: Window {
            id: win

            required property var modelData
            readonly property ListModel rings: ListModel {}

            title: "crema-click"
            screen: modelData
            x: modelData.virtualX
            y: modelData.virtualY
            width: modelData.width
            height: modelData.height
            visible: rings.count > 0
            color: "transparent"
            flags: Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool | Qt.WindowDoesNotAcceptFocus | Qt.WindowTransparentForInput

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
