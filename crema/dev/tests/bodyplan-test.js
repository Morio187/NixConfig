// The body plan (CatMoves.js CAT, planOf; Skins.js plans): the house cat's plan draws exactly what the cat drew before
// plans existed (the phone's fixtures, android/app/src/test/resources/geometry.json, written by export.js), and the
// fox, fennec and kitsune plans draw finite, different bodies that still stand on the floor.
// usage: node bodyplan-test.js [geometry.json] (default: the phone's fixtures)
const fs = require("fs"), assert = require("assert");
const src = f => fs.readFileSync(__dirname + "/../../modules/bar/" + f, "utf8").replace(".pragma library", "");
const M = new Function(src("CatMoves.js") + ";return {CAT,planOf,trunk,trunkD,headAt,bandD,legJ,legD,toesD,raisedJ,scratchJ,tailP,fanP,tailD,snoutD,slantD,slantEyes,eyeLayers,skull,muzzle,noses,legMarkD,markD}")();
const S = new Function(src("Skins.js") + ";return {look,list}")();
const fx = JSON.parse(fs.readFileSync(process.argv[2] || __dirname + "/../../../android/app/src/test/resources/geometry.json", "utf8"));
const eq = (a, b, why) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), why);

// every pose, leg, tail and mark in the fixtures, again with the cat's plan given outright and as an empty one
for (const P of [M.CAT, {}, undefined]) {
    const tr = a => M.trunk(...a, P);
    for (const t of fx.trunk) {
        const c = tr(t.args);
        eq(c, t.out, "trunk " + t.name);
        eq(M.trunkD(c, [3.2, 5.1], [5.8, 13.4]), t.trunkD, "trunkD " + t.name);
        eq(M.headAt(c), t.headAt, "headAt " + t.name);
        t.bands.forEach(b => eq(M.bandD(c, ...b.args), b.out, "band " + t.name));
    }
    for (const l of fx.legs) {
        const c = tr(l.args), j = M.legJ(c, l.i, l.w, l.feet, l.lift);
        eq(j, l.j, "legJ");
        eq(M.legD(c, l.i, j), l.d, "legD");
        eq(M.toesD(j[3], j[4]), l.toes, "toes");
        eq(fx.legMarkDs.map(m => M.legMarkD(c, l.i, j, m.d, m.up)), l.marks, "leg marks");
    }
    for (const r of fx.raised) {
        const c = tr(r.args), j = M.raisedJ(c, ...r.paw);
        eq(j, r.j, "raised");
        eq(M.legD(c, 2, j), r.d, "raised legD");
    }
    for (const s of fx.scratch) {
        const c = tr(s.args), j = M.scratchJ(M.legJ(c, 3, fx.legs[0].w, 0, 0), [3.4, 6.2], s.k);
        eq(M.legD(c, 3, j), s.d, "scratch");
    }
    for (const t of fx.tails) {
        const c = tr(t.args), p = M.tailP(c, t.kind, t.up, t.swing, t.flick);
        eq(p, t.p, "tailP " + t.kind);
        eq(M.tailD(p, 2.6, M.planOf(P).tail.fluff), t.d, "tailD " + t.kind);
    }
    for (const m of fx.marks) {
        const c = tr(m.args);
        eq(fx.bodyMarks.map(b => M.markD(b.d, c, b.w, b.uv)), m.out, "marks");
    }
    // a cat's fan: nine of its tails up, 11 degrees apart, as CafeCat drew it before fanP
    const c = tr([1, 0, 0, 0, 0, 1, 1, 0, 0]);
    for (let k = 0; k < 9; k++)
        eq(M.fanP(c, k, 9, 0.3, 5, 2, 1.7, 1), M.tailP(c, "cat", 1, 5 + (k - 4) * 11, 2), "fan " + k);
}
// the face: no muzzle, no slant, the cat's nose
assert.strictEqual(M.snoutD(M.skull, 0), M.skull);
const eye = M.eyeLayers("open", 0.3, 0);
assert.strictEqual(M.slantEyes(eye, 0), eye);
assert.strictEqual(M.noses.cat.nose, "M4.2 8.3Q5 8 5.8 8.3Q5.5 9 5 9.2Q4.5 9 4.2 8.3Z");
// a look without a plan has an empty one, which is the cat's
assert.strictEqual(M.planOf(S.look("house").plan), M.CAT);
const planned = S.list.filter(s => Object.keys(S.look(s.id).plan).length).length;

// the fox's kind: a longer muzzle, longer slimmer legs, a brush; paws still on the floor standing, tails above it
const fine = (d, why) => assert(typeof d === "string" && d.length > 5 && !/NaN|undefined|Infinity/.test(d), why);
for (const id of ["red-fox", "fennec-fox", "kitsune"]) {
    const P = M.planOf(S.look(id).plan), lk = S.look(id);
    assert(P !== M.CAT && P.head.muzzle > 0 && P.legs.len > 1 && P.tail.fluff > 0, id + " has a plan");
    for (const pose of [[0, 0], [1, 0], [0, 1]]) {
        const c = M.trunk(pose[0], pose[1], 0, 0, 0, 1, 1, 0, 0, lk.plan), cat = M.trunk(pose[0], pose[1], 0, 0, 0, 1, 1, 0, 0);
        fine(M.trunkD(c, [3, 5], [6, 13]), id);
        if (pose[0])
            assert(c.t[1][1] < cat.t[1][1] - 0.4 && M.headAt(c)[1] < M.headAt(cat)[1] - 0.4, id + " stands taller");
        for (let i = 0; i < 4; i++) {
            const j = M.legJ(c, i, { phase: 1, gait: pose[0], gaitLen: 7, stride: 0, gallop: false, dir: 1, amp: 1 }, 0, 0);
            Object.values(M.legD(c, i, j)).forEach(d => fine(d, id + " leg " + i));
            if (pose[0])
                assert(Math.abs(M.legJ(c, i, { phase: 0, gait: 0, gaitLen: 7, stride: 0, gallop: false, dir: 1, amp: 1 }, 0, 0)[3][1] + 0.75 - c.floor) < 0.01, id + " paw on the floor");
        }
        const lines = lk.tail.n > 1 ? [0, 4, 8].map(k => M.fanP(c, k, 9, pose[0], 0, 0, 1, 1)) : [M.tailP(c, "cat", pose[0], 0, 0)];
        for (const p of lines) {
            assert(p.slice(1).every(q => q[1] <= c.floor - 0.8 + 1e-9), id + " tail above the floor");
            const soft = lk.tail.n > 1 && P.tail.vary > 0, d = M.tailD(p, lk.tail.w, P.tail.fluff, soft);
            (soft ? ["d", "tip", "shade", "edge"] : ["d", "tip", "shade", "edge", "locks"]).forEach(k => fine(d[k], id + " tail " + k));
        }
    }
    fine(M.snoutD(M.skull, P.head.muzzle), id + " skull");
    assert(M.snoutD(M.skull, P.head.muzzle) !== M.skull, id + " has a muzzle");
}
// a kitsune's tails lie each its own way, and walking each sways a beat behind the one before
{
    const c = M.trunk(1, 0, 0, 0, 0, 1, 1, 0, 0, S.look("kitsune").plan), ends = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => M.fanP(c, k, 9, 1, 0, 0, 0, 0)[5]);
    assert(new Set(ends.map(e => e.map(Math.round).join())).size === 9, "nine tips apart");
    const sway = k => { const x = M.fanP(c, k, 9, 1, 0, 0, 0.6, 1)[5], y = M.fanP(c, k, 9, 1, 0, 0, 0.6, 0)[5]; return [x[0] - y[0], x[1] - y[1]]; };
    const s0 = sway(0), s4 = sway(4);
    assert(Math.hypot(s0[0], s0[1]) > 0.1 && Math.hypot(s0[0] - s4[0], s0[1] - s4[1]) > 0.1, "the sway runs down the fan");
}
console.log("body plan: the cat's plan draws as before (" + fx.trunk.length + " poses, " + fx.legs.length + " legs, " + fx.tails.length + " tails), " + planned + " looks have a plan");
