// The worlds' own drawings (theme/glyphs/Props.js) and the brand logos (Brands.js): every prop a world names is drawn,
// smooth on the 24 px grid (no point outside it), with its colours; the tool tiles exist; every logo is colour layers;
// appKind sorts app ids, and Brands.of finds a logo by icon name, app id or window class. node dev/tests/glyph-test.js
const fs = require("fs"), path = require("path"), a = require("assert");
const root = path.join(__dirname, "../.."), dir = path.join(root, "theme/glyphs");
const strip = f => fs.readFileSync(f, "utf8").replace(/^\.(pragma|import).*$/gm, "");
const P = new Function(strip(path.join(dir, "Props.js")) + "; return drawings;")();
const B = new Function(strip(path.join(dir, "Brands.js")) + "; return { logos, of };")();
const G = new Function("P", strip(path.join(dir, "Glyphs.js")) + "; return { has, shape, paintLayers, layer, appKind, apps, drawnKinds };")({ drawings: P });
const T = new Function(strip(path.join(root, "theme/Themes.js")) + "; return { worlds, props };")();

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
// every prop a world names, and the gauges' own drawings
const named = new Set(["prop_chip", "prop_ram", "prop_flame", "prop_drive"]);
for (const p of Object.values(T.props))
    for (const v of Object.values(p))
        for (const x of [].concat(v)) if (/^(prop|app)_/.test(x)) named.add(x);
for (const n of named) a.ok(P[n], `${n} is named by a world but not drawn`);
for (const k of G.drawnKinds) a.ok(G.has("any", "app_" + k), `app_${k} tile missing`);
a.ok(!G.has("", "prop_donut"), "the house look draws no props");
a.strictEqual(G.shape("any", "wifi"), null, "Material names stay Material Symbols");

for (const [id, l] of Object.entries(B.logos)) {
    a.ok(Array.isArray(l) && l.length, `${id}: layers`);
    for (const [d, c] of l) a.ok(pathOk(d) && hex.test(c), `${id}: layer`);
}
for (const [n, id] of [["firefox", "firefox"], ["Firefox", "firefox"], ["com.anthropic.Claude", "claude-desktop"], ["code", "vscode"], ["brave-browser", "com.brave.Browser"]])
    if (B.logos[id]) a.strictEqual(B.of(n), B.logos[id], n);
a.strictEqual(B.of("kitty"), null);

const kinds = G.apps.map(x => x[0]);
a.deepStrictEqual(kinds, ["terminal", "browser", "files", "editor", "music", "chat", "settings"]);
const cases = { kitty: "terminal", ghostty: "terminal", firefox: "browser", "google-chrome": "browser", "org.gnome.Nautilus": "files",
    code: "editor", spotify: "music", vesktop: "chat", "org.gnome.Settings": "settings", "claude-desktop": "", mpv: "" };
for (const [id, k] of Object.entries(cases)) a.strictEqual(G.appKind(id), k, id);
console.log(`glyph tests passed: ${Object.keys(P).length} drawings, ${Object.keys(B.logos).length} logos`);
