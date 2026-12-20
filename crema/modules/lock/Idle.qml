import QtQuick
import QtQuick.Effects
import Quickshell
import Quickshell.Wayland
import Quickshell.Hyprland
import qs.theme
import qs.components
import qs.services
import qs.services as Svc // bare State would be QtQuick's State type

// Idle policy: screensaver after 10 minutes (Saver.qml), lock after 15, screen off after 20, never suspend.
// Both timers respect inhibitors (a playing video keeps the screen alive) and pause for a Double shot.
// Half a minute before the lock, a cup goes cold at the top of the screen; any input keeps working.
// CREMA_IDLE_LOCK / CREMA_IDLE_OFF override the seconds for testing; dry runs never touch the screen.
Scope {
    id: root

    required property bool dry

    readonly property int lockAfter: parseInt(Quickshell.env("CREMA_IDLE_LOCK") ?? "") || Prefs.lockAfter
    readonly property int offAfter: parseInt(Quickshell.env("CREMA_IDLE_OFF") ?? "") || Prefs.offAfter

    // Hyprland's Lua config takes Lua dispatchers; dpms actions are enable / disable.
    function screen(on: bool): void {
        if (dry)
            console.log("crema idle: screen", on ? "on" : "off", "(dry run, not sent)");
        else {
            Hyprland.dispatch(`hl.dsp.dpms({ action = "${on ? "enable" : "disable"}" })`);
            Svc.State.dark = !on;
        }
    }

    readonly property int warnFor: 30
    property int left: warnFor
    readonly property bool cooling: coolWatch.isIdle && !Svc.State.locked

    IdleMonitor {
        id: coolWatch
        timeout: Math.max(1, root.lockAfter - root.warnFor)
        respectInhibitors: true
        enabled: !Svc.State.caffeine && root.lockAfter > root.warnFor
    }
    onCoolingChanged: left = warnFor
    Timer {
        running: root.cooling && root.left > 0
        interval: 1000
        repeat: true
        onTriggered: root.left--
    }

    LazyLoader {
        active: root.cooling

        PanelWindow {
            WlrLayershell.namespace: "crema-osd" // the OSD's blur rule fits this notice too
            WlrLayershell.layer: WlrLayer.Overlay
            WlrLayershell.keyboardFocus: WlrKeyboardFocus.None
            anchors.top: true
            margins.top: Theme.barTop + Theme.barHeight + 4
            implicitWidth: 380 + 32
            implicitHeight: 64 + 32
            exclusionMode: ExclusionMode.Ignore
            color: "transparent"
            mask: Region {}

            Item {
                id: card

                property real warm: root.left / root.warnFor // 1 just poured, 0 cold

                anchors.centerIn: parent
                width: 380
                height: 64
                property real p: 0
                opacity: p
                transform: Translate { y: (card.p - 1) * 10 } // drops in from under the bar
                Anim on p { from: 0; to: 1 }
                Behavior on warm { Anim { duration: 1000; easing.type: Easing.Linear } }

                Glass {
                    id: glass
                    anchors.fill: parent
                    strong: true
                    visible: false
                }
                MultiEffect {
                    source: glass
                    anchors.fill: glass
                    shadowEnabled: true
                    shadowColor: Theme.c.shadow
                    shadowBlur: Theme.blur(0.6)
                    shadowVerticalOffset: 4
                }

                // the steam thins out as the cup cools
                Item {
                    id: cup
                    anchors.verticalCenter: parent.verticalCenter
                    x: 16
                    width: 30
                    height: 30
                    CoffeeIcon { name: "cupHot"; size: 30; opacity: card.warm }
                    CoffeeIcon { name: "cup"; size: 30; color: Theme.c.inkFaint; opacity: 1 - card.warm }
                }
                Column {
                    anchors.verticalCenter: parent.verticalCenter
                    x: 62
                    spacing: 2
                    Txt {
                        display: true
                        text: Theme.world.props ? "Still there?" : "Your coffee is getting cold"
                        font.pixelSize: Theme.size.label
                        font.weight: Font.DemiBold
                    }
                    Txt {
                        text: `Locking in ${root.left} s · move the mouse to keep working`
                        color: Theme.c.inkSoft
                        font.pixelSize: Theme.size.small
                    }
                }
            }
        }
    }

    IdleMonitor {
        timeout: root.lockAfter
        respectInhibitors: true
        enabled: !Svc.State.caffeine
        onIsIdleChanged: {
            if (isIdle && !Svc.State.locked)
                Svc.State.lock();
        }
    }

    IdleMonitor {
        timeout: root.offAfter
        respectInhibitors: true
        enabled: !Svc.State.caffeine
        onIsIdleChanged: root.screen(!isIdle)
    }
}
