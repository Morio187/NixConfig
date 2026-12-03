pragma Singleton

import QtQuick
import Quickshell
import CremaWin

// crema/services/Brightness.qml on the panel backlight through WMI (hw.py). value is 0..1.
// No keyboard backlight: Windows has no common way to reach one.
Singleton {
    readonly property real value: Hw.brightness
    readonly property bool available: Hw.hasBrightness
    readonly property int kbd: 0
    readonly property int kbdMax: 0

    function set(v: real): void { Hw.setBrightness(v) }
    function adjust(delta: real): void { Hw.setBrightness(value + delta) }
}
