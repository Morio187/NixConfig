// The worlds' own drawings (theme/glyphs/Props.js) and the brand logos (Brands.js): every prop a world names is drawn,
// smooth on the 24 px grid (no point outside it), with its colours; the tool tiles exist; every logo is colour layers;
// appKind sorts app ids, and Brands.of finds a logo by icon name, app id or window class. node dev/tests/glyph-test.js
const fs = require("fs"), path = require("path"), a = require("assert");
const root = path.join(__dirname, "../.."), dir = path.join(root, "theme/glyphs");
const strip = f => fs.readFileSync(f, "utf8").replace(/^\.(pragma|import).*$/gm, "");
const P = new Function(strip(path.join(dir, "Props.js")) + "; return drawings;")();
const B = new Function(strip(path.join(dir, "Brands.js")) + "; return { logos, house, of };")();
const H = new Function(strip(path.join(dir, "House.js")) + "; return { rule, swap, pen, drawings, of, at, stroke };")();
const own = f => new Function(strip(path.join(dir, f)) + "; return { rule, drawings };")();
const Nib = own("Nib.js"), Circuit = own("Circuit.js"), Pixel = own("Pixel.js"), Console = own("Console.js");
const Sk = new Function(strip(path.join(dir, "Skeleton.js")) + "; return { skeletons, has, pen };")();
const HL = new Function("House", strip(path.join(dir, "HouseLooks.js")) + "; return { rule, sets };")(H);
const PL = new Function("Pixel", strip(path.join(dir, "PixelLooks.js")) + "; return { rule, sets, marks, gauges };")({ ...Pixel, ...new Function(strip(path.join(dir, "Pixel.js")) + "; return { bits, runs };")() });
const NL = new Function("Nib", "P", strip(path.join(dir, "NibLooks.js")) + "; return { sets };")(Nib, { drawings: P });
const IL = new Function("House", "P", strip(path.join(dir, "PaintLooks.js")) + "; return { sets };")(H, { drawings: P });
const G = new Function("P", "Nib", "Circuit", "Pixel", "Console", "House", "HouseLooks", "PixelLooks", "NibLooks", "PaintLooks", "Sk", strip(path.join(dir, "Glyphs.js")) + "; return { has, of, at, shape, paintLayers, layer, appKind, apps, drawnKinds, ruleOf, points, span, holds, lit, own };")({ drawings: P }, Nib, Circuit, Pixel, Console, H, HL, PL, NL, IL, Sk);
const T = new Function(strip(path.join(root, "theme/Themes.js")) + "; return { worlds, props, worldOf };")();
const sets = { nib: Nib, circuit: Circuit, handheld: Pixel, console: Console }; // the looks with a set of their own

const hex = /^#[0-9a-fA-F]{6}$/;
// every number in a path, read as coordinates, stays on the grid (arc radii and flags too: all are small)
const inGrid = d => (d.match(/-?\d*\.?\d+/g) || []).every(n => Math.abs(+n) <= 24);
const pathOk = d => typeof d === "string" && /^M/.test(d.trim()) && inGrid(d);
for (const [n, d] of Object.entries(P)) {
    a.ok(pathOk(d.body), `${n}: body`);
    a.ok(!d.line || inGrid(d.line), `${n}: line`);
    a.ok(hex.test(d.c) && hex.test(d.o), `${n}: colours c and o`);
    for (const f of d.fills || []) a.ok(pathOk(f[0]) && hex.test(f[1]), `${n}: fill`);
    a.ok(G.paintLayers(n).length >= 2 && G.layer(n + "/0"), `${n}: paint layers`);
}
// every prop a world names, and the gauges' own drawings, in the set the world draws from
const named = new Set(["prop_chip", "prop_ram", "prop_flame", "prop_drive"]);
for (const [id, p] of Object.entries(T.props)) {
    const set = T.worldOf(id).glyphs;
    for (const v of Object.values(p))
        for (const x of [].concat(v)) if (/^(prop|app)_/.test(x)) {
            const S = sets[set] || HL.sets[set] || PL.sets[set] || NL.sets[set] || IL.sets[set];
            if (S) a.ok(S.drawings[x], `${id}: ${x} is not drawn in its own set ${set}`);
            else named.add(x);
        }
}
for (const n of named) a.ok(P[n], `${n} is named by a world but not drawn`);

// the looks with a set of their own: every drawing on the grid; one rule; each slot its own drawing; nothing falls
// back to Props.js; no painted colours. A circuit drawing is trails of 0, 45 and 90 degree runs.
// every run of a path (absolute M L Z) at 0, 45 or 90 degrees
const onGrid = p => p.split("M").filter(Boolean).every(sub => {
    const q = sub.replace(/Z/g, "").trim().split(/L/).map(t => t.trim().split(/\s+/).map(Number));
    if (/Z/.test(sub)) q.push(q[0]);
    return q.every((v, i) => i === 0 || (dx => (dy => dx < 0.02 || dy < 0.02 || Math.abs(dx - dy) < 0.02)(Math.abs(v[1] - q[i - 1][1])))(Math.abs(v[0] - q[i - 1][0])));
});
// the first run of a path (absolute M H V L Z) off the 45/90 grid, or ""
function slanted(d) {
    let x = 0, y = 0;
    for (const [, c, args] of d.matchAll(/([MHVLZ])([^MHVLZ]*)/g)) {
        if (c === "Z") continue;
        const v = args.trim().split(/[\s,]+/).map(Number);
        const [nx, ny] = c === "H" ? [v[0], y] : c === "V" ? [x, v[0]] : v;
        if (c === "L" && !(nx === x || ny === y || Math.abs(nx - x) === Math.abs(ny - y))) return `L${nx} ${ny}`;
        [x, y] = [nx, ny];
    }
    return "";
}
a.strictEqual(slanted("M3 3L9 9H15V3"), "", "45 and 90 degree runs pass");
a.strictEqual(slanted("M3 3L9 4"), "L9 4", "a slanted run fails"); // what any set without rule.slant is held to
a.ok(Object.entries(sets).every(([k, S]) => !S.rule.slant || k === "console"), "only the console pen may slant");
const SLOTS = ["emblem", "tool", "battery", "counter", "tray", "cpu", "memory", "temp", "disk"];
for (const [set, S] of Object.entries(sets)) {
    a.ok(S.rule && G.ruleOf(set) === S.rule, `${set}: rule`);
    const seen = new Map();
    for (const [n, d] of Object.entries(S.drawings)) {
        a.ok(pathOk(d.d) || !d.d && pathOk(d.fill), `${set} ${n}: path`);
        a.ok(!d.gilt || (S.rule.engine === "nib" && pathOk(d.gilt)), `${set} ${n}: only a nib engine set has gilt`);
        a.ok(!d.level || (set !== "house" && pathOk(d.level)), `${set} ${n}: level block`);
        // a sprite has its own 8 cell sprite for 16 px, every block on whole cells (3 units)
        a.ok(set !== "handheld" || d.s && pathOk(d.s.fill) && d.s.fill.match(/\d+/g).every(v => v % 3 === 0), `${set} ${n}: 8 cell sprite`);
        a.deepStrictEqual(G.paintLayers(n, set), [], `${set} ${n}: no paint`);
        a.strictEqual(G.shape(set, n).style, set, `${set} ${n}: drawn in its style`);
        // two names on one drawing only where they are one thing (the same object: memory and the CPU prop)
        const key = d.d || d.fill; // a sprite is all lit block
        if (seen.has(key)) a.strictEqual(S.drawings[seen.get(key)], d, `${set}: ${n} and ${seen.get(key)} share a drawing`);
        seen.set(key, n);
        if (S.rule.engine !== "circuit") continue;
        // a trail, or (a small gear) only a lit block; a set whose rule allows slant (a silhouette's outline) keeps its
        // trails, if any, to 45/90 but not its lit blocks
        for (const v of (S.rule.slant ? [d, d.s] : [d, d.s, d.fill, d.s && d.s.fill]).filter(Boolean).map(v => typeof v === "string" ? { d: v } : v).filter(v => v.d || v.fill)) {
            if (!v.d) continue;
            a.ok(/^M[\d.\sMHVLZ]+$/.test(v.d), `${set} ${n}: trails of straight runs (absolute M H V L Z only)`);
            a.strictEqual(slanted(v.d), "", `${set} ${n}: ${slanted(v.d)} is not on the 45/90 grid`);
        }
    }
    a.ok(!G.has(set, "prop_donut") && !G.has(set, "app_terminal"), `${set}: draws only its own`);
    // a Material name the set doesn't draw itself: the shared skeleton in its pen, a small variant where it has one
    for (const [n, k] of Object.entries(Sk.skeletons)) {
        const d = G.at(set, n, 24);
        a.ok(d && (S.drawings[n] || pathOk(d.d)), `${set} ${n}: skeleton in the pen`);
        if (S.drawings[n]) a.strictEqual(G.of(set, n), S.drawings[n], `${set} ${n}: its own drawing comes first`);
        if (S.rule.engine === "circuit" && !S.drawings[n] && !(k.x && k.x.free && S.rule.diag !== false))
            for (const p of [d.d, d.faint].filter(Boolean)) a.ok(/^[\d.\sMLZ-]+$/.test(p) && onGrid(p), `circuit ${n}: straight runs on the 45/90 grid`);
        if (set === "nib" && !S.drawings[n]) a.ok(!/Q/.test(d.d), `nib ${n}: sharp corners`);
        // pixel art: no diagonal at all, every corner on a cell centre (odd units)
        if (S.rule.diag === false && !S.drawings[n])
            for (const p of [d.d, d.faint].filter(Boolean)) a.ok(onGrid(p) && p.split(/[MLZ]/).filter(t => t.trim()).every(t => t.trim().split(/\s+/).every(v => Math.abs(+v % 2) === 1)), `${set} ${n}: pixel cells`);
    }
    for (const [n, d] of Object.entries(S.drawings)) if (d.s) a.ok((pathOk(d.s.d) || !d.s.d && pathOk(d.s.fill)) && G.at(set, n, 16) === d.s && G.at(set, n, 24) === d, `${set} ${n}: small variant`);
    for (const [id, p] of Object.entries(T.props)) {
        if (T.worldOf(id).glyphs !== set) continue;
        const slots = [...SLOTS.map(k => [k, p[k]]), ["money", p.money[2]], ...(p.pip ?? []).map(g => ["pip", g])];
        for (const [k, g] of slots) a.ok(g && S.drawings[g], `${id}.${k}: ${g} not in ${set}`);
        const names = slots.map(s => s[1]);
        a.strictEqual(new Set(names).size, names.length, `${id}: two slots share a drawing (${names.join(", ")})`);
    }
}
// the house family (HouseLooks.js): its props in the house pen, every mark the house's own, unchanged
for (const [set, S] of Object.entries(HL.sets)) {
    a.ok(S.rule.engine === "house" && G.ruleOf(set) === S.rule && S.rule.smallAt === H.rule.smallAt, `${set}: the house's rule`);
    for (const [n, d] of Object.entries(S.drawings))
        for (const v of [d, d.s].filter(Boolean)) {
            a.ok(pathOk(v.d), `${set} ${n}: outline`);
            for (const k of ["fill", "faint", "level"]) a.ok(!v[k] || pathOk(v[k]), `${set} ${n}: ${k}`);
            a.ok(!v.gilt && !/[^\d.\sMmLlHhVvCcSsQqTtAaZz-]/.test(v.d + (v.fill || "") + (v.level || "")), `${set} ${n}: plain paths`);
            a.deepStrictEqual(G.paintLayers(n, set), [], `${set} ${n}: no paint`);
            a.strictEqual(G.shape(set, n).style, set, `${set} ${n}: drawn in its style`);
        }
    for (const [n, d] of Object.entries(S.drawings)) if (d.s) a.ok(G.at(set, n, 16) === d.s && G.at(set, n, 24) === d, `${set} ${n}: small variant`);
    // the marks: exactly the house's (its drawing, its swap, the skeletons in its pen), nothing where the house keeps Material
    for (const n of Object.keys(H.drawings)) for (const z of [16, 24]) a.strictEqual(G.at(set, n, z), H.at(n, z), `${set} ${n}: the house's mark`);
    for (const [n, to] of Object.entries(H.swap)) a.strictEqual(G.of(set, n), H.of(to), `${set} ${n}: the house's swap`);
    for (const n of H.pen) for (const z of [16, 24]) a.deepStrictEqual(G.at(set, n, z), Sk.pen("house", n, z, H.rule.smallAt), `${set} ${n}: the house pen's skeleton`);
    for (const n of Object.keys(Sk.skeletons)) if (!H.pen.includes(n) && !H.drawings[n]) a.strictEqual(G.of(set, n), null, `${set} ${n}: a Material Symbol, as in the house`);
    a.ok(!G.has(set, "app_terminal") && !G.has(set, "cafe_bean"), `${set}: draws only its own`);
    for (const n of Object.keys(P)) if (!S.drawings[n]) a.ok(!G.has(set, n), `${set} ${n}: no Props.js drawing`);
    for (const n of Object.keys(S.drawings)) a.ok(/^prop_/.test(n), `${set} ${n}: only props are its own`);
    for (const [id, p] of Object.entries(T.props)) {
        if (T.worldOf(id).glyphs !== set) continue;
        // every slot it names (the gauges it leaves out fall back to the family's own chip, memory, flame and drive)
        const slots = [...SLOTS.map(k => [k, p[k] ?? { cpu: "prop_chip", memory: "prop_ram", temp: "prop_flame", disk: "prop_drive" }[k]]), ["money", p.money[2]], ...(p.pip ?? []).map(g => ["pip", g])];
        for (const [k, g] of slots) a.ok(g && S.drawings[g], `${id}.${k}: ${g} not in ${set}`);
        const names = slots.map(s => s[1]);
        a.strictEqual(new Set(names).size, names.length, `${id}: two slots share a drawing (${names.join(", ")})`);
        // a workspace mark: empty, with windows and active, three different shapes (not only a colour or a fill)
        for (const g of p.pip ?? []) {
            const forms = [g + "_empty", g, g + "_active"].map(n => S.drawings[n]);
            a.ok(forms.every(Boolean), `${id}: ${g} has its empty and active forms`);
            for (const z of [16, 24]) {
                const v = forms.map(f => z <= H.rule.smallAt && f.s ? f.s : f);
                // two forms differ in their outline, or one adds a solid shape that is not its outline filled
                const differ = (x, y) => x.d !== y.d || x.fill !== y.fill && [x, y].some(f => f.fill && !f.d.includes(f.fill));
                a.ok(differ(v[0], v[1]) && differ(v[1], v[2]) && differ(v[0], v[2]), `${id}: ${g}'s three forms differ in shape at ${z} px`);
            }
        }
        // a gauge fills: battery and every drive or gauge it names has a level
        for (const k of ["battery", "cpu", "memory", "temp", "disk"]) {
            const g = slots.find(s => s[0] === k)[1];
            a.ok(S.drawings[g].level, `${id}.${k}: ${g} has a level to fill`);
        }
    }
}
// the pixel family (PixelLooks.js): Pocket's rule and every mark it draws by hand, unchanged; its own props are sprites on
// Pocket's grids (whole cells, an 8 cell sprite for 16 px); each slot of the bar its own drawing; nothing from Props.js
const cellsOk = (d, unit) => /^[\d\sMHVZ]+$/.test(d) && d.match(/\d+/g).every(v => v % unit === 0);
for (const [set, S] of Object.entries(PL.sets)) {
    a.ok(S.rule === Pixel.rule && G.ruleOf(set) === Pixel.rule, `${set}: Pocket's rule`);
    for (const [n, d] of Object.entries(Pixel.drawings)) if (!/^prop_/.test(n) && !/^(memory|memory_alt|hard_drive)$/.test(n))
        for (const z of [16, 24]) a.strictEqual(G.at(set, n, z), G.at("handheld", n, z), `${set} ${n}: Pocket's mark`);
    for (const n of Object.keys(Sk.skeletons)) if (!Pixel.drawings[n]) a.deepStrictEqual(G.at(set, n, 24), G.at("handheld", n, 24), `${set} ${n}: the skeleton in Pocket's pen`);
    for (const [n, d] of Object.entries(S.drawings)) {
        a.ok(cellsOk(d.fill, 2) && (!d.level || cellsOk(d.level, 2)), `${set} ${n}: 12 cell sprite`);
        a.ok(d.s && cellsOk(d.s.fill, 3) && (!d.s.level || cellsOk(d.s.level, 3)), `${set} ${n}: 8 cell sprite`);
        a.ok(G.at(set, n, 16) === d.s && G.at(set, n, 24) === d, `${set} ${n}: small variant`);
        // a sprite in colours: its layers on the same cells, each a colour; the one-colour form is drawn from the same rows
        a.strictEqual(!!d.paint, !!d.s.paint, `${set} ${n}: both sizes in colour or neither`);
        if (!d.paint) a.deepStrictEqual(G.paintLayers(n, set), [], `${set} ${n}: no paint`);
        for (const [v, z, u] of d.paint ? [[d, 24, 2], [d.s, 16, 3]] : []) {
            const ls = G.paintLayers(n, set, z);
            a.strictEqual(ls.length, v.paint.length, `${set} ${n}: a layer a colour at ${z}`);
            for (const l of ls) a.ok(cellsOk(G.layer(l.name).body, u) && /^#[0-9a-f]{6}$/.test(l.color) && G.layer(l.name).pixel === Pixel.rule, `${set} ${n}: layer ${l.name}`);
            a.ok(ls.some(l => l.edge), `${set} ${n}: a layer keeps its contrast on the bar`);
        }
    }
    a.ok(!G.has(set, "app_terminal") && !G.has(set, "prop_donut") && !G.has(set, "prop_console"), `${set}: draws only its own`);
    for (const [id, p] of Object.entries(T.props)) {
        if (T.worldOf(id).glyphs !== set) continue;
        const slots = [...SLOTS.map(k => [k, p[k] ?? { cpu: "prop_chip", memory: "prop_ram", temp: "prop_flame", disk: "prop_drive" }[k]]), ["money", p.money[2]]];
        for (const [k, g] of [...slots, ...(p.pip ?? []).map(g => ["pip", g])]) a.ok(g && S.drawings[g], `${id}.${k}: ${g} not in ${set}`);
        const names = slots.map(s => s[1]), fills = names.map(g => S.drawings[g].fill);
        a.strictEqual(new Set(fills).size, names.length, `${id}: two slots share a drawing (${names.join(", ")})`);
    }
}
// the nib family (NibLooks.js): Great hall's rule and marks, unchanged; its props the Props.js drawings, inked by the nib
// where drawn in the ink and in their own colours where painted
for (const [set, S] of Object.entries(NL.sets)) {
    a.ok(S.rule === Nib.rule && G.ruleOf(set) === Nib.rule, `${set}: Great hall's rule`);
    for (const n of Object.keys(Nib.drawings)) if (!/^(prop|app)_/.test(n) && !/^(memory|memory_alt|hard_drive)$/.test(n))
        for (const z of [16, 24]) a.strictEqual(G.at(set, n, z), G.at("nib", n, z), `${set} ${n}: Great hall's mark`);
    for (const n of Object.keys(Sk.skeletons)) if (!Nib.drawings[n]) a.deepStrictEqual(G.at(set, n, 24), G.at("nib", n, 24), `${set} ${n}: the skeleton in the nib`);
    for (const [n, d] of Object.entries(S.drawings)) if (/^prop_/.test(n)) {
        a.ok(P[n] && pathOk(d.d) && pathOk(d.level) && d.paint === true, `${set} ${n}: the Props.js drawing, inked`);
        a.ok(G.paintLayers(n, set).length >= 2 && G.paintLayers(n, set) === G.paintLayers(n), `${set} ${n}: its own colours`);
    }
    a.ok(!G.has(set, "app_terminal") && !G.has(set, "prop_wand"), `${set}: draws only its own`);
    for (const [id, p] of Object.entries(T.props)) {
        if (T.worldOf(id).glyphs !== set) continue;
        const slots = [...SLOTS.map(k => [k, p[k] ?? { cpu: "prop_chip", memory: "prop_ram", temp: "prop_flame", disk: "prop_drive" }[k]]), ["money", p.money[2]], ...(p.pip ?? []).map(g => ["pip", g])];
        for (const [k, g] of slots) a.ok(g && S.drawings[g], `${id}.${k}: ${g} not in ${set}`);
    }
}
// the painted families (PaintLooks.js): the house's marks, unchanged; its props the Props.js drawings, in the house pen
// where drawn in the ink and in their own colours where painted, every slot a drawing of its own
for (const [set, S] of Object.entries(IL.sets)) {
    a.strictEqual(S.rule.engine, "house", `${set}: the house pen`);
    for (const n of ["wifi", "settings", "pets", "calendar_month", "bluetooth"]) for (const z of [16, 24])
        a.deepStrictEqual(G.at(set, n, z), G.at("sprinkle", n, z), `${set} ${n}: the house's mark`);
    for (const [n, d] of Object.entries(S.drawings)) {
        a.ok(P[n] && pathOk(d.d) && pathOk(d.level) && d.paint === true, `${set} ${n}: the Props.js drawing, in the house pen`);
        a.ok(G.paintLayers(n, set).length >= 2 && G.paintLayers(n, set) === G.paintLayers(n), `${set} ${n}: its own colours`);
    }
    for (const [id, p] of Object.entries(T.props)) {
        if (T.worldOf(id).glyphs !== set) continue;
        const slots = [...SLOTS.map(k => [k, p[k] ?? { cpu: "prop_chip", memory: "prop_ram", temp: "prop_flame", disk: "prop_drive" }[k]]), ["money", p.money[2]], ...(p.pip ?? []).map(g => ["pip", g])];
        for (const [k, g] of slots) a.ok(g && S.drawings[g], `${id}.${k}: ${g} not in ${set}`);
        const own = slots.filter(([k]) => !["cpu", "memory", "temp", "disk"].includes(k)).map(s => s[1]);
        a.strictEqual(new Set(own).size, own.length, `${id}: two slots share a drawing (${own.join(", ")})`);
    }
}
for (const k of G.drawnKinds) a.ok(G.has("any", "app_" + k), `app_${k} tile missing`);
a.ok(!G.has("", "prop_donut"), "the house look draws no props");
a.strictEqual(G.ruleOf("props"), null, "a Props.js set is no house-family set");
a.strictEqual(G.shape("any", "wifi"), null, "Material names stay Material Symbols in the looks without a hand of their own");
// the skeletons: every primitive traced in every pen; the house pen rounds, the circuit pen snaps to whole pixels
for (const n of Object.keys(Sk.skeletons))
    for (const p of ["house", "nib", "circuit", "handheld"]) {
        const d = Sk.pen(p, n, 24, 18, sets[p] && sets[p].rule);
        a.ok(d && !/NaN|undefined/.test(JSON.stringify(d)) && (d.d || d.fill || d.gilt), `skeleton ${n} in ${p}`);
        for (const k of ["d", "faint", "fill", "gilt"]) a.ok(!d[k] || pathOk(d[k]), `skeleton ${n} in ${p}: ${k} on the grid`);
    }
const C = new Function(strip(path.join(dir, "Circuit.js")) + "; return { snap, width };")();
a.strictEqual(C.width(16), 2, "never under 2 px: 1 px read weak at 16"); a.strictEqual(C.width(24), 2); a.strictEqual(C.width(48), 3);
a.strictEqual(C.snap("M3 3H21V21", 48), "M6.5 6.5H42.5V42.5", "odd width on pixel centres");
a.strictEqual(C.snap("M3 3H21V21", 16), "M2 2H14V14", "even width on pixel edges at 16");
a.strictEqual(C.snap("M3 3L9 9", 24), "M3 3L9 9", "even width on pixel edges");

for (const [id, l] of Object.entries(B.logos)) {
    a.ok(Array.isArray(l) && l.length, `${id}: layers`);
    for (const [d, c] of l) a.ok(pathOk(d) && hex.test(c), `${id}: layer`);
}
for (const [n, id] of [["firefox", "firefox"], ["Firefox", "firefox"], ["com.anthropic.Claude", "claude-desktop"], ["code", "vscode"], ["brave-browser", "com.brave.Browser"]])
    if (B.logos[id]) a.strictEqual(B.of(n), B.logos[id], n);
a.strictEqual(B.of("kitty"), null);

// the house look's own drawings (House.js): on the grid, a simpler one at small sizes, the stroke from one rule
for (const [n, d] of Object.entries(H.drawings))
    for (const v of [d, d.s].filter(Boolean)) {
        a.ok(pathOk(v.d), `house ${n}: outline`);
        for (const k of ["fill", "faint"]) a.ok(!v[k] || pathOk(v[k]), `house ${n}: ${k}`);
    }
a.strictEqual(H.at("travel_explore", 16), H.drawings.travel_explore.s, "small variant at 16 px");
a.strictEqual(H.at("travel_explore", 24), H.drawings.travel_explore, "full drawing at 24 px");
a.strictEqual(H.stroke(24), H.rule.stroke);
a.strictEqual(H.stroke(16), H.rule.small * 24 / 16, "1.5 real px at 16");
for (const n of H.pen) a.ok(Sk.has(n) && !H.drawings[n], `house pen ${n}: a skeleton the house doesn't draw itself`);
a.ok(H.of("takeout_dining") === null && H.of(H.swap.takeout_dining), "a swap names a drawing or a Material glyph");
// the house's brand drawings: colour layers, found by any of the app's names, only in the house
for (const [id, l] of Object.entries(B.house))
    for (const [d, c] of l) a.ok(pathOk(d) && hex.test(c), `house logo ${id}`);
a.strictEqual(B.of("Firefox", true), B.house.firefox);
a.strictEqual(B.of("firefox"), B.logos.firefox, "other looks keep their logo");
a.strictEqual(B.of("nix-shelf"), null);

const kinds = G.apps.map(x => x[0]);
a.deepStrictEqual(kinds, ["terminal", "browser", "files", "editor", "music", "chat", "settings"]);
const cases = { kitty: "terminal", ghostty: "terminal", firefox: "browser", "google-chrome": "browser", "org.gnome.Nautilus": "files",
    code: "editor", spotify: "music", vesktop: "chat", "org.gnome.Settings": "settings", "claude-desktop": "", mpv: "" };
for (const [id, k] of Object.entries(cases)) a.strictEqual(G.appKind(id), k, id);
console.log(`glyph tests passed: ${Object.keys(P).length} drawings, ${Object.keys(B.logos).length} logos`);

// a gauge fills what it holds from the foot (PropFill, Glyphs.span): in every look, each gauge's filled share of that
// part rises with the level and is small at 5 % (a bowl high in its box once showed full at 15 %)
{
    const inside = (subs, x, y) => { let n = false; for (const sp of subs) for (let i = 0, j = sp.length - 1; i < sp.length; j = i++) {
        const [xi, yi] = sp[i], [xj, yj] = sp[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) n = !n; } return n; };
    // what is drawn: the inside and a 2 px stroke along every path (outline, trails, pins), sampled on a half-unit grid
    const near = (subs, x, y) => subs.some(sp => sp.some((q, i) => { if (!i) return false; const [ax, ay] = sp[i - 1], dx = q[0] - ax, dy = q[1] - ay;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + dx * t - x, ay + dy * t - y) < 1; }));
    const share = (subs, cut) => { let all = 0, low = 0; for (let y = 0.25; y < 24; y += 0.5) for (let x = 0.25; x < 24; x += 0.5)
        if (inside(subs, x, y) || near(subs, x, y)) { all++; if (y > cut) low++; } return all ? low / all : 0; };
    let n = 0;
    for (const [id, p] of Object.entries(T.props)) {
        const set = T.worldOf(id).glyphs;
        for (const k of ["battery", "cpu", "memory", "temp", "disk"]) {
            const g = p[k] ?? { battery: null, cpu: "prop_chip", memory: "prop_ram", temp: "prop_flame", disk: "prop_drive" }[k];
            if (!g) continue;
            const pen = G.of(set, g)?.paint === true ? "props" : set, sp = G.span(pen, g, 26), subs = G.points(G.holds(pen, g, 26));
            const shares = [0.05, 0.15, 0.5, 0.95].map(l => share(subs, sp.bottom - (sp.bottom - sp.top) * l));
            a.ok(shares.every((v, i) => !i || v > shares[i - 1]), `${id}.${k} ${g}: the fill does not rise with the level (${shares.map(v => v.toFixed(2))})`);
            a.ok(shares[0] < 0.2, `${id}.${k} ${g}: ${(shares[0] * 100).toFixed(0)} % filled at 5 %`);
            // no accent above the fill line from the glint: it is lit only where it reaches below the line (Glyphs.lit), so
            // a glint lit at 5 % stays lit at 15 % (the goblet's showed gold at 5 % and grey at 15 %)
            const d = G.own(pen) ? G.at(pen, g, 26) : null, low = q => Math.max(-1, ...G.points(q).flat().map(p => p[1]));
            const lits = [0.05, 0.15, 0.5, 0.95].map(l => {
                const r = G.lit(pen, g, 26, l);
                a.ok(!r.gilt || low(d.gilt) > r.cut, `${id}.${k} ${g}: glint lit wholly above the fill line at ${l * 100} %`);
                return r.gilt;
            });
            a.ok(lits.every((v, i) => !i || !lits[i - 1] || v), `${id}.${k} ${g}: glint lit at a level but not at a higher one (${lits})`);
            if (g === "prop_goblet") a.deepStrictEqual(lits.slice(0, 2), [false, false], "the goblet's glint stays grey at 5 and 15 %");
            n++;
        }
    }
    console.log(`gauges fill from the foot: ${n} gauges, 5/15/50/95 %`);
}

