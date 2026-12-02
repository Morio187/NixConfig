import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Wayland
import qs.theme
import qs.components

// The café opens at login: the shutter rolls up once per Hyprland session, over everything and click-through.
// Shell reloads and restarts in the same session find the session id already written and stay quiet.
Scope {
    id: root

    readonly property string session: Quickshell.env("HYPRLAND_INSTANCE_SIGNATURE") ?? ""
    readonly property int wait: 400 // let the desktop draw behind it first
    property bool opening: false

    FileView {
        id: opened
        path: Quickshell.statePath("opened-session")
        blockLoading: true
        printErrors: false
    }

    Component.onCompleted: {
        if (session === "" || opened.text().trim() === session)
            return;
        opened.setText(session);
        opening = true;
    }

    Variants {
        model: root.opening ? Quickshell.screens : []

        PanelWindow {
            required property ShellScreen modelData

            screen: modelData
            anchors { top: true; bottom: true; left: true; right: true }
            exclusionMode: ExclusionMode.Ignore
            color: "transparent"
            mask: Region {}
            WlrLayershell.namespace: "crema-shutter"
            WlrLayershell.layer: WlrLayer.Overlay

            Shutter {
                anchors.fill: parent

                SequentialAnimation on down {
                    PauseAnimation { duration: root.wait }
                    NumberAnimation { from: 1; to: 0; duration: Theme.anim.shutter; easing.type: Easing.InOutCubic }
                }
            }
        }
    }

    // A timer, not the animation: nothing can keep the shutter down.
    Timer {
        running: root.opening
        interval: root.wait + Theme.anim.shutter + 100
        onTriggered: root.opening = false
    }
}
