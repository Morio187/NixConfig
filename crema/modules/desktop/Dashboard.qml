import QtQuick
import Quickshell
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services
import qs.services as Svc // bare State would be QtQuick's State type
import qs.modules.control // Paper

// The dashboard: a sheet of paper that slides down out of the screen's top edge, in the gap between the
// bar's islands. Rest the pointer on the top middle for 120 ms (or press Super + I); it goes back up once the
// pointer has been on it and leaves. Gone in game mode, like the hot corners.
Variants {
    model: Live.mode === "game" ? [] : Quickshell.screens

    PanelWindow {
        id: win

        required property ShellScreen modelData
        screen: modelData

        readonly property bool open: Svc.State.open === "dash"
        readonly property int sheetW: 480
        readonly property int pad: 16 // room for the sheet's shadow
        property bool seen: false     // the pointer has been on the sheet since it opened

        // 0 = up out of sight, 1 = down
        property real t: open ? 1 : 0
        Behavior on t {
            Anim {
                duration: win.open ? Theme.anim.normal : Theme.anim.fast
                easing.bezierCurve: win.open ? Theme.anim.curve : Theme.anim.exit
            }
        }
        onOpenChanged: seen = false

        anchors.top: true
        implicitWidth: sheetW + 2 * pad
        implicitHeight: sheet.height + pad
        exclusionMode: ExclusionMode.Ignore // sits on the screen's top edge, not under the bar
        WlrLayershell.namespace: "crema-dash"
        color: "transparent"
        mask: Region { item: win.open ? sheet : tip }

        // the trigger: a strip along the top edge, the sheet's width
        MouseArea {
            id: tip
            x: win.pad
            width: win.sheetW
            height: 2
            hoverEnabled: true
            onContainsMouseChanged: containsMouse ? dwell.restart() : dwell.stop()
            Timer {
                id: dwell
                interval: 120 // passing by on the way to a window's title does not count
                onTriggered: if (!win.open) Svc.State.toggle("dash")
            }
        }

        HoverHandler {
            target: sheet
            onHoveredChanged: {
                if (hovered) {
                    win.seen = true;
                    grace.stop();
                } else if (win.seen) {
                    grace.restart();
                }
            }
        }
        Timer {
            id: grace
            interval: 250
            onTriggered: if (win.open) Svc.State.close()
        }

        Paper {
            id: sheet

            x: win.pad
            // its top corners stay above the screen edge, so it comes out of the edge rather than floating
            y: -Theme.radius - (1 - win.t) * (height + win.pad)
            width: win.sheetW
            height: Theme.radius + body.height + 2 * Theme.pad + 20
            visible: win.t > 0

            Column {
                id: body
                anchors.horizontalCenter: parent.horizontalCenter
                y: Theme.radius + Theme.pad + 8
                spacing: 2

                Txt {
                    anchors.horizontalCenter: parent.horizontalCenter
                    display: true
                    text: Qt.formatDate(Time.now, "dddd")
                    font.pixelSize: 30
                    font.weight: Font.Medium
                    font.letterSpacing: 1
                }
                // the rule under a menu's title, a bean at its middle (as on the menu card)
                Row {
                    anchors.horizontalCenter: parent.horizontalCenter
                    spacing: 8
                    Rectangle { anchors.verticalCenter: parent.verticalCenter; width: 64; height: 1; color: Theme.c.inkFaint }
                    CoffeeIcon { name: "bean"; size: 14; filled: true; color: Theme.c.accent; cutColor: Theme.c.surface; rotation: -24 }
                    Rectangle { anchors.verticalCenter: parent.verticalCenter; width: 64; height: 1; color: Theme.c.inkFaint }
                }
                Txt {
                    anchors.horizontalCenter: parent.horizontalCenter
                    topPadding: 2
                    text: Qt.formatDate(Time.now, "d MMMM yyyy")
                    color: Theme.c.inkSoft
                    font.italic: true
                }
                Txt {
                    anchors.horizontalCenter: parent.horizontalCenter
                    topPadding: 22
                    text: "Nothing on the sheet yet."
                    color: Theme.c.inkSoft
                }
            }
        }
    }
}
