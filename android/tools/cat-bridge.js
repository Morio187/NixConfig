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
function catPick(ctxJson, recentJson, lookMovesJson, room) {
    var ctx = JSON.parse(ctxJson), recent = JSON.parse(recentJson), own = JSON.parse(lookMovesJson);
    ctx.at = {};
    ctx.moon = M.fullMoon(new Date());
    var fresh = m => m && !recent.includes(m.n) && fits(m);
    var mine = own.map(n => M.extra[n]).filter(fresh);
    var now = M.moments.filter(m => fresh(m) && m.when(ctx));
    var x = Math.random();
    var pool = now.length && Math.random() < 0.25 ? now : x < 0.3 && mine.length ? mine
        : (Math.random() < 0.6 ? M.big : M.moves).filter(m => fresh(m) && (!m.when || m.when(ctx)));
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
