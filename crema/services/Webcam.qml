pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io

// Phone as webcam: loads the v4l2loopback module only when asked (it clashes with face unlock if it loads
// at boot), then opens the DroidCam app. phone-webcam (configuration.nix) does the modprobe through a
// password-free sudo rule: a pkexec prompt can't use face unlock and failed without asking.
Singleton {
    id: root

    property bool loaded: false
    property bool busy: false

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
        loader.command = ["sudo", "-n", "/run/current-system/sw/bin/phone-webcam", "on"];
        loader.running = true;
    }
    function stop(): void { // fails while the app still holds the camera; refresh() shows what stuck
        busy = true;
        loader.starting = false;
        loader.command = ["sudo", "-n", "/run/current-system/sw/bin/phone-webcam", "off"];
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
