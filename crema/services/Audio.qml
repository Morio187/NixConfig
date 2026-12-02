pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Services.Pipewire

Singleton {
    id: root

    readonly property PwNode sink: Pipewire.defaultAudioSink
    readonly property PwNode source: Pipewire.defaultAudioSource
    readonly property bool ready: sink?.ready ?? false
    readonly property real volume: sink?.audio?.volume ?? 0
    readonly property bool muted: sink?.audio?.muted ?? false
    readonly property real micVolume: source?.audio?.volume ?? 0
    readonly property bool micMuted: source?.audio?.muted ?? false

    readonly property list<PwNode> nodes: Pipewire.nodes.values
    readonly property var sinks: nodes.filter(n => n.type === PwNodeType.AudioSink)
    readonly property var sources: nodes.filter(n => n.type === PwNodeType.AudioSource)
    readonly property var apps: nodes.filter(n => n.type === PwNodeType.AudioOutStream) // playing sound
    readonly property var recording: nodes.filter(n => n.type === PwNodeType.AudioInStream)
    // apps listening to a microphone; level meters and visualisers that only tap the speakers do not count
    readonly property var recorders: recording.filter(n => n.properties["stream.monitor"] !== "true" && n.properties["stream.capture.sink"] !== "true")
    readonly property string outputGlyph: sink ? glyph(sink) : "speaker"

    // a device as people call it: "Speaker", not "Ryzen HD Audio Controller Speaker"; a stream by its app
    function label(n): string {
        const p = n.properties;
        if (n.isStream)
            return p["application.name"] ?? (n.description || n.name);
        if (p["device.api"] !== "bluez5" && p["device.profile.description"])
            return p["device.profile.description"];
        return n.description || n.name;
    }
    function glyph(n): string {
        const p = n.properties;
        if (!n.isSink)
            return "mic";
        if (p["device.api"] === "bluez5" || (p["device.form-factor"] ?? "").startsWith("head"))
            return "headphones";
        if (/hdmi|displayport/i.test(n.name + " " + n.description))
            return "tv";
        return "speaker";
    }

    function setVolume(v: real): void {
        if (ready) {
            sink.audio.muted = false;
            sink.audio.volume = Math.max(0, Math.min(1, v));
        }
    }
    function adjust(delta: real): void {
        setVolume(volume + delta);
    }
    function toggleMute(): void {
        if (ready)
            sink.audio.muted = !sink.audio.muted;
    }
    function toggleMic(): void {
        if (source?.ready)
            source.audio.muted = !source.audio.muted;
    }

    PwObjectTracker {
        objects: [root.sink, root.source, ...root.recording]
    }
}
