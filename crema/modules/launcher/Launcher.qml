import QtQuick
import QtQuick.Layouts
import Quickshell
import Quickshell.Io
import Quickshell.Wayland
import Quickshell.Services.UPower
import qs.theme
import qs.components
import qs.services as Svc
import "Sums.js" as S

// The menu board: type to find an app, Enter to order it. A sign first picks another menu: > open windows,
// ; clipboard, ! run a command, ? look it up on the web, / files in home, + nixpkgs (opens Nix Shelf), # wallpapers,
// @ tickets on the spike, = translate German and English, * photos by what is in them. Plain typing also finds settings by name ("dark mode", "wifi off") and converts measures
// ("250 ml to oz"). Up to five apps stand on the shelf above the list as house blends; right-click an app to put it
// there. With nothing typed, Tab opens the pastry case: every app, one shelf per kind. Among files, arrow to one and
// Space gives a taste of it on a sheet beside the menu.
Scope {
    id: root

    readonly property bool open: Svc.State.open === "launcher"
    readonly property int rowH: 52
    readonly property int maxRows: 8
    property alias query: field.text
    readonly property var signs: [[">", "windows"], [";", "clips"], ["!", "run"], ["?", "web"], ["/", "files"], ["+", "nixpkgs"], ["#", "walls"], ["@", "orders"], ["=", "translate"], ["*", "photos"]]
    readonly property string mode: ({ ">": "windows", ";": "clip", "!": "shell", "?": "web", "/": "pantry", "+": "nix", "#": "walls", "@": "orders", "=": "translate", "*": "photos" })[field.text[0]] ?? "apps"
    readonly property string term: mode === "apps" ? field.text : field.text.slice(1)
    readonly property var results: mode === "windows" ? windows(term) : mode === "clip" ? clips(term)
        : mode === "shell" ? say("terminal", "Run “" + term.trim() + "”", "with sh, no terminal window", ["sh", "-c", term])
        : mode === "web" ? say("travel_explore", "Look up “" + term.trim() + "”", "a new Firefox tab with your search engine", ["firefox", "--search", term.trim()])
        : mode === "pantry" ? pantryHits : mode === "nix" ? nixHits
        : mode === "walls" ? walls(term) : mode === "orders" ? orders(term)
        : mode === "translate" ? translator.hits : mode === "photos" ? photos.hits
        : [...(converted ? [converted] : []), ...settings(term), ...rank(term)]
    readonly property int pageRows: Math.max(1, Math.floor(list.height / rowH) - 1)

    // Panel presence 0..1. Opening eases out over 200ms, closing leaves in 120ms.
    property real p: open ? 1 : 0
    Behavior on p {
        Anim {
            duration: root.open ? Theme.anim.normal : Theme.anim.fast
            easing.bezierCurve: root.open ? Theme.anim.curve : Theme.anim.exit
        }
    }

    // Row stagger clock in ms: row i starts at min(i, 8) * 15. Rests at its end so rows made while typing appear at once.
    property real t: 260
    NumberAnimation { id: stagger; target: root; property: "t"; from: 0; to: 260; duration: Theme.pace * 260 }

    // The house blends shelf shows on the apps menu before anything is typed.
    readonly property bool blendsShown: mode === "apps" && field.text === "" && !caseOpen
    // reads applications too: byId() does not notify, and a reload of the desktop files (a rebuild, an app update)
    // destroys the old entries, which then showed as an unnamed tile with the fallback glyph
    readonly property var blendApps: DesktopEntries.applications.values && regulars.blends.map(id => DesktopEntries.byId(id)).filter(e => e)
    property real blendsH: blendsShown ? 86 + Theme.gap : 0
    Behavior on blendsH { Anim { duration: Theme.anim.fast } }

    // Height of the list area; eases when the result count changes.
    property real listH: caseOpen ? maxRows * rowH : results.length === 0 ? 112 : Math.min(results.length, maxRows) * rowH
    Behavior on listH { Anim { duration: Theme.anim.fast } }

    // The pastry case stands in for the list until something is typed.
    property bool caseOpen: false
    function showCase(on: bool): void {
        caseOpen = on;
        pastry.item?.reset();
    }

    // The taste spoon: after an arrow key picks a file (typing a space must still type one), Space shows it beside the menu.
    property bool browsing: false
    property bool tasting: false
    readonly property string tasted: tasting && (mode === "pantry" || mode === "photos") ? results[list.currentIndex]?.path ?? "" : ""
    onTastedChanged: if (tasted) taste.path = tasted;

    // Mouse position (window coords) of the last hover select, so rows scrolling under a still cursor do not steal the selection.
    property real mx: -1
    property real my: -1
    // Live y of the sliding highlight, read by rows to pick their text colour.
    property real hlY: 0

    onModeChanged: {
        if (mode === "clip")
            clipProc.running = true;
        if (mode === "walls" && !wallList.length)
            wallProc.running = true;
        if (mode === "pantry" || mode === "nix")
            seek.restart();
    }
    onTermChanged: {
        browsing = false;
        tasting = false;
        if (term)
            caseOpen = false;
        if (mode === "pantry" || mode === "nix")
            seek.restart();
        translator.ask(mode === "translate" ? term : "");
        photos.ask(mode === "photos" ? term : "");
        converted = null;
        weigh.stop();
        if (mode === "apps" && S.ask(term))
            weigh.restart();
    }
    Timer {
        id: seek
        interval: 120
        onTriggered: root.mode === "pantry" ? root.findFiles() : root.findPackages()
    }

    // Pantry: files and folders in home whose name holds the term (fd skips hidden and git-ignored ones).
    readonly property string home: Quickshell.env("HOME")
    property var pantryHits: []
    property string pantryFor: ""
    Process {
        id: pantry
        stdout: StdioCollector {
            onStreamFinished: {
                if (root.term.trim() !== root.pantryFor)
                    return;
                // shallow first: ~/Documents/x before ~/projects/a/b/c/x
                root.pantryHits = text.split("\n").filter(l => l)
                    .sort((a, b) => a.split("/").length - b.split("/").length || a.length - b.length)
                    .slice(0, 40).map(path => root.pantryRow(path));
            }
        }
    }
    function findFiles(): void {
        pantryFor = term.trim();
        if (!pantryFor) {
            pantryHits = [];
            return;
        }
        pantry.exec(["fd", "-F", "-i", "--color", "never", "--max-results", "300", "--", pantryFor, home]);
    }
    function pantryRow(path: string): var {
        const dir = path.endsWith("/");
        const parts = path.replace(/\/$/, "").split("/");
        const name = parts.pop();
        const ext = name.includes(".") ? name.split(".").pop().toLowerCase() : "";
        const kinds = {
            picture_as_pdf: ["pdf"],
            image: ["png", "jpg", "jpeg", "gif", "webp", "svg", "heic", "bmp"],
            movie: ["mp4", "mkv", "webm", "mov", "avi"],
            music_note: ["mp3", "flac", "ogg", "opus", "wav", "m4a"],
            folder_zip: ["zip", "tar", "gz", "xz", "zst", "7z", "rar"],
            table_chart: ["csv", "xlsx", "ods"],
            description: ["md", "txt", "pdf", "doc", "docx", "odt", "rtf"],
            code: ["qml", "rs", "py", "js", "ts", "nix", "lua", "c", "cpp", "h", "hpp", "sh", "go", "java", "json", "toml", "yaml", "yml", "html", "css"]
        };
        const glyph = dir ? "folder" : Object.keys(kinds).find(k => kinds[k].includes(ext)) ?? "draft";
        const where = parts.join("/");
        return { name, path, sub: where === home ? "~" : where.replace(home + "/", "~/"), icon: "", glyph,
            run: () => Quickshell.execDetached(["xdg-open", path]) };
    }

    // nixpkgs from Nix Shelf's own index, searched off the UI thread: the index becomes a tab-separated list once
    // (it is rebuilt when Nix Shelf re-indexes), then each search is a grep, ranked like Nix Shelf ranks:
    // exact name, name prefix, name contains, description contains, shorter names first.
    readonly property string nixScript: `
        idx="$HOME/.cache/nix-shelf/packages-v2.json"
        tsv="\${XDG_CACHE_HOME:-$HOME/.cache}/crema/nixpkgs.tsv"
        [ -f "$idx" ] || exit 3
        [ "$tsv" -nt "$idx" ] || { mkdir -p "\${tsv%/*}" && jq -r '.[] | [.[0], .[2], .[1]] | @tsv' "$idx" > "$tsv"; } || exit 4
        grep -i -F -- "$1" "$tsv" | awk -F '\\t' -v q="$1" 'BEGIN { q = tolower(q) } { a = tolower($1); i = index(a, q); print (a == q ? 0 : i == 1 ? 1 : i ? 2 : 3) "\\t" length($1) "\\t" $0 }' | sort -s -k1,1n -k2,2n | head -40 | cut -f3-`
    property var nixHits: []
    property string nixFor: ""
    property bool nixMissing: false
    Process {
        id: nixSearch
        stdout: StdioCollector {
            onStreamFinished: {
                if (root.term.trim() !== root.nixFor)
                    return;
                const shelf = DesktopEntries.byId("nix-shelf")?.command ?? ["nix-shelf"];
                root.nixHits = text.split("\n").filter(l => l).map(l => {
                    const [attr, version, about] = l.split("\t");
                    return { name: attr, sub: [version, about].filter(s => s).join(" · "), icon: "", glyph: "package_2",
                        run: () => Quickshell.execDetached([...shelf, "--search=" + attr]) };
                });
            }
        }
        onExited: code => root.nixMissing = code === 3
    }
    function findPackages(): void {
        nixFor = term.trim();
        if (!nixFor) {
            nixHits = [];
            return;
        }
        // the term goes in as an argument, never into the script
        nixSearch.exec(["sh", "-c", nixScript, "sh", nixFor]);
    }

    // Translator (=): German into English, anything else into German, with Bergamot models (translateLocally) on this machine.
    readonly property bool german: /[äöüß]/i.test(term) || /\b(der|die|das|und|ist|sind|nicht|ich|du|wir|ein|eine|mit|zu|auf|für|wie|was|wo|bitte|danke|ja|nein|guten|morgen|heute|hallo|gut)\b/i.test(term)
    Lookup {
        id: translator
        args: root.german ? ["de", "en"] : ["en", "de"]
        script: 'm=$(translateLocally -l 2>/dev/null | grep -o -- "$1-$2-[A-Za-z0-9-]*" | head -1); [ -n "$m" ] || exit 3; printf "%s\\n" "$3" | translateLocally -m "$m" 2>/dev/null'
        rows: lines => {
            const t = lines.join(" ").trim();
            return t ? [{ name: t, sub: (root.german ? "German → English" : "English → German") + " · Enter copies it", icon: "", glyph: "translate",
                run: () => Quickshell.execDetached(["wl-copy", "--", t]) }] : [];
        }
    }
    // Photo search (*): pictures in ~/Pictures by what is in them, with rclip's CLIP model; offline, so it never
    // fetches the model itself. Each search also files new pictures into rclip's index.
    Lookup {
        id: photos
        pause: 600
        script: '[ -d "$HOME/.cache/huggingface/hub/models--timm--vit_base_patch32_clip_224.openai" ] || exit 3; cd "$HOME/Pictures" && HF_HUB_OFFLINE=1 rclip -f -t 12 -- "$1" 2>/dev/null'
        rows: lines => lines.filter(l => l.startsWith("/")).map(path => root.pantryRow(path))
    }

    // cliphist entries, one "id<TAB>preview" line each, newest first; read again each time ; is typed.
    property var clipLines: []
    Process {
        id: clipProc
        command: ["cliphist", "list"]
        stdout: StdioCollector { onStreamFinished: root.clipLines = text.split("\n").filter(l => l) }
    }

    // Regulars: how often each app was launched, so the usual orders come first.
    FileView {
        id: regularsFile
        path: Svc.Vault.kept("regulars.json")
        printErrors: false // missing until the first launch
        adapter: JsonAdapter {
            id: regulars
            property var counts: ({})
            property var blends: [] // desktop entry ids, in shelf order
        }
    }
    // Put an app on the shelf, or take it off. A full shelf shakes instead.
    function blend(e): void {
        if (!e?.id)
            return;
        const b = regulars.blends.slice();
        const i = b.indexOf(e.id);
        if (i >= 0)
            b.splice(i, 1);
        else if (b.length < 5)
            b.push(e.id);
        else
            return shake.restart();
        regulars.blends = b;
        regularsFile.writeAdapter();
    }
    function count(e): int {
        return regulars.counts[e.id] ?? 0;
    }
    // Live bags: a ticket or a player belongs to an app by its desktop entry id, or else by the app's name.
    function owns(e, id: string, name: string): bool {
        return (!!id && id.toLowerCase() === e.id.toLowerCase()) || (!!name && name.toLowerCase() === e.name.toLowerCase());
    }
    function unreadFor(e): int {
        return Svc.Notifs.list.filter(o => !o.seen && owns(e, o.notif?.desktopEntry ?? "", o.appName)).length;
    }
    function trackFor(e): string {
        const pl = Svc.Players.list.find(p => p.isPlaying && owns(e, p.desktopEntry, p.identity));
        return pl ? pl.trackTitle : "";
    }

    onOpenChanged: if (open) {
        stagger.restart();
        field.forceActiveFocus();
        if (Svc.State.sign) {
            field.text = Svc.State.sign;
            Svc.State.sign = "";
        }
        // qalc's exchange rates, fetched again once they are a day old
        Quickshell.execDetached(["sh", "-c", 'f=~/.local/share/qalculate/rates.json; [ -n "$(find "$f" -mtime -1 2>/dev/null)" ] || qalc -e -t 1 >/dev/null 2>&1']);
    }
    onPChanged: if (p === 0) {
        field.text = "";
        caseOpen = false;
        tasting = false;
        nixHits = [];
        pantryHits = [];
        list.currentIndex = 0;
        list.contentY = 0;
    }
    // New results start at the top; wait a tick so the model has settled.
    onResultsChanged: Qt.callLater(() => {
        scrollAnim.stop();
        list.currentIndex = 0;
        list.contentY = 0;
    })

    function score(e, t): int {
        const name = e.name.toLowerCase();
        if (name === t) return 100;
        if (name.startsWith(t)) return 90;
        if (name.split(/[\s\-_.]+/).some(w => w.startsWith(t))) return 75;
        if (name.includes(t)) return 60;
        const generic = e.genericName.toLowerCase();
        if (generic.startsWith(t)) return 50;
        if (generic.includes(t)) return 45;
        if (e.keywords.some(k => k.toLowerCase().includes(t))) return 40;
        if (e.id.toLowerCase().includes(t)) return 25;
        // Letters in order, anywhere in the name ("ffx" finds Firefox).
        let i = 0;
        for (const ch of name)
            if (ch === t[i]) i++;
        return t.length > 1 && i === t.length ? 30 : 0;
    }

    // Every word must match something; best total first, then shorter, then alphabetical.
    function rank(query): var {
        const apps = DesktopEntries.applications.values.filter(e => !e.noDisplay);
        const words = query.toLowerCase().split(/\s+/).filter(w => w);
        if (!words.length)
            return apps.sort((a, b) => count(b) - count(a) || a.name.localeCompare(b.name));
        const hits = [];
        for (const e of apps) {
            let total = 0;
            for (const w of words) {
                const s = score(e, w);
                if (s === 0) { total = 0; break; }
                total += s;
            }
            if (total > 0) hits.push({ e, total });
        }
        hits.sort((a, b) => b.total - a.total || count(b.e) - count(a.e) || a.e.name.length - b.e.name.length || a.e.name.localeCompare(b.e.name));
        return hits.map(h => h.e);
    }

    // Open windows whose title or app matches every word. Rows carry their own action in run().
    function windows(query): var {
        const words = query.toLowerCase().split(/\s+/).filter(w => w);
        return ToplevelManager.toplevels.values.map(w => {
            const app = DesktopEntries.heuristicLookup(w.appId);
            return { name: w.title || w.appId, sub: app?.name ?? w.appId, icon: app?.icon ?? w.appId, glyph: "web_asset", run: () => w.activate() };
        }).filter(r => words.every(w => (r.name + " " + r.sub).toLowerCase().includes(w)));
    }

    // Clipboard entries matching every word; Enter copies the entry back. Links, email addresses, paths and colours
    // are recognised and get a second action on Shift+Enter: open the link or path, write to the address, copy the colour as rgb().
    function clips(query): var {
        const words = query.toLowerCase().split(/\s+/).filter(w => w);
        return clipLines.map(line => {
            const text = line.slice(line.indexOf("\t") + 1);
            const image = text.startsWith("[[ binary data");
            const t = text.trim();
            const kind = image ? "image"
                : /^([a-z][\w+.-]*:\/\/\S+|www\.\S+|[\w-]+(\.[\w-]+)*\.[a-z]{2,}\/\S*)$/i.test(t) ? "link"
                : /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(t) ? "mail"
                : /^(~|\/)\S*$/.test(t) ? "path"
                : /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(t) ? "colour" : "";
            const c = kind === "colour" ? Qt.color(t) : null;
            const k = { image: ["image", "Image"], link: ["link", "Link · Shift+Enter opens it"], mail: ["mail", "Email address · Shift+Enter writes to it"],
                        path: ["folder_open", "Path · Shift+Enter opens it"], colour: ["palette", "Colour · Shift+Enter copies it as rgb()"] }[kind] ?? ["content_paste", ""];
            return { name: text, sub: k[1], icon: "", glyph: k[0], swatch: c, line,
                // the line goes in as an argument, never into the script
                run: () => Quickshell.execDetached(["sh", "-c", 'printf "%s" "$1" | cliphist decode | wl-copy', "sh", line]),
                alt: kind === "colour" ? () => Quickshell.execDetached(["wl-copy", `rgb(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)})`])
                   : ["link", "mail", "path"].includes(kind) ? () => Quickshell.execDetached(["sh", "-c",
                        'v=$(printf "%s" "$1" | cliphist decode); case $2 in link) case $v in *://*) ;; *) v="https://$v" ;; esac ;; mail) v="mailto:$v" ;; path) case $v in "~"*) v="$HOME${v#?}" ;; esac ;; esac; exec xdg-open "$v"',
                        "sh", line, kind])
                   : null };
        }).filter(r => words.every(w => r.name.toLowerCase().includes(w)));
    }

    // Sums ("19.90 * 3") and measures ("<number> <unit> to|in <unit>") go to qalc (Sums.js); a clean "number unit" answer
    // becomes the top row, Enter copies it. Anything qalc could not read as a measure comes back as noise and is dropped.
    property var converted: null
    Timer {
        id: weigh
        interval: 120
        onTriggered: scale.exec(["qalc", "-t", "-m", "500", "-set", "precision 20", "-set", "max decimals 3", "--", S.ask(root.term)])
    }
    Process {
        id: scale
        property string asked
        onStarted: asked = root.term
        stdout: StdioCollector {
            onStreamFinished: {
                const out = S.answer(text);
                if (scale.asked === root.term && out)
                    root.converted = { name: out, sub: (/\s(to|in)\s/i.test(root.term) ? "Converted from " : "Sum of ") + root.term.trim() + ". Enter copies it.", icon: "", glyph: "scale",
                        run: () => Quickshell.execDetached(["wl-copy", out]) };
            }
        }
    }

    // Settings by name: every word typed must appear in the setting's name or keywords. Three at most, above the apps.
    function settings(query): var {
        const words = query.toLowerCase().split(/\s+/).filter(w => w);
        if (!words.length || query.trim().length < 2)
            return [];
        const N = Svc.Notifs, L = Svc.Live, prof = PowerProfiles.profile;
        const all = [
            { name: Theme.dark ? "Switch to latte (light)" : "Switch to espresso (dark)", keys: "dark light mode theme night day latte espresso", glyph: Theme.dark ? "light_mode" : "dark_mode", run: () => Theme.toggle() },
            { name: Svc.Net.wifiOn ? "Turn Wi-Fi off" : "Turn Wi-Fi on", keys: "wifi wi-fi wlan wireless internet on off", glyph: Svc.Net.wifiOn ? "wifi_off" : "wifi", run: () => Svc.Net.toggleWifi() },
            { name: "Wi-Fi networks", keys: "wifi wi-fi wlan network settings connect", glyph: "wifi", run: () => Svc.State.show("control", "wifi") },
            { name: Svc.Bt.on ? "Turn Bluetooth off" : "Turn Bluetooth on", keys: "bluetooth bt on off", glyph: Svc.Bt.on ? "bluetooth_disabled" : "bluetooth", run: () => Svc.Bt.toggle() },
            { name: "Bluetooth devices", keys: "bluetooth bt devices pair headphones settings", glyph: "bluetooth", run: () => Svc.State.show("control", "bt") },
            { name: N.dnd ? "Turn Do not disturb off" : "Turn Do not disturb on", keys: "dnd do not disturb quiet notifications silence on off", glyph: N.dnd ? "notifications_active" : "notifications_off", run: () => N.dnd = !N.dnd },
            { name: Theme.world.props ? (Svc.State.caffeine ? `Turn ${Theme.word("awake", "Keep awake")} off` : Theme.word("awake", "Keep awake")) : Svc.State.caffeine ? "Turn Double shot off" : "Keep awake (Double shot)", keys: "caffeine awake idle double shot lock sleep on off", glyph: Theme.world.props ? Theme.word("awakeIcon", "bolt") : "coffee", run: () => Svc.State.caffeine = !Svc.State.caffeine },
            { name: Svc.Audio.muted ? "Unmute sound" : "Mute sound", keys: "mute unmute sound audio volume speaker", glyph: Svc.Audio.muted ? "volume_up" : "volume_off", run: () => Svc.Audio.toggleMute() },
            { name: Svc.Audio.micMuted ? "Unmute microphone" : "Mute microphone", keys: "mute unmute microphone mic", glyph: Svc.Audio.micMuted ? "mic" : "mic_off", run: () => Svc.Audio.toggleMic() },
            { name: "Sound settings", keys: "sound audio output input volume apps settings", glyph: "tune", run: () => Svc.State.show("control", "sound") },
            { name: "Power saver", keys: "power saver battery profile light roast eco", glyph: "eco", on: prof === PowerProfile.PowerSaver, run: () => PowerProfiles.profile = PowerProfile.PowerSaver },
            { name: "Balanced power", keys: "power balanced profile medium roast", glyph: "balance", on: prof === PowerProfile.Balanced, run: () => PowerProfiles.profile = PowerProfile.Balanced },
            { name: "Performance power", keys: "power performance profile dark roast fast", glyph: "bolt", on: prof === PowerProfile.Performance, run: () => PowerProfiles.profile = PowerProfile.Performance },
            { name: L.mode === "work" ? "Turn Work mode off" : "Work mode", keys: "work focus mode barista dnd quiet on off", glyph: "work", on: L.mode === "work", run: () => L.setMode(L.mode === "work" ? "" : "work") },
            { name: L.mode === "game" ? "Turn Game mode off" : "Game mode", keys: "game gaming mode barista performance fullscreen on off", glyph: "sports_esports", on: L.mode === "game", run: () => L.setMode(L.mode === "game" ? "" : "game") },
            { name: Svc.Prefs.nightLight ? "Turn Night light off" : "Turn Night light on", keys: "night light warm screen blue light gammastep evening on off", glyph: "nightlight", on: Svc.Prefs.nightLight, run: () => Svc.NightLight.set(!Svc.Prefs.nightLight) },
            { name: "Phone as webcam", keys: "phone webcam camera droidcam video call", glyph: "smartphone", on: Svc.Webcam.loaded, run: () => Svc.Webcam.start() },
            { name: "Lock screen", keys: "lock screen", glyph: "lock", run: () => Svc.State.lock() },
            { name: "Keyboard shortcuts", keys: "keyboard shortcuts keybinds binds menu cheat", glyph: "keyboard", run: () => Svc.State.toggle("cheat") },
            { name: "Programs and memory", keys: "orders processes programs task manager cpu memory kill", glyph: "monitoring", run: () => Svc.State.show("control", "orders") },
            { name: "Battery report", keys: "battery report health capacity cycles wear week history", glyph: "assignment", run: () => Svc.State.show("control", "report") },
            { name: "Sort Downloads", keys: "downloads sort tidy clean folders files undo", glyph: "download", run: () => Svc.State.show("control", "downloads") },
            { name: "Screen ruler", keys: "ruler measure pixels distance px", glyph: "straighten", run: () => Svc.State.toggle("ruler") },
            { name: Svc.Whisper.listening ? "Stop dictating" : "Dictate", keys: "dictate dictation speech voice type speak", glyph: "mic", run: () => Svc.Whisper.dictate() },
            { name: Svc.Whisper.captioning ? "Live captions off" : "Live captions", keys: "live captions subtitles transcribe", glyph: "closed_caption", run: () => Svc.Whisper.captionsToggle() },
            { name: "Screen time", keys: "screen time usage apps hours focus today week", glyph: "hourglass_empty", run: () => Svc.State.show("control", "screentime") },
            { name: "Disk space and generations", keys: "grounds nix store disk space generations garbage clean", glyph: "delete_sweep", run: () => Svc.State.show("control", "grounds") }
        ];
        return all.filter(x => words.every(w => (x.name + " " + x.keys).toLowerCase().includes(w))).slice(0, 3)
            .map(x => ({ name: x.name, sub: x.on ? "Setting · in use now" : "Setting", icon: "", glyph: x.glyph, run: x.run }));
    }

    // Wallpapers: the Wallpaper Engine items Steam has downloaded, as postcards. Enter plays one now and remembers it
    // in ~/.local/state/crema/wallpaper, which Hyprland reads when it starts the player at login.
    readonly property string workshop: home + "/.local/share/Steam/steamapps/workshop/content/431960"
    readonly property string wallFile: home + "/.local/state/crema/wallpaper"
    property var wallList: []
    property string wallNow: ""
    Process {
        id: wallProc
        command: ["sh", "-c", 'cat "$2" 2>/dev/null; echo; cd "$1" && jq -r \'[input_filename, .title, .type, .preview] | @tsv\' */project.json 2>/dev/null', "sh", root.workshop, root.wallFile]
        stdout: StdioCollector {
            onStreamFinished: {
                const lines = text.split("\n");
                root.wallNow = lines.shift().trim() || "2325500626";
                root.wallList = lines.filter(l => l).map(l => {
                    const [file, title, type, preview] = l.split("\t");
                    return { id: file.split("/")[0], title, type: (type || "").toLowerCase(), preview };
                }).filter(w => w.type === "scene" || w.type === "video")
                  .sort((a, b) => (b.id === root.wallNow) - (a.id === root.wallNow) || a.title.localeCompare(b.title));
            }
        }
    }
    function walls(query): var {
        const words = query.toLowerCase().split(/\s+/).filter(w => w);
        return wallList.filter(w => words.every(x => w.title.toLowerCase().includes(x))).map(w => ({
            name: w.title, sub: (w.type === "scene" ? "Scene" : "Video") + (w.id === wallNow ? " · on the wall now" : ""),
            icon: "", glyph: "wallpaper", thumb: w.preview ? "file://" + workshop + "/" + w.id + "/" + w.preview : "",
            run: () => {
                wallNow = w.id;
                // the id goes in as an argument, never into the script
                Svc.Wall.favour(w.id); // this theme's wallpaper from now on
                Svc.Wall.show(w.id);
            }
        }));
    }

    // Tickets on the spike, newest first, matching every word. Enter runs the ticket's action again, or copies its
    // text when it has none; Shift+Enter always copies the text.
    function orders(query): var {
        const words = query.toLowerCase().split(/\s+/).filter(w => w);
        const ago = t => {
            const m = Math.floor((Date.now() - t) / 60000);
            return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 24 * 60 ? Math.floor(m / 60) + " h ago" : Qt.formatDateTime(t, "d MMM");
        };
        return Svc.Notifs.list.map(o => {
            const body = o.body.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
            const text = [o.summary, body].filter(x => x).join("\n");
            const again = Array.from(o.actions).find(a => a.identifier === "default");
            const copy = () => Quickshell.execDetached(["wl-copy", text]);
            return { name: o.summary || body, sub: [o.appName, ago(o.time), o.summary ? body : ""].filter(x => x).join(" · "),
                icon: o.appIcon, glyph: "receipt_long", hint: again ? "Enter runs it again" : "Enter copies it",
                run: again ? () => again.invoke() : copy, alt: copy, words: (o.appName + " " + text).toLowerCase() };
        }).filter(r => words.every(w => r.words.includes(w)));
    }

    // One row that runs a command; nothing until something is typed after the prefix.
    function say(glyph: string, name: string, sub: string, command: var): var {
        return term.trim() ? [{ name, sub, icon: "", glyph, run: () => Quickshell.execDetached(command) }] : [];
    }

    function launch(entry, alt): void {
        if (!entry)
            return;
        if (alt && entry.alt) {
            entry.alt();
        } else if (entry.run) {
            entry.run();
        } else {
            if (entry.runInTerminal)
                Quickshell.execDetached(["foot", ...entry.command]);
            else
                entry.execute();
            Svc.Club.count("launches", 1); // for the daily order
            regulars.counts = Object.assign({}, regulars.counts, { [entry.id]: count(entry) + 1 });
            regularsFile.writeAdapter();
        }
        Svc.State.close();
    }

    function move(d: int): void {
        if (!results.length)
            return;
        list.currentIndex = Math.max(0, Math.min(results.length - 1, list.currentIndex + d));
        browsing = true;
        const top = list.currentIndex * rowH;
        let y = list.contentY;
        if (top < y)
            y = top;
        else if (top + rowH > y + list.height)
            y = top + rowH - list.height;
        scrollAnim.to = Math.max(0, Math.min(y, list.contentHeight - list.height));
        scrollAnim.restart();
    }

    PanelWindow {
        id: win

        visible: root.open || root.p > 0
        color: "transparent"
        anchors { top: true; bottom: true; left: true; right: true }
        exclusionMode: ExclusionMode.Ignore
        WlrLayershell.layer: Svc.State.overPlace ? WlrLayer.Overlay : WlrLayer.Top // over the cat's place while it shows
        WlrLayershell.namespace: "crema-launcher"
        WlrLayershell.keyboardFocus: root.open ? WlrKeyboardFocus.Exclusive : WlrKeyboardFocus.None

        // Click anywhere outside the panel to close.
        MouseArea {
            anchors.fill: parent
            onClicked: Svc.State.close()
        }

        Glass {
            id: panel

            strong: true
            x: 10
            y: Theme.barTop + Theme.barHeight + Theme.gap
            width: 480
            height: Theme.pad * 2 + search.height + Theme.gap + root.blendsH + root.listH + Theme.gap + legend.height
            opacity: root.p
            scale: 0.97 + 0.03 * root.p
            transformOrigin: Item.TopLeft
            transform: [
                Translate { y: (root.p - 1) * 6 },
                Arrive { p: root.p; w: panel.width; h: panel.height }
            ]

            MouseArea { anchors.fill: parent }

            Rectangle {
                id: search

                readonly property bool ledges: Theme.world.outline === "ledges" // its corner follows the ledges round the panel's
                x: Theme.pad
                y: Theme.pad + (ledges ? 5 : 0)
                width: parent.width - 2 * Theme.pad - (ledges ? 6 : 0)
                height: ledges ? 39 : 44
                radius: Theme.radius
                topRightRadius: ledges ? 28 : radius
                color: Theme.c.sunken
                Behavior on color { CAnim {} }

                MIcon {
                    id: searchIcon
                    icon: ({ windows: "web_asset", clip: "content_paste", shell: "terminal", web: "travel_explore", pantry: "folder_open", nix: "package_2", walls: "wallpaper", orders: "receipt_long" })[root.mode] ?? "search"
                    size: 20
                    color: Theme.c.inkSoft
                    x: 12
                    anchors.verticalCenter: parent.verticalCenter
                }

                TextInput {
                    id: field

                    anchors {
                        left: searchIcon.right
                        right: parent.right
                        leftMargin: 10
                        rightMargin: 12
                        verticalCenter: parent.verticalCenter
                    }
                    focus: true
                    clip: true
                    color: Theme.c.ink
                    selectionColor: Theme.c.accent
                    selectedTextColor: Theme.c.accentInk
                    selectByMouse: true
                    font.family: Theme.ui
                    font.pixelSize: Theme.size.title
                    renderType: Text.QtRendering
                    cursorDelegate: Rectangle { width: 2; radius: Theme.r(1); color: Theme.c.accent }

                    Keys.onPressed: event => {
                        if (root.caseOpen) {
                            switch (event.key) {
                            case Qt.Key_Escape: case Qt.Key_Tab: case Qt.Key_Backtab: root.showCase(false); break;
                            case Qt.Key_Left: pastry.item.move(-1, 0); break;
                            case Qt.Key_Right: pastry.item.move(1, 0); break;
                            case Qt.Key_Up: pastry.item.move(0, -1); break;
                            case Qt.Key_Down: pastry.item.move(0, 1); break;
                            case Qt.Key_PageUp: pastry.item.move(0, -4); break;
                            case Qt.Key_PageDown: pastry.item.move(0, 4); break;
                            case Qt.Key_Return: case Qt.Key_Enter: root.launch(pastry.item.entry); break;
                            default: return;
                            }
                            event.accepted = true;
                            return;
                        }
                        if (event.key === Qt.Key_Tab && field.text === "") {
                            root.showCase(true);
                            event.accepted = true;
                            return;
                        }
                        if (event.key === Qt.Key_Space && root.mode === "pantry" && root.browsing && root.results.length) {
                            root.tasting = !root.tasting;
                            event.accepted = true;
                            return;
                        }
                        switch (event.key) {
                        case Qt.Key_Escape: root.tasting ? root.tasting = false : Svc.State.close(); break;
                        case Qt.Key_Down: case Qt.Key_Tab: root.move(1); break;
                        case Qt.Key_Up: case Qt.Key_Backtab: root.move(-1); break;
                        case Qt.Key_PageDown: root.move(root.pageRows); break;
                        case Qt.Key_PageUp: root.move(-root.pageRows); break;
                        case Qt.Key_Return: case Qt.Key_Enter: root.launch(root.results[list.currentIndex], event.modifiers & Qt.ShiftModifier); break;
                        default: return;
                        }
                        event.accepted = true;
                    }
                }

                Txt {
                    anchors.fill: field
                    visible: !field.text
                    // the pastry case is the café's word; a world calls it what it is
                    text: Theme.world.props ? "Search apps · Tab shows them all" : "Search apps · Tab opens the pastry case"
                    elide: Text.ElideRight
                    color: Theme.c.inkFaint
                    font.pixelSize: Theme.size.title
                    verticalAlignment: Text.AlignVCenter
                }
            }

            // House blends: the pinned apps stand on a shelf. Click one to order it, right-click to take it off.
            Item {
                id: blends

                x: Theme.pad
                y: search.y + search.height + Theme.gap
                width: parent.width - 2 * Theme.pad
                height: 86
                opacity: root.blendsShown ? 1 : 0
                visible: opacity > 0
                Behavior on opacity { Anim { duration: Theme.anim.fast } }
                transform: Translate { id: nudge }

                SequentialAnimation {
                    id: shake
                    NumberAnimation { target: nudge; property: "x"; to: 5; duration: Theme.pace * 40 }
                    NumberAnimation { target: nudge; property: "x"; to: -4; duration: Theme.pace * 50 }
                    NumberAnimation { target: nudge; property: "x"; to: 2; duration: Theme.pace * 40 }
                    NumberAnimation { target: nudge; property: "x"; to: 0; duration: Theme.pace * 40 }
                }

                // the shelf board the bags stand on
                Rectangle {
                    y: 66
                    width: parent.width
                    height: 3
                    radius: Theme.r(1.5)
                    color: Theme.c.sunken
                }

                Row {
                    x: 4
                    Repeater {
                        model: root.blendApps
                        Blend {
                            required property var modelData
                            entry: modelData
                            unread: root.unreadFor(modelData)
                            track: root.trackFor(modelData)
                            onClicked: mouse => mouse.button === Qt.RightButton ? root.blend(modelData) : root.launch(modelData)
                        }
                    }
                    Blend { visible: root.blendApps.length === 0; ghost: true }
                }
                Txt {
                    visible: root.blendApps.length === 0
                    x: 92
                    y: 22
                    width: parent.width - x
                    text: "Right-click an app below to keep it on this shelf. Five fit."
                    color: Theme.c.inkSoft
                    wrapMode: Text.WordWrap
                }
            }

            ListView {
                id: list

                x: Theme.pad
                y: search.y + search.height + Theme.gap + root.blendsH
                width: parent.width - 2 * Theme.pad
                height: root.listH
                opacity: root.caseOpen ? 0 : 1
                visible: opacity > 0
                Behavior on opacity { Anim { duration: Theme.anim.fast } }
                clip: true
                boundsBehavior: Flickable.StopAtBounds
                model: ScriptModel { values: root.results }

                NumberAnimation {
                    id: scrollAnim
                    target: list
                    property: "contentY"
                    duration: Theme.anim.fast
                    easing.type: Easing.BezierSpline
                    easing.bezierCurve: Theme.anim.curve
                }

                // One crema/accent bar slides to the chosen row; rows whose centre it covers flip to light text.
                highlightFollowsCurrentItem: false
                highlight: Rectangle {
                    y: list.currentIndex * root.rowH
                    width: list.width
                    height: root.rowH
                    radius: Theme.radius
                    color: Theme.c.accent
                    visible: list.count > 0
                    onYChanged: root.hlY = y
                    Component.onCompleted: root.hlY = y // remade when the list refills; its first y fires no change
                    Behavior on y { Anim { duration: Theme.anim.fast } }
                    Behavior on color { CAnim {} }
                }

                delegate: Item {
                    id: row

                    required property var modelData
                    required property int index
                    readonly property bool lit: Math.abs(root.hlY - index * root.rowH) < root.rowH / 2
                    readonly property real a: {
                        const x = Math.max(0, Math.min(1, (root.t - Math.min(index, 8) * 15) / 140));
                        return 1 - Math.pow(1 - x, 3);
                    }
                    readonly property string sub: modelData.sub ?? (modelData.genericName || modelData.comment)

                    width: list.width
                    height: root.rowH
                    opacity: a

                    Item {
                        width: parent.width
                        height: parent.height
                        y: (1 - row.a) * 6

                        RowLayout {
                            anchors { fill: parent; leftMargin: 10; rightMargin: 10 }
                            spacing: 12

                            Item {
                                Layout.preferredWidth: row.modelData.thumb ? 64 : 32
                                Layout.preferredHeight: row.modelData.thumb ? 36 : 32

                                // a wallpaper's postcard: the first frame of its preview, with a brass edge
                                Image {
                                    anchors.fill: parent
                                    visible: !!row.modelData.thumb
                                    source: row.modelData.thumb ?? ""
                                    sourceSize: Qt.size(128, 72)
                                    fillMode: Image.PreserveAspectCrop
                                    asynchronous: true
                                    Rectangle {
                                        anchors.fill: parent
                                        color: "transparent"
                                        border.width: Theme.border
                                        border.color: row.lit ? Theme.c.accentInk : Theme.c.brass
                                        radius: Theme.r(2)
                                    }
                                }
                                AppIcon {
                                    id: icon
                                    anchors.fill: parent
                                    visible: !row.modelData.thumb && status === Image.Ready
                                    name: row.modelData.thumb ? "" : row.modelData.icon ?? ""
                                    source: row.modelData.thumb ? "" : Quickshell.iconPath(row.modelData.icon, true)
                                    sourceSize: Qt.size(32, 32)
                                }
                                // a copied colour shows itself
                                Rectangle {
                                    anchors.centerIn: parent
                                    width: 24
                                    height: 24
                                    radius: Theme.radiusSmall
                                    visible: !!row.modelData.swatch
                                    color: row.modelData.swatch ?? "transparent"
                                    border.width: Theme.border
                                    border.color: row.lit ? Theme.c.accentInk : Theme.c.inkSoft
                                }
                                MIcon {
                                    anchors.centerIn: parent
                                    visible: !row.modelData.thumb && !row.modelData.swatch && icon.status !== Image.Ready
                                    icon: row.modelData.glyph ?? "apps"
                                    size: 26
                                    color: row.lit ? Theme.c.accentInk : Theme.c.inkSoft
                                }
                            }

                            ColumnLayout {
                                Layout.fillWidth: true
                                spacing: 1

                                Txt {
                                    Layout.fillWidth: true
                                    text: row.modelData.name
                                    font.pixelSize: Theme.size.label
                                    color: row.lit ? Theme.c.accentInk : Theme.c.ink
                                }
                                Txt {
                                    Layout.fillWidth: true
                                    visible: row.sub !== ""
                                    text: row.sub
                                    font.pixelSize: Theme.size.small
                                    color: row.lit ? Qt.alpha(Theme.c.accentInk, 0.8) : Theme.c.inkSoft
                                }
                            }
                            // what Enter does, on the chosen row only
                            Txt {
                                visible: row.lit && !!row.modelData.hint
                                text: row.modelData.hint ?? ""
                                font.pixelSize: Theme.size.small
                                color: Qt.alpha(Theme.c.accentInk, 0.8)
                            }
                        }
                    }

                    MouseArea {
                        anchors.fill: parent
                        hoverEnabled: true
                        acceptedButtons: Qt.LeftButton | Qt.RightButton
                        cursorShape: Qt.PointingHandCursor
                        onPositionChanged: mouse => {
                            const g = mapToItem(null, mouse.x, mouse.y);
                            if (g.x === root.mx && g.y === root.my)
                                return;
                            root.mx = g.x;
                            root.my = g.y;
                            list.currentIndex = row.index;
                        }
                        // modelData is a copy without run(); right-click puts an app on the shelf or takes it off
                        onClicked: mouse => mouse.button === Qt.RightButton ? root.mode === "apps" && root.blend(root.results[row.index]) : root.launch(root.results[row.index])
                    }
                }

                // Thin themed scroll marker, only when there is more to see.
                Rectangle {
                    parent: list
                    x: list.width - 4
                    y: list.visibleArea.yPosition * list.height
                    width: 3
                    height: list.visibleArea.heightRatio * list.height
                    radius: Theme.r(1.5)
                    color: Theme.c.inkFaint
                    opacity: list.contentHeight > list.height ? 0.5 : 0
                    visible: opacity > 0
                }
            }

            // Nothing matched: the menu board has no such item.
            Column {
                x: list.x
                y: list.y
                width: list.width
                height: list.height
                visible: root.results.length === 0 && !root.caseOpen
                spacing: 6

                Item { width: 1; height: 14 }
                CoffeeIcon {
                    anchors.horizontalCenter: parent.horizontalCenter
                    name: "cup"
                    size: 28
                    color: Theme.c.inkFaint
                    cutColor: Theme.c.sunken
                }
                Txt {
                    width: parent.width
                    horizontalAlignment: Text.AlignHCenter
                    display: true
                    text: Theme.world.props ? "Nothing found" : "Nothing on the menu"
                    font.pixelSize: Theme.size.title
                }
                Txt {
                    width: parent.width - 2 * Theme.pad
                    anchors.horizontalCenter: parent.horizontalCenter
                    horizontalAlignment: Text.AlignHCenter
                    wrapMode: Text.WordWrap // a long hint wraps in a wide face instead of eliding mid-sentence
                    text: {
                        const t = root.term.trim();
                        if (root.mode === "windows")
                            return t ? "No open window matches “" + t + "”." : "No windows are open.";
                        if (root.mode === "clip")
                            return t ? "Nothing copied matches “" + t + "”." : "The clipboard history is empty.";
                        if (root.mode === "shell")
                            return "Type a command, then press Enter to run it.";
                        if (root.mode === "web")
                            return "Type what to look up, then press Enter.";
                        if (root.mode === "pantry")
                            return t ? "No file in home is called “" + t + "”." : "Type part of a file name; Enter opens it. Arrow to one and Space gives a taste.";
                        if (root.mode === "translate")
                            return translator.missing ? "The translator's language models are not downloaded yet."
                                : !t ? "Type German for English, anything else for German. Enter copies it."
                                : translator.busy ? "Translating…" : "No translation came back.";
                        if (root.mode === "photos")
                            return photos.missing ? "Photo search's model is not downloaded yet."
                                : !t ? "Describe a picture in ~/Pictures: “a cat on a sofa”."
                                : photos.busy ? "Looking through the pictures…" : "No picture matches “" + t + "”.";
                        if (root.mode === "orders")
                            return Theme.world.props ? (t ? "No notification matches “" + t + "”." : "No notifications yet.")
                                : t ? "No ticket on the spike matches “" + t + "”." : "The spike is empty: no tickets yet.";
                        if (root.mode === "walls")
                            return wallProc.running ? "Looking through the postcards…" : root.wallList.length ? "No wallpaper is called “" + t + "”."
                                : "No Wallpaper Engine items found. Subscribe to some in Steam first.";
                        if (root.mode === "nix")
                            return root.nixMissing ? "Open Nix Shelf once so it can build its package list."
                                : !t ? "Type a package; Enter opens it in Nix Shelf."
                                : nixSearch.running ? "Looking on the shelf…" : "No package matches “" + t + "”.";
                        return t ? "No app matches “" + t + "”. Try fewer letters." : "No apps are installed.";
                    }
                    color: Theme.c.inkSoft
                }
            }

            // built only while it shows: kept hidden, it was rebuilt for every app the desktop list added
            Loader {
                id: pastry

                x: list.x
                y: list.y
                width: list.width
                height: root.maxRows * root.rowH
                active: root.caseOpen || opacity > 0
                opacity: root.caseOpen ? 1 : 0
                visible: opacity > 0
                Behavior on opacity { Anim { duration: Theme.anim.fast } }
                sourceComponent: Case {
                    apps: DesktopEntries.applications.values.filter(e => !e.noDisplay)
                    onPicked: entry => root.launch(entry)
                    onPinned: entry => root.blend(entry)
                }
            }

            // The signs that pick another menu; the one in use is lit. Click one to start with it. They wrap onto a
            // second line when they no longer fit.
            Flow {
                id: legend

                x: Theme.pad
                y: list.y + list.height + Theme.gap
                width: parent.width - 2 * Theme.pad
                spacing: 1

                Repeater {
                    model: root.signs

                    Tap {
                        id: sign

                        required property var modelData
                        readonly property bool lit: field.text[0] === modelData[0]

                        width: signRow.implicitWidth + 6
                        height: 22
                        radius: Theme.radiusSmall
                        onClicked: {
                            field.text = lit ? "" : modelData[0];
                            field.forceActiveFocus();
                        }

                        Row {
                            id: signRow
                            anchors.centerIn: parent
                            spacing: 4
                            Rectangle {
                                anchors.verticalCenter: parent.verticalCenter
                                width: 16
                                height: 16
                                radius: Theme.radiusSmall
                                color: sign.lit ? Theme.c.accent : Theme.c.sunken
                                Behavior on color { CAnim {} }
                                Txt {
                                    anchors.centerIn: parent
                                    display: true
                                    text: sign.modelData[0]
                                    color: sign.lit ? Theme.c.accentInk : Theme.c.ink
                                    font.pixelSize: Theme.size.small
                                    font.weight: Font.DemiBold
                                }
                            }
                            Txt {
                                anchors.verticalCenter: parent.verticalCenter
                                text: sign.modelData[1]
                                color: sign.lit ? Theme.c.ink : Theme.c.inkSoft
                                font.pixelSize: Theme.size.small
                            }
                        }
                    }
                }
            }
        }

        // keeps the last file while it fades out
        Taste {
            id: taste
            x: panel.x + panel.width + Theme.gap
            y: panel.y
            opacity: root.tasted ? root.p : 0
            visible: opacity > 0
            Behavior on opacity { Anim { duration: Theme.anim.fast } }
        }
    }
}
