pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import "Send.js" as S

// Text and links to and from the phone's crema, inside the sealed sync state (Send.js). Off until turned on in the Back
// office. Only a click sends; what comes in is a ticket, copied or opened only from its buttons.
Singleton {
    id: root

    readonly property bool on: Prefs.sendText

    property bool loaded: false // nothing is written before the file was read: that would wipe what waits in it
    property bool there: false

    onOnChanged: settle()
    function settle(): void {
        if (!loaded)
            return;
        if (on) {
            if (!there) // until then the sync has no file to fill
                file.writeAdapter();
            there = true;
            take();
        } else if (a.fromLaptop.length > 0) { // what the phone has not taken yet is taken back
            a.fromLaptop = [];
            file.writeAdapter();
        }
    }
    function sendClipboard(): void {
        clip.running = true;
    }
    function send(text: string): void {
        if (!on || !loaded)
            return;
        const l = S.add(a.fromLaptop, a.gotPhone, text, Date.now());
        if (Array.isArray(l)) {
            a.fromLaptop = l;
            file.writeAdapter();
        }
        Notifs.fake(Array.isArray(l) ? "On its way to the phone" : "Not sent", ({ empty: "There is no text to send on the clipboard.", long: `The text is longer than ${S.LONGEST} characters.`,
                full: `${S.MOST} texts are waiting already. The phone takes them when its home screen next shows.` })[l] ?? "The phone takes it when its home screen next shows.", "Phone");
    }
    function take(): void {
        const news = S.waiting(a.fromPhone, a.gotLaptop), left = S.waiting(a.fromLaptop, a.gotPhone);
        for (const x of news) {
            const url = S.link(x.text);
            Notifs.fake("From the phone", S.plain(x.text), "Phone", { lasting: true, actions: [{ identifier: "copy", text: "Copy", invoke: () => Quickshell.execDetached(["wl-copy", "--", x.text]) }]
                    .concat(url ? [{ identifier: "open", text: "Open link", invoke: () => Qt.openUrlExternally(url) }] : []) });
        }
        if (news.length === 0 && left.length === a.fromLaptop.length)
            return;
        if (news.length > 0)
            a.gotLaptop = news[news.length - 1].t;
        a.fromLaptop = left;
        file.writeAdapter();
    }

    Process {
        id: clip
        // a clip its app marked as a password stays here
        command: ["sh", "-c", 'wl-paste --list-types 2>/dev/null | grep -qi passwordManagerHint || wl-paste --no-newline --type text 2>/dev/null']
        stdout: StdioCollector {
            onStreamFinished: root.send(text)
        }
    }
    FileView {
        id: file
        path: Quickshell.statePath("send.json")
        printErrors: false
        blockLoading: true
        watchChanges: true // crema sync writes the phone's texts in here
        onFileChanged: reload()
        onLoaded: {
            root.loaded = root.there = true;
            root.settle();
        }
        onLoadFailed: { // no file yet
            root.loaded = true;
            root.settle();
        }
        adapter: JsonAdapter {
            id: a
            property var fromLaptop: []
            property var fromPhone: []
            property real gotLaptop: 0
            property real gotPhone: 0
        }
    }
}
