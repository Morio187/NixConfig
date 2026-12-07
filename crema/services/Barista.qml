pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import qs.services as Svc // bare State would be QtQuick's State type

// Ask the barista: a chat with Claude through the Claude Code CLI (`claude -p`), one conversation kept until cleared.
// Tools and user settings are off, so it only talks: nothing runs on this machine and no hooks or plugins load.
// Explain this: the selected text (the primary selection) goes in on its own, and the answer prints as a ticket;
// the chat is left alone unless the ticket's Ask more carries the explanation over into it.
// Regulars' notes: every answered chat is kept on disk (the last 20) and can be reopened, resuming claude's session.
// Remix: the selected text comes back rewritten (Fix, Shorter, Friendlier, DE ↔ EN, picked on a ticket's stubs),
// goes to the clipboard and prints on a ticket.
Singleton {
    id: root

    property var log: []         // [{ you: bool, text }]
    property bool busy: false
    property string session: ""  // claude's session id, resumed for each follow-up
    property bool explaining: false
    readonly property var notes: n.chats // [{ session, title, when, log }], newest first
    property string photo: "" // show the barista: a dragged area that goes along with the next question

    // The sheet steps aside while the area is dragged, then comes back with the picture pinned above the input.
    function show(): void {
        Svc.State.close();
        Capture.glance();
    }
    Connections {
        target: Capture
        function onGlanced(file: string): void {
            root.photo = file;
            Svc.State.open = "barista";
        }
    }

    // With a photo the question goes in as stream-json (an image block and the text), and jq keeps only the result line,
    // which has the same shape as --output-format json.
    // `system` replaces the sidebar's own brief, "be brief" instructions where they would get in the way.
    function claude(q: string, resume: string, photo: string, system: string): var {
        const flags = ["--tools", "", "--setting-sources", "", "--strict-mcp-config",
            "--append-system-prompt", system || "You are answering inside a small desktop sidebar on NixOS with Hyprland. Be brief: a few sentences or a short list. Markdown renders."]
            .concat(resume ? ["--resume", resume] : []);
        if (!photo)
            return ["claude", "-p", "--output-format", "json"].concat(flags, ["--", q]); // after --, a question starting with "-" is not read as a flag
        return ["sh", "-c", 'f=$1 q=$2; shift 2; base64 -w0 "$f" | jq -Rc --arg q "$q" \'{type: "user", message: {role: "user", content: [{type: "image", source: {type: "base64", media_type: "image/png", data: .}}, {type: "text", text: $q}]}}\' | claude -p --input-format stream-json --output-format stream-json --verbose "$@" | jq -c \'select(.type == "result")\'', "sh", photo, q].concat(flags);
    }
    function parse(text: string): var {
        let r = null;
        try {
            r = JSON.parse(text);
        } catch (e) {}
        const ok = !!(r && !r.is_error && r.result);
        return { ok, session: r?.session_id ?? "", text: ok ? r.result.trim() : r?.result ? "The barista could not answer: " + r.result : "The barista could not answer. Is `claude` signed in? Run it once in a terminal." };
    }

    function ask(q: string): void {
        q = q.trim();
        if (!q || busy)
            return;
        log = log.concat([{ you: true, text: q, photo }]);
        busy = true;
        chat.command = claude(q, session, photo, "");
        photo = "";
        chat.running = true;
    }
    function keep(): void {
        if (!session)
            return;
        const title = (log.find(m => m.you)?.text ?? "").split("\n")[0];
        n.chats = [{ session, title, when: Date.now(), log }].concat(n.chats.filter(c => c.session !== session)).slice(0, 20);
        Qt.callLater(noteFile.writeAdapter);
    }
    function reopen(c: var): void {
        clear();
        log = c.log;
        session = c.session;
    }
    function clear(): void {
        chat.running = false;
        log = [];
        session = "";
        photo = "";
        busy = false;
    }
    function explain(): void {
        if (explaining)
            Notifs.fake("Still reading", "The last selection is still being explained.", "Barista");
        else
            selection.running = true;
    }

    Process {
        id: selection
        command: ["wl-paste", "--primary", "--no-newline"]
        stdout: StdioCollector {
            onStreamFinished: {
                const t = text.trim();
                if (!t) {
                    Notifs.fake("Nothing selected", "Select an error message, then press Super+Shift+A.", "Barista");
                    return;
                }
                root.explaining = true;
                Notifs.fake("Reading it", t.length > 120 ? t.slice(0, 120) + "…" : t, "Barista");
                oneShot.question = "Explain this in at most three sentences: what it means and the likely fix.\n\n" + t.slice(0, 4000);
                oneShot.command = root.claude(oneShot.question, "", "", "");
                oneShot.running = true;
            }
        }
    }

    // ---- Remix ----
    property bool remixing: false
    readonly property var remixes: [
        { identifier: "fix", text: "Fix", ask: "Fix the spelling, grammar and punctuation. Change nothing else, and keep its language." },
        { identifier: "shorter", text: "Shorter", ask: "Make it shorter. Keep the meaning, the tone and the language." },
        { identifier: "friendlier", text: "Friendlier", ask: "Make it friendlier and warmer, about as long. Keep its language." },
        { identifier: "translate", text: "DE ↔ EN", ask: "Translate it: German into English, anything else into German. Keep the tone." }
    ]
    function remix(): void {
        if (remixing)
            Notifs.fake("Still remixing", "The last selection is still being rewritten.", "Barista");
        else
            remixSel.running = true;
    }
    function rewrite(how: var, t: string): void {
        if (remixing)
            return Notifs.fake("Still remixing", "The last selection is still being rewritten.", "Barista");
        remixing = true;
        rewriter.how = how.text;
        rewriter.command = claude(how.ask + "\n\n" + t.slice(0, 8000), "", "",
            "You rewrite text the user selected on their desktop. Reply with only the rewritten text: no quotes, no preface, no notes, no Markdown. Keep its line breaks.");
        rewriter.running = true;
    }
    Process {
        id: remixSel
        command: ["wl-paste", "--primary", "--no-newline"]
        stdout: StdioCollector {
            onStreamFinished: {
                const t = text.trim();
                if (!t)
                    return Notifs.fake("Nothing selected", "Select some text, then press Super+Shift+R.", "Barista");
                Notifs.fake("Remix", t.length > 120 ? t.slice(0, 120) + "…" : t, "Barista", {
                    actions: root.remixes.map(r => ({ identifier: r.identifier, text: r.text, invoke: () => root.rewrite(r, t) }))
                });
            }
        }
    }
    Process {
        id: rewriter
        property string how
        workingDirectory: Quickshell.env("HOME")
        stdout: StdioCollector {
            onStreamFinished: {
                root.remixing = false;
                const a = root.parse(text);
                if (!a.ok)
                    return Notifs.fake("Could not remix", a.text, "Barista");
                Quickshell.execDetached(["wl-copy", "--", a.text]);
                Notifs.fake(`${rewriter.how} · copied`, a.text, "Barista");
            }
        }
    }

    Process {
        id: oneShot
        property string question
        workingDirectory: Quickshell.env("HOME")
        stdout: StdioCollector {
            onStreamFinished: {
                root.explaining = false;
                const a = root.parse(text);
                const q = oneShot.question;
                Notifs.fake(a.ok ? "Explained" : "Could not explain", a.text.replace(/[`*]/g, ""), "Barista", a.ok ? {
                    actions: [{ identifier: "more", text: "Ask more", invoke: () => {
                        root.clear();
                        root.log = [{ you: true, text: q }, { you: false, text: a.text }];
                        root.session = a.session;
                        Svc.State.open = "barista";
                    } }]
                } : {});
            }
        }
    }

    Process {
        id: chat
        workingDirectory: Quickshell.env("HOME")
        stdout: StdioCollector {
            onStreamFinished: {
                if (!root.busy) // New chat while it was answering
                    return;
                const a = root.parse(text);
                if (a.session)
                    root.session = a.session;
                root.log = root.log.concat([{ you: false, text: a.text }]);
                root.busy = false;
                if (a.ok)
                    root.keep();
            }
        }
    }


    FileView {
        id: noteFile
        path: Vault.kept("notes.json")
        printErrors: false // no notes before the first answer
        blockLoading: true
        adapter: JsonAdapter {
            id: n
            property var chats: []
        }
    }
}
