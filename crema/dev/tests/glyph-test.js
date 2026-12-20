// Pixel icon sets (theme/glyphs): every glyph well formed, the app tiles and café drawings present,
// appKind sorting app ids, and a list of the Material names the shell uses that a set still lacks
// (those fall back to the Material glyph, pixelated). node dev/tests/glyph-test.js [-v]
const fs = require("fs"), path = require("path"), a = require("assert");
const root = path.join(__dirname, "../.."), dir = path.join(root, "theme/glyphs");
const strip = f => fs.readFileSync(f, "utf8").replace(/^\.(pragma|import).*$/gm, "");
const sets = {};
for (const m of fs.readFileSync(path.join(dir, "Glyphs.js"), "utf8").matchAll(/^\.import "(\w+)\.js" as (\w+)/gm))
    sets[m[1]] = new Function(strip(path.join(dir, m[1] + ".js")) + "; return { grid, g };")();
const G = new Function("SETS", strip(path.join(dir, "Glyphs.js")).replace(/^var sets = .*$/m, "var sets = SETS;")
    + "; return { has, shape, appKind, apps };")(sets);
delete sets.paint; // the painted props' one-colour layers (Glyphs.paintLayers): made at run time, not a set to check

// every glyph: only # and ., at most 12 rows, rows of one width, and an SVG written for it
for (const [set, s] of Object.entries(sets)) // blocks, and rain, which Glyphs.js derives from it
    for (const [name, src] of Object.entries(s.g)) {
        const r = src.split(" ");
        a.ok(r.every(x => /^[#.]+$/.test(x)) && r.length <= 12 && r.every(x => x.length === r[0].length), `${set}/${name}`);
        a.ok(fs.existsSync(path.join(dir, set, name + ".svg")), `${set}/${name}.svg missing: run node dev/glyphs.js`);
    }

// the hand-drawn app tiles and the café drawings CoffeeIcon swaps
const kinds = G.apps.map(x => x[0]);
a.deepStrictEqual(kinds, ["terminal", "browser", "files", "editor", "music", "chat", "settings"]);
for (const set of Object.keys(sets)) {
    for (const k of kinds) a.ok(G.has(set, "app_" + k), `${set} lacks app_${k}`);
    for (const c of ["bean", "cup", "cupHot", "cupLid", "togo", "bell", "ticket"]) a.ok(G.has(set, "cafe_" + c), `${set} lacks cafe_${c}`);
}
const cases = { kitty: "terminal", ghostty: "terminal", firefox: "browser", "google-chrome": "browser", "org.gnome.Nautilus": "files",
    code: "editor", spotify: "music", vesktop: "chat", "org.gnome.Settings": "settings", "claude-desktop": "", mpv: "" };
for (const [id, k] of Object.entries(cases)) a.strictEqual(G.appKind(id), k, id);

// the gaps: Material names written as icons in the shell's QML that a set has no drawing for
const used = new Set();
(function walk(d) {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, f.name);
        if (f.isDirectory() && !["dev", "node_modules"].includes(f.name)) walk(p);
        else if (f.name.endsWith(".qml"))
            for (const line of fs.readFileSync(p, "utf8").split("\n"))
                if (/\bicon\b\s*:/.test(line) || /MIcon/.test(line))
                    for (const m of line.matchAll(/"([a-z][a-z0-9_]{2,})"/g)) used.add(m[1]);
    }
})(root);
for (const set of Object.keys(sets)) {
    const gaps = [...used].filter(n => !G.has(set, n)).sort();
    console.log(`${set}: ${used.size - gaps.length} of ${used.size} icon names drawn, ${gaps.length} gaps`);
    if (process.argv.includes("-v")) console.log("  " + gaps.join(" "));
}
console.log("glyph tests passed");
