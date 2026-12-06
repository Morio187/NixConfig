pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Hyprland

// The main keyboard as Hyprland reports it: its layout and the lock keys.
// Hyprland sends no event for Caps or Num Lock, so a bind on those keys calls lockPressed().
Singleton {
    id: root

    property list<string> layouts: []
    property int index: 0
    readonly property string layout: layouts[index] ?? ""
    property bool caps: false
    property bool num: false
    property string pending: "" // the lock key that was just pressed, reported once its state is read

    signal lockToggled(string key) // "caps" or "num"

    function next(): void {
        Quickshell.execDetached(["hyprctl", "switchxkblayout", "main", "next"]);
    }
    function lockPressed(key: string): void {
        pending = key;
        devices.running = true;
    }

    Connections {
        target: Hyprland
        function onRawEvent(ev: HyprlandEvent): void {
            if (ev.name === "activelayout")
                devices.running = true;
        }
    }

    Process {
        id: devices
        running: true
        command: ["hyprctl", "devices", "-j"]
        stdout: StdioCollector {
            onStreamFinished: {
                let kb = null;
                try {
                    kb = JSON.parse(text).keyboards.find(k => k.main);
                } catch (e) {} // hyprctl failed (no output): keep the last state, still clear the pending toggle
                if (kb) {
                    root.layouts = kb.layout.split(",");
                    root.index = kb.active_layout_index;
                    root.caps = kb.capsLock;
                    root.num = kb.numLock;
                }
                if (root.pending !== "")
                    root.lockToggled(root.pending);
                root.pending = "";
            }
        }
    }
}
