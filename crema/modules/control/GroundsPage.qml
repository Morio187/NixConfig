import QtQuick
import QtQuick.Layouts
import Quickshell.Io
import qs.theme
import qs.components

// Grounds: what the Nix store weighs and how many old generations sit in the knock box.
// Knocking out asks once more, then opens a terminal for sudo; the page weighs again when it closes.
ColumnLayout {
    id: root

    signal back
    property bool embedded: false // shown in Settings: no way back, and room for a longer list

    readonly property int keepDays: 14

    property real store: -1 // bytes; -1 while weighing
    property real diskPct: -1
    property var gens: [] // [{ n, t }] system generations, oldest first
    property int current: 0
    property int homeGens: 0
    property bool armed: false

    readonly property int old: gens.filter(g => g.n !== current && g.t < Date.now() / 1000 - keepDays * 86400).length

    spacing: Theme.gap

    function weigh(): void {
        store = -1;
        sizer.running = true;
        lister.running = true;
    }
    Component.onCompleted: weigh()

    function gb(b: real): string {
        return (b / 1e9).toFixed(b < 1e10 ? 2 : 1) + " GB";
    }

    // every path's size added up: seconds, where du over the store takes most of a minute
    Process {
        id: sizer
        command: ["sh", "-c", "nice nix path-info --all -s 2>/dev/null | awk '{s+=$NF} END {printf \"%.0f\\n\", s}'; df --output=pcent /nix | tail -1"]
        stdout: StdioCollector {
            onStreamFinished: {
                const [s, p] = text.trim().split("\n");
                root.store = Number(s) || 0;
                root.diskPct = parseInt(p);
            }
        }
    }
    Process {
        id: lister
        command: ["sh", "-c", "cd /nix/var/nix/profiles && stat -c '%Y %n' system-*-link && echo current $(readlink system) && echo home $(ls -d ~/.local/state/nix/profiles/home-manager-*-link 2>/dev/null | wc -l)"]
        stdout: StdioCollector {
            onStreamFinished: {
                const gens = [];
                for (const l of text.trim().split("\n")) {
                    const [a, b] = l.split(" ");
                    if (a === "current")
                        root.current = parseInt(b.match(/\d+/)?.[0] ?? "0");
                    else if (a === "home")
                        root.homeGens = parseInt(b);
                    else
                        gens.push({ t: Number(a), n: parseInt(b.match(/\d+/)?.[0] ?? "0") });
                }
                root.gens = gens.sort((x, y) => x.n - y.n);
            }
        }
    }
    Process {
        id: knock
        command: ["foot", "-a", "crema-grounds", "bash", "-c", `sudo nix-collect-garbage --delete-older-than ${root.keepDays}d; echo; read -r -p "Done. Press Enter to close. " _`]
        onExited: root.weigh()
    }
    Timer {
        id: disarm
        interval: 3000
        onTriggered: root.armed = false
    }

    PageHeader {
        title: Theme.world.props ? "Storage" : "Grounds" // a theme world drops the café words
        onBack: root.back()
        backable: !root.embedded
    }

    // the weight, large, like the number on a scale
    Column {
        Layout.fillWidth: true
        leftPadding: 6
        spacing: 0

        Txt {
            display: true
            text: root.store < 0 ? "Weighing…" : root.gb(root.store)
            color: root.store < 0 ? Theme.c.inkFaint : Theme.c.ink
            font.pixelSize: Theme.size.large
            font.weight: Font.Medium
        }
        Txt {
            text: "in the Nix store" + (root.diskPct >= 0 ? ` · disk ${root.diskPct}% full` : "")
            color: root.diskPct >= 90 ? Theme.c.cherry : Theme.c.inkSoft
            font.pixelSize: Theme.size.small
        }
    }

    ColumnLayout {
        Layout.fillWidth: true
        spacing: 0

        PageRow {
            tint: false
            cursorShape: Qt.ArrowCursor
            icon: "history"
            title: "System generations"
            sub: root.gens.length === 0 ? "" : "Oldest from " + Qt.formatDate(new Date(root.gens[0].t * 1000), "d MMM") + " · running " + root.current
            Txt {
                anchors.verticalCenter: parent.verticalCenter
                display: true
                text: root.gens.length
                font.weight: Font.Medium
            }
        }
        PageRow {
            tint: false
            cursorShape: Qt.ArrowCursor
            icon: "home"
            title: "Home generations"
            Txt {
                anchors.verticalCenter: parent.verticalCenter
                display: true
                text: root.homeGens
                font.weight: Font.Medium
            }
        }
    }

    // knock it out: the first tap asks, the second opens the terminal
    Tap {
        Layout.fillWidth: true
        implicitHeight: 52
        enabled: !knock.running
        onClicked: {
            if (root.armed) {
                root.armed = false;
                knock.running = true;
            } else {
                root.armed = true;
                disarm.restart();
            }
        }

        Rectangle {
            anchors.fill: parent
            z: -2
            radius: Theme.radius
            color: root.armed ? Theme.c.cherry : Theme.c.raised
            Behavior on color { CAnim {} }
        }
        Column {
            anchors.verticalCenter: parent.verticalCenter
            x: 14
            width: parent.width - 28
            spacing: 1

            Txt {
                width: parent.width
                text: knock.running ? (Theme.world.props ? "Cleaning up in the terminal…" : "Knocking out in the terminal…") : root.armed ? "Tap again to open a terminal for sudo" : Theme.world.props ? "Clean up old generations" : "Knock out old grounds"
                color: root.armed ? Theme.c.accentInk : Theme.c.ink
                font.weight: Font.Medium
            }
            Txt {
                width: parent.width
                text: (root.old > 0 ? `Removes ${root.old} generation${root.old > 1 ? "s" : ""} older than ${root.keepDays} days` : `Keeps everything from the last ${root.keepDays} days`) + ", then unused store paths"
                color: root.armed ? Theme.c.accentInk : Theme.c.inkSoft
                font.pixelSize: Theme.size.small
            }
        }
    }
}
