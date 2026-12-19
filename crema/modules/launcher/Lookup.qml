import QtQuick
import Quickshell
import Quickshell.Io

// A launcher search too slow to run on every key (a local model): it waits for typing to pause, runs `script`
// with the term as its last argument, and hands the output lines to `rows`. Exit 3, or 127 for a missing tool,
// means the model is not on this machine yet; the launcher then says so instead of searching.
Scope {
    id: root

    required property string script
    property var args: [] // before the term
    property var rows: lines => []
    property int pause: 450

    property var hits: []
    property bool missing: false
    property string asked: ""
    readonly property bool busy: wait.running || proc.running

    function ask(term: string): void {
        asked = term.trim();
        hits = [];
        proc.running = false;
        if (asked)
            wait.restart();
        else
            wait.stop();
    }

    Timer {
        id: wait
        interval: root.pause
        onTriggered: proc.exec(["sh", "-c", root.script, "sh", ...root.args, root.asked])
    }
    Process {
        id: proc
        property string asked
        onStarted: asked = root.asked
        stdout: StdioCollector {
            onStreamFinished: if (proc.asked === root.asked) root.hits = root.rows(text.split("\n").filter(l => l.trim()))
        }
        onExited: code => root.missing = code === 3 || code === 127
    }
}
