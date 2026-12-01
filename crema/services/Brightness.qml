pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io

// Laptop panel backlight through brightnessctl. value is 0..1.
Singleton {
    id: root

    property real value: 0
    property bool available: false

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
        id: setProc
    }
}
