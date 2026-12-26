// The looks' own icon pens for the phone (Pens.kt): the house and every set of its own (Glyphs.own: nib, circuit,
// handheld, console, the pixel family's blocks, voxel, maze, rain and the nib family's bubble, leaf, rope, lace), each set's rule (its engine: Pens.kt draws by rule.engine) and every drawing the laptop
// draws in it (its own, then the shared skeletons in its pen, as Glyphs.at and HouseGlyph.qml pick), resolved to final
// path strings. A drawing's `s` is what the laptop draws at rule.smallAt and under, kept only where it differs.
// Circuit paths stay on the 24 grid: Pens.kt snaps them to real pixels at draw time (Circuit.snap).
// Run by export.js, or alone: node android/tools/pens.js
const fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "../../crema/theme/glyphs");
const strip = f => fs.readFileSync(path.join(dir, f), "utf8").replace(/^\.(pragma|import).*$/gm, "");
const own = f => new Function(strip(f) + "; return { rule, drawings };")();
const House = new Function(strip("House.js") + "; return { swap, pen };")();
const phone = ["palette", "wallpaper", "widgets", "pets", "expand_more", "settings", "calendar_month", "receipt_long", "check", "info",
    "tune", "flashlight_on", "vibration", "nfc", "location_on"];
const sets = { house: own("House.js"), nib: own("Nib.js"), circuit: own("Circuit.js"), handheld: own("Pixel.js"), console: own("Console.js") };
// the pixel family (PixelLooks.js): Pocket's marks and each look's own sprites, a set of its own each
const PL = new Function("Pixel", strip("PixelLooks.js") + "; return { sets, marks };")({ ...sets.handheld, ...new Function(strip("Pixel.js") + "; return { bits, runs };")() });
// the nib family (NibLooks.js): Great hall's marks and each look's Props.js props, inked by the nib
const Props = new Function(strip("Props.js") + "; return { drawings };")();
const NL = new Function("Nib", "P", strip("NibLooks.js") + "; return { sets, marks };")(sets.nib, Props);
Object.assign(sets, PL.sets, NL.sets);
// the painted families (PaintLooks.js: island, tech, space, film, mystery and run): the house's marks and each look's Props.js props, in the house pen
const IL = new Function("House", "P", strip("PaintLooks.js") + "; return { sets };")({ rule: sets.house.rule }, Props);
const Sk = new Function(strip("Skeleton.js") + "; return { skeletons, pen };")();
const G = new Function("P", "Nib", "Circuit", "Pixel", "Console", "HouseLooks", "PixelLooks", "NibLooks", "PaintLooks", "Sk", strip("Glyphs.js") + "; return { at };")({ drawings: {} }, sets.nib, sets.circuit, sets.handheld, sets.console, { sets: {} }, PL, NL, { sets: {} }, Sk);
const H = new Function(strip("House.js") + "; return { at };")();

// a set's drawing at a size, as WorldGlyph (Glyphs.at) and HouseGlyph pick it
const at = (set, name, size) => set === "house" ? H.at(name, size) ?? Sk.pen("house", name, size, sets.house.rule.smallAt) : G.at(set, name, size);
const keys = ["d", "fill", "gilt", "faint", "level"];
const flat = g => Object.fromEntries(keys.filter(k => g?.[k]).map(k => [k, g[k]]));

// swap: the Material names the house draws as another of its drawings (House.swap, MIcon.qml's glyph)
const out = { rules: {}, swap: { house: House.swap }, sets: {} };
for (const [set, o] of Object.entries(sets)) {
    const { font, weight, piece, app, ...rule } = o.rule; // the Material font and tile sizes are not the pen's
    out.rules[set] = rule;
    // the house draws only the skeletons it names (House.pen, MIcon.qml's own), and on the phone also the marks of the
    // hold menu and the control centre (the laptop's house panels keep Material Symbols there); a world's set draws every
    // skeleton. PensTest fails when a name in menuIcon or toggleIcon has no drawing in a pen.
    const shared = Object.keys(Sk.skeletons).filter(n => set !== "house" || House.pen.includes(n) || phone.includes(n));
    const names = [...new Set(Object.keys(o.drawings).concat(shared))].sort();
    out.sets[set] = Object.fromEntries(names.map(n => {
        const big = flat(at(set, n, 24)), small = flat(at(set, n, o.rule.smallAt));
        return [n, JSON.stringify(small) === JSON.stringify(big) ? big : { ...big, s: small }];
    }));
}
// the house family's own props (HouseLooks.js: Donut town's donuts, Second breakfast's doors…), in the house pen and by
// the house's rule, as HouseGlyph.qml draws them; only the props: their marks stay the phone's (Pages.kt draws these)
const HL = new Function("House", strip("HouseLooks.js") + "; return { sets };")({ rule: sets.house.rule });
out.props = {};
for (const [set, o] of Object.entries({ ...HL.sets, ...IL.sets })) {
    out.rules[set] = out.rules.house;
    out.props[set] = Object.fromEntries(Object.entries(o.drawings).map(([n, d]) => [n, d.s ? { ...flat(d), s: flat(d.s) } : flat(d)]));
}
// the pixel family's props too, by name, so the page markers draw them as the bar does (Pages.kt: world.props' pip and
// counter); Pens.kt finds them in the set first
for (const [set, o] of Object.entries({ ...PL.sets, ...NL.sets }))
    out.props[set] = Object.fromEntries(Object.keys(o.drawings).filter(n => /^prop_/.test(n)).map(n => [n, out.sets[set][n]]));
// each family's marks stored once: a family set keeps only what differs from its base set ("@base"), names the base's
// drawings it lacks ("@drop"), and its props are only names into it (Pens.parse puts them back together)
const base = Object.fromEntries(Object.keys(PL.sets).map(s => [s, "handheld"]).concat(Object.keys(NL.sets).map(s => [s, "nib"])));
const J = JSON.stringify, stored = { ...out, sets: {}, props: { ...out.props } };
for (const [set, ds] of Object.entries(out.sets)) {
    const b = base[set] && out.sets[base[set]];
    stored.sets[set] = !b ? ds : { "@base": base[set], "@drop": Object.keys(b).filter(n => !(n in ds)),
        ...Object.fromEntries(Object.entries(ds).filter(([n, g]) => J(g) !== J(b[n]))) };
    if (b) stored.props[set] = Object.keys(out.props[set]);
}
const file = path.join(__dirname, "../app/src/main/assets/pens.json"), json = JSON.stringify(stored);
fs.writeFileSync(file, json);
module.exports = { ...out, painted: Object.keys(PL.sets).concat(Object.keys(NL.sets), Object.keys(IL.sets)) }; // export.js: which looks have a pen of their own, whose props keep their colours
console.log(`pens.json: ${Object.entries(out.sets).map(([s, d]) => `${s} ${Object.keys(d).length}`).join(", ")}; props ${Object.entries(out.props).map(([s, d]) => `${s} ${Object.keys(d).length}`).join(", ")}; ${json.length} bytes`);
