import QtQuick
import QtQuick.Layouts
import Quickshell
import Quickshell.Io
import qs.theme
import qs.components
import qs.modules.control

// Which app opens what: xdg-mime's default, and every app whose desktop file says it can (mimeinfo.cache).
// A click moves a kind of file on to the next app, for every type of that kind at once (written to
// ~/.config/mimeapps.list by xdg-mime). gio would do both, but it is not on the shell's PATH.
ColumnLayout {
    id: root

    readonly property var kinds: [
        { icon: "language", title: "Web browser", types: ["x-scheme-handler/http", "x-scheme-handler/https", "text/html"] },
        { icon: "mail", title: "Mail", types: ["x-scheme-handler/mailto"] },
        { icon: "folder", title: "Files", types: ["inode/directory"] },
        { icon: "description", title: "Text", types: ["text/plain"] },
        { icon: "image", title: "Pictures", types: ["image/png", "image/jpeg"] },
        { icon: "movie", title: "Video", types: ["video/mp4"] },
        { icon: "music_note", title: "Music", types: ["audio/mpeg"] },
        { icon: "picture_as_pdf", title: "PDF", types: ["application/pdf"] }
    ]
    property var apps: ({}) // first type of a kind → { now: "x.desktop", all: [...] }

    function name(id: string): string {
        return id ? DesktopEntries.heuristicLookup(id.replace(/\.desktop$/, ""))?.name ?? id.replace(/\.desktop$/, "") : "None";
    }
    function next(kind: var): void {
        const a = apps[kind.types[0]];
        if (!a || a.all.length < 2)
            return;
        const app = a.all[(a.all.indexOf(a.now) + 1) % a.all.length];
        Quickshell.execDetached(["xdg-mime", "default", app, ...kind.types]);
        apps = Object.assign({}, apps, { [kind.types[0]]: { now: app, all: a.all } });
    }

    spacing: Theme.gap

    Process {
        running: true
        command: ["sh", "-c", root.kinds.map(k => `echo "@${k.types[0]}"; echo "=$(xdg-mime query default ${k.types[0]})";`
            + ` for d in $(echo "$XDG_DATA_DIRS:$HOME/.local/share" | tr : ' '); do grep -sh "^${k.types[0]}=" "$d/applications/mimeinfo.cache" | cut -d= -f2 | tr ';' '\\n'; done`).join("; ")]
        stdout: StdioCollector {
            onStreamFinished: {
                const out = {};
                let cur = null;
                for (const l of text.split("\n")) {
                    if (l.startsWith("@"))
                        out[l.slice(1)] = cur = { now: "", all: [] };
                    else if (cur && l.startsWith("="))
                        cur.now = l.slice(1).trim();
                    else if (cur && l.trim() && !cur.all.includes(l.trim()))
                        cur.all.push(l.trim());
                }
                for (const a of Object.values(out))
                    if (a.now && !a.all.includes(a.now)) // a default set by hand for an app that does not list the type
                        a.all.unshift(a.now);
                root.apps = out;
            }
        }
    }

    PageHeader {
        title: "Default apps"
        backable: false
    }

    Repeater {
        model: root.kinds
        PageRow {
            id: kind
            required property var modelData
            readonly property var a: root.apps[modelData.types[0]]
            icon: modelData.icon
            title: modelData.title
            sub: !a ? "" : a.all.length > 1 ? `${a.all.length} apps can open these` : a.all.length === 1 ? "Only one app can" : ""
            enabled: (a?.all.length ?? 0) > 1
            onClicked: root.next(modelData)
            Txt { text: kind.a ? root.name(kind.a.now) : "…"; color: Theme.c.inkSoft }
        }
    }
}
