// The body plan (CatMoves.js CAT, planOf; Skins.js plans): the house cat's plan draws exactly what the cat drew before
// plans existed (the phone's fixtures, android/app/src/test/resources/geometry.json, written by export.js), and the
// fox, fennec and kitsune plans draw finite, different bodies that still stand on the floor.
// usage: node bodyplan-test.js [geometry.json] (default: the phone's fixtures)
const fs = require("fs"), assert = require("assert");
const src = f => fs.readFileSync(__dirname + "/../../modules/bar/" + f, "utf8").replace(".pragma library", "");
const M = new Function(src("CatMoves.js") + ";return {CAT,shapes,planOf,trunk,trunkD,headAt,pouchD,bandD,legJ,legD,toesD,raisedJ,scratchJ,tailP,curlW,skullAt,skulls,fanP,tailD,snoutD,slantD,slantEyes,planEyes,eyeLayers,skull,muzzle,noses,legMarkD,markD,footfall,gaitLift,spinesD,earD,pieces,eyesOn,skulls,skullOf,pawD,legShows,fanP}")();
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
        eq(fx.bodyMarks.map(b => M.markD(b.d, c, b.w, b.uv, b.low)), m.out, "marks");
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
// ---- the second batch: wolves, dogs, bears, the koala, rabbits and the hedgehog ----
const plan = id => M.planOf(S.look(id).plan), walk = phase => ({ phase, gait: 1, gaitLen: 7, stride: 0, gallop: false, dir: 1, amp: 1 });
const stand = P => M.trunk(1, 0, 0, 0, 0, 1, 1, 0, 0, P);
// the cat's own: no gait lift, its eyes as they were, its feet on the cat's beat
assert.strictEqual(M.gaitLift(M.CAT, 1.3, 1), 0);
assert.strictEqual(M.planEyes(eye, M.CAT.head), eye);
for (let ph = 0; ph < 6.3; ph += 0.7)
    for (let i = 0; i < 4; i++)
        eq(M.footfall(i, walk(ph), M.CAT), M.footfall(i, walk(ph)), "cat footfall");
for (const id of ["grey-wolf", "arctic-wolf", "storm-wolf", "grey-husky", "red-shiba", "pembroke-corgi", "brown-bear-cub", "polar-bear-cub", "giant-panda", "koala", "brown-bunny", "lop-bunny", "hedgehog"])
    assert(plan(id) !== M.CAT, id + " has a plan");
// a bear: a hump over the shoulders, heel and sole on the floor, small round eyes, its amble lifts it a little
{
    const P = plan("brown-bear-cub"), c = stand(P), flat = stand(Object.assign({}, P, { body: Object.assign({}, P.body, { hump: 0 }) }));
    assert(c.t[1][1] < flat.t[1][1] - 1 && Math.abs(c.t[5][1] - flat.t[5][1]) < 1e-9, "bear: a hump over the shoulders only");
    for (const i of [1, 3]) {
        const j = M.legJ(c, i, Object.assign(walk(0), { gait: 0 }), 0, 0);
        assert(c.floor - 0.75 - j[2][1] < 0.6 && j[2][0] - j[3][0] > 1.5, "bear: heel down on hind " + i);
    }
    // walking, a hind foot gone back behind it lifts its heel rather than reach out past the rump
    for (let k = 0; k < 16; k++) {
        const j = M.legJ(c, 1, walk(k * Math.PI / 8), 0, 0);
        assert(j[2][0] < c.t[5][0] + 1.2, "bear: the far hock stays under the rump " + k);
    }
    const e = M.planEyes(eye, P.head);
    assert(e.iris !== eye.iris && e.pupil !== eye.pupil, "bear: its own eyes");
    const lifts = [0, 1, 2, 3, 4, 5, 6].map(k => M.gaitLift(P, k, 1));
    assert(Math.max(...lifts) > 0.1 && Math.max(...lifts) < 0.5, "bear: an amble's roll");
}
// a rabbit: the rump high, a long hind foot flat under it lying, its hind feet land together, and it bounds
{
    const P = plan("brown-bunny"), c = stand(P), cat = stand(M.CAT);
    assert(c.t[4][1] < c.t[1][1] - 1.5, "bunny: the rump above the withers");
    const lie = M.trunk(0, 0, 0, 0, 0, 1, 1, 0, 0, P), j = M.legJ(lie, 3, walk(0), 0, 0);
    assert(Math.abs(j[2][1] - j[3][1]) < 0.4 && j[2][0] - j[3][0] > 3, "bunny: the long foot flat, lying");
    let apart = 0;
    for (let ph = 0; ph < 6.28; ph += 0.2)
        if ((M.footfall(1, walk(ph), P)[1] > 0.05) !== (M.footfall(3, walk(ph), P)[1] > 0.05))
            apart++;
    assert(apart <= 2, "bunny: the hind feet together");
    assert(Math.max(...[0, 1, 2, 3, 4, 5, 6].map(k => M.gaitLift(P, k * 0.9, 1))) > 1, "bunny: it bounds");
    assert(M.headAt(c)[1] > M.headAt(cat)[1], "bunny: the head carried low");
}
// a hedgehog: its spines a closed dome above the back
{
    const P = plan("hedgehog"), c = stand(P), s = M.spinesD(c, P.coat.spines);
    fine(s.d, "spines");
    fine(s.tips, "spine tips");
    const ys = M.pieces(s.d)[0].p.map(p => p[1]);
    assert(Math.min(...ys) < Math.min(...c.t.map(p => p[1])) - 1, "hedgehog: spines stand off the back");
}
// a wolf's brush hangs down standing; a husky's curls up over the back, its end laid down on it
assert(M.tailP(stand(plan("grey-wolf")), "cat", 1, 0, 0)[5][1] > stand(plan("grey-wolf")).t[5][1] + 6, "wolf: the brush hangs");
{ const c = stand(plan("grey-husky")), p = M.tailP(c, "cat", 1, 0, 0); assert(p[5][1] < c.t[5][1] && p[5][1] > c.t[5][1] - 2 && p[5][0] < p[2][0] && Math.min(...p.map(q => q[1])) < c.t[5][1] - 4, "husky: curled over the back"); }
// its curl (drawn whole in front of the flank) eases in: 0 at rest lying, 1 up standing, 0 sitting (its tail then sweeps
// round the haunch on the floor), no step anywhere between; no other plan's tail is drawn so
{ const H = plan("grey-husky"), w = x => M.curlW(H, x, 0, 0);
  assert(w(0) === 0 && w(1) === 1 && M.curlW(H, 0, 1, 0) === 1 && M.curlW(H, 1, 1, 1) === 0, "husky: curl 0 at rest, 1 curled, 0 sitting");
  for (let x = 0; x < 1; x += 0.01) assert(Math.abs(M.curlW(H, 0, 1 - x - 0.01, x + 0.01) - M.curlW(H, 0, 1 - x, x)) < 0.06, "husky: stand to sit, no pop at " + x.toFixed(2));
  for (let x = 0; x < 1; x += 0.01) assert(w(x + 0.01) >= w(x) && w(x + 0.01) - w(x) < 0.06, "husky: the curl eases in, no pop at " + x.toFixed(2));
  for (const id of ["grey-wolf", "red-shiba", "house"]) assert(M.curlW(plan(id), 1, 1, 1) === 0, id + ": no curl in front"); }
// sitting, a husky's tail sweeps on the floor round the haunch, short, its end turned up, not a ring over the hip
{ const H = plan("grey-husky"), c = M.trunk(0, 1, 0, 0, 0, 1, 1, 0, 0, H), p = M.tailP(c, "cat", 0, 0, 0);
  assert(p[3][1] >= c.floor - 0.85 && p[5][1] < p[4][1] && p[5][0] < p[0][0] && p[5][0] > p[0][0] - 9, "husky sitting: a short sweep on the floor, end up"); }
// a seal's skull: lying, its own outline (lie), the same commands as the round one so it blends number by number
{ const S = M.skulls.seal, H = { skull: "seal" }, cmd = d => d.replace(/[^A-Za-z]/g, ""), nums = d => d.match(/-?\d*\.?\d+/g).length;
  assert(cmd(S.d) === cmd(S.lie) && nums(S.d) === nums(S.lie), "seal: lie has the round skull's commands");
  assert(M.skullAt(H, 0) === S.d && M.skullAt(H, 1) === S.lie && cmd(M.skullAt(H, 0.5)) === cmd(S.d), "seal: skullAt blends");
  assert(M.skullAt({ skull: "block" }, 1) === M.skulls.block.d, "capybara: one skull"); }
// sizes: a hedgehog and a rabbit smaller than a cat, a bear bigger
assert(plan("hedgehog").size < plan("brown-bunny").size && plan("brown-bunny").size < 1 && plan("brown-bear-cub").size > 1, "sizes");

// on the bar (CafeCat rimmed): every look with a plan stays left of the clock (x 31) and, lying, under the screen's top
// (16.4 over its feet); standing or sitting no taller than the accepted fox
const poses = { lie: [0, 0, 0, 0, 0, 1, 1, 0, 0, 0], stand: [1, 0, 0, 0, 0, 1, 1, 0, 0, 1], sit: [0, 1, 0, 0, 0, 1, 1, 0, 0, 0.9] };
function rimFit(lk) {
    const P = M.planOf(lk.plan), out = {}, z = P.size, room = 16 + 14.3 / z - 0.62 * lk.tail.w;
    for (const k in poses) {
        const a = poses[k], c = M.trunk(...a.slice(0, 9), lk.plan), h = M.headAt(c), pts = c.t.concat(c.b), up = a[9];
        const tails = lk.tail.n > 1 ? [...Array(lk.tail.n).keys()].map(i => M.fanP(c, i, lk.tail.n, up, 0, 0, 0, 0, 0, room)) : /stub|none/.test(lk.tail.k) ? [] : [M.tailP(c, lk.tail.k, up, 0, 0, room)];
        const r = lk.tail.w * 0.6;
        for (const t of tails) for (const q of t) pts.push([q[0] + r, q[1] - r]);
        const ears = [lk.ear.L, lk.ear.R].flatMap(d => M.pieces(M.earD(d)).flatMap(s => s.p)).map(p => { const o = p[0] < 6.5 ? [4.2, 4.4] : [9, 4.2]; return [o[0] + (p[0] - o[0]) * P.ear.scale, o[1] + (p[1] - o[1]) * P.ear.scale]; });
        for (const p of ears.concat([[1, 3], [12, 3], [6, 2.8]])) pts.push([h[0] + p[0] * P.head.k, h[1] + p[1] * P.head.k]);
        out[k] = { right: Math.max(...pts.map(p => 16 + (p[0] - 16) * z)), high: (c.floor - Math.min(...pts.map(p => p[1]))) * z };
    }
    return out;
}
const fox = rimFit(S.look("red-fox"));
assert(fox.stand.right <= 30.4 && fox.sit.right <= 30.4, "the red fox's brush folds left of the clock on the bar");
const tallest = Math.max(fox.stand.high, fox.sit.high) + 0.05;
let rimmed = 0;
for (const s of S.list) {
    const lk = S.look(s.id);
    if (!Object.keys(lk.plan).length)
        continue;
    const e = rimFit(lk);
    rimmed++;
    for (const k in e)
        assert(e[k].right <= 30.4, s.id + " " + k + " reaches " + e[k].right.toFixed(1) + " past the clock");
    assert(e.lie.high <= 16.4, s.id + " lying reaches over the screen's top");
    assert(e.stand.high <= tallest && e.sit.high <= tallest, s.id + " taller than the fox");
}
// a hamster's own trunk (CatMoves.js shapes egg): standing, one egg highest over its middle with only its feet under the
// belly; sitting, a pear wider at the floor than up under its head; lying, a loaf lower than it stands
{
    const P = S.look("golden-hamster").plan, up = M.trunk(1, 0, 0, 0, 0, 1, 1, 0, 0, P), sat = M.trunk(0, 1, 0, 0, 0, 1, 1, 0, 0, P), lay = M.trunk(0, 0, 0, 0, 0, 1, 1, 0, 0, P);
    const top = c => Math.min(...c.t.map(p => p[1])), high = up.t.indexOf(up.t.find(p => p[1] === top(up)));
    assert(high === 2 || high === 3, "the standing hamster's back is highest over its middle");
    assert(up.b.slice(1, 5).every(p => up.floor - p[1] < 1.6), "only the hamster's feet show under its belly");
    assert(sat.b[4][0] - sat.b[1][0] > sat.t[2][0] - sat.t[1][0], "the sitting hamster is a pear, wide at the floor");
    assert(lay.floor - top(lay) < 0.85 * (up.floor - top(up)), "the lying hamster is a loaf, lower than it stands");
    assert(M.planOf(S.look("a-mug-us").plan).body.shape === "bean" && M.planOf(S.look("pac-mew").plan).body.shape === "ball", "a-mug-us is a bean and pac-mew a ball");
    // a build with its own trunk sits its front paws up at its chest, and a scarf worn round full pouches stays off the floor
    const paw = M.legJ(sat, 2, { phase: 0, gait: 0, gaitLen: 7, stride: 0, gallop: false, dir: 0, amp: 1 }, 0, 0)[3];
    assert(sat.floor - paw[1] > 3, "the sitting hamster holds its front paws up");
    const gc = S.look("groundcat-day"), Q = M.planOf(gc.plan);
    for (const [st, si] of [[0, 0], [1, 0], [0, 1]]) {
        const c = M.trunk(st, si, 0, 0, 0, 1, 1, 0, 0, gc.plan), h = M.headAt(c);
        const low = Math.max(...gc.marks.top.flatMap(m => M.pieces(M.pouchD(m.d, Q.head.pouch)).flatMap(q => q.p.map(p => h[1] + (p[1] + (m.s ? (m.w || 0) / 2 : 0)) * Q.head.k))));
        assert(low < c.floor, "groundcat-day's scarf stays off the floor (" + st + " " + si + ")");
    }
}
// the other builds with their own trunks (CatMoves.js shapes): their outlines read as the animal, not the cat
{
    const at = (id, st, si) => M.trunk(st, si, 0, 0, 0, 1, 1, 0, 0, S.look(id).plan), deep = (c, i) => c.b[i][1] - c.t[i][1], span = a => Math.max(...a) - Math.min(...a);
    // a capybara: a deep barrel, the back level, the belly straight, its short legs showing below it
    const cap = at("capybara", 1, 0);
    assert(span(cap.t.slice(1, 5).map(p => p[1])) < 0.6 && span(cap.b.slice(1, 6).map(p => p[1])) < 0.4, "the capybara's back is level and its belly straight");
    assert(deep(cap, 2) > 6.5 && cap.floor - cap.b[2][1] > 3 && M.shapes.barrel.shins, "the capybara is a deep barrel on short legs that show");
    // a squirrel: its back highest over the big round haunch, the haunch down near its feet; sat up, its paws at its chest
    const sq = at("grey-squirrel", 1, 0), sqs = at("grey-squirrel", 0, 1), sqP = M.planOf(S.look("grey-squirrel").plan);
    assert(sq.t.indexOf(sq.t.reduce((a, p) => p[1] < a[1] ? p : a)) >= 3 && sq.floor - sq.b[4][1] < 1.2 && sq.floor - sq.b[1][1] > 3.5, "the squirrel is arched over a big haunch");
    assert(sqs.floor - M.legJ(sqs, 2, { phase: 0, gait: 0, gaitLen: 7, stride: 0, gallop: false, dir: 0, amp: 1 }, 0, 0)[3][1] > 3, "the sitting squirrel holds its paws up");
    const tl = M.tailP(sq, "cat", 1, 0, 0), sqTop = M.headAt(sq)[1] + 2.8 * sqP.head.k;
    assert(Math.min(...tl.map(p => p[1])) < sqTop && S.look("grey-squirrel").tail.w * 1.1 > 0.8 * deep(sq, 2), "the squirrel's brush stands as tall as it and as wide as its body");
    assert(M.planOf(S.look("red-squirrel").plan) === sqP, "the red squirrel is built as the grey");
    // a harbour seal up: a torpedo widest at the chest, drawn in evenly to the hind flippers, the chest and head held high
    const se = at("harbour-seal", 1, 0);
    for (let i = 2; i < 6; i++)
        assert(deep(se, i) < deep(se, i - 1) + 0.05, "the seal tapers evenly to its hind flippers (" + i + ")");
    assert(se.floor - se.t[1][1] > 1.6 * (se.floor - se.t[4][1]) && !M.shapes.torpedo.shins, "the seal holds its chest up on one fore flipper, no leg column under it");
    // a sea otter: its back arched highest over the hips, thickest there, on big flat hind feet, its short tail along the floor
    const so = at("sea-otter", 1, 0), sos = at("sea-otter", 0, 1), soP = M.planOf(S.look("sea-otter").plan);
    assert(so.t.indexOf(so.t.reduce((a, p) => p[1] < a[1] ? p : a)) >= 3 && deep(so, 3) > 1.1 * deep(so, 1) && soP.legs.foot === "hare", "the sea otter is arched and thickest over its hips, on long hind feet");
    assert(Math.max(...M.tailP(sos, "cat", 0, 0, 0).map(p => p[1])) > sos.floor - 1.2 && soP.tail.len < 0.7 * M.planOf(S.look("river-otter").plan).tail.len, "the sitting sea otter's short tail lies along the floor");
    assert(S.look("kelp-otter").plan.body?.shape === undefined && M.planOf(S.look("river-otter").plan).body.shape === "", "the river and kelp otters keep the cat's trunk");
    // their own heads (CatMoves.js skulls), and glasses set on the eyes where a plan puts them; a sea otter keeps the cat's round head
    for (const [id, k] of [["capybara", "block"], ["red-squirrel", "wedge"], ["grey-squirrel", "wedge"], ["harbour-seal", "seal"], ["sea-otter", ""], ["house", ""]])
        assert.strictEqual(M.planOf(S.look(id).plan).head.skull, k, id + "'s head");
    const capH = M.planOf(S.look("capybara").plan).head, rings = "M2.75 6.6A1.55 1.45 0 1 1 5.85 6.6A1.55 1.45 0 1 1 2.75 6.6Z";
    assert.strictEqual(M.eyesOn(rings, M.CAT.head), rings);
    const capD = S.look("captain-capybara").marks.top[0].d, capX = d => Math.min(...M.pieces(d)[0].p.map(p => p[0]));
    assert(capX(M.eyesOn(capD, capH)) < capX(capD) - 1 && M.eyesOn(capD, M.planOf(S.look("harbour-seal").plan).head) === capD, "a cap sits forward on the capybara's long head, over its snout");
    const moved = M.pieces(M.eyesOn(rings, capH))[0].p;
    assert(Math.min(...moved.map(p => p[0])) > 2.75 + capH.eyeX - capH.eyeGap - 0.3 && Math.min(...moved.map(p => p[1])) < 5.15 + capH.eyeY + 0.3, "glasses sit on the capybara's eyes, set high and apart");
    // a unicorn (and a kirin): a horse high on straight legs, its hooves on the floor; lying on its folded front legs
    const still = { phase: 0, gait: 0, gaitLen: 7, stride: 0, gallop: false, dir: 0, amp: 1 }, un = at("unicorn", 1, 0), cat = M.trunk(1, 0, 0, 0, 0, 1, 1, 0, 0);
    assert(un.floor - un.b[2][1] > cat.floor - cat.b[2][1] + 1 && JSON.stringify([M.planOf(S.look("comet-kirin").plan).body, M.planOf(S.look("comet-kirin").plan).head]) === JSON.stringify([M.planOf(S.look("unicorn").plan).body, M.planOf(S.look("unicorn").plan).head]), "the unicorn stands taller than the cat, the kirin built as it");
    for (const i of [2, 3]) {
        const j = M.legJ(un, i, still, 0, 0);
        assert(Math.abs(j[3][1] + 0.75 - un.floor) < 0.01 && Math.abs(j[2][0] - j[3][0]) < 1, "the unicorn's hoof on the floor, its wrist or hock over it (" + i + ")");
    }
    const fold = M.legJ(at("unicorn", 0, 0), 2, still, -4, 0);
    assert(fold[2][0] < fold[1][0] - 2 && fold[3][0] > fold[2][0] + 2, "lying, the unicorn's front leg folds under its chest");
    const sitFold = M.legJ(at("unicorn", 0, 1), 2, still, -4, 0);
    assert(sitFold[2][0] < sitFold[1][0] - 2 && sitFold[3][0] > sitFold[2][0] + 2, "sitting, the unicorn folds its front legs too (not a dog's sit)");
    // walking, over the whole stride, a foreleg's top stays behind the trunk: its shoulder inside it, its elbow under the
    // chest rather than out ahead of it (the far leg would come loose from the body)
    for (const id of ["unicorn", "comet-kirin"]) {
        const c = at(id, 1, 0);
        for (let ph = 0; ph < 6.28; ph += 0.1)
            for (const i of [0, 2]) {
                const j = M.legJ(c, i, { phase: ph, gait: 1, gaitLen: 7, stride: 0, gallop: false, dir: 1, amp: 1 }, 0, 0);
                assert(j[0][0] > c.b[0][0] && j[0][1] > c.t[0][1] && j[0][1] < c.b[1][1], id + ": the shoulder inside the trunk " + ph.toFixed(1));
                assert(j[1][0] >= c.b[1][0], id + ": the elbow under the chest " + i + " " + ph.toFixed(1));
            }
    }
    // a griffin: an eagle's head on the cat's trunk, talons in front and a lion's paws behind
    const gP = M.planOf(S.look("griffin").plan), gc = at("griffin", 1, 0);
    assert(gP.head.skull === "eagle" && gP.body.shape === "" && M.legD(gc, 2, M.legJ(gc, 2, still, 0, 0)).paw === M.pawD(M.legJ(gc, 2, still, 0, 0)[3], 0, 1, "talon")
        && M.legD(gc, 3, M.legJ(gc, 3, still, 0, 0)).paw === M.pawD(M.legJ(gc, 3, still, 0, 0)[3], 0, 1, "paw"), "the griffin's talons in front, paws behind");
    // a phoenix: a bird upright on its two hind legs, its feet on the floor standing and tucked under its belly roosting;
    // its three tail feathers trail out behind, off the rump however it lies
    const phP = M.planOf(S.look("phoenix").plan), ph = at("phoenix", 1, 0), phs = at("phoenix", 0, 1);
    assert([0, 1, 2, 3].map(i => M.legShows(phP, i)).join() === "false,true,false,true" && M.legShows(M.CAT, 0), "the phoenix stands on two legs, the cat on four");
    for (const i of [1, 3])
        assert(Math.abs(M.legJ(ph, i, still, 0, 0)[3][1] + 0.75 - ph.floor) < 0.01 && M.legJ(phs, i, still, 0, 0)[3][1] < phs.floor && M.legJ(phs, i, still, 0, 0)[3][0] > phs.b[1][0], "the phoenix's foot on the floor, under its belly roosting (" + i + ")");
    for (const c of [ph, phs, at("phoenix", 0, 0)])
        for (let k = 0; k < 3; k++) {
            const f = M.fanP(c, k, 3, 0, 0, 0, 0, 0);
            assert(f[0][0] < c.t[5][0] && f[5][0] > c.t[5][0] + 6 && f[5][1] > f[0][1], "the phoenix's tail feathers trail back and down from its rump");
        }
    // a koi: no legs, its forked fin on a short tail straight out from the root of its tail, however it lies
    const koP = M.planOf(S.look("lunar-koi-spirit").plan);
    assert([0, 1, 2, 3].every(i => !M.legShows(koP, i)) && koP.head.eyes === 1, "the koi has no legs, one eye");
    for (const [st, si] of [[0, 0], [1, 0], [0, 1]]) {
        const c = at("lunar-koi-spirit", st, si), p = M.tailP(c, "cat", 0.3, 0, 0);
        assert(p[0][1] > c.t[5][1] && p[0][1] < c.b[5][1] + 0.8 && Math.abs(p[5][1] - p[0][1]) < 1.5 && p[5][0] > p[0][0] + 1, "the koi's tail runs straight back from its body (" + st + " " + si + ")");
    }
    // a wyrm: a serpent's trunk, low and thin and humped off the floor in its middle, a dragon's head in profile with
    // no ears, and standing, its tail out behind in a hump and down again; sitting, it lies along the floor
    const wP = M.planOf(S.look("comet-wyrm").plan), wy = at("comet-wyrm", 1, 0), wys = at("comet-wyrm", 0, 1), wt = M.tailP(wy, "cat", 1, 0, 0);
    assert(wP.body.shape === "serpent" && wP.head.skull === "wyrm" && wP.head.eyes === 1 && S.look("comet-wyrm").ear.L === "M0 0", "the wyrm: a serpent's trunk, a dragon's head in profile, no ears");
    assert(Math.max(...[1, 2, 3, 4].map(i => deep(wy, i))) < 0.8 * deep(cat, 2) && wy.b[3][1] < wy.b[2][1] - 1 && wy.b[3][1] < wy.b[4][1] - 1, "the wyrm's thin trunk humped off the floor between its legs");
    assert(Math.abs(wt[0][1] - (wy.t[5][1] + wy.b[5][1]) / 2) < 0.01 && Math.abs(wy.b[5][1] - wy.t[5][1] - 1.2 * S.look("comet-wyrm").tail.w) < 0.05, "the wyrm's rump as thick as its tail's root, the tail out of its middle");
    // walking, its hump runs back along it (the stand stays as it was) and its front feet stay under its chest
    const walkW = ph => M.trunk(1, 0, 0, 0, 0, 1, 1, 0, 0, S.look("comet-wyrm").plan, ph, 1);
    assert(JSON.stringify(M.trunk(1, 0, 0, 0, 0, 1, 1, 0, 0, S.look("comet-wyrm").plan, 2, 0).t) === JSON.stringify(wy.t) && Math.abs(walkW(0).t[3][1] - walkW(2).t[3][1]) > 1, "the wyrm's hump moves as it walks");
    for (let ph = 0; ph < 6.28; ph += 0.2)
        for (const i of [0, 2]) {
            const c = walkW(ph), j = M.legJ(c, i, { phase: ph, gait: 1, gaitLen: 7, stride: 0, gallop: false, dir: 1, amp: 1 }, 0, 0);
            assert(j[3][0] > c.b[1][0] - 1 && j[3][1] < c.floor, "the wyrm's front foot under its chest " + i + " " + ph.toFixed(1));
        }
    assert(Math.min(...wt.map(p => p[1])) < wt[0][1] - 1.5 && wt[5][1] > Math.min(...wt.map(p => p[1])) + 1.5 && wt[5][0] > wt[0][0] + 9, "standing, the wyrm's tail runs out behind in a hump");
    assert(Math.max(...M.tailP(wys, "cat", 0.9, 0, 0).slice(2).map(p => p[1])) > wys.floor - 1.6, "sitting, the wyrm's tail lies along the floor");
}
console.log("body plan: the cat's plan draws as before (" + fx.trunk.length + " poses, " + fx.legs.length + " legs, " + fx.tails.length + " tails), " + planned + " looks have a plan, " + rimmed + " fit the bar");
// a head in profile (head.eyes 1: the unicorn, the kirin, the griffin): every eye state draws the near eye alone, never
// nothing; a wink of either side shuts that eye; eyes 2 draws as before
{
    const states = ["shut", "happy", "open", "wide", "half", "squint", "dizzy", "winkL", "winkR", "slit"];
    const xs = d => d === "M0 0" ? [] : d.split(/(?=M)/).map(s => +/^M\s*(-?[\d.]+)/.exec(s)[1]);
    for (const id of ["unicorn", "griffin", "comet-kirin"]) {
        const H = plan(id).head;
        assert.strictEqual(H.eyes, 1, id + " has one eye");
        for (const st of states) {
            const raw = M.slantEyes(M.eyeLayers(st, 0.4, 0), H.slant);
            const one = Object.assign({}, H, { eyeK: 1, eye: "", eyeX: 0, eyeY: 0, eyeGap: 0, eyes: 1 });
            const e = M.planEyes(M.eyeLayers(st, 0.4, 0), one), all = [e.line, e.iris, e.pupil, e.shine].flatMap(xs);
            assert(all.length > 0, id + " " + st + ": an eye");
            assert(all.every(x => x < 6.2), id + " " + st + ": the near eye only");
            if (st === "winkR") assert(e.line !== "M0 0" && e.iris === "M0 0", id + ": a far wink shuts the near eye");
            if (st === "winkL") assert.strictEqual(e.line, raw.line.split(/(?=M)/)[0], id + ": a near wink shuts it");
            assert.deepStrictEqual(xs(M.planEyes(M.eyeLayers(st, 0.4, 0), Object.assign({}, H, { eyes: 1 })).line).length, xs(e.line).length);
        }
    }
    for (const st of states) eq(M.planEyes(M.eyeLayers(st, 0.4, 0), M.CAT.head), M.eyeLayers(st, 0.4, 0), "eyes 2 " + st);
}

// a leg mark laid on the trunk (uv) is kept to its upper leg (clipD): the honey badger's sitting mantle over its haunch
{
    const C = new Function(src("CatMoves.js") + ";return {clipD,trunk,legJ,legD,legMarkD,planOf,pieces}")();
    assert.strictEqual(C.clipD("M1 1L2 1L2 2L1 2Z", "M0 0L4 0L4 4L0 4Z").length > 0, true, "inside stays");
    assert.strictEqual(C.clipD("M5 5L6 5L6 6L5 6Z", "M0 0L4 0L4 4L0 4Z"), "", "outside goes");
    const lk = S.look("honey-badger"), m = lk.marks.leg.find(m => m.uv), c = C.trunk(0, 1, 0, 0, 0, 1, 1, 0, 0, C.planOf(lk.plan));
    const j = C.legJ(c, 3, { phase: 0, gait: 0, gaitLen: 7, stride: 0, gallop: false, dir: 1, amp: 1 }, 0, 0), d = C.legMarkD(c, 3, j, m.d, true, true);
    const xs = C.pieces(C.legD(c, 3, j).upper)[0].p, ps = d.slice(1, -1).split("L").map(s => s.split(" ").map(Number));
    const box = [0, 1].map(k => [Math.min(...xs.map(p => p[k])) - 0.05, Math.max(...xs.map(p => p[k])) + 0.05]);
    assert(ps.length > 10 && ps.every(p => p[0] >= box[0][0] && p[0] <= box[0][1] && p[1] >= box[1][0] && p[1] <= box[1][1]), "the badger's haunch mantle stays on its thigh");
    console.log("uv leg marks ok");
}
