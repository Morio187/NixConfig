pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io

// Phone as webcam: loads the v4l2loopback module only when asked (it clashes with face unlock if it loads
// at boot), then opens the DroidCam app. -d finds the module in the running system even before a reboot,
// since the booted system's module tree may not have it yet.
Singleton {
    id: root

    property bool loaded: false
    property bool busy: false

    readonly property string args: "v4l2loopback exclusive_caps=1 card_label=DroidCam"

    function refresh(): void {
        probe.running = true;
    }
    function start(): void {
        if (loaded) {
            Quickshell.execDetached(["droidcam"]);
            return;
        }
        busy = true;
        loader.starting = true;
        loader.command = ["pkexec", "sh", "-c", `modprobe -d /run/current-system/kernel-modules ${args} || modprobe ${args}`];
        loader.running = true;
    }
    function stop(): void { // fails while the app still holds the camera; refresh() shows what stuck
        busy = true;
        loader.starting = false;
        loader.command = ["pkexec", "modprobe", "-r", "v4l2loopback"];
        loader.running = true;
    }

    Process {
        id: probe
        running: true
        command: ["test", "-d", "/sys/module/v4l2loopback"]
        onExited: code => root.loaded = code === 0
    }
    Process {
        id: loader
        property bool starting
        onExited: code => {
            root.busy = false;
            if (starting && code === 0)
                Quickshell.execDetached(["droidcam"]);
            root.refresh();
        }
    }
}
