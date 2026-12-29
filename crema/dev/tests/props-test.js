// Theme worlds' own objects (Themes.js props) and every drawn shape of the shell outside the café counter: each
// world has an emblem, a tool, a battery and money of its own, every glyph it names exists, and each drawn shape is
// either swapped for a world object, drawn from the world's icon set or restyled by its palette and shape tokens.
// node dev/tests/props-test.js [-v]   (-v prints the table per world)
const fs = require("fs"), path = require("path"), a = require("assert");
const root = path.join(__dirname, "../..");
const strip = f => fs.readFileSync(path.join(root, f), "utf8").replace(/^\.(pragma|import).*$/gm, "");
const T = new Function(strip("theme/Themes.js") + "; return { worlds, props, worldOf };")();
const B = new Function(strip("theme/glyphs/Props.js") + "; return drawings;")();
// a key written twice in Props.js keeps only the later drawing, silently: two looks then share it unseen
{ const keys = [...strip("theme/glyphs/Props.js").matchAll(/^    "([a-z_0-9]+)": /gm)].map(m => m[1]);
  a.deepEqual(keys.filter((k, i) => keys.indexOf(k) !== i), [], "Props.js names a drawing twice"); }
// a look with a set of its own (Glyphs.own) draws its props from that file, every other world from Props.js
const ownSet = f => new Function(strip("theme/glyphs/" + f) + "; return { rule, drawings };")();
const Nib = ownSet("Nib.js"), Circuit = ownSet("Circuit.js"), Pixel = ownSet("Pixel.js"), Console = ownSet("Console.js");
const House = new Function(strip("theme/glyphs/House.js") + "; return { rule, swap, pen, of, at };")();
const HL = new Function("House", strip("theme/glyphs/HouseLooks.js") + "; return { sets };")(House); // the house family
const PL = new Function("Pixel", strip("theme/glyphs/PixelLooks.js") + "; return { sets };")({ ...Pixel, ...new Function(strip("theme/glyphs/Pixel.js") + "; return { bits, runs };")() }); // the pixel family
const NL = new Function("Nib", "P", strip("theme/glyphs/NibLooks.js") + "; return { sets };")(Nib, { drawings: B }); // the nib family
const IL = new Function("House", "P", strip("theme/glyphs/PaintLooks.js") + "; return { sets };")(House, { drawings: B }); // the painted families
const drawn = id => (({ nib: Nib, circuit: Circuit, handheld: Pixel, console: Console })[T.worldOf(id).glyphs] ?? HL.sets[T.worldOf(id).glyphs] ?? PL.sets[T.worldOf(id).glyphs] ?? NL.sets[T.worldOf(id).glyphs] ?? IL.sets[T.worldOf(id).glyphs])?.drawings ?? B;

// Theme.qml's fallbacks for the gauges a world leaves out
const slot = (p, k) => p[k] ?? ({ cpu: "prop_chip", memory: "prop_ram", temp: "prop_flame", disk: "prop_drive" })[k];
const SLOTS = ["emblem", "tool", "battery", "cpu", "memory", "temp", "disk"];
for (const id of Object.keys(T.worlds)) {
    const p = T.props[id];
    a.ok(p, `${id}: no props`);
    for (const k of SLOTS)
        a.ok(drawn(id)[slot(p, k)], `${id}.${k}: no glyph ${slot(p, k)}`);
    a.ok(Array.isArray(p.money) && p.money.length === 3 && p.money[0] && p.money[1], `${id}.money: [one, many, glyph]`);
    a.ok(drawn(id)[p.money[2]], `${id}.money: no glyph ${p.money[2]}`);
    a.strictEqual(T.worldOf(id).props, p, `${id}: worldOf carries its props`);
}
a.strictEqual(T.worldOf("").props, null, "the house look keeps its coffee");
// every icon the bar draws for a world is a drawing of one of its props: no Material stand-in, no café cup
for (const [id, p] of Object.entries(T.props))
    for (const [k, g] of [["emblem", p.emblem], ["tool", p.tool], ["battery", p.battery], ["counter", p.counter], ["tray", p.tray], ["money", p.money[2]], ...(p.pip ?? []).map(g => ["pip", g])])
        a.ok(g && g.startsWith("prop_") && drawn(id)[g], `${id}.${k}: ${g} is not one of the world's own prop drawings`);

// Every drawn shape outside the counter and how a world themes it. prop: swapped for a world object (the file must read
// Theme.prop / world.props); glyph: drawn from the world's icon set; world: drawn in code per world from its tokens
// (Theme.world.*); palette: restyled by the world's colours, corners,
// edges and fonts. A shape that still draws coffee in a world would be "coffee" and fails.
const shapes = {
    "bar cup (launcher button)": ["prop", "modules/bar/Bar.qml"],
    "coffee icons (bean, cup, hot cup, lid, to-go, bell, ticket)": ["prop", "components/CoffeeIcon.qml"],
    "battery and brew mug": ["prop", "components/Mug.qml"],
    "bar pressure gauge (CPU)": ["prop", "modules/bar/Gauge.qml"],
    "Back office gauges (CPU, memory, temp, disk)": ["prop", "modules/control/Gauge.qml"],
    "window pour": ["prop", "modules/pour/Pour.qml"],
    "launcher house-blend bags": ["prop", "modules/launcher/Blend.qml"],
    "launcher doilies": ["prop", "modules/launcher/Case.qml"],
    "power menu cups": ["world", "modules/session/SessionIcon.qml"],
    "latte / espresso switch": ["world", "modules/control/DayNightSwitch.qml"],
    "keyboard layout tag": ["prop", "modules/bar/Bar.qml"],
    "workspace markers": ["prop", "modules/bar/PropPip.qml"],
    "app tiles": ["world", "components/AppFrame.qml"],
    "panel entries and ticket exits": ["world", "modules/notifs/Exits.qml"],
    "Material icons (Wi-Fi, volume, Bluetooth, OSD…)": ["glyph", "components/MIcon.qml"],
    "order tickets": ["palette", "modules/notifs/Ticket.qml"],
    "meters and OSD fills": ["palette", "components/CremaFill.qml"],
    "network streams": ["palette", "modules/bar/PourRate.qml"],
    "window drain": ["palette", "modules/pour/Drain.qml"],
    "battery report glass": ["palette", "modules/control/ChargeGlass.qml"],
    "tray caddy": ["prop", "modules/bar/Tray.qml"],
    "counter game button": ["prop", "modules/bar/Workspaces.qml"],
    "bean jar": ["palette", "modules/club/JarIcon.qml"],
    "specials board": ["palette", "modules/bar/MediaBoard.qml"],
    "lock shutter": ["palette", "components/Shutter.qml"],
};
for (const [name, [how, file]] of Object.entries(shapes)) {
    a.ok(["prop", "glyph", "world", "palette"].includes(how), `${name}: still coffee in a world`);
    a.ok(fs.existsSync(path.join(root, file)), `${name}: ${file} missing`);
    const src = fs.readFileSync(path.join(root, file), "utf8");
    if (how === "prop")
        a.ok(/Theme\.prop\(|world\.props|PropFill|Theme\.world\.props/.test(src), `${name}: ${file} does not read the world's props`);
    if (how === "world")
        a.ok(/Theme\.world\./.test(src), `${name}: ${file} does not read the world's tokens`);
    if (how === "glyph")
        a.ok(/PixelGlyph|Theme\.world\.glyphs|Glyphs\./.test(src), `${name}: ${file} does not draw from the world's icon set`);
}
if (process.argv.includes("-v"))
    for (const id of Object.keys(T.worlds)) {
        const p = T.props[id];
        console.log(`${id}: ${SLOTS.map(k => `${k} ${slot(p, k)}`).join(", ")}, money ${p.money[1]} (${p.money[2]})`);
    }
console.log(`props ok: ${Object.keys(T.worlds).length} worlds, ${Object.keys(shapes).length} drawn shapes`);

// Workspace pips must stand off the bar: the silhouette (the paint's edge layer, inked by PropPip where it would
// fall under 4.5:1) at 3:1 active, and still 2:1 at the inactive 62 % opacity, in every world, latte and espresso.
{
    const G = new Function("P", "Nib", "Circuit", "Pixel", "Console", "House", "HouseLooks", "PixelLooks", "NibLooks", "PaintLooks", strip("theme/glyphs/Glyphs.js") + "; return { paintLayers };")({ drawings: B }, Nib, Circuit, Pixel, Console, House, HL, PL, NL, IL);
    const P = new Function(strip("theme/Themes.js") + "; return byId;")();
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
    const L = c => { const v = c.map(x => x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const cr = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const mix = (a, b, t) => a.map((x, i) => x * t + b[i] * (1 - t));
    // PropPip.standOff: lighter (on a dark bar) or darker in its own hue until 4.5:1, else the ink
    const hsl = ([r, g, b]) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
        if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1));
        const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h / 6, s, l]; };
    const fromHsl = (h, s, l) => { const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h * 6) % 2 - 1)), m = l - c / 2, k = Math.floor(h * 6) % 6;
        const t = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][k]; return t.map(v => v + m); };
    const stand = (c, bar, ink) => { const [h, s, l0] = hsl(c), up = L(bar) < 0.18;
        for (let i = 0, l = l0; i <= 14; i++, l += up ? 0.04 : -0.04) { const t = fromHsl(h, s, Math.max(0, Math.min(1, l))); if (cr(t, bar) >= 4.5) return t; }
        return ink; };
    const low = [];
    for (const [id, p] of Object.entries(T.props))
        for (const mode of ["latte", "espresso"]) {
            const pal = P[id][mode], bar = rgb(pal.surface.length > 7 ? "#" + pal.surface.slice(3) : pal.surface), ink = rgb(pal.ink.length > 7 ? "#" + pal.ink.slice(3) : pal.ink);
            for (const g of p.pip ?? []) {
                const edges = G.paintLayers(g, T.worldOf(id).glyphs).filter(l => l.edge).map(l => rgb(l.color)).map(c => stand(c, bar, ink));
                if (!edges.length) continue;
                const act = Math.min(...edges.map(c => cr(c, bar))), off = Math.min(...edges.map(c => cr(mix(c, bar, 0.62), bar)));
                if (act < 3 || off < 2) low.push(`${id} ${mode} ${g}: active ${act.toFixed(2)}, inactive ${off.toFixed(2)}`);
            }
        }
    a.deepStrictEqual(low, [], "workspace pips that fade into the bar:\n" + low.join("\n"));
}

// every world speaks its own idiom where the café had words of its own (Themes.js words): all keys, six short
// power-menu notes, and none of the café's phrases
{
    const W = new Function(strip("theme/Themes.js") + "; return { words, wordsOf };")();
    const keys = ["lockLead", "lockWord", "unlockLead", "unlockWord", "lightFrom", "darkFrom", "power", "awake", "away", "awakeIcon", "notes"];
    const cafe = /coffee|café|bean|brew|roast|espresso|latte|lid on|kept warm|fresh pot|settle up|lights out|next door|closing time/i;
    for (const id of Object.keys(T.worlds)) {
        const w = W.wordsOf(id); // its own words over the plain world defaults
        a.ok(w, `${id}: no words`);
        for (const k of keys) a.ok(w[k], `${id}.words.${k} missing`);
        a.strictEqual(w.notes.length, 6, `${id}: six power-menu notes`);
        for (const v of [...keys.slice(0, 9).map(k => w[k]), ...w.notes]) {
            a.ok(!cafe.test(v), `${id}: café word in "${v}"`);
            a.ok(v.length <= 20, `${id}: "${v}" too long for its place`);
        }
        a.ok(/^[a-z_]+$/.test(w.awakeIcon), `${id}.awakeIcon: a Material Symbols name`);
    }
}

// every world hangs its own tag on the Alt+Tab rail (modules/rail/Tags.js), never the café's torn ticket
{
    const kinds = ["cartridge", "panel", "card", "scroll", "polaroid", "plank", "tag", "arch"];
    for (const [id, p] of Object.entries(T.props))
        a.ok(kinds.includes(p.rail), `${id}.rail: ${p.rail} is not a rail tag shape (${kinds.join(", ")})`);
}

// app identity: only tools are drawn as a world's own tile; brand apps (browsers, chat, music) keep their own icon in
// the frame, so no two shelf tiles of different apps can come out as the same drawing
{
    const G = new Function("P", "Nib", "Circuit", "Pixel", "Console", "House", "HouseLooks", strip("theme/glyphs/Glyphs.js") + "; return { drawnKinds, apps };")({ drawings: B }, Nib, Circuit, Pixel, Console, House, HL);
    a.deepStrictEqual(G.drawnKinds.filter(k => ["browser", "chat", "music"].includes(k)), [], "brand apps must keep their own icon");
    const src = fs.readFileSync(path.join(root, "components/AppIcon.qml"), "utf8");
    a.ok(/Glyphs\.drawnKinds\.includes\(kind\)/.test(src), "AppIcon draws tiles only for Glyphs.drawnKinds");
}
