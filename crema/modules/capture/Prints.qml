import QtQuick
import Quickshell
import Quickshell.Wayland
import qs.services

// The bottom-right corner where the screen tools hand over what they made: a polaroid for a screenshot,
// a cup for a picked colour. Text read off the screen arrives as an order ticket instead.
// Only the polaroid takes the pointer; the rest of the window lets clicks through.
Scope {
    id: root

    property string snap: ""
    property string colour: ""

    Connections {
        target: Capture
        function onShot(file: string): void {
            root.snap = file;
        }
        function onTasted(hex: string): void {
            root.colour = hex;
        }
    }

    LazyLoader {
        active: root.snap !== "" || root.colour !== ""

        PanelWindow {
            WlrLayershell.namespace: "crema-capture"
            WlrLayershell.layer: WlrLayer.Overlay
            WlrLayershell.keyboardFocus: WlrKeyboardFocus.None
            anchors { bottom: true; right: true }
            implicitWidth: 320
            implicitHeight: 500
            exclusionMode: ExclusionMode.Ignore
            color: "transparent"
            mask: Region { item: polaroid.visible ? polaroid : null }

            Column {
                anchors { right: parent.right; bottom: parent.bottom; margins: 24 }
                spacing: 14

                TasteCard {
                    anchors.right: parent.right
                    hex: root.colour
                    onDone: root.colour = ""
                }
                Polaroid {
                    id: polaroid
                    anchors.right: parent.right
                    file: root.snap
                    onDone: root.snap = ""
                }
            }
        }
    }
}
