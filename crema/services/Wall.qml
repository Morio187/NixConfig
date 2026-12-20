pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Services.UPower

// The wallpaper engine (linux-wallpaperengine), started by Hyprland at login and again by the launcher's # search.
// Crema keeps an eye on it: if it dies (the 26.11 switch crashed it once and nothing brought it back), crema
// starts it again, at most 3 times an hour. With the Back office switch "Rest the wallpaper on battery" (off by
// default) it stops the process while on battery (SIGSTOP: the last frame stays on screen) and lets it go on
// mains; at idle it costs about 6 % of a core (its own plus Hyprland redrawing) and 12 % GPU busy. Off in dev copies.
Singleton {
    id: root

    readonly property string pattern: "^linux-wallpaperengine"
    readonly property bool rest: Prefs.wallRest && UPower.onBattery
    property var starts: [] // when crema started it, for the 3-an-hour cap
    readonly property bool dev: !!Quickshell.env("CREMA_DEV")

    function apply(): void {
        if (!dev)
            Quickshell.execDetached(["pkill", rest ? "-STOP" : "-CONT", "-f", pattern]);
    }
    onRestChanged: apply()

    function start(): bool {
        const now = Date.now();
        starts = starts.filter(t => now - t < 3600000);
        if (starts.length >= 3)
            return false;
        starts = starts.concat([now]);
        console.warn("Wall: the wallpaper engine was gone; starting it again");
        Quickshell.execDetached(["sh", "-c", 'w=$(cat ~/.local/state/crema/wallpaper 2>/dev/null); exec linux-wallpaperengine --silent --fps 30 --fullscreen-pause-only-active --screen-root eDP-1 --bg "${w:-2325500626}" --scaling fill']);
        return true;
    }

    // ---- a wallpaper per theme: ~/.config/crema/theme-walls.json maps a theme id ("house" for the default look) to
    // Workshop ids, favourite first. Switching the theme shows the first one Steam has downloaded; a wallpaper picked in
    // the launcher becomes the theme's favourite. Nothing is downloaded here (the owner subscribes in Steam). ----
    readonly property string workshop: Quickshell.env("HOME") + "/.local/share/Steam/steamapps/workshop/content/431960"
    readonly property string theme: Prefs.cafeTheme || "house"
    property var walls: ({})
    FileView {
        id: wallsFile
        path: Quickshell.env("HOME") + "/.config/crema/theme-walls.json"
        printErrors: false
        watchChanges: true
        onFileChanged: reload()
        onLoaded: {
            try {
                root.walls = JSON.parse(text() || "{}");
            } catch (e) {
                root.walls = ({}); // a broken file changes nothing
            }
        }
    }
    // show a Workshop wallpaper now and remember it as the current one, as the launcher's # did
    function show(id: string): void {
        if (dev || !/^\d+$/.test(id))
            return;
        Quickshell.execDetached(["sh", "-c", 'f=~/.local/state/crema/wallpaper; mkdir -p "${f%/*}" && printf %s "$1" > "$f"; pkill -CONT -f "^linux-wallpaperengine"; pkill -f "^linux-wallpaperengine"; sleep 0.3; '
            + 'exec linux-wallpaperengine --silent --fps 30 --fullscreen-pause-only-active --screen-root eDP-1 --bg "$1" --scaling fill', "sh", id]);
    }
    // the picked wallpaper goes to the front of this theme's list
    function favour(id: string): void {
        if (dev || !/^\d+$/.test(id))
            return;
        const w = Object.assign({}, walls);
        w[theme] = [id].concat((w[theme] ?? []).filter(x => x !== id));
        walls = w;
        wallsFile.setText(JSON.stringify(w, null, 2) + "\n");
    }
    onThemeChanged: if (!dev && (walls[theme] ?? []).length) Qt.callLater(() => pick.running = true) // after the command follows the theme
    Process { // the first of the theme's wallpapers that Steam has on disk
        id: pick
        command: ["sh", "-c", 'for id in "$@"; do [ -d "$0/$id" ] && { echo "$id"; exit; }; done', root.workshop].concat(root.walls[root.theme] ?? [])
        stdout: StdioCollector { onStreamFinished: if (text.trim()) root.show(text.trim()) }
    }

    // pidwait holds the running engine's pid and ends when it exits: no polling while it runs
    Process {
        id: watch
        command: ["pidwait", "-f", root.pattern]
        onExited: settle.restart()
    }
    // a launcher swap kills it and starts the new one 0.3 s later, so look again a moment after it ends
    Timer {
        id: settle
        interval: 3000
        onTriggered: look.running = true
    }
    Process {
        id: look
        command: ["pgrep", "-f", root.pattern]
        onExited: code => {
            if (code !== 0 && !root.start())
                return later.restart(); // the cap is reached: try again in a while, not every 3 s
            root.apply(); // a new engine runs, so stop it again if resting
            watch.running = true;
        }
    }
    Timer {
        id: later
        interval: 600000
        onTriggered: look.running = true
    }
    // at login Hyprland starts the engine about when crema starts: give it time before the first look
    Timer {
        running: !root.dev
        interval: 30000
        onTriggered: look.running = true
    }
}
