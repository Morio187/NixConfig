// The phone's tins (cat-bridge.js tinView, tinBuy, tinOpen) against the laptop's rules, on made-up docs.
// Run: node android/tools/tins-test.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const bundle = createRequire(import.meta.url)("./bundle.js");
const B = new Function(`${bundle}\nreturn { catLook, catWorn, accView, setsView, setTrick, postView, accBuy, accWear, wearShiny, S, C, G, Merge, HOLIDAY_TIN, fileOf, clubView, syncMerge, tinView, tinBuy, tinOpen, tradeView, tinTrade, tinSell, tinRoast, tinWish };`)();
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
    assert.deepEqual([view(r.doc, "2027-01-05").diary.length, view(r.doc, "2027-01-05").diary[4], view(r.doc, "2027-01-05").diary[11]], [12, { m: 6, n: 1 }, { m: 1, n: 0 }]);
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
// ---- trade-ins, sales, roasts and wishes ----
const deal = (doc, o = {}) => JSON.parse(B.tradeView(doc, me, o.day ?? DAY));
const act = (fn, doc, kind, n = 1, o = {}) => JSON.parse(B[fn](doc, kind, n, o.turn ?? deal(doc).turn, me, NOW, DAY, o.hour ?? 12, ""));
const ofTier = t => S.list.filter(s => s.tier === t && s.pool === "main" && s.id !== "house").map(s => s.id);
const [c1, c2, c3] = ofTier("common");
{ // one trade-in: five spares go, one skin of the tier above comes, one plain copy of each stays
    const doc = club({ owned: { [c1]: 4, [c2]: 4 } }), v = deal(doc);
    assert.equal(v.tiers[0].spare, 6);
    assert.equal(v.trades, 1);
    const r = act("tinTrade", doc, "common"), w = file(r.doc), g = r.one, c = file(r.doc, "club.json");
    assert.equal(count(w.owned), 4);
    assert.ok(w.owned[c1] >= 1 && w.owned[c2] >= 1);
    assert.equal(S.byId[g.id].tier, S.tiers[1].id);
    assert.ok(g.isNew);
    assert.equal(w.gotOn[g.id], DAY);
    assert.equal(c.xp, g.xp);
    assert.equal(c.stats.trades, 1);
    assert.equal(r.left, 0);
    assert.equal(g.reel.length, 48);
    assert.equal(act("tinTrade", r.doc, "common", 1, { turn: v.turn }), null, "the same trade twice");
    assert.equal(act("tinTrade", club({ owned: { [c1]: 5 } }), "common"), null, "four spares are too few");
    for (const t of ["insanity", "mythic", "nope"]) assert.equal(act("tinTrade", doc, t), null, t);
}
{ // all of them at once agrees with the count promised
    const doc = club({ owned: { [c1]: 31, [c2]: 1 } }), v = deal(doc), r = act("tinTrade", doc, "all"), w = file(r.doc);
    assert.ok(v.trades >= 6 && r.haul.n >= v.trades);
    assert.equal(r.haul.trade, true);
    assert.equal(count(w.owned), 32 - 4 * r.haul.n);
    assert.equal(file(r.doc, "club.json").stats.trades, r.haul.n);
    assert.equal(act("tinTrade", club(), "all"), null);
}
{ // a sale: never the last plain copy, and only as many as the button said
    const doc = club({ owned: { [c1]: 4, [c2]: 1 } }), v = deal(doc), r = act("tinSell", doc, "all", v.sale.n), w = file(r.doc);
    assert.equal(v.sale.n, 3);
    assert.equal(w.owned[c1], 1);
    assert.equal(w.owned[c2], 1);
    assert.equal(w.beans, 100 + v.sale.beans);
    assert.equal(w.earned, 900 + v.sale.beans);
    assert.equal(w.days[DAY], v.sale.beans);
    assert.equal(deal(club({ owned: { house: 9 } })).sale.n, 0, "the skin worn is not for sale");
    assert.equal(act("tinSell", doc, "all", 2), null, "the button said something else");
    assert.equal(act("tinSell", r.doc, "all", 3, { turn: v.turn }), null, "the same sale twice");
}
{ // a roast takes ten and needs eleven
    const doc = club({ owned: { [c1]: 11, [c2]: 10 } }), r = act("tinRoast", doc, c1), w = file(r.doc);
    assert.equal(w.owned[c1], 1);
    assert.equal(w.beans, 100 + S.roastBeans(c1));
    assert.equal(act("tinRoast", doc, c2), null);
    assert.equal(act("tinRoast", doc, "nope"), null);
    const v = deal(doc), a = act("tinRoast", doc, "all", v.roast.n);
    assert.equal(file(a.doc).beans, 100 + v.roast.beans);
    assert.equal(act("tinRoast", r.doc, c1, 1, { turn: v.turn }), null);
}
{ // wishes: three at most, only what a tin can hold and the café lacks
    let doc = club({ owned: { [c1]: 1 } });
    assert.equal(act("tinWish", doc, c1), null, "already won");
    const secret = S.list.find(s => !S.pools[s.pool]);
    if (secret) assert.equal(act("tinWish", doc, secret.id), null);
    const four = ofTier("rare").slice(0, 4);
    for (const x of four.slice(0, 3)) doc = act("tinWish", doc, x).doc;
    assert.deepEqual(deal(doc).wish, four.slice(0, 3));
    assert.equal(act("tinWish", doc, four[3]), null, "the list is full");
    assert.deepEqual(deal(act("tinWish", doc, four[1]).doc).wish, [four[0], four[2]]);
    assert.deepEqual(deal(act("tinWish", doc, "none").doc).wish, []);
}
{ // the café's cat wears its accessories, and is shiny only in the skin worn shiny and won shiny
    const doc = JSON.parse(club({ owned: { [c1]: 2 } })), set = (k, v) => doc.fields["wardrobe.json:" + k] = field(v);
    const worn = id => B.catWorn(id, JSON.stringify(doc)), plain = B.catLook(c1, false);
    assert.equal(B.catWorn(c1, ""), plain, "never paired");
    set("equipped", c1); set("equippedShiny", true); set("wearing", {});
    assert.equal(worn(c1), plain, "no shiny won");
    doc.counters["wardrobe.json:shinies"] = share({ [c1]: 1 });
    assert.equal(worn(c1), B.catLook(c1, true));
    assert.equal(worn(c2), B.catLook(c2, false));
    const hat = S.accessories.find(a => a.slot === "head").id;
    set("equippedShiny", false); set("wearing", { head: { id: hat, c: "#c0392b" } });
    assert.notEqual(worn(c1), plain);
}

{ // the accessories: bought once, only with the beans for it; worn only when owned and in its own slot
    let doc = club({ beans: 700 });
    const see = d => JSON.parse(B.accView(d, "phone", DAY)), order = (fn, d, kind) => { const r = B[fn](d, kind, 1, 0, "phone", NOW, DAY, 12, ""); return r === "null" ? null : JSON.parse(r).doc; };
    const hat = S.accessories.find(a => a.slot === "head" && a.price === 300), face = S.accessories.find(a => a.slot === "face" && a.price === 300), dear = S.accessories.find(a => a.price > 700);
    const [red, green] = S.gearColours;
    assert.equal(see(doc).have, 0);
    assert.equal(see(doc).slots.flatMap(t => t.items).length, S.accessories.length);
    assert.equal(order("accBuy", doc, dear.id), null, "too dear");
    assert.equal(order("accWear", doc, `head|${hat.id}|${red}`), null, "not owned");
    doc = order("accBuy", doc, hat.id);
    assert.equal(see(doc).beans, 700 - hat.price);
    assert.deepEqual(see(doc).wearing, { head: { id: hat.id, c: red } });
    assert.equal(order("accBuy", doc, hat.id), null, "bought once");
    doc = order("accBuy", doc, face.id);
    assert.deepEqual(Object.keys(see(doc).wearing).sort(), ["face", "head"]);
    assert.equal(see(doc).have, 2);
    assert.equal(order("accWear", doc, `neck|${hat.id}|${red}`), null, "a hat is no scarf");
    assert.equal(order("accWear", doc, `head|${hat.id}|url(x)`), null);
    doc = order("accWear", doc, `head|${hat.id}|${green}`);
    assert.equal(see(doc).slots[0].c, green);
    doc = order("accWear", doc, "head||");
    assert.deepEqual(Object.keys(see(doc).wearing), ["face"]);
    assert.equal(see(doc).have, 2);
    const w = JSON.parse(doc); w.fields["wardrobe.json:equipped"] = field(c1);
    assert.equal(order("wearShiny", JSON.stringify(w), c1), null, "no shiny won");
    w.counters["wardrobe.json:shinies"] = share({ [c1]: 1 });
    const shiny = order("wearShiny", JSON.stringify(w), c1);
    assert.equal(JSON.parse(shiny).fields["wardrobe.json:equippedShiny"].v, true);
    assert.equal(JSON.parse(order("wearShiny", shiny, c1)).fields["wardrobe.json:equippedShiny"].v, false);
    assert.equal(order("wearShiny", shiny, c2), null, "not the one worn");
}

{ // quests and the daily order: counted from their base, a paid one stays full
  const q = B.C.questsOf("2026-12-21"), o = B.C.orders[0];
  const doc = JSON.stringify({ fields: Object.fromEntries(Object.entries({ "club.json:questWeek": "2026-12-21", "club.json:questBase": { [q[0].key]: 5, [q[1].key]: 0 }, "club.json:questPaid": [q[1].id],
    "club.json:orderId": o.id, "club.json:orderDay": "2026-12-22", "club.json:orderBase": 1, "club.json:orderPaid": false, "club.json:themes": [], "club.json:regulars": {}, "club.json:gifts": {}, "club.json:letters": [], "club.json:furniture": [], "club.json:told": [] }).map(([k, v]) => [k, { v, t: 1, d: "laptop" }])),
    counters: Object.fromEntries(Object.entries({ "club.json:xp": 10, "club.json:catXp": 0, "club.json:stats": { [q[0].key]: 6, [o.key]: 3, ...(q[0].key === o.key && { [o.key]: 6 }) }, "wardrobe.json:owned": { house: 1 } }).map(([k, n]) => [k, { laptop: { n, s: 1 } }])) });
  const v = JSON.parse(B.clubView(doc));
  assert.equal(v.quests.length, 3); assert.equal(v.quests[0].at, 1); assert.equal(v.quests[1].at, q[1].n); assert.ok(v.quests[1].paid && !v.quests[0].paid);
  assert.equal(v.order.id, o.id); assert.equal(v.order.at, 2); assert.equal(v.orderDay, "2026-12-22");
}
{ // post: newest letter first, gifts under what they add to
  const v = JSON.parse(B.postView(JSON.stringify({ fields: { "club.json:letters": { v: [{ i: 0, day: "2026-12-01", read: true }, { i: 1, day: "2026-12-02", read: false }], t: 1, d: "laptop" }, "club.json:gifts": { v: { g0: 3 }, t: 1, d: "laptop" } }, counters: {} })));
  assert.deepEqual(v.letters.map(l => l.i), [1, 0]); assert.ok(v.letters.every(l => l.from && l.body));
  const luck = v.gifts.find(g => g.id === "luck"); assert.deepEqual(luck.mine.map(g => g.n), [3]); assert.ok(luck.now > 0);
  assert.equal(JSON.parse(B.postView('{"fields":{},"counters":{}}')).letters.length, 0);
}
{ // sets: only a finished one's trick switches, and it counts one switch
  const st = B.S.sets[0], own = ids => JSON.stringify({ fields: {}, counters: Object.fromEntries(Object.entries({ "club.json:xp": 10, "club.json:stats": { buys: 1 }, "wardrobe.json:beans": 5, "wardrobe.json:owned": Object.fromEntries(ids.map(i => [i, 1])) }).map(([k, n]) => [k, { laptop: { n, s: 1 } }])) });
  const see = d => JSON.parse(B.setsView(d, "phone", "2026-12-22")).sets, go = d => B.setTrick(d, st.id, 1, 0, "phone", 9, "2026-12-22");
  assert.equal(see(own(st.skins.slice(1)))[0].have, st.skins.length - 1); assert.equal(go(own(st.skins.slice(1))), "null");
  const on = JSON.parse(go(own(st.skins))).doc;
  assert.ok(see(on)[0].on); assert.equal(B.Merge.totals(JSON.parse(on), "club.json:stats").toggles, 1);
  assert.ok(!see(JSON.parse(go(on)).doc)[0].on);
  assert.ok(see(on).every(x => x.reward && !/undefined/.test(x.reward)));
}
console.log("tins: all checks pass");
