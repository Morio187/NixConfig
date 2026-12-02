import QtQuick
import QtQuick.Layouts
import Quickshell
import Quickshell.Io
import Quickshell.Wayland
import qs.theme
import qs.components
import qs.services as Svc

// The menu board: type to find an app, Enter to order it. A sign first picks another menu: > open windows,
// ; clipboard, ! run a command, ? look it up on the web, / files in home, + nixpkgs (opens Nix Shelf).
// Up to five apps stand on the shelf above the list as house blends; right-click an app to put it there.
Scope {
    id: root

    readonly property bool open: Svc.State.open === "launcher"
    readonly property int rowH: 52
    readonly property int maxRows: 8
    property alias query: field.text
    readonly property var signs: [[">", "windows"], [";", "clips"], ["!", "run"], ["?", "web"], ["/", "files"], ["+", "nixpkgs"]]
    readonly property string mode: ({ ">": "windows", ";": "clip", "!": "shell", "?": "web", "/": "pantry", "+": "nix" })[field.text[0]] ?? "apps"
    readonly property string term: mode === "apps" ? field.text : field.text.slice(1)
    readonly property var results: mode === "windows" ? windows(term) : mode === "clip" ? clips(term)
        : mode === "shell" ? say("terminal", "Run “" + term.trim() + "”", "with sh, no terminal window", ["sh", "-c", term])
        : mode === "web" ? say("travel_explore", "Look up “" + term.trim() + "”", "a new Firefox tab with your search engine", ["firefox", "--search", term.trim()])
        : mode === "pantry" ? pantryHits : mode === "nix" ? nixHits
        : rank(term)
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
    NumberAnimation { id: stagger; target: root; property: "t"; from: 0; to: 260; duration: 260 }

    // The house blends shelf shows on the apps menu before anything is typed.
    readonly property bool blendsShown: mode === "apps" && field.text === ""
    readonly property var blendApps: regulars.blends.map(id => DesktopEntries.byId(id)).filter(e => e)
    property real blendsH: blendsShown ? 86 + Theme.gap : 0
    Behavior on blendsH { Anim { duration: Theme.anim.fast } }

    // Height of the list area; eases when the result count changes.
    property real listH: results.length === 0 ? 112 : Math.min(results.length, maxRows) * rowH
    Behavior on listH { Anim { duration: Theme.anim.fast } }

    // Mouse position (window coords) of the last hover select, so rows scrolling under a still cursor do not steal the selection.
    property real mx: -1
    property real my: -1
    // Live y of the sliding highlight, read by rows to pick their text colour.
    property real hlY: 0

    onModeChanged: {
        if (mode === "clip")
            clipProc.running = true;
        if (mode === "pantry" || mode === "nix")
            seek.restart();
    }
    onTermChanged: if (mode === "pantry" || mode === "nix") seek.restart()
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
        return { name, sub: where === home ? "~" : where.replace(home + "/", "~/"), icon: "", glyph,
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
        path: Quickshell.statePath("regulars.json")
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

    onOpenChanged: if (open) {
        stagger.restart();
        field.forceActiveFocus();
    }
    onPChanged: if (p === 0) {
        field.text = "";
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

    // Clipboard entries matching every word; Enter copies the entry back.
    function clips(query): var {
        const words = query.toLowerCase().split(/\s+/).filter(w => w);
        return clipLines.map(line => {
            const text = line.slice(line.indexOf("\t") + 1);
            const image = text.startsWith("[[ binary data");
            return { name: text, sub: "", icon: "", glyph: image ? "image" : "content_paste", line,
                // the line goes in as an argument, never into the script
                run: () => Quickshell.execDetached(["sh", "-c", 'printf "%s" "$1" | cliphist decode | wl-copy', "sh", line]) };
        }).filter(r => words.every(w => r.name.toLowerCase().includes(w)));
    }

    // One row that runs a command; nothing until something is typed after the prefix.
    function say(glyph: string, name: string, sub: string, command: var): var {
        return term.trim() ? [{ name, sub, icon: "", glyph, run: () => Quickshell.execDetached(command) }] : [];
    }

    function launch(entry): void {
        if (!entry)
            return;
        if (entry.run) {
            entry.run();
        } else {
            if (entry.runInTerminal)
                Quickshell.execDetached(["foot", ...entry.command]);
            else
                entry.execute();
            regulars.counts = Object.assign({}, regulars.counts, { [entry.id]: count(entry) + 1 });
            regularsFile.writeAdapter();
        }
        Svc.State.close();
    }

    function move(d: int): void {
        if (!results.length)
            return;
        list.currentIndex = Math.max(0, Math.min(results.length - 1, list.currentIndex + d));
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
            y: 10 + Theme.barHeight + Theme.gap
            width: 480
            height: Theme.pad * 2 + search.height + Theme.gap + root.blendsH + root.listH + Theme.gap + legend.height
            opacity: root.p
            scale: 0.97 + 0.03 * root.p
            transformOrigin: Item.TopLeft
            transform: Translate { y: (root.p - 1) * 6 }

            MouseArea { anchors.fill: parent }

            Rectangle {
                id: search

                x: Theme.pad
                y: Theme.pad
                width: parent.width - 2 * Theme.pad
                height: 44
                radius: Theme.radius
                color: Theme.c.sunken
                Behavior on color { CAnim {} }

                MIcon {
                    id: searchIcon
                    icon: ({ windows: "web_asset", clip: "content_paste", shell: "terminal", web: "travel_explore", pantry: "folder_open", nix: "package_2" })[root.mode] ?? "search"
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
                    cursorDelegate: Rectangle { width: 2; radius: 1; color: Theme.c.accent }

                    Keys.onPressed: event => {
                        switch (event.key) {
                        case Qt.Key_Escape: Svc.State.close(); break;
                        case Qt.Key_Down: case Qt.Key_Tab: root.move(1); break;
                        case Qt.Key_Up: case Qt.Key_Backtab: root.move(-1); break;
                        case Qt.Key_PageDown: root.move(root.pageRows); break;
                        case Qt.Key_PageUp: root.move(-root.pageRows); break;
                        case Qt.Key_Return: case Qt.Key_Enter: root.launch(root.results[list.currentIndex]); break;
                        default: return;
                        }
                        event.accepted = true;
                    }
                }

                Txt {
                    anchors.fill: field
                    visible: !field.text
                    text: "Search apps"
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
                    NumberAnimation { target: nudge; property: "x"; to: 5; duration: 40 }
                    NumberAnimation { target: nudge; property: "x"; to: -4; duration: 50 }
                    NumberAnimation { target: nudge; property: "x"; to: 2; duration: 40 }
                    NumberAnimation { target: nudge; property: "x"; to: 0; duration: 40 }
                }

                // the shelf board the bags stand on
                Rectangle {
                    y: 66
                    width: parent.width
                    height: 3
                    radius: 1.5
                    color: Theme.c.sunken
                }

                Row {
                    x: 4
                    Repeater {
                        model: root.blendApps
                        Blend {
                            required property var modelData
                            entry: modelData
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
                                Layout.preferredWidth: 32
                                Layout.preferredHeight: 32

                                Image {
                                    id: icon
                                    anchors.fill: parent
                                    source: Quickshell.iconPath(row.modelData.icon, true)
                                    sourceSize: Qt.size(32, 32)
                                    fillMode: Image.PreserveAspectFit
                                    asynchronous: true
                                    visible: status === Image.Ready
                                }
                                MIcon {
                                    anchors.centerIn: parent
                                    visible: icon.status !== Image.Ready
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
                    radius: 1.5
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
                visible: root.results.length === 0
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
                    text: "Nothing on the menu"
                    font.pixelSize: Theme.size.title
                }
                Txt {
                    width: parent.width - 2 * Theme.pad
                    anchors.horizontalCenter: parent.horizontalCenter
                    horizontalAlignment: Text.AlignHCenter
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
                            return t ? "No file in home is called “" + t + "”." : "Type part of a file name; Enter opens it.";
                        if (root.mode === "nix")
                            return root.nixMissing ? "Open Nix Shelf once so it can build its package list."
                                : !t ? "Type a package; Enter opens it in Nix Shelf."
                                : nixSearch.running ? "Looking on the shelf…" : "No package matches “" + t + "”.";
                        return t ? "No app matches “" + t + "”. Try fewer letters." : "No apps are installed.";
                    }
                    color: Theme.c.inkSoft
                }
            }

            // The signs that pick another menu; the one in use is lit. Click one to start with it.
            Row {
                id: legend

                x: Theme.pad
                y: list.y + list.height + Theme.gap
                height: 22
                spacing: 2

                Repeater {
                    model: root.signs

                    Tap {
                        id: sign

                        required property var modelData
                        readonly property bool lit: field.text[0] === modelData[0]

                        width: signRow.implicitWidth + 10
                        height: parent.height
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
    }
}
