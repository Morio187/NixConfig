pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io

// Dictation and live captions with whisper.cpp's small model, on this laptop (Vulkan on the iGPU), nothing sent anywhere.
// Dictation: the mic records until pressed again, then the words are typed into the focused window (wtype).
// Live captions: what the speakers play, written out in 4-second pieces while the next piece records.
// Until ~/.cache/whisper/ggml-small.bin exists, both only say so on a ticket (setup step 12).
Singleton {
    id: root

    readonly property string model: Quickshell.env("HOME") + "/.cache/whisper/ggml-small.bin"
    readonly property string runtime: Quickshell.env("XDG_RUNTIME_DIR")
    readonly property bool listening: rec.running
    property bool writing: false // the dictated words are being worked out
    readonly property bool captioning: captions.running
    property string caption: ""

    function missing(what: string): void {
        Notifs.fake(what + " needs its speech model", "whisper small is not downloaded yet. Setup step 12 has the command.", "crema");
    }

    function dictate(): void {
        if (rec.running)
            rec.signal(2); // pw-record closes the file on SIGINT
        else if (!Audio.source) // pw-record would wait for a source that isn't there, and nothing would be typed
            Notifs.fake("Dictation needs a microphone", "No microphone is connected or switched on.", "crema");
        else if (Audio.micMuted)
            Notifs.fake("The microphone is muted", "Unmute it, then start dictation again.", "crema");
        else if (!writing)
            rec.exec(["sh", "-c", '[ -f "$1" ] || exit 3; exec pw-record --rate 16000 --channels 1 "$2"', "sh", model, runtime + "/crema-dictate.wav"]);
    }
    function captionsToggle(): void {
        if (captions.running)
            captions.running = false;
        else if (!Audio.sink)
            Notifs.fake("Live captions need a speaker output", "No speakers or headphones are connected, so there is nothing to write out.", "crema");
        else
            captions.exec(["sh", "-c", captionScript, "sh", model, runtime + "/crema-captions"]);
    }

    Process {
        id: rec
        onExited: code => {
            if (code === 3)
                return root.missing("Dictation");
            root.writing = true;
            typist.exec(["sh", "-c", root.silent + 't=$(whisper-cli -m "$1" -f "$2" -nt -np -l auto 2>/dev/null | sed "s/\\[[^]]*\\]//g; s/([^)]*)//g" | tr -s " \\n" "  " | sed "s/^ *//; s/ *$//"); rm -f "$2"; [ -n "$t" ] || exit 4; wtype -- "$t"', "sh", root.model, root.runtime + "/crema-dictate.wav"]);
        }
    }
    // a muted or dead mic records digital silence, and whisper hears "you" in it: skip whisper then (exit 4)
    readonly property string silent: `python3 -c 'import sys, wave, array
try:
    w = wave.open(sys.argv[1]); a = array.array("h", w.readframes(w.getnframes()))
except Exception:
    sys.exit(0)
sys.exit(0 if w.getsampwidth() != 2 or max(map(abs, a), default=0) > 64 else 4)' "$2" || { rm -f "$2"; exit 4; }; `
    Process {
        id: typist
        onExited: code => {
            root.writing = false;
            if (code === 4)
                Notifs.fake("Dictation heard nothing", "No words came through. Check the microphone in the control centre's sound page.", "crema");
        }
    }

    // Two files take turns: one records while whisper writes out the other.
    readonly property string captionScript: `
        [ -f "$1" ] || exit 3
        d="$2"; mkdir -p "$d"; r=
        trap 'kill $r 2>/dev/null; rm -rf "$d"' EXIT
        trap 'exit 0' TERM INT
        piece() { timeout -s INT 4 pw-record -P '{ stream.capture.sink = true }' --rate 16000 --channels 1 "$d/$1.wav"; }
        piece 0; i=0
        while :; do
            j=$((1 - i)); piece $j & r=$!
            whisper-cli -m "$1" -f "$d/$i.wav" -nt -np -l auto 2>/dev/null | tr -s '\\n' ' '; echo
            wait $r; i=$j
        done`
    Process {
        id: captions
        stdout: SplitParser {
            onRead: line => root.caption = line.replace(/\[[^\]]*\]|\([^)]*\)/g, "").replace(/\s+/g, " ").trim()
        }
        onExited: code => {
            root.caption = "";
            if (code === 3)
                root.missing("Live captions");
        }
    }
}
