import QtQuick
import Quickshell
import Quickshell.Hyprland
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services

// Live captions: the last words the speakers played, on a glass strip low on the focused screen.
// Click-through, so it never takes a click or a key. Super + Ctrl + L, or the launcher, turns it on and off.
Scope {
    id: root

    property real p: Whisper.captioning ? 1 : 0
    Behavior on p {
        Anim {
            duration: Whisper.captioning ? Theme.anim.normal : Theme.anim.fast
            easing.bezierCurve: Whisper.captioning ? Theme.anim.curve : Theme.anim.exit
        }
    }

    LazyLoader {
        active: root.p > 0

        PanelWindow {
            screen: Quickshell.screens.find(s => s.name === Hyprland.focusedMonitor?.name) ?? Quickshell.screens[0]
            anchors.bottom: true
            margins.bottom: 72
            implicitWidth: Math.min(900, (screen?.width ?? 1200) - 120)
            implicitHeight: strip.height
            exclusionMode: ExclusionMode.Ignore
            color: "transparent"
            mask: Region {}
            WlrLayershell.namespace: "crema-captions"
            WlrLayershell.layer: WlrLayer.Overlay
            WlrLayershell.keyboardFocus: WlrKeyboardFocus.None

            Glass {
                id: strip
                strong: true
                width: parent.width
                height: words.implicitHeight + 2 * Theme.pad
                opacity: root.p
                transform: Translate { y: (1 - root.p) * 10 }

                Txt {
                    id: words
                    x: Theme.pad
                    width: parent.width - 2 * Theme.pad
                    anchors.verticalCenter: parent.verticalCenter
                    horizontalAlignment: Text.AlignHCenter
                    wrapMode: Text.WordWrap
                    maximumLineCount: 2
                    elide: Text.ElideLeft
                    text: Whisper.caption || "Listening to what plays…"
                    color: Whisper.caption ? Theme.c.ink : Theme.c.inkSoft
                    font.pixelSize: Theme.size.large
                }
            }
        }
    }
}
