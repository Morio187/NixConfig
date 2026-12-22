// The phone's way into the laptop cat (appended after CatMoves.js as M and Skins.js as S in assets/cat.js).
// Each call returns a JSON string. The draw follows CafeCat.qml's idle timer for a cat off the bar, as in the
// cat's place: no bar-only moves, no club pools yet.

// a move's steps: functions of the room it has and the bar's spots are run here, once, as the laptop does on play
function stepsOf(m, room) {
    return typeof m.s === "function" ? m.s(Math.max(60, room), {}) : m.s;
}
var fits = m => !M.barOnly.includes(m.n);

function catLook(id, shiny) {
    var lk = S.dress(S.look(id, !!shiny), {});
    return JSON.stringify(lk);
}
function catSkins() {
    return JSON.stringify(S.list.map(s => ({ id: s.id, name: s.name, tier: s.tier })));
}
// ctx: { month, hour, weather, cold, hot, day, moon, flat, music }; recent: the last 15 move names; lookMoves: the skin's own
function catPick(ctxJson, recentJson, lookMovesJson, room, inPlace) { // inPlace: only moves that stay where it lies (the cat's place has no 60 units to roam)
    var ctx = JSON.parse(ctxJson), recent = JSON.parse(recentJson), own = JSON.parse(lookMovesJson);
    ctx.at = {};
    ctx.moon = M.fullMoon(new Date());
    var stays = m => typeof m.s !== "function" && m.s.every(s => s.bx === undefined || Math.abs(s.bx) <= 4);
    var fresh = m => m && !recent.includes(m.n) && fits(m) && (!inPlace || stays(m));
    var mine = own.map(n => M.extra[n]).filter(fresh);
    var now = M.moments.filter(m => fresh(m) && m.when(ctx));
    var x = Math.random();
    var pool = now.length && Math.random() < 0.25 ? now : x < 0.3 && mine.length ? mine
        : (Math.random() < 0.6 ? M.big : M.moves).filter(m => fresh(m) && (!m.when || m.when(ctx)));
    if (!pool.length) pool = M.moves.filter(m => fresh(m) && (!m.when || m.when(ctx))); // the big ones all roam
    var m = pool[Math.floor(Math.random() * pool.length)];
    return JSON.stringify({ n: m.n, s: stepsOf(m, room) });
}
function catSpecial(name, room) {
    var m = M.special[name];
    return JSON.stringify({ n: m.n ?? name, s: stepsOf(m, room) });
}
function catGo(from, to, pace) {
    return JSON.stringify(M.go(from, to, pace));
}
function catRest() {
    return JSON.stringify(M.rest);
}
function catProp(kind) {
    return JSON.stringify(M.propLayers(kind));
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
function clubView(doc) {
    var d = JSON.parse(doc), a = fileOf(d, "club.json"), wj = fileOf(d, "wardrobe.json");
    if (typeof a.xp !== "number" || !a.stats || !wj.owned) return "null";
    var w = { opened: wj.opened || 0, count: Object.keys(wj.owned).filter(function (id) { return S.byId[id]; }).length, earned: wj.earned || 0,
        worn: wj.worn || [], shinies: wj.shinies || {}, accs: wj.accs || [] };
    var owns = Object.assign({ maxDup: Math.max.apply(null, [0].concat(Object.values(wj.owned))) }, S.ownCounts(wj.owned));
    var sets = S.sets.filter(function (st) { return st.skins.every(function (id) { return wj.owned[id]; }); }).length;
    var st = C.statsOf(a, w, owns, sets, 0, S.slots, S.accessories); // the counter game's best is the laptop's alone
    var L = C.levelOf(a.xp, C.need), cL = C.levelOf(a.catXp, C.catNeed);
    var told = a.told || [];
    return JSON.stringify({
        level: L, frac: (a.xp - C.need(L)) / (C.need(L + 1) - C.need(L)), toNext: C.need(L + 1) - a.xp,
        title: C.titleAt(L) + ((st.cRenown || 0) >= 100 ? " · Café legend" : "") + (a.stars ? " " + "★".repeat(a.stars) : ""),
        catName: a.catName || "", catLevel: cL, catFrac: (a.catXp - C.catNeed(cL)) / (C.catNeed(cL + 1) - C.catNeed(cL)), mood: C.moodOf(a.mood || 0),
        beans: Math.floor(wj.beans || 0), tins: wj.tins || 0, opened: w.opened, count: w.count, all: S.list.length,
        equipped: S.byId[wj.equipped] ? wj.equipped : "house",
        tiers: S.tiers.concat([S.tierOf.unique]).map(function (t) { return { id: t.id, name: t.name, c: t.c }; }),
        skins: S.list.filter(function (s) { return wj.owned[s.id]; }).map(function (s) {
            return { id: s.id, name: s.name, tier: s.tier, n: wj.owned[s.id], shiny: (wj.shinies || {})[s.id] || 0 };
        }),
        ach: C.ach.map(function (x) { return { id: x.id, name: x.name, desc: x.desc, n: x.n, at: C.progress(x, st), done: told.indexOf(x.id) >= 0 }; })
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
// the tins that can be opened or bought now (TinsTab.qml's cards)
function tinView(doc, device, day) {
    var c = tinClub(doc, device, day);
    if (!c) return "null";
    return JSON.stringify({ turn: c.turn, beans: Math.max(0, Math.floor(c.w.beans)), most: S.CHUNK, tins: S.tins.filter(function (t) {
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
    var d = c.d, w = c.w, main = kind === "main", id = function (k) { return "wardrobe.json:" + k; };
    var r = S.drawMany(kind, n, { owned: c.owned, shinies: c.shinies, dry: (main ? w.sinceLegend : (w.since || {})[kind]) || 0, wish: (w.wish || []).filter(function (x) { return !c.owned[x]; }) }, {
        wx: S.weathers.some(function (x) { return x.kind === wx; }) ? wx : "", wxP: S.WEATHERED + c.boost.weather / 100,
        luck: c.boost.luck / 100, shinyP: (1 + c.boost.shiny / 100) / S.SHINY, dupe: c.boost.dupe, xpOf: C.xpOf
    }, Math.random);
    var t = S.tally(null, r.out), got = S.addTally({}, {}, t), gotOn = Object.assign({}, w.gotOn), month = {}, st = {};
    Merge.bumpMap(d, id("owned"), device, got.owned);
    Merge.bumpMap(d, id("shinies"), device, got.shinies);
    Object.keys(got.owned).forEach(function (k) { if (!gotOn[k]) gotOn[k] = day; });
    Merge.setField(d, id("gotOn"), gotOn, device, now);
    month[day.slice(0, 7)] = n;
    Merge.bumpMap(d, id("months"), device, month);
    giveTins(c, kind, -n, device);
    Merge.bump(d, id("opened"), device, n);
    if (main) Merge.setField(d, id("sinceLegend"), r.dry, device, now);
    else { var since = Object.assign({}, w.since); since[kind] = r.dry; Merge.setField(d, id("since"), since, device, now); }
    // XP, twice in the happy hour, and what the levels it reaches pay
    var more = (hour === C.happyOf(day) ? 2 * t.xp : t.xp) * (1 + c.boost.xp / 100) + xpCarry, xp = Math.floor(more), beans = t.beans, up = null;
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
    // what the achievements count; the laptop pays those itself once it sees them
    if (xp) st.xpGained = xp;
    if (t.hol) st.holidayTins = t.hol;
    var once = { pity: t.pity, shinyLegend: t.shinyBig, lucky: t.firstBig && (w.opened || 0) + t.firstBig <= 10, night: hour >= 2 && hour < 5, early: hour >= 5 && hour < 7 };
    Object.keys(once).forEach(function (k) { if (once[k] && !(c.stats[k] >= 1)) st[k] = 1; });
    Merge.bumpMap(d, "club.json:stats", device, st);

    var out = { doc: JSON.stringify(d), kind: kind, up: up, left: tinsOf(c, kind) - n + (main && up ? up.tins : 0) };
    var dressed = function (x, shiny) { return S.dress(S.look(x, shiny), {}); };
    var tier = function (x) { return S.tierOf[S.byId[x].tier]; };
    if (n === 1) {
        // the strip that rolls (TinReel.qml): the skin drawn stands at `win`, the rest are there to roll past
        var g = r.out[0], win = 44, reel = [];
        for (var i = 0; i < 48; i++) {
            var x = i === win ? g.id : S.roll(kind, Math.random, 0);
            reel.push({ c: tier(x).c, look: dressed(x, i === win && g.shiny) });
        }
        out.one = { id: g.id, name: S.byId[g.id].name, tier: tier(g.id).name, c: tier(g.id).c, rank: tier(g.id).rank, shiny: g.shiny, isNew: g.isNew, beans: g.beans, xp: g.xp,
            why: (g.pity ? " · after a dry spell" : "") + (g.wished ? " · a wish come true" : "") + (g.pool.indexOf("wx-") === 0 ? " · " + S.weathers.find(function (y) { return y.id === g.pool; }).at : ""),
            odds: S.odds(g.id), win: win, reel: reel };
    } else {
        out.haul = { n: t.n, fresh: t.fresh, shiny: t.shiny, beans: t.beans, xp: t.xp, rows: S.rows(t).map(function (y) {
            return { id: y.id, name: S.byId[y.id].name, c: tier(y.id).c, rank: tier(y.id).rank, shiny: y.shiny, n: y.n, isNew: y.isNew, beans: y.beans };
        }) };
    }
    return JSON.stringify(out);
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
