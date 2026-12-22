// The phone's tins (cat-bridge.js tinView, tinBuy, tinOpen) against the laptop's rules, on made-up docs.
// Run: node android/tools/tins-test.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const bundle = createRequire(import.meta.url)("./bundle.js");
const B = new Function(`${bundle}\nreturn { S, C, G, Merge, HOLIDAY_TIN, fileOf, clubView, syncMerge, tinView, tinBuy, tinOpen };`)();
const { S, C, G, Merge } = B;
const me = "phone-1", DAY = "2026-06-10", NOW = 1000; // no holiday on
const field = v => ({ v, t: 1, d: "laptop" }), share = n => ({ laptop: { n, s: 1 } });
function club(o = {}) {
    const c = { beans: 100, tins: 3, xp: 0, owned: { house: 1 }, kinds: {}, gifts: {}, opened: 50, sinceLegend: 0, ...o };
    return JSON.stringify({
        fields: { "club.json:gifts": field(c.gifts), "club.json:birthday": field(""), "wardrobe.json:sinceLegend": field(c.sinceLegend), "wardrobe.json:gotOn": field({}), "wardrobe.json:wish": field([]) },
        counters: { "club.json:xp": share(c.xp), "club.json:catXp": share(0), "club.json:stats": share({ buys: 2 }), "wardrobe.json:beans": share(c.beans), "wardrobe.json:tins": share(c.tins),
            "wardrobe.json:opened": share(c.opened), "wardrobe.json:earned": share(900), "wardrobe.json:owned": share(c.owned), "wardrobe.json:shinies": share({}), "wardrobe.json:kinds": share(c.kinds), "wardrobe.json:months": share({}) }
    });
}
const file = (doc, f = "wardrobe.json") => B.fileOf(JSON.parse(doc), f);
const view = (doc, day = DAY) => JSON.parse(B.tinView(doc, me, day));
const buy = (doc, n = 1, o = {}) => JSON.parse(B.tinBuy(doc, o.kind ?? "main", n, o.turn ?? view(doc, o.day).turn, me, NOW, o.day ?? DAY));
const open = (doc, n = 1, o = {}) => JSON.parse(B.tinOpen(doc, o.kind ?? "main", n, o.turn ?? view(doc, o.day).turn, me, NOW, o.day ?? DAY, o.hour ?? 12, o.wx ?? ""));
const count = m => Object.values(m || {}).reduce((a, b) => a + b, 0);

{ // buying: paid once, and never on credit
    const doc = club(), got = buy(doc, 2).doc, w = file(got);
    assert.equal(w.beans, 100 - 2 * S.TIN);
    assert.equal(w.tins, 5);
    assert.equal(file(got, "club.json").stats.buys, 4);
    assert.equal(w.earned, 900, "beans spent are not beans lost from what was earned");
    assert.equal(buy(doc, 5), null, "125 beans asked, 100 there");
    assert.equal(buy(club({ beans: S.TIN - 0.5 })), null);
    for (const n of [0, -1, 1.5, NaN]) assert.equal(buy(doc, n), null, `${n} tins`);
    // the same order twice (a double tap): the second finds its turn gone
    const turn = view(doc).turn;
    assert.equal(buy(buy(doc, 1, { turn }).doc, 1, { turn }), null);
}
{ // one tin
    const doc = club(), r = open(doc), w = file(r.doc), c = file(r.doc, "club.json"), g = r.one;
    assert.equal(w.tins, 2 + (r.up?.tins ?? 0));
    assert.equal(r.left, w.tins);
    assert.equal(w.opened, 51);
    assert.equal(count(w.owned), 2);
    assert.equal(w.owned[g.id], (g.id === "house" ? 1 : 0) + 1);
    assert.equal(c.xp, g.xp);
    assert.equal(c.stats.xpGained, g.xp);
    assert.equal(w.gotOn[g.id], DAY);
    assert.equal(w.months["2026-06"], 1);
    assert.equal(w.beans, 100 + g.beans + (r.up?.beans ?? 0));
    assert.equal(g.reel.length, 48);
    assert.deepEqual(g.reel[g.win].look, JSON.parse(JSON.stringify(S.dress(S.look(g.id, g.shiny), {}))), "the strip stops at the skin drawn");
    const turn = view(doc).turn;
    assert.equal(open(open(doc, 1, { turn }).doc, 1, { turn }), null, "the same order twice opens one tin");
    assert.equal(open(club({ tins: 0 })), null);
}
{ // several tins, and the counts agree with the haul
    const r = open(club({ tins: 40 }), 30), w = file(r.doc), h = r.haul;
    assert.equal(h.n, 30);
    assert.equal(h.rows.reduce((a, x) => a + x.n, 0), 30);
    assert.equal(count(w.owned), 31);
    assert.equal(w.opened, 80);
    assert.equal(w.tins, 10 + (r.up?.tins ?? 0));
    assert.equal(w.beans, 100 + h.beans + (r.up?.beans ?? 0));
    assert.equal(w.earned, 900 + h.beans + (r.up?.beans ?? 0));
    assert.equal(w.days?.[DAY] ?? 0, h.beans + (r.up?.beans ?? 0));
    assert.equal(count(w.shinies), h.rows.filter(x => x.shiny).reduce((a, x) => a + x.n, 0));
    assert.equal(open(club({ tins: 4 }), 10).haul.n, 4, "no more than there are");
}
{ // levels: every one reached pays its perks, once
    const r = open(club({ tins: 1600 }), 1500), c = file(r.doc, "club.json"), L = C.levelOf(c.xp, C.need);
    let beans = 0, tins = 0;
    for (let l = C.levelOf(0, C.need) + 1; l <= L; l++) { beans += C.perks(l).beans; tins += C.perks(l).tins; }
    assert.ok(L > 5);
    assert.deepEqual(r.up, { level: L, beans, tins });
    assert.equal(file(r.doc).tins, 100 + tins);
    assert.equal(file(r.doc).beans, 100 + r.haul.beans + beans);
}
{ // happy hour doubles the XP; a wet day's tins draw from the rain; the odd hours count once
    const happy = C.happyOf(DAY), r = open(club({ tins: 20 }), 20, { hour: happy });
    assert.equal(file(r.doc, "club.json").xp, 2 * r.haul.xp);
    let rain = 0;
    for (const x of open(club({ tins: 400 }), 400, { wx: "rain" }).haul.rows) if (S.byId[x.id].pool === "wx-rain") rain += x.n;
    assert.ok(rain > 40 && rain < 180, `${rain} of 400 from the rain`);
    assert.ok(open(club({ tins: 50 }), 50, { wx: "hail" }).haul.rows.every(x => S.byId[x.id].pool === "main"), "an unknown weather draws from the café's own");
    const night = open(open(club(), 1, { hour: 3 }).doc, 1, { hour: 3 });
    assert.equal(file(night.doc, "club.json").stats.night, 1);
}
{ // a holiday's tin: only in its week, at Club.qml's price less the gifts
    const holiday = "2026-10-31", kind = S.holidaysOn(new Date(2026, 9, 31), "")[0], gift = Object.values(G.byId).find(g => g.effect === "holiday").id;
    assert.ok(kind);
    assert.equal(buy(club(), 1, { kind }), null);
    const doc = club({ gifts: { [gift]: 3 } }), got = buy(doc, 2, { kind, day: holiday }).doc;
    assert.equal(file(got).beans, 100 - 2 * (B.HOLIDAY_TIN - 3));
    assert.equal(file(got).kinds[kind], 2);
    assert.equal(file(got, "club.json").stats.holidayBuys, 2);
    const r = open(got, 2, { kind }); // the week over: still there to open
    assert.equal(file(r.doc).kinds?.[kind] ?? 0, 0);
    assert.equal(file(r.doc, "club.json").stats.holidayTins, 2);
    assert.ok(r.haul.rows.every(x => S.byId[x.id].pool === kind));
    assert.ok(!view(r.doc).tins.some(t => t.id === kind) && view(got).tins.find(t => t.id === kind).price === 0);
}
{ // the laptop buys and opens at the same time: both survive, in either order
    const doc = club(), phone = open(buy(doc).doc), lap = JSON.parse(doc);
    Merge.bump(lap, "wardrobe.json:beans", "laptop", -S.TIN);
    Merge.bump(lap, "wardrobe.json:tins", "laptop", 1);
    Merge.bumpMap(lap, "wardrobe.json:owned", "laptop", { house: 1 });
    const a = B.syncMerge(phone.doc, JSON.stringify(lap)), b = B.syncMerge(JSON.stringify(lap), phone.doc);
    for (const m of [a, b]) {
        assert.equal(file(m).beans, 100 - 2 * S.TIN + phone.one.beans + (phone.up?.beans ?? 0));
        assert.equal(file(m).tins, 4 + (phone.up?.tins ?? 0));
        assert.equal(count(file(m).owned), 3);
    }
    // a sync coming in doesn't stop the order on screen, and doesn't let an old one through
    assert.ok(buy(B.syncMerge(doc, JSON.stringify(lap)), 1, { turn: view(doc).turn }));
    assert.equal(buy(a, 1, { turn: view(doc).turn }), null);
}
{ // a laptop still on sync v1 keeps the tins as a plain field: nothing is bought or opened until it has moved over
    const d = JSON.parse(club());
    delete d.counters["wardrobe.json:tins"];
    d.fields["wardrobe.json:tins"] = field(3);
    assert.equal(view(JSON.stringify(d)), null);
    assert.equal(B.tinOpen(JSON.stringify(d), "main", 1, 0, me, NOW, DAY, 12, ""), "null");
    assert.equal(B.tinBuy('{"fields":{},"counters":{}}', "main", 1, 0, me, NOW, DAY), "null");
}
console.log("tins: all checks pass");
