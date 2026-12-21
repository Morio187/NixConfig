//@ pragma UseQApplication
//@ pragma DefaultEnv QS_NO_RELOAD_POPUP=1
// dev-only (glyphs.sh): the bar's icons and props of each world in GLYPH_WORLDS, at bar size, drawn as shipped and as
// a plain row for comparison, saved to $GLYPH_OUT/<world>.png at 1x
import QtQuick
import Quickshell
import qs.theme
import qs.components
import qs.services as Svc
import qs.modules.bar

ShellRoot {
    FloatingWindow {
        id: win
        implicitWidth: 420
        implicitHeight: 128
        color: Theme.c.surface

        Rectangle {
            id: canvas
            width: 420; height: 128
            color: Theme.c.surface
        Row {
            id: stage
            x: 10; y: 11
            spacing: 14
            Repeater {
                model: ["wifi", "bluetooth", "volume_up", "notifications", "keyboard", "search", "settings", "bolt"]
                MIcon { required property string modelData; icon: modelData; size: 20; color: Theme.c.ink }
            }
            PropFill { slot: "cpu"; level: 0.15; size: 22 }
            PropFill { slot: "battery"; level: 0.66; size: 22 }
            PropFill { slot: "emblem"; level: 1; size: 22 }
        }
        Row { // the bar's own props: workspaces (focused, two with windows, two empty), counter, emblem, battery, tray
            x: 10; y: 98
            spacing: 10
            PropPip { index: 0; focused: true }
            PropPip { index: 1; occupied: true }
            PropPip { index: 2; occupied: true }
            PropPip { index: 3 }
            PropPip { index: 4 }
            Item { width: 6; height: 1 }
            PropFill { slot: "counter"; size: 18 }
            PropFill { slot: "emblem"; size: 22 }
            PropFill { slot: "battery"; level: 0.6; size: 26 }
            PropFill { slot: "tray"; size: 20 }
        }
        Row { // launcher-size app icons: the drawn tiles and shipped icons in the world's frame
            x: 10; y: 50
            spacing: 14
            Repeater {
                model: ["anki", "org.kde.ark", "com.bitwarden.desktop", "firefox", "discord", "org.kde.bleachbit", "cider", "kitty"]
                AppIcon { required property string modelData; name: modelData; source: Quickshell.iconPath(modelData, true); width: 32; height: 32; sourceSize: Qt.size(64, 64) }
            }
        }
        }

        readonly property var worlds: (Quickshell.env("GLYPH_WORLDS") ?? "").split(" ").filter(s => s)
        property int i: -1
        property int beat: 0
        Component.onCompleted: if (Quickshell.env("GLYPH_LIGHT") && Theme.dark) Theme.toggle() // latte instead of espresso
        Timer {
            interval: 900; running: true; repeat: true
            // a world gets two beats before its grab: the pref is saved and read back before the theme follows
            onTriggered: {
                win.beat++;
                if (win.beat % 3 === 2 && win.i >= 0) { // grab a beat before the next switch: a grab lands on the next frame
                    const f = Quickshell.env("GLYPH_OUT") + "/" + win.worlds[win.i] + ".png";
                    canvas.grabToImage(r => r.saveToFile(f));
                }
                if (win.beat % 3 !== 0)
                    return;
                win.i++;
                if (win.i >= win.worlds.length) { console.log("GLYPHS DONE"); running = false; return; }
                Svc.Prefs.set("cafeTheme", win.worlds[win.i] === "house" ? "" : win.worlds[win.i]);
            }
        }
    }
}
