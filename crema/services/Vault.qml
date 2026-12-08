pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import "Vault.js" as V

// The encrypted save: every save file of the state folder sealed into one file in the shell's own folder
// (crema/save.enc, so it goes to git with the config). The key is ~/.config/crema/save.key, made once and
// never in the repo: without it the save cannot be opened. Each service names its file through kept(), which
// first puts it back from save.enc when it is gone or (JSON) would not read; while the shell runs the files
// are sealed again at most a minute after one of them changes.
Singleton {
    id: root

    readonly property var names: ["club.json", "wardrobe.json", "badges.json", "prefs.json", "receipt.json", "regulars.json", "notes.json", "tables.json", "loyalty", "napkin.txt", "counter.json"]
    readonly property string keyPath: (Quickshell.env("XDG_CONFIG_HOME") || Quickshell.env("HOME") + "/.config") + "/crema/save.key"
    readonly property var box: ({ saved: null, gone: {} }) // saved: { name: text } from save.enc, read on first use
    property bool locked: false // save.enc is there but the key does not open it: never written over
    property bool keyTried: false // the key is made once per launch at most
    property string last: "" // what was sealed last, so an unchanged save is not sealed again

    function key(): var {
        const k = V.fromB64(keyFile.text().trim());
        return k.length === 32 ? k : null;
    }
    function read(): void {
        if (box.saved)
            return;
        box.saved = {};
        const t = encFile.text();
        if (!t)
            return;
        try {
            box.saved = JSON.parse(V.open(t, key() ?? new Uint8Array(32))).files;
        } catch (e) {
            locked = true;
            Qt.callLater(() => Notifs.fake("The encrypted save would not open", "crema/save.enc needs the save.key it was made with, in ~/.config/crema. Until it is back the save is kept as it is.", "crema", null));
        }
    }
    function good(name: string, t: string): bool {
        if (!name.endsWith(".json"))
            return true;
        try {
            JSON.parse(t);
            return true;
        } catch (e) {
            return false;
        }
    }
    // the state path of a save file; naming it through here makes sure the vault has put it back first
    function kept(name: string): string {
        return Quickshell.statePath(name);
    }
    // put back each save file that is gone or (JSON) would not read, before any service reads it
    Component.onCompleted: {
        read();
        names.forEach((name, i) => {
            const v = views.objectAt(i), saved = box.saved[name];
            if (!v || !saved || !(box.gone[name] || !good(name, v.text())))
                return;
            if (!box.gone[name]) { // there but would not read: kept beside it, for a look later
                spare.path = Quickshell.statePath(`${name}.broken`);
                spare.setText(v.text());
            }
            v.setText(saved);
            box.gone[name] = false;
            console.info(`crema: ${name} came back from save.enc`);
        });
    }
    function seal(): void {
        read();
        if (locked)
            return;
        if (!key()) { // the first time: a key of 32 random bytes, for the user's eyes only
            if (!keyTried) {
                keyTried = true;
                makeKey.running = true;
            }
            return;
        }
        const files = Object.assign({}, box.saved); // one gone from the folder stays as it was sealed
        for (let i = 0; i < views.count; i++) {
            const t = views.objectAt(i).text();
            if (t && good(names[i], t))
                files[names[i]] = t;
        }
        const plain = JSON.stringify({ v: 1, files });
        if (plain === last)
            return;
        // the nonce: the time and chance; it only has to differ each time, and the time alone already does
        const nonce = new Uint8Array(12), now = Date.now();
        for (let i = 0; i < 6; i++)
            nonce[i] = Math.floor(now / Math.pow(256, i)) & 0xff;
        for (let i = 6; i < 12; i++)
            nonce[i] = Math.floor(Math.random() * 256);
        encFile.setText(V.seal(plain, key(), nonce));
        box.saved = files;
        last = plain;
    }

    Instantiator {
        id: views
        model: root.names
        FileView {
            required property string modelData
            path: Quickshell.statePath(modelData)
            printErrors: false
            blockLoading: true // kept() looks at them before the services read them
            blockWrites: true
            watchChanges: true
            onFileChanged: reload()
            onLoadFailed: root.box.gone[modelData] = true
            onLoaded: {
                root.box.gone[modelData] = false;
                if (!soon.running)
                    soon.start();
            }
        }
    }
    Timer {
        id: soon
        interval: 60000 // a wait, not a restart on each change: the wardrobe writes every minute
        onTriggered: root.seal()
    }
    FileView {
        id: keyFile
        path: root.keyPath
        printErrors: false
        blockLoading: true
    }
    FileView {
        id: encFile
        path: Quickshell.shellPath("save.enc")
        printErrors: false
        blockLoading: true
        atomicWrites: true
    }
    FileView {
        id: spare
        printErrors: false
        blockWrites: true
    }
    Process {
        id: makeKey
        command: ["sh", "-c", 'umask 077 && mkdir -p "$(dirname "$1")" && { [ -s "$1" ] || head -c 32 /dev/urandom | base64 > "$1"; }', "sh", root.keyPath]
        onExited: {
            keyFile.reload();
            root.seal();
        }
    }
}
