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
function syncSet(doc, key, valueJson, device, now) {
    return JSON.stringify(Merge.setField(JSON.parse(doc), key, JSON.parse(valueJson), device, now));
}
// the values the phone wears: { id: value } for the fields asked for (counters: their totals)
function syncValues(doc, idsJson) {
    var d = JSON.parse(doc), out = {};
    JSON.parse(idsJson).forEach(function (id) {
        if (d.counters[id]) out[id] = Merge.total(d, id);
        else if (d.fields[id]) out[id] = d.fields[id].v;
    });
    return JSON.stringify(out);
}

// ---- the café club, read from the synced doc (club.json and wardrobe.json as the laptop keeps them) ----
// a file's keys as the laptop's file has them: fields, and counters as their totals (merge.js)
function fileOf(d, f) {
    var o = {};
    Object.keys(d.fields).forEach(function (id) { if (id.indexOf(f + ":") === 0) o[id.slice(f.length + 1)] = d.fields[id].v; });
    Object.keys(d.counters).forEach(function (id) { if (id.indexOf(f + ":") === 0) o[id.slice(f.length + 1)] = Merge.total(d, id); });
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
