pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import qs.services as Svc // bare State would be QtQuick's State type

// The S-Bahn commute, as on the T-Display hub: which trains on the two legs are late or cancelled, the
// first disruption notice, the next bus to the station, and the trip planner: the next 3 h of connections
// door to door, still there when the network is gone. From v6.bvg.transport.rest, which the owner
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

    // the trip planner, as the hub's connection cache: unix seconds, in departure order
    property var trips: []      // [{ leave, departs, arrives, bus: "Bus 197 07:41" or "", train: "S5 07:47", arrive: "Griebnitzsee 08:52" }]
    property bool tripsToWork: true
    property real savedAt: 0    // when the last live page was merged
    property string laterRef: "" // BVG's cursor for the page after the last trip
    property var buses: []      // planned buses about 4 h ahead: [{ at, label }]
    property real busesAt: 0
    property bool planning: false
    readonly property var upcoming: trips.filter(t => t.leave >= Time.now.getTime() / 1000 - 30)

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
    function url(leg: var, bus: bool, minutes = 45): string {
        const when = Math.floor(Date.now() / 1000) + leg.inMin * 60;
        return `https://v6.bvg.transport.rest/stops/${leg.stop}/departures?direction=${leg.toward}&when=${when}`
            + `&duration=${minutes}&remarks=true&suburban=${!bus}&bus=${bus}`
            + "&subway=false&tram=false&ferry=false&express=false&regional=false";
    }
    function getJson(u: string, done: var): void {
        const xhr = new XMLHttpRequest();
        xhr.onreadystatechange = () => {
            if (xhr.readyState !== XMLHttpRequest.DONE)
                return;
            let j = null;
            try {
                j = JSON.parse(xhr.responseText);
            } catch (e) {}
            done(j);
        };
        xhr.open("GET", u);
        xhr.send();
    }
    function get(u: string, done: var): void {
        getJson(u, j => done(Array.isArray(j?.departures) ? j.departures : null));
    }
    function hhmm(iso: string): string {
        return iso?.length >= 16 ? iso.slice(11, 16) : "?";
    }
    function sec(iso: string): int {
        return Math.floor(Date.parse(iso ?? "") / 1000) || 0;
    }
    function line(d: var): string {
        return d.line?.name ?? "";
    }
    // bus.only: { line: direction } for a line that also stops here the wrong way round
    function wrongBus(bus: var, d: var): bool {
        return (bus.line && line(d) !== bus.line) || (bus.only?.[line(d)] ?? d.direction) !== d.direction;
    }
    function place(name: string): string { // "S Griebnitzsee Bhf" -> "Griebnitzsee"
        return (name ?? "").replace(/^(S\+U|S|U) /, "").replace(/ \(.*\)$/, "").replace(/ Bhf\.?$/, "");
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
            const b = (deps ?? []).filter(d => !wrongBus(r.bus, d)).sort((a, b) => a.plannedWhen < b.plannedWhen ? -1 : 1)[0];
            const status = !b ? "" : b.cancelled ? "cancelled" : b.delay === null || b.delay === undefined ? "scheduled"
                : Math.abs(b.delay) < 60 ? "on time" : (b.delay > 0 ? "+" : "") + Math.trunc(b.delay / 60) + " min";
            root.bus = b ? `Bus ${line(b)} ${hhmm(b.plannedWhen)} ${status}` : "";
            finish(); // a failed bus call alone keeps the trains
        });
        plan(r);
    }

    // A journey as a trip, null when a leg is cancelled. To work the latest bus that fits is taken (least
    // waiting), home the earliest; without one it is the walk. trip: minutes on foot to the first train or,
    // to work, to the bus, and how long before (to work) or after (home) the train a bus fits.
    function tripOf(j: var, work: bool, trip: var, buses: var): var {
        const rides = (j.legs ?? []).filter(l => !l.walking);
        if (!rides.length || j.legs.some(l => l.cancelled))
            return null;
        const first = rides[0], last = rides[rides.length - 1];
        const from = first.departure ?? first.plannedDeparture, to = last.arrival ?? last.plannedArrival;
        const departs = sec(from), train = sec(work ? first.plannedDeparture : last.plannedArrival);
        if (!departs)
            return null;
        const fits = b => {
            const m = (work ? train - b.at : b.at - train) / 60;
            return m >= trip.fit[0] && m <= trip.fit[1];
        };
        const bus = buses.filter(fits).sort((a, b) => work ? b.at - a.at : a.at - b.at)[0];
        return {
            leave: work && bus ? bus.at - trip.bus * 60 : departs - trip.walk * 60,
            departs, arrives: sec(to),
            bus: bus?.label ?? "",
            train: `${line(first)} ${hhmm(from)}`,
            arrive: `${place(last.destination?.name)} ${hhmm(to)}`
        };
    }
    // A fresh page replaces the saved trips up to its last departure; later ones stay. The planner lists one
    // first train once per route after it; the one that arrives first is kept.
    function merge(saved: var, fresh: var): var {
        if (!fresh.length)
            return saved;
        const last = fresh[fresh.length - 1].departs;
        const all = saved.filter(t => t.departs > last).concat(fresh).sort((a, b) => a.departs - b.departs || a.arrives - b.arrives);
        return all.filter((t, i) => i === 0 || t.departs !== all[i - 1].departs);
    }

    // The planner's pages, from the first train's stop to the last one's end: the live page from now on each
    // fetch, then later pages until the trips reach 3 h ahead (7 pages at most after a refill, 2 otherwise).
    function plan(r: var): void {
        if (planning)
            return;
        planning = true;
        const work = toWork, now = Math.floor(Date.now() / 1000);
        const trip = r.trip ?? (work ? { walk: 12, bus: 5, fit: [4, 6] } : { walk: 7, fit: [2, 8] }); // the hub's minutes
        const refill = trips.length === 0 || tripsToWork !== work;
        let saved = refill ? [] : trips.filter(t => t.leave >= now), ref = refill ? "" : laterRef, buses = refill ? [] : root.buses, live = false;
        const base = `https://v6.bvg.transport.rest/journeys?from=${r.legs[0].stop}&to=${r.legs[1].toward}`
            + "&results=6&stopovers=false&remarks=false&polylines=false&tickets=false&scheduledDays=false"
            + "&subway=false&tram=false&bus=false&ferry=false&express=false&regional=false";
        const page = (q, done) => getJson(base + q, j => done(Array.isArray(j?.journeys) ? j : null));
        const tripsIn = j => j.journeys.map(x => tripOf(x, work, trip, buses)).filter(t => t);
        const done = () => {
            root.trips = saved;
            root.laterRef = ref;
            root.tripsToWork = work;
            if (live)
                root.savedAt = now;
            planning = false;
        };
        const later = n => {
            if (n === 0 || !ref || (saved.length && saved[saved.length - 1].departs >= now + 3 * 3600))
                return done();
            page("&laterThan=" + encodeURIComponent(ref), j => {
                if (!j || !j.journeys.length)
                    return done();
                for (const t of tripsIn(j))
                    if (!saved.length || t.departs > saved[saved.length - 1].departs)
                        saved.push(t);
                ref = j.laterRef ?? "";
                later(n - 1);
            });
        };
        const fromNow = () => page("&departure=" + now, j => {
            if (!j)
                return done(); // a failed page keeps what was saved
            const fresh = tripsIn(j);
            if (!saved.length || (fresh.length && fresh[fresh.length - 1].departs >= saved[saved.length - 1].departs))
                ref = j.laterRef ?? ""; // the page reaches past the saved trips, so it goes on from here
            saved = merge(saved, fresh);
            live = true;
            later(refill ? 7 : 2);
        });
        if (buses.length && Date.now() - busesAt < 30 * 60 * 1000)
            return fromNow();
        get(url(r.bus, true, 240), deps => { // planned buses, about 4 h ahead, every 30 min
            if (deps) {
                buses = deps.filter(d => !wrongBus(r.bus, d) && !d.cancelled && sec(d.plannedWhen))
                    .map(d => ({ at: sec(d.plannedWhen), label: `Bus ${line(d)} ${hhmm(d.plannedWhen)}` }));
                root.buses = buses;
                root.busesAt = Date.now();
            }
            fromNow();
        });
    }
}
