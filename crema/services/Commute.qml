pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import qs.services as Svc // bare State would be QtQuick's State type

// The S-Bahn commute, as on the T-Display hub: which trains on the two legs are late or cancelled, the
// first disruption notice, and the next bus to the station. From v6.bvg.transport.rest, which the owner
// chose; only stop IDs go out. The stops and the Wi-Fi names live in ~/.config/crema/commute.json, not in
// this public repo; without that file there is nothing to show.
Singleton {
    id: root

    // to work in the morning or on the home network, home from work's network or in the afternoon
    property string lastNet: ""
    readonly property bool toWork: {
        const c = cfg;
        if (!c)
            return true;
        if (lastNet)
            return lastNet === c.homeNet;
        return Time.hours * 60 + Time.minutes < 14 * 60 + 45;
    }
    readonly property var route: cfg?.[toWork ? "work" : "home"] ?? null // { legs: [Leg, Leg], bus: Leg }
    readonly property bool ready: cfg !== null

    property bool ok: false
    property var late: [[], []]   // per leg, in time order: "07:44 cancelled", "07:54 +4 min"
    property string warning: ""   // "S5: Bauarbeiten …"
    property string bus: ""       // "Bus 197 12:49 on time"
    property date updated

    readonly property string knownNet: cfg && [cfg.homeNet, ...cfg.workNets].includes(Net.name) ? Net.name : ""
    onKnownNetChanged: if (knownNet) lastNet = knownNet // remembered once off that network, as the hub does

    // only while the dashboard is down: every 2 minutes, at once on opening
    Timer {
        interval: 2 * 60 * 1000
        running: Svc.State.open === "dash" && root.ready && Net.online
        repeat: true
        triggeredOnStart: true
        onTriggered: root.fetch()
    }
    onToWorkChanged: if (Svc.State.open === "dash") fetch()

    property var cfg: null // the parsed commute.json, null without one
    FileView {
        path: (Quickshell.env("XDG_CONFIG_HOME") || Quickshell.env("HOME") + "/.config") + "/crema/commute.json"
        printErrors: false
        watchChanges: true
        onFileChanged: reload()
        onLoaded: {
            try {
                root.cfg = JSON.parse(text());
            } catch (e) {
                root.cfg = null;
            }
        }
        onLoadFailed: root.cfg = null
    }

    // A leg: { line: "S5" or "" for any, stop, toward, inMin, name }
    function url(leg: var, bus: bool): string {
        const when = Math.floor(Date.now() / 1000) + leg.inMin * 60;
        return `https://v6.bvg.transport.rest/stops/${leg.stop}/departures?direction=${leg.toward}&when=${when}`
            + `&duration=45&remarks=true&suburban=${!bus}&bus=${bus}`
            + "&subway=false&tram=false&ferry=false&express=false&regional=false";
    }
    function get(u: string, done: var): void {
        const xhr = new XMLHttpRequest();
        xhr.onreadystatechange = () => {
            if (xhr.readyState !== XMLHttpRequest.DONE)
                return;
            let deps = null;
            try {
                deps = JSON.parse(xhr.responseText).departures;
            } catch (e) {}
            done(Array.isArray(deps) ? deps : null);
        };
        xhr.open("GET", u);
        xhr.send();
    }
    function hhmm(iso: string): string {
        return iso?.length >= 16 ? iso.slice(11, 16) : "?";
    }

    function fetch(): void {
        const r = route;
        if (!r || !Net.online)
            return;
        const late = [[], []];
        let warning = "", left = 3, ok = true;
        const finish = () => {
            if (--left > 0)
                return;
            root.ok = ok;
            if (!ok)
                return;
            root.late = late;
            root.warning = warning;
            root.updated = new Date();
        };
        r.legs.forEach((leg, i) => get(url(leg, false), deps => {
                if (!deps) {
                    ok = false;
                    return finish();
                }
                for (const d of deps.filter(d => d.line?.name === leg.line).sort((a, b) => a.plannedWhen < b.plannedWhen ? -1 : 1)) {
                    // shown when cancelled or 3 min late or more; no live data counts as on time
                    if (d.cancelled)
                        late[i].push(hhmm(d.plannedWhen) + " cancelled");
                    else if ((d.delay ?? -1) >= 180)
                        late[i].push(`${hhmm(d.plannedWhen)} +${Math.floor(d.delay / 60)} min`);
                    // "hint"s are about bikes and such; "warning"s about disruptions
                    const w = (d.remarks ?? []).find(x => x.type === "warning");
                    if (!warning && w)
                        warning = leg.line + ": " + (w.text || w.summary || "").replace(/\n/g, " ");
                }
                finish();
            }));
        get(url(r.bus, true), deps => {
            const line = d => d.line?.name ?? "";
            // bus.only: { line: direction } for a line that also stops here the wrong way round
            const wrong = d => (r.bus.line && line(d) !== r.bus.line) || (r.bus.only?.[line(d)] ?? d.direction) !== d.direction;
            const b = (deps ?? []).filter(d => !wrong(d)).sort((a, b) => a.plannedWhen < b.plannedWhen ? -1 : 1)[0];
            const status = !b ? "" : b.cancelled ? "cancelled" : b.delay === null || b.delay === undefined ? "scheduled"
                : Math.abs(b.delay) < 60 ? "on time" : (b.delay > 0 ? "+" : "") + Math.trunc(b.delay / 60) + " min";
            root.bus = b ? `Bus ${line(b)} ${hhmm(b.plannedWhen)} ${status}` : "";
            finish(); // a failed bus call alone keeps the trains
        });
    }
}
