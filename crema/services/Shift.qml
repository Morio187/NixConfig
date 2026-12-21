pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Hyprland
import qs.services as Svc // bare State would be QtQuick's State type

// The shop's day: when the machine was switched on (the time card) and when the system was last
// rebuilt (the roast date: the system profile link changes on every switch). Also the day's receipt,
// Sunday's weekly receipt, and the monthly descale ticket.
Singleton {
    id: root

    property real bootTime: 0  // ms since the epoch
    property real roastTime: 0 // ms since the epoch; 0 until read
    readonly property int roastDays: roastTime > 0 ? Math.round((new Date(Time.now).setHours(0, 0, 0, 0) - new Date(roastTime).setHours(0, 0, 0, 0)) / 86400000) : -1 // calendar days, also across a clock change
    readonly property bool stale: roastDays > 14
    readonly property string roastText: roastDays < 0 ? "" : roastDays === 0 ? "Roasted today" : roastDays === 1 ? "Roasted yesterday" : `Roasted ${roastDays} days ago`
    readonly property string shiftText: "On shift " + span(bootTime > 0 ? Math.floor((Time.now - bootTime) / 60000) : 0)

    function span(min: int): string {
        return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`;
    }
    // Fresh beans: update nixpkgs in the flake and rebuild, in a terminal (sudo asks there).
    function freshBeans(): void {
        Quickshell.execDetached(["foot", "-T", "Fresh beans", "sh", "-c",
            'cd "$1" && nix flake update nixpkgs nixpkgs-unstable && sudo nixos-rebuild switch --flake .#lk; echo; read -p "Press Enter to close. " _', "sh", Quickshell.env("HOME") + "/NixConfig"]);
    }

    // The day's receipt: minutes with the screen unlocked today, and the apps that had focus, sampled each minute.
    // shortcut: an unlocked screen left alone counts too; read the idle time if that skews it.
    readonly property bool receiptToday: receipt.day === Qt.formatDate(Time.now, "yyyy-MM-dd")
    readonly property int openMinutes: receiptToday ? receipt.minutes : 0
    readonly property var topApps: receiptToday ? Object.entries(receipt.apps).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, m]) => [n.startsWith("steam_app_") ? appName(n) : n, m]) : [] // [[name, minutes]]
    // an app's name from its window class; a Steam game's class is steam_app_<id> and its desktop entry's icon
    // steam_icon_<id>, which the heuristic lookup cannot pair (the screen time read "steam_app_431960")
    function appName(id: string): string {
        const steam = /^steam_app_(\d+)$/.exec(id);
        if (steam)
            return DesktopEntries.applications.values.find(e => e.icon === "steam_icon_" + steam[1])?.name ?? id;
        return DesktopEntries.heuristicLookup(id)?.name ?? id;
    }
    FileView {
        id: receiptFile
        path: Vault.kept("receipt.json")
        printErrors: false // missing until the first minute
        adapter: JsonAdapter {
            id: receipt
            property string day
            property int minutes
            property var apps: ({})
            property var week: []        // the days before today: [{ day, minutes, apps }], seven at most
            property string weekly: ""   // the Sunday the weekly receipt last printed
            property string descaled: "" // the month ("yyyy-MM") the descale ticket last printed
        }
    }
    Timer {
        interval: 60000
        running: true
        repeat: true
        onTriggered: {
            if (Svc.State.locked)
                return;
            const today = Qt.formatDate(new Date(), "yyyy-MM-dd");
            if (receipt.day && receipt.day !== today)
                receipt.week = [...receipt.week, { day: receipt.day, minutes: receipt.minutes, apps: receipt.apps }].slice(-7);
            const apps = receipt.day === today ? Object.assign({}, receipt.apps) : {};
            receipt.minutes = receipt.day === today ? receipt.minutes + 1 : 1;
            receipt.day = today;
            const t = Hyprland.activeToplevel;
            const id = t?.wayland?.appId ?? t?.lastIpcObject?.class ?? "";
            if (id) {
                const name = root.appName(id);
                apps[name] = (apps[name] ?? 0) + 1;
            }
            receipt.apps = apps;
            const month = today.slice(0, 7);
            if (receipt.descaled !== month) {
                receipt.descaled = month;
                root.descale();
            }
            receiptFile.writeAdapter();
        }
    }

    // Descale day: once a month, a checklist for behind the counter.
    function descale(): void {
        Svc.Notifs.fake("Descale day", "Once a month, a quick clean behind the counter.", "crema", {
            lines: [{ text: "☐  Knock out old generations" }, { text: "☐  Fresh beans: update the flake" }, { text: "☐  Wipe ~/.cache if it has grown" }],
            actions: [{ identifier: "grounds", text: "Grounds", invoke: () => Svc.State.show("control", "grounds") },
                { identifier: "beans", text: "Fresh beans", invoke: () => root.freshBeans() }]
        });
    }

    // The weekly receipt: Sunday's first unlock prints the week before, a row of beans per day (one an hour).
    Connections {
        target: Svc.State
        function onLockedChanged(): void {
            const today = Qt.formatDate(new Date(), "yyyy-MM-dd");
            if (Svc.State.locked || new Date().getDay() !== 0 || receipt.weekly === today || receipt.week.length === 0)
                return;
            receipt.weekly = today;
            receiptFile.writeAdapter();
            root.weekly();
        }
    }
    function weekly(): void {
        const apps = {};
        let total = 0;
        for (const d of receipt.week) {
            total += d.minutes;
            for (const [name, min] of Object.entries(d.apps))
                apps[name] = (apps[name] ?? 0) + min;
        }
        const lines = receipt.week.map(d => ({
            text: Qt.formatDate(new Date(d.day + "T12:00"), "ddd"),
            beans: d.minutes > 0 ? Math.max(1, Math.round(d.minutes / 60)) : 0,
            value: span(d.minutes)
        }));
        for (const [name, min] of Object.entries(apps).sort((a, b) => b[1] - a[1]).slice(0, 3))
            lines.push({ text: name, value: span(min) });
        Svc.Notifs.fake("The week's receipt", `Open ${span(total)} over ${receipt.week.length} days.`, "crema", { lines });
    }

    function refresh(): void {
        roast.running = true;
    }

    FileView {
        path: "/proc/uptime"
        onLoaded: root.bootTime = Date.now() - parseFloat(text()) * 1000
    }
    Process {
        id: roast
        running: true
        command: ["stat", "-c", "%Y", "/nix/var/nix/profiles/system"]
        stdout: StdioCollector {
            onStreamFinished: root.roastTime = parseInt(text) * 1000
        }
    }
}
