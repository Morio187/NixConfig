import QtQuick
import QtQuick.Layouts
import Quickshell
import Quickshell.Io
import qs.theme
import qs.components

// Downloads: what is lying loose in ~/Downloads, by type, and one button that files it into subfolders
// (services/sortdl.py). Each sort is remembered and can be undone. It never sorts on its own.
// Below it, folders in the user's own folders untouched for long, each with why and its first names: ticked and
// confirmed they go to the trash, and the same undo list puts them back. Nothing goes on its own.
ColumnLayout {
    id: root

    signal back

    readonly property string dir: Quickshell.env("HOME") + "/Downloads"
    readonly property string journal: Quickshell.env("CREMA_DEV") ? Quickshell.statePath("downloads-sorted.json") : Quickshell.env("HOME") + "/.local/state/crema/downloads-sorted.json"
    readonly property string script: Quickshell.shellPath("services/sortdl.py")
    readonly property var icons: ({ Images: "image", Documents: "description", Archives: "folder_zip", Audio: "music_note", Video: "movie", Programs: "apps" })

    property var kinds: ({}) // { Images: 3, ... }
    readonly property int total: Object.values(kinds).reduce((a, b) => a + b, 0)
    property var batches: [] // the journal: [{ t, moves: [[from, to, inode]], trash? }], oldest first
    readonly property string home: Quickshell.env("HOME")
    property var unused: [] // [{ path, months, preview }] (sortdl.py stale)
    property var ticked: [] // their paths, ticked by the user
    property bool armed: false // the trash button tapped once: a second tap moves them

    spacing: Theme.gap

    function run(args: var): void {
        job.command = ["python3", script].concat(args);
        job.running = true;
    }
    function look(): void {
        planner.running = true;
        finder.running = true;
        journalFile.reload();
    }
    Component.onCompleted: look()

    Process {
        id: planner
        command: ["python3", root.script, "plan", root.dir]
        stdout: StdioCollector {
            onStreamFinished: {
                try {
                    root.kinds = JSON.parse(text);
                } catch (e) {
                    root.kinds = {};
                }
            }
        }
    }
    Process {
        id: finder
        command: ["python3", root.script, "stale", root.home]
        stdout: StdioCollector {
            onStreamFinished: {
                try {
                    root.unused = JSON.parse(text);
                } catch (e) {
                    root.unused = [];
                }
                root.ticked = root.ticked.filter(p => root.unused.some(u => u.path === p));
            }
        }
    }
    Process {
        id: job
        onExited: root.look()
    }
    FileView {
        id: journalFile
        path: root.journal
        printErrors: false
        onLoaded: {
            try {
                root.batches = JSON.parse(text());
            } catch (e) {
                root.batches = [];
            }
        }
        onLoadFailed: root.batches = []
    }

    PageHeader {
        title: "Downloads"
        onBack: root.back()
    }

    Column {
        Layout.fillWidth: true
        leftPadding: 6
        spacing: 0

        Txt {
            display: true
            text: root.total === 0 ? "Nothing loose" : root.total + (root.total === 1 ? " loose file" : " loose files")
            color: root.total === 0 ? Theme.c.inkSoft : Theme.c.ink
            font.pixelSize: Theme.size.large
            font.weight: Font.Medium
        }
        Txt {
            text: "in ~/Downloads · folders and unknown types stay where they are"
            width: parent.width - parent.leftPadding
            wrapMode: Text.WordWrap // a wide world face runs it past the panel otherwise
            color: Theme.c.inkSoft
            font.pixelSize: Theme.size.small
        }
    }

    ColumnLayout {
        Layout.fillWidth: true
        spacing: 0
        visible: root.total > 0

        Repeater {
            model: Object.keys(root.icons).filter(k => root.kinds[k])
            PageRow {
                id: kindRow
                required property string modelData
                tint: false
                cursorShape: Qt.ArrowCursor
                icon: root.icons[modelData] ?? "draft"
                title: modelData
                Txt {
                    anchors.verticalCenter: parent.verticalCenter
                    text: root.kinds[kindRow.modelData] ?? ""
                    font.weight: Font.Medium
                }
            }
        }
    }

    Tap {
        Layout.fillWidth: true
        implicitHeight: 52
        enabled: root.total > 0 && !job.running
        opacity: enabled ? 1 : 0.5
        onClicked: root.run(["sort", root.dir, root.journal])

        Rectangle {
            anchors.fill: parent
            z: -2
            radius: Theme.radius
            color: Theme.c.raised
        }
        Column {
            anchors.verticalCenter: parent.verticalCenter
            x: 14
            width: parent.width - 28
            spacing: 1

            Txt {
                width: parent.width
                text: job.running ? "Sorting…" : "Sort into folders"
                font.weight: Font.Medium
            }
            Txt {
                width: parent.width
                text: root.total > 0 ? "Each type into its own folder inside Downloads" : "Nothing to sort"
                color: Theme.c.inkSoft
                font.pixelSize: Theme.size.small
                elide: Text.ElideRight
            }
        }
    }

    Heading {
        visible: root.unused.length > 0
        text: "UNUSED FOR A LONG TIME"
    }
    ColumnLayout {
        Layout.fillWidth: true
        spacing: 0
        visible: root.unused.length > 0

        Repeater {
            model: root.unused
            PageRow {
                required property var modelData
                readonly property bool on: root.ticked.includes(modelData.path)
                icon: on ? "check_circle" : "radio_button_unchecked"
                current: on
                title: modelData.path.replace(root.home + "/", "~/")
                sub: `untouched for ${modelData.months} months · ` + (modelData.preview.length ? modelData.preview.join(", ") + "…" : "empty")
                enabled: !job.running
                onClicked: {
                    root.armed = false;
                    root.ticked = on ? root.ticked.filter(p => p !== modelData.path) : root.ticked.concat([modelData.path]);
                }
            }
        }
    }
    Tap {
        Layout.fillWidth: true
        implicitHeight: 52
        visible: root.unused.length > 0
        enabled: root.ticked.length > 0 && !job.running
        opacity: enabled ? 1 : 0.5
        onClicked: {
            if (!root.armed) {
                root.armed = true;
                return;
            }
            root.armed = false;
            root.run(["trash", root.home, root.journal].concat(root.ticked));
            root.ticked = [];
        }

        Rectangle {
            anchors.fill: parent
            z: -2
            radius: Theme.radius
            color: root.armed ? Theme.c.accent : Theme.c.raised
        }
        Column {
            anchors.verticalCenter: parent.verticalCenter
            x: 14
            width: parent.width - 28
            spacing: 1

            Txt {
                width: parent.width
                readonly property int n: root.ticked.length
                text: root.armed ? `Tap again to move ${n} to the trash` : n === 0 ? "Tick what can go" : `Move ${n} to the trash`
                color: root.armed ? Theme.c.accentInk : Theme.c.ink
                font.weight: Font.Medium
            }
            Txt {
                width: parent.width
                text: "Never on its own · Put back below brings them home"
                color: root.armed ? Theme.c.accentInk : Theme.c.inkSoft
                font.pixelSize: Theme.size.small
                elide: Text.ElideRight
            }
        }
    }

    // Past sorts, newest first; each one goes back on its own.
    Heading {
        visible: root.batches.length > 0
        text: "UNDO"
    }
    ColumnLayout {
        Layout.fillWidth: true
        spacing: 0
        visible: root.batches.length > 0

        Repeater {
            model: root.batches.map((b, i) => ({ i, t: b.t, n: b.moves.length, trash: !!b.trash })).reverse()
            PageRow {
                required property var modelData
                icon: "undo"
                title: Qt.formatDateTime(new Date(modelData.t * 1000), "d MMM, HH:mm")
                sub: modelData.n + (modelData.trash ? (modelData.n === 1 ? " folder to the trash" : " folders to the trash") : modelData.n === 1 ? " file sorted" : " files sorted")
                enabled: !job.running
                onClicked: root.run(["undo", root.journal, String(modelData.i)])
                Txt {
                    anchors.verticalCenter: parent.verticalCenter
                    text: "Put back"
                    color: Theme.c.accent
                    font.weight: Font.Medium
                }
            }
        }
    }
}
