pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io

// The house blend: a chat with a small model that runs on this laptop (ollama on 127.0.0.1:11434).
// Nothing leaves the machine. The Copilot key opens it. The chat stays while the shell runs, until New chat.
Singleton {
    id: root

    readonly property string model: "llama3.2:3b"
    property var log: []      // [{ role: "user" | "assistant", content }], sent to ollama as it is
    property bool busy: false
    property string stage: "" // "", "ready", "missing" (model not pulled), "off" (ollama not answering)

    function check(): void {
        tags.running = true;
    }
    function ask(q: string): void {
        q = q.trim();
        if (!q || busy || stage !== "ready")
            return;
        log = log.concat([{ role: "user", content: q }]);
        busy = true;
        chat.command = ["curl", "-s", "--max-time", "300", "http://127.0.0.1:11434/api/chat", "-d",
            JSON.stringify({ model: root.model, stream: false, messages: root.log })];
        chat.running = true;
    }
    function clear(): void {
        chat.running = false;
        log = [];
        busy = false;
    }

    Process {
        id: tags
        command: ["curl", "-s", "--max-time", "3", "http://127.0.0.1:11434/api/tags"]
        stdout: StdioCollector {
            onStreamFinished: {
                let r = null;
                try {
                    r = JSON.parse(text);
                } catch (e) {}
                root.stage = !r ? "off" : (r.models ?? []).some(m => m.name === root.model) ? "ready" : "missing";
            }
        }
    }
    Process {
        id: chat
        stdout: StdioCollector {
            onStreamFinished: {
                if (!root.busy) // New chat while it was answering
                    return;
                let r = null;
                try {
                    r = JSON.parse(text);
                } catch (e) {}
                const a = r?.message?.content?.trim();
                root.log = root.log.concat([{ role: "assistant", content: a || "No answer came back" + (r?.error ? ": " + r.error : ". Is ollama running?") }]);
                root.busy = false;
            }
        }
    }
}
