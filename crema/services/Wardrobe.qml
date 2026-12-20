pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import qs.services as Svc // bare State would be QtQuick's State type
import "../modules/bar/Skins.js" as S

// The cat's wardrobe: the skins won so far, the one it wears and the tins not yet opened, kept in
// wardrobe.json in the shell's state folder. Every 45 minutes at the desk (less with the cat's gifts) (unlocked) a café tin comes in on
// a ticket; the club (Club.qml) brings streak and holiday tins. A skin drawn twice turns into beans, and 25
// beans buy a tin. One draw in S.SHINY comes out shiny. The draw itself is Skins.js.
Singleton {
    id: root

    readonly property var owned: a.owned // { id: how many drawn }
    readonly property var shinies: a.shinies // { id: how many drawn shiny }
    readonly property string equipped: S.byId[a.equipped] ? a.equipped : "house"
    readonly property bool equippedShiny: a.equippedShiny && (a.shinies[equipped] ?? 0) > 0
    readonly property int tins: a.tins - (lots?.kind === "main" ? lots.n : 0) // café tins, less a big Open's
    readonly property var kinds: a.kinds // { streak: n, halloween: n, ... }: the other tins
    readonly property int allTins: Object.values(a.kinds).reduce((n, k) => n + k, a.tins)
    readonly property var worn: a.worn // every skin it has worn
    readonly property real beans: a.beans + owed
    // the counter's steady pay not yet in the file, folded in when it is written: each write to the adapter costs
    // ~0.2 ms with a big collection, and the counter pays every second
    property real owed: 0
    readonly property real earned: a.earned // beans in all, spent or not
    readonly property int opened: a.opened
    readonly property int dry: a.sinceLegend // café tins since the last Legendary or better (S.dry)
    readonly property var months: a.months // the tin diary: { "2026-12": tins opened }
    readonly property var days: a.days // beans earned each day, the last 40: { "2026-12-07": n }, from 2026-12-07 on
    readonly property var gotOn: a.gotOn // the day each skin first came: { id: "2026-12-07" }, from 2026-12-07 on
    readonly property int count: Object.keys(a.owned).filter(id => S.byId[id]).length
    readonly property var accs: a.accs // accessories bought
    readonly property var wish: a.wish.filter(id => !a.owned[id]) // wished skins; one drawn leaves the list
    readonly property var wearing: a.wearing // { head: { id, c }, face: ..., neck: ... }
    readonly property int every: 45 - Svc.Club.boost.tin // minutes at the desk a tin takes; the gifts make it quicker
    readonly property int nextIn: Math.max(1, every - a.activeMin) // minutes at the desk until the next tin

    function has(id: string): bool {
        return (a.owned[id] ?? 0) > 0;
    }
    function hasShiny(id: string): bool {
        return (a.shinies[id] ?? 0) > 0;
    }
    function tinsOf(kind: string): int { // less the tins a big Open is drawing now (openLots)
        return (kind === "main" ? a.tins : a.kinds[kind] ?? 0) - (lots?.kind === kind ? lots.n : 0);
    }
    function since(kind: string): int {
        return kind === "main" ? a.sinceLegend : a.since[kind] ?? 0;
    }
    // a skin is in the collection: stamp the day it first came
    function stamp(id: string): void {
        if (!a.gotOn[id])
            a.gotOn = Object.assign({}, a.gotOn, { [id]: Qt.formatDate(new Date(), "yyyy-MM-dd") });
    }
    function equip(id: string, shiny: bool): void {
        if (!has(id))
            return;
        a.equipped = id;
        a.equippedShiny = !!shiny && hasShiny(id);
        if (!a.worn.includes(id))
            a.worn = a.worn.concat([id]);
        Qt.callLater(save);
    }
    function give(kind: string, n: int): void {
        if (kind === "main")
            a.tins += n;
        else
            a.kinds = Object.assign({}, a.kinds, { [kind]: (a.kinds[kind] ?? 0) + n });
        Qt.callLater(save);
    }
    // Open one tin of a kind: { id, tier, kind, isNew, shiny, beans, xp }, or null with none left.
    // A duplicate gives its beans and half its XP; a shiny is new until one of that skin is drawn shiny.
    function open(kind: string): var {
        return openMany(kind, 1)[0] ?? null;
    }
    // Open up to n tins of a kind, drawn one by one as open() would, but written to the file once: each write
    // re-runs every binding that reads the wardrobe, which took 50 ms a tin. [draws]
    function openMany(kind: string, n: int): var {
        kind = kind || "main";
        n = Math.min(n, tinsOf(kind));
        if (n < 1)
            return [];
        const r = S.drawMany(kind, n, { owned: a.owned, shinies: a.shinies, dry: since(kind), wish: a.wish }, drawOpts(), Math.random);
        put(kind, n, r.dry, S.tally(null, r.out));
        return r.out;
    }
    // the café tin draws one in S.WEATHERED from the pool of the weather outside, while there is a reading
    function drawOpts(): var {
        return {
            wx: Svc.Weather.ok ? Svc.Weather.kind : "",
            wxP: S.WEATHERED + Svc.Club.boost.weather / 100,
            luck: Svc.Club.boost.luck / 100,
            shinyP: (1 + Svc.Club.boost.shiny / 100) / S.SHINY,
            dupe: Svc.Club.boost.dupe,
            xpOf: Svc.Club.xpOf
        };
    }
    // n tins drawn (a tally, S.tally) go into the file: the skins on top of what is there now, beans, XP, the diary
    function put(kind: string, n: int, dry: int, t: var): void {
        const w = S.addTally(a.owned, a.shinies, t), gotOn = Object.assign({}, a.gotOn), day = Qt.formatDate(new Date(), "yyyy-MM-dd");
        for (const k in t.by)
            if (!gotOn[t.by[k].id])
                gotOn[t.by[k].id] = day;
        a.owned = w.owned;
        a.gotOn = gotOn;
        a.shinies = w.shinies;
        const month = Qt.formatDate(new Date(), "yyyy-MM");
        a.months = Object.assign({}, a.months, { [month]: (a.months[month] ?? 0) + n });
        give(kind, -n);
        earn(t.beans);
        a.opened += n;
        if (kind === "main")
            a.sinceLegend = dry;
        else
            a.since = Object.assign({}, a.since, { [kind]: dry });
        Qt.callLater(save);
        Svc.Club.drew(t);
    }

    // A big Open (over S.CHUNK tins) is drawn S.CHUNK at a time between frames, kept as a tally, and written once
    // at the end like openMany: 235,000 tins in one go held the shell 2.4 s. `opening` shows how far it is.
    property var lots: null // { kind, n, done, st, o, t } while it runs
    property real opening: 0 // 0..1 while a big Open runs, else 0
    signal openedLots(var t) // done: its tally, for the haul card
    function openLots(kind: string, n: int): void {
        kind = kind || "main";
        n = Math.min(n, tinsOf(kind));
        if (n < 1 || lots)
            return;
        lots = { kind, n, done: 0, st: { owned: a.owned, shinies: a.shinies, dry: since(kind), wish: a.wish }, o: drawOpts(), t: null };
        opening = 0.001;
        chunk.start();
    }
    Timer {
        id: chunk
        interval: 16 // a frame between chunks
        repeat: true
        onTriggered: {
            const l = root.lots;
            if (l.written) { // written last frame: now the haul card, so the two don't share a frame
                stop();
                root.lots = null;
                root.opening = 0;
                root.openedLots(l.t);
                return;
            }
            const m = Math.min(S.CHUNK, l.n - l.done);
            const r = S.drawMany(l.kind, m, l.st, l.o, Math.random);
            l.st = { owned: r.owned, shinies: r.shinies, dry: r.dry, wish: l.st.wish };
            l.t = S.tally(l.t, r.out);
            l.done += m;
            root.opening = l.done / l.n;
            if (l.done === l.n) {
                root.put(l.kind, l.n, l.st.dry, l.t);
                root.lots = { kind: l.kind, n: 0, t: l.t, written: true }; // its tins are out of the file now: none held back
            }
        }
    }
    // Trade S.TRADE spare copies of a tier (the most-doubled first) for a café-tin skin one tier up, new ones
    // first: a draw like open()'s, with trade: true, or null when there are too few spares or no tier above.
    function trade(tier: string): var {
        const take = S.tradeTake(a.owned, a.shinies, tier), id = take.length ? S.tradeFor(tier, a.owned, Math.random) : null;
        if (!id)
            return null;
        const o = Object.assign({}, a.owned);
        for (const x of take)
            o[x] -= 1;
        const t = S.tierOf[S.byId[id].tier], isNew = !o[id];
        o[id] = (o[id] ?? 0) + 1;
        a.owned = o;
        stamp(id);
        const got = isNew ? 0 : t.beans;
        earn(got);
        Qt.callLater(save);
        const r = { id, tier: t.id, kind: "main", isNew, shiny: false, beans: got, xp: isNew ? Svc.Club.xpOf[t.id] : Math.ceil(Svc.Club.xpOf[t.id] / 2), trade: true };
        Svc.Club.traded([r]);
        return r;
    }
    // "Trade in all": every trade-in S.tradeRun() can make, each as trade() would, written to the file once: [results]
    function tradeAll(): var {
        const run = S.tradeRun(a.owned, a.shinies, Math.random), gotOn = Object.assign({}, a.gotOn), day = Qt.formatDate(new Date(), "yyyy-MM-dd");
        if (!run.got.length)
            return [];
        const out = run.got.map(g => {
            const t = S.tierOf[S.byId[g.id].tier];
            if (!gotOn[g.id])
                gotOn[g.id] = day;
            return { id: g.id, tier: t.id, kind: "main", isNew: g.isNew, shiny: false, beans: g.isNew ? 0 : t.beans, xp: g.isNew ? Svc.Club.xpOf[t.id] : Math.ceil(Svc.Club.xpOf[t.id] / 2), trade: true };
        });
        a.owned = run.owned;
        a.gotOn = gotOn;
        earn(out.reduce((s, r) => s + r.beans, 0));
        Qt.callLater(save);
        Svc.Club.traded(out);
        return out;
    }
    // "Sell all duplicates" (S.sellAll): every spare copy for its tier's beans, written once: { n, beans }
    function sellAll(): var {
        const r = S.sellAll(a.owned, a.shinies, [equipped].concat(wish));
        if (r.n) {
            a.owned = r.owned;
            earn(r.beans);
            Qt.callLater(save);
        }
        return r;
    }
    // star or unstar a skin; up to S.WISH, only ones a tin can drop and not owned yet
    function wishFor(id: string): void {
        if (wish.includes(id))
            a.wish = wish.filter(x => x !== id);
        else if (wish.length < S.WISH && !has(id) && S.pools[S.byId[id]?.pool])
            a.wish = wish.concat([id]);
        Qt.callLater(save);
    }
    function clearWish(): void {
        a.wish = [];
        Qt.callLater(save);
    }
    // n café tins at once (1 when not given), paid in one go
    function buy(n: real): void {
        n = Math.max(1, n || 1);
        if (spend(S.TIN * n)) {
            give("main", n);
            Svc.Club.bought(false, n);
        }
    }
    // n of a holiday's own tins, while its week is on
    function buyHoliday(kind: string, n: int): void {
        n = Math.max(1, n || 1);
        if (Svc.Club.holidays.includes(kind) && spend(Svc.Club.holidayPrice * n)) {
            give(kind, n);
            Svc.Club.bought(true, n);
        }
    }
    // a skin that comes without a tin (a secret, Club.qml)
    function roast(id: string): bool { // the roastery: ROAST plain copies over the one kept for beans
        const r = S.roast(a.owned, a.shinies, id);
        if (!r)
            return false;
        a.owned = r.owned;
        earn(r.beans);
        Qt.callLater(save);
        return true;
    }
    // "Roast all" (S.roastAll): every roast the copies allow, written once: { n, beans }
    function roastAll(): var {
        const r = S.roastAll(a.owned, a.shinies);
        if (r.n) {
            a.owned = r.owned;
            earn(r.beans);
            Qt.callLater(save);
        }
        return r;
    }
    function grant(id: string): void {
        if (has(id) || !S.byId[id])
            return;
        a.owned = Object.assign({}, a.owned, { [id]: 1 });
        stamp(id);
        Qt.callLater(save);
    }
    function buyAcc(id: string): void {
        const x = S.accById[id];
        if (!x || a.accs.includes(id) || !spend(x.price))
            return;
        a.accs = a.accs.concat([id]);
        wear(x.slot, id, S.gearColours[0]);
    }
    // put an accessory bought on, in a colour; an empty id takes off what the slot has
    function wear(slot: string, id: string, c: string): void {
        if (id && !a.accs.includes(id))
            return;
        const w = Object.assign({}, a.wearing);
        if (id)
            w[slot] = { id, c };
        else
            delete w[slot];
        a.wearing = w;
        Qt.callLater(save);
    }
    function spend(n: real): bool {
        fold();
        if (a.beans < n)
            return false;
        a.beans -= n;
        Qt.callLater(save);
        return true;
    }
    function refund(n: real): void { // beans back from the bean jar: not earned twice
        a.beans += n;
        Qt.callLater(save);
    }
    function earn(n: real, lazy): void { // lazy: the counter's steady pay, written within 10 s
        if (lazy) {
            owed += n;
            if (!later.running)
                later.start();
            return;
        }
        add(n);
        Qt.callLater(save);
    }
    function fold(): void {
        if (owed) {
            const n = owed;
            owed = 0;
            add(n);
        }
    }
    function add(n: real): void {
        a.beans += n;
        a.earned += n;
        const now = new Date(), day = Qt.formatDate(now, "yyyy-MM-dd");
        if (n > 0) { // the day's tally; one 40 days old drops out
            const keep = Qt.formatDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 40), "yyyy-MM-dd"), d = { [day]: (a.days[day] ?? 0) + n };
            for (const k in a.days)
                if (k > keep && k !== day)
                    d[k] = a.days[k];
            a.days = d;
        }
    }
    property bool loaded: false // Club waits for it before paying out
    property bool broken: false // wardrobe.json would not parse: never written over, so the collection in it survives
    function save(): void {
        fold();
        if (!broken)
            file.writeAdapter();
    }

    Timer {
        id: later
        interval: 10000
        onTriggered: root.save()
    }
    // a minute at the desk; the 45th (fewer with the gifts) brings a tin
    Timer {
        running: !Svc.State.locked
        interval: 60000
        repeat: true
        onTriggered: {
            if (++a.activeMin < root.every) {
                Qt.callLater(root.save);
                return;
            }
            a.activeMin = 0;
            root.give("main", 1);
            Qt.callLater(root.save);
            Svc.Notifs.fake("A tin came in", `${root.every} minutes at the counter. Something for the cat is inside.`, "Wardrobe", {
                actions: [{ identifier: "open", text: "Open the wardrobe", invoke: () => Svc.State.show("control", "wardrobe") }]
            });
        }
    }

    FileView {
        id: file
        path: Vault.kept("wardrobe.json")
        printErrors: false
        blockLoading: true // the cat is drawn in its skin from the first frame
        onLoadFailed: root.loaded = true
        onLoaded: {
            try {
                JSON.parse(text() || "{}");
            } catch (e) {
                root.broken = true;
                Qt.callLater(() => Svc.Notifs.fake("wardrobe.json would not read", "The cat's collection is not saved until the file is fixed. Nothing in it was lost.", "Café club", null));
            }
            // beans and earned were ints until 2026-12-20 and wrapped past 2,147,483,647 (earned did, twice). A count is
            // never below 0, and earned is never under the day log's sum (days is a plain number, it never wrapped), so
            // each gets 2^32 back until it is neither; saved as the real number
            if (!root.broken) {
                const logged = Object.values(a.days ?? {}).reduce((t, n) => t + n, 0);
                let fixed = false;
                while (a.beans < 0) { a.beans += 4294967296; fixed = true; }
                while (a.earned < 0 || a.earned + 1e6 < logged) { a.earned += 4294967296; fixed = true; }
                if (fixed)
                    Qt.callLater(root.save);
            }
            root.loaded = true; // after broken: Club pays out only for a file that read
        }
        adapter: JsonAdapter {
            id: a
            property var owned: ({ house: 1 })
            property string equipped: "house"
            property bool equippedShiny: false
            property var shinies: ({})
            property var kinds: ({})
            property var since: ({})
            property var worn: ["house"]
            property int tins: 3 // three to start with
            property real beans: 0 // real, not int: an int wraps negative past 2,147,483,647 and would be saved that way
            property real earned: 0
            property int opened: 0
            property int sinceLegend: 0
            property var months: ({})
            property var gotOn: ({})
            property var days: ({})
            property int activeMin: 0
            property var accs: []
            property var wearing: ({})
            property var wish: []
        }
    }
}
