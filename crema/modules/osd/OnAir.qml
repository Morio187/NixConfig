import QtQuick
import Quickshell
import Quickshell.Wayland
import Quickshell.Hyprland
import qs.theme
import qs.components
import qs.services as Svc // bare State would be QtQuick's State type

// While the screen is shared, a cherry frame runs round every screen and an "On air" tab hangs
// from the top edge. It never takes clicks.
Scope {
    id: root

    property bool sharing: false
    property int captures: 0
    // The Super+Tab overview's live thumbnails are captures too, the shell's own, not on air. They
    // end about half a second after it closes, so new captures are let pass until a second after.
    readonly property bool overview: Svc.State.open === "tables"
    onOverviewChanged: if (!overview) settle.restart()
    readonly property bool capturing: captures > 0 && !overview && !settle.running
    onCapturingChanged: if (capturing) raise.restart()
    onCapturesChanged: if (captures === 0) {
        raise.stop();
        sharing = false;
    }
    Timer { id: settle; interval: 1000 }
    // A blip shorter than this (a one-shot screenshot) never raises the frame.
    Timer {
        id: raise
        interval: 300
        onTriggered: root.sharing = root.capturing
    }

    Connections {
        target: Hyprland
        // screencast>>state,owner — a 1 when a capture of a screen or window starts, a 0 when it stops
        function onRawEvent(ev: HyprlandEvent): void {
            if (ev.name === "screencast")
                root.captures = Math.max(0, root.captures + (ev.data.startsWith("1") ? 1 : -1));
        }
    }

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
            visible: root.sharing || frame.opacity > 0

            Item {
                id: frame
                anchors.fill: parent
                opacity: root.sharing ? 1 : 0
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
                    radius: 6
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
