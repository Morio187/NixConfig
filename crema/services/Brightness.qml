pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io

// Laptop panel backlight through brightnessctl. value is 0..1.
Singleton {
    id: root

    property real value: 0
    property bool available: false
    // The keyboard backlight has a few fixed steps (off, low, high on this laptop).
    property int kbd: 0
    property int kbdMax: 0

    // Kitchen light: the keyboard backlight blinks twice, then goes back to its step (a rush ticket, a finished brew).
    function pulse(): void {
        if (kbdMax > 0)
            pulseProc.running = true;
    }
    Process {
        id: pulseProc
        command: ["sh", "-c", 'd="*::kbd_backlight"; o=$(brightnessctl -d "$d" g); for i in 1 2; do brightnessctl -q -d "$d" s "$1"; sleep 0.22; brightnessctl -q -d "$d" s 0; sleep 0.22; done; brightnessctl -q -d "$d" s "$o"', "sh", String(root.kbdMax)]
    }

    function cycleKbd(): void {
        kbd = (kbd + 1) % (kbdMax + 1);
        setProc.command = ["brightnessctl", "-q", "-d", "*::kbd_backlight", "s", String(kbd)];
        setProc.running = true;
    }

    function set(v: real): void {
        value = Math.max(0.01, Math.min(1, v));
        setProc.command = ["brightnessctl", "-q", "s", `${Math.round(value * 100)}%`];
        setProc.running = true;
    }
    function adjust(delta: real): void {
        set(value + delta);
    }

    Process {
        id: getProc
        running: true
        command: ["brightnessctl", "-m"]
        stdout: StdioCollector {
            // device,class,current,percent%,max
            onStreamFinished: {
                const parts = text.trim().split(",");
                if (parts.length >= 5) {
                    root.value = parseInt(parts[2]) / parseInt(parts[4]);
                    root.available = true;
                }
            }
        }
    }
    Process {
        running: true
        command: ["brightnessctl", "-m", "-d", "*::kbd_backlight"]
        stdout: StdioCollector {
            onStreamFinished: {
                const parts = text.trim().split(",");
                if (parts.length >= 5) {
                    root.kbd = parseInt(parts[2]);
                    root.kbdMax = parseInt(parts[4]);
                }
            }
        }
    }
    Process {
        id: setProc
    }
}
