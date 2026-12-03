pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Services.Pipewire
import CremaWin

// crema/services/Audio.qml on Windows, with the same names: the default speakers' and microphone's
// levels from hw.py, the devices and the apps playing or listening from sound.py.
Singleton {
    readonly property var sink: Pipewire.defaultAudioSink
    readonly property var source: Hw.hasMic ? Pipewire.defaultAudioSource ?? Hw : null
    readonly property bool ready: Hw.audioReady
    readonly property real volume: Hw.volume
    readonly property bool muted: Hw.muted
    readonly property real micVolume: Hw.micVolume
    readonly property bool micMuted: Hw.micMuted

    readonly property var sinks: Pipewire.sinks
    readonly property var sources: Pipewire.sources
    readonly property var apps: Pipewire.apps // playing sound
    readonly property var recorders: Pipewire.recorders // a microphone open
    readonly property string outputGlyph: sink ? glyph(sink) : "speaker"

    // a device as people call it: "Speakers", not "Speakers (Realtek(R) Audio)"; a stream by its app
    function label(n): string {
        const p = n.properties;
        if (n.isStream)
            return p["application.name"] ?? n.name;
        return p["device.profile.description"] ?? n.description;
    }
    function glyph(n): string {
        const p = n.properties;
        if (!n.isSink)
            return "mic";
        if (p["device.api"] === "bluez5" || (p["device.form-factor"] ?? "").startsWith("head"))
            return "headphones";
        if (p["device.form-factor"] === "tv")
            return "tv";
        return "speaker";
    }

    function setVolume(v: real): void { Hw.setVolume(v) }
    function adjust(delta: real): void { Hw.setVolume(volume + delta) }
    function toggleMute(): void { Hw.toggleMute() }
    function toggleMic(): void { Hw.toggleMic() }
}
