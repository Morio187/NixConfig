pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Hyprland
import Quickshell.Wayland
import qs.services as Svc // bare State would be QtQuick's State type
import "ScreenTime.js" as ST

// Screen time: how long each app had the focus, per day, in ~/.local/state/crema/screentime.json, kept 30 days
// and never sent anywhere. Only the app's class is kept, never a window title. The clock stops while the screen
// is locked, after 5 minutes without input (those 5 are taken back) and across a suspend.
Singleton {
    id: root

    readonly property string file: Quickshell.env("CREMA_DEV") ? Quickshell.statePath("screentime.json") : Quickshell.env("HOME") + "/.local/state/crema/screentime.json"
    property var days: ({})
    property string app: ToplevelManager.activeToplevel?.appId ?? "" // the focused app's class
    property bool loaded: false
    readonly property bool counting: loaded && Svc.Prefs.screenTime && app !== "" && !Svc.State.locked && !idle.isIdle
    property bool was: false // counting, as of the last count()
    property real since: 0

    // Count the time since the last call for the app that had the focus, then start again from now.
    function count(): void {
        const now = Date.now();
        const secs = (now - since) / 1000;
        if (was && secs > 0 && secs <= 75) { // the tick runs each minute: more means the laptop slept
            ST.add(days, new Date(now), app, secs);
            daysChanged();
        }
        since = now;
        was = counting;
    }
    function save(): void {
        if (!loaded)
            return; // a write before the read would wipe the file
        ST.prune(days, new Date(), 30);
        store.setText(JSON.stringify(days));
    }

    onCountingChanged: {
        count();
        if (!counting)
            save();
    }

    Connections {
        target: Hyprland
        function onRawEvent(ev: HyprlandEvent): void {
            if (ev.name !== "activewindow")
                return;
            root.count(); // the old app's time first
            root.app = ev.data.split(",")[0];
        }
    }

    IdleMonitor {
        id: idle
        timeout: 300
        respectInhibitors: true // a playing video holds it off: watching counts
        onIsIdleChanged: if (isIdle && root.app) {
            ST.add(root.days, new Date(), root.app, -timeout);
            root.daysChanged();
        }
    }

    Timer {
        interval: 60000
        repeat: true
        running: root.counting
        onTriggered: { // saved each minute: a reload or a crash loses less than one
            root.count();
            root.save();
        }
    }

    FileView {
        id: store
        path: root.file
        printErrors: false
        onLoaded: {
            try {
                root.days = ST.clean(JSON.parse(text()));
            } catch (e) { // unreadable: kept aside as screentime.json.broken before the next save writes over it
                if (text().trim())
                    Quickshell.execDetached(["cp", "-f", root.file, root.file + ".broken"]);
                root.days = {};
            }
            root.loaded = true;
        }
        onLoadFailed: root.loaded = true // no file yet
    }
}
