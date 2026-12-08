pragma Singleton

import QtQuick
import Quickshell
import Quickshell.Io
import qs.services as Svc // bare State would be QtQuick's State type
import "Counter.js" as K
import "Club.js" as C

// The counter: the coffee game on the workspace left of 1 (modules/counter). The regulars queue at it, one a
// minute to start, some in groups; a drink made well enough pays K.pay beans, a group's all at once when its
// last drink is made. The critic's rave adds a star to the café (stars), the week's famous guest a signed photo
// (photos). Staff and kit bought with beans keep it paying
// while nobody is there, in fractions of a bean (bank) handed to the wardrobe whole; upgrades bring more
// customers and better pay; a new cafe trades it all for renown. Everything runs from timestamps in
// counter.json, so a reload or a night off picks up where the clock is; nothing here sends a notification.
Singleton {
    id: root

    readonly property var line: a.line // [{ id, kind, orders, made, owed, vip }], the front first; K.wants reads it
    readonly property int stars: a.stars
    readonly property var stock: a.stock // what is left in each hopper and carton, 0..1 (K.RESTOCK's keys); missing is full
    readonly property var photos: a.photos // [{ kind, at }], the famous guests served
    readonly property var st: ({ lv: a.lv, gens: a.gens, renown: a.renown, perks: a.perks }) // what K's rules read
    readonly property int room: K.line(st)
    readonly property int price: K.price(st)
    readonly property int served: a.served
    readonly property int byHand: a.byHand
    readonly property int perfect: a.perfect
    readonly property real earned: a.earned // in all, every cafe
    readonly property real bank: a.bank // the fraction of a bean not yet handed over
    readonly property int renown: a.renown
    readonly property var perks: a.perks // the renown perks bought (K.perks)
    readonly property int perkPoints: K.perkPoints(st) // renown not yet spent on one
    readonly property int renownNext: Math.max(0, K.renownFor(a.earned) - a.renown) // a new cafe would add this
    readonly property int cafeLevel: K.level(a.served)
    readonly property real perMinute: K.perMinute(st)
    readonly property real nextAt: a.arriveAt + K.arrive(st) // ms the next customer comes, with room in the line
    property bool loaded: false
    property bool broken: false // counter.json would not parse: never written over
    readonly property var kinds: C.visitors.filter(v => v.id !== "owl").map(v => v.id)
    // the season's and the festival's drinks: the holiday tins' weeks (CREMA_DATE moves the day, for testing), the
    // first weekend of each month
    readonly property bool fest: K.festival(Svc.Club.today)
    readonly property var ctx: ({ seasons: Svc.Club.holidays, fest, month: Svc.Club.today.getMonth() })
    readonly property var seasonal: K.seasonal(ctx) // the season's lattes on the menu now
    readonly property var decor: a.decor // { slot: id } in use; a missing slot has its free first piece
    readonly property var decorOwned: a.decorOwned

    // the piece in use in a slot (wall, floor, lamp, shelf)
    function decorOf(slot: string): string {
        return a.decor[slot] ?? K.decor.find(d => d.slot === slot).id;
    }
    function hasDecor(id: string): bool {
        return !K.decorById[id].cost || a.decorOwned.includes(id);
    }
    // put a piece up, bought first when it is not owned yet
    function useDecor(id: string): void {
        const d = K.decorById[id];
        if (!loaded || broken || !d)
            return;
        if (!hasDecor(id)) {
            if (!Svc.Wardrobe.spend(d.cost))
                return;
            a.decorOwned = a.decorOwned.concat([id]);
        }
        a.decor = Object.assign({}, a.decor, { [d.slot]: id });
        save();
    }

    function level(id: string): int {
        return a.lv[id] ?? 0;
    }
    function owned(id: string): int {
        return a.gens[id] ?? 0;
    }
    function cost(id: string): int {
        return K.upgradeById[id] ? K.cost(id, level(id)) : K.genCost(id, owned(id));
    }
    // an upgrade's next level, or one more of a kind of staff or kit
    function buy(id: string): void {
        const c = cost(id);
        if (!loaded || broken || !c || !Svc.Wardrobe.spend(c))
            return;
        run(); // pay what is owed at the old rates first
        if (K.upgradeById[id])
            a.lv = Object.assign({}, a.lv, { [id]: level(id) + 1 });
        else {
            if (id === "apprentice" && !owned(id))
                a.apprAt = Date.now(); // the first drink one interval from now
            a.gens = Object.assign({}, a.gens, { [id]: owned(id) + 1 });
        }
        save();
    }
    // what is left of a hopper or a carton, 0..1
    function left(k: string): real {
        return a.stock[k] ?? 1;
    }
    // used up a little; saved with whatever is saved next (it changes each frame while grinding or pouring)
    function use(k: string, n: real): void {
        if (loaded && !broken && n > 0)
            a.stock = Object.assign({}, a.stock, { [k]: Math.max(0, left(k) - n) });
    }
    // a hopper or carton filled again, for a few beans
    function restock(k: string): void {
        if (!loaded || broken || left(k) >= 1 || !Svc.Wardrobe.spend(K.RESTOCK[k]))
            return;
        a.stock = Object.assign({}, a.stock, { [k]: 1 });
        save();
    }
    // start over: staff, kit and upgrades go, the renown stays and grows (old friends: an apprentice stays on)
    function newCafe(): void {
        if (!loaded || broken || !renownNext)
            return;
        run();
        a.renown += renownNext;
        a.lv = {};
        a.gens = K.perk(st, "friends") ? { apprentice: 1 } : {};
        a.apprAt = Date.now();
        save();
    }
    // a renown perk, for good: open when the one before it in its branch is owned and the renown not spent covers it
    function buyPerk(id: string): void {
        if (!loaded || broken || K.perkState(st, id) !== "open")
            return;
        run(); // pay what is owed at the old rates first
        a.perks = a.perks.concat([id]);
        save();
    }
    // the barista hands customer id a cup, for the drink of theirs it is closest to: { score, stars, beans, left,
    // vip, rave }. A cup that does not pass is handed back; one of a group goes on the tray (left: still to make)
    // and the group pays for all when the last is made (beans, stars from all of them).
    function serve(id: int, cup: var): var {
        const c = a.line.find(x => x.id === id);
        if (!c)
            return null;
        const os = K.wants(c), m = K.match(c, cup), o = os[m.i], beans = K.pay(st, o.drink, m.score, c.vip, fest);
        if (!beans)
            return { score: m.score, stars: K.stars(m.score), beans: 0, left: os.length, vip: c.vip ?? "" };
        a.served += 1;
        a.byHand += 1;
        if (m.score >= K.TIP)
            a.perfect += 1;
        if (fest)
            Svc.Club.count("cFest", 1);
        if (K.drinkById[o.drink]?.season)
            Svc.Club.count("cSeason", 1);
        const made = (c.made ?? []).concat([Object.assign({ drink: o.drink, score: m.score }, cup)]);
        const left = os.filter((x, i) => i !== m.i), owed = (c.owed ?? 0) + beans;
        if (left.length) {
            a.line = a.line.map(x => x.id === id ? Object.assign({}, x, { orders: left, made, owed, order: undefined }) : x);
            save();
            return { score: m.score, stars: K.stars(m.score), beans: 0, left: left.length, vip: c.vip ?? "", tray: true };
        }
        a.line = a.line.filter(x => x.id !== id);
        const all = Math.round(made.reduce((t, x) => t + x.score, 0) / made.length), rave = c.vip === "critic" && m.score >= K.RAVE;
        if (rave)
            a.stars += 1;
        if (c.vip === "star")
            a.photos = a.photos.concat([{ kind: c.kind, at: Date.now() }]);
        if (c.vip === "office")
            Svc.Club.count("cOffices", 1);
        else if (made.length > 1)
            Svc.Club.count("cGroups", 1);
        earn(owed);
        save();
        return { score: all, stars: K.stars(all), beans: owed, left: 0, vip: c.vip ?? "", rave, drinks: made.length };
    }
    function earn(n: real): void {
        const b = a.bank + n, whole = Math.floor(b);
        if (whole)
            Svc.Wardrobe.earn(whole);
        a.bank = b - whole;
        a.earned += n;
    }
    function save(): void {
        if (loaded && !broken) {
            file.writeAdapter();
            tell();
        }
    }
    // what the club's counter achievements read; set to the count, so none can count twice
    function tell(): void {
        if (!Svc.Club.loaded)
            return;
        const c = { cServed: a.served, cPerfect: a.perfect, cRaves: a.stars, cPhotos: a.photos.length, cRenown: a.renown,
            cLevel: cafeLevel + 1, cDecor: a.decorOwned.length, cPerks: a.perks.length };
        for (const k in c)
            Svc.Club.count(k, c[k], true);
    }
    // run the counter on to now; saved only when someone came or was served, or the kit paid
    function run(): void {
        if (!loaded || broken)
            return;
        const s = { line: a.line.slice(), arriveAt: a.arriveAt, apprAt: a.apprAt, paidAt: a.paidAt, next: a.next, served: a.served, starWeek: a.starWeek };
        const r = K.advance(s, Date.now(), st, Math.random, kinds, ctx);
        a.apprAt = s.apprAt;
        if (s.next === a.next && !r.served && s.paidAt === a.paidAt && s.arriveAt === a.arriveAt)
            return;
        a.line = s.line;
        a.arriveAt = s.arriveAt;
        a.paidAt = s.paidAt;
        a.next = s.next;
        a.starWeek = s.starWeek;
        a.served += r.served;
        if (r.beans)
            earn(r.beans);
        save();
    }
    function start(): void {
        const now = Date.now();
        if (!a.arriveAt) { // the first day: the first customer a few seconds in
            a.arriveAt = now - K.ARRIVE + 3000;
            a.apprAt = now;
        }
        if (!a.paidAt)
            a.paidAt = now;
        loaded = true; // after the whole file is in: the adapter fills key by key
        run();
        tell(); // what was earned before the club counted it
    }

    Timer {
        running: root.loaded
        interval: 1000
        repeat: true
        onTriggered: root.run()
    }

    FileView {
        id: file
        path: Svc.Vault.kept("counter.json")
        printErrors: false // missing until the first customer
        onLoadFailed: root.start()
        onLoaded: {
            try {
                JSON.parse(text() || "{}");
            } catch (e) {
                root.broken = true;
                return;
            }
            root.start();
        }
        adapter: JsonAdapter {
            id: a
            property var lv: ({}) // upgrade levels
            property var gens: ({}) // staff and kit owned
            property var line: []
            property real arriveAt: 0
            property real apprAt: 0
            property real paidAt: 0
            property int next: 0
            property int served: 0
            property int byHand: 0
            property int perfect: 0
            property real earned: 0
            property real bank: 0
            property int renown: 0
            property int starWeek: -1 // the week the famous guest came (K.week)
            property int stars: 0 // the critic's raves
            property var photos: []
            property var stock: ({})
            property var decor: ({})
            property var decorOwned: []
            property var perks: []
        }
    }
}
