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

// a look's surface tile (crema/theme/textures/<texture>-latte|espresso.svg, Texture.qml) as Surface.kt draws it: its size
// and one layer per shape, rect and circle as path data, the colour #aarrggbb with its opacity, stroke its width (0: filled)
const tile = (id, mode) => {
    const svg = fs.readFileSync(path.join(crema, `theme/textures/${id}-${mode}.svg`), "utf8");
    const attr = (s, k) => new RegExp(`\\s${k}="([^"]*)"`).exec(s)?.[1];
    const layers = [...svg.matchAll(/<(path|rect|circle)\b([^>]*)\/?>/g)].map(([, kind, s]) => {
        const n = k => +(attr(s, k) ?? 0);
        const d = kind === "path" ? attr(s, "d") : kind === "rect" ? `M${n("x")} ${n("y")}h${attr(s, "width")}v${attr(s, "height")}h-${attr(s, "width")}Z`
            : `M${n("cx") - n("r")} ${n("cy")}a${n("r")} ${n("r")} 0 1 0 ${2 * n("r")} 0a${n("r")} ${n("r")} 0 1 0 ${-2 * n("r")} 0Z`;
        const stroke = attr(s, "stroke"), paint = stroke ?? attr(s, "fill") ?? "#000000";
        const alpha = +(attr(s, stroke ? "stroke-opacity" : "fill-opacity") ?? 1);
        return { d, color: "#" + Math.round(alpha * 255).toString(16).padStart(2, "0") + paint.slice(1), stroke: stroke ? +(attr(s, "stroke-width") ?? 1) : 0, evenOdd: attr(s, "fill-rule") === "evenodd" };
    });
    return { w: +attr(svg, "width"), h: +attr(svg, "height"), layers };
};
const tokens = w => ({ round: w.round, border: w.border, bevel: !!w.bevel, display: w.display, ui: w.ui, caps: !!w.caps,
    track: w.track ?? 0, signature: w.signature ?? "", props: w.props ?? null, words: w.words ?? null, sound: w.sound ?? "",
    trim: w.trim ?? "", outline: w.outline ?? "", button: w.button ?? "", slider: w.slider ?? "", switch: w.switch ?? "", sign: w.sign ?? "", text: w.text ?? 1, figures: w.figures ?? "", displayFrom: w.displayFrom ?? 0, second: w.second ?? [], texture: w.texture ? { latte: tile(w.texture, "latte"), espresso: tile(w.texture, "espresso") } : null });
// a look without a colour of its own takes the house's, as Theme.qml's pick does
const looks = [{ id: "", name: "House roast", latte: house.latte, espresso: house.espresso, world: tokens(T.worldOf("")) }]
    .concat(T.list.map(t => ({ id: t.id, name: t.name, about: t.about ?? "", aboutDe: t.aboutDe ?? "", price: t.price ?? 0, latte: { ...house.latte, ...t.latte }, espresso: { ...house.espresso, ...t.espresso }, world: tokens(T.worldOf(t.id)) })));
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
const bridge = new Function(bundle + "; return { catLook, catRest, catAsleep, catWake, M };")();
fs.writeFileSync(path.join(__dirname, "../app/src/main/assets/cat-default.json"),
    JSON.stringify({ look: JSON.parse(bridge.catLook("house", false)), rest: JSON.parse(bridge.catRest()),
        // the cat on the moving wallpaper runs without the sandbox: how the house cat sleeps, and the moves it has there (none brings a prop)
        asleep: JSON.parse(bridge.catAsleep(bridge.catLook("house", false))), wake: JSON.parse(bridge.catWake()),
        live: ["deep sigh", "big yawn", "washes behind an ear", "stretch", "licks a paw"].map(n => { const m = bridge.M.moves.find(m => m.n === n); return { n, lies: !!m.lies, s: m.s }; }) }));
// fixtures for the Kotlin copy of the per-frame geometry (CatGeometry.kt), checked by its unit test
const fx = require("./geometry.js")(bundle);
fs.mkdirSync(path.join(__dirname, "../app/src/test/resources"), { recursive: true });
fs.writeFileSync(path.join(__dirname, "../app/src/test/resources/geometry.json"), JSON.stringify(fx));
// the shell's sounds (crema/assets/sounds, synthesised by crema/dev/make-sounds.py) as Ogg Vorbis, a tenth of the WAVs' size;
// only what changed is encoded again, sounds the shell dropped go. Each one's length and start go to SoundFilesTest
const soundsIn = path.join(crema, "assets/sounds"), soundsOut = path.join(__dirname, "../app/src/main/assets/sounds"), soundFacts = {};
(function sync(rel) {
    const a = path.join(soundsIn, rel), b = path.join(soundsOut, rel), oggOf = n => n.replace(/\.wav$/, ".ogg");
    fs.mkdirSync(b, { recursive: true });
    const from = fs.readdirSync(a, { withFileTypes: true }), keep = new Set(from.map(e => oggOf(e.name)));
    for (const n of fs.readdirSync(b)) if (!keep.has(n)) fs.rmSync(path.join(b, n), { recursive: true });
    for (const e of from) {
        if (e.isDirectory()) { sync(path.join(rel, e.name)); continue; }
        const wav = path.join(a, e.name), ogg = path.join(b, oggOf(e.name)), raw = fs.readFileSync(wav);
        const pcm = new Int16Array(raw.buffer.slice(raw.byteOffset + 44, raw.byteOffset + raw.length)); // make-sounds.py: a 44-byte header, mono, 16 bit
        const whole = pcm.reduce((m, v) => m + v * v, 0); // it starts where a hundredth of its energy has passed
        let sum = 0;
        soundFacts[path.join(rel, oggOf(e.name))] = { frames: pcm.length, start: pcm.findIndex(v => (sum += v * v) >= whole / 100) };
        if (!fs.existsSync(ogg) || fs.statSync(ogg).mtimeMs < fs.statSync(wav).mtimeMs)
            execFileSync("ffmpeg", ["-v", "error", "-y", "-i", wav, "-c:a", "libvorbis", "-q:a", "5", "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:a", "+bitexact", ogg],
                { env: Object.assign({}, process.env, { LD_LIBRARY_PATH: "" }) });
    }
})("");
fs.writeFileSync(path.join(__dirname, "../app/src/androidTest/assets/sounds.json"), JSON.stringify(soundFacts));
// the tins, seals, sparks and medals (crema/components/TinArt.js), drawn once at the phone's sizes; only when a drawing changed
const tinsOut = path.join(__dirname, "../app/src/main/assets/tins"), tinsFrom = [__filename, path.join(crema, "components/TinArt.js"), path.join(crema, "modules/bar/Skins.js"), path.join(crema, "services/Gifts.js")];
const tinsJson = path.join(tinsOut, "tins.json");
if (!fs.existsSync(tinsJson) || tinsFrom.some(f => fs.statSync(f).mtimeMs > fs.statSync(tinsJson).mtimeMs)) {
    const { execFileSync } = require("child_process");
    const A = new Function(strip("components/TinArt.js") + "; return { tin, seal, medal, spark, rimOf, drop, tins, parcel, pin };")();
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
    // the loyalty card's enamel pins, earned and still to earn (CalendarPage.qml's back)
    for (const id of ["poured", "regular", "rollback"]) { draw("pin-" + id, A.pin(id, true), 160); draw("pin-" + id + "-blank", A.pin(id, false), 160); }
    for (let g = 0; g < 5; g++) { draw("medal-" + g, A.medal(g, true), 160); draw("medal-" + g + "-blank", A.medal(g, false), 160); }
    // the cat's gift in each of its colours (Gifts.js), box and lid apart; the ribbon as Parcel.qml picks it
    const light = h => { const v = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)); return (Math.max(...v) + Math.min(...v)) / 510; };
    for (const [, c] of new Function(strip("services/Gifts.js") + "; return colours;")())
        for (const part of ["box", "lid"]) draw("gift-" + c.slice(1) + "-" + part, A.parcel(c, light(c) > 0.6 ? "#b5562f" : "#f6efe4", part), 200);
    fs.writeFileSync(tinsJson, JSON.stringify(Object.fromEntries(kinds.map(k => [k, { rim: A.rimOf(k), drop: A.drop(k) }]))));
}
// the bar's workspace markers, for the phone's page indicator (crema/modules/bar/Workspaces.qml, PropPip.qml,
// BlockPiece.qml, components/CoffeeIcon.qml): taken from those files and Glyphs.paintLayers, not drawn again
const coffee = fs.readFileSync(path.join(crema, "components/CoffeeIcon.qml"), "utf8");
const pathOf = n => { const m = new RegExp(n + ": \\{\\s*body: \"([^\"]+)\",\\s*line: \"([^\"]+)\"").exec(coffee); return { body: m[1], line: m[2] }; };
const blocks = fs.readFileSync(path.join(crema, "modules/bar/BlockPiece.qml"), "utf8");
const cells = JSON.parse(/readonly property var cells: (\[[\s\S]*?\])\[kind % 7\]/.exec(blocks)[1].replace(/\s+/g, ""));
const G = new Function("var P = (function () {" + strip("theme/glyphs/Props.js") + "; return { drawings: drawings }; })(); var HouseLooks = { sets: {} }, PaintLooks = { sets: {} }, NibLooks = (function () { var Nib = { rule: {}, drawings: {} };" + strip("theme/glyphs/NibLooks.js") + "; return { sets: sets }; })(), PixelLooks = (function () { var Pixel = (function () {" + strip("theme/glyphs/Pixel.js") + "; return { rule, drawings, bits, runs }; })();" + strip("theme/glyphs/PixelLooks.js") + "; return { sets: sets }; })();" /* paintLayers looks at no set of its own */ + strip("theme/glyphs/Glyphs.js") + "; return { paintLayers, layer, has };")();
const T2 = new Function(strip("theme/Themes.js") + "; return { props, worldOf };")();
const pens = require("./pens.js"); // every look's own icon pen for Pens.kt: assets/pens.json
const painted = (name, set) => G.paintLayers(name, set).map(l => { const g = G.layer(l.name); return { d: g.body, color: l.color, stroke: !!g.stroke, edge: !!l.edge }; });
for (const l of looks) {
    const w = T2.worldOf(l.id), pr = T2.props[l.id];
    // a shaped look's pip is drawn, not a prop (ShapePip.qml; Shaped.kt)
    l.world.pip = w.pip === "piece" || ["route", "fin", "label", "keys", "window", "leaf", "seeds", "cap", "rooms", "heart", "splash", "blossom", "cube", "print", "porthole", "dish", "lump", "berry", "tower", "cobble", "button", "pod", "wagon", "crate", "sundown", "cannon", "moth", "riddle", "maple", "galleon", "pinion", "facetgem", "haunch", "prybar", "raincoat", "knot", "handset", "pickaxe", "cravat", "lash", "heattower", "glowfruit", "ashsword", "skystone", "planttray", "longhall", "lanebowl", "hallbike", "longloaf", "dumpling", "ironbars", "spacebook", "casefile", "tubestop", "fencebrush", "fries", "onyx", "polydice", "hightower", "stormlantern", "grilledhelm", "leatherball", "knightpiece", "hextree", "ventblock", "flatcap", "standsword", "cardsuits", "twinswords", "loungechair", "bandedponcho", "stormrod", "teabrush", "bergamot", "berryflower", "sprig", "coffeetwig", "brimhat", "vaultwheel", "campervan", "badge", "windsock"].includes(w.pip) ? w.pip : pr?.pip?.length ? "prop" : "bean";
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
