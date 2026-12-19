import QtQuick
import Quickshell
import Quickshell.Io
import qs.theme
import qs.components
import qs.modules.control

// The taste spoon: a quick look at a file from the pantry (/), on a sheet of paper beside the menu. A picture
// shows itself, a PDF its first page (pdftoppm), text its first lines; anything else just its name.
// Under the path: which of your programs have it open (no fuser or lsof here, so /proc is read directly).
Paper {
    id: root

    property string path: "" // a trailing slash marks a folder
    readonly property string name: path.replace(/\/$/, "").split("/").pop()
    readonly property string kind: kindOf(path)
    readonly property string home: Quickshell.env("HOME")
    readonly property string page: Quickshell.env("XDG_RUNTIME_DIR") + "/crema-taste.png"

    property string lines: ""
    property string shown: "" // the rendered PDF page, with a stamp so the image is read again
    property string none: "" // why there is nothing to taste
    property string users: "" // "firefox, foot": programs holding the file, or inside the folder

    width: 340
    height: Math.min(440, body.y + body.height + 40)

    // a function, so onPathChanged sees the new path's kind before the binding above catches up
    function kindOf(p: string): string {
        const n = p.replace(/\/$/, "").split("/").pop();
        const ext = n.includes(".") ? n.split(".").pop().toLowerCase() : "";
        return p.endsWith("/") ? "folder" : ["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp"].includes(ext) ? "image" : ext === "pdf" ? "pdf" : "text";
    }

    onPathChanged: {
        const kind = kindOf(path);
        lines = "";
        shown = "";
        none = "";
        reader.running = false;
        users = "";
        holders.running = false;
        if (!path)
            return;
        holders.exec(["sh", "-c", holders.script, "sh", path.replace(/\/$/, "")]);
        if (kind === "text")
            reader.exec(["sh", "-c", 'head -c 65536 "$1" | grep -qI . || exit 2; head -n 21 "$1" | cut -c1-160', "sh", path]);
        else if (kind === "pdf")
            reader.exec(["sh", "-c", 'command -v pdftoppm >/dev/null || exit 3; pdftoppm -png -f 1 -l 1 -scale-to 640 -singlefile "$1" "${2%.png}"', "sh", path, page]);
        else if (kind === "folder")
            none = "A folder. Enter opens it.";
    }
    Process {
        id: reader
        property string asked
        onStarted: asked = root.path
        stdout: StdioCollector {
            onStreamFinished: if (reader.asked === root.path && root.kind === "text") root.lines = text
        }
        onExited: code => {
            if (asked !== root.path)
                return;
            if (code === 0 && root.kind === "pdf")
                root.shown = "file://" + root.page + "?" + Date.now();
            else if (code === 3)
                root.none = "PDF pages show here once poppler is installed.";
            else if (code !== 0)
                root.none = "Nothing to taste in this one. Enter opens it.";
        }
    }

    Process {
        id: holders
        property string asked
        // the path's glob characters escaped for -lname; cd / so this scan is never counted inside a folder
        readonly property string script: "cd / && e=$(printf '%s' \"$1\" | sed 's/[][*?\\\\]/\\\\&/g') && find /proc/[0-9]*/fd /proc/[0-9]*/cwd -maxdepth 1 \\( -lname \"$e\" -o -lname \"$e/*\" \\) 2>/dev/null | cut -d/ -f3 | sort -u | while read -r p; do cat \"/proc/$p/comm\" 2>/dev/null; done | sort -u"
        onStarted: asked = root.path
        stdout: StdioCollector {
            onStreamFinished: if (holders.asked === root.path) root.users = text.trim().split("\n").filter(l => l).join(", ") || "-"
        }
    }

    // the sheet takes its own clicks, so the menu stays open
    MouseArea { anchors.fill: parent }

    Column {
        id: body

        x: 20
        y: 18
        width: root.width - 40
        spacing: 4

        Txt {
            width: parent.width
            display: true
            text: root.name
            font.pixelSize: Theme.size.title
            font.weight: Font.DemiBold
        }
        Txt {
            width: parent.width
            text: root.path.replace(/\/[^/]*\/?$/, "").replace(root.home, "~") || "~"
            color: Theme.c.inkSoft
            font.pixelSize: Theme.size.small
        }
        Txt {
            visible: root.users !== ""
            width: parent.width
            wrapMode: Text.WordWrap
            text: root.users === "-" ? "Not open in any of your programs" : "Open in " + root.users
            color: root.users === "-" ? Theme.c.inkFaint : Theme.c.ink
            font.pixelSize: Theme.size.small
        }
        Item { width: 1; height: 8 }

        Image {
            visible: root.kind === "image" || (root.kind === "pdf" && root.shown !== "")
            width: parent.width
            height: visible ? Math.min(300, implicitHeight * width / Math.max(1, implicitWidth)) : 0
            source: root.kind === "image" ? "file://" + root.path.split("/").map(encodeURIComponent).join("/") : root.shown
            sourceSize: Qt.size(640, 640)
            fillMode: Image.PreserveAspectFit
            horizontalAlignment: Image.AlignLeft
            asynchronous: true
            cache: false
        }
        // the first lines, cut off at the sheet's edge
        Txt {
            visible: root.lines !== ""
            width: parent.width
            clip: true
            text: root.lines
            textFormat: Text.PlainText
            elide: Text.ElideNone
            font.family: "CaskaydiaCove NFM"
            font.pixelSize: Theme.size.small
            color: Theme.c.ink
        }
        Txt {
            visible: root.none !== ""
            width: parent.width
            wrapMode: Text.WordWrap
            text: root.none
            color: Theme.c.inkSoft
        }
    }

    Txt {
        x: 20
        y: root.height - 30
        width: root.width - 40
        text: "Space puts the spoon down · Enter opens it"
        color: Theme.c.inkFaint
        font.pixelSize: Theme.size.small
    }
}
