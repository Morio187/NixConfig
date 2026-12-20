//@ pragma UseQApplication
//@ pragma DefaultEnv QS_NO_RELOAD_POPUP=1
// dev-only (frames.sh): for every world, every piece colour as an app tile's block: the frame's glyph ink must stand
// 3:1 off the block where the glyph sits on it; and every installed app must have a shipped icon or get the fallback.
// Logs "FRAMES FAIL <world> <kind> <piece> <ink> <ratio>" and "FRAMES APPS <n> fallbacks: …", then "FRAMES DONE <fails>".
import QtQuick
import Quickshell
import qs.theme
import qs.components
import qs.services as Svc
import "theme/Themes.js" as Themes

ShellRoot {
    FloatingWindow {
        id: win
        implicitWidth: 64; implicitHeight: 64
        Repeater {
            id: rep
            model: Theme.world.pieces
            AppFrame { required property string modelData; width: 48; height: 48; block: modelData }
        }
        readonly property var worlds: Object.keys(Themes.worlds).concat(["-"], Object.keys(Themes.worlds)) // "-": flip latte/espresso, then all again
        property int i: -1
        property int beat: 0
        property int fails: 0
        property int checked: 0
        Timer {
            interval: 300; running: true; repeat: true
            onTriggered: {
                win.beat++;
                if (win.beat % 3 !== 0) return;
                if (win.i >= 0) {
                    const w = win.worlds[win.i];
                    if (w === "-") { win.i++; Svc.Prefs.set("cafeTheme", win.worlds[win.i]); return; }
                    for (let k = 0; k < rep.count; k++) {
                        const f = rep.itemAt(k);
                        if (f.sitsOnFace) win.checked++;
                        if (f.sitsOnFace && f.contrast(f.ink, f.face) < 3) {
                            win.fails++;
                            console.log("FRAMES FAIL", w, Theme.dark ? "espresso" : "latte", f.kind, f.face, "ink", f.ink, f.contrast(f.ink, f.face).toFixed(2));
                        }
                    }
                }
                win.i++;
                if (win.i >= win.worlds.length) {
                    const none = DesktopEntries.applications.values.filter(e => !e.noDisplay && Quickshell.iconPath(e.icon, true) === "").map(e => e.name);
                    console.log("FRAMES APPS", none.length, "fallbacks:", none.join(", "));
                    console.log("FRAMES CHECKED", win.checked, "tiles on their face");
                    console.log("FRAMES DONE", win.fails);
                    running = false;
                    return;
                }
                if (win.worlds[win.i] === "-") Theme.toggle(); else Svc.Prefs.set("cafeTheme", win.worlds[win.i]);
            }
        }
    }
}
