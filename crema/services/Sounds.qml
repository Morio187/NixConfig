pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Services.UPower

// Crema's sounds (assets/sounds, made by dev/make-sounds.py): unlock, lock, notification, dismiss, timer, error,
// plug, bell, shot, tick, quest, low, usb-in, usb-out.
// The Back office's Sounds toggle mutes them all; the charger and notifications also keep quiet in Do not disturb.
Singleton {
    id: root

    // Least ms between two plays of one sound: a held volume key ticks at most this often, a clear-all
    // dismisses once, and two bars asking for the same sound play it once.
    readonly property var gaps: ({ tick: 90, dismiss: 300, "usb-in": 500, "usb-out": 500, low: 60000 })
    property var last: ({})

    function play(name: string): void {
        const now = Date.now();
        if (!Prefs.sounds || now - (last[name] ?? 0) < (gaps[name] ?? 150))
            return;
        last[name] = now;
        Quickshell.execDetached(["pw-play", "--volume", "0.5", Quickshell.shellPath(`assets/sounds/${name}.wav`)]);
    }

    Connections {
        target: UPower
        function onOnBatteryChanged(): void {
            if (!UPower.onBattery && !Notifs.dnd)
                root.play("plug");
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
