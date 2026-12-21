pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import qs.theme

// Screen rotation and tablet mode. The screen, pen, touch screen and built-in touchpad always turn with the
// accelerometer. When the 2-in-1 folds over (Hyprland's tablet-mode switch binds call `tablet`), everything is
// also drawn at 1.25x so it is easier to hit with a finger, and the on-screen keyboard (wvkbd) waits hidden;
// the bar's keyboard button shows and hides it. Folding back undoes both.
Singleton {
    id: root

    // shortcut: starts unfolded; Hyprland only reports the switch when it changes. Fold once to sync.
    property bool on: false
    property int transform: 0 // Hyprland's: 0 upright, 1 / 2 / 3 turned 90 / 180 / 270 degrees
    property bool keyboard: false

    function set(folded: bool): void {
        if (folded === on)
            return;
        on = folded;
        apply();
        if (!on)
            keyboard = false;
    }
    function apply(): void {
        const t = transform;
        Quickshell.execDetached(["hyprctl", "eval", `hl.monitor({ output = "eDP-1", mode = "preferred", position = "auto", scale = ${on ? Math.max(1.25, Prefs.scale) : Prefs.scale}, transform = ${t} })`
            + ` hl.config({ input = { touchdevice = { transform = ${t}, output = "eDP-1" }, tablet = { transform = ${t}, output = "eDP-1" } } })`
            // the built-in touchpad turns with the laptop; external mice stay on the desk
            + ["touchpad", "mouse"].map(d => ` hl.device({ name = "elan06fa:00-04f3:327e-${d}", rotation = ${t * 90} })`).join("")]);
    }
    function toggleKeyboard(): void {
        keyboard = !keyboard;
    }
    onKeyboardChanged: Quickshell.execDetached(["pkill", keyboard ? "-SIGUSR2" : "-SIGUSR1", "-x", "wvkbd-mobintl"])

    // monitor-sensor (iio-sensor-proxy) prints the orientation once, then each change
    Process {
        running: true
        // line-buffered, or nothing arrives through the pipe. The reader dies with crema: when crema goes away
        // (even killed), its stdin closes and `read` returns. Orphans used to pile up (1,500+), each holding a
        // D-Bus connection, until dbus-broker refused new apps and the session froze.
        stdinEnabled: true
        command: ["sh", "-c", "stdbuf -oL monitor-sensor --accel & read -r _; kill $!"]
        stdout: SplitParser {
            onRead: line => {
                const m = line.match(/(normal|left-up|bottom-up|right-up)/);
                const t = m ? ["normal", "left-up", "bottom-up", "right-up"].indexOf(m[1]) : -1;
                if (t >= 0 && t !== root.transform) {
                    root.transform = t;
                    root.apply();
                }
            }
        }
    }
    // the keyboard is started hidden and lives while folded, in crema's palette (taken when it starts)
    Process {
        readonly property var hex: c => String(c).slice(1, 7)
        running: root.on
        command: ["wvkbd-mobintl", "--hidden", "-L", "280", "-H", "320", "-R", String(Theme.radius), "--fn", Theme.ui + " 16",
            "--bg", hex(Theme.c.surface), "--fg", hex(Theme.c.raised), "--fg-sp", hex(Theme.c.raised),
            "--press", hex(Theme.c.accentSoft), "--press-sp", hex(Theme.c.accentSoft),
            "--text", hex(Theme.c.ink), "--text-sp", hex(Theme.c.ink)]
    }
}
