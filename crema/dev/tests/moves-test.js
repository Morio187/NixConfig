const fs = require("fs");
const M = new Function(fs.readFileSync(__dirname + "/../../modules/bar/CatMoves.js", "utf8").replace(".pragma library", "") + ";return {check,extra,props,rest,moves,big,propLayers}")();
const S = new Function(fs.readFileSync(__dirname + "/../../modules/bar/Skins.js", "utf8").replace(".pragma library", "") + ";return {list,look,gear,kit}")();
const bad = M.check();
console.log("check:", bad.length ? bad : "ok", "| extra", Object.keys(M.extra).length, "| props", Object.keys(M.props).length);
const missing = new Set();
S.list.forEach(s => S.look(s.id).moves.forEach(n => { if (!M.extra[n]) missing.add(n); }));
S.list.forEach(s => { const k = S.look(s.id).fx.spark; if (k && !M.props[k]) missing.add("spark " + k); });
console.log("missing:", [...missing]);
const unused = Object.keys(M.extra).filter(n => !S.list.some(s => (s.moves ?? []).includes(n)));
console.log("unused extra:", unused);
// props stay on screen: y >= 1 (screen top) after scale
let high = [];
for (const m of Object.values(M.extra)) {
  const steps = typeof m.s === "function" ? m.s(300, {}) : m.s;
  steps.forEach(s => { for (const p of ["p1", "p2"]) if (s[p + "y"] !== undefined && s[p + "y"] < 2) high.push(m.n + " " + p + "y " + s[p + "y"]); if (s.by < -3.1) high.push(m.n + " by " + s.by); });
}
console.log("too high:", high);
// the moments: full moons of Nov and Dec 2026 found, a quarter moon not; every step within the 280 ms ceiling
const X = new Function(fs.readFileSync(__dirname + "/../../modules/bar/CatMoves.js", "utf8").replace(".pragma library", "") + ";return {fullMoon,moments}")();
const assert = require("assert");
assert(X.fullMoon(new Date(Date.UTC(2026, 11, 24, 1))) && X.fullMoon(new Date(Date.UTC(2026, 10, 24, 15))));
assert(!X.fullMoon(new Date(Date.UTC(2026, 11, 10))));
X.moments.forEach(m => (typeof m.s === "function" ? m.s(300, { batt: -60 }) : m.s).forEach(s => assert((s.d ?? 0) <= 280, m.n)));
// the body: every pose draws finite paths, standing paws are on the floor, a planted one stays put, and gear on the back keeps its shape
const G = new Function("\"use strict\";" + fs.readFileSync(__dirname + "/../../modules/bar/CatMoves.js", "utf8").replace(".pragma library", "") + ";return {along,trunk,trunkD,legJ,legD,tailP,tailD,markD,layOut,pieces,raisedJ,headAt,headK,planOf,turn,asleep,asleepFor,wake,moves}")();
const marks = new Set();
S.list.forEach(s => S.look(s.id).marks.body.forEach(o => marks.add(o.d)));
Object.values(S.gear).forEach(g => (g("#c04040").body ?? []).forEach(o => marks.add(o.d))); // what it wears on its back
assert(marks.size > 50);
const still = { phase: 0, gait: 0, gaitLen: 7, stride: 0, gallop: false, dir: 1, amp: 1 };
const fine = (d, why) => assert(d.length > 5 && !/NaN|undefined|Infinity/.test(d), why);
for (const [stand, sit, bow, arch, crouch] of [[0, 0, 0, 0, 0], [1, 0, 0, 0, 0], [0, 1, 0, 0, 0], [0.5, 0, -0.45, 0, 0], [1, 0, 1, 0, 0], [1, 0, 0, 1, 0], [1, 0, 0, 0, 1], [0.5, 0.5, 0, 0, 0]]) {
    const c = G.trunk(stand, sit, bow, arch, crouch, 1, 1), why = "pose " + [stand, sit, bow, arch, crouch];
    fine(G.trunkD(c, [9, 5], [8, 9]), why);
    for (let i = 0; i < 4; i++) {
        const j = G.legJ(c, i, still, 0, 0);
        Object.values(G.legD(c, i, j)).forEach(d => fine(d, why));
        if (stand === 1 && !bow)
            assert(Math.abs(j[3][1] + 0.75 - c.floor) < 0.01, why + " leg " + i);
    }
    ["cat", "bob", "curl"].forEach(k => Object.values(G.tailD(G.tailP(c, k, 0.5, 10, 5), 4)).forEach(d => fine(d, why)));
    marks.forEach(d => fine(G.markD(d, c), why + " mark " + d));
}
const up = G.trunk(1, 0, 0, 0, 0, 1, 1), foot = bx => G.legJ(up, 3, Object.assign({}, still, { phase: -bx * Math.PI / 7, gait: 1 }), 0, 0)[3];
assert(Math.abs((foot(-2)[0] - 2) - (foot(-5)[0] - 5)) < 0.02 && foot(-2)[1] === foot(-5)[1]);
const box = d => { const p = [].concat(...G.pieces(d).map(s => s.p)); return p.map(q => p.reduce((a, r) => Math.max(a, Math.hypot(q[0] - r[0], q[1] - r[1])), 0)).reduce((a, b) => Math.max(a, b)); };
let gear = 0;
marks.forEach(d => { const l = G.layOut(d); if (l.length && l.every(s => s.c && s.c === l[0].c || s.c && s.c.u === l[0].c.u) && box(d) > 4) { gear++; const k = box(G.markD(d, G.trunk(0, 1, 0, 0, 0, 1, 1))) / box(d); assert(Math.abs(k - 0.9) < 0.03, "gear bent " + d + " " + k); } });
assert(gear > 5);
{ // the tabby's stripes start inside the back, not as bumps on it
    const p = G.pieces(G.markD("M15.5 6.4Q16.2 8.2 15.4 9.6", up, 1.2))[0].p[0];
    assert(p[1] - 0.5 >= G.along(up.t, 0.45)[1], "stripe above the back");
}
console.log("body: ok,", marks.size, "marks,", gear, "stiff gear");
{ // the face turned three-quarters stays finite for every skin's head and gear, moves the nose toward where it goes and leaves hats be
    const Y = new Function(fs.readFileSync(__dirname + "/../../modules/bar/CatMoves.js", "utf8").replace(".pragma library", "") + ";return {yawD,pieces,eyeLayers,tailP,trunk}")();
    const heads = new Set();
    S.list.forEach(s => { const l = S.look(s.id); l.marks.head.concat(l.marks.top).forEach(m => heads.add(m.d)); });
    ["open", "shut", "half", "wide", "slit", "winkL", "happy"].forEach(e => Object.values(Y.eyeLayers(e, 0.5, 0)).forEach(d => heads.add(d)));
    heads.forEach(d => [-12, 20, 30].forEach(y => assert(!/NaN|undefined|Infinity/.test(Y.yawD(d, y)), "yaw " + d)));
    const nose = "M4.2 8.3Q5 8 5.8 8.3Q5.5 9 5 9.2Q4.5 9 4.2 8.3Z", x0 = d => Y.pieces(d)[0].p[0][0];
    assert(x0(Y.yawD(nose, 20)) < x0(nose) - 1, "the nose turns toward where it goes");
    assert(Y.yawD("M3.6 -2.2H9.2", 20) === "M3.6 -2.2H9.2" || Math.abs(x0(Y.yawD("M3.6 -2.2H9.2", 20)) - 3.6) < 0.01, "a hat above the head stays");
    // a bobtail shows: its tip lies past the rump, lying or up
    for (const up of [0, 1]) { const c = Y.trunk(up, 0, 0, 0, 0, 1, 1), p = Y.tailP(c, "bob", up, 0, 0); assert(p[5][0] > c.t[5][0] + 1.5, "bobtail hidden " + up); }
    console.log("face and bobtail: ok,", heads.size, "head paths");
}
{ // garments drawn on the new body (uv) lie on it in every pose: finite, and the cape's top edge on the back line
    const uv = [];
    Object.values(S.gear).forEach(g => (g("#c04040").body ?? []).forEach(o => o.uv && uv.push(o)));
    assert(uv.length >= 8, "uv garments");
    for (const [stand, sit] of [[0, 0], [1, 0], [0, 1]]) {
        const c = G.trunk(stand, sit, 0, 0, 0, 1, 1);
        uv.forEach(o => assert(!/NaN|undefined|Infinity/.test(G.markD(o.d, c, 0, true)), "uv " + o.d));
        const p = G.pieces(G.markD("M6 0", c, 0, true))[0].p[0], t = G.along(c.t, 0.3);
        assert(Math.hypot(p[0] - t[0], p[1] - t[1]) < 0.01, "uv on the back line");
    }
    console.log("garments: ok,", uv.length, "uv marks");
}
{ // nothing goes under the floor at rest: the coat and garments on the body, and what hangs from the neck (head space, worn at headK)
    const c = G.trunk(0, 0, 0, 0, 0, 1, 1), lim = (c.floor - G.headAt(c)[1]) / G.headK;
    const low = d => { let m = -1e9; for (const s of G.pieces(d)) { const p = s.p; m = Math.max(m, p[0][1]);
        for (let i = 1; i + 2 < p.length; i += 3) for (let k = 1; k <= 8; k++) { const t = k / 8, u = 1 - t; m = Math.max(m, u * u * u * p[i - 1][1] + 3 * u * u * t * p[i][1] + 3 * u * t * t * p[i + 1][1] + t * t * t * p[i + 2][1]); } } return m; };
    const heads = new Map(), bodies = new Map(), add = o => { ["head", "top", "behind"].forEach(k => (o[k] ?? []).forEach(m => heads.set(m.d, m))); (o.body ?? []).forEach(m => bodies.set(m.d + m.uv, m)); };
    [S.gear, S.kit].flatMap(Object.values).forEach(g => add(g("#c04040")));
    // a build whose head is its whole figure (a ball's, a bean's) is measured on its own trunk and head
    const own = new Map();
    S.list.forEach(s => { const L = S.look(s.id), P = G.planOf(L.plan); if (/^(ball|bean)$/.test(P.body.shape)) own.set(s.id, [L.marks, P]); else add(L.marks); });
    heads.forEach(m => assert(low(m.d) + (m.s ? (m.w || 0) / 2 : 0) <= lim + 1e-9, "under the floor: " + m.d));
    own.forEach(([o, P], id) => { const cP = G.trunk(0, 0, 0, 0, 0, 1, 1, 0, 0, P), limP = (cP.floor - G.headAt(cP)[1]) / P.head.k;
        ["head", "top", "behind"].forEach(k => (o[k] ?? []).forEach(m => assert(low(m.d) + (m.s ? (m.w || 0) / 2 : 0) <= limP + 1e-9, id + " under the floor: " + m.d))); });
    bodies.forEach(m => assert(low(G.markD(m.d, c, 0, m.uv)) <= c.floor + 1e-9, "under the floor: " + m.d));
    console.log("floor: ok,", heads.size, "head and", bodies.size, "body marks");
}
{ // a strap round the body ends on the belly line in every skin: no loose end below it (without low the rig itself stops at 10.5), none under the floor in any pose
    let n = 0;
    const bad = [], poses = [[0, 0, 0, 0], [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 0, 1]].map(([st, si, wk, cu]) => G.trunk(st, si, wk, 0, 0, 1, 1, cu, 0));
    S.list.forEach(s => { const uv = (S.look(s.id).marks.body ?? []).filter(m => m.uv);
        // a robe that hangs below the belly carries its folds down with it
        const hem = Math.max(11, ...uv.filter(m => m.f && m.low).flatMap(m => G.pieces(m.d)).filter(q => Math.max(...q.p.map(p => p[0])) - Math.min(...q.p.map(p => p[0])) > 6).map(q => Math.max(...q.p.map(p => p[1]))));
        uv.forEach(m => {
        for (const q of G.pieces(m.d)) {
            const xs = q.p.map(p => p[0]), ys = q.p.map(p => m.low ? p[1] : Math.min(p[1], 10.5)), half = m.s ? (m.w || 0) / 2 : 0;
            if (Math.min(...ys) > 1 || Math.max(...ys) < 8 || Math.max(...xs) - Math.min(...xs) > 3) continue; // across the body, and narrow
            n++;
            if (Math.max(...ys) + half > hem + 0.2) bad.push(s.name + ": " + m.d + " ends at " + (Math.max(...ys) + half));
            poses.forEach((c, i) => { for (const o of G.pieces(G.markD(m.d, c, 0, true, m.low))) for (const p of o.p) if (p[1] > c.floor + 1e-9) bad.push(s.name + " under the floor, pose " + i); });
        }
    }); });
    assert(bad.length === 0, "loose straps:\n" + [...new Set(bad)].join("\n"));
    console.log("straps: ok,", n);
}
{ // what is slung on the back (layOut's sling) lies on it when the cat sits: some of its lower third is over the body; and nothing else may float there
    const c = G.trunk(0, 1, 0, 0, 0, 1, 1, 0, 0), ring = [...Array(41)].map((_, i) => G.along(c.t, i / 40)).concat([...Array(41)].map((_, i) => G.along(c.b, 1 - i / 40)));
    const inside = p => ring.reduce((r, a, i) => { const b = ring[(i + 1) % ring.length]; return (a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0] ? !r : r; }, false);
    const floats = ["panama-espresso", "clove-latte", "clove-swirl", "clove-cookie", "clove-fudge", "nutmeg-bun", "peony-wreath", "clove-cake", "cardamom-bun"]; // tied balloons, staffs that stand, an umbrella, a plate and a cup carried level, blocks and a saddle that stay upright
    const worn = S.list.map(s => [s.id, S.look(s.id).marks.body]).concat(Object.keys(S.gear).map(k => [k, S.gear[k]("#c04040").body]));
    let n = 0;
    worn.forEach(([id, body]) => {
        const flat = (body ?? []).filter(m => m.low && !m.uv && G.layOut(m.d, false, true).some(q => q.floor)), up = (body ?? []).filter(m => m.low && !m.uv && !flat.includes(m)), slung = up.filter(m => G.layOut(m.d, false, true).some(q => q.sling));
        assert(slung.length === up.length || floats.includes(id), id + ": a thing on the back that does not lie down with the cat (give its marks the sling's three points, Skins.js nutmeg-biscuit)");
        if (flat.length) for (const at of [[0, 0], [1, 0], [0, 1]]) { // what lies on the floor lies there in every pose
            const k = G.trunk(at[0], at[1], 0, 0, 0, 1, 1, 0, 0), y = flat.flatMap(m => G.pieces(G.markD(m.d, k, 0, false, true))).flatMap(q => q.p).map(q => q[1]);
            assert(Math.max(...y) <= k.floor + 0.01 && Math.max(...y) > k.floor - 0.4 && Math.min(...y) > k.floor - 6, id + ": it does not lie on the floor"); }
        if (!slung.length) return;
        n++;
        const p = slung.flatMap(m => G.pieces(G.markD(m.d, c, 0, false, true))).flatMap(q => q.p), ys = p.map(q => q[1]), cut = Math.max(...ys) - (Math.max(...ys) - Math.min(...ys)) / 3, foot = p.filter(q => q[1] >= cut);
        assert(foot.some(inside), id + ": sitting, its lower third is off the back");
    });
    assert(n >= 11, "slung things: " + n);
    console.log("slung: ok,", n);
}
{ // asleep, curled into a ring: the same, with the head turned and dropped as it lies (CafeCat.onHead), and the move that wakes it puts it all back
    const c = G.trunk(0, 0, 0, 0, 0, 1, 1, 1, 0), h = G.headAt(c);
    const low = (d, f) => { let m = -1e9; for (const s of G.pieces(d)) { const p = s.p.map(f); m = Math.max(m, p[0][1]);
        for (let i = 1; i + 2 < p.length; i += 3) for (let k = 1; k <= 8; k++) { const t = k / 8, u = 1 - t; m = Math.max(m, u * u * u * p[i - 1][1] + 3 * u * u * t * p[i][1] + 3 * u * t * t * p[i + 1][1] + t * t * t * p[i + 2][1]); } } return m; };
    let n = 0, lifted = 0;
    const marks = [];
    [S.gear, S.kit].flatMap(Object.values).forEach(g => marks.push(g("#c04040")));
    S.list.forEach(s => marks.push(S.look(s.id).marks));
    marks.forEach(o => {
        const z = G.asleepFor(o), onHead = q => { const r = G.turn(q, [6.5, 10], z.hr); return [h[0] + z.hx + r[0] * G.headK, h[1] + z.hy + r[1] * G.headK]; };
        if (z.hy < G.asleep.hy) lifted++;
        ["head", "top", "behind"].forEach(k => (o[k] ?? []).forEach(m => { n++; assert(low(m.d, onHead) + (m.s ? (m.w || 0) / 2 * G.headK : 0) <= c.floor + 1e-9, "curled, under the floor: " + m.d); }));
        (o.body ?? []).forEach(m => { n++; assert(low(G.markD(m.d, c, 0, m.uv), q => q) <= c.floor + 1e-9, "curled, under the floor: " + m.d); });
    });
    for (const k in G.asleep) assert(k in G.wake, "wake puts back " + k);
    assert(G.asleepFor({}).hy === G.asleep.hy, "a bare head lies all the way down");
    assert(G.moves.filter(m => m.lies).length === 4, "four moves done lying curled");
    console.log("curled floor: ok,", n, "marks,", lifted, "of", marks.length, "looks lie with the head a little up");
}
// a raised paw is never further out than the front leg (its bones 3.2 + 3.6, the elbow kept bent), unless it hangs over an
// edge (reach over 10); sitting, a lifted paw (a swat's) is held up and out in front of the chest, so its forearm shows
{
    const lie = G.trunk(0, 0, 0, 0, 0, 1, 1), sit = G.trunk(0, 1, 0, 0, 0, 1, 1);
    for (const c of [lie, sit]) for (let paw = -40; paw <= 180; paw += 20) for (const reach of [1, 5, 8, 10]) {
        const j = G.raisedJ(c, paw, 0, 0, reach);
        assert(Math.hypot(j[3][0] - c.shoulder[0], j[3][1] - c.shoulder[1]) <= 6.4, "paw " + paw + " reach " + reach);
    }
    const held = G.raisedJ(sit, 90, 3.9, 1.5, 3, 1), low = G.raisedJ(sit, 90, 3.9, 1.5, 3, 0);
    assert(held[3][1] < low[3][1] - 1 && held[3][0] < low[3][0] - 1, "a lifted paw sitting is up and out");
    assert.deepStrictEqual(G.raisedJ(lie, 90, 3.9, 1.5, 3, 1), G.raisedJ(lie, 90, 3.9, 1.5, 3, 0), "lying, lift changes nothing");
    console.log("raised paw: ok, never past the front leg");
}
// charging: about three draws in four are calm, only moves done lying; not charging, never
const K = new Function(fs.readFileSync(__dirname + "/../../modules/bar/CatMoves.js", "utf8").replace(".pragma library", "") + ";return {calm,calms,special}")();
assert(K.calm.length >= 3 && K.calm.every(m => m.lies) && K.special.plug.s.length > 5);
let calmed = 0;
for (let i = 0; i < 4000; i++) { calmed += K.calms({ charging: true }) ? 1 : 0; assert(!K.calms({ charging: false }) && !K.calms({})); }
assert(calmed > 2800 && calmed < 3200, "calm " + calmed);
