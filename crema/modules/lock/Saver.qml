import QtQuick
import Quickshell
import Quickshell.Wayland
import qs.theme
import qs.services
import qs.services as Svc // bare State would be QtQuick's State type

// The screensaver: after Prefs.saverAfter seconds idle (before the lock), every screen goes dark espresso with the
// café cat asleep in the middle and the time under it. Cat and clock wander a little each minute, so nothing burns
// into an OLED panel. Any input ends it; it respects inhibitors (a playing video) and a Double shot.
Scope {
    id: root

    readonly property int after: parseInt(Quickshell.env("CREMA_IDLE_SAVER") ?? "") || Prefs.saverAfter

    IdleMonitor {
        id: watch
        timeout: Math.max(1, root.after)
        respectInhibitors: true
        enabled: !Svc.State.caffeine && root.after > 0
    }

    LazyLoader {
        active: watch.isIdle && !Svc.State.locked

        Variants {
            model: Quickshell.screens

            PanelWindow {
                id: win
                required property var modelData
                screen: modelData
                WlrLayershell.namespace: "crema-saver"
                WlrLayershell.layer: WlrLayer.Overlay
                WlrLayershell.keyboardFocus: WlrKeyboardFocus.None
                anchors { top: true; bottom: true; left: true; right: true }
                exclusionMode: ExclusionMode.Ignore
                color: "transparent"

                SaverFace {
                    anchors.fill: parent
                }
            }
        }
    }
}
