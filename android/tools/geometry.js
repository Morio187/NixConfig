// The fixtures for the Kotlin copy of the per-frame geometry (CatGeometry.kt), from the bundle (bundle.js): export.js
// writes them to app/src/test/resources/geometry.json, crema/dev/tests/geometry-test.js checks that file is current.
module.exports = bundle => {
    const Mx = new Function(bundle + "; return M;")();
    const fx = { ell: [], eyes: [], tongue: [], fangs: [] };
    for (const st of ["shut", "happy", "open", "wide", "half", "squint", "dizzy", "winkL", "winkR", "slit"])
        for (const [lk, ly] of [[0, 0], [0.7, -0.4], [-1, 1]]) fx.eyes.push({ args: [st, lk, ly], out: Mx.eyeLayers(st, lk, ly) });
    for (const [t, k] of [[0, 0], [0.4, 0], [1, 0.6], [0.8, 1]]) fx.tongue.push({ args: [t, k], out: Mx.tongueD(t, k) });
    for (const m of [0, 0.5, 0.9, 1]) fx.fangs.push({ args: [m], out: Mx.fangsD(m) });
    fx.ell.push({ args: [6.5, 7.3, 4.9, 4.5], out: Mx.ell(6.5, 7.3, 4.9, 4.5) });
    fx.puddle = [[15, 15.1, 14.5, 2.4], [13.5, 14.6, 11.5, -12.5]].map(a => ({ args: a, out: Mx.puddleD(...a) }));
    // the body over a spread of poses (trunk's args: stand, sit, bow, arch, crouch, sx, sy, ring, side), its legs walking, trotting,
    // galloping, the raised paw, the scratch, the tails, the skins' marks laid on it, the face turned (yaw) and the ears
    const Sx = new Function(bundle + "; return S;")();
    const poses = { rest: [0, 0, 0, 0, 0, 1, 1, 0, 0], stand: [1, 0, 0, 0, 0, 1, 1, 0, 0], sit: [0, 1, 0, 0, 0, 1, 1, 0, 0], bow: [1, 0, 1, 0, 0, 1.1, 1, 0, 0],
        arch: [1, 0, 0, 1, 0, 0.94, 1, 0, 0], crouch: [1, 0, 0.35, 0, 1, 0.96, 0.95, 0, 0], ring: [0, 0, 0, 0, 0, 1, 1, 1, 0], side: [0, 0, 0, 0, 0, 1, 1, 0, 1],
        getUp: [0.5, 0, -0.45, -0.3, 0, 1, 1, 0.3, 0], mix: [0.4, 0.6, 0.2, 0.3, 0.5, 1.05, 0.97, 0.2, 0.4] };
    const gaits = [{ phase: 0, gait: 0, gaitLen: 7, stride: 0, gallop: false, dir: 0, amp: 1 }].concat([0.4, 1.9, 3.3, 5.1].map(phase => ({ phase, gait: 1, gaitLen: 7, stride: 0, gallop: false, dir: 0, amp: 1 })),
        [{ phase: 2.6, gait: 0.7, gaitLen: 9.5, stride: 0, gallop: false, dir: 1, amp: 1 }, { phase: -7, gait: 1, gaitLen: 9.5, stride: 0, gallop: false, dir: 0, amp: 1 },
            { phase: 0, gait: 0, gaitLen: 14, stride: 30, gallop: true, dir: 1, amp: 40 }, { phase: 1, gait: 1, gaitLen: 7, stride: -20, gallop: false, dir: -1, amp: 20 }]);
    const looks2 = Sx.list.map(s => Sx.look(s.id));
    const accs = Sx.accessories.map(a => Array.isArray(a) ? { id: a[0], slot: a[2] } : a);
    for (const a of accs) looks2.push(Sx.dress(Sx.look("house"), { [a.slot]: { id: a.id } }));
    const distinct = (list, n) => [...new Map(list.map(m => [JSON.stringify([m.d, m.uv, m.s, m.w, m.up, m.low]), m])).values()].filter((m, i, all) => i % Math.max(1, Math.floor(all.length / n)) === 0).slice(0, n);
    const legMarks = looks2.flatMap(l => l.marks.leg);
    fx.legMarkDs = distinct(legMarks.filter(m => m.up), 3).concat(distinct(legMarks.filter(m => !m.up), 3)).map(m => ({ d: m.d, up: !!m.up }));
    fx.bodyMarks = distinct(looks2.flatMap(l => l.marks.body), 40).map(m => ({ d: m.d, w: m.s ? m.w || 0 : 0, uv: !!m.uv, low: !!m.low })).concat({ d: "M12 7.5M17.2 5M18.2 5.69M13.8 2.7L24 10", w: 1.5, uv: false, low: true }, { d: "M18 30M10 27.5H30V29.8H10Z", w: 0, uv: false, low: true }, { d: "M14 4L12 -6L16 -5Z", w: 0.3, uv: false, low: true }); // one slung, one on the floor, the last one floats
    Object.assign(fx, { trunk: [], legs: [], raised: [], scratch: [], tails: [], marks: [], yaw: [], ears: [] });
    for (const [name, a] of Object.entries(poses)) {
        const c = Mx.trunk(...a);
        fx.trunk.push({ name, args: a, out: c, trunkD: Mx.trunkD(c, [3.2, 5.1], [5.8, 13.4]), headAt: Mx.headAt(c),
            bands: [[0.1, 0.95, 0.7, 1], [0.12, 0.9, 0.5, 1], [0.14, 0.92, 0, 0.17]].map(b => ({ args: b, out: Mx.bandD(c, ...b) })) });
        for (const w of name === "stand" || name === "mix" ? gaits : [gaits[0], gaits[2]])
            for (let i = 0; i < 4; i++) {
                const feet = i % 2 ? 0 : -4, lift = i === 0 ? 0.8 : 0, j = Mx.legJ(c, i, w, feet, lift);
                fx.legs.push({ args: a, i, w, feet, lift, j, d: Mx.legD(c, i, j), toes: Mx.toesD(j[3], j[4]), marks: fx.legMarkDs.map(m => Mx.legMarkD(c, i, j, m.d, m.up)) });
            }
        for (const p of [[70, 0, 0, 8], [125, 2.5, 2, 5.5], [165, 3.5, -2, 5]]) {
            const j = Mx.raisedJ(c, ...p);
            fx.raised.push({ args: a, paw: p, j, d: Mx.legD(c, 2, j), pads: Mx.padsD(j[2], j[3], 0.8) });
        }
        for (const k of [0.3, 1]) {
            const j = Mx.scratchJ(Mx.legJ(c, 3, gaits[0], 0, 0), [3.4, 6.2], k);
            fx.scratch.push({ args: a, k, j, d: Mx.legD(c, 3, j) });
        }
        for (const kind of ["rest", "stand", "sit", "ring", "mix"].includes(name) ? ["cat", "bob", "curl"] : [])
            for (const [up, swing, flick] of [[0, 0, 0], [1, 10, 0], [0.4, -15, 12]]) {
                const p = Mx.tailP(c, kind, up, swing, flick);
                fx.tails.push({ args: a, kind, up, swing, flick, p, d: Mx.tailD(p, 2.6) });
            }
        if (["rest", "stand", "ring", "side", "mix"].includes(name))
            fx.marks.push({ args: a, out: fx.bodyMarks.map(m => Mx.markD(m.d, c, m.w, m.uv, m.low)) });
    }
    fx.underHaunch = fx.bodyMarks.map(m => Mx.underHaunch(m.d));
    const eye = Mx.eyeLayers("open", 0.3, 0);
    const heads = [...new Set(looks2.flatMap(l => l.marks.head.concat(l.marks.top)).map(m => m.d))];
    for (const d of [Mx.cheek, Mx.brow, Mx.muzzle, "M4.2 8.3Q5 8 5.8 8.3Q5.5 9 5 9.2Q4.5 9 4.2 8.3Z", "M5 9.2V9.7M5 9.7Q4.5 10.4 3.7 10.1M5 9.7Q5.5 10.4 6.4 10.1",
        eye.iris, eye.pupil, eye.shine, "M6.4 12M5 10.5H7.8V13.5H5Z", Mx.tongueD(0.6, 0), Mx.ell(5, 10.6, 0.7, 0.9)].concat(heads.filter((d, i) => i % Math.max(1, Math.floor(heads.length / 8)) === 0).slice(0, 8)))
        for (const yaw of [-12, -0.4, 7.6, 20, 30]) fx.yaw.push({ args: [d, yaw], out: Mx.yawD(d, yaw) });
    for (const d of new Set(looks2.flatMap(l => [l.ear.L, l.ear.Li, l.ear.R, l.ear.Ri]))) fx.ears.push({ args: [d], out: Mx.earD(d) });
    // the body plans (Skins.js plans, CatMoves.js planOf): one creature for every plan any skin has, over every pose, walking
    // (and standing, every gait); their legs, tails, brushes and fans, and their faces (muzzle, a fox's eyes), for
    // CatGeometry.Plan and what reads it
    fx.plans = [];
    const planned = [...new Map(Sx.list.map(s => Sx.look(s.id)).filter(l => l.plan && Object.keys(l.plan).length).map(l => [JSON.stringify(l.plan), l.id])).values()];
    for (const id of planned) {
        const lk = Sx.look(id), plan = lk.plan, P = Mx.planOf(plan), w = gaits[2], out = { id, plan, w: lk.tail.w, n: lk.tail.n || 1, gait: w, poses: [] };
        for (const name of Object.keys(poses)) {
            const a = poses[name], c = Mx.trunk(...a, plan), legs = [0, 1, 2, 3].map(i => Mx.legJ(c, i, w, -4 * (1 - i % 2), 0));
            const walks = (name === "stand" ? gaits.filter(g => g !== w) : []).map(g => ({ w: g, legs: [0, 1, 2, 3].map(i => { const j = Mx.legJ(c, i, g, -4 * (1 - i % 2), 0); return { j, d: Mx.legD(c, i, j) }; }) }));
            const lines = lk.tail.n > 1 ? [...new Set([0, (lk.tail.n - 1) >> 1, lk.tail.n - 1])].map(k => ({ k, p: Mx.fanP(c, k, lk.tail.n, a[0], 6, 3, w.phase, w.gait, 1.3) })) : [{ k: -1, p: Mx.tailP(c, "cat", a[0], 6, 3) }];
            out.poses.push({ name, args: a, t: c.t, b: c.b, shoulder: c.shoulder, hip: c.hip, headAt: Mx.headAt(c), trunkD: Mx.trunkD(c, [3.2, 5.1], [5.8, 13.4]),
                legs: legs.map((j, i) => ({ j, d: Mx.legD(c, i, j) })), walks, tails: lines.map(l => Object.assign(l, { d: Mx.tailD(l.p, lk.tail.w, P.tail.fluff, l.k >= 0 && P.tail.vary > 0, P.tail) })) });
        }
        const e = Mx.planEyes(Mx.eyeLayers("open", 0.3, 0), P.head);
        // every eye state on its head (one eye alone on a head in profile, head.eyes 1)
        out.eyeStates = ["shut", "happy", "open", "wide", "half", "squint", "dizzy", "winkL", "winkR", "slit"].map(st => ({ st, out: Mx.planEyes(Mx.eyeLayers(st, 0.4, 0), P.head) }));
        // its gait (feet and the body's lift over a stride) and a hedgehog's spines
        out.gaitLift = [0, 1, 2, 3, 4, 5].map(k => Mx.gaitLift(P, k * 1.1, 1));
        out.spines = P.coat.spines ? Mx.spinesD(Mx.trunk(...poses.stand, plan), P.coat.spines) : null;
        out.face = { skull: Mx.snoutD(Mx.skull, P.head.muzzle), muzzle: Mx.yawD(Mx.snoutD(Mx.muzzle, P.head.muzzle), 20), nose: Mx.yawD(Mx.snoutD(Mx.noses[P.head.nose].nose, P.head.muzzle), 20),
            mouth: Mx.snoutD(Mx.noses[P.head.nose].mouth, P.head.muzzle), iris: Mx.yawD(Mx.snoutD(e.iris, P.head.muzzle), 20), tip: Mx.tipD(Mx.noses[P.head.nose].nose, Mx.noses[P.head.nose].nose, P.head.muzzle, 20),
            tipMouth: Mx.tipD(Mx.noses[P.head.nose].mouth, Mx.noses[P.head.nose].nose, P.head.muzzle, 20), pupil: e.pupil, marks: lk.marks.head.map(m => ({ d: m.d, out: Mx.snoutD(m.d, P.head.muzzle) })),
            pouch: { skull: Mx.snoutD(Mx.pouchD(Mx.skullOf(P.head), P.head.pouch), P.head.muzzle), rim: Mx.snoutD(Mx.pouchD(Mx.skullRim, P.head.pouch), P.head.muzzle), cheek: Mx.yawD(Mx.snoutD(Mx.pouchD(Mx.cheek, P.head.pouch), P.head.muzzle), 20),
                face: Mx.snoutD(Mx.pouchD(Mx.faceRimOf(P.head), P.head.pouch), P.head.muzzle) }, glassesIn: Sx.look("caramel-in-round-glasses").marks.top[0].d, glasses: Mx.eyesOn(Sx.look("caramel-in-round-glasses").marks.top[0].d, P.head), // on the plan's eyes
            hatIn: Sx.look("captain-capybara").marks.top[0].d, hat: Mx.eyesOn(Sx.look("captain-capybara").marks.top[0].d, P.head), // and a cap where its skull sets it
            neck: Mx.neckOf(P), whiskers: Mx.whiskersD(P.head.whiskerLen) };
        fx.plans.push(out);
    }
    // what is worn round the neck (a scarf, a collar) round full cheek pouches (pouchD)
    fx.pouchTop = [1, 0.6].flatMap(k => Sx.look("groundcat-day").marks.top.map(m => ({ k, d: m.d, out: Mx.pouchD(m.d, k) })));
    // each build's own trunk (CatMoves.js shapes) on a plan of nothing else, over every pose: its outline and where its head sits
    fx.shapes = Object.keys(Mx.shapes).map(shape => ({ shape, poses: Object.entries(poses).map(([name, a]) => {
        const c = Mx.trunk(...a, { body: { shape } });
        return { name, args: a, t: c.t, b: c.b, shoulder: c.shoulder, hip: c.hip, headAt: Mx.headAt(c), trunkD: Mx.trunkD(c, [3.2, 5.1], [5.8, 13.4]) };
    }), shins: !!Mx.shapes[shape].shins }));
    return fx;
};
