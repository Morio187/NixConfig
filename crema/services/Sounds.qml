pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Services.UPower

// Crema's six sounds (assets/sounds, made by dev/make-sounds.py): unlock, notification, timer, error, plug, bell.
// The Back office's Sounds toggle mutes them all; the charger and notifications also keep quiet in Do not disturb.
Singleton {
    id: root

    function play(name: string): void {
        if (Prefs.sounds)
            Quickshell.execDetached(["pw-play", "--volume", "0.5", Quickshell.shellPath(`assets/sounds/${name}.wav`)]);
    }

    Connections {
        target: UPower
        function onOnBatteryChanged(): void {
            if (!UPower.onBattery && !Notifs.dnd)
                root.play("plug");
        }
    }
}
