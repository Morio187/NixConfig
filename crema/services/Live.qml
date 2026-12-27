pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Hyprland
import Quickshell.Services.UPower
import qs.services as Svc // bare State would be QtQuick's State type
import "../components/TinArt.js" as A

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
    property bool covered: false     // a true fullscreen window (not maximised) hides the bar
    readonly property bool unseen: covered || Svc.State.locked || Svc.State.dark // endless loops rest then

    // Barista modes. Work: Do not disturb. Game: Do not disturb, performance power, idle lock paused,
    // no hot corner. Game switches itself on in true fullscreen (`covered`: the bar is hidden) and off when that
    // ends, unless set by hand. A maximised window does not count: Wallpaper Engine's maximised UI on a workspace
    // turned Do not disturb on and off with every Super+number past it.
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

    onCoveredChanged: {
        if (covered && mode === "") {
            setMode("game");
            autoGame = true;
        } else if (!covered && autoGame) {
            setMode("");
        }
    }

    // Loyalty card: ten stamps fill it. A full card adds the swan to the latte art the bar pours.
    property int stamps: 0
    readonly property int cardStamps: stamps % 10 || (stamps ? 10 : 0) // 1..10 on the card in hand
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
        path: Vault.kept("loyalty")
        printErrors: false // no card yet before the first stamp
        watchChanges: true // crema sync (crema/sync/laptop.mjs) writes the other laptop's stamps in here
        onFileChanged: reload()
        onLoaded: root.stamps = parseInt(text()) || 0
    }

    // Badges on the back of the loyalty card (the calendar page turns over to show them). Each prints a ticket once.
    readonly property int streak: b.streak // days in a row the café has been open
    readonly property int best: b.best
    // told only grows, also through sync (merge.js ALL): a badge once earned stays even when another laptop's newer best wins
    readonly property var badges: [
        { id: "poured", icon: "local_cafe", title: "A hundred poured", sub: `100 windows brewed · ${Math.min(b.poured, 100)} so far`, got: b.poured >= 100 },
        { id: "regular", icon: "event_repeat", title: "Regular", sub: `Open 7 days in a row · best ${b.best}`, got: b.best >= 7 || b.told.includes("regular") },
        { id: "rollback", icon: "history", title: "Second thoughts", sub: "Roll the system back once", got: b.rollback || b.told.includes("rollback") }
    ]
    property bool read: false // the save loads key by key (poured before told): a badge looks new until it is all in
    onBadgesChanged: tell()
    function tell(): void {
        if (!read)
            return;
        const fresh = badges.filter(x => x.got && !b.told.includes(x.id));
        if (fresh.length === 0)
            return;
        b.told = [...b.told, ...fresh.map(x => x.id)];
        Qt.callLater(badgeFile.writeAdapter);
        for (const x of fresh)
            Notifs.fake("Badge earned", `${x.title}: ${x.sub.split(" · ")[0]}.`, "crema", { appIcon: A.url(A.pin(x.id, true)) });
    }
    // a day counts once the café is open (started or unlocked) on it; a day missed starts the streak again
    function visit(): void {
        const day = d => Qt.formatDate(d, "yyyy-MM-dd");
        const today = day(new Date());
        if (b.lastDay === today)
            return;
        const y = new Date();
        y.setDate(y.getDate() - 1); // the calendar day before, also across a clock change (now − 24 h is not)
        b.streak = b.lastDay === day(y) ? b.streak + 1 : 1;
        b.best = Math.max(b.best, b.streak);
        b.lastDay = today;
        Qt.callLater(badgeFile.writeAdapter);
    }
    FileView {
        id: badgeFile
        path: Vault.kept("badges.json")
        printErrors: false
        watchChanges: true // crema sync writes the other laptop's badges in here
        onFileChanged: reload()
        blockLoading: true
        // the day counts once the file is read: a visit before would be overwritten by the load
        onLoaded: {
            root.read = true;
            root.tell();
            root.visit();
        }
        onLoadFailed: { // no card yet
            root.read = true;
            root.visit();
        }
        adapter: JsonAdapter {
            id: b
            property int poured: 0
            property int streak: 0
            property int best: 0
            property string lastDay: ""
            property bool rollback: false
            property var told: []
        }
    }
    Connections {
        target: Svc.State
        function onLockedChanged(): void {
            if (!Svc.State.locked)
                root.visit();
        }
    }

    Connections {
        target: Brew
        function onRunningChanged(): void {
            if (!Brew.running && Brew.end <= Date.now() + 999 && !(Brew.pomodoro && Brew.slept())) { // ran out, not stopped by hand or slept through
                if (!Brew.resting) // a pomodoro break is no brew
                    root.stamp();
                Brightness.pulse();
            }
        }
    }

    // Extra seating: a screen plugged in prints a ticket to choose how it is used. Hyprland extends by default.
    property bool laptopOff: false
    function monitor(spec: var): void {
        if (spec.output === "eDP-1")
            laptopOff = !!spec.disabled;
        const lua = "hl.monitor({ " + Object.entries(spec).map(([k, v]) => `${k} = ${JSON.stringify(v)}`).join(", ") + " })";
        Quickshell.execDetached(["sh", "-c", 'printf "%s\\n" "$1" | hyprctl repl', "sh", lua]);
    }
    function seating(name: string): void {
        if (!name || name === "eDP-1" || name.startsWith("HEADLESS"))
            return;
        const on = { output: name, mode: "preferred", position: "auto", scale: 1 };
        Notifs.fake("Extra seating", `A screen joined on ${name}. How should it be used?`, "crema", {
            actions: [{ identifier: "extend", text: "Extend", invoke: () => root.monitor(on) },
                { identifier: "mirror", text: "Mirror", invoke: () => root.monitor(Object.assign({ mirror: "eDP-1" }, on)) },
                { identifier: "only", text: "Only this one", invoke: () => { root.monitor(on); root.monitor({ output: "eDP-1", disabled: true }); } }]
        });
    }

    // Order up: fish sends "crema-order <ms> <status> <command>" when a command over 30 s ends while its
    // terminal is not the focused window (dotfiles/fish/config.fish).
    function orderUp(data: string): void {
        const [ms, code, ...cmd] = data.split(" ");
        const s = Math.round(parseInt(ms) / 1000);
        const took = s < 60 ? `${s} s` : Shift.span(Math.round(s / 60));
        Notifs.fake("Order up!", cmd.join(" "), "Terminal", {
            lines: [{ text: code === "0" ? "Done" : `Failed (exit ${code})`, value: took }]
        });
    }

    // shortcut: a failed rebuild earns a stamp too; read the exit status if that ever matters
    onRebuildingChanged: {
        if (rebuilding) {
            gen.running = true;
            return;
        }
        stamp();
        if (cardStamps < 10)
            Notifs.fake("Rebuild finished", `Stamp ${cardStamps} of 10 on the loyalty card.`, "crema");
        if (gen.before)
            menu.running = true;
    }
    // New on the menu: the system generation before a rebuild, then what changed version since.
    Process {
        id: gen
        property string before: ""
        command: ["readlink", "/nix/var/nix/profiles/system"]
        stdout: StdioCollector {
            onStreamFinished: gen.before = text.trim()
        }
    }
    Process {
        id: menu
        // nothing when the rebuild made no new generation (failed, or test/build only)
        command: ["sh", "-c", 'new=$(readlink /nix/var/nix/profiles/system); echo "$new"; [ "$new" != "$1" ] && nix --extra-experimental-features nix-command store diff-closures "/nix/var/nix/profiles/$1" "/nix/var/nix/profiles/$new"', "sh", gen.before]
        stdout: StdioCollector {
            onStreamFinished: {
                // shortcut: a rollback that finishes between two 3 s probes is not seen; watch the profile link if it matters
                const num = l => parseInt(l.replace(/\D+/g, " ").trim().split(" ").pop());
                if (num(text.split("\n")[0]) < num(gen.before)) {
                    b.rollback = true;
                    Qt.callLater(badgeFile.writeAdapter);
                }
                gen.before = "";
                const items = root.menuItems(text);
                if (items.length === 0)
                    return;
                const lines = items.slice(0, 5);
                if (items.length > 5)
                    lines.push({ text: `${items.length - 5} more`, value: "" });
                Notifs.fake("New on the menu", "", "crema", { lines });
            }
        }
    }
    // diff-closures lines ("bat: 0.25 → 0.26.1, +1.2 MiB", "foo: ∅ → 1.0") as rows: upgrades, then new, then gone
    function menuItems(out: string): var {
        const rows = [];
        for (const raw of out.replace(/\x1b\[[0-9;]*m/g, "").split("\n")) {
            const m = raw.match(/^(.+?): (.*→.*?)(?:, [+-]?[\d.]+ [KMGT]?i?B)?$/);
            if (!m || m[2].includes("ε"))
                continue;
            const [from, to] = m[2].split(" → ").map(v => v.split(", ")[0]);
            const kind = from === "∅" ? 1 : to === "∅" ? 2 : 0;
            rows.push({ kind, text: m[1], value: kind === 1 ? "new " + to : kind === 2 ? "gone" : `${from} → ${to}` });
        }
        return rows.sort((a, b) => a.kind - b.kind);
    }
    Process {
        id: probe
        // the rebuild itself (its interpreter, then its store path), not any command line that only mentions it
        command: ["pgrep", "-f", "^([^ ]+ (-[^ ]+ )*)?/nix/store/[^ ]*-nixos-rebuild[^ /]*/bin/|^nh os"]
        onExited: code => root.rebuilding = code === 0
    }
    // A rebuild builds through the Nix daemon, which forks a worker for each client: while the daemon is alone in
    // its cgroup nothing is building, so the pgrep (a fork and a read of every process, ~15 ms and 3.4 MB) waits
    FileView {
        id: daemon
        path: "/sys/fs/cgroup/system.slice/nix-daemon.service/cgroup.procs"
        printErrors: false
        onLoaded: if (text().trim().includes("\n"))
            probe.running = true
    }
    Timer {
        interval: root.rebuilding ? 3000 : 10000 // look rarely until one runs
        running: true
        repeat: true
        onTriggered: root.rebuilding ? probe.running = true : daemon.reload()
    }

    Connections {
        target: Hyprland
        function onRawEvent(ev: HyprlandEvent): void {
            // screencast>>state,owner: a 1 when a capture of a screen or window starts, a 0 when it stops
            if (ev.name === "openwindow") {
                b.poured++;
                Qt.callLater(badgeFile.writeAdapter);
            } else if (ev.name === "monitoraddedv2")
                root.seating(ev.data.split(",")[1]);
            else if (ev.name === "monitorremovedv2" && root.laptopOff)
                root.monitor({ output: "eDP-1", mode: "preferred", position: "auto", scale: 1 }); // never leave no screen on
            else if (ev.name === "custom" && ev.data.startsWith("crema-order "))
                root.orderUp(ev.data.slice(12));
            else if (ev.name === "screencast")
                root.captures = Math.max(0, root.captures + (ev.data.startsWith("1") ? 1 : -1));
            else if (ev.name === "fullscreen") {
                root.fullscreen = ev.data === "1";
                fs.look();
            } else if (ev.name === "workspacev2" || ev.name === "activewindowv2")
                fs.look();
        }
    }
    // the fullscreen event only fires on change; switching workspaces can leave or enter one too
    Process {
        id: fs
        property bool again: false // an event came while it ran: what it read may be from before
        function look(): void {
            if (running)
                again = true;
            else
                running = true;
        }
        onExited: if (again) {
            again = false;
            running = true;
        }
        command: ["sh", "-c", "hyprctl -j activeworkspace | jq .hasfullscreen; hyprctl -j activewindow | jq '.fullscreen // 0'"]
        stdout: StdioCollector {
            onStreamFinished: {
                const [has, mode] = text.trim().split("\n");
                root.fullscreen = has === "true";
                root.covered = Number(mode) >= 2; // 1 maximised, 2 fullscreen, 3 both
            }
        }
    }
}
