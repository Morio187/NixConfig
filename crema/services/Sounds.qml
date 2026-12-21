pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Hyprland
import Quickshell.Services.UPower
import "../theme/Themes.js" as T

// Crema's sounds (assets/sounds, made by dev/make-sounds.py): unlock, lock, notification, dismiss, timer, error,
// plug, bell, shot, tick, quest, low, usb-in, usb-out; the cat's purr, meow and chirp; click (a panel opening or
// closing), whoosh (a workspace switch); login and goodbye. A theme world with a sound family plays its own
// take on T.familySounds from assets/sounds/<family>/; the house, and every other sound, play the café's own.
// The Back office's Sounds toggle and Do not disturb mute them all.
Singleton {
    id: root

    // Least ms between two plays of one sound: a held volume key ticks at most this often, a clear-all
    // dismisses once, fast workspace or panel switching never machine-guns, and a purr re-plays just before
    // its 2.6 s file fades, so a cat stroked on keeps purring and one let go fades out.
    readonly property var gaps: ({ tick: 90, dismiss: 300, "usb-in": 500, "usb-out": 500, low: 60000, click: 150, whoosh: 400,
        purr: 2200, meow: 4000, chirp: 300, login: 10000, goodbye: 10000 })
    property var last: ({})

    function file(name: string): string {
        const family = T.soundOf(Prefs.cafeTheme);
        return family && T.familySounds.includes(name) ? `assets/sounds/${family}/${name}.wav` : `assets/sounds/${name}.wav`;
    }
    function play(name: string): void {
        const now = Date.now();
        if (!Prefs.sounds || Notifs.dnd || now - (last[name] ?? 0) < (gaps[name] ?? 150))
            return;
        last[name] = now;
        Quickshell.execDetached(["pw-play", "--volume", "0.5", Quickshell.shellPath(file(name))]);
    }

    Connections {
        target: UPower
        function onOnBatteryChanged(): void {
            if (!UPower.onBattery)
                root.play("plug");
        }
    }

    // a panel (launcher, session, control centre …) opening or closing
    Connections {
        target: State
        function onOpenChanged(): void {
            root.play("click");
        }
    }
    // a workspace switch; not the first one Hyprland reports when the shell (re)loads
    property bool settled: false
    Timer {
        running: true
        interval: 3000
        onTriggered: root.settled = true
    }
    Connections {
        target: Hyprland
        function onFocusedWorkspaceChanged(): void {
            if (root.settled)
                root.play("whoosh");
        }
    }

    // the login jingle, once a login: the runtime dir is emptied at logout, so its marker outlives shell reloads only
    Process {
        running: !Quickshell.env("CREMA_DEV")
        command: ["sh", "-c", "m=\"$XDG_RUNTIME_DIR/crema-greeted\"; [ -e \"$m\" ] || { touch \"$m\" && echo new; }"]
        stdout: SplitParser {
            onRead: line => {
                if (line === "new")
                    root.play("login");
            }
        }
    }

    // USB devices coming and going. udevadm blocks on its netlink socket, so it costs nothing while idle;
    // stdbuf because it buffers a pipe. Off under CREMA_DEV=1 (the live shell already plays them).
    Process {
        running: Prefs.sounds && !Quickshell.env("CREMA_DEV")
        command: ["stdbuf", "-oL", "udevadm", "monitor", "--udev", "--subsystem-match=usb/usb_device"]
        stdout: SplitParser {
            onRead: line => {
                const m = /^UDEV\s+\[[\d.]+\]\s+(add|remove)\s/.exec(line);
                if (m)
                    root.play(m[1] === "add" ? "usb-in" : "usb-out");
            }
        }
    }
}
