pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Hyprland
import Quickshell.Services.UPower
import qs.services as Svc // bare State would be QtQuick's State type

// What is happening right now that the bar should own up to: a rebuild, a screen share, a barista mode.
// Also the loyalty card: one stamp per finished brew or rebuild, kept across restarts.
Singleton {
    id: root

    property bool rebuilding: false
    // Some app is capturing the screen (Hyprland's screencast event). The Super+Tab overview's and the
    // bean peek's live thumbnails are captures too, the shell's own, not on air. They end about half a
    // second after closing, so new captures are let pass until a second after.
    property bool sharing: false
    property int captures: 0
    readonly property bool overview: Svc.State.open === "tables" || Svc.State.peeking
    onOverviewChanged: if (!overview) settle.restart()
    readonly property bool capturing: captures > 0 && !overview && !settle.running
    onCapturingChanged: if (capturing) raise.restart()
    onCapturesChanged: if (captures === 0) {
        raise.stop();
        sharing = false;
    }
    Timer { id: settle; interval: 1000 }
    // A blip shorter than this (a one-shot screenshot) never raises it.
    Timer {
        id: raise
        interval: 300
        onTriggered: root.sharing = root.capturing
    }
    property bool fullscreen: false  // the focused window covers the screen

    // Barista modes. Work: Do not disturb. Game: Do not disturb, performance power, idle lock paused,
    // no hot corner. Game switches itself on in fullscreen and off when that ends, unless set by hand.
    property string mode: ""         // "", "work", "game"
    property bool autoGame: false
    property var before: null        // what the mode changed, to give it back

    function setMode(m: string): void {
        if (m === mode)
            return;
        if (before) {
            Notifs.dnd = before.dnd;
            Svc.State.caffeine = before.caffeine;
            PowerProfiles.profile = before.profile;
            before = null;
        }
        autoGame = false;
        mode = m;
        if (!m)
            return;
        before = { dnd: Notifs.dnd, caffeine: Svc.State.caffeine, profile: PowerProfiles.profile };
        Notifs.dnd = true;
        if (m === "game") {
            Svc.State.caffeine = true;
            PowerProfiles.profile = PowerProfile.Performance;
        }
    }

    Component.onDestruction: setMode("") // a reload gives back what the mode changed

    onFullscreenChanged: {
        if (fullscreen && mode === "") {
            setMode("game");
            autoGame = true;
        } else if (!fullscreen && autoGame) {
            setMode("");
        }
    }

    // Loyalty card: ten stamps fill it. A full card adds the swan to the latte art the bar pours.
    property int stamps: 0
    readonly property int onCard: stamps % 10 || (stamps ? 10 : 0) // 1..10 on the card in hand
    readonly property bool swan: stamps >= 10
    signal stamped
    function stamp(): void {
        stamps++;
        card.setText(String(stamps));
        stamped();
        if (stamps === 10)
            Notifs.fake("Loyalty card full", "Ten stamps: the bar cup now pours a swan too.", "crema");
        else if (stamps % 10 === 0)
            Notifs.fake("Loyalty card full", "Ten more stamps. A fresh card is ready.", "crema");
    }
    FileView {
        id: card
        path: Quickshell.statePath("loyalty")
        printErrors: false // no card yet before the first stamp
        onLoaded: root.stamps = parseInt(text()) || 0
    }
    Connections {
        target: Brew
        function onRunningChanged(): void {
            if (!Brew.running && Brew.end <= Date.now() + 999) // ran out, not stopped by hand
                root.stamp();
        }
    }

    // shortcut: a failed rebuild earns a stamp too; read the exit status if that ever matters
    onRebuildingChanged: if (!rebuilding) {
        stamp();
        if (onCard < 10)
            Notifs.fake("Rebuild finished", `Stamp ${onCard} of 10 on the loyalty card.`, "crema");
    }
    Process {
        id: probe
        // the rebuild itself (its interpreter, then its store path), not any command line that only mentions it
        command: ["pgrep", "-f", "^([^ ]+ (-[^ ]+ )*)?/nix/store/[^ ]*-nixos-rebuild[^ /]*/bin/|^nh os"]
        onExited: code => root.rebuilding = code === 0
    }
    Timer {
        interval: 3000
        running: true
        repeat: true
        onTriggered: probe.running = true
    }

    Connections {
        target: Hyprland
        function onRawEvent(ev: HyprlandEvent): void {
            // screencast>>state,owner: a 1 when a capture of a screen or window starts, a 0 when it stops
            if (ev.name === "screencast")
                root.captures = Math.max(0, root.captures + (ev.data.startsWith("1") ? 1 : -1));
            else if (ev.name === "fullscreen")
                root.fullscreen = ev.data === "1";
            else if (ev.name === "workspacev2" || ev.name === "activewindowv2")
                fs.running = true;
        }
    }
    // the fullscreen event only fires on change; switching workspaces can leave or enter one too
    Process {
        id: fs
        command: ["sh", "-c", "hyprctl -j activeworkspace | jq .hasfullscreen"]
        stdout: StdioCollector {
            onStreamFinished: root.fullscreen = text.trim() === "true"
        }
    }
}
