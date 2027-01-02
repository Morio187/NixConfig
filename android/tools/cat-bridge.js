// The phone's way into the laptop cat (appended after CatMoves.js as M and Skins.js as S in assets/cat.js).
// Each call returns a JSON string. The draw follows CafeCat.qml's idle timer for a cat off the bar, as in the
// cat's place: no bar-only moves; of the club pools only the tricks the bar furniture teaches.

// a move's steps: functions of the room it has and the bar's spots are run here, once, as the laptop does on play
function stepsOf(m, room) {
    return typeof m.s === "function" ? m.s(Math.max(60, room), {}) : m.s;
}
var fits = m => !M.barOnly.includes(m.n);

function catLook(id, shiny, on) { // on: what it wears, as wardrobe.json:wearing has it
    var lk = S.dress(S.look(id, !!shiny), on ? JSON.parse(on) : {});
    return JSON.stringify(lk);
}
// the café's own cat, as the laptop shows it: its accessories on, and shiny when it wears the skin shiny
function catWorn(id, docText) {
    var w = docText ? fileOf(JSON.parse(docText), "wardrobe.json") : {};
    return JSON.stringify(S.dress(S.look(id, w.equipped === id && !!w.equippedShiny && (w.shinies || {})[id] > 0), w.wearing));
}
function catSkins() {
    return JSON.stringify(S.list.map(s => ({ id: s.id, name: s.name, tier: s.tier })));
}
// ctx: { month, hour, weather, cold, hot, day, moon, flat, charging, music }; recent: the last 15 move names; lookMoves: the skin's own
// learnt: the tricks the bar furniture out beside it teaches (dockShelf's m), one draw in eight as on the laptop
// gifts: the rewards of the sets finished and switched on (catGifts), one draw in eight as on the laptop
function catPick(ctxJson, recentJson, lookMovesJson, room, inPlace, learntJson, giftsJson) { // inPlace: only moves that stay where it lies (the cat's place has no 60 units to roam)
    var ctx = JSON.parse(ctxJson), recent = JSON.parse(recentJson), own = JSON.parse(lookMovesJson);
    ctx.at = {};
    ctx.moon = M.fullMoon(new Date());
    var stays = m => typeof m.s !== "function" && m.s.every(s => s.bx === undefined || Math.abs(s.bx) <= 4);
    var fresh = m => m && !recent.includes(m.n) && fits(m) && (!inPlace || stays(m));
    var mine = own.map(n => M.extra[n]).filter(fresh);
    var learnt = (learntJson ? JSON.parse(learntJson) : []).map(n => M.extra[n] ?? M.moves.find(m => m.n === n)).filter(fresh);
    var gifts = (giftsJson ? JSON.parse(giftsJson) : []).map(r => r.m ? M.extra[r.m] : { n: "reward " + r.t + " " + r.p, s: M.reward(r) }).filter(fresh);
    var now = M.moments.filter(m => fresh(m) && m.when(ctx));
    var x = Math.random();
    var pool = now.length && Math.random() < 0.25 ? now : x < 0.3 && mine.length ? mine : x >= 0.3 && x < 0.42 && gifts.length ? gifts : x >= 0.57 && x < 0.69 && learnt.length ? learnt
        : (Math.random() < 0.6 ? M.big : M.moves).filter(m => fresh(m) && (!m.when || m.when(ctx)));
    if (!pool.length) pool = M.moves.filter(m => fresh(m) && (!m.when || m.when(ctx))); // the big ones all roam
    if (M.calms(ctx)) pool = M.calm.filter(m => !m.when || m.when(ctx));
    var m = pool[Math.floor(Math.random() * pool.length)];
    return JSON.stringify({ n: m.n, s: stepsOf(m, room), lies: !!m.lies }); // lies: done lying where it is, so it stays curled
}
// the rewards of the sets whose every skin is owned and which are switched on (Club.qml rewards)
function catGifts(doc) {
    var d = JSON.parse(doc), on = fileOf(d, "club.json").rewardsOn || {}, owned = fileOf(d, "wardrobe.json").owned || {};
    return JSON.stringify(S.sets.filter(function (st) { return on[st.id] && st.skins.every(function (id) { return owned[id] > 0; }); }).map(function (st) { return st.reward; }));
}
function catSpecial(name, room) {
    var m = M.special[name];
    return JSON.stringify({ n: m.n ?? name, s: stepsOf(m, room), lies: !!m.lies });
}
function catGo(from, to, pace) {
    return JSON.stringify(M.go(from, to, pace));
}
function catRest() {
    return JSON.stringify(M.rest);
}
// the live cat asleep for a look (CafeCat.asleep): curled, its head as low as what it wears lets it; and the step that uncurls it
function catAsleep(lookJson) {
    return JSON.stringify(M.asleepFor(JSON.parse(lookJson).marks));
}
function catWake() {
    return JSON.stringify(M.wake);
}
function catProp(kind) {
    return JSON.stringify(M.propLayers(kind));
}
// ---- the toys' full drawings (ToyArt.js as A): fetched once per kind, drawn by ToyArt.kt ----
function toyArt(kind) { return JSON.stringify(A.art(kind)); } // "null": no drawing of its own
// its move after a knock from the side d (1: pushed right), as its pose every 1/30 s from 0 to A.SPAN; null at rest
function toyTrack(kind, d) {
    var out = [];
    for (var i = 0; i * 1000 / 30 < A.SPAN * 1000; i++) out.push(A.pose(kind, i / 30, d));
    return JSON.stringify(out);
}
// a fling (A.flight, as Piece.qml lets go): every 1/30 s from let-go to landed, { x: the share of dx, lift, spin, sx, sy }
function toyFlight(kind, scale, lift, dx) {
    var f = A.flight(kind, scale, lift, dx), n = Math.max(1, Math.round(f.ms * 30 / 1000)), at = [];
    for (var i = 0; i <= n; i++) at.push(f.at(i / n));
    return JSON.stringify(at);
}
// the room's own moves every 1/30 s, the last at rest: the lamp's tug (Lamp.qml, on: switched on), the post's pompom
// (Post.qml, its marks left to the caller) and the basket's hop (ToyBox.qml)
function roomTrack(which, on) {
    var len = which === "lamp" ? 1 : which === "post" ? 1.6 : 0.6, out = [];
    for (var i = 0; i <= Math.round(len * 30); i++) out.push(which === "lamp" ? A.lampPose(i / 30, on) : which === "post" ? A.postPose(i / 30, 0) : A.basketPose(i / 30));
    return JSON.stringify(out);
}
// the bar furniture out beside the cat (club.json:shelf, Bar.qml's props row), first out first
function dockShelf(doc) {
    var a = fileOf(JSON.parse(doc), "club.json");
    return JSON.stringify(C.shelfOf(a.shelf || []).map(f => ({ id: f.id, s: f.s, w: f.w, b: f.b, m: f.m })));
}
function catCheck() {
    return JSON.stringify(M.check());
}

// ---- the sync (crema/sync/merge.js as Merge): docs travel as JSON strings ----
function syncMerge(a, b) {
    return JSON.stringify(Merge.merge(JSON.parse(a), JSON.parse(b)));
}

// ---- the café club, read from the synced doc (club.json and wardrobe.json as the laptop keeps them) ----
// a file's keys as the laptop's file has them: fields, counters as their totals, and map counters with their high
// marks (the field <id>.max) folded in (merge.js)
function fileOf(d, f) {
    var o = {};
    Object.keys(d.fields).forEach(function (id) { if (id.indexOf(f + ":") === 0 && !/\.max$/.test(id)) o[id.slice(f.length + 1)] = d.fields[id].v; });
    Object.keys(d.counters).forEach(function (id) {
        if (id.indexOf(f + ":") !== 0) return;
        var map = Object.values(d.counters[id]).some(function (e) { return typeof e.n === "object"; });
        o[id.slice(f.length + 1)] = map ? Merge.totals(d, id) : Merge.total(d, id);
    });
    return o;
}
// what the club sheet shows; null until the laptop's club has synced. The rules are Club.js and Skins.js, as on the laptop
// one quest or order as the laptop counts it (Club.qml quests, order); only the laptop pays them, so nothing is paid twice
function deed(a, q, base, paid) {
    return { id: q.id, name: q.name, desc: q.desc, n: q.n, xp: q.xp, beans: q.beans + (G.boosts(a.gifts || {}).quests || 0), paid: paid,
        at: paid ? q.n : Math.min(q.n, Math.max(0, (a.stats[q.key] || 0) - (base || 0))) };
}
// the loyalty card and its badges as the laptop keeps them (Live.qml: the stamps file and badges.json); only the laptop
// stamps and counts, the phone shows them. shortcut: the three badges are Live.qml's list copied, keep the two in step
function cardOf(d) {
    var b = fileOf(d, "badges.json"), n = fileOf(d, "loyalty").stamps || 0, told = b.told || [], poured = b.poured || 0, best = b.best || 0;
    // an earned badge says what it was for, not how far a newer synced count has come since
    var badge = function (id, title, what, so, got) { return { id: id, title: title, sub: got || !so ? what : what + " · " + so, got: got }; };
    return { stamps: n, on: n % 10 || (n ? 10 : 0), full: Math.floor(n / 10), badges: [
        badge("poured", "A hundred poured", "100 windows brewed on the laptop", Math.min(poured, 100) + " so far", poured >= 100 || told.indexOf("poured") >= 0),
        badge("regular", "Regular", "Open 7 days in a row on the laptop", "best " + best, best >= 7 || told.indexOf("regular") >= 0),
        badge("rollback", "Second thoughts", "Roll the laptop's system back once", "", !!b.rollback || told.indexOf("rollback") >= 0)] };
}
function clubView(doc) {
    var d = JSON.parse(doc), a = fileOf(d, "club.json"), wj = fileOf(d, "wardrobe.json");
    if (typeof a.xp !== "number" || !a.stats || !wj.owned) return "null";
    var w = { opened: wj.opened || 0, count: Object.keys(wj.owned).filter(function (id) { return S.byId[id]; }).length, earned: wj.earned || 0,
        worn: wj.worn || [], shinies: wj.shinies || {}, accs: wj.accs || [] };
    var owns = Object.assign({ maxDup: Math.max.apply(null, [0].concat(Object.values(wj.owned))) }, S.ownCounts(wj.owned));
    var sets = S.sets.filter(function (st) { return st.skins.every(function (id) { return wj.owned[id]; }); }).length;
    var st = C.statsOf(a, w, owns, sets, 0, S.slots, S.accessories); // the counter game's best is the laptop's alone
    var L = C.levelOf(a.xp, C.need), cL = C.levelOf(a.catXp, C.catNeed);
    var told = a.told || [], keep = [S.byId[wj.equipped] ? wj.equipped : "house"].concat(wj.wish || []);
    return JSON.stringify({
        level: L, frac: (a.xp - C.need(L)) / (C.need(L + 1) - C.need(L)), toNext: C.need(L + 1) - a.xp,
        title: C.titleAt(L) + ((st.cRenown || 0) >= 100 ? " · Café legend" : "") + (a.stars ? " " + "★".repeat(a.stars) : ""),
        catName: a.catName || "", catLevel: cL, catFrac: (a.catXp - C.catNeed(cL)) / (C.catNeed(cL + 1) - C.catNeed(cL)), mood: C.moodOf(a.mood || 0),
        beans: Math.floor(wj.beans || 0), tins: wj.tins || 0, opened: w.opened, count: w.count, all: S.list.length,
        equipped: S.byId[wj.equipped] ? wj.equipped : "house",
        jar: Math.floor(a.jar || 0), jarNext: C.jarPay((a.jar || 0) - (a.jarFresh || 0)), birthday: a.birthday || "", receipt: a.receipt || null,
        streak: a.streakSeen || 0, streakAt: C.streak.map(function (t) { return t.day; }),
        quests: a.questWeek ? C.questsOf(a.questWeek).map(function (q) { return deed(a, q, (a.questBase || {})[q.key], (a.questPaid || []).indexOf(q.id) >= 0); }) : [], questWeek: a.questWeek || "",
        order: C.orders.filter(function (o) { return o.id === a.orderId; }).map(function (o) { return deed(a, o, a.orderBase, !!a.orderPaid); })[0] || null, orderDay: a.orderDay || "",
        wornShiny: !!wj.equippedShiny && (wj.shinies || {})[wj.equipped] > 0, wearing: wj.wearing || {},
        tiers: S.tiers.concat([S.tierOf.unique]).map(function (t) { return { id: t.id, name: t.name, c: t.c }; }),
        skins: S.list.filter(function (s) { return wj.owned[s.id]; }).map(function (s) {
            var shy = S.spareShinies(wj.owned, wj.shinies || {}, keep, s.id); // per skin: a whole sale copies the collection each time
            return { shinySell: shy, shinyBeans: shy * S.shinyBeans(s.id), id: s.id, name: s.name, tier: s.tier, n: wj.owned[s.id], shiny: (wj.shinies || {})[s.id] || 0, pool: S.poolName(s.pool), odds: S.odds(s.id),
                secret: !!S.secretOf[s.id], roast: S.canRoast(wj.owned, wj.shinies || {}, s.id) ? S.roastBeans(s.id) : 0, pays: S.roastBeans(s.id) };
        }),
        missing: S.list.filter(function (s) { return !wj.owned[s.id]; }).map(function (s) {
            return { id: s.id, tier: s.tier, pool: S.poolName(s.pool), odds: S.odds(s.id, wj.wish || []), secret: !S.pools[s.pool] };
        }),
        card: cardOf(d),
        ach: C.ach.map(function (x) { return { id: x.id, name: x.name, desc: x.desc, n: x.n, xp: x.xp, beans: x.beans, at: C.progress(x, st), done: told.indexOf(x.id) >= 0 }; })
    });
}

// ---- tins (Wardrobe.qml buy, buyHoliday, openMany and put; Club.qml gain and drew) ----
// Buying and opening hand back the whole new doc with what came of it, so the app saves both in one write, before it
// shows anything. `turn` counts this phone's own writes to the wardrobe: an order carries the one its screen was drawn
// from, so the same order given twice does nothing the second time, while a sync in between doesn't stop it.
// day ("yyyy-MM-dd") and hour come from the phone: the sandbox may not know its time zone.
var xpCarry = 0; // Club.qml's: the gifts' XP boost in fractions of a point, until they make one
function dateOf(day, back) {
    var p = day.split("-").map(Number);
    return new Date(p[0], p[1] - 1, p[2] - (back || 0));
}
// the club for a purchase, or null: until it has synced, and while the laptop still keeps a count as a plain field
// (sync v1), where a change of the phone's could not add up with the laptop's
function tinClub(doc, device, day) {
    var d = JSON.parse(doc), a = fileOf(d, "club.json"), w = fileOf(d, "wardrobe.json");
    var counts = ["club.json:xp", "club.json:stats"].concat(["beans", "tins", "opened", "earned", "owned", "shinies", "kinds", "months"].map(function (k) { return "wardrobe.json:" + k; }));
    if (!d.counters["club.json:xp"] || !d.counters["wardrobe.json:beans"] || counts.some(function (id) { return d.fields[id] && !d.counters[id]; })) return null;
    var turn = 0;
    Object.keys(d.counters).forEach(function (id) { if (id.indexOf("wardrobe.json:") === 0 && d.counters[id][device]) turn += d.counters[id][device].s; });
    return { d: d, a: a, w: w, turn: turn, owned: w.owned || {}, shinies: w.shinies || {}, kinds: w.kinds || {}, stats: a.stats || {},
        boost: G.boosts(a.gifts || {}), on: S.holidaysOn(dateOf(day), a.birthday || "") };
}
function tinsOf(c, kind) { return Math.max(0, (kind === "main" ? c.w.tins : c.kinds[kind]) || 0); }
function tinPrice(c, kind) { return kind === "main" ? S.TIN : c.on.indexOf(kind) >= 0 ? HOLIDAY_TIN - c.boost.holiday : 0; } // 0: not for sale
function giveTins(c, kind, n, device) {
    if (kind === "main") Merge.bump(c.d, "wardrobe.json:tins", device, n);
    else { var by = {}; by[kind] = n; Merge.bumpMap(c.d, "wardrobe.json:kinds", device, by); }
}
function diaryOf(c, day) { // tins opened in each of the last twelve months, this one last
    var y = +day.slice(0, 4), m = +day.slice(5, 7), out = [];
    for (var i = 11; i >= 0; i--) {
        var k = y * 12 + m - 1 - i, mm = k % 12 + 1;
        out.push({ m: mm, n: (c.w.months || {})[Math.floor(k / 12) + "-" + (mm < 10 ? "0" : "") + mm] || 0 });
    }
    return out;
}
// the tins that can be opened or bought now (TinsTab.qml's cards)
function tinView(doc, device, day) {
    var c = tinClub(doc, device, day);
    if (!c) return "null";
    return JSON.stringify({ turn: c.turn, beans: Math.max(0, Math.floor(c.w.beans)), most: S.CHUNK, diary: diaryOf(c, day), tins: S.tins.filter(function (t) {
        return t.id === "main" || t.id === "streak" || c.on.indexOf(t.id) >= 0 || tinsOf(c, t.id) > 0;
    }).map(function (t) {
        var all = S.list.filter(function (s) { return s.pool === t.id; });
        return { id: t.id, name: t.name, c: t.c, n: tinsOf(c, t.id), mine: all.filter(function (s) { return c.owned[s.id]; }).length, total: all.length, price: tinPrice(c, t.id),
            sub: t.id === "main" ? "From your time at the laptop, or for beans" : t.id === "streak" ? "From days in a row at the laptop"
                : c.on.indexOf(t.id) >= 0 ? "On now · one a day while it lasts" : "Only comes in its holiday week" };
    }) });
}
function tinBuy(doc, kind, n, turn, device, now, day) {
    var c = tinClub(doc, device, day), price = c && tinPrice(c, kind);
    if (!price || c.turn !== turn || !(n >= 1) || n % 1 || c.w.beans < price * n) return "null";
    Merge.bump(c.d, "wardrobe.json:beans", device, -price * n);
    giveTins(c, kind, n, device);
    Merge.bumpMap(c.d, "club.json:stats", device, kind === "main" ? { buys: n } : { holidayBuys: n });
    return JSON.stringify({ doc: JSON.stringify(c.d) });
}
function tinOpen(doc, kind, n, turn, device, now, day, hour, wx) {
    var c = tinClub(doc, device, day);
    if (!c || c.turn !== turn || !(n >= 1) || n % 1) return "null";
    n = Math.min(n, tinsOf(c, kind), S.CHUNK);
    if (n < 1) return "null";
    var r = S.drawMany(kind, n, tinState(c, kind), tinOpts(c, wx), Math.random);
    var t = S.tally(null, r.out);
    return opened(c, kind, n, r.dry, t, r.out, device, now, day, hour);
}
function tinState(c, kind) {
    var w = c.w;
    return { owned: c.owned, shinies: c.shinies, dry: (kind === "main" ? w.sinceLegend : (w.since || {})[kind]) || 0, wish: (w.wish || []).filter(function (x) { return !c.owned[x]; }) };
}
function tinOpts(c, wx) {
    return { wx: S.weathers.some(function (x) { return x.kind === wx; }) ? wx : "", wxP: S.WEATHERED + c.boost.weather / 100,
        luck: c.boost.luck / 100, shinyP: (1 + c.boost.shiny / 100) / S.SHINY, dupe: c.boost.dupe, xpOf: C.xpOf };
}
// n tins drawn (a tally t; the draws themselves when few) go into the doc, once: skins, diary, tins, beans, XP
function opened(c, kind, n, dry, t, draws, device, now, day, hour) {
    var d = c.d, w = c.w, main = kind === "main", id = function (k) { return "wardrobe.json:" + k; };
    var got = S.addTally({}, {}, t), gotOn = Object.assign({}, w.gotOn), month = {}, st = {};
    Merge.bumpMap(d, id("owned"), device, got.owned);
    Merge.bumpMap(d, id("shinies"), device, got.shinies);
    Object.keys(got.owned).forEach(function (k) { if (!gotOn[k]) gotOn[k] = day; });
    Merge.setField(d, id("gotOn"), gotOn, device, now);
    month[day.slice(0, 7)] = n;
    Merge.bumpMap(d, id("months"), device, month);
    giveTins(c, kind, -n, device);
    Merge.bump(d, id("opened"), device, n);
    if (main) Merge.setField(d, id("sinceLegend"), dry, device, now);
    else { var since = Object.assign({}, w.since); since[kind] = dry; Merge.setField(d, id("since"), since, device, now); }
    // what the achievements count; the laptop pays those itself once it sees them
    if (t.hol) st.holidayTins = t.hol;
    var once = { pity: t.pity, shinyLegend: t.shinyBig, lucky: t.firstBig && (w.opened || 0) + t.firstBig <= 10, night: hour >= 2 && hour < 5, early: hour >= 5 && hour < 7 };
    Object.keys(once).forEach(function (k) { if (once[k] && !(c.stats[k] >= 1)) st[k] = 1; });
    var up = payOut(c, t.xp, t.beans, st, device, now, day, hour);
    return shown(c, kind, draws, t, up, tinsOf(c, kind) - n + (main && up ? up.tins : 0));
}
// Open all, past S.CHUNK: S.openFast's walk a slice per call (tinAllStep), so the phone shows a bar and the cat's own
// calls get between; nothing is written until tinAllEnd, which writes on top of the doc as it is then. A doc that
// changed under the walk (the laptop opened, traded or was given tins) answers { redo: tins there now }, and the
// phone walks again from it. Killed midway, nothing was written: no tin opened.
var tinAll = null; // { kind, n, j, at } while one runs
function tinAllStart(doc, kind, n, turn, device, day, wx) {
    var c = tinClub(doc, device, day);
    if (!c || c.turn !== turn || !(n >= 1) || n % 1) return "null";
    n = Math.min(n, tinsOf(c, kind));
    if (n < 1) return "null";
    var st = tinState(c, kind);
    tinAll = { kind: kind, n: n, j: S.openStart(kind, n, st, tinOpts(c, wx)), at: JSON.stringify([st, c.turn]) };
    return JSON.stringify({ n: n });
}
function tinAllStep(ms) {
    if (!tinAll) return "null";
    var t0 = Date.now(), f = 0;
    do f = S.openStep(tinAll.j, Math.random, 200000); while (f < 1 && Date.now() - t0 < ms);
    return JSON.stringify({ done: tinAll.j.pos, n: tinAll.n });
}
function tinAllEnd(doc, kind, device, now, day, hour) {
    var j = tinAll, c = tinClub(doc, device, day);
    if (!j || j.kind !== kind || j.j.pos < j.n || !c) return "null";
    if (tinsOf(c, kind) < j.n || JSON.stringify([tinState(c, kind), c.turn]) !== j.at) { tinAll = null; return JSON.stringify({ redo: tinsOf(c, kind) }); }
    tinAll = null;
    var t = S.openEnd(j.j, Math.random);
    return opened(c, kind, j.n, t.dry, t, [], device, now, day, hour);
}
// XP and beans go to the club and the wallet, with the stats `st` the order counts; returns the level reached, or null
function payOut(c, xp0, beans, st, device, now, day, hour) {
    var d = c.d, w = c.w, id = function (k) { return "wardrobe.json:" + k; };
    // XP, twice in the happy hour, and what the levels it reaches pay
    var more = (hour === C.happyOf(day) ? 2 * xp0 : xp0) * (1 + c.boost.xp / 100) + xpCarry, xp = Math.floor(more), up = null;
    xpCarry = more - xp;
    Merge.bump(d, "club.json:xp", device, xp);
    for (var L = C.levelOf(c.a.xp, C.need) + 1, to = C.levelOf(c.a.xp + xp, C.need); L <= to; L++) {
        var p = C.perks(L);
        beans += p.beans;
        up = { level: L, beans: (up ? up.beans : 0) + p.beans, tins: (up ? up.tins : 0) + (p.tins || 0) };
    }
    if (up && up.tins) giveTins(c, "main", up.tins, device);
    if (beans) {
        Merge.bump(d, id("beans"), device, beans);
        Merge.bump(d, id("earned"), device, beans);
        var from = dateOf(day, 40), two = function (x) { return (x < 10 ? "0" : "") + x; }, keep = from.getFullYear() + "-" + two(from.getMonth() + 1) + "-" + two(from.getDate()), days = {};
        Object.keys(w.days || {}).forEach(function (k) { if (k > keep) days[k] = w.days[k]; });
        days[day] = (days[day] || 0) + beans;
        Merge.setField(d, id("days"), days, device, now);
    }
    if (xp) st.xpGained = xp;
    Merge.bumpMap(d, "club.json:stats", device, st);
    return up;
}
// what the screen shows of an order: one skin on its reel, or the haul
function shown(c, kind, draws, t, up, left) {
    var out = { doc: JSON.stringify(c.d), kind: kind, up: up, left: left };
    var dressed = function (x, shiny) { return S.dress(S.look(x, shiny), {}); };
    var tier = function (x) { return S.tierOf[S.byId[x].tier]; };
    if (draws.length === 1) {
        // the strip that rolls (TinReel.qml): the skin drawn stands at `win`, the rest are there to roll past
        var g = draws[0], win = 44, reel = [];
        for (var i = 0; i < 48; i++) {
            var x = i === win ? g.id : S.roll(g.trade ? "main" : kind, Math.random, 0);
            reel.push({ c: tier(x).c, t: tier(x).id, look: dressed(x, i === win && g.shiny) });
        }
        out.one = { id: g.id, name: S.byId[g.id].name, tier: tier(g.id).name, t: tier(g.id).id, c: tier(g.id).c, rank: tier(g.id).rank, shiny: g.shiny, isNew: g.isNew, beans: g.beans, xp: g.xp,
            why: (g.pity ? " · after a dry spell" : "") + (g.wished ? " · a wish come true" : "") + ((g.pool || "").indexOf("wx-") === 0 ? " · " + S.weathers.find(function (y) { return y.id === g.pool; }).at : ""),
            odds: S.odds(g.id), win: win, reel: reel };
    } else {
        out.haul = { n: t.n, trade: t.trade, fresh: t.fresh, shiny: t.shiny, beans: t.beans, xp: t.xp, rows: S.rows(t).map(function (y) {
            return { id: y.id, name: S.byId[y.id].name, c: tier(y.id).c, t: tier(y.id).id, rank: tier(y.id).rank, shiny: y.shiny, n: y.n, isNew: y.isNew, beans: y.beans };
        }) };
    }
    return JSON.stringify(out);
}

// ---- trade-ins, sales, roasts and wishes (Wardrobe.qml trade, tradeAll, sellAll, roast, roastAll, wishFor; TradeTab.qml) ----
// shortcut: the same spares spent on both devices while apart are paid for twice, until counts are settled by one side
function own(c, owned, device, now, day) { // the copies that came or went, as counts
    var by = {}, gotOn = Object.assign({}, c.w.gotOn), fresh = false;
    Object.keys(Object.assign({}, c.owned, owned)).forEach(function (k) {
        var n = (owned[k] || 0) - (c.owned[k] || 0);
        if (n) by[k] = n;
        if (n > 0 && !gotOn[k]) { gotOn[k] = day; fresh = true; }
    });
    Merge.bumpMap(c.d, "wardrobe.json:owned", device, by);
    if (fresh) Merge.setField(c.d, "wardrobe.json:gotOn", gotOn, device, now);
}
function keeps(c) { return [S.byId[c.w.equipped] ? c.w.equipped : "house"].concat(c.w.wish || []); }
function wishes(c) { return (c.w.wish || []).filter(function (x) { return S.byId[x] && !c.owned[x]; }); }
// what a sale takes, tier by tier in its order (the commonest first), as [copies, beans each]: the phone prices a typed amount from these
function saleSteps(before, after) {
    var by = {};
    Object.keys(after).forEach(function (k) { var d = (before[k] || 0) - after[k]; if (d > 0) by[S.byId[k].tier] = (by[S.byId[k].tier] || 0) + d; });
    return S.tiers.concat([S.tierOf.unique]).filter(function (t) { return by[t.id]; }).map(function (t) { return [by[t.id], t.beans]; });
}
function tradeView(doc, device, day) {
    var c = tinClub(doc, device, day);
    if (!c) return "null";
    var sale = S.sellAll(c.owned, c.shinies, keeps(c)), all = S.roastAll(c.owned, c.shinies), shy = S.sellShinies(c.owned, c.shinies, keeps(c));
    return JSON.stringify({ turn: c.turn, need: S.TRADE, trades: S.tradeCount(c.owned, c.shinies), sale: { n: sale.n, beans: sale.beans, steps: saleSteps(c.owned, sale.owned) },
        shinySale: { n: shy.n, beans: shy.beans, steps: saleSteps(c.owned, shy.owned).map(function (x) { return [x[0], x[1] * S.SHINY_SOLD]; }) }, roast: { n: all.n, beans: all.beans, of: S.ROAST },
        wish: wishes(c), wishes: S.WISH,
        tiers: S.tiers.slice(0, -2).map(function (t) {
            var up = S.tiers[t.rank + 1], pool = S.pools.main[up.id].skins;
            return { id: t.id, name: t.name, c: t.c, up: up.name, upC: up.c, spare: S.spares(c.owned, c.shinies, t.id).reduce(function (a, x) { return a + x.n; }, 0),
                left: pool.filter(function (x) { return !c.owned[typeof x === "string" ? x : x.id]; }).length, total: pool.length };
        }) });
}
// kind: a tier's id for one trade-in, or "all"
function tinTrade(doc, kind, n, turn, device, now, day, hour) {
    var c = tinClub(doc, device, day), owned, got;
    if (!c || c.turn !== turn) return "null";
    if (kind === "all") {
        var run = S.tradeRun(c.owned, c.shinies, Math.random);
        owned = run.owned; got = run.got;
    } else {
        if (!S.tiers.slice(0, -2).some(function (t) { return t.id === kind; })) return "null";
        var take = S.tradeTake(c.owned, c.shinies, kind), x = take.length ? S.tradeFor(kind, c.owned, Math.random) : null;
        if (!x) return "null";
        owned = Object.assign({}, c.owned);
        take.forEach(function (k) { owned[k]--; });
        got = [{ id: x, isNew: !owned[x] }];
        owned[x] = (owned[x] || 0) + 1;
    }
    if (!got.length) return "null";
    var draws = got.map(function (g) {
        var t = S.tierOf[S.byId[g.id].tier], xp = C.xpOf[t.id];
        return { id: g.id, tier: t.id, kind: "main", isNew: g.isNew, shiny: false, beans: g.isNew ? 0 : t.beans, xp: g.isNew ? xp : Math.ceil(xp / 2), trade: true };
    });
    own(c, owned, device, now, day);
    var t = S.tally(null, draws);
    return shown(c, kind, draws, t, payOut(c, t.xp, t.beans, { trades: draws.length }, device, now, day, hour), 0);
}
// n: the copies the button named, all or the amount typed (the commonest tier first); beans: what its question said they pay,
// if it asked. A sync in between may have changed them: then nothing is sold, never another price than the one told
function sold(c, r, n, device, now, day, hour, beans) {
    if (!r || !r.beans || r.n !== n || beans >= 0 && r.beans !== beans) return "null";
    own(c, r.owned, device, now, day);
    if (r.shinies) { // the shinies sold, as counts beside the copies
        var by = {};
        Object.keys(r.shinies).forEach(function (k) { var x = r.shinies[k] - (c.shinies[k] || 0); if (x) by[k] = x; });
        Merge.bumpMap(c.d, "wardrobe.json:shinies", device, by);
    }
    payOut(c, 0, r.beans, {}, device, now, day, hour);
    return JSON.stringify({ doc: JSON.stringify(c.d), n: r.n, beans: r.beans });
}
// sky: unused here (TinCounter.order passes every order the same); beans: as sold's
function tinSell(doc, kind, n, turn, device, now, day, hour, sky, beans) {
    var c = tinClub(doc, device, day);
    return !c || c.turn !== turn ? "null" : sold(c, S.sellAll(c.owned, c.shinies, keeps(c), n), n, device, now, day, hour, beans);
}
// "Sell duplicate shinies" (S.sellShinies): kind, a skin's id or "all"
function tinSellShiny(doc, kind, n, turn, device, now, day, hour, sky, beans) {
    var c = tinClub(doc, device, day);
    if (!c || c.turn !== turn || (kind !== "all" && !S.byId[kind])) return "null";
    return sold(c, S.sellShinies(c.owned, c.shinies, keeps(c), kind === "all" ? undefined : kind, n), n, device, now, day, hour, beans);
}
// kind: a skin's id, or "all"
function tinRoast(doc, kind, n, turn, device, now, day, hour) {
    var c = tinClub(doc, device, day);
    if (!c || c.turn !== turn || (kind !== "all" && !S.byId[kind])) return "null";
    return sold(c, kind === "all" ? S.roastAll(c.owned, c.shinies) : Object.assign({ n: 1 }, S.roast(c.owned, c.shinies, kind)), n, device, now, day, hour);
}
// kind: the skin to wish for or let go, or "none" for an empty list
function tinWish(doc, kind, n, turn, device, now, day) {
    var c = tinClub(doc, device, day), s = S.byId[kind];
    if (!c) return "null";
    var w = wishes(c), at = w.indexOf(kind);
    if (kind === "none") w = [];
    else if (at >= 0) w.splice(at, 1);
    else if (w.length < S.WISH && s && !c.owned[kind] && S.pools[s.pool]) w.push(kind);
    else return "null";
    Merge.setField(c.d, "wardrobe.json:wish", w, device, now);
    return JSON.stringify({ doc: JSON.stringify(c.d) });
}

// ---- the accessories (AccessoriesTab.qml, Wardrobe.qml's buyAcc and wear) ----
function accView(doc, device, day) {
    var c = tinClub(doc, device, day);
    if (!c) return "null";
    var mine = c.w.accs || [], on = c.w.wearing || {};
    return JSON.stringify({ beans: Math.max(0, Math.floor(c.w.beans)), have: S.accessories.filter(function (a) { return mine.indexOf(a.id) >= 0; }).length, total: S.accessories.length,
        colours: S.gearColours, wearing: on, slots: S.slots.map(function (t) {
            var w = on[t.id] && S.accById[on[t.id].id] ? on[t.id] : null;
            return { id: t.id, name: t.name, worn: w ? w.id : "", c: (w && w.c) || S.gearColours[0], coloured: !!w && !!S.accById[w.id].coloured,
                items: S.accessories.filter(function (a) { return a.slot === t.id; }).map(function (a) {
                    return { id: a.id, name: a.name, price: a.price, move: a.move || "", c: S.accColour(a.id), mine: mine.indexOf(a.id) >= 0 };
                }) };
        }) });
}
function accOn(c, slot, id, colour, device, now) {
    var on = Object.assign({}, c.w.wearing);
    if (id) on[slot] = { id: id, c: colour }; else delete on[slot];
    Merge.setField(c.d, "wardrobe.json:wearing", on, device, now);
    return JSON.stringify({ doc: JSON.stringify(c.d) });
}
// The jar: the laptop alone pays its daily 1%.
// shortcut: jar is a plain field, so when both devices change it while apart the later one stands; a counter once that happens
function jarPut(doc, kind, n, turn, device, now, day) {
    var c = tinClub(doc, device, day);
    if (!c || !(n > 0) || n !== Math.floor(n) || !(c.w.beans >= n)) return "null";
    Merge.bump(c.d, "wardrobe.json:beans", device, -n);
    Merge.setField(c.d, "club.json:jar", (c.a.jar || 0) + n, device, now);
    Merge.setField(c.d, "club.json:jarFresh", (c.a.jarFresh || 0) + n, device, now);
    return JSON.stringify({ doc: JSON.stringify(c.d) });
}
// all of it back; beans that were the user's already are not earned again
function jarTake(doc, kind, n, turn, device, now, day) {
    var c = tinClub(doc, device, day);
    if (!c || !(c.a.jar > 0)) return "null";
    Merge.bump(c.d, "wardrobe.json:beans", device, c.a.jar);
    Merge.setField(c.d, "club.json:jar", 0, device, now);
    Merge.setField(c.d, "club.json:jarFresh", 0, device, now);
    return JSON.stringify({ doc: JSON.stringify(c.d) });
}
function nameCat(doc, kind, n, turn, device, now, day) {
    var c = tinClub(doc, device, day);
    if (!c) return "null";
    Merge.setField(c.d, "club.json:catName", kind.trim().slice(0, 16), device, now);
    return JSON.stringify({ doc: JSON.stringify(c.d) });
}
// kind: "MM-DD", anything else takes it away
function setBirthday(doc, kind, n, turn, device, now, day) {
    var c = tinClub(doc, device, day);
    if (!c) return "null";
    Merge.setField(c.d, "club.json:birthday", /^\d\d-\d\d$/.test(kind) ? kind : "", device, now);
    return JSON.stringify({ doc: JSON.stringify(c.d) });
}
// shortcut: bought on both devices while they are apart, it is paid for twice; worth a check once that happens
function accBuy(doc, kind, n, turn, device, now, day) {
    var c = tinClub(doc, device, day), a = S.accById[kind];
    if (!c || !a || (c.w.accs || []).indexOf(kind) >= 0 || !(c.w.beans >= a.price)) return "null";
    Merge.bump(c.d, "wardrobe.json:beans", device, -a.price);
    Merge.setField(c.d, "wardrobe.json:accs", (c.w.accs || []).concat([kind]), device, now);
    return accOn(c, a.slot, kind, S.accColour(kind), device, now);
}
// kind: "slot|id|colour"; no id takes that slot's off
function accWear(doc, kind, n, turn, device, now, day) {
    var c = tinClub(doc, device, day), k = kind.split("|"), a = S.accById[k[1]];
    if (!c || !S.slots.some(function (t) { return t.id === k[0]; })) return "null";
    if (k[1] && (!a || a.slot !== k[0] || (c.w.accs || []).indexOf(k[1]) < 0 || S.gearColours.indexOf(k[2]) < 0)) return "null";
    return accOn(c, k[0], k[1], k[2], device, now);
}
// ---- the café themes, the phone's looks (ThemesTab.qml; Club.qml buyTheme). LOOKS: Themes.js's list (bundle.js) ----
function lookView(doc, device, day) {
    var c = tinClub(doc, device, day);
    if (!c) return "null";
    var mine = c.a.themes || [];
    return JSON.stringify({ beans: Math.max(0, Math.floor(c.w.beans)), have: LOOKS.filter(function (t) { return mine.indexOf(t.id) >= 0; }).length, total: LOOKS.length,
        looks: LOOKS.map(function (t) { return { id: t.id, name: t.name, about: t.about, price: t.price, renown: t.renown, mine: mine.indexOf(t.id) >= 0 }; }) });
}
// as buyTheme: paid once, never one the renown gives; but not worn, here or on the laptop: that is a tap of its own
// shortcut: bought on both devices while they are apart, it is paid for twice, as the accessories
function lookBuy(doc, kind, n, turn, device, now, day) {
    var c = tinClub(doc, device, day), t = LOOKS.filter(function (x) { return x.id === kind; })[0];
    if (!c || !t || t.renown || (c.a.themes || []).indexOf(kind) >= 0 || !(c.w.beans >= t.price)) return "null";
    Merge.bump(c.d, "wardrobe.json:beans", device, -t.price);
    Merge.setField(c.d, "club.json:themes", (c.a.themes || []).concat([kind]), device, now);
    return JSON.stringify({ doc: JSON.stringify(c.d) });
}
// the worn skin, shiny or plain
function wearShiny(doc, kind, n, turn, device, now, day) {
    var c = tinClub(doc, device, day);
    if (!c || c.w.equipped !== kind || !(c.shinies[kind] > 0)) return "null";
    Merge.setField(c.d, "wardrobe.json:equippedShiny", !c.w.equippedShiny, device, now);
    return JSON.stringify({ doc: JSON.stringify(c.d) });
}

// ---- the sets, and the trick a finished one teaches the cat (SetsTab.qml; Club.qml toggleReward) ----
function trickOf(r) {
    if (r.m) return "The cat learns \"" + r.m + "\"";
    var a = "A " + r.p;
    return { rise: "A puff of " + r.p + " rises from the cat", rain: r.p && r.p[0].toUpperCase() + r.p.slice(1) + " rains down around it", toss: "It tosses a " + r.p + " in the air",
        orbit: a + " circles the cat", pop: a + " pops out of nowhere" }[r.t] || r.p || "";
}
function setsView(doc, device, day) {
    var c = tinClub(doc, device, day);
    if (!c) return "null";
    return JSON.stringify({ sets: S.sets.map(function (st) {
        return { id: st.id, name: st.name, c: st.tier ? S.tierOf[st.tier].c : "", n: st.skins.length, have: st.skins.filter(function (id) { return c.owned[id] > 0; }).length,
            reward: trickOf(st.reward), on: !!(c.a.rewardsOn || {})[st.id] };
    }) });
}
function setTrick(doc, kind, n, turn, device, now, day) {
    var c = tinClub(doc, device, day), st = S.sets.filter(function (x) { return x.id === kind; })[0];
    if (!c || !st || !st.skins.every(function (id) { return c.owned[id] > 0; })) return "null";
    var on = Object.assign({}, c.a.rewardsOn);
    if (on[kind]) delete on[kind];
    else { on[kind] = true; Merge.bumpMap(c.d, "club.json:stats", device, { toggles: 1 }); }
    Merge.setField(c.d, "club.json:rewardsOn", on, device, now);
    return JSON.stringify({ doc: JSON.stringify(c.d) });
}

// ---- the courier's letters and the cat's gifts, to read only: letters are one list where the last writer wins, so a phone that marked one read could drop a new one ----
function postView(doc) {
    var a = fileOf(JSON.parse(doc), "club.json"), gifts = a.gifts || {}, boost = G.boosts(gifts);
    return JSON.stringify({ of: C.letters.length, letters: (a.letters || []).filter(function (l) { return C.letters[l.i]; }).map(function (l) {
        var who = C.letters[l.i].from, w = C.writers[who];
        return { i: l.i, day: l.day, read: !!l.read, from: w.name, body: C.letters[l.i].body, card: { who: who, town: w.town, sky: w.sky, land: w.land } };
    }).reverse(), kinds: G.list.length, gifts: G.order.map(function (id) {
        var e = G.effects[id], all = G.list.filter(function (g) { return g.effect === id; });
        return { id: id, name: e.name, sub: e.sub, unit: e.unit, now: boost[id], cap: e.cap, total: all.length, mine: all.filter(function (g) { return gifts[g.id]; }).map(function (g) { return { name: g.name, art: "gift:" + g.thing + ":" + g.c, n: gifts[g.id] }; }) };
    }) });
}

// ---- the back room (BackRoomTab.qml): fishing, the regulars, the bar's furniture and the star ----
function roomView(doc, device, day) {
    var c = tinClub(doc, device, day);
    if (!c) return "null";
    var a = c.a, own = a.furniture || [], out = a.shelf || [], met = a.regulars || {};
    return JSON.stringify({ fishAt: a.fishAt || 0, beans: Math.floor(c.w.beans || 0), stars: a.stars || 0, from: C.PRESTIGE,
        out: out.length, spots: C.spots, more: C.placeAll(out, own).ids.length - out.length,
        regulars: C.visitors.map(function (x) { return { id: x.id, name: x.name, n: met[x.id] || 0, hearts: C.hearts(met[x.id] || 0) }; }),
        furniture: C.furniture.map(function (f) {
            return { id: f.id, name: f.name, price: f.price, move: f.m, w: f.w, b: f.b, art: M.propLayers(f.id), own: own.indexOf(f.id) >= 0, out: out.indexOf(f.id) >= 0, room: C.fits(out, f.id) };
        }) });
}
function fishCast(doc, kind, n, turn, device, now, day) {
    var c = tinClub(doc, device, day);
    if (!c || now - (c.a.fishAt || 0) < 3600000) return "null";
    Merge.setField(c.d, "club.json:fishAt", now, device, now);
    return JSON.stringify({ doc: JSON.stringify(c.d) });
}
// only within a minute of a cast: the bite comes after 3 to 8 s and lasts 1.5 (Room.kt)
function fishReel(doc, kind, n, turn, device, now, day, hour) {
    var c = tinClub(doc, device, day);
    if (!c || !(now - (c.a.fishAt || 0) < 60000)) return "null";
    var tin = Math.random() < 0.05, beans = tin ? 0 : 5 + Math.floor(Math.random() * 36);
    if (tin) giveTins(c, "main", 1, device);
    payOut(c, 0, beans, { fish: 1 }, device, now, day, hour);
    return JSON.stringify({ doc: JSON.stringify(c.d), tin: tin, beans: beans });
}
// shortcut: bought on both devices while they are apart, it is paid for twice, as the accessories
function roomBuy(doc, kind, n, turn, device, now, day) {
    var c = tinClub(doc, device, day), f = C.furniture.filter(function (x) { return x.id === kind; })[0];
    if (!c || !f || (c.a.furniture || []).indexOf(kind) >= 0 || !(c.w.beans >= f.price)) return "null";
    Merge.bump(c.d, "wardrobe.json:beans", device, -f.price);
    Merge.setField(c.d, "club.json:furniture", (c.a.furniture || []).concat([kind]), device, now);
    if (C.fits(c.a.shelf || [], kind)) Merge.setField(c.d, "club.json:shelf", (c.a.shelf || []).concat([kind]), device, now);
    return JSON.stringify({ doc: JSON.stringify(c.d) });
}
// kind: "all" puts out what fits, "none" puts all away, a piece's id takes it out or back
function roomShelf(doc, kind, n, turn, device, now, day) {
    var c = tinClub(doc, device, day);
    if (!c) return "null";
    var own = c.a.furniture || [], out = c.a.shelf || [], to;
    if (kind === "all") to = C.placeAll(out, own).ids;
    else if (kind === "none") to = [];
    else if (out.indexOf(kind) >= 0) to = out.filter(function (x) { return x !== kind; });
    else if (own.indexOf(kind) >= 0 && C.fits(out, kind)) to = out.concat([kind]);
    else return "null";
    Merge.setField(c.d, "club.json:shelf", to, device, now);
    return JSON.stringify({ doc: JSON.stringify(c.d) });
}
// shortcut: started over on both devices while they are apart, the XP goes under zero once; worth a check once that happens
function roomStar(doc, kind, n, turn, device, now, day, hour) {
    var c = tinClub(doc, device, day);
    if (!c || C.levelOf(c.a.xp, C.need) < C.PRESTIGE) return "null";
    Merge.setField(c.d, "club.json:stars", (c.a.stars || 0) + 1, device, now);
    Merge.bump(c.d, "club.json:xp", device, -c.a.xp);
    payOut(c, 0, 1000, {}, device, now, day, hour);
    return JSON.stringify({ doc: JSON.stringify(c.d) });
}

// ---- the cat's place (CatPlace.qml): what the room cat does once it reaches a thing ----
function catMouth(dir) { return String(M.mouthX(dir)); } // the sandbox hands back strings only
function treatOf(id) { var s = S.byId[id]; return (s && s.treat) || "fish"; }
function placeTreat() {
    var chew = M.R(3, [{ d: 120, mouth: 0.5 }, { d: 120, mouth: 0 }]);
    return JSON.stringify([{ d: 200, hy: 1.5, lookY: 1, eyes: "half" }].concat(chew, [{ d: 200, hy: 0, lookY: 0, eyes: "happy", h: 400 }], M.heart("p1")));
}
function placePounce(by, wig) { return JSON.stringify((wig ? M.wig(0) : []).concat(M.pounce(by))); } // lands by units on: the mouth on the dot
function placeScratch() {
    return JSON.stringify([{ d: 200, stand: 1, rot: 18, by: -3, hy: -2, lookY: -1, eyes: "squint" }]
        .concat(M.R(5, [{ d: 0, pawO: 1, reach: 10 }, { d: 120, paw: 160 }, { d: 120, paw: 120 }]), [{ d: 0, pawO: 0 }, { d: 200, stand: 0, rot: 0, by: 0, hy: 0, lookY: 0, eyes: "happy", h: 400 }]));
}
// the toys it owns, in the order they were bought (CatPlace.qml:owned)
function placeToys(doc) {
    var d = JSON.parse(doc), a = fileOf(d, "club.json"), own = a.furniture || [];
    return JSON.stringify({ away: !!a.toysAway, toys: C.furniture.filter(function (f) { return own.indexOf(f.id) >= 0; }).map(function (f) {
        return { id: f.id, name: f.name, s: f.s, w: f.w, b: f.b }; // drawn from toyArt
    }) });
}
// CatPlace.qml:poked, tossed and tidy
function placeToy(id, dir) {
    if (id === "box") return JSON.stringify([{ d: 120, by: -4, bx: dir * 6, stand: 1 }, { d: 120, by: 0, bx: dir * 11.5, stand: 0 },
        { d: 200, eyes: "wide", hy: -2, earL: 10, earR: -10, h: 700 }, { d: 200, hy: 2, eyes: "open", h: 900 }, { d: 120, hy: -1.5, eyes: "happy", h: 600 }, { d: 200, hy: 0 },
        { d: 120, by: -4, bx: dir * 6, stand: 1 }, { d: 120, by: 0, bx: 0, stand: 0 }]);
    var f = C.furniture.filter(function (x) { return x.id === id; })[0];
    return JSON.stringify(stepsOf((f && M.extra[f.m]) || M.special.bat, 60));
}
function placeFling(id, dir) {
    return JSON.stringify(M.wig(0).concat(M.pounce(dir * 4), id !== "yarn" ? [] : M.R(3, [{ d: 200, rot: -25, face: -1, eyes: "squint" }, { d: 200, rot: 20, face: 1 }]), id !== "yarn" ? [] : [{ d: 200, rot: 0, eyes: "happy", h: 300 }]));
}
function placeTidy(away) {
    return JSON.stringify(away ? [{ d: 200, lookY: 1, hy: 1.5, eyes: "half", earL: -20, earR: 20, h: 900 }, { d: 200, hy: 1, h: 500 }, { d: 200, lookY: 0, hy: 0, eyes: "open", earL: 0, earR: 0 }]
        : [{ d: 120, by: -3, eyes: "happy", earL: 10, earR: -10 }, { d: 200, by: 0 }, { d: 120, by: -2 }, { d: 200, by: 0, h: 300 }, { d: 200, eyes: "open", earL: 0, earR: 0 }]);
}
function toysTidy(doc, away, device, now, day) {
    var c = tinClub(doc, device, day);
    if (!c || !!c.a.toysAway === away) return "null";
    Merge.setField(c.d, "club.json:toysAway", away, device, now);
    return JSON.stringify({ doc: JSON.stringify(c.d) });
}
// add: {stat: times}, once: stats that only ever count to one
function placeCount(doc, add, once, device, day) {
    var c = tinClub(doc, device, day), st = JSON.parse(add);
    if (!c) return "null";
    JSON.parse(once).forEach(function (k) { if (!(c.stats[k] >= 1)) st[k] = 1; });
    if (!Object.keys(st).length) return "null";
    Merge.bumpMap(c.d, "club.json:stats", device, st);
    return JSON.stringify({ doc: JSON.stringify(c.d) });
}
// the dock cat's: as placeCount, and each of add.pets is Club.pet's cheer(4) then catGain(2), as the bar's cat's pets are
function dockCount(doc, add, once, device, now, day) {
    var r = placeCount(doc, add, once, device, day), pets = JSON.parse(add).pets || 0;
    if (r === "null" || !pets) return r;
    var c = tinClub(JSON.parse(r).doc, device, day);
    if (c.d.fields["club.json:catXp"] && !c.d.counters["club.json:catXp"]) return r; // the cat's XP still a plain field (sync v1)
    var st = {};
    for (var i = 0; i < pets; i++) cheerGain(c, 4, 2, st, device, now);
    Merge.bumpMap(c.d, "club.json:stats", device, st);
    return JSON.stringify({ doc: JSON.stringify(c.d) });
}
// Club.qml cheer(n) then catGain(g) on a tinClub: mood a field, the cat's XP a counter both sides' gains add up in, the
// stats it counts into st (the caller bumps them), and a café tin for every 5th cat level reached
function cheerGain(c, n, g, st, device, now) {
    var a = c.a, mood = Math.max(0, Math.min(100, (a.mood || 0) + n)), xp = Math.round(g * (mood >= 65 ? 1.5 : 1));
    a.mood = mood;
    Merge.setField(c.d, "club.json:mood", mood, device, now);
    if (mood >= 88 && !(c.stats.joy >= 1)) st.joy = 1;
    if (mood < 20 && !(c.stats.grumpy >= 1)) st.grumpy = 1;
    Merge.bump(c.d, "club.json:catXp", device, xp);
    st.catXpGained = (st.catXpGained || 0) + xp;
    var tins = 0;
    for (var L = C.levelOf(a.catXp || 0, C.catNeed) + 1, to = C.levelOf((a.catXp || 0) + xp, C.catNeed); L <= to; L++) if (L % 5 === 0) tins++;
    a.catXp = (a.catXp || 0) + xp;
    if (tins) giveTins(c, "main", tins, device);
}
// ---- the cat's gift on its rug (CatPlace.qml's Gift; Club.qml takeGift, cheer and catGain). The phone only shows and
// takes the one the laptop left: valid on its day, while the cat's XP is a counter that both sides' gains add up in ----
function giftOf(doc, device, day) {
    var c = tinClub(doc, device, day), g = c && c.a.giftDay === day && G.byId[c.a.gift];
    if (!g || (c.d.fields["club.json:catXp"] && !c.d.counters["club.json:catXp"])) return null;
    return { c: c, g: g };
}
function placeGift(doc, device, day) {
    var x = giftOf(doc, device, day);
    if (!x) return "null";
    var g = x.g, gifts = x.c.a.gifts || {}, e = G.effects[g.effect], more = {};
    more[g.id] = (gifts[g.id] || 0) + 1;
    var was = G.boosts(gifts)[g.effect], now = G.boosts(Object.assign({}, gifts, more))[g.effect];
    return JSON.stringify({ id: g.id, name: g.name, c: g.c, art: "gift:" + g.thing + ":" + g.c, title: "A gift from " + (x.c.a.catName || "the cat") + " · " + g.name,
        text: (gifts[g.id] ? "" : "A new kind for the collection. ") + (was < e.cap ? e.name + ": +" + Math.min(e.per, e.cap - was) + e.unit + ", " + now + e.unit + " of " + e.cap + e.unit + " now, for good. " + e.sub + "."
            : "Its " + e.name.toLowerCase() + " is already at the " + e.cap + e.unit + " cap.") });
}
// shortcut: gifts is a plain field, so a gift taken on each side while apart keeps only the later count; a map counter if that happens
function placeGiftTake(doc, device, now, day) {
    var x = giftOf(doc, device, day);
    if (!x) return "null";
    var c = x.c, a = c.a, g = x.g, gifts = Object.assign({}, a.gifts), st = { gifts: 1 };
    gifts[g.id] = (gifts[g.id] || 0) + 1;
    Merge.setField(c.d, "club.json:gifts", gifts, device, now);
    Merge.setField(c.d, "club.json:gift", "", device, now);
    cheerGain(c, 3, 3, st, device, now);
    Merge.bumpMap(c.d, "club.json:stats", device, st);
    return JSON.stringify({ doc: JSON.stringify(c.d) });
}

// ---- the dock's second cat, its visitors and its walk (Bar.qml second, Visitor.qml, WindowWalk.qml) ----
// the second cat's skin, from cat level 10 (Bar.qml second); "" for none
function dockSecond(doc) {
    var a = fileOf(JSON.parse(doc), "club.json");
    return a.second && S.byId[a.second] && C.levelOf(a.catXp || 0, C.catNeed) >= 10 ? a.second : "";
}
// who comes (Visitor.qml come): one in twenty the courier, a bird with an envelope; from 1 to 4 am one in three the owl.
// hour comes from the phone; with its face, how it moves and its gait (Club.js visitors, gaits)
function dockVisitor(hour) {
    var day = C.visitors.filter(function (v) { return v.id !== "owl"; }), rare = Math.random() < 0.05;
    var v = rare ? C.visitorById.bird : hour >= 1 && hour < 4 && Math.random() < 1 / 3 ? C.visitorById.owl : day[Math.floor(Math.random() * day.length)];
    return JSON.stringify({ kind: v.id, rare: rare, face: v.face, move: v.move, gait: C.gaits[v.move] });
}
// a visitor greeted with a tap (Club.qml visit): a heart for a regular every 10 visits with 50 beans a heart, cheer(8),
// catGain(10), gain(5) and 2 beans; the courier (rare) leaves a café tin and the next letter
// shortcut: regulars and letters are plain fields, so a visit on each side while apart keeps only the later one (a heart is still paid once); map counters if that matters
function dockVisit(doc, kind, rare, device, now, day, hour) {
    var c = tinClub(doc, device, day);
    if (!c || (c.d.fields["club.json:catXp"] && !c.d.counters["club.json:catXp"])) return "null";
    var a = c.a, st = { visitors: 1 }, beans = 2;
    if (kind) {
        var regs = Object.assign({}, a.regulars), n = (regs[kind] || 0) + 1, h = C.hearts(n);
        regs[kind] = n;
        Merge.setField(c.d, "club.json:regulars", regs, device, now);
        if (h > C.hearts(n - 1)) {
            beans += 50 * h;
            var paid = {};
            paid[kind + ":" + h + ":" + 50 * h] = 1;
            Merge.bumpMap(c.d, "club.json:heartsPaid", device, paid); // paid back once if the laptop paid it too (merge.js ONCE)
        }
    }
    cheerGain(c, 8, 10, st, device, now);
    if (rare) {
        st.rare = 1;
        giveTins(c, "main", 1, device);
        var had = a.letters || [];
        if (C.letters[had.length]) Merge.setField(c.d, "club.json:letters", had.concat([{ i: had.length, day: day, read: false }]), device, now);
    }
    payOut(c, 5, beans, st, device, now, day, hour);
    return JSON.stringify({ doc: JSON.stringify(c.d) });
}
// the tip a visitor leaves once the cat has said hello (Club.qml tip): 1–5 beans, 10–25 from the courier or the owl (big)
function dockTip(doc, big, device, now, day, hour) {
    var c = tinClub(doc, device, day);
    if (!c) return "null";
    var n = (big ? 10 + Math.floor(Math.random() * 16) : 1 + Math.floor(Math.random() * 5)) + c.boost.tips;
    payOut(c, 0, n, {}, device, now, day, hour);
    return JSON.stringify({ doc: JSON.stringify(c.d), n: n });
}
// the walk on home's row above the dock (M.roam on one window top): a..b where it may stand, y the row's top, in cat
// units from where it lies; [] for a row too short to walk (20: a phone's row leaves 24–36 beside its 30-unit box, the
// laptop's windows ask 40)
function catRoam(a, b, y) { return JSON.stringify(b - a >= 20 ? M.roam([{ a: a, b: b, y: y }]) : []); }
function catRoamHome(bx, by) { return JSON.stringify(M.roamHome(bx, by)); }

// ---- the counter (Counter.qml serve and earn, CounterPlace.qml's cup), served by hand on the phone ----
// The café is the laptop's counter.json as synced: the phone reads its staff, upgrades and perks and adds its own
// drinks to the café's totals, by the laptop's rules (Counter.js, as K). Its line and clock (`here`: line, arriveAt,
// next, starWeek, bank) are the phone's own, kept by the app: customers come in by K.advance with no staff, so the
// staff's idle pay runs on the laptop alone (crema/sync/laptop.mjs LOCAL).
// shortcut: the counter's achievement counts the laptop's place keeps (cFest, cSeason, cOffices, cGroups) don't count a phone drink; add them if the phone ever counts club stats
var COUNTER_KINDS = C.visitors.filter(function (v) { return v.id !== "owl"; }).map(function (v) { return v.id; });
function cafeOf(d, day, hour) {
    var c = fileOf(d, "counter.json"), a = fileOf(d, "club.json");
    if (!d.counters["counter.json:served"]) return null; // the laptop's café hasn't synced yet
    var st = { lv: c.lv || {}, gens: c.gens || {}, renown: c.renown || 0, perks: c.perks || [], taught: c.taught || 0 }, date = dateOf(day);
    return { c: c, st: st, lvl: K.level(c.served || 0),
        ctx: { seasons: S.holidaysOn(date, a.birthday || ""), fest: K.festival(date), month: date.getMonth(), perks: st.perks, hour: hour } };
}
function counterLine(cafe, hereJson, now) {
    var h = hereJson ? JSON.parse(hereJson) : {};
    var s = { line: h.line || [], arriveAt: h.arriveAt || now - K.ARRIVE + 3000, apprAt: now, headAt: now, paidAt: now, next: h.next || 0,
        served: cafe.c.served || 0, starWeek: h.starWeek == null ? -1 : h.starWeek };
    // no staff and no head barista here: only who comes in (what advance would pay is the laptop's)
    K.advance(s, now, { lv: cafe.st.lv, gens: {}, renown: cafe.st.renown, perks: cafe.st.perks.filter(function (p) { return p !== "head"; }), taught: 0 },
        Math.random, COUNTER_KINDS, cafe.ctx);
    return { line: s.line, arriveAt: s.arriveAt, next: s.next, starWeek: s.starWeek, bank: h.bank || 0 };
}
function orderView(o) {
    var d = K.drinkById[o.drink] || {}, a = K.aim(o);
    return { drink: o.drink, name: d.name || o.drink, cup: K.wareText(o), ware: o.ware || "glass", size: o.size, shots: o.shots, decaf: !!o.decaf,
        liquid: o.liquid, milk: o.liquid ? K.milkNames[o.liquid] || o.liquid : "", heat: d.liquid === "milk" ? K.milkText(o) : "", iced: !!d.iced,
        syrup: o.syrup ? K.syrupNames[o.syrup] || o.syrup : "", syrupId: o.syrup, topping: o.topping ? K.toppingNames[o.topping] : "", toppingId: o.topping,
        tea: o.tea, note: o.note, pastry: o.pastry ? K.pastryNames[o.pastry] : "", pastryId: o.pastry, fill: a.fill, temp: a.temp, foam: a.foam };
}
// what the counter screen shows: the café as synced, the phone's line now (`here` to keep), the kit's settings
function counterView(doc, hereJson, now, day, hour) {
    var cafe = cafeOf(JSON.parse(doc), day, hour);
    if (!cafe) return "null";
    var h = counterLine(cafe, hereJson, now), st = cafe.st, lvls = K.LEVELS;
    return JSON.stringify({ here: h, level: cafe.lvl + 1, served: cafe.c.served || 0, next: lvls[cafe.lvl + 1] || 0, price: K.price(st),
        room: K.line(st), arriveIn: Math.max(0, h.arriveAt + K.arrive(st, cafe.ctx) - now), sweet: K.sweet(st), doser: K.up(st, "doser") > 0,
        frother: K.up(st, "frother") > 0, knock: K.perk(st, "knock"), milks: K.milksFor(st), syrups: K.syrups.concat(K.seasonal(cafe.ctx).map(function (x) { return K.drinkById[x] && K.drinkById[x].syrup; }).filter(Boolean)),
        toppings: K.toppings, teas: K.teas, pastries: K.pastries, grind: K.GRIND, basket: K.BASKET, dose: K.DOSE, scald: K.SCALD, shotFill: { demitasse: K.shotOf("demitasse"), other: K.shotOf("glass") }, wares: K.wares,
        names: { milk: K.milkNames, syrup: Object.assign({}, K.syrupNames), topping: K.toppingNames, pastry: K.pastryNames, ware: K.wareNames },
        line: h.line.map(function (c) {
            var v = C.visitors.filter(function (x) { return x.id === c.kind; })[0];
            return { id: c.id, kind: c.kind, who: v ? v.name : c.kind, vip: c.vip || "", due: c.due || 0, made: (c.made || []).length, orders: K.wants(c).map(orderView) };
        }) });
}
// the cup's parts the laptop's hands make by the second, by its rules: a pull's shots, the pitcher on the steam wand
function counterPull(doc, g, grams, tamp, day, hour) {
    var cafe = cafeOf(JSON.parse(doc), day, hour);
    return JSON.stringify({ shots: K.dose(grams).shots, q: K.pullQuality(g, grams, tamp, K.sweet(cafe ? cafe.st : {})) });
}
function counterSteam(milkJson, deep, dt, stopAt) {
    return JSON.stringify(K.steam(JSON.parse(milkJson), deep ? K.STRETCH + 1 : 0, dt, stopAt));
}
// a cup handed to customer id (Counter.qml serve): the café's totals and the beans go into the doc as this phone's
// shares, the line into `here`; the app keeps `here` first, then the doc, so a customer is never paid for twice
function counterServe(doc, hereJson, id, cupJson, device, now, day, hour) {
    var d = JSON.parse(doc), cafe = cafeOf(d, day, hour);
    if (!cafe) return "null";
    var h = JSON.parse(hereJson), cup = JSON.parse(cupJson), c = h.line.filter(function (x) { return x.id === id; })[0];
    if (!c) return "null";
    var st = cafe.st, vip = c.vip === "catering" && now > c.due ? "late" : c.vip || "";
    var os = K.wants(c), m = K.match(c, cup), o = os[m.i], cash = K.perk(st, "cashier") && os.length + (c.made || []).length > 1;
    var beans = K.pay(st, o, m.score, vip, cafe.ctx, cup) * (cash ? 1.1 : 1);
    if (!beans) return JSON.stringify({ result: { score: m.score, stars: K.stars(m.score), beans: 0, left: os.length, vip: vip } });
    var add = function (k, n) { Merge.bump(d, "counter.json:" + k, device, n); };
    add("served", 1); add("byHand", 1);
    if (K.stars(m.score) === 3) add("perfect", 1); // a tip, as Counter.qml TIP (K.TIP shares a const line, so the bundle has no name for it)
    var made = (c.made || []).concat([Object.assign({ drink: o.drink, score: m.score }, cup)]);
    var left = os.filter(function (x, i) { return i !== m.i; }), owed = (c.owed || 0) + (cash && left.length ? 0 : beans), paid, res;
    if (left.length) {
        paid = cash ? beans : 0;
        h.line = h.line.map(function (x) { return x.id === id ? Object.assign({}, x, { orders: left, made: made, owed: owed, order: undefined }) : x; });
        res = { score: m.score, stars: K.stars(m.score), beans: paid, left: left.length, vip: vip, tray: true };
    } else {
        h.line = h.line.filter(function (x) { return x.id !== id; });
        var all = Math.round(made.reduce(function (t, x) { return t + x.score; }, 0) / made.length), rave = c.vip === "critic" && m.score >= K.RAVE;
        if (rave) add("stars", 1);
        if (c.vip === "star") Merge.setField(d, "counter.json:photos", (cafe.c.photos || []).concat([{ kind: c.kind, at: now }]), device, now);
        paid = owed;
        res = { score: all, stars: K.stars(all), beans: owed, left: 0, vip: vip, rave: rave, drinks: made.length };
    }
    // Counter.qml earn: the café counts all of it, the wardrobe the whole beans; the fraction waits in this phone's bank
    if (paid) {
        var b = (h.bank || 0) + paid, whole = Math.floor(b);
        h.bank = b - whole;
        add("earned", paid);
        if (whole) { Merge.bump(d, "wardrobe.json:beans", device, whole); Merge.bump(d, "wardrobe.json:earned", device, whole); }
    }
    return JSON.stringify({ doc: JSON.stringify(d), here: h, result: res });
}
