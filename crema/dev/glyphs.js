// Writes every pixel icon set to theme/glyphs/<set>/<name>.svg and prints rows that are not the set's grid width.
// node dev/glyphs.js [sheet.svg]  -- also a contact sheet of every glyph, for looking at them together
const fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "../theme/glyphs");
function load(file) { // .pragma library JS -> object (the files only assign vars)
    const src = fs.readFileSync(path.join(dir, file), "utf8").replace(/^\.(pragma|import).*$/gm, "");
    return new Function(src + "; return { grid, g };")();
}
const G = (() => {
    const src = fs.readFileSync(path.join(dir, "Glyphs.js"), "utf8").replace(/^\.(pragma|import).*$/gm, "");
    const sets = {};
    for (const m of fs.readFileSync(path.join(dir, "Glyphs.js"), "utf8").matchAll(/^\.import "(\w+)\.js" as (\w+)/gm))
        sets[m[1]] = load(m[1] + ".js");
    return new Function("SETS", src.replace(/^var sets = .*$/m, "var sets = SETS;") + "; return { sets, shape, has };")(sets);
})();
// one glyph's paths as SVG: shaded side, fill, outline stroke
const ink = (sh, c) => (sh.shade ? `<path d="${sh.shade}" fill="${c}" fill-opacity=".4"/>` : "") + (sh.fill ? `<path d="${sh.fill}" fill="${c}"/>` : "")
    + (sh.stroke ? `<path d="${sh.stroke}" fill="none" stroke="${c}" stroke-width="${sh.sw}" stroke-linecap="round" stroke-linejoin="round"/>` : "");
let bad = 0;
const cells = [];
for (const [set, s] of Object.entries(G.sets)) {
    fs.mkdirSync(path.join(dir, set), { recursive: true });
    for (const name of Object.keys(s.g).sort()) {
        const r = s.g[name].split(" ");
        if (r.some(x => !/^[#.]+$/.test(x)) || r.length > 12 || r.some(x => x.length !== r[0].length)) {
            console.log(`bad glyph ${set}/${name}: ${s.g[name]}`); bad++;
        }
        const sh = G.shape(set, name);
        const m = sh.smooth ? 0.5 : 0; // strokes and round ends spill half a cell past the grid
        fs.writeFileSync(path.join(dir, set, name + ".svg"),
            `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-m} ${-m} ${sh.w + 2 * m} ${sh.h + 2 * m}" width="${(sh.w + 2 * m) * 4}" height="${(sh.h + 2 * m) * 4}"${sh.smooth ? "" : ' shape-rendering="crispEdges"'}>${ink(sh, "currentColor")}</svg>\n`);
        cells.push({ set, name, sh });
    }
}
if (process.argv[2]) {
    const only = process.argv[3] ? process.argv[3].split(",") : null, names = process.argv[4] ? process.argv[4].split(",") : null;
    cells.splice(0, cells.length, ...cells.filter(c => (!only || only.includes(c.set)) && (!names || names.includes(c.name))));
    const cols = 12, cw = 110, ch = 70;
    let out = `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cw}" height="${Math.ceil(cells.length / cols) * ch}" ><rect width="100%" height="100%" fill="#eceaf4"/>`;
    cells.forEach((c, i) => {
        const x = (i % cols) * cw, y = Math.floor(i / cols) * ch, k = 4;
        out += `<g transform="translate(${x + (cw - c.sh.w * k) / 2} ${y + 6 + (40 - c.sh.h * k) / 2}) scale(${k})">${ink(c.sh, "#1d1838")}</g>`;
        out += `<text x="${x + cw / 2}" y="${y + 62}" font-size="10" font-family="monospace" text-anchor="middle" fill="#555">${c.name}</text>`;
    });
    fs.writeFileSync(process.argv[2], out + "</svg>");
}
console.log(`${cells.length} glyphs written, ${bad} bad`);
process.exit(bad ? 1 : 0);
