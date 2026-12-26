// Exports the laptop shell's look data for the phone: every look (house, café themes, worlds) with its latte and
// espresso palettes, world tokens, words and sound family, into app/src/main/assets/looks.json.
// The laptop's files stay the only source: rerun this (node android/tools/export.js) after changing them.
const fs = require("fs"), path = require("path");
// an unchanged file keeps its time: interact.sh tells a stale release APK by its sources' times
const write = fs.writeFileSync;
fs.writeFileSync = (f, data, ...rest) => {
    try { if (Buffer.from(data).equals(fs.readFileSync(f))) return; } catch (e) { /* new file */ }
    write(f, data, ...rest);
};
const crema = path.join(__dirname, "../../crema");
const strip = f => fs.readFileSync(path.join(crema, f), "utf8").replace(/^\.(pragma|import).*$/gm, "");
const T = new Function(strip("theme/Themes.js") + "; return { list, worldOf };")();

// the house palette: Theme.qml's pick(mode, key, house) defaults
const qml = fs.readFileSync(path.join(crema, "theme/Theme.qml"), "utf8");
const house = { latte: {}, espresso: {} };
for (const m of qml.matchAll(/root\.pick\("(latte|espresso)", "(\w+)", "(#[0-9a-fA-F]+)"\)/g))
    house[m[1]][m[2]] = m[3];
// the house accent follows the month on the laptop (Theme.qml blends); House roast is its base
const blend = /\{ name: "House roast", latte: "(#\w+)", espresso: "(#\w+)" \}/.exec(qml);
house.latte.accent = blend[1];
house.espresso.accent = blend[2];

const tokens = w => ({ round: w.round, border: w.border, bevel: !!w.bevel, display: w.display, ui: w.ui, caps: !!w.caps,
    track: w.track ?? 0, signature: w.signature ?? "", props: w.props ?? null, words: w.words ?? null, sound: w.sound ?? "" });
// a look without a colour of its own takes the house's, as Theme.qml's pick does
const looks = [{ id: "", name: "House roast", latte: house.latte, espresso: house.espresso, world: tokens(T.worldOf("")) }]
    .concat(T.list.map(t => ({ id: t.id, name: t.name, about: t.about ?? "", price: t.price ?? 0, latte: { ...house.latte, ...t.latte }, espresso: { ...house.espresso, ...t.espresso }, world: tokens(T.worldOf(t.id)) })));
// the looks' fonts (all open-licensed, from nixpkgs on this machine): one regular file per family into assets/fonts,
// which is generated and gitignored, so no font file is committed
const { execFileSync } = require("child_process");
const fontDir = path.join(__dirname, "../app/src/main/assets/fonts");
fs.mkdirSync(fontDir, { recursive: true });
const env = Object.assign({}, process.env); delete env.LD_LIBRARY_PATH;
const fonts = {};
for (const fam of new Set(looks.flatMap(l => [l.world.display, l.world.ui]))) {
    const file = execFileSync("fc-match", ["-f", "%{file}", `${fam}:style=Regular`], { env }).toString();
    const got = execFileSync("fc-match", ["-f", "%{family}", `${fam}:style=Regular`], { env }).toString();
    if (!got.split(",").includes(fam)) { console.warn(`font ${fam}: not installed (fc-match gave ${got}), falls back`); continue; }
    const name = fam.replace(/[^A-Za-z0-9]+/g, "_") + path.extname(file);
    fs.writeFileSync(path.join(fontDir, name), fs.readFileSync(file)); // a new file: a copy would keep the store's read-only mode
    fonts[fam] = "fonts/" + name;
}
const bundle = require("./bundle.js");
fs.writeFileSync(path.join(__dirname, "../app/src/main/assets/cat.js"), bundle);
// the house cat as the bridge draws it, for a first start with no sandbox and nothing kept yet: still a cat, asleep
const bridge = new Function(bundle + "; return { catLook, catRest };")();
fs.writeFileSync(path.join(__dirname, "../app/src/main/assets/cat-default.json"),
    JSON.stringify({ look: JSON.parse(bridge.catLook("house", false)), rest: JSON.parse(bridge.catRest()) }));
// fixtures for the Kotlin copy of the per-frame geometry (CatGeometry.kt), checked by its unit test
const Mx = new Function(bundle + "; return M;")();
const fx = { ell: [], eyes: [], tongue: [], fangs: [] };
for (const st of ["shut", "happy", "open", "wide", "half", "squint", "dizzy", "winkL", "winkR", "slit"])
    for (const [lk, ly] of [[0, 0], [0.7, -0.4], [-1, 1]]) fx.eyes.push({ args: [st, lk, ly], out: Mx.eyeLayers(st, lk, ly) });
for (const [t, k] of [[0, 0], [0.4, 0], [1, 0.6], [0.8, 1]]) fx.tongue.push({ args: [t, k], out: Mx.tongueD(t, k) });
for (const m of [0, 0.5, 0.9, 1]) fx.fangs.push({ args: [m], out: Mx.fangsD(m) });
fx.ell.push({ args: [6.5, 7.3, 4.9, 4.5], out: Mx.ell(6.5, 7.3, 4.9, 4.5) });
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
const distinct = (list, n) => [...new Map(list.map(m => [JSON.stringify([m.d, m.uv, m.s, m.w, m.up]), m])).values()].filter((m, i, all) => i % Math.max(1, Math.floor(all.length / n)) === 0).slice(0, n);
const legMarks = looks2.flatMap(l => l.marks.leg);
fx.legMarkDs = distinct(legMarks.filter(m => m.up), 3).concat(distinct(legMarks.filter(m => !m.up), 3)).map(m => ({ d: m.d, up: !!m.up }));
fx.bodyMarks = distinct(looks2.flatMap(l => l.marks.body), 40).map(m => ({ d: m.d, w: m.s ? m.w || 0 : 0, uv: !!m.uv }));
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
        fx.marks.push({ args: a, out: fx.bodyMarks.map(m => Mx.markD(m.d, c, m.w, m.uv)) });
}
fx.underHaunch = fx.bodyMarks.map(m => Mx.underHaunch(m.d));
const eye = Mx.eyeLayers("open", 0.3, 0);
const heads = [...new Set(looks2.flatMap(l => l.marks.head.concat(l.marks.top)).map(m => m.d))];
for (const d of [Mx.cheek, Mx.brow, Mx.muzzle, "M4.2 8.3Q5 8 5.8 8.3Q5.5 9 5 9.2Q4.5 9 4.2 8.3Z", "M5 9.2V9.7M5 9.7Q4.5 10.4 3.7 10.1M5 9.7Q5.5 10.4 6.4 10.1",
    eye.iris, eye.pupil, eye.shine, Mx.tongueD(0.6, 0), Mx.ell(5, 10.6, 0.7, 0.9)].concat(heads.filter((d, i) => i % Math.max(1, Math.floor(heads.length / 8)) === 0).slice(0, 8)))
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
fs.mkdirSync(path.join(__dirname, "../app/src/test/resources"), { recursive: true });
fs.writeFileSync(path.join(__dirname, "../app/src/test/resources/geometry.json"), JSON.stringify(fx));
// the shell's sounds (crema/assets/sounds, synthesised by crema/dev/make-sounds.py), copied as generated assets
const soundsIn = path.join(crema, "assets/sounds"), soundsOut = path.join(__dirname, "../app/src/main/assets/sounds");
fs.rmSync(soundsOut, { recursive: true, force: true });
fs.cpSync(soundsIn, soundsOut, { recursive: true });
// the tins, seals, sparks and medals (crema/components/TinArt.js), drawn once at the phone's sizes; only when a drawing changed
const tinsOut = path.join(__dirname, "../app/src/main/assets/tins"), tinsFrom = [__filename, path.join(crema, "components/TinArt.js"), path.join(crema, "modules/bar/Skins.js"), path.join(crema, "services/Gifts.js")];
const tinsJson = path.join(tinsOut, "tins.json");
if (!fs.existsSync(tinsJson) || tinsFrom.some(f => fs.statSync(f).mtimeMs > fs.statSync(tinsJson).mtimeMs)) {
    const { execFileSync } = require("child_process");
    const A = new Function(strip("components/TinArt.js") + "; return { tin, seal, medal, spark, rimOf, drop, tins, parcel };")();
    const S = new Function(strip("modules/bar/Skins.js") + "; return { tiers, tierOf };")();
    fs.rmSync(tinsOut, { recursive: true, force: true });
    fs.mkdirSync(tinsOut, { recursive: true });
    const env = Object.assign({}, process.env, { LD_LIBRARY_PATH: "" });
    const draw = (name, svg, w) => {
        const png = execFileSync("rsvg-convert", ["-w", String(w)], { input: svg, env, maxBuffer: 1 << 26 });
        execFileSync("magick", ["png:-", "-quality", "92", path.join(tinsOut, name + ".webp")], { input: png, env });
    };
    const kinds = Array.isArray(A.tins) ? A.tins.map(t => t.id || t) : Object.keys(A.tins);
    for (const k of kinds) for (const part of ["", "back", "body", "lid"]) draw("tin-" + k + (part && "-" + part), A.tin(k, part), part ? 400 : 200);
    for (const t of S.tiers.concat([S.tierOf.unique])) {
        draw("seal-" + t.id, A.seal(t.id, t.c), 200);
        draw("spark-" + t.id, A.spark(t.id, t.c), 80);
    }
    for (let g = 0; g < 5; g++) { draw("medal-" + g, A.medal(g, true), 160); draw("medal-" + g + "-blank", A.medal(g, false), 160); }
    // the cat's gift in each of its colours (Gifts.js), box and lid apart; the ribbon as Parcel.qml picks it
    const light = h => { const v = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)); return (Math.max(...v) + Math.min(...v)) / 510; };
    for (const [, c] of new Function(strip("services/Gifts.js") + "; return colours;")())
        for (const part of ["box", "lid"]) draw("gift-" + c.slice(1) + "-" + part, A.parcel(c, light(c) > 0.6 ? "#b5562f" : "#f6efe4", false, part), 200);
    fs.writeFileSync(tinsJson, JSON.stringify(Object.fromEntries(kinds.map(k => [k, { rim: A.rimOf(k), drop: A.drop(k) }]))));
}
// the bar's workspace markers, for the phone's page indicator (crema/modules/bar/Workspaces.qml, PropPip.qml,
// BlockPiece.qml, components/CoffeeIcon.qml): taken from those files and Glyphs.paintLayers, not drawn again
const coffee = fs.readFileSync(path.join(crema, "components/CoffeeIcon.qml"), "utf8");
const pathOf = n => { const m = new RegExp(n + ": \\{\\s*body: \"([^\"]+)\",\\s*line: \"([^\"]+)\"").exec(coffee); return { body: m[1], line: m[2] }; };
const blocks = fs.readFileSync(path.join(crema, "modules/bar/BlockPiece.qml"), "utf8");
const cells = JSON.parse(/readonly property var cells: (\[[\s\S]*?\])\[kind % 7\]/.exec(blocks)[1].replace(/\s+/g, ""));
const G = new Function("var P = (function () {" + strip("theme/glyphs/Props.js") + "; return { drawings: drawings }; })(); var HouseLooks = { sets: {} }, IslandLooks = { sets: {} }, NibLooks = (function () { var Nib = { rule: {}, drawings: {} };" + strip("theme/glyphs/NibLooks.js") + "; return { sets: sets }; })(), PixelLooks = (function () { var Pixel = (function () {" + strip("theme/glyphs/Pixel.js") + "; return { rule, drawings, bits, runs }; })();" + strip("theme/glyphs/PixelLooks.js") + "; return { sets: sets }; })();" /* paintLayers looks at no set of its own */ + strip("theme/glyphs/Glyphs.js") + "; return { paintLayers, layer, has };")();
const T2 = new Function(strip("theme/Themes.js") + "; return { props, worldOf };")();
const pens = require("./pens.js"); // every look's own icon pen for Pens.kt: assets/pens.json
const painted = (name, set) => G.paintLayers(name, set).map(l => { const g = G.layer(l.name); return { d: g.body, color: l.color, stroke: !!g.stroke, edge: !!l.edge }; });
for (const l of looks) {
    const w = T2.worldOf(l.id), pr = T2.props[l.id];
    l.world.pip = w.pip === "piece" ? "piece" : pr?.pip?.length ? "prop" : "bean";
    l.world.pieces = w.pieces ?? [];
    // a look with a pen of its own draws its props in that pen (pens.json's props, by name: Pages.kt), never in Props.js's
    // painted colours, but for the pixel family's sprites in their colours (Glyphs.paintLayers by the look's set)
    const own = !!w.props && (w.glyphs in pens.sets || w.glyphs in pens.props);
    const paintOf = n => !own ? painted(n) : pens.painted.includes(w.glyphs) ? painted(n, w.glyphs) : [];
    l.world.pips = l.world.pip === "prop" ? pr.pip.map(paintOf) : [];
    // page 1 is the counter's place on the bar, left of the workspaces: its cup, or the world's own counter prop
    l.world.counter = pr ? paintOf(pr.counter ?? pr.emblem) : [];
    l.world.house = !w.props; // the house's own icons (house-glyphs.json): the house and the café looks that only recolour it, as MIcon.qml
    l.world.pen = !w.props ? "house" : w.glyphs ?? ""; // the look's icon pen in pens.json (Pens.kt), "" for a world that has none
    l.world.icons = T.list.find(t => t.id === l.id)?.icons ?? {}; // the Material names a café theme swaps (Theme.icons, MIcon.qml)
}
const markers = { bean: pathOf("bean"), cup: pathOf("cup"), cells };
// the house look's own icons (crema/theme/glyphs/House.js): its rule, Material swaps and drawings, for HouseGlyphs.kt
const H = new Function(strip("theme/glyphs/House.js") + "; return { rule, swap, drawings };")();
fs.writeFileSync(path.join(__dirname, "../app/src/main/assets/house-glyphs.json"), JSON.stringify(H));
// each look's system colours (seed and Android theme style), from MonetTable's search: tools/monet.json
const monetFile = path.join(__dirname, "monet.json");
if (fs.existsSync(monetFile)) { const monet = JSON.parse(fs.readFileSync(monetFile, "utf8"));
    for (const l of looks) if (monet[l.id]) l.system = { seed: monet[l.id].seed, style: monet[l.id].style }; }
const out = path.join(__dirname, "../app/src/main/assets/looks.json");
fs.writeFileSync(out, JSON.stringify({ source: "crema/theme/Themes.js + Theme.qml", fonts, markers, looks }, null, 1));
const wallCount = require("./walls.js")(looks); // the user's own wallpapers: a local, gitignored asset
console.log(`walls: ${wallCount} looks`);
console.log(`looks.json: ${looks.length} looks, ${looks.filter(l => l.world.words).length} with their own words, ${Object.keys(fonts).length} fonts`);
