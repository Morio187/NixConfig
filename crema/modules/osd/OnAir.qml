import QtQuick
import Quickshell
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type

// While the screen is shared, a cherry frame runs round every screen and an "On air" tab hangs
// from the top edge. It never takes clicks.
Scope {
    id: root

    Variants {
        model: Quickshell.screens

        PanelWindow {
            required property ShellScreen modelData

            screen: modelData
            WlrLayershell.namespace: "crema-onair"
            WlrLayershell.layer: WlrLayer.Overlay
            anchors {
                top: true
                bottom: true
                left: true
                right: true
            }
            exclusionMode: ExclusionMode.Ignore
            color: "transparent"
            mask: Region {}
            visible: Svc.Live.sharing || frame.opacity > 0

            Item {
                id: frame
                anchors.fill: parent
                opacity: Svc.Live.sharing ? 1 : 0
                Behavior on opacity { Anim { duration: Theme.anim.normal } }

                Rectangle {
                    anchors.fill: parent
                    color: "transparent"
                    border.color: Theme.c.cherry
                    border.width: 3
                }
                Rectangle {
                    anchors.horizontalCenter: parent.horizontalCenter
                    y: -6
                    width: onAir.implicitWidth + 24
                    height: 28
                    radius: Theme.r(6)
                    color: Theme.c.cherry

                    Txt {
                        id: onAir
                        anchors.centerIn: parent
                        anchors.verticalCenterOffset: 3
                        display: true
                        text: "On air"
                        color: Theme.c.surface
                        font.pixelSize: Theme.size.body
                        font.weight: Font.DemiBold
                    }
                }
            }
        }
    }
}
