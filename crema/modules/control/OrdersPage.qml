import QtQuick
import QtQuick.Layouts
import Quickshell
import Quickshell.Io
import qs.theme
import qs.components
import qs.services as Svc

// Orders: your programs, busiest first, each with what it takes from the processor and the memory.
// Helpers of one program (a browser's tabs) count as one order. End asks once more, then stops all
// of the program's processes; the parts the session stands on have no End.
ColumnLayout {
    id: root

    signal back

    property var orders: []
    property string armed: "" // the order whose End was tapped once

    readonly property var kept: /^(quickshell|qs|Hyprland|systemd|dbus.*|pipewire.*|wireplumber|Xwayland|xdg-desktop-portal.*|crema.*)$/
    readonly property var runners: ["python", "python3", "node", "bun", "sh", "bash", "perl", "ruby", "java"]

    spacing: Theme.gap

    // the program's name: its own file, not the interpreter running it, without NixOS's wrapper marks
    function program(cmd: var): string {
        let base = cmd[0].split("/").pop();
        if (runners.includes(base.replace(/[\d.]+$/, ""))) {
            const script = cmd.slice(1).find(a => !a.startsWith("-"));
            if (script)
                base = script.split("/").pop();
        }
        return base.replace(/^\./, "").replace(/-wrapped_?$/, "").replace(/:$/, "");
    }
    // top prints kilobytes, or a number with its own unit when that would not fit
    function kib(v: string): real {
        const m = v.match(/^([\d.]+)([kmgt]?)$/);
        return m ? Number(m[1]) * ({ "": 1, k: 1, m: 1024, g: 1048576, t: 1073741824 })[m[2]] : 0;
    }
    function size(k: real): string {
        return k >= 1048576 ? (k / 1048576).toFixed(1) + " GB" : Math.round(k / 1024) + " MB";
    }

    Timer {
        running: Svc.State.open === "control"
        interval: 2000
        repeat: true
        triggeredOnStart: true
        onTriggered: if (!top.running) top.running = true
    }
    Timer {
        id: disarm
        interval: 3000
        onTriggered: root.armed = ""
    }

    // two frames half a second apart: the second shows what each process uses now, not on average
    Process {
        id: top
        command: ["sh", "-c", "LC_ALL=C top -b -n 2 -d 0.5 -u \"$USER\" -o %CPU -e k -c -w 512 | awk '/^ *PID +USER/{f++; next} f==2'"]
        stdout: StdioCollector {
            onStreamFinished: {
                const by = {};
                for (const l of text.split("\n")) {
                    const f = l.trim().split(/\s+/);
                    if (f.length < 12 || f[11] === "top")
                        continue;
                    const name = root.program(f.slice(11));
                    const o = by[name] ?? (by[name] = { name, pids: [], cpu: 0, mem: 0 });
                    o.pids.push(f[0]);
                    o.cpu += Number(f[8]);
                    o.mem += root.kib(f[5]);
                }
                root.orders = Object.values(by).filter(o => o.cpu >= 0.5 || o.mem >= 102400)
                    .sort((a, b) => b.cpu - a.cpu || b.mem - a.mem).slice(0, 8);
            }
        }
    }

    PageHeader {
        title: Theme.world.props ? "Programs" : "Orders" // a theme world drops the café words
        onBack: root.back()
    }

    Txt {
        Layout.fillWidth: true
        visible: root.orders.length === 0
        leftPadding: 6
        text: Theme.world.props ? "Reading the programs…" : "Reading the orders…"
        color: Theme.c.inkSoft
    }

    ColumnLayout {
        Layout.fillWidth: true
        spacing: 0

        Repeater {
            model: ScriptModel {
                values: root.orders
                objectProp: "name"
            }

            PageRow {
                id: row

                required property var modelData
                readonly property bool kept: root.kept.test(modelData.name)

                tint: false
                cursorShape: Qt.ArrowCursor
                title: modelData.name
                sub: (modelData.pids.length > 1 ? modelData.pids.length + " processes · " : "") + root.size(modelData.mem)

                Txt {
                    anchors.verticalCenter: parent.verticalCenter
                    display: true
                    text: Math.round(row.modelData.cpu) + "%"
                    color: row.modelData.cpu >= 90 ? Theme.c.cherry : Theme.c.ink
                    font.weight: Font.Medium
                }
                Tap {
                    readonly property bool asking: root.armed === row.modelData.name

                    anchors.verticalCenter: parent.verticalCenter
                    visible: !row.kept
                    width: 48
                    height: 26
                    radius: Theme.r(13)
                    onClicked: {
                        if (asking) {
                            Quickshell.execDetached(["kill", "-TERM", ...row.modelData.pids]);
                            root.armed = "";
                        } else {
                            root.armed = row.modelData.name;
                            disarm.restart();
                        }
                    }
                    Txt {
                        id: endText
                        anchors.centerIn: parent
                        text: parent.asking ? "End?" : "End"
                        color: parent.asking ? Theme.c.cherry : Theme.c.inkSoft
                        font.weight: parent.asking ? Font.DemiBold : Font.Normal
                    }
                }
                // the same width as End, so the percentages line up
                Item {
                    visible: row.kept
                    width: 48
                    height: 26
                }
            }
        }
    }

    Txt {
        Layout.fillWidth: true
        leftPadding: 6
        text: "Busiest first. End asks once more before it stops a program."
        color: Theme.c.inkFaint
        font.pixelSize: Theme.size.small
        wrapMode: Text.WordWrap
    }
}
