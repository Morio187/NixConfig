// Exports the laptop shell's look data for the phone: every look (house, café themes, worlds) with its latte and
// espresso palettes, world tokens, words and sound family, into app/src/main/assets/looks.json.
// The laptop's files stay the only source: rerun this (node android/tools/export.js) after changing them.
const fs = require("fs"), path = require("path");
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
    fs.copyFileSync(file, path.join(fontDir, name));
    fonts[fam] = "fonts/" + name;
}
const out = path.join(__dirname, "../app/src/main/assets/looks.json");
fs.writeFileSync(out, JSON.stringify({ source: "crema/theme/Themes.js + Theme.qml", fonts, looks }, null, 1));
console.log(`looks.json: ${looks.length} looks, ${looks.filter(l => l.world.words).length} with their own words, ${Object.keys(fonts).length} fonts`);
