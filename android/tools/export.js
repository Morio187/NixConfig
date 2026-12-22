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
const looks = [{ id: "", name: "House roast", latte: house.latte, espresso: house.espresso, world: tokens(T.worldOf("")) }]
    .concat(T.list.map(t => ({ id: t.id, name: t.name, about: t.about ?? "", price: t.price ?? 0, latte: t.latte, espresso: t.espresso, world: tokens(T.worldOf(t.id)) })));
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
// The cat's moves and skins run on the phone as they are: CatMoves.js and Skins.js, each wrapped in its own scope
// that hands back its top-level names (M and S, as CafeCat.qml sees them), plus the bridge the app calls.
function wrap(file, name) {
    const src = fs.readFileSync(path.join(crema, file), "utf8").replace(/^\.pragma.*$/m, "");
    const names = [...src.matchAll(/^(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]);
    return `var ${name} = (function () {\n${src}\nreturn { ${names.join(", ")} };\n})();\n`;
}
// the café club's rules (services/Club.js, as C) and the sync's merge (crema/sync/merge.js, the laptop's own), as Merge
const bundle = wrap("modules/bar/CatMoves.js", "M") + wrap("modules/bar/Skins.js", "S") + wrap("services/Club.js", "C") + wrap("sync/merge.js", "Merge")
    + fs.readFileSync(path.join(__dirname, "cat-bridge.js"), "utf8");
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
fs.mkdirSync(path.join(__dirname, "../app/src/test/resources"), { recursive: true });
fs.writeFileSync(path.join(__dirname, "../app/src/test/resources/geometry.json"), JSON.stringify(fx, null, 1));
// the shell's sounds (crema/assets/sounds, synthesised by crema/dev/make-sounds.py), copied as generated assets
const soundsIn = path.join(crema, "assets/sounds"), soundsOut = path.join(__dirname, "../app/src/main/assets/sounds");
fs.rmSync(soundsOut, { recursive: true, force: true });
fs.cpSync(soundsIn, soundsOut, { recursive: true });
// the bar's workspace markers, for the phone's page indicator (crema/modules/bar/Workspaces.qml, PropPip.qml,
// BlockPiece.qml, components/CoffeeIcon.qml): taken from those files and Glyphs.paintLayers, not drawn again
const coffee = fs.readFileSync(path.join(crema, "components/CoffeeIcon.qml"), "utf8");
const pathOf = n => { const m = new RegExp(n + ": \\{\\s*body: \"([^\"]+)\",\\s*line: \"([^\"]+)\"").exec(coffee); return { body: m[1], line: m[2] }; };
const blocks = fs.readFileSync(path.join(crema, "modules/bar/BlockPiece.qml"), "utf8");
const cells = JSON.parse(/readonly property var cells: (\[[\s\S]*?\])\[kind % 7\]/.exec(blocks)[1].replace(/\s+/g, ""));
const G = new Function("var P = (function () {" + strip("theme/glyphs/Props.js") + "; return { drawings: drawings }; })();" + strip("theme/glyphs/Glyphs.js") + "; return { paintLayers, layer, has };")();
const T2 = new Function(strip("theme/Themes.js") + "; return { props, worldOf };")();
const painted = name => G.paintLayers(name).map(l => { const g = G.layer(l.name); return { d: g.body, color: l.color, stroke: !!g.stroke, edge: !!l.edge }; });
for (const l of looks) {
    const w = T2.worldOf(l.id), pr = T2.props[l.id];
    l.world.pip = w.pip === "piece" ? "piece" : pr?.pip?.length ? "prop" : "bean";
    l.world.pieces = w.pieces ?? [];
    l.world.pips = l.world.pip === "prop" ? pr.pip.map(painted) : [];
    // page 1 is the counter's place on the bar, left of the workspaces: its cup, or the world's own counter prop
    l.world.counter = pr ? painted(pr.counter ?? pr.emblem) : [];
}
const markers = { bean: pathOf("bean"), cup: pathOf("cup"), cells };
// each look's system colours (seed and Android theme style), from MonetTable's search: tools/monet.json
const monetFile = path.join(__dirname, "monet.json");
if (fs.existsSync(monetFile)) { const monet = JSON.parse(fs.readFileSync(monetFile, "utf8"));
    for (const l of looks) if (monet[l.id]) l.system = { seed: monet[l.id].seed, style: monet[l.id].style }; }
const out = path.join(__dirname, "../app/src/main/assets/looks.json");
fs.writeFileSync(out, JSON.stringify({ source: "crema/theme/Themes.js + Theme.qml", fonts, markers, looks }, null, 1));
const wallCount = require("./walls.js")(looks); // the user's own wallpapers: a local, gitignored asset
console.log(`walls: ${wallCount} looks`);
console.log(`looks.json: ${looks.length} looks, ${looks.filter(l => l.world.words).length} with their own words, ${Object.keys(fonts).length} fonts`);
