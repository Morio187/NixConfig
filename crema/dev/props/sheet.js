// Renders smooth prop drawings to a contact sheet: per drawing, painted (its own colours) and mono (one ink, outlined
// like the house CoffeeIcon), each at 16, 24 and 96 px, on a light and a dark ground.
// usage: node sheet.js <drawings.json|Props.js> <out.png> [name …]
const fs = require("fs"), path = require("path"), cp = require("child_process"), os = require("os");
const src = process.argv[2], out = process.argv[3], only = process.argv.slice(4);
let d;
if (src.endsWith(".json")) d = JSON.parse(fs.readFileSync(src, "utf8"));
else { const m = {}; new Function("exports", fs.readFileSync(src, "utf8").replace(".pragma library", "") + ";exports.d=drawings;")(m); d = m.d; }
const names = Object.keys(d).filter(n => !only.length || only.includes(n));
function svg(p, mode, ink, ground) {
    const lw = 2;
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96"><rect width="24" height="24" fill="${ground}"/>`;
    if (p.layers) { // a brand: flat colour layers; mono is a one-ink world's tint (AppIcon's MultiEffect colorization),
        // which keeps each layer's lightness, so the inner marks stay
        const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
        const tone = h => { const l = rgb(h).reduce((t, v, i) => t + v * [0.299, 0.587, 0.114][i], 0); // keep the layer's lightness
            const k = rgb(ink), m = (Math.max(...k) + Math.min(...k)) / 2; // the ink's hue and chroma, moved to that lightness
            return "#" + k.map(v => Math.round(255 * Math.max(0, Math.min(1, v - m + l))).toString(16).padStart(2, "0")).join(""); };
        for (const [ld, lc] of p.layers) s += `<path d="${ld}" fill="${mode === "paint" ? lc : tone(lc)}" fill-rule="evenodd"/>`;
    } else if (mode === "paint") {
        s += `<path d="${p.body}" fill="${p.c}" fill-rule="evenodd"/>`;
        for (const [fd, fc] of p.fills || []) s += `<path d="${fd}" fill="${fc}" fill-rule="evenodd"/>`;
        s += `<path d="${p.line || ""}" fill="none" stroke="${p.o}" stroke-width="${lw * 0.75}" stroke-linecap="round" stroke-linejoin="round"/>`;
        s += `<path d="${p.body}" fill="none" stroke="${p.o}" stroke-width="${lw * 0.75}" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else {
        s += `<path d="${p.body}" fill="none" stroke="${ink}" stroke-width="${lw}" stroke-linecap="round" stroke-linejoin="round"/>`;
        s += `<path d="${p.line || ""}" fill="none" stroke="${ink}" stroke-width="${lw}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    return s + "</svg>";
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "props-"));
const env = Object.assign({}, process.env); delete env.LD_LIBRARY_PATH;
const tiles = [];
for (const n of names) {
    const row = [];
    for (const [mode, ink, ground] of [["paint", "", "#f4ede1"], ["paint", "", "#1f1a17"], ["mono", "#2a2622", "#f4ede1"], ["mono", "#efe6d6", "#1f1a17"]]) {
        const f = path.join(tmp, `${n}-${row.length}.svg`);
        fs.writeFileSync(f, svg(d[n], mode, ink, ground));
        for (const px of [16, 24, 96]) {
            const o = f.replace(".svg", `-${px}.png`);
            cp.execFileSync("rsvg-convert", ["-w", px, "-h", px, f, "-o", o], { env });
            row.push(o);
        }
    }
    const r = path.join(tmp, `${n}.png`);
    cp.execFileSync("magick", ["montage", ...row, "-tile", "12x1", "-geometry", "+4+4", "-gravity", "center", "-background", "#888", r], { env });
    cp.execFileSync("magick", [r, "-gravity", "west", "-splice", "170x0", "-pointsize", "15", "-fill", "#000", "-annotate", "+6+0", n, r], { env });
    tiles.push(r);
}
cp.execFileSync("magick", ["montage", ...tiles, "-tile", "1x", "-geometry", "+0+2", "-background", "#666", out], { env });
console.log(out, names.length);
