import QtQuick
import Quickshell
import Quickshell.Wayland
import qs.theme
import qs.services
import qs.components

// While a scrolling screenshot runs: a crema edge just outside the grabbed area (never inside it, so it is
// not in the frames) and a note on how to finish. Clicks and the wheel go straight through.
Scope {
    Variants {
        model: Capture.scrollArea ? Quickshell.screens : []

        PanelWindow {
            id: win

            required property ShellScreen modelData
            readonly property var a: Capture.scrollArea ?? { x: 0, y: 0, w: 0, h: 0 } // null for a moment while closing

            screen: modelData
            anchors { top: true; bottom: true; left: true; right: true }
            exclusionMode: ExclusionMode.Ignore
            color: "transparent"
            mask: Region {}
            WlrLayershell.namespace: "crema-scrollframe"
            WlrLayershell.layer: WlrLayer.Overlay
            WlrLayershell.keyboardFocus: WlrKeyboardFocus.None

            Rectangle {
                id: edge
                x: win.a.x - win.modelData.x - 4
                y: win.a.y - win.modelData.y - 4
                width: win.a.w + 8
                height: win.a.h + 8
                radius: Theme.radiusSmall
                color: "transparent"
                border.width: 2
                border.color: Theme.c.accent
                opacity: 0
                Component.onCompleted: opacity = 1
                Behavior on opacity { NumberAnimation { duration: Theme.anim.fast } }
            }

            // Above the area when there is room, else below it; a full-screen area gets no note.
            Rectangle {
                readonly property bool above: edge.y >= height + 8
                visible: above || edge.y + edge.height + height + 8 <= win.height
                x: edge.x
                y: above ? edge.y - height - 6 : edge.y + edge.height + 6
                width: note.implicitWidth + 20
                height: note.implicitHeight + 10
                radius: Theme.radiusSmall
                color: Theme.c.accent
                opacity: edge.opacity

                Txt {
                    id: note
                    anchors.centerIn: parent
                    color: Theme.c.accentInk
                    text: "Scroll, then Super + Ctrl + S to save"
                }
            }
        }
    }
}
