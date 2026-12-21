import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services
import "Grade.js" as Grade

// The wallpaper fits the café theme: a wash in the theme's accent on the Bottom layer (above the wallpaper engine,
// under every window, beside WallTint), as strong as the wallpaper needs (Grade.js: 0 when its colours already sit
// near the theme's, at most 14 %). The wallpaper's mean colour is measured once from Steam's preview of it and kept in
// ~/.cache/crema/wallgrade.json. Back office: "Wallpaper fits the theme" and its strength.
Scope {
    id: root

    readonly property string home: Quickshell.env("HOME")
    property string wall: "" // the Workshop id on the wall now (~/.local/state/crema/wallpaper)
    property var means: ({}) // id -> [r, g, b] 0..1
    readonly property var mean: means[wall] ?? null
    readonly property real alpha: Prefs.wallGrade && mean ? Grade.alphaFor(mean, [Theme.c.accent.r, Theme.c.accent.g, Theme.c.accent.b], Prefs.wallGradeStrength) : 0

    FileView {
        path: root.home + "/.local/state/crema/wallpaper"
        watchChanges: true
        onFileChanged: reload()
        onLoaded: root.wall = text().trim()
    }
    FileView {
        id: cache
        path: root.home + "/.cache/crema/wallgrade.json"
        printErrors: false
        onLoaded: {
            try {
                root.means = JSON.parse(text() || "{}");
            } catch (e) {
                root.means = ({});
            }
        }
    }
    // a wallpaper not measured yet: the mean of its preview's first frame, once
    onWallChanged: if (/^\d+$/.test(wall) && !(wall in means)) measure.running = true
    Process {
        id: measure
        command: ["sh", "-c", 'f=$(ls "$1"/preview.* 2>/dev/null | head -1); [ -n "$f" ] && magick "$f[0]" -resize 1x1! -format "%[fx:r] %[fx:g] %[fx:b]" info:',
            "sh", Wall.workshop + "/" + root.wall]
        stdout: StdioCollector {
            onStreamFinished: {
                const v = text.trim().split(/\s+/).map(Number);
                if (v.length !== 3 || v.some(isNaN))
                    return;
                const m = Object.assign({}, root.means);
                m[root.wall] = v;
                root.means = m;
                Quickshell.execDetached(["sh", "-c", 'mkdir -p "${1%/*}" && printf %s "$2" > "$1"', "sh", cache.path, JSON.stringify(m)]);
            }
        }
    }

    Variants {
        model: Prefs.wallGrade && !Quickshell.env("CREMA_DEV") ? Quickshell.screens : []

        PanelWindow {
            required property var modelData
            screen: modelData
            WlrLayershell.namespace: "crema-grade"
            WlrLayershell.layer: WlrLayer.Bottom
            anchors { top: true; bottom: true; left: true; right: true }
            exclusionMode: ExclusionMode.Ignore
            mask: Region {}
            readonly property var wash: root.mean ? Grade.steer(root.mean, [Theme.c.accent.r, Theme.c.accent.g, Theme.c.accent.b]) : [0, 0, 0]
            color: Qt.rgba(wash[0], wash[1], wash[2], root.alpha)
            Behavior on color { CAnim { duration: Theme.anim.slow } }
        }
    }
}
