// The phone's tins (cat-bridge.js tinView, tinBuy, tinOpen) against the laptop's rules, on made-up docs.
// Run: node android/tools/tins-test.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const bundle = createRequire(import.meta.url)("./bundle.js");
const B = new Function(`${bundle}\nreturn { placeToys, placeToy, placeFling, placeTidy, toysTidy, placeCount, dockCount, placeGift, placeGiftTake, roomView, fishCast, fishReel, roomBuy, roomShelf, roomStar, jarPut, jarTake, nameCat, setBirthday, catLook, catWorn, accView, setsView, setTrick, postView, accBuy, accWear, wearShiny, S, C, G, Merge, HOLIDAY_TIN, fileOf, clubView, syncMerge, counterView, counterServe, counterPull, counterSteam, K, tinView, tinBuy, tinOpen, tinAllStart, tinAllStep, tinAllEnd, tradeView, tinTrade, tinSell, tinSellShiny, tinRoast, tinWish };`)();
const { S, C, G, Merge } = B;
const me = "phone-1", DAY = "2026-06-10", NOW = 1000; // no holiday on
const field = v => ({ v, t: 1, d: "laptop" }), share = n => ({ laptop: { n, s: 1 } });
function club(o = {}) {
    const c = { beans: 100, tins: 3, xp: 0, owned: { house: 1 }, kinds: {}, gifts: {}, opened: 50, sinceLegend: 0, ...o };
    return JSON.stringify({
        fields: { "club.json:gifts": field(c.gifts), "club.json:birthday": field(""), "wardrobe.json:sinceLegend": field(c.sinceLegend), "wardrobe.json:gotOn": field({}), "wardrobe.json:wish": field([]) },
        counters: { "club.json:xp": share(c.xp), "club.json:catXp": share(0), "club.json:stats": share({ buys: 2 }), "wardrobe.json:beans": share(c.beans), "wardrobe.json:tins": share(c.tins),
            "wardrobe.json:opened": share(c.opened), "wardrobe.json:earned": share(900), "wardrobe.json:owned": share(c.owned), "wardrobe.json:shinies": share(c.shinies ?? {}), "wardrobe.json:kinds": share(c.kinds), "wardrobe.json:months": share({}) }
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
const act = (fn, doc, kind, n = 1, o = {}) => JSON.parse(B[fn](doc, kind, n, o.turn ?? deal(doc).turn, me, NOW, DAY, o.hour ?? 12, "", o.beans));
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
    assert.equal(act("tinSell", doc, "all", 4), null, "the button said more than there is (fewer is a partial sale)");
    assert.equal(act("tinSell", r.doc, "all", 3, { turn: v.turn }), null, "the same sale twice");
}
{ // spare shinies: every one past the first of a skin, 10x a plain duplicate; the plain copies and the other sales stay as they were
    const doc = club({ owned: { [c1]: 6, [c2]: 3 }, shinies: { [c1]: 4, [c2]: 1 } }), v = deal(doc);
    assert.equal(v.shinySale.n, 3);
    assert.equal(v.shinySale.beans, 3 * 10 * B.S.tierOf[B.S.byId[c1].tier].beans);
    assert.equal(v.sale.n, 2, "Sell all duplicates still sells only plain spares (one each of c1 and c2)");
    const r = act("tinSellShiny", doc, "all", 3), w = file(r.doc);
    assert.equal(r.n, 3);
    assert.deepEqual([w.owned[c1], w.shinies[c1], w.owned[c2], w.shinies[c2]], [3, 1, 3, 1]);
    assert.equal(w.owned[c1] - w.shinies[c1], 2, "the plain copies stay");
    assert.equal(w.beans, 100 + v.shinySale.beans);
    assert.equal(act("tinSellShiny", doc, "all", 4), null, "the button said more than there is (fewer is a partial sale)");
    assert.equal(act("tinSellShiny", r.doc, "all", 3, { turn: v.turn }), null, "the same sale twice");
    // one skin's
    const one = act("tinSellShiny", doc, c1, 3), w1 = file(one.doc);
    assert.deepEqual([w1.owned[c1], w1.shinies[c1]], [3, 1]);
    // the skin shown per skin in the collection
    const full = JSON.parse(doc); for (const [k, v] of Object.entries({ themes: [], regulars: {}, letters: [], furniture: [], told: [] })) full.fields["club.json:" + k] = field(v);
    const sk = JSON.parse(B.clubView(JSON.stringify(full))).skins.find(x => x.id === c1);
    assert.deepEqual([sk.shinySell, sk.shinyBeans], [3, v.shinySale.beans]);
    // the worn skin keeps its shinies
    assert.equal(deal(club({ owned: { house: 5 }, shinies: { house: 5 } })).shinySale.n, 0);
    // past 32 bits
    const big = club({ owned: { [c1]: 3_000_000_123 }, shinies: { [c1]: 11_718_751 } }), vb = deal(big), rb = act("tinSellShiny", big, "all", vb.shinySale.n), wb = file(rb.doc);
    assert.equal(vb.shinySale.n, 11_718_750);
    assert.deepEqual([wb.owned[c1], wb.shinies[c1]], [3_000_000_123 - 11_718_750, 1]);
}
{ // some of them (the phone's typed amount): the commonest tier first, exactly as many as asked or none; the price in steps by tier
    const [u1] = ofTier("uncommon"), doc = club({ owned: { [c1]: 4, [c2]: 2, [u1]: 3 }, shinies: { [u1]: 3 } }), v = deal(doc);
    assert.deepEqual([v.sale.n, v.sale.steps], [4, [[4, 1]]]);
    assert.deepEqual(v.shinySale.steps, [[2, 20]]);
    const r = act("tinSell", doc, "all", 2), w = file(r.doc);
    assert.deepEqual([r.n, r.beans, w.owned[c1] + w.owned[c2], w.beans], [2, 2, 4, 102]);
    assert.equal(act("tinSell", doc, "all", 5), null, "above the maximum: nothing, not the four there are");
    assert.equal(act("tinSell", doc, "all", 0), null);
    const s = act("tinSellShiny", doc, u1, 1), ws = file(s.doc);
    assert.deepEqual([s.n, s.beans, ws.shinies[u1], ws.owned[u1]], [1, 20, 2, 2]);
    assert.equal(act("tinSellShiny", doc, u1, 3), null, "the last shiny stays");
    // the beans the question told: paid as told, or nothing; a sync that brings more commons changes what 2 of them pay
    assert.equal(act("tinSell", doc, "all", 2, { beans: 2 }).beans, 2);
    assert.equal(act("tinSell", doc, "all", 2, { beans: 3 }), null, "another price than told");
    const asked = club({ owned: { [c1]: 2, [u1]: 3 } }), q = deal(asked), synced = club({ owned: { [c1]: 4, [u1]: 3 } });
    assert.deepEqual([q.sale.n, q.sale.beans], [3, 5]);
    assert.equal(act("tinSell", synced, "all", 3, { beans: q.sale.beans }), null, "three commons now: 3 beans, not the 5 told");
    assert.equal(act("tinSellShiny", doc, u1, 1, { beans: 20 }).beans, 20);
    assert.equal(act("tinSellShiny", doc, u1, 1, { beans: 10 }), null);
    const mix = deal(club({ owned: { [c1]: 3, [u1]: 2, [c2]: 2 } })).sale.steps;
    assert.deepEqual(mix, [[3, 1], [1, 2]], "commonest first, one step a tier");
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
  for (const l of v.letters) assert.ok(l.card.town && l.card.sky && l.card.land && l.card.who, "a postcard's town, light and land");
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
{ // the profile's own: the bean jar, the cat's name, the birthday
    const order = (fn, d, kind = "", n = 1) => { const r = B[fn](d, kind, n, 0, me, NOW, DAY, 12, ""); return r === "null" ? null : JSON.parse(r).doc; };
    const doc = club({ beans: 700 }), full = order("jarPut", doc, "", 500), c = file(full, "club.json");
    assert.deepEqual([file(full).beans, c.jar, c.jarFresh], [200, 500, 500]);
    assert.equal(order("jarPut", full, "", 201), null);
    for (const n of [0, -5, 1.5, NaN]) assert.equal(order("jarPut", doc, "", n), null, `${n} beans`);
    const back = order("jarTake", full);
    assert.deepEqual([file(back).beans, file(back).earned, file(back, "club.json").jar, file(back, "club.json").jarFresh], [700, 900, 0, 0]);
    assert.equal(order("jarTake", back), null); assert.equal(order("jarTake", doc), null);
    assert.equal(file(order("nameCat", doc, "  Mochi the very long one "), "club.json").catName, "Mochi the very l");
    assert.equal(file(order("setBirthday", doc, "02-29"), "club.json").birthday, "02-29");
    assert.equal(file(order("setBirthday", doc, "soon"), "club.json").birthday, "");
    const whole = JSON.parse(full);
    for (const k of ["themes", "told", "found", "regulars", "furniture", "letters"]) whole.fields[`club.json:${k}`] = field([]);
    const seen = JSON.parse(B.clubView(JSON.stringify(whole)));
    assert.deepEqual([seen.jar, seen.jarNext, seen.streak, seen.streakAt[0], seen.receipt], [500, 0, 0, 7, null], "fresh beans earn nothing yet");
}
{ // the back room: a cast an hour, the furniture on its shelf, a star from level 30
    const order = (fn, d, kind = "", now = 1e10) => { const r = B[fn](d, kind, 1, 0, me, now, DAY, 12, ""); return r === "null" ? null : JSON.parse(r); };
    const see = d => JSON.parse(B.roomView(d, me, DAY)), cafe = d => file(d, "club.json");
    const doc = club({ beans: 100000 }), cast = order("fishCast", doc).doc;
    assert.equal(cafe(cast).fishAt, 1e10); assert.equal(order("fishCast", cast, "", 1e10 + 3599999), null); assert.ok(order("fishCast", cast, "", 1e10 + 3600000));
    assert.equal(order("fishReel", doc), null, "no line out"); assert.equal(order("fishReel", cast, "", 1e10 + 60000), null, "long gone");
    let tins = 0;
    for (let i = 0; i < 400; i++) {
        const got = order("fishReel", cast, "", 1e10 + 5000), w = file(got.doc);
        assert.ok(got.tin ? got.beans === 0 : got.beans >= 5 && got.beans <= 40);
        assert.deepEqual([w.beans, w.earned, w.tins, cafe(got.doc).stats.fish], [100000 + got.beans, 900 + got.beans, 3 + (got.tin ? 1 : 0), 1]);
        tins += got.tin;
    }
    assert.ok(tins > 2 && tins < 60, `${tins} tins of 400`);
    let d = doc;
    for (const f of B.C.furniture.slice(0, 7)) d = order("roomBuy", d, f.id).doc;
    const ids = B.C.furniture.slice(0, 7).map(f => f.id), spent = B.C.furniture.slice(0, 7).reduce((n, f) => n + f.price, 0);
    assert.deepEqual(cafe(d).furniture, ids); assert.equal(file(d).beans, 100000 - spent); assert.equal(order("roomBuy", d, ids[0]), null, "owned");
    assert.equal(order("roomBuy", club({ beans: 1 }), ids[0]), null); assert.equal(order("roomBuy", doc, "sofa?"), null);
    assert.ok(cafe(d).shelf.length > 0 && cafe(d).shelf.length <= B.C.spots); assert.equal(see(d).more, 0);
    const none = order("roomShelf", d, "none").doc; assert.deepEqual(cafe(none).shelf, []); assert.equal(see(none).out, 0);
    assert.deepEqual(cafe(order("roomShelf", none, "all").doc).shelf, B.C.placeAll([], ids).ids);
    const one = order("roomShelf", none, ids[0]).doc; assert.deepEqual(cafe(one).shelf, [ids[0]]); assert.deepEqual(cafe(order("roomShelf", one, ids[0]).doc).shelf, []);
    assert.equal(order("roomShelf", none, B.C.furniture[9].id), null, "not bought");
    assert.ok(see(d).furniture.every(f => f.art.length > 0), "every piece has its drawing");
    assert.equal(order("roomStar", doc), null);
    const up = order("roomStar", club({ xp: B.C.need(30) + 7 })).doc;
    assert.deepEqual([cafe(up).stars, cafe(up).xp, file(up).beans], [1, 0, 1100]);
}
{ // the cat's place: the toys that are owned, putting them away, and what playing counts
    const doc = (own, more = {}) => { const d = JSON.parse(club()); d.fields["club.json:furniture"] = field(own); Object.assign(d.fields, more); return JSON.stringify(d); };
    const toys = d => JSON.parse(B.placeToys(d)), cafe = r => file(JSON.parse(r).doc, "club.json");
    assert.deepEqual(toys(club()), { away: false, toys: [] });
    const all = toys(doc(B.C.furniture.map(f => f.id).concat(["sofa?"])));
    assert.equal(all.toys.length, B.C.furniture.length); assert.ok(all.toys.every(f => f.s > 0 && f.w > 0 && f.b >= 0));
    for (const f of B.C.furniture) for (const s of [B.placeToy(f.id, 1), B.placeFling(f.id, -1)]) assert.ok(JSON.parse(s).length && JSON.parse(s).every(x => typeof (x.d ?? x.h) === "number"), f.id);
    assert.ok(JSON.parse(B.placeFling("yarn", 1)).length > JSON.parse(B.placeFling("box", 1)).length, "tangled in the yarn");
    assert.ok(JSON.parse(B.placeTidy(true)).length && JSON.parse(B.placeTidy(false)).length);
    const away = B.toysTidy(doc(["yarn"]), true, me, NOW, DAY);
    assert.equal(cafe(away).toysAway, true); assert.equal(toys(JSON.parse(away).doc).away, true);
    assert.equal(B.toysTidy(JSON.parse(away).doc, true, me, NOW, DAY), "null"); assert.equal(cafe(B.toysTidy(JSON.parse(away).doc, false, me, NOW + 1, DAY)).toysAway, false);
    const got = B.placeCount(club(), '{"toyPlays":2,"lasers":1}', '["placeSun"]', me, DAY);
    assert.deepEqual([cafe(got).stats.toyPlays, cafe(got).stats.lasers, cafe(got).stats.placeSun, cafe(got).stats.buys], [2, 1, 1, 2]);
    assert.equal(B.placeCount(JSON.parse(got).doc, "{}", '["placeSun"]', me, DAY), "null", "once is once");
    assert.equal(B.placeCount('{"fields":{},"counters":{}}', '{"toyPlays":1}', "[]", me, DAY), "null", "nothing synced");
}
{ // the dock cat counts through placeCount as the bar's cat does (CafeCat.qml, Club.pet): pets add up, pet3 and moonZoomies once
    const cafe = r => file(JSON.parse(r).doc, "club.json");
    const got = B.placeCount(club(), '{"pets":3}', '["pet3","moonZoomies"]', me, DAY);
    assert.deepEqual([cafe(got).stats.pets, cafe(got).stats.pet3, cafe(got).stats.moonZoomies], [3, 1, 1]);
    const again = B.placeCount(JSON.parse(got).doc, '{"pets":1}', '["pet3","moonZoomies"]', me, DAY);
    assert.deepEqual([cafe(again).stats.pets, cafe(again).stats.pet3, cafe(again).stats.moonZoomies], [4, 1, 1], "once stays at one");
    assert.equal(B.placeCount(JSON.parse(got).doc, "{}", '["pet3","moonZoomies"]', me, DAY), "null", "nothing new");
    assert.equal(B.placeCount('{"fields":{},"counters":{}}', '{"pets":1}', '["pet3"]', me, DAY), "null", "nothing synced");
}
{ // the dock cat's pets also cheer it and teach it, each as Club.pet: cheer(4), then catGain(2) by the mood after it
    const doc = (o = {}) => { const d = JSON.parse(club()); d.fields["club.json:mood"] = field(o.mood ?? 50); d.counters["club.json:catXp"] = share(o.catXp ?? 0);
        if (o.stats) d.counters["club.json:stats"] = share(o.stats); return JSON.stringify(d); };
    const pet = (d, n, once = "[]") => JSON.parse(B.dockCount(d, JSON.stringify({ pets: n }), once, me, NOW, DAY)), cafe = r => file(r.doc, "club.json");
    let a = cafe(pet(doc({ mood: 50 }), 1));
    assert.deepEqual([a.stats.pets, a.mood, a.catXp, a.stats.catXpGained, a.stats.joy, a.stats.grumpy], [1, 54, 2, 2, undefined, undefined]);
    // 4 per pet, and from 65 on a happy cat learns half again faster: 2, 2, 3 (rounded), 3
    a = cafe(pet(doc({ mood: 53 }), 4));
    assert.deepEqual([a.stats.pets, a.mood, a.catXp, a.stats.catXpGained], [4, 69, 10, 10]);
    // capped at 100, overjoyed once even over many pets, and not again once counted
    a = cafe(pet(doc({ mood: 90 }), 5)); assert.deepEqual([a.mood, a.stats.joy, a.catXp], [100, 1, 15]);
    assert.equal(cafe(pet(doc({ mood: 90, stats: { joy: 1 } }), 2)).stats.joy, 1, "joy counts once");
    // still grumpy under 20 after the cheer, once
    assert.deepEqual([cafe(pet(doc({ mood: 10 }), 1)).stats.grumpy, cafe(pet(doc({ mood: 16 }), 1)).stats.grumpy, cafe(pet(doc({ mood: 5, stats: { grumpy: 1 } }), 3)).stats.grumpy], [1, undefined, 1]);
    // a café tin for the 5th cat level, not the 4th
    const at5 = pet(doc({ catXp: C.catNeed(5) - 1 }), 1), at4 = pet(doc({ catXp: C.catNeed(4) - 1 }), 1);
    assert.deepEqual([C.levelOf(cafe(at5).catXp, C.catNeed), file(at5.doc).tins], [5, 4]);
    assert.deepEqual([C.levelOf(cafe(at4).catXp, C.catNeed), file(at4.doc).tins], [4, 3]);
    // no pets: no cheer; the once-flags alone still count
    const z = cafe(JSON.parse(B.dockCount(doc({ mood: 50 }), "{}", '["moonZoomies"]', me, NOW, DAY)));
    assert.deepEqual([z.mood, z.catXp, z.stats.moonZoomies], [50, 0, 1]);
    // not synced, or the cat's XP still a plain field (sync v1): the pets count, nothing more
    assert.equal(B.dockCount('{"fields":{},"counters":{}}', '{"pets":2}', "[]", me, NOW, DAY), "null");
    const v1 = JSON.parse(doc()); delete v1.counters["club.json:catXp"]; v1.fields["club.json:catXp"] = field(10);
    a = cafe(pet(JSON.stringify(v1), 1)); assert.deepEqual([a.stats.pets, a.mood, a.stats.catXpGained], [1, 50, undefined]);
}
{ // the cat's gift in its place: shown and taken only on its day, as Club.qml takeGift, cheer and catGain
    const doc = (o = {}) => {
        const d = JSON.parse(club({ gifts: o.gifts ?? {} }));
        Object.assign(d.fields, { "club.json:gift": field(o.gift ?? "g0"), "club.json:giftDay": field(o.giftDay ?? DAY), "club.json:mood": field(o.mood ?? 50) });
        d.counters["club.json:catXp"] = share(o.catXp ?? 0);
        if (o.stats) d.counters["club.json:stats"] = share(o.stats);
        return JSON.stringify(d);
    };
    const see = d => JSON.parse(B.placeGift(d, me, DAY)), take = d => JSON.parse(B.placeGiftTake(d, me, NOW, DAY)), cafe = r => file(r.doc, "club.json");
    assert.equal(B.placeGift(club(), me, DAY), "null", "no gift");
    assert.equal(B.placeGift(doc({ gift: "" }), me, DAY), "null", "none on the counter today");
    assert.equal(B.placeGift(doc({ gift: "g?" }), me, DAY), "null", "a kind this build doesn't know");
    assert.equal(B.placeGift(doc({ giftDay: "2026-06-09" }), me, DAY), "null", "yesterday's is gone");
    assert.equal(B.placeGiftTake(doc({ giftDay: "2026-06-09" }), me, NOW, DAY), "null");
    assert.deepEqual(see(doc()), { id: "g0", name: "Rusty feather", c: "#b5562f", title: "A gift from the cat · Rusty feather",
        text: "A new kind for the collection. Luck: +1%, 1% of 25% now, for good. Epic or better, likelier in every tin." });
    const named = JSON.parse(doc({ gifts: { g0: 1, g1: 24 } })); named.fields["club.json:catName"] = field("Pip");
    assert.deepEqual([see(JSON.stringify(named)).title, see(JSON.stringify(named)).text], ["A gift from Pip · Rusty feather", "Its luck is already at the 25% cap."]);
    // a valid take: one more of its kind, off the counter, mood +3, one stat, and the cat's XP
    const r = take(doc({ gifts: { g0: 2, g7: 1 }, mood: 50, stats: { buys: 2, gifts: 4 } })), a = cafe(r);
    assert.deepEqual(a.gifts, { g0: 3, g7: 1 }); assert.equal(a.gift, ""); assert.equal(a.giftDay, DAY);
    assert.deepEqual([a.mood, a.stats.gifts, a.catXp, a.stats.catXpGained, a.stats.joy, a.stats.buys], [53, 5, 3, 3, undefined, 2]);
    assert.equal(file(r.doc).tins, 3, "no level 5 crossed");
    assert.equal(B.placeGiftTake(r.doc, me, NOW + 1, DAY), "null", "a second take"); assert.equal(B.placeGift(r.doc, me, DAY), "null", "gone once taken");
    // a happy cat learns faster: the mood after the cheer decides, 65 and up
    for (const [mood, xp] of [[61, 3], [62, 5], [70, 5]]) {
        const t = cafe(take(doc({ mood })));
        assert.deepEqual([t.mood, t.catXp, t.stats.catXpGained], [mood + 3, xp, xp], `mood ${mood}`);
    }
    // overjoyed once, at 88; the mood stops at 100
    assert.equal(cafe(take(doc({ mood: 84 }))).stats.joy, undefined);
    assert.deepEqual([cafe(take(doc({ mood: 85 }))).stats.joy, cafe(take(doc({ mood: 99 }))).mood], [1, 100]);
    assert.equal(cafe(take(doc({ mood: 90, stats: { joy: 1 } }))).stats.joy, 1, "joy counts once");
    // and cheer's other once: still grumpy under 20 after it
    assert.deepEqual([cafe(take(doc({ mood: 16 }))).stats.grumpy, cafe(take(doc({ mood: 17 }))).stats.grumpy, cafe(take(doc({ mood: 5, stats: { grumpy: 1 } }))).stats.grumpy], [1, undefined, 1]);
    // a café tin for every 5th level the cat reaches
    const at5 = take(doc({ catXp: C.catNeed(5) - 1 })), at4 = take(doc({ catXp: C.catNeed(4) - 1 }));
    assert.deepEqual([C.levelOf(cafe(at5).catXp, C.catNeed), file(at5.doc).tins], [5, 4]);
    assert.deepEqual([C.levelOf(cafe(at4).catXp, C.catNeed), file(at4.doc).tins], [4, 3]);
    // not synced yet, or the cat's XP still a plain field (sync v1): nothing
    assert.equal(B.placeGift('{"fields":{},"counters":{}}', me, DAY), "null"); assert.equal(B.placeGiftTake('{"fields":{},"counters":{}}', me, NOW, DAY), "null");
    const v1 = JSON.parse(doc()); delete v1.counters["club.json:catXp"]; v1.fields["club.json:catXp"] = field(10);
    assert.equal(B.placeGiftTake(JSON.stringify(v1), me, NOW, DAY), "null", "catXp a plain field");
}
{ // the dock's second cat, its visitors and its walk (Bar.qml second, Visitor.qml with Club.qml visit and tip, WindowWalk.qml)
    const D = new Function(`${bundle}\nreturn { dockSecond, dockVisitor, dockVisit, dockTip, catRoam, catRoamHome, syncMerge, M };`)();
    const doc = (o = {}) => { const d = JSON.parse(club()); d.fields["club.json:mood"] = field(o.mood ?? 50); d.counters["club.json:catXp"] = share(o.catXp ?? 0);
        for (const k of ["second", "regulars", "letters"]) if (o[k] !== undefined) d.fields["club.json:" + k] = field(o[k]); return JSON.stringify(d); };
    const cafe = r => file(r.doc, "club.json");
    // the second cat from cat level 10, a skin it knows
    assert.equal(D.dockSecond(doc({ second: "espresso", catXp: C.catNeed(10) })), "espresso");
    assert.equal(D.dockSecond(doc({ second: "espresso", catXp: C.catNeed(10) - 1 })), "", "level 9");
    assert.equal(D.dockSecond(doc({ second: "nope?", catXp: C.catNeed(12) })), "");
    assert.equal(D.dockSecond(doc({ catXp: C.catNeed(12) })), "", "none picked");
    // who comes: the fourteen by day, the owl only between 1 and 4 am, one in twenty the courier, a bird
    const seen = h => { const n = {}; for (let i = 0; i < 4000; i++) { const v = JSON.parse(D.dockVisitor(h)); n[v.rare ? "courier" : v.kind] = (n[v.rare ? "courier" : v.kind] || 0) + 1; assert.deepEqual(v.gait, C.gaits[v.move]); } return n; };
    const noon = seen(12), night = seen(2);
    assert.equal(noon.owl, undefined); assert.equal(Object.keys(noon).length, 15, "fourteen kinds and the courier");
    assert.ok(noon.courier > 120 && noon.courier < 300, `courier ${noon.courier} in 4000`);
    assert.ok(night.owl > 1000, `the owl at 2 am: ${night.owl} in 4000`);
    // a hello: as Club.qml visit, cheer(8), catGain(10), gain(5) and 2 beans
    let r = JSON.parse(D.dockVisit(doc(), "frog", false, me, NOW, DAY, 12)), a = cafe(r);
    assert.deepEqual([a.stats.visitors, a.regulars.frog, a.mood, a.catXp, a.xp, file(r.doc).beans, a.stats.rare, file(r.doc).tins], [1, 1, 58, 10, 5, 102, undefined, 3]);
    // the tenth visit of a kind: its first heart, 50 beans
    r = JSON.parse(D.dockVisit(doc({ regulars: { frog: 9 } }), "frog", false, me, NOW, DAY, 12));
    assert.deepEqual([cafe(r).regulars.frog, file(r.doc).beans], [10, 152]);
    // the laptop paid the frog's first heart too while apart: after the merge it is paid once (merge.js ONCE)
    assert.deepEqual(JSON.parse(r.doc).counters["club.json:heartsPaid"][me].n, { "frog:1:50": 1 });
    const lap = JSON.parse(doc({ regulars: { frog: 10 } }));
    lap.counters["club.json:heartsPaid"] = { laptop: { n: { "frog:1:50": 1 }, s: 1 } };
    const was = Object.entries(lap.counters["wardrobe.json:beans"])[0]; lap.counters["wardrobe.json:beans"][was[0]] = { n: was[1].n + 50, s: was[1].s + 1 };
    assert.equal(file(D.syncMerge(r.doc, JSON.stringify(lap))).beans, 152, "one heart, paid once");
    // the courier: a tin and the first letter
    r = JSON.parse(D.dockVisit(doc({ letters: [] }), "bird", true, me, NOW, DAY, 12)); a = cafe(r);
    assert.deepEqual([a.stats.rare, file(r.doc).tins, a.letters], [1, 4, [{ i: 0, day: DAY, read: false }]]);
    assert.equal(D.dockVisit('{"fields":{},"counters":{}}', "frog", false, me, NOW, DAY, 12), "null", "not synced");
    // the tip: 1–5 beans, 10–25 for the courier or the owl, paid as earned
    for (const [big, lo, hi] of [[false, 1, 5], [true, 10, 25]]) for (let i = 0; i < 40; i++) {
        const t = JSON.parse(D.dockTip(doc(), big, me, NOW, DAY, 12));
        assert.ok(t.n >= lo && t.n <= hi, `${big}: ${t.n}`);
        assert.deepEqual([file(t.doc).beans, file(t.doc).earned, cafe(t).xp], [100 + t.n, 900 + t.n, 0]);
    }
    assert.equal(D.dockTip('{"fields":{},"counters":{}}', false, me, NOW, DAY, 12), "null");
    // the walk: up onto the row and back to where it lay; a row too short, none
    const walk = JSON.parse(D.catRoam(-80, -10, -30));
    assert.deepEqual(walk, JSON.parse(JSON.stringify(D.M.roam([{ a: -80, b: -10, y: -30 }]))));
    assert.ok(walk.some(s => s.by <= -30), "up on the row");
    assert.deepEqual(walk.filter(s => s.bx !== undefined).pop().bx, 0, "and home");
    assert.deepEqual(JSON.parse(D.catRoam(-40, -25, -30)), []); assert.ok(JSON.parse(D.catRoam(-40, -16, -30)).length, "a phone row's 24");
    assert.deepEqual(JSON.parse(D.catRoamHome(-30, -30)), JSON.parse(JSON.stringify(D.M.roamHome(-30, -30))));
}
{ // the toys' full drawings (ToyArt.js) and their moves after a knock, for every piece and the room's own
    const B2 = new Function(`${bundle}\nreturn { toyArt, toyTrack, dockShelf, catPick, catGifts, S, A };`)();
    for (const id of B.C.furniture.map(f => f.id).concat(["roomGlow", "roomLamp", "roomPost", "roomBasketBack", "roomBasket"])) {
        const a = JSON.parse(B2.toyArt(id));
        assert.ok(a && a.box.length === 4 && a.parts.length && a.parts.every(p => p.n && p.l.length && p.l.every(l => typeof l.d === "string" && (l.f || l.s))), id);
        for (const d of [1, -1]) {
            const tr = JSON.parse(B2.toyTrack(id, d));
            assert.equal(tr.length, 33, id);
            assert.equal(tr[0], null, `${id} starts at rest`);
            for (const q of tr.filter(q => q)) for (const o of [q].concat(Object.values(q.parts ?? {}))) for (const k of ["x", "y", "r", "sx", "sy", "o"]) assert.ok(o[k] === undefined || Number.isFinite(o[k]), `${id} ${k}`);
        }
    }
    assert.equal(B2.toyArt("sofa?"), "null");
    // a fling (ToyArt.js flight): from the hand's height to the floor dx on, every 1/30 s, landed and still at the end
    const B3 = new Function(`${bundle}\nreturn { toyFlight, roomTrack };`)();
    for (const id of ["yarn", "box", "balloon"]) {
        const fl = JSON.parse(B3.toyFlight(id, 1, 12, 40)), f = B2.A.flight(id, 1, 12, 40);
        assert.equal(fl.length, Math.round(f.ms * 30 / 1000) + 1, id);
        assert.deepEqual([fl[0].x, fl[0].lift], [0, 12], `${id} leaves the hand`);
        assert.deepEqual([fl.at(-1).x, fl.at(-1).lift, fl.at(-1).spin % 360], [1, 0, 0], `${id} lands where it was sent, upright`);
        assert.ok(fl.every(q => ["x", "lift", "spin", "sx", "sy"].every(k => Number.isFinite(q[k]))), id);
    }
    assert.ok(JSON.parse(B3.toyFlight("yarn", 1, 12, 40)).some(q => q.sy < 0.99), "the yarn squashes as it lands");
    // the room's own: each move ends at rest, the lamp lit or out as it was switched
    for (const [w, n] of [["lamp", 31], ["post", 49], ["basket", 19]]) assert.equal(JSON.parse(B3.roomTrack(w, true)).length, n, w);
    const lampOn = JSON.parse(B3.roomTrack("lamp", true)), lampOff = JSON.parse(B3.roomTrack("lamp", false));
    assert.deepEqual([lampOn.at(-1).parts.lit.o, lampOff.at(-1).parts.lit.o, lampOn.at(-1).parts.chain.r], [1, 0, 0]);
    assert.ok(lampOn.some(q => q.parts.chain.y > 1), "the chain is pulled");
    assert.ok(JSON.parse(B3.roomTrack("post", true)).some(q => Math.abs(q.parts.pom.r) > 10), "the pompom swings");
    assert.ok(JSON.parse(B3.roomTrack("basket", true)).some(q => q.y < -1), "the basket hops");
    const shelf = JSON.parse(club()); shelf.fields["club.json:shelf"] = field(["crown", "sofa?", "yarn"]);
    assert.deepEqual(JSON.parse(B2.dockShelf(JSON.stringify(shelf))).map(f => [f.id, f.m]), [["crown", "crowns itself"], ["yarn", ""]]);
    const ctx = JSON.stringify({ month: 5, hour: 12, weather: "clear", day: true });
    assert.ok(Array.from({ length: 300 }, () => JSON.parse(B2.catPick(ctx, "[]", "[]", 60, false, '["crowns itself"]')).n).includes("crowns itself"), "the furniture's trick is drawn");
    // the sets finished and switched on: their rewards in its idle draw, one in eight as on the laptop (CafeCat.qml gifts)
    for (const st of [B2.S.sets.find(x => x.reward.m), B2.S.sets.find(x => !x.reward.m)]) {
        const own = Object.fromEntries(st.skins.map(id => [id, 1])), g = JSON.parse(club({ owned: own }));
        assert.deepEqual(JSON.parse(B2.catGifts(JSON.stringify(g))), [], "finished but off");
        g.fields["club.json:rewardsOn"] = field({ [st.id]: true });
        assert.deepEqual(JSON.parse(B2.catGifts(JSON.stringify(g))), [st.reward]);
        const short = JSON.parse(JSON.stringify(g)); short.counters["wardrobe.json:owned"] = share({ [st.skins[0]]: 1 });
        assert.deepEqual(JSON.parse(B2.catGifts(JSON.stringify(short))), [], "not finished");
        const name = st.reward.m || "reward " + st.reward.t + " " + st.reward.p, gifts = B2.catGifts(JSON.stringify(g));
        const drawn = Array.from({ length: 400 }, () => JSON.parse(B2.catPick(ctx, "[]", "[]", 60, false, "[]", gifts)));
        assert.ok(drawn.some(m => m.n === name && m.s.length), `${st.id}'s reward is drawn`);
    }
}
{ // café themes (Club.qml buyTheme): paid once, never on credit, the renown's not for sale, and not worn by it
    const L = new Function(`${bundle}\nreturn { lookView, lookBuy, LOOKS };`)();
    const matcha = L.LOOKS.find(t => t.id === "matcha"), lv = d => JSON.parse(L.lookView(d, me, DAY));
    assert.equal(matcha.price, 800);
    const doc = club({ beans: 1000 }), got = JSON.parse(L.lookBuy(doc, "matcha", 1, 0, me, NOW, DAY)).doc;
    assert.equal(file(got).beans, 1000 - matcha.price);
    assert.deepEqual(file(got, "club.json").themes, ["matcha"]);
    assert.deepEqual(JSON.parse(got).fields["prefs.json:cafeTheme"], JSON.parse(doc).fields["prefs.json:cafeTheme"], "what is worn stays, here and on the laptop");
    assert.deepEqual([lv(doc).looks.find(t => t.id === "matcha").mine, lv(got).looks.find(t => t.id === "matcha").mine, lv(got).have], [false, true, 1]);
    assert.equal(L.lookBuy(got, "matcha", 1, 0, me, NOW, DAY), "null", "not twice");
    assert.equal(L.lookBuy(club({ beans: matcha.price - 1 }), "matcha", 1, 0, me, NOW, DAY), "null", "not without the beans");
    assert.equal(L.lookBuy(club({ beans: 1e6 }), "renowned", 1, 0, me, NOW, DAY), "null", "the renown's, not for sale");
    assert.equal(L.lookBuy(club({ beans: 1e6 }), "nope", 1, 0, me, NOW, DAY), "null");
    // the laptop's copy, bought there meanwhile: the merge keeps both (merge.js ALL)
    const there = JSON.parse(club()); there.fields["club.json:themes"] = { v: ["diner"], t: 5, d: "laptop" };
    assert.deepEqual(file(B.syncMerge(got, JSON.stringify(there)), "club.json").themes, ["diner", "matcha"]);
}
{ // Open all, past S.CHUNK: walked in slices, written once at the end, on top of the doc as it is then
    const big = 3e9, doc = club({ tins: big + 5 }), turn = view(doc).turn;
    assert.deepEqual(JSON.parse(B.tinAllStart(doc, "main", big, turn, me, DAY, "")), { n: big });
    let s, steps = 0, longest = 0;
    do { const t0 = Date.now(); s = JSON.parse(B.tinAllStep(40)); longest = Math.max(longest, Date.now() - t0); steps++; } while (s.done < s.n);
    assert(steps > 3 && longest < 400, `a slice at a time (${steps} steps, longest ${longest} ms)`);
    const r = JSON.parse(B.tinAllEnd(doc, "main", me, NOW, DAY, 12)), w = file(r.doc), c = file(r.doc, "club.json");
    assert.equal(r.haul.n, big);
    assert.equal(r.haul.rows.reduce((a, g) => a + g.n, 0), big, "every tin once, past 2^32");
    assert.equal(count(w.owned) - 1, big, "the house cat it had, and one skin a tin");
    assert.equal(w.opened, 50 + big);
    assert.equal(w.months["2026-06"], big);
    assert.equal(w.tins, 5 + (r.up?.tins ?? 0));
    assert.equal(r.left, w.tins);
    assert.equal(w.beans, 100 + r.haul.beans + (r.up?.beans ?? 0));
    assert(c.xp > 2 ** 32 && Number.isSafeInteger(c.xp));
    assert.equal(B.tinAllEnd(doc, "main", me, NOW, DAY, 12), "null", "written once: a second end has nothing");
    // stopped midway (the page left, the app killed): nothing written, the tins all there
    B.tinAllStart(doc, "main", big, turn, me, DAY, ""); B.tinAllStep(5);
    assert.equal(B.tinAllEnd(doc, "main", me, NOW, DAY, 12), "null", "not walked to the end");
    assert.equal(file(doc).tins, big + 5);
    // the laptop opened tins meanwhile: fewer there now, so the walk starts over from what is left
    B.tinAllStart(doc, "main", big, turn, me, DAY, "");
    do s = JSON.parse(B.tinAllStep(40)); while (s.done < s.n);
    const there = JSON.parse(doc); there.counters["wardrobe.json:tins"] = share(1000); there.counters["wardrobe.json:owned"] = share({ house: 1, [S.list[3].id]: 1 });
    assert.deepEqual(JSON.parse(B.tinAllEnd(JSON.stringify(there), "main", me, NOW, DAY, 12)), { redo: 1000 });
    // a skin come in from the laptop, the tins still there: new to the collection as it is now, so it starts over too
    B.tinAllStart(doc, "main", 4000, turn, me, DAY, "");
    do s = JSON.parse(B.tinAllStep(40)); while (s.done < s.n);
    const more = JSON.parse(doc); more.counters["wardrobe.json:owned"] = share({ house: 1, [S.list[3].id]: 1 });
    assert.deepEqual(JSON.parse(B.tinAllEnd(JSON.stringify(more), "main", me, NOW, DAY, 12)), { redo: big + 5 });
    for (const n of [0, -1, 1.5, NaN]) assert.equal(B.tinAllStart(doc, "main", n, turn, me, DAY, ""), "null", `${n} tins`);
    assert.equal(B.tinAllStart(club({ tins: 0 }), "main", 10, view(club({ tins: 0 })).turn, me, DAY, ""), "null", "none to open");
}
{ // the counter: the phone's own line, served by the laptop's rules; each customer paid once; no staff pay here
    const { K } = B;
    const cafe = (o = {}) => { const d = JSON.parse(club({ beans: 10 })); Object.assign(d.counters, { "counter.json:served": share(o.served ?? 40), "counter.json:earned": share(500),
        "counter.json:byHand": share(40), "counter.json:perfect": share(3), "counter.json:lv": share(o.lv ?? {}), "counter.json:gens": share(o.gens ?? {}) });
        Object.assign(d.fields, { "counter.json:perks": field(o.perks ?? []), "counter.json:photos": field([]) }); return JSON.stringify(d); };
    assert.equal(B.counterView(club(), "", NOW, DAY, 12), "null", "no café until the laptop's has synced");
    const T = 1_700_000_000_000, doc = cafe();
    const v0 = JSON.parse(B.counterView(doc, "", T, DAY, 12));
    assert.equal(v0.line.length, 0);
    const v = JSON.parse(B.counterView(doc, JSON.stringify(v0.here), T + 5000, DAY, 12));
    assert.equal(v.line.length, 1, "the first customer a few seconds in");
    assert.equal(v.level, K.level(40) + 1);
    const later = JSON.parse(B.counterView(cafe({ gens: { apprentice: 9, grinder: 9 } }), JSON.stringify(v.here), T + 3600_000, DAY, 12));
    assert.equal(later.line.length, later.room, "an hour on, the line is full: no apprentice serves it on the phone");
    const c = v.line[0], o = c.orders[0];
    const cup = { ware: o.ware, size: o.size, shots: Array(o.shots).fill(1), decaf: o.decaf, liquid: o.liquid, fill: o.liquid ? o.fill : 0, syrup: o.syrupId, topping: o.toppingId,
        ice: o.iced, tea: o.tea, temp: o.temp, foam: o.foam, pastry: o.pastryId };
    const r = JSON.parse(B.counterServe(doc, JSON.stringify(v.here), c.id, JSON.stringify(cup), me, T + 6000, DAY, 12));
    const w = r.doc && B.fileOf(JSON.parse(r.doc), "counter.json");
    if (c.orders.length === 1) {
        assert.equal(r.result.score, 100, JSON.stringify(o));
        assert.equal(w.served, 41); assert.equal(w.byHand, 41); assert.equal(w.perfect, 4);
        const pay = r.result.beans, got = B.fileOf(JSON.parse(r.doc), "wardrobe.json").beans - 10;
        assert.equal(got, Math.floor(pay), "the whole beans into the wardrobe");
        assert.ok(Math.abs(r.here.bank - (pay - got)) < 1e-9 && Math.abs(w.earned - 500 - pay) < 1e-9, "the fraction waits in the phone's bank, the café counts all");
        assert.equal(B.counterServe(r.doc, JSON.stringify(r.here), c.id, JSON.stringify(cup), me, T + 7000, DAY, 12), "null", "served once");
    }
    const bad = JSON.parse(B.counterServe(doc, JSON.stringify(v.here), c.id, JSON.stringify({ ...cup, ware: "mug", size: "L", shots: [], liquid: "mixed", syrup: "x", topping: "y", decaf: !o.decaf }), me, T + 6000, DAY, 12));
    assert.deepEqual([bad.doc, bad.result.beans], [undefined, 0], "a cup that doesn't pass is handed back, nothing paid");
    // a perfect pull and the wand as the laptop's: rules from Counter.js
    assert.deepEqual(JSON.parse(B.counterPull(doc, 0.7, 18, 1, DAY, 12)), { shots: 2, q: 1 });
    const m = JSON.parse(B.counterSteam(JSON.stringify({ amount: 1, temp: 5, foam: 0 }), false, 1, 0));
    assert.deepEqual(m, K.steam({ amount: 1, temp: 5, foam: 0 }, 0, 1, 0));
    assert.ok(JSON.parse(B.counterSteam(JSON.stringify({ amount: 1, temp: 5, foam: 0 }), true, 1, 0)).foam === 0, "deep only heats");
}
{ // a full collection's club opens in time: the phone's sandbox gives each call 8 s, and a club of 3,500 skins took 6-8 s
    // on the emulator (each skin's shiny sale and roast copied the whole collection), so after a reboot the club was gone
    const ids = S.list.slice(0, 3500).map(s => s.id), owned = {}, shinies = {};
    ids.forEach((id, i) => { owned[id] = 1 + (i % 40) * 3; if (i % 30) shinies[id] = 1 + i % 5; });
    const full = JSON.parse(club({ owned, shinies })); for (const [k, v] of Object.entries({ themes: [], regulars: {}, letters: [], furniture: [], told: [] })) full.fields["club.json:" + k] = field(v);
    const t = Date.now(), v = JSON.parse(B.clubView(JSON.stringify(full))), ms = Date.now() - t;
    assert.ok(ms < 1500, `clubView of 3,500 skins took ${ms} ms`);
    // and says what the full sale and the roast of each skin alone say
    for (const sk of v.skins) {
        const shy = S.sellShinies(owned, shinies, ["house"], sk.id), r = S.roast(owned, shinies, sk.id);
        assert.deepEqual([sk.shinySell, sk.shinyBeans, sk.roast], [shy.n, shy.beans, r ? S.roastBeans(sk.id) : 0], sk.id);
    }
}
console.log("tins: all checks pass");
