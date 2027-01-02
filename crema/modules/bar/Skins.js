.pragma library

// The café cat's wardrobe: about 9,200 looks won from tins (Wardrobe.qml, WardrobePage.qml). A look is a set of
// colours, ears, a tail and marks laid on the rig CafeCat.qml draws, plus effects and the moves of its own
// that join the cat's random draw (CatMoves.js `extra`). The further a look is from the house cat, the rarer:
// recolours are common, patterns uncommon, gear rare, other animals epic, animals with tricks legendary,
// and the mythics carry wings, nine tails or glitches. A few weigh far less than the rest of their tier.
// Insanity is one tin in ten million: five per tin and five per weather pool, each with a grand finale.

const tiers = [
    { id: "common", name: "Common", p: 0.52 - 1e-7, c: "#9c8a78", beans: 1 },
    { id: "uncommon", name: "Uncommon", p: 0.26, c: "#6b9a4b", beans: 2 },
    { id: "rare", name: "Rare", p: 0.13, c: "#4b84b6", beans: 5 },
    { id: "epic", name: "Epic", p: 0.065, c: "#9159b8", beans: 15 },
    { id: "legendary", name: "Legendary", p: 0.02, c: "#d49a2a", beans: 40 },
    { id: "mythic", name: "Mythic", p: 0.005, c: "#d64541", beans: 100 },
    { id: "insanity", name: "Insanity", p: 1e-7, c: "#e8308c", beans: 5000 }
];
const tierOf = {};
tiers.forEach((t, i) => { t.rank = i; tierOf[t.id] = t; });
// above them all, and in no tin: one of a kind, given (Miro). Kept out of `tiers`, which is what the tins draw from
const unique = { id: "unique", name: "Unique", p: 0, c: "#3a9e96", beans: 40, rank: tiers.length };
tierOf.unique = unique;
const DRY = 20;      // every DRY tins of a kind without a Legendary or better make one 1% likelier, until it comes
const TIN = 25;      // beans a tin costs
const WEATHERED = 0.25; // share of café tins drawn from the weather outside (Wardrobe.qml)

// ---- colour ----
function rgb(h) {
    h = h.replace("#", "");
    if (h.length === 8)
        h = h.slice(2);
    return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16));
}
function hex(a) {
    return "#" + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
}
const mixed = Object.create(null); // the same palette colours mix thousands of times while the catalogue is built (a Map is slower in Qt's engine)
function mix(a, b, t) {
    const k = a + b + t;
    const m = mixed[k];
    if (m !== undefined)
        return m;
    const x = rgb(a), y = rgb(b);
    return mixed[k] = hex(x.map((v, i) => v + (y[i] - v) * t));
}
const darker = (c, t) => mix(c, "#24160c", t);
const lighter = (c, t) => mix(c, "#fff6ec", t);
// darker in its own hue: a blue, green or pink coat's shadow stays blue, green or pink instead of going brown
const deep = (c, t) => mix(c, hex(rgb(c).map(v => v * 0.3)), t);
// its hue in degrees and its saturation (HSL), for gear that only comes in some colours
function hueSat(c) {
    const v = rgb(c).map(x => x / 255), mx = Math.max(...v), mn = Math.min(...v), d = mx - mn, l = (mx + mn) / 2;
    if (!d)
        return [0, 0];
    const h = mx === v[0] ? ((v[1] - v[2]) / d + 6) % 6 : mx === v[1] ? (v[2] - v[0]) / d + 2 : (v[0] - v[1]) / d + 4;
    return [h * 60, d / (1 - Math.abs(2 * l - 1))];
}
// a laurel is leaves, green, or gilt: a green or a gold colour kept, any other gold; a chain is metal: a gold one kept,
// a grey or a cool one silver, any other gold
const GILT = "#d8a030", LAUREL = "M6.05 3.95Q4.6 3.8 3.3 2.85";
const leafC = c => { const [h, s] = hueSat(c); return s > 0.15 && h >= 30 && h <= 170 ? c : GILT; };
const metalC = c => { const [h, s] = hueSat(c); return s > 0.15 && h >= 30 && h <= 65 ? c : s <= 0.15 || h > 170 && h < 300 ? "#c8ccd4" : "#d8a830"; };
// a worn piece as it reads at 1x: no stroke under 0.3 wide (a hairline is lost at that size); and metal (gold, silver, the
// alloys) one clear lightness step (0.25) from the fur it lies on
const alloys = [["Brass", "#c8a040"], ["Pewter", "#8a8a90"], ["Electrum", "#d8c878"], ["Rose gold", "#d89880"], ["Damascus", "#5a5a64"], ["Titanium", "#a8aab8"], ["Cobalt", "#3a5ab0"],
    ["Orichalcum", "#d0803a"], ["Bismuth", "#a080c0"], ["Gunmetal", "#3e4248"]];
let METALS = null;
function worn(m, fur) {
    METALS = METALS ?? new Set(["#e8b830", "#d8a830", "#d8a030", "#c8ccd4", "#dcdce4", "#b8763a"].concat(alloys.map(a => a[1])));
    const off = c => {
        if (!METALS.has(c))
            return c;
        const l = lum(c), lf = lum(fur);
        if (Math.abs(l - lf) >= 0.25)
            return c;
        // the way it already leans: a gold a little lighter than a tan coat goes paler, not muddy; darker only where paler cannot reach
        return l >= lf && lf + 0.25 <= 0.92 ? mix(c, "#fff6ec", Math.min(0.75, (lf + 0.25 - l) / (0.96 - l))) : mix(c, "#24160c", Math.min(0.6, (l - lf + 0.25) / (l - 0.08)));
    };
    const [h, sat] = hueSat(fur);
    if (m.green && sat > 0.3 && h >= 10 && h <= 45) // a ginger or brown coat: its leaves green, not gilt lost on the fur
        m = Object.assign({}, m, { f: m.green, s: darker(m.green, 0.5) });
    const f = m.f && off(m.f), sc = m.s && off(m.s), w = m.s && m.w && m.w < 0.3 ? 0.3 : m.w;
    return f === m.f && sc === m.s && w === m.w ? m : Object.assign({}, m, m.f ? { f } : {}, m.s ? { s: sc } : {}, m.w ? { w } : {});
}
function lum(c) {
    const [r, g, b] = rgb(c);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

// ---- shapes (the cat's own pixels: body 30 × 16, head 13 × 13) ----
function ell(cx, cy, rx, ry) {
    return `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
}
// mirrored across the head; paths of point pairs only (no H, V or A)
function mx(d) {
    let i = 0;
    return d.replace(/-?\d*\.?\d+/g, n => i++ % 2 ? n : String(+(13 - n).toFixed(2)));
}
const W = "#f6efe4";
// only ~2.5 px of the screen sit above the head (y -2.5 in its pixels): anything worn on it stays below that
const HAT = "M1 4.6H12L9.4 3.4L8.4 0Q7.8 -2 5.6 -2.3Q7 -1 6.6 0.6L4 3.4Z"; // the white of a white chest or muzzle
// the coat's marks: on the body (uv, CatMoves layOut: x 0 at the chest to 20 at the rump, y 0 on the back line to 10 under the belly),
// under the near legs; and on the legs (leg, CatMoves legMarkD: x 0..10 down the upper leg (up) or the lower one, y -5..5 across it)
const coat = o => Object.assign({ uv: true, under: true }, o);
// a rectangle, its corners rounded r
const rrect = (x0, y0, x1, y1, r) => `M${x0 + r} ${y0}H${x1 - r}Q${x1} ${y0} ${x1} ${y0 + r}V${y1 - r}Q${x1} ${y1} ${x1 - r} ${y1}H${x0 + r}Q${x0} ${y1} ${x0} ${y1 - r}V${y0 + r}Q${x0} ${y0} ${x0 + r} ${y0}Z`;
// a lucky cat's still pose (a maneki-neko figurine): sat up facing you, eyes shut in a smile, its near front paw raised
// up by its ear, palm out, to beckon
const BECKON = { sit: 1, eyes: "happy", hy: -1, tailUp: 0.9, tail: -8, paw: 185, pawX: 8.5, pawY: -5, reach: 5, pawO: 1, pads: 1, look: 1 };
const r2 = x => Math.round(x * 100) / 100;
// a stripe down the flank from the back line, tapering: x where it starts, l how far down, w half its width, k how far its end leans back
const stripe = (x, l, w, k) => `M${r2(x - w)} 0Q${r2(x - w * 0.6 + k * 0.5)} ${r2(l * 0.55)} ${r2(x + k)} ${r2(l)}Q${r2(x + w * 0.6 + k * 0.5)} ${r2(l * 0.5)} ${r2(x + w)} 0Z`;
// a band along the back from x0 to x1, h deep: in short steps, as a mark bends only at its points
const spine = (x0, x1, h) => { const xs = Array.from({ length: 11 }, (_, i) => r2(x0 + (x1 - x0) * i / 10)); return `M${xs.map(x => x + " 0").join("L")}L${xs.reverse().map(x => x + " " + r2(h * (0.6 + 0.4 * Math.sin(Math.PI * (x - x0) / (x1 - x0))))).join("L")}Z`; };
const bands = xs => xs.map(x => `M${x} -4.2Q${x + 0.7} 0 ${x} 4.2`).join(""); // round a leg
// in rows along the flank, each [y, first x, how many, size]; f(x, y, r) draws one (a round one is taller in y: the flank's y is squeezed)
const inRows = (rs, f) => rs.map(([y, x0, n, r]) => Array.from({ length: n }, (_, i) => f(r2(x0 + i * 18 / n), r2(y + (i % 3 - 1) * 0.6), r2(r * (1 - 0.18 * (i % 2))))).join("")).join("");
// a mackerel tabby's stripe: as stripe, bowed back b at its middle as a rib runs round the flank
const rib = (x, l, w, k, b) => `M${r2(x - w)} 0C${r2(x - w * 0.8 + b)} ${r2(l * 0.35)} ${r2(x - w * 0.3 + k + b * 0.4)} ${r2(l * 0.75)} ${r2(x + k)} ${r2(l)}C${r2(x + w * 0.3 + k + b * 0.4)} ${r2(l * 0.7)} ${r2(x + w * 0.8 + b)} ${r2(l * 0.3)} ${r2(x + w)} 0Z`;
const STRIPES = stripe(8.6, 6.4, 0.65, 0.4) + stripe(12.2, 5.8, 0.6, 0.6); // a plain coat's two faint stripes
const CHEST = "M0 3.4Q2.4 4 3.4 6.4Q3.9 8.8 3.2 10.5L0 10.5Z";
const chest = f => coat({ f, d: CHEST });
// white from x down a lower leg to the paw, its top edge slanting with the leg; o below 1 for the soft rim just above it
const whiteSock = (x, o, hind) => ({ f: W, o, hind, d: `M${x} -4.6C${r2(x + 1.2)} -1.6 ${r2(x - 0.6)} 1.6 ${r2(x + 0.8)} 4.6L10 4.6L10 -4.6Z` });
const THROAT = "M5.4 11.3Q7.6 12 9.8 10.8Q10.4 12.4 9.8 13.8Q8 14.3 6.4 13.6Q5.6 12.8 5.4 11.3Z"; // in the head's space, from under the chin down the neck
const MUZZLE = ell(5, 9.7, 2.9, 2.1);
// a fox's: its front runs down the skull's own front (Skull in CatMoves.js), so on the long snout the white reaches the edge under the nose
const FOXMUZZLE = "M5 7.6C6.6 7.6 7.9 8.54 7.9 9.7C7.9 10.9 6.7 11.85 5.3 11.95C4 11.9 3 11.3 2.5 10.4C2.15 10 1.875 9.55 1.7 9.05C2.4 8.2 3.6 7.6 5 7.6Z";
// a hood up: its outside round the skull, the ears in two pockets, falling at the nape onto the cloak; the rim (its opening) back up round the face
const HOOD = "M1.3 6.6C1 5 1.4 3.6 2 2.6C1.7 1.4 1.9 0.1 2.4 0C3.2 -0.1 5 1.4 6.2 2C6.9 1.8 7.3 1.8 7.8 1.7C8.8 0.9 10.2 0 10.7 0.2C11.2 0.4 11.2 2 11 3"
    + "C12.2 4.4 12.8 6.4 12.7 8.2C12.6 10 12.2 11.4 11.6 12.4C12.6 13.2 12.4 14 11.6 14.4L9.4 13.4";
const HOODRIM = "C10 12.4 10.4 11.2 10.5 9.6C10.6 7.6 10.3 5.6 9.2 4.4C8.2 3.5 7.2 3.3 6.3 3.4C5 3.5 3.8 3.9 3 4.6C2.3 5.2 1.9 5.9 1.8 6.7";

// a round ear of radius r at x, y with a fringe of points round its rim
function fringe(x, y, r) {
    const n = 13, at = (a, k) => r2(x + Math.cos(a) * r * k) + " " + r2(y + Math.sin(a) * r * k);
    let d = "M" + at(0, 1);
    for (let i = 0; i < n; i++) { // a soft tuft between each two points on the rim
        const a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI;
        d += "Q" + at((a + b) / 2, 1.26) + " " + at(b, 1);
    }
    return d + "Z";
}
// a lion's mane: a ring of n locks round an ellipse, each drawn out k past it and swept back by sweep (radians)
function locks(cx, cy, rx, ry, n, k, sweep) {
    const at = (a, m) => r2(cx + Math.cos(a) * rx * m) + " " + r2(cy + Math.sin(a) * ry * m);
    let d = "M" + at(0, 1);
    for (let i = 0; i < n; i++) {
        const a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI, c = (a + b) / 2;
        d += "Q" + at(c - sweep * Math.sin(c), 1 + k) + " " + at(b, 1);
    }
    return d + "Z";
}
// ears: outer and inner of each, and an extra stroke (tufts); left in the head's pixels, the right mirrored or drawn
// a tuft: the dark tip of the ear drawn up into a point, grown from the ear, not a dash above it
const LOP = "M3 3.4C0.8 3.4 -0.6 6.6 -0.4 10.4C-0.2 12.6 1.4 13 2 11.6C2.4 9.4 2.6 6.4 4.2 4.2Z";
const TUFT = "M1.8 0.75Q1.45 -0.5 1.15 -2.3Q2.1 -0.9 2.75 0.2Z";
const ears = {
    cat: { L: "M2.6 5.2L2.4 0.6L6 3.4Z", Li: "M3.2 4.2L3.1 2L4.9 3.4Z", R: "M7.4 3.2L10.4 0.8L10.6 5Z", Ri: "M8.4 3.2L9.8 2.1L9.9 4Z" },
    fox: { L: "M2.4 5.4L1.4 -1.2L6.2 3.2Z", Li: "M3 4.4L2.3 0.6L5 3.2Z" },
    tuft: { L: "M2.4 5.4L1.6 -0.8L6.2 3.2Z", Li: "M3 4.4L2.4 0.8L5 3.2Z", x: TUFT + mx(TUFT) },
    round: { L: ell(3.2, 3.2, 1.9, 1.9), Li: ell(3.3, 3.3, 1, 1), R: ell(9.8, 3, 1.9, 1.9), Ri: ell(9.7, 3.1, 1, 1) },
    big: { L: ell(2.4, 2.6, 2.6, 2.6), Li: ell(2.5, 2.7, 1.7, 1.7), R: ell(10.6, 2.4, 2.6, 2.6), Ri: ell(10.5, 2.5, 1.7, 1.7) },
    small: { L: ell(2.6, 4, 1.2, 1.1), Li: ell(2.6, 4.1, 0.6, 0.5), R: ell(10.4, 3.8, 1.2, 1.1), Ri: ell(10.4, 3.9, 0.6, 0.5) },
    long: { L: "M2.6 4.6C1.2 1.6 1.2 -2 2.8 -2.2C4.4 -2.4 5.2 0.6 4.8 3.8Z", Li: "M3 3.6C2.4 1.2 2.4 -1.2 3.1 -1.3C3.8 -1.4 4.2 1 4 3.2Z" },
    // a lop's: hung down past the jaw (the near one is drawn again over the cheek, sp.bunny)
    lop: { L: LOP, Li: "M2.6 4.8C1.4 5.8 0.6 8.2 0.6 11C1.2 8.6 1.8 6.4 3 5Z" },
    // a capybara's: small and round, set high at the back of the head
    // a squirrel's: small and upright on the back of the crown, a red's drawn up to a point (squirrel), a grey's round (squirrelR)
    squirrel: { L: "M5.4 4.2L6.3 0.4L8.2 3.5Z", Li: "M5.9 3.8L6.4 1.6L7.6 3.4Z", R: "M8.9 3.6L10.4 0.6L11.1 4.6Z", Ri: "M9.4 3.7L10.3 1.8L10.7 4.2Z" },
    squirrelR: { L: ell(6.8, 3, 1.1, 1.4), Li: ell(6.8, 3.2, 0.55, 0.8), R: ell(10, 3.4, 1, 1.3), Ri: ell(10, 3.6, 0.5, 0.75) },
    capy: { L: ell(8.6, 2.5, 1.2, 1.05), Li: ell(8.6, 2.6, 0.6, 0.5), R: ell(11.2, 2.7, 1.15, 1), Ri: ell(11.2, 2.8, 0.6, 0.5) },
    // a koala's: big and round, a fringe of long fur round the rim
    koala: { L: fringe(2.2, 2.7, 2.8), Li: ell(2.5, 3, 1.75, 1.75), R: fringe(10.8, 2.7, 2.8), Ri: ell(10.5, 3, 1.75, 1.75) },
    // a deer's: broad leaves set out to the sides
    deer: { L: "M3.8 4.9C1.8 4.9 -0.6 3.2 -1.2 1C1.2 0.6 3.8 1.8 4.9 3.8Z", Li: "M3.5 4.3C2 4.1 0.4 3 -0.2 1.7C1.5 1.6 3.2 2.4 4.1 3.7Z" },
    // a bird's crest: two plumes swept back from the crown; a dragon's spined frills; a horse's narrow upright ears
    crest: { L: "M3.8 4.4Q1.6 2.4 1.4 -1.2Q2.6 0.6 3.4 1Q3 -0.4 3.6 -2Q4.6 0.8 5.6 3.4Z", Li: "M3.9 3.4Q2.6 1.8 2.4 0.4Q3.4 1.6 4.4 2.2Q4 1 4.1 -0.4Q4.8 1.4 5 3.1Z",
        R: "M7.8 3.4Q9.4 0.6 12.8 -0.8Q11.4 0.8 11 1.6Q12.2 1.2 13.2 1.6Q11.2 2.6 10 4.2Z", Ri: "M8.6 3.2Q10 1.4 11.6 0.4Q10.6 1.6 10.2 2.4Q11.2 2.2 12 2.4Q10.8 3 9.8 3.6Z" },
    frill: { L: "M3 4.8L0.2 1.2L1.8 2.1L1.4 -0.2L3.2 1.9L3.9 0.6L5.6 3.4Z", Li: "M3 4.2L1.8 2.4L3.3 2.9L4.7 3.5Z" },
    // a robot's: a flat plate, its corners rounded, vent slots let into it
    plate: { L: "M1.5 5.2L1.2 2.1Q1.2 1.4 1.9 1.4H4.3Q5 1.4 5 2.1L5.1 4.6Z", Li: "M1.9 4.3V2.4H2.4V4.3ZM2.85 4.3V2.4H3.35V4.3ZM3.8 4.3V2.4H4.3V4.3Z" },
    // a badger's in profile (CatMoves.js skulls mustelid): one small round ear on the back of the crown, its rim pale (earC) round a dark middle (earIn)
    mustelid: { L: "M0 0", Li: "M0 0", R: ell(10.3, 3.9, 1.15, 1), Ri: ell(10.35, 4.25, 0.8, 0.68) },
    none: { L: "M0 0", Li: "M0 0", R: "M0 0", Ri: "M0 0" }, // a bird's, a fish's, a head under a cloth
    horse: { L: "M3 4.6Q2.2 1.8 3.1 -0.8Q4.7 1.3 5.1 3.8Z", Li: "M3.5 3.9Q3.1 2 3.4 0.5Q4.3 1.8 4.5 3.5Z" },
    // a horse's in profile (CatMoves.js skulls horse): two small upright ears on the poll, the far one just behind
    // a kirin's: small, laid back behind its horns
    kirin: { L: "M10.2 2.8Q11.2 1.4 12.8 1Q12.2 2.4 10.8 3.4Z", Li: "M10.7 2.8Q11.4 1.9 12.2 1.5Q11.8 2.3 11 3Z", R: "M10.8 3.4Q12 2.4 13.4 2.4Q12.6 3.4 11.2 3.9Z", Ri: "M11.3 3.4Q12 2.8 12.8 2.7Q12.2 3.3 11.4 3.6Z" },
    pony: { L: "M8.4 2.4Q8.3 1 8.9 0Q9.8 1 9.8 2.2Z", Li: "M8.8 2.2Q8.8 1.2 9 0.7Q9.4 1.3 9.4 2.1Z", R: "M9.9 2.4Q10.1 1 10.8 0.2Q11.4 1.3 11.1 2.8Z", Ri: "M10.3 2.4Q10.4 1.5 10.8 0.9Q11 1.6 10.8 2.5Z" },
    gills: { L: "M2.4 6C0.6 5.4 -0.6 4.4 -0.8 3.2C0.6 3.6 1.6 4.4 2.6 5.2ZM2.6 4.8C1.4 3.4 0.8 2 1 0.8C2.2 1.8 2.8 3 3.2 4.2ZM3.4 4C3 2.4 3 1 3.6 -0.2C4.4 1 4.4 2.6 4.2 3.8Z", Li: "M0 0" }
};
for (const k in ears)
    if (!ears[k].R)
        Object.assign(ears[k], { R: mx(ears[k].L), Ri: mx(ears[k].Li) });

// ---- the parts of a pattern or a piece of gear: lists of marks { f, s, w, d, o } by where they sit ----
// back: behind the body, swung by the rig's wing; body: on the body; behind: behind the head;
// head: on the face, under the nose and eyes; top: over the eyes (glasses, hats)
const pat = {
    tabby: st => ({ stripes: false, tail: { ring: st },
        body: [coat({ f: st, d: spine(0.6, 20, 1.4) }), coat({ f: st, d: [[2.8, 6, 0.5, -0.6, 0.5], [5.6, 7, 0.55, -0.4, 0.7], [8.4, 7.4, 0.55, -0.1, 0.8], [11.2, 7.2, 0.55, 0.2, 0.8], [14, 6.6, 0.5, 0.5, 0.7], [16.8, 5.6, 0.45, 0.8, 0.5]].map(a => rib(...a)).join("") })],
        leg: [{ s: st, w: 0.6, up: true, hind: true, d: bands([2.6, 5.2, 7.8]) }, { s: st, w: 0.45, hind: true, d: bands([1.8, 4.4, 7]) },
            { s: st, w: 0.35, up: true, hind: false, d: bands([6]) }, { s: st, w: 0.3, hind: false, d: bands([3, 6.4]) }],
        head: [{ s: st, w: 0.6, d: "M5.2 3.4L5.7 4.8M6.5 3L6.5 4.6M7.8 3.4L7.3 4.8M1.8 7.6L3 7.8M11.2 7.6L10 7.8" }] }),
    tuxedo: () => ({ stripes: false, paw: W, sock: W, body: [coat({ f: W, d: "M0 2.6Q2.2 3.4 3.4 5.6Q4.6 7.8 8 8.4Q12 8.8 15 9.4L15.4 10.5L0 10.5Z" })],
        head: [{ f: W, d: THROAT }, { f: W, d: MUZZLE }, { f: W, d: "M5 10L5.4 5.6Q6.2 4.7 7 5.6Z" }] }),
    socks: () => ({ paw: W, sock: W, tail: { tip: W } }),
    point: p => ({ stripes: false, earC: p, legs: [p, p], paw: p, tail: { c: p }, head: [{ f: p, o: 0.85, d: ell(5.2, 9.7, 3, 2.1) }] }),
    calico: (a, b) => ({ stripes: false, tail: { c: a, tip: b },
        body: [coat({ f: a, d: "M4 0C6 -0.1 9.6 -0.1 11.2 0.4C11.8 2.4 11 4.6 9 5.2C7.2 5.8 5 5 4.2 3.4C3.6 2.2 3.6 1 4 0ZM0 1C1.4 0.6 2.6 1.2 2.6 2.8C2.4 4.2 1 4.6 0 4.2Z" }),
            coat({ f: b, d: "M13.6 0.2C15.6 -0.1 18.6 0 20 0.6L20 5.6C18.4 6.6 16 6.4 14.6 5C13.2 3.6 12.8 1.6 13.6 0.2Z" })],
        leg: [{ f: b, up: true, hind: true, d: "M0.4 -3.6C2.4 -5.2 5 -4.4 5.6 -1.6C6 1 4.4 3.2 2.4 3C0.6 2.8 -0.6 -1.4 0.4 -3.6Z" }, { f: a, up: true, hind: false, d: "M1 -2.6C2.6 -3.8 4.6 -2.6 4.4 -0.6C4.2 1.4 2.4 2 1.2 1.2C0.4 0.4 0.2 -1.6 1 -2.6Z" }],
        head: [{ f: a, d: "M6.4 2.8C9 2.4 11.6 4 11.4 7.4C10 8 8.4 7 7.6 5.2Z" }, { f: b, d: ell(3, 4.8, 1.3, 1.1) }] }),
    tortie: p => ({ stripes: false, tail: { ring: p },
        body: [coat({ f: p, d: "M2 0.6C4 0 6.4 0.4 6.8 2.4C7 4.4 5 5.6 3 5C1.4 4.4 1 2 2 0.6ZM8.4 3.6C10 2.8 12.4 3.6 12.2 5.8C11.8 7.6 9.6 8 8.4 6.8C7.6 6 7.6 4.4 8.4 3.6Z"
            + "M11 0C13 -0.1 15 0.2 15.6 1.4C15.4 3 13.4 3.6 11.8 2.8C10.8 2.2 10.6 0.8 11 0ZM15.4 4.4C17.2 3.6 19.6 4.2 20 6.2L20 8.6C18.6 9.4 16.4 9 15.4 7.8C14.6 6.8 14.6 5.2 15.4 4.4Z"
            + "M4.6 7.4C6 6.8 7.4 7.6 7.2 8.8C7 9.8 5.4 10 4.6 9.4C4 8.8 4 7.8 4.6 7.4Z" })],
        leg: [{ f: p, up: true, hind: true, d: "M1 -4C3 -4.6 5 -3 5 -1C4.6 1 2.4 1.6 1 0.6Z" }, { f: p, up: true, hind: false, d: "M4 0C5.6 -1 7.6 0 7.6 2C7 3.6 5 3.8 4.2 2.6Z" }],
        head: [{ f: p, d: "M6.5 2.8C4 2.8 1.8 4.6 1.6 7.4C2.6 8.2 4.4 7.6 5.4 6.4C6.2 5.4 6.6 4 6.5 2.8Z" }] }),
    spots: s => ({ stripes: false, tail: { ring: s },
        body: [coat({ f: s, d: inRows([[2.2, 1.6, 8, 0.55], [4.8, 2.6, 8, 0.6], [7.4, 1.4, 7, 0.5]], (x, y, r) => ell(x, y, r, r * 1.35)) })],
        leg: [{ f: s, up: true, d: ell(2.6, -1.8, 1.4, 0.9) + ell(5.2, 1.6, 1.4, 1) + ell(7.8, -1.2, 1.2, 1.3) }, { f: s, d: ell(2, -1.5, 0.9, 2) + ell(4.6, 1.6, 0.9, 2) + ell(7, -1, 0.8, 2) }],
        head: [{ f: s, d: ell(5.4, 4, 0.4, 0.4) + ell(7.6, 4, 0.4, 0.4) + ell(6.5, 3.4, 0.35, 0.35) + ell(10.6, 7.6, 0.35, 0.35) }] }),
    rosettes: s => ({ stripes: false, tail: { ring: s, w: 3.8 },
        body: [coat({ s: s, w: 0.45, d: inRows([[2.4, 1.8, 7, 0.95], [5.4, 3, 6, 1], [8, 1.6, 6, 0.8]], (x, y, r) => ell(x, y, r, r * 1.35)) }),
            coat({ f: s, d: inRows([[4, 4.2, 4, 0.3], [7, 2.8, 4, 0.28]], (x, y, r) => ell(x, y, r, r * 1.35)) })],
        leg: [{ f: s, up: true, d: ell(2.6, -1.8, 1.3, 0.9) + ell(5.2, 1.6, 1.3, 1) + ell(7.8, -1.2, 1.1, 1.2) }, { f: s, d: ell(2, -1.5, 0.8, 1.8) + ell(4.6, 1.6, 0.8, 1.8) + ell(7, -1, 0.7, 1.8) }],
        head: [{ f: s, d: ell(5.4, 4, 0.4, 0.4) + ell(7.6, 4, 0.4, 0.4) + ell(10.4, 6.4, 0.35, 0.35) }] }),
    tiger: s => ({ stripes: false, tail: { ring: s },
        body: [coat({ f: s, d: [[1.4, 8.6, 0.55, -0.6], [3.6, 9.4, 0.65, -0.4], [5.9, 8, 0.55, -0.2], [8.2, 9.6, 0.7, 0], [10.5, 7.8, 0.55, 0.3], [12.8, 9.4, 0.7, 0.5], [15.1, 8, 0.6, 0.7], [17.4, 9, 0.6, 0.9],
            [7, 3.6, 0.35, 0.2], [11.6, 3.8, 0.35, 0.4], [16.2, 3.4, 0.35, 0.6]].map(a => stripe(...a)).join("") })],
        leg: [{ s: s, w: 0.7, up: true, hind: true, d: bands([2.2, 4.4, 6.6, 8.6]) }, { s: s, w: 0.55, hind: true, d: bands([1.6, 3.8, 6, 8]) },
            { s: s, w: 0.45, up: true, hind: false, d: bands([5.6]) }, { s: s, w: 0.4, hind: false, d: bands([2.6, 6]) }],
        head: [{ f: W, d: MUZZLE }, { s: s, w: 0.6, d: "M5.4 3.4L6 5M7.6 3.2L7.2 5M10.4 5.8L9.2 6.4M10.6 8L9.4 8.2" }] })
};
const gear = {
    beanie: c => ({ top: [{ f: c, d: "M1.6 5.4C1.4 1.2 11.6 1.2 11.4 5.4Z" }, { f: darker(c, 0.25), d: "M1.4 4.6H11.6V5.8H1.4Z" }, { f: W, d: ell(6.5, 1.4, 1.1, 1.1) }] }),
    // garments are drawn on the new body (uv: see CatMoves layOut) and round the neck (top, in the head's space):
    // a scarf wound round the neck under the jaw, knotted on the near side, its two fringed ends hanging from the knot
scarf: c => ({ body: [{ f: c, s: darker(c, 0.45), w: 0.3, uv: true, d: "M1.6 2.2L3.8 2L5.2 8.2L2 8.6Z" }, { s: darker(c, 0.35), w: 0.3, uv: true, d: "M2.9 3L3.6 8" }], top: [{ f: c, s: darker(c, 0.45), w: 0.3, d: "M2 10Q6.5 12.4 11 10Q11.7 11.3 11.3 12.5Q6.5 14.7 1.7 12.5Q1.3 11.3 2 10Z" }, { f: darker(c, 0.22), d: "M1.6 11.7Q6.5 14 11.5 11.7L11.3 12.5Q6.5 14.7 1.7 12.5Z" },
            { s: darker(c, 0.3), w: 0.32, d: "M2.2 11.1Q5 12.5 8.5 12.3" }, { f: lighter(c, 0.1), s: darker(c, 0.45), w: 0.3, d: "M8.5 11.3Q9.6 10.7 10.8 11.2L11 12.8Q9.8 13.5 8.7 13Z" }] }),
    glasses: () => ({ top: [{ s: "#3a271a", w: 0.45, d: ell(4.3, 6.6, 1.55, 1.45) + ell(8.1, 6.6, 1.55, 1.45) + "M5.85 6.5Q6.2 6.2 6.55 6.5M2.75 6.3L1.4 5.5M9.65 6.3L11 5.5" }, { f: "#30ffffff", d: ell(4.3, 6.6, 1.4, 1.3) + ell(8.1, 6.6, 1.4, 1.3) }] }),
    bowtie: c => ({ top: [{ f: c, d: "M3.8 10.8L6.2 11.9L3.8 13ZM8.6 10.8L6.2 11.9L8.6 13Z" }, { f: darker(c, 0.3), d: ell(6.2, 11.9, 0.6, 0.6) }] }),
    flowers: c => ({ top: [{ s: "#6a9a4a", w: 0.6, d: "M2.2 4.8Q6.5 1.6 10.8 4.8" }, { f: c, d: ell(2.8, 4.2, 0.85, 0.85) + ell(6.5, 2.9, 0.85, 0.85) + ell(10.2, 4.2, 0.85, 0.85) },
        { f: W, d: ell(4.6, 3.3, 0.8, 0.8) + ell(8.4, 3.3, 0.8, 0.8) }, { f: "#f2c14e", d: ell(2.8, 4.2, 0.3, 0.3) + ell(6.5, 2.9, 0.3, 0.3) + ell(10.2, 4.2, 0.3, 0.3) + ell(4.6, 3.3, 0.3, 0.3) + ell(8.4, 3.3, 0.3, 0.3) }] }),
    partyhat: c => ({ top: [{ f: c, d: "M4.6 3.6L7.2 -1.4L10 3.4Z" }, { s: W, w: 0.5, d: "M5.6 1.8L8.9 1.2M6.4 0.2L8.1 0" }, { f: "#f2c14e", d: ell(7.2, -1.4, 0.7, 0.7) }] }),
    // a beret worn tilted, its soft crown slumping over the far ear, the band shadowed under it, the little stalk on top
    beret: c => ({ top: [{ f: c, d: "M1.8 4.4Q1.2 2.2 4 1.2Q7.4 0.2 10.6 1.4Q12.8 2.4 12.4 3.8Q12 4.6 10.8 4.2Q7 3.4 3.4 4.6Q2.2 5 1.8 4.4Z" },
        { f: darker(c, 0.25), d: "M1.8 4.4Q2.2 5 3.4 4.6Q7 3.4 10.8 4.2Q12 4.6 12.4 3.8Q12.3 5 10.7 4.9Q7 4.2 3.6 5.3Q2.3 5.5 1.8 4.4Z" },
        { f: lighter(c, 0.2), d: "M3.2 2.4Q5.6 1 8.8 1.3Q6 1.8 3.7 3Z" }, { s: darker(c, 0.4), w: 0.5, d: "M7.3 0.9L7.8 -0.1" }] }),
headphones: c => ({ top: [{ s: "#17120f", w: 1.3, d: "M1.9 6.2C1.7 -0.6 11.3 -0.6 11.1 6.2" }, { s: "#5a524c", w: 0.6, d: "M1.9 6.2C1.7 -0.6 11.3 -0.6 11.1 6.2" }, { f: "#2a2420", d: ell(2.1, 7, 1.2, 1.9) + ell(10.9, 7, 1.2, 1.9) },
        { f: mix(c, "#2a2420", 0.06), s: darker(c, 0.45), w: 0.3, d: ell(1.5, 7, 1.2, 1.7) + ell(11.5, 7, 1.2, 1.7) }, { s: lighter(c, 0.4), w: 0.3, d: "M0.9 6.4Q1 5.9 1.4 5.8M10.9 6.4Q11 5.9 11.4 5.8" }] }),
    bandana: c => ({ top: [{ f: c, d: "M2.4 10.6Q6.4 12 10.4 10.6L6.6 14.2Z" }, { f: W, d: ell(5, 11.8, 0.3, 0.3) + ell(7.6, 11.7, 0.3, 0.3) + ell(6.4, 13, 0.3, 0.3) }] }),
bell: c => ({ top: [{ s: darker(c, 0.35), w: 1.1, d: "M2.4 10.5Q6.4 12.3 10.4 10.5" }, { s: c, w: 0.7, d: "M2.4 10.5Q6.4 12.3 10.4 10.5" }, { f: "#e8b830", s: "#7a5410", w: 0.3, d: ell(6.4, 12.7, 1.15, 1.1) }, { s: "#7a5410", w: 0.3, d: "M5.3 12.6Q6.4 13 7.5 12.6M6.4 13V13.7" }, { s: "#fff2c0", w: 0.3, d: "M5.8 12.1Q6.1 11.9 6.5 11.9" }] }),
    shades: () => ({ top: [{ f: "#16110d", d: "M2.4 5.6H10.6V6.2L10 7.8H7.6L7 6.4H6L5.4 7.8H3L2.4 6.2Z" }, { s: "#16110d", w: 0.4, d: "M2.6 5.8L1.3 5.1M10.4 5.8L11.7 5.1" }, { s: "#88ffffff", w: 0.3, d: "M3.4 6.2L4 7.2M7.8 6.2L8.4 7.2" }] }),
    toque: () => ({ top: [{ f: "#fbf8f2", s: "#d8d0c4", w: 0.3, d: "M3.6 3.8V1.6C2.2 1.4 2.2 -0.6 3.8 -0.6C4.2 -2 8.8 -2 9.2 -0.6C10.8 -0.6 10.8 1.4 9.4 1.6V3.8Z" }, { s: "#d8d0c4", w: 0.3, d: "M3.6 2.4H9.4" }] }),
    crown: () => ({ top: [{ f: "#e8b830", s: "#a07818", w: 0.25, d: "M3.6 3.8L3.2 0.6L5 2L6.6 -0.4L8.2 2L10 0.6L9.6 3.8Z" }, { f: "#d64541", d: ell(6.6, 2.6, 0.45, 0.45) }] }),
    santa: () => ({ top: [{ f: "#c0392b", d: "M2 4.6Q3.6 -1.2 9 0.2Q11.6 1 12 3.6Q10 2 8.6 2.6Q11 3.4 11 4.6Z" }, { f: W, d: "M1.6 4H11.4V5.4H1.6Z" + ell(12, 3.8, 0.9, 0.9) }] }),
    witch: c => ({ top: [{ f: "#2a2230", d: HAT }, { f: c, d: "M4 3.4H9.4V4.2H4Z" }] })
};
// a skin's lists and parts are only read once made, so a merge with nothing on one side keeps the other side's
// own list or part rather than copying it (thousands of skins would each hold copies of the same ones)
const NONE = [], BARE = {};
const join = (x, y) => !y || !y.length ? x ?? NONE : !x || !x.length ? y : x.concat(y);
const over = (x, y) => !y ? x ?? BARE : !x ? y : Object.assign({}, x, y);
function merge(a, b) {
    const o = Object.assign({}, a, b);
    for (const k of ["body", "leg", "head", "top", "back", "behind"])
        o[k] = join(a[k], b[k]);
    o.tail = over(a.tail, b.tail);
    o.fx = over(a.fx, b.fx);
    o.moves = join(a.moves, b.moves);
    return o;
}

// ---- the 300 ----
const list = [];
const byId = {};
function slug(s) {
    return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
// themes that cut across the tiers of the main tin
const themeTags = {
    fantasy: "Wizard|Witch's cat|Moon rabbit|Alchemist|Jester|Dragon|Kitsune|Unicorn|Phoenix|Griffin|Sphinx",
    sky: "Astronaut|Cloud cat|Astronomer|Aurora lynx|Night owl|Galaxy|Void|Eclipse|Rainbow",
    ocean: "Kelp otter|Mermaid cat|Sailor|Lighthouse keeper|Pirate|Leviathan|River otter|Sea otter|Harbour seal|Pink axolotl|Golden axolotl|Wild axolotl",
    staff: "Barista|Pastry chef|Tea-time cat|Lucky cat|Gardener|Beekeeper|Painter|Temple cat",
    adventure: "Pirate|Knight|Ninja|Viking|Detective|Hiker|Scarecrow|Santa paws|Pumpkin cat",
    stage: "DJ|Rock star|Jester|Lantern cat|Royal lion|Sakura red panda",
    elements: "Storm wolf|Firefly|Frost fox|Ember tiger|Crystal|Golden|Phoenix"
};
const themesOf = Object.create(null); // name -> its themes, split once rather than for every skin added
for (const k in themeTags)
    for (const n of themeTags[k].split("|"))
        themesOf[n] = (themesOf[n] ?? []).concat(k);
// every skin belongs to a tin (its pool) and carries theme tags, which the sets (below) are made of;
// skins outside the main tin get the pool in their id
let POOL = "main", TAGS = [];
function block(pool, tags) {
    POOL = pool;
    TAGS = tags;
}
function add(tier, name, spec, w, tags) {
    const id = list.length === 0 ? "house" : (POOL === "main" ? "" : POOL + "-") + slug(name);
    const theme = POOL === "main" ? themesOf[name] ?? [] : [];
    const t = TAGS.concat(tags ?? [], theme);
    const s = Object.assign({ id, name, tier, w: w ?? 10, pool: POOL, tags: t.length ? t : [tier] }, spec);
    list.push(s);
    byId[id] = s;
}
// the common coats, by what they are named for; the rest are coffee
const commonTags = {
    cuppa: "Matcha latte|Hojicha|Chai|Golden milk|Hot chocolate|Honey latte|Earl grey|Oat milk",
    sweet: "Hazelnut|Vanilla|Pumpkin spice|Gingerbread|Maple|Toffee|Butterscotch|Cinnamon roll|Nutmeg|Chestnut|Almond|Cocoa|Burnt sugar|Molasses|Dulce de leche|Marzipan|Crema|Marmalade|Cardamom",
    bakery: "Biscotti|Croissant|Brioche|Rye|Sourdough|Biscuit|Oatmeal",
    coat: "House caramel|Ginger|Cream|Snow|Coal|Midnight|Smoke|Ash|Blue|Silver|Lilac|Fawn|Sand|Rust|Copper|Honey|Apricot|Peach|Champagne|Chocolate|Sable|Slate|Pewter|Storm|Mink|Tawny",
    dark: "Espresso|Ristretto|Americano|Lungo|Red eye|Doppio|Cold brew|Nitro|Turkish|Cubano|Bicerin|Café de olla"
};
function commonTag(n) {
    for (const k in commonTags)
        if (commonTags[k].split("|").includes(n))
            return k;
    return "milk";
}
const HOUSE = { fur: "#c08550", shade: "#94603a", inner: "#e8b48c" };

// common: the house cat in other coats, named for the café's drinks and bakes, and for real coats
add("common", "House caramel", merge(HOUSE, pat.tabby(darker(HOUSE.fur, 0.35))), 10, ["coat"]); // a mackerel tabby
[["Espresso", "#4a2e1f"], ["Ristretto", "#3b2418"], ["Americano", "#6b4429"], ["Lungo", "#7a5034"], ["Cortado", "#a57650"], ["Macchiato", "#b98a5e"],
 ["Flat white", "#d8c0a0"], ["Latte", "#cfa982"], ["Cappuccino", "#b8875a"], ["Mocha", "#6a3e28"], ["Café au lait", "#c9a27a"], ["Affogato", "#e6d3b3"],
 ["Breve", "#e0c49c"], ["Red eye", "#7b3b2a"], ["Doppio", "#52321f"], ["Galão", "#d2b48c"], ["Frappé", "#bf9b78"], ["Cold brew", "#5c4434"],
 ["Nitro", "#3e2c22"], ["Irish coffee", "#8a5a3a"], ["Vienna", "#e9dcc6"], ["Turkish", "#43291b"], ["Cubano", "#9c6230"], ["Piccolo", "#b4865e"],
 ["Bicerin", "#5a2e1e"], ["Marocchino", "#7c4a2e"], ["Dalgona", "#d9a560"], ["Café de olla", "#94512a"], ["Egg coffee", "#e3c27a"], ["Yuanyang", "#8c6040"],
 ["Matcha latte", "#9bb06a"], ["Hojicha", "#9a6a48"], ["Chai", "#b07a4a"], ["Golden milk", "#e0a83a"], ["Hot chocolate", "#6b3a24"], ["Honey latte", "#d9a24a"],
 ["Hazelnut", "#a8763f"], ["Vanilla", "#ecd9b0"], ["Pumpkin spice", "#d0773a"], ["Gingerbread", "#a5602e"], ["Maple", "#c07a34"], ["Toffee", "#b5703a"],
 ["Butterscotch", "#d99a48"], ["Cinnamon roll", "#a85a2c"], ["Nutmeg", "#8a5530"], ["Earl grey", "#8a8478"], ["Chestnut", "#7a3e22"], ["Almond", "#d8b48a"],
 ["Oat milk", "#e8dcc0"], ["Cocoa", "#5a3424"], ["Biscotti", "#d4a870"], ["Croissant", "#d8a050"], ["Brioche", "#e0b060"], ["Rye", "#8a6a4a"],
 ["Sourdough", "#cdb08a"], ["Crema", "#d9a877"], ["Burnt sugar", "#8a4a1e"], ["Molasses", "#4a2a16"], ["Dulce de leche", "#c08040"], ["Marzipan", "#ead2b0"],
 ["Ginger", "#d9822b"], ["Marmalade", "#e0903a"], ["Cream", "#efd9b4"], ["Snow", "#f2efe8"], ["Coal", "#2a2420"], ["Midnight", "#1e1c22"],
 ["Smoke", "#6e6a68"], ["Ash", "#9a9590"], ["Blue", "#7f8a99"], ["Silver", "#bcbcbc"], ["Lilac", "#b8a8a8"], ["Fawn", "#cfae90"],
 ["Sand", "#d8c09a"], ["Rust", "#b0502a"], ["Copper", "#b8693a"], ["Honey", "#d8a040"], ["Apricot", "#e8b080"], ["Peach", "#f0b890"],
 ["Champagne", "#e8d2a8"], ["Chocolate", "#5a3220"], ["Sable", "#4a3426"], ["Slate", "#5a6068"], ["Pewter", "#8a8a8e"], ["Storm", "#4a5058"],
 ["Mink", "#8a6e5a"], ["Oatmeal", "#d8c8a8"], ["Biscuit", "#c8a070"], ["Tawny", "#b88040"], ["Cardamom", "#9a8a5a"]
].forEach(([n, f]) => add("common", n, n === "Ginger" ? merge({ fur: f }, pat.tabby(deep(f, 0.4))) : { fur: f }, 10, [commonTag(n)])); // a ginger cat is a mackerel tabby

// uncommon: real coat patterns
[["Brown", "#a07448", "#5a3a20"], ["Ginger", "#d9822b", "#9a4e14"], ["Silver", "#b8b8b8", "#5a5a5e"], ["Cream", "#e8d0a8", "#c09868"], ["Blue", "#8890a0", "#555c6a"],
 ["Cinnamon", "#b06a3a", "#6e3a1a"], ["Golden", "#d8a850", "#8a6020"], ["Smoke", "#7a7470", "#3a3634"], ["Caramel", "#c08550", "#7a4a26"], ["Honey", "#d89a48", "#8a5418"]
].forEach(([n, f, s]) => add("uncommon", n + " tabby", merge({ fur: f }, pat.tabby(s)), 10, ["tabby"]));
[["Black", "#222024"], ["Grey", "#6a6a70"], ["Chocolate", "#4e3020"], ["Blue", "#707888"], ["Ginger", "#c87430"],
 ["Cream", "#d8b888"], ["Caramel", "#a8703e"], ["Smoke", "#4a4648"], ["Cinnamon", "#8a4a24"], ["Lilac", "#9a8c90"]
].forEach(([n, f]) => add("uncommon", n + " tuxedo", merge({ fur: f }, pat.tuxedo()), 10, ["tuxedo"]));
[["Black", "#222024"], ["Grey", "#6a6a70"], ["Ginger", "#d9822b"], ["Brown", "#7a5034"], ["Caramel", "#c08550"],
 ["Blue", "#7f8a99"], ["Cream", "#e0c49c"], ["Mocha", "#6a3e28"], ["Chocolate", "#5a3220"], ["Silver", "#bcbcbc"]
].forEach(([n, f]) => add("uncommon", n + " with socks", merge({ fur: f }, pat.socks()), 10, ["socks"]));
[["Seal", "#ead8bc", "#4a3022"], ["Chocolate", "#f0e2cc", "#7a5038"], ["Blue", "#eae6e0", "#6a7080"], ["Lilac", "#f2ece6", "#a09098"], ["Flame", "#f2e2cc", "#d07a3a"],
 ["Cream", "#f4eadc", "#d8b48c"], ["Lynx", "#e8dcc8", "#7a6450"], ["Tortie", "#eedcc4", "#8a4a30"], ["Cinnamon", "#f0dcc4", "#a0603a"], ["Fawn", "#f2e6da", "#c0a090"]
].forEach(([n, f, p]) => add("uncommon", n + " point", merge({ fur: f, iris: "#5aa0d8", shade: mix(f, p, 0.3) }, pat.point(p)), 10, ["point"]));
[["Classic", "#f2ece2", "#d9822b", "#2a2420"], ["Dilute", "#f2ece2", "#e0b888", "#8a90a0"], ["Cinnamon", "#f2ece2", "#b06a3a", "#4e3020"], ["Caramel", "#f4eee4", "#c08550", "#5a3a20"],
 ["Chocolate", "#f0e8dc", "#7a4a2a", "#2a1810"], ["Smoke", "#eeeae6", "#c87430", "#5a5654"], ["Lilac", "#f2eeea", "#d8b0a0", "#9a8c90"], ["Fawn", "#f4eee6", "#d8a878", "#a08070"],
 ["Peach", "#f6eee6", "#f0a878", "#6a4a3a"], ["Mocha", "#f0e8de", "#a06a40", "#3e2c22"]
].forEach(([n, f, a, b]) => add("uncommon", n + " calico", merge({ fur: f, shade: "#d8ccbc" }, pat.calico(a, b)), 10, ["calico"]));
[["Classic", "#2a2018", "#c8682a"], ["Dilute", "#7a8090", "#e0b888"], ["Chocolate", "#4e3020", "#c8783a"], ["Cinnamon", "#7a3e20", "#e09858"], ["Smoke", "#3a3638", "#b86a3a"],
 ["Lilac", "#9a8c90", "#e8c4a8"], ["Caramel", "#8a5a34", "#e8a860"], ["Fawn", "#a89080", "#f0c898"], ["Blue-cream", "#6a7080", "#e8d0a8"], ["Torbie", "#3a2a20", "#d8803a"]
].forEach(([n, f, p]) => add("uncommon", n + " tortie", merge({ fur: f }, pat.tortie(p)), 10, ["tortie"]));
[["Bengal", "#d8a050", "#4a2a14"], ["Snow bengal", "#ece6dc", "#7a7068"], ["Silver bengal", "#c0c0c4", "#2a2a2e"], ["Charcoal bengal", "#6a6460", "#1e1a18"], ["Golden spotted", "#e0b860", "#7a5020"],
 ["Bronze spotted", "#b07840", "#3a2010"], ["Ocicat", "#c8a070", "#5a3a20"], ["Marble", "#d0b080", "#6a4a2a"], ["Savannah", "#d8b878", "#2a2018"], ["Sand spotted", "#e0cca8", "#9a7a50"]
].forEach(([n, f, s]) => add("uncommon", n, merge({ fur: f }, pat.spots(s)), 10, ["spotted"]));

// rare: the house cat dressed up; the gear sorted into the sets it counts towards
const gearKind = { beanie: "winter", scarf: "winter", earmuffs: "winter", glasses: "bookish", monocle: "bookish", bowtie: "bookish", tie: "bookish",
    flowers: "party", partyhat: "party", bell: "party", headphones: "studio", bandana: "studio", shades: "studio", toque: "kitchen", apron: "kitchen",
    beret: "dapper", tophat: "dapper", cap: "outdoors", straw: "outdoors", cowboy: "outdoors", headband: "outdoors" };
const bases = [["Caramel", HOUSE], ["Ginger", { fur: "#d9822b" }], ["Coal", { fur: "#2a2420" }], ["Snow", { fur: "#f2efe8" }], ["Blue", { fur: "#7f8a99" }]];
const gearColours = ["#c0392b", "#3a7a5a", "#d8a030", "#2e4a7a", "#8a4a8a"];
[["in a beanie", "beanie"], ["in a scarf", "scarf"], ["in round glasses", "glasses"], ["in a bow tie", "bowtie"], ["in a flower crown", "flowers"], ["in a party hat", "partyhat"],
 ["in a beret", "beret"], ["in headphones", "headphones"], ["in a bandana", "bandana"], ["with a bell", "bell"], ["in sunglasses", "shades"], ["in a chef's hat", "toque"]
].forEach(([n, g], gi) => bases.forEach(([b, coat], bi) => add("rare", b + " " + n, merge(coat, gear[g](gearColours[(bi + gi) % 5])), 10, ["gear", gearKind[g]])));

// epic: other animals of the same shape, each with a trick of its own, by family
function speciesTag(n) {
    n = n.toLowerCase();
    return /red panda|raccoon|bunny|skunk|badger|fawn/.test(n) ? "forest" : /fox|shiba|wolf|corgi|husky/.test(n) ? "canine"
        : /lynx|tiger|leopard|lion|cheetah|jaguar/.test(n) ? "bigcat" : /mouse|hamster|ferret|squirrel|hedgehog/.test(n) ? "small"
        : /bear|panda|koala/.test(n) ? "bear" : "water";
}
// body plans (CatMoves.js CAT, planOf): what kind of animal a skin is drawn as, only where it is not the house cat.
// A spec names one (plan) and may change a few of its numbers (planOver)
const plans = {
    // a fox: longer, slimmer legs with small feet, a narrow chest, a long muzzle with a dog's nose, bigger ears, a long
    // full brush held out behind
    fox: { body: { depth: 0.86 }, legs: { len: 1.14, thick: 0.74, paw: 0.8 }, head: { muzzle: 0.8, slant: 1, nose: "dog", whiskers: 0.45 }, ear: { scale: 1.12 },
        tail: { len: 1.25, fluff: 0.8, carry: "low" } },
    // a fennec: small, with a short muzzle and huge ears
    fennec: { size: 0.82, body: { depth: 0.9 }, legs: { len: 1.08, thick: 0.72, paw: 0.78 }, head: { k: 0.86, muzzle: 0.4, slant: 0.6, nose: "dog", whiskers: 0.5 }, ear: { scale: 1.18 },
        tail: { len: 1.25, fluff: 0.7, carry: "low" } },
    // the big cats: a small head on a long, heavy body, thick forelegs and big paws, round pupils, small round ears, a
    // broad muzzle; the tail hung low with its end turned up. A lion: a tasselled tail (its mane is a skin's, behind)
    lion: { size: 1.06, body: { depth: 1.04, hump: 0.3 }, legs: { len: 1.06, thick: 1.22, paw: 1.2 }, head: { k: 0.72, muzzle: 0.35, whiskers: 0.5, eyeK: 0.85, eye: "round" },
        ear: { scale: 0.7 }, tail: { len: 1.15, carry: "hook", tuft: 1 } },
    // a cub: big paws and head, a short tassel
    lioncub: { size: 0.92, body: { depth: 1.02 }, legs: { len: 1, thick: 1.12, paw: 1.25 }, head: { k: 0.8, muzzle: 0.22, whiskers: 0.6, eye: "round" },
        ear: { scale: 0.8 }, tail: { len: 1.05, carry: "hook", tuft: 0.55 } },
    tiger: { size: 1.08, body: { depth: 1.04, hump: 0.25 }, legs: { len: 1.04, thick: 1.22, paw: 1.2 }, head: { k: 0.7, muzzle: 0.3, whiskers: 0.7, eyeK: 0.85, eye: "round" },
        ear: { scale: 0.72 }, tail: { len: 1.12, carry: "hook" } },
    // a snow leopard: thick fur, huge paws, and a tail as long as its body and as thick as a forearm
    snowleopard: { size: 0.98, body: { depth: 1.02 }, legs: { len: 1, thick: 1.12, paw: 1.32 }, head: { k: 0.68, muzzle: 0.18, whiskers: 0.7, eye: "round" },
        ear: { scale: 0.68 }, tail: { len: 1.45, fluff: 0.3, carry: "hook" } },
    // a cheetah: a tiny head on long thin legs, a deep chest, a long tail (lying, rooted in the haunch); the head carried low, on a cat's short neck
    cheetah: { body: { depth: 0.9 }, legs: { len: 1.26, thick: 0.76, paw: 0.82 }, head: { k: 0.62, muzzle: 0.2, whiskers: 0.6, eye: "round", drop: 2.4 },
        ear: { scale: 0.72 }, tail: { len: 1.28, carry: "hook", lieRoot: 1 } },
    // a jaguar: stocky, short powerful legs, a massive head, a shorter tail
    jaguar: { size: 1.04, body: { depth: 1.08, hump: 0.2 }, legs: { len: 0.94, thick: 1.34, paw: 1.25 }, head: { k: 0.8, muzzle: 0.3, whiskers: 0.6, eyeK: 0.85, eye: "round" },
        ear: { scale: 0.62 }, tail: { len: 0.92, carry: "hook" } },
    // an otter: long and low, short legs, a flat head with small eyes and ears and big whisker pads, the back arched,
    // a thick tail drawn to a point
    otter: { size: 0.9, body: { depth: 0.8, back: 1.6 }, legs: { len: 0.56, thick: 1.02, paw: 0.95 }, head: { k: 0.72, muzzle: 0.32, nose: "bear", whiskers: 1, eyeK: 0.72, eye: "round", drop: 0.8 },
        ear: { scale: 0.85 }, tail: { len: 1.2, carry: "low", taper: 1 } },
    // a sea otter: its own trunk, long and low and arched over the hips (CatMoves.js shapes arch), a small round blunt
    // head with tiny ears, big flat hind feet, a short flat tail laid along the floor
    seaotter: { body: { shape: "arch" }, legs: { len: 0.5, thick: 1.2, paw: 1.4, foot: "hare" }, head: { k: 0.62, muzzle: 0.3, nose: "bear", whiskers: 1, eyeK: 0.72, eye: "round" },
        ear: { scale: 0.75 }, tail: { len: 0.8, carry: "flat", taper: 0.3 } },
    // an axolotl: low on short splayed legs, a broad flat head with a wide smile and tiny eyes, a long finned tail
    axolotl: { size: 0.82, body: { depth: 0.76 }, legs: { len: 0.46, thick: 0.78, paw: 0.72 }, head: { k: 0.88, muzzle: 0.05, nose: "smile", whiskers: 0, eyeK: 0.5, eye: "round", drop: 1.2 },
        tail: { len: 1.3, carry: "low", taper: 0.8, fin: 1 } },
    // a mouse: tiny, a pointed snout, big ears, dark eyes, a long thin tail
    mouse: { size: 0.6, body: { depth: 0.95, back: 1.2 }, legs: { len: 0.62, thick: 0.7, paw: 0.7 }, head: { k: 0.8, muzzle: 0.75, nose: "button", whiskers: 1, eyeK: 0.85, eye: "round", drop: 0.6 },
        ear: { scale: 1.1 }, tail: { len: 1.45, carry: "low", taper: 0.6 } },
    // a hamster: its own trunk, an egg with only its feet under it, a pear sat up (CatMoves.js shapes); a round face, its cheeks swollen with full pouches
    hamster: { size: 0.7, body: { shape: "egg" }, legs: { len: 0.2, thick: 0.85, paw: 0.7 }, head: { k: 0.9, muzzle: 0.12, nose: "bunny", whiskers: 0.8, eyeK: 0.78, eye: "round", eyeGap: 0.45, pouch: 1, whiskerLen: 0.45 } },
    // a squirrel: small, the rump up on long hind feet, a bushy tail as long as its body up over its back; it bounds
    // a rodent's face: a short blunt snout, big round eyes, small ears; its tail an S up over its back however it lies
    squirrel: { size: 0.66, body: { shape: "hunch" }, legs: { len: 0.82, thick: 0.85, paw: 0.8, foot: "hare" }, head: { k: 0.8, muzzle: 0.3, nose: "bunny", whiskers: 0, eyeK: 0.6, eye: "round", drop: 0.3, skull: "wedge", eyeGap: 0.5 },
        ear: { scale: 1 }, tail: { len: 1.05, fluff: 0.6, carry: "plume" }, gait: "hop" },
    // a badger: long, low and broad on short thick legs flat on the floor, long digging claws in front; a narrow wedge of
    // a head in profile (CatMoves.js skulls mustelid) carried low, a long snout, small eyes, a small ear; it sits up on its haunches
    badger: { size: 0.92, body: { depth: 1.02, hump: 0.15, upright: 1 }, legs: { len: 0.6, thick: 1.35, paw: 1.05, foot: "plant", fore: "dig" },
        head: { k: 0.7, muzzle: 0.45, nose: "button", whiskers: 0, eyeK: 0.6, eye: "round", eyes: 1, eyeX: 0.5, eyeY: -0.5, skull: "mustelid", drop: 2.2, low: -3.6 }, gait: "amble" },
    // a lynx: long legs on big furred feet, a short muzzle, ears a fifth smaller than a cat's, a short tail
    lynx: { legs: { len: 1.1, thick: 1.02, paw: 1.25 }, head: { muzzle: 0.15 }, ear: { scale: 0.8 }, tail: { len: 0.55 } },
    // a skunk: small and low, a pointed face with small round ears, walking on its soles; a big brush held up over it
    skunk: { size: 0.74, body: { depth: 1.05, hump: 0.4, back: 1.2 }, legs: { len: 0.7, thick: 0.95, paw: 0.85, foot: "plant" }, head: { k: 0.78, muzzle: 0.45, nose: "button", whiskers: 0.4, eyeK: 0.8, eye: "round" },
        ear: { scale: 0.85 }, tail: { len: 1.2, fluff: 1, carry: "plume" }, gait: "amble" },
    // a ferret: a long low tube of a body, arched, short legs, a pointed face
    ferret: { size: 0.78, body: { depth: 0.74, back: 1.8 }, legs: { len: 0.55, thick: 0.85, paw: 0.8 }, head: { k: 0.72, muzzle: 0.45, nose: "button", whiskers: 0.9, eyeK: 0.8, eye: "round" },
        tail: { len: 1, carry: "low", taper: 0.4 } },
    // a fawn: long thin legs on small dark hooves, the head held high on a long neck, a long muzzle, big dark eyes and ears;
    // sitting, it beds down on its folded legs, a knee out in front of its chest, its head held up high on its neck (legs.fold, head.low)
    fawn: { size: 0.84, body: { depth: 0.88 }, legs: { len: 1.38, thick: 0.58, paw: 0.55, fold: 1 }, head: { k: 0.74, muzzle: 0.7, nose: "dog", whiskers: 0, eyeK: 1.1, eye: "round", drop: -0.8, low: -1.5 }, ear: { scale: 1.1 } },
    // a seal: no neck, flippers for feet, a dog's head with big dark eyes and no ears to speak of, lying low
    seal: { size: 0.95, body: { shape: "torpedo", rear: 4.6 }, legs: { len: 0.3, thick: 1.1, paw: 1.3, foot: "flipper" }, head: { k: 0.8, muzzle: 0.35, nose: "dog", whiskers: 0.6, eyeK: 1.15, eye: "round", drop: 1.8, skull: "seal" }, ear: { scale: 0 },
        tail: { len: 0.6, carry: "low", taper: 1, flipper: 1.3 } },
    // a capybara: a barrel on short legs, a big blunt box of a head, its small eyes set high and back, small ears
    capybara: { body: { shape: "barrel", rear: 3.5 }, legs: { len: 0.72, thick: 1.3, paw: 0.95 }, head: { k: 0.85, muzzle: 0.8, nose: "capy", whiskers: 0, eyeK: 0.55, eye: "round", eyeX: 1.2, eyeY: -1.7, skull: "block", eyeGap: 0.5 }, ear: { scale: 0.9 } },
    // a kitsune: a fox, its nine brushes fanned up behind it, each its own way
    kitsune: { size: 0.82, body: { depth: 0.86 }, legs: { len: 1.12, thick: 0.74, paw: 0.8 }, head: { muzzle: 0.8, slant: 1, nose: "dog", whiskers: 0.4 }, ear: { scale: 1.15 },
        tail: { len: 1.35, fluff: 0.9, spread: 16, vary: 1, lag: 0.7 } },
    // a phoenix: a firebird (CatMoves.js shapes fowl, skulls bird), a pheasant's body upright on two thin legs with
    // taloned feet, a small round head in profile with a hooked beak and one eye (eyes 1), three long tail feathers
    // trailing out behind it (tail.carry train)
    phoenix: { size: 0.9, body: { shape: "fowl" }, legs: { len: 1.06, thick: 0.55, paw: 0.95, foot: "talon" }, head: { k: 0.55, muzzle: 0.1, nose: "hook", whiskers: 0, eye: "round", eyeK: 0.8, skull: "bird", eyes: 1, eyeX: 1.5, eyeY: -1 },
        tail: { len: 1.2, fluff: 0.2, spread: 13, carry: "train" } },
    // a koi: a fish (CatMoves.js shapes koi, skulls koi), no legs, its blunt head in profile with one eye and a barbel
    // at each corner of its mouth, a forked tail fin straight out behind (tail.flipper on a short tapered tail)
    koi: { body: { shape: "koi" }, head: { k: 0.9, nose: "koi", whiskers: 0, eye: "round", eyeK: 0.75, skull: "koi", eyes: 1, eyeX: 0.6, eyeY: -0.3 },
        tail: { len: 0.15, carry: "swim", taper: 1, flipper: 5.4 } },
    // a griffin: an eagle's head in profile (CatMoves.js skulls eagle: hackles down into the chest; its one
    // eye, eyes 1) with its hooked beak on a lion's body, an eagle's talons in front, the lion's tail
    // ending in a pointed brush
    griffin: { head: { k: 0.7, muzzle: 0.1, nose: "hook", whiskers: 0, eye: "round", eyeK: 0.8, skull: "eagle", eyes: 1, eyeX: 1.5, eyeY: -1 }, legs: { thick: 1.05, fore: "talon" }, tail: { tuft: 0.9, carry: "hook", brush: 1 } },
    // a dragon: a long reptile snout with flared nostrils, no whiskers, a long tail drawn to a point
    dragon: { body: { depth: 0.95 }, legs: { thick: 0.95 }, head: { muzzle: 0.75, slant: 0.3, nose: "snout", whiskers: 0 }, tail: { len: 1.5, taper: 1 } },
    // a unicorn (and a kirin): a horse (CatMoves.js shapes steed, skulls horse), high on long straight legs with hooves, its
    // long head held up on its neck in profile, one almond eye on its cheek (eyes 1); a tail hung down
    unicorn: { body: { shape: "steed" }, legs: { len: 1.2, thick: 0.7, paw: 0.95, foot: "hoof" }, head: { muzzle: 0.75, nose: "steed", whiskers: 0, eye: "round", eyeK: 0.75, slant: 0.5, eyes: 1, eyeX: 2.3, eyeY: -1.8, skull: "horse" },
        tail: { len: 0.8, fluff: 0.5, carry: "down" } },
    // a wolf: big, long-legged and deep in the chest, high at the withers, a long muzzle with round amber eyes, the
    // brush hung straight down behind the hocks
    wolf: { size: 1.03, body: { depth: 0.96, hump: 0.35 }, legs: { len: 1.14, thick: 0.9, paw: 0.95 }, head: { muzzle: 0.9, slant: 0.45, nose: "dog", whiskers: 0.3, eye: "round" },
        tail: { len: 0.9, fluff: 0.55, carry: "down" } },
    // a husky: a smaller wolf, its tail a plume of even width curled up over the back, round at the end
    husky: { body: { depth: 0.95, hump: 0.2 }, legs: { len: 1.1, thick: 0.88, paw: 0.92 }, head: { muzzle: 0.72, slant: 0.5, nose: "dog", whiskers: 0.3, eye: "round" }, ear: { scale: 1.05 },
        tail: { len: 1.05, tuft: 0.5, carry: "sickle" } },
    // a shiba: compact and square, a fox's wedge of a head, the tail a tight curl of fur
    shiba: { size: 0.92, body: { depth: 0.96 }, legs: { len: 1.04, thick: 0.92, paw: 0.9 }, head: { muzzle: 0.6, slant: 0.65, nose: "dog", whiskers: 0.3, eye: "round" }, ear: { scale: 0.95 },
        tail: { fluff: 0.5 } },
    // a corgi: very short legs under a long, low body, big upright ears
    corgi: { size: 0.95, body: { depth: 1.04 }, legs: { len: 0.56, thick: 1.05, paw: 0.95 }, head: { muzzle: 0.62, slant: 0.3, nose: "dog", whiskers: 0.3, eye: "round" }, ear: { scale: 1.32 } },
    // a ghost: still a cat (ears, whiskers, a cat's face with round dark eyes), no legs to be seen (the skin hides them), its
    // coat hanging on under the belly in a wavy hem (CatMoves.js hemD), a short tail drawn to a wisp
    ghost: { body: { hem: 1 }, legs: { len: 0.92, thick: 0.8, paw: 0.7 }, head: { whiskers: 0.6, eye: "round", eyeK: 1.05 }, tail: { len: 0.42, carry: "low", taper: 1 } },
    // a bear: heavy, a hump over the shoulders, short thick legs walking on the whole sole, small eyes and round ears on a
    // broad head, a bear's snout and nose; it ambles
    bear: { size: 1.14, body: { depth: 1.12, hump: 1.4 }, legs: { len: 0.84, thick: 1.4, paw: 1.25, foot: "plant" }, head: { k: 0.88, muzzle: 0.55, nose: "bear", whiskers: 0, eyeK: 0.7, eye: "round" },
        ear: { scale: 0.85 }, gait: "amble" },
    // a koala: stocky and tailless, a big spoon of a nose, small eyes, huge fringed ears
    koala: { size: 0.84, body: { depth: 1.12, hump: 0.4 }, legs: { len: 0.8, thick: 1.25, paw: 1.1, foot: "plant" }, head: { k: 0.94, muzzle: 0.05, nose: "spoon", whiskers: 0, eyeK: 0.66, eye: "round" },
        ear: { scale: 1.05 }, gait: "amble" },
    // a rabbit: small and round, the rump high on long hind feet, a short snout, big dark eyes, long ears; it hops
    bunny: { size: 0.78, body: { depth: 1.18, back: 3.4, hump: 0.9, rear: 3 }, legs: { len: 0.7, thick: 0.95, paw: 0.85, foot: "hare" }, head: { k: 0.86, muzzle: 0.18, nose: "bunny", whiskers: 0.7, eyeK: 0.86, eye: "round", drop: 0.5, eyeGap: 0.6 },
        ear: { scale: 1.12 }, gait: "hop" },
    // a hedgehog: small, low and round under a coat of spines, short legs, a long pointed snout with a button nose
    hedgehog: { size: 0.66, body: { depth: 1.25, hump: 0.8 }, legs: { len: 0.32, thick: 0.85, paw: 0.8 }, head: { k: 0.84, muzzle: 0.95, nose: "button", whiskers: 0.4, eyeK: 0.55, eye: "round", drop: 0.8 },
        ear: { scale: 0.75 }, coat: { spines: 1.35 } }
};
// a look's plan: its named plan with its own changes over it
function planFor(s) {
    const b = plans[s.plan] ?? {}, o = s.planOver;
    if (!o)
        return b;
    const p = Object.assign({}, b);
    for (const k in o)
        p[k] = typeof o[k] === "object" ? Object.assign({}, b[k], o[k]) : o[k];
    return p;
}
// a lynx's cheek ruff: pale fur hanging in points below the jaw, one dark streak through it (head pixels, the left; mx the right)
const LYNX_RUFF = "M2.6 7.8Q1.2 8.8 0.3 10.2L1.2 10.4L0.4 12.4L1.8 11.6L2 13.2L3 11.8L3.6 12.8Q4 11 4.4 9.6Z", LYNX_STREAK = "M2.2 9.4Q1.6 10.4 1.5 11.4";
const sp = {
    fox: (f, w, l) => ({ fur: f, inner: w, ear: "fox", earIn: w, stripes: false, legs: [l, l], paw: l, rim: lum(l) < 0.3 ? lighter(l, 0.4) : "", tail: { w: 4.2, tip: w }, body: [chest(w)], head: [{ f: w, d: FOXMUZZLE }], moves: ["mouse dive"], plan: "fox" }),
    redpanda: (f, l) => ({ fur: f, inner: W, ear: "round", earC: W, earIn: f, stripes: false, legs: [l, l], paw: l, rim: lighter(l, 0.4), tail: { w: 4, ring: lighter(f, 0.35) },
        head: [{ f: W, d: MUZZLE + ell(4.2, 4.6, 0.9, 0.55) + ell(8.6, 4.6, 0.9, 0.55) }, { s: darker(f, 0.25), w: 1.1, d: "M3.8 7.6L3.4 10.4M8.6 7.6L9 10" }], moves: ["rears up"] }),
    raccoon: (f, m) => ({ fur: f, inner: W, ear: "round", earC: f, earIn: W, stripes: false, legs: [m, m], paw: m, tail: { w: 3.6, ring: m },
        head: [{ f: W, d: MUZZLE }, { f: m, d: "M1.6 7.6C2 5.4 5 5.6 6.5 6.6C8 5.6 11 5.4 11.4 7.6C11 8.4 8 8.2 6.5 7.6C5 8.2 2 8.4 1.6 7.6Z" }], eye: W, moves: ["washes a snack"] }),
    lynx: (f, s) => merge({ fur: f, plan: "lynx", ear: "tuft", rim: lighter(f, 0.35), tail: { k: "bob", tip: "#5e4e40" }, head: [{ f: lighter(f, 0.55), d: LYNX_RUFF + mx(LYNX_RUFF) }, { s: darker(f, 0.45), w: 0.45, d: LYNX_STREAK + mx(LYNX_STREAK) }], moves: ["ear tufts twitch", "mouse dive"] }, pat.spots(s)),
    // its flank stripes laid over the haunch, not under it (sitting, the near thigh would cover the back's hind half and
    // crowd them all forward of it), so the thigh's own upper bands go
    tiger: (f, s) => { const p = pat.tiger(s); return merge({ fur: f, inner: W, ear: "round", earIn: W, plan: "tiger", moves: ["roar"] },
        Object.assign(p, { body: p.body.map(m => Object.assign({}, m, { under: false })), leg: p.leg.filter(m => !(m.up && m.hind)) })); },
    leopard: (f, s) => merge({ fur: f, inner: W, ear: "round", earIn: lighter(f, 0.4), plan: "snowleopard", moves: ["hugs its tail"] }, merge(pat.rosettes(s), { tail: { w: 4.4 } })),
    // a lion's mane: dark locks round the face, back over the neck and down the chest, a paler ring inside them; a
    // cub has none
    lion: (f, cub) => ({ fur: f, inner: lighter(f, 0.45), ear: "round", earIn: lighter(f, 0.4), stripes: false, tail: { w: 2.4, tip: mix(f, "#2e1a0c", 0.72) }, plan: cub ? "lioncub" : "lion",
        behind: cub ? [] : [{ f: mix(f, "#4a2810", 0.62), d: locks(8.6, 7.8, 7.4, 5.6, 16, 0.18, 0.3) }, { f: mix(f, "#4a2810", 0.32), d: locks(7.8, 7.6, 6.1, 4.8, 14, 0.17, 0.3) }],
        head: [{ f: lighter(f, 0.5), d: MUZZLE }], moves: ["roar"] }),
    // urajiro: the cream of the cheeks, muzzle, brows and throat; the tail curled tight over the back, cream beneath
    shiba: (f, w) => ({ fur: f, inner: w, ear: "fox", earIn: w, stripes: false, tail: { k: "curl", w: 3.4, tip: w }, body: [chest(w)], plan: "shiba",
        head: [{ f: w, d: MUZZLE + ell(2.9, 9.4, 1.7, 1.5) + ell(10.1, 9.4, 1.7, 1.5) + ell(4.5, 5, 0.65, 0.42) + ell(8.3, 5, 0.65, 0.42) }, { f: w, d: THROAT }], moves: ["play bow"] }),
    // the darker saddle over the back, the pale cheeks and throat
    wolf: (f, w, d) => ({ fur: f, inner: w, ear: "fox", earIn: w, stripes: false, tail: { w: 4.2, tip: d }, plan: "wolf",
        body: [coat({ f: d, o: 0.55, d: "M2.6 0Q10 -0.3 17.4 0Q16.6 3 13 3.8Q8 4.2 4.6 2.8Q3 2 2.6 0Z" }), chest(w)],
        head: [{ f: w, d: MUZZLE + ell(3.3, 9.4, 1.2, 1.1) + ell(9.8, 9.3, 1.3, 1.2) }, { f: w, d: THROAT }, { f: d, o: 0.45, d: "M5.2 2.9Q6.5 2.4 7.8 2.9L7 5.4Q6.5 5.8 6 5.4Z" }], moves: ["howl"] }),
    // on a darker coat its white scut is a shade darker cream (it holds on latte) with an edge as the white rabbit's has; a lop's ears a shade darker, edged, the near
    // one hung in front of the cheek
    bunny: (f, ear) => Object.assign({ fur: f, inner: f === W ? "#f2c6c0" : lighter(f, 0.6), ear: ear ?? "long", earIn: "#f0c0b8", eye: "#1e1410", iris: "#4a3024", stripes: false,
        tail: Object.assign({ k: "stub", c: W }, f === W ? {} : { c: mix(W, f, 0.25), edge: darker(W, 0.3) }), plan: "bunny", head: [{ f: lighter(f, 0.6), d: MUZZLE }], moves: ["binky"] },
        ear === "lop" ? { earC: darker(f, 0.14), top: [{ f: darker(f, 0.14), s: darker(f, 0.4), w: 0.3, d: mx(LOP) }] } : {}),
    mouse: f => ({ fur: f, plan: "mouse", eye: "#1e1414", iris: "#3a2a24", ear: "big", earIn: "#e8a8a8", stripes: false, tail: { k: "cat", w: 1.3, c: "#e0a0a0" }, paw: "#e8b0b0", moves: ["nibbles cheese"] }),
    // its cheek pouches are its plan's (head.pouch): the cheeks swollen in its own coat; a pale muzzle, and apart from it
    // under the coat a soft pale belly
    hamster: (f, w) => ({ fur: f, inner: w, plan: "hamster", eye: "#1e1414", iris: "#3a2a24", ear: "small", earIn: "#e8a8a8", stripes: false, tail: { k: "stub", c: f, w: 0.7 }, body: [coat({ f: w, o: 0.65, d: ell(10, 9.3, 4.6, 1.3) })], head: [{ f: w, d: MUZZLE }], moves: ["stuffs its cheeks"] }),
    otter: (f, l) => ({ fur: f, inner: l, ear: "small", eye: "#1e1410", iris: "#3a2a20", nose: "#2a1e18", stripes: false, tail: { w: 3.8 }, plan: "otter", body: [chest(l)], head: [{ f: l, d: MUZZLE + ell(6.5, 9.4, 3.6, 2) }, { f: l, d: THROAT }], moves: ["juggles a pebble"] }),
    // a sea otter: darker and fuller-furred than a river otter, rounder in the body, a short tail; its head pale (h)
    // down to the cheeks and throat, the dark of the coat only round the back of the cheek
    seaotter: (f, l, h) => Object.assign(sp.otter(f, l), { plan: "seaotter", tail: { w: 3.6 }, body: [], rim: "#7a6050",
        head: [{ f: h, d: "M3.3 4.5C4.3 3.6 5.4 3.3 6.6 3.3C7.9 3.3 9.1 3.7 9.9 4.5C10.4 5.4 10.6 6.5 10.4 7.6C10.2 8.8 9.5 9.8 8.4 10.5C7.4 11.1 6.4 11.4 5.3 11.5C4.1 11.4 3.2 10.9 2.7 10.1C2.1 9.3 1.9 8.4 2 7.4C2.1 6.2 2.6 5.2 3.3 4.5Z" },
            { f: l, d: MUZZLE + ell(6.5, 9.4, 3.6, 2) }, { f: h, d: THROAT }] }),
    bear: (f, m) => ({ fur: f, inner: m, ear: "round", earIn: m, eye: "#2a1a12", stripes: false, tail: { k: "stub", c: f, w: 1 }, plan: "bear", head: [{ f: m, d: MUZZLE }], moves: ["scratches its back"] }),
    // black ears, eye patches (drooping teardrops), legs and a band over the shoulders that runs down into the front legs,
    // a light rim round the black so it holds on a dark ground
    panda: (f, b) => ({ fur: f, shade: mix(f, b, 0.15), inner: f, ear: "round", earC: b, earIn: b, stripes: false, legs: [b, b], paw: b, eye: "#1a1414", iris: "#3a3030", tail: { k: "stub", c: f, w: 1 }, plan: "bear",
        body: [coat({ f: b, d: "M0 0Q5 -0.3 7.8 0Q8.6 5 7.6 10.5L0 10.5Z" })], sleeves: true, rim: lighter(b, 0.18),
        leg: [{ f: b, up: true, hind: true, d: "M0.6 -2.6Q-0.6 0 0.6 2.6Q5 4.6 10 5L10 -5Q5 -4.6 0.6 -2.6Z" }], // the hind leg dark from the hip, narrower than the haunch
        head: [{ f: b, d: "M5.5 5.3Q6.1 6.6 5.6 7.9Q4.8 9.3 3.3 9.2Q2.2 8.9 2.5 7.7Q3.1 5.9 5.5 5.3ZM7.5 5.3Q6.9 6.6 7.4 7.9Q8.2 9.3 9.7 9.2Q10.8 8.9 10.5 7.7Q9.9 5.9 7.5 5.3Z" }], moves: ["munches bamboo"] }),
    ferret: (f, m, l) => ({ fur: f, inner: l, plan: "ferret", eye: "#1e1414", iris: "#3a2a24", ear: "small", stripes: false, legs: [m, m], paw: m, rim: lum(m) < 0.3 ? lighter(m, 0.4) : "", tail: { w: 1.8, c: m },
        head: [{ f: l, d: MUZZLE }, { f: m, o: 0.8, d: "M2 7.4C2.6 5.8 5 5.8 6.5 6.8C8 5.8 10.4 5.8 11 7.4C10 8.4 8 8 6.5 7.6C5 8 3 8.4 2 7.4Z" }], moves: ["war dance"] }),
    // its eyes small and black, the gill fronds bold; the smile is the plan's
    axolotl: (f, g, s) => ({ fur: f, inner: lighter(f, 0.4), ear: "gills", earC: g, eye: "#1a1214", iris: "#1a1214", nose: darker(f, 0.45), stripes: false, tail: { w: 3.2, c: lighter(f, 0.12) }, paw: lighter(f, 0.3), plan: "axolotl",
        body: s ? [{ f: s, d: ell(13, 8, 0.6, 0.5) + ell(17, 7.2, 0.7, 0.6) + ell(16, 10.6, 0.6, 0.5) + ell(21, 9, 0.7, 0.6) + ell(23, 12, 0.6, 0.5) }] : [], moves: ["blows bubbles"] }),
    capybara: f => ({ fur: f, inner: darker(f, 0.15), nose: darker(f, 0.38), plan: "capybara", eye: "#1e1414", iris: "#3a2a24", ear: "capy", earIn: darker(f, 0.3), stripes: false, tail: { k: "none" },
        head: [], moves: ["hot spring"] })
};
[["Red fox", sp.fox("#d0702a", W, "#2a2018")], ["Arctic fox", sp.fox("#f2f0ec", "#ffffff", "#d8d4cc")], ["Silver fox", sp.fox("#3a3838", "#e8e4e0", "#1a1818")],
 ["Red panda", sp.redpanda("#b84a1e", "#2a1610")], ["Styan's red panda", sp.redpanda("#9a3416", "#1e100a")],
 ["Raccoon", sp.raccoon("#8a8580", "#2a2624")], ["Blonde raccoon", sp.raccoon("#d8ccb8", "#8a7a68")],
 ["Eurasian lynx", sp.lynx("#c8a070", "#7a5a3a")], ["Canada lynx", sp.lynx("#b8aa98", "#6a5e50")], ["Iberian lynx", sp.lynx("#c89060", "#4a2e18")],
 ["Bengal tiger", sp.tiger("#e0802a", "#2a1810")], ["White tiger", sp.tiger("#f0ece4", "#3a3438")], ["Golden tiger", sp.tiger("#e8b860", "#b06a2a")],
 ["Snow leopard", sp.leopard("#d8d4cc", "#5a5654")], ["Smoky snow leopard", sp.leopard("#b8b2aa", "#3a3634")],
 ["Lion cub", sp.lion("#d0a060", true)], ["White lion cub", sp.lion("#f0e6d4", true)],
 ["Red shiba", sp.shiba("#d8843a", W)], ["Black and tan shiba", merge(sp.shiba("#2a2420", W), { eye: "#e8c860" })], ["Cream shiba", sp.shiba("#ecdcc0", "#fbf6ee")],
 ["Grey wolf", sp.wolf("#8a8580", "#d8d2c8", "#4a4642")], ["Arctic wolf", sp.wolf("#ece8e2", "#ffffff", "#c0b8b0")], ["Black wolf", Object.assign(sp.wolf("#2e2c2c", "#5a5654", "#1a1818"), { rim: "#8a847e" })],
 ["Brown bunny", sp.bunny("#9a7050")], ["Snow bunny", sp.bunny(W)], ["Lop bunny", sp.bunny("#c8a888", "lop")],
 ["Field mouse", sp.mouse("#9a7a5a")], ["White mouse", sp.mouse("#f2eee8")],
 // the dwarf's dark stripe: narrow and even, set in from the back's edge, a grey dark enough to read yet light enough that the back shows on a dark ground
 ["Golden hamster", sp.hamster("#d89a50", W)], ["Dwarf hamster", merge(sp.hamster("#a09a94", W), { body: [coat({ f: "#5e5852", under: false, d: "M1 0.95L2.8 0.5L4.6 0.5L6.4 0.5L8.2 0.5L10 0.5L11.8 0.5L13.6 0.5L15.4 0.5L17.2 0.5L19 0.95L17.2 1.4L15.4 1.4L13.6 1.4L11.8 1.4L10 1.4L8.2 1.4L6.4 1.4L4.6 1.4L2.8 1.4Z" })] })], ["Cream hamster", sp.hamster("#ecd8b8", W)],
 ["River otter", sp.otter("#6a4a32", "#c8a888")], ["Sea otter", sp.seaotter("#4a3428", "#e6dac6", "#c8b498")],
 ["Brown bear cub", sp.bear("#7a5030", "#b08860")], ["Black bear cub", sp.bear("#2a2422", "#b8a088")], ["Polar bear cub", merge(sp.bear("#f4f0e4", "#e8e0d0"), { planOver: { head: { k: 0.8, muzzle: 0.8 }, body: { hump: 0.8 } } })],
 ["Giant panda", sp.panda("#f2ebdf", "#2a2828")], ["Qinling panda", sp.panda("#ece2d6", "#5e4234")],
 ["Sable ferret", sp.ferret("#7a5a3a", "#3a2a1e", "#ecdcc4")], ["Albino ferret", merge(sp.ferret("#f4ecdc", "#e8dcc8", "#fbf6ee"), { eye: "#d86a7a" })],
 ["Pink axolotl", sp.axolotl("#f2a8b8", "#d8607a")], ["Golden axolotl", sp.axolotl("#f0cc70", "#e08840")], ["Wild axolotl", sp.axolotl("#5a6a4a", "#3a4a30", "#2a3420")],
 ["Capybara", sp.capybara("#9a7050")], ["Golden capybara", sp.capybara("#b8884e")]
].forEach(([n, s]) => add("epic", n, s, 10, [speciesTag(n)]));

// legendary: animals and cats with tricks, effects and moves of their own
const legend = [
    ["Barista", merge(HOUSE, { body: [{ f: "#3a5a3a", d: "M6.2 15.8C6 12.6 7.4 9.6 10.6 9.2L12 15.8Z" }, { s: "#2a4028", w: 0.4, d: "M10.6 9.2L13.4 7" }], moves: ["pulls a shot"] })],
    ["Astronaut", merge({ fur: "#f2efe8" }, { top: [{ f: "#30cfe8f8", s: "#cfe8f8", w: 0.6, d: ell(6.5, 6.8, 6.2, 6) }, { s: "#ffffff", w: 0.5, d: "M2.6 4Q3.6 2 5.6 1.4" }], fx: { float: true }, moves: ["floats off"] })],
    ["Wizard", merge({ fur: "#7f8a99" }, { top: [{ f: "#2e3a7a", d: HAT }, { f: "#f2c14e", d: ell(7.8, 2, 0.4, 0.4) + ell(5.8, 2.8, 0.3, 0.3) + ell(8, 0.2, 0.3, 0.3) }], fx: { spark: "star" }, moves: ["casts a spell"] })],
    ["Pirate", { fur: "#d9822b", moves: ["spyglass"] }],
    ["Knight", { fur: "#9a9590", paw: "#8a8e98", moves: ["charges"] }],
    ["Ninja", { fur: "#a07448", earC: "#1a1a20", earIn: "#2a2a32", paw: "#26262c", stripes: false, moves: ["vanishes in smoke"] }],
    ["Witch's cat", merge({ fur: "#1e1c22" }, merge(gear.witch("#8a4a8a"), { // a purple cloak and a broom held under it
        body: [{ f: "#4a2a5a", uv: true, d: "M0.2 -0.4Q8 -0.9 15.6 -0.2Q16.4 4 16.6 8.6L14 7.6L11.4 9L8.8 7.6L6.2 9L3.6 7.6L1.2 8.4Q0.6 4 0.2 -0.4Z" }, { s: "#6a3a7a", w: 0.3, uv: true, d: "M5.6 0.6Q6.2 4.4 6 8.4M10.6 0.4Q11.2 4.4 11.2 8.6" }],
        top: [{ s: "#8a5a30", w: 0.6, d: "M4.4 12.8L-1.6 8.4" }, { f: "#c8a060", d: "M-1.2 8.6L-3.6 6.2L-4.8 8.6L-3.4 10.6Z" }, { s: "#8a6a3a", w: 0.25, d: "M-1.4 8.6L-4 8.2M-1.6 9L-3.6 10" }],
        fx: { spark: "star" }, moves: ["casts a spell"] }))],
    ["Detective", { fur: "#a07448", moves: ["spyglass"] }],
    ["Painter", merge({ fur: "#efd9b4" }, merge(gear.beret("#c0392b"), { body: [{ f: "#4b84b6", d: ell(14, 9, 0.8, 0.6) }, { f: "#f2c14e", d: ell(20, 11, 0.7, 0.5) }], moves: ["paints"] }))],
    ["DJ", merge({ fur: "#4a3426" }, merge(gear.headphones("#d64541"), { fx: { spark: "note" }, moves: ["drops a beat"] }))],
    ["Moon rabbit", merge(merge(sp.bunny(W), { top: [{ f: "#8a6038", s: "#4a3018", w: 0.35, d: "M1.8 11.6H7L6.4 13.6Q4.4 14.1 2.4 13.6Z" }, { f: W, s: "#c8c0b4", w: 0.3, d: "M2.2 11.6Q4.4 10.4 6.6 11.6Z" }].map(m => Object.assign({ paw: true }, m)) }), { fx: { glow: "#fff2c0" }, moves: ["pounds mochi"] })],
    ["Sakura red panda", merge(sp.redpanda("#b84a1e", "#2a1610"), merge(gear.flowers("#f0a0b8"), { fx: { spark: "petal" }, moves: ["petal shower"] }))],
    ["Aurora lynx", merge(sp.lynx("#b8aa98", "#4a6a7a"), { fx: { glow: "#80f0d0", spark: "sparkle" } })],
    ["Storm wolf", merge(sp.wolf("#4a5058", "#9aa4b0", "#2a2e34"), { body: [{ f: "#f2c14e", d: "M16 6.6L14.6 9.4H16L15 12L17.6 8.6H16.2L17.4 6.6Z" }], moves: ["calls lightning"] })],
    ["Firefly", merge({ fur: "#2a2420" }, { fx: { spark: "firefly", glow: "#d8f070" }, moves: ["shines"] })],
    ["Frost fox", merge(sp.fox("#f2f0ec", "#ffffff", "#c8d8e8"), { fx: { spark: "snow", glow: "#d0e8ff" }, moves: ["snow flurry"] })],
    ["Ember tiger", merge(sp.tiger("#c84a1a", "#2a1008"), { fx: { spark: "ember", glow: "#ff9a40" } })],
    ["Lucky cat", merge({ fur: "#f6f2ea" }, merge(pat.calico("#e09040", "#2a2420"), merge(gear.bell("#c0392b"), { moves: ["beckons"], still: BECKON }))), 1],
    ["Kelp otter", merge(sp.otter("#6a4a32", "#c8a888"), { body: [ // a frond of kelp over its shoulder and down its flank, its edges ruffled, a float at the top
        coat({ f: "#4a7a34", under: false, d: "M4.72 0.2Q5.41 -0.6 6.64 0.2L6.98 0.75L6.93 1.3L7.31 1.85L7.09 2.4L7.41 2.95L7.16 3.5L7.24 4.05L6.98 4.6L6.85 5.15L6.65 5.7L6.36 6.25L6.3 6.8L5.93 7.35L6.06 7.9L5.69 8.45L5.7 9L5.38 9.55L5.23 10.4L4.62 9.55L4.14 9L4.11 8.45L3.83 7.9L4.17 7.35L4.11 6.8L4.43 6.25L4.56 5.7L4.78 5.15L5.02 4.6L5.07 4.05L5.35 3.5L5.18 2.95L5.46 2.4L5.08 1.85L5.18 1.3L4.78 0.75L4.72 0.2Z" }), coat({ s: "#2e5224", w: 0.25, under: false, d: "M5.6 0L6.06 1.3L6.28 2.4L6.26 3.5L6 4.6L5.6 5.7L5.21 6.8L4.95 7.9L4.92 9L5.05 9.8" }), coat({ f: "#a08a3e", under: false, d: ell(5.6, 0.2, 0.75, 0.55) })], fx: { spark: "bubble" }, moves: ["blows bubbles"] })],
    ["Cloud cat", merge({ fur: "#fbfaf8", shade: "#e2e4ec" }, { body: [{ f: "#ffffff", d: ell(12, 7.4, 2, 1.4) + ell(17, 6.6, 2.4, 1.6) + ell(22, 7.8, 2, 1.4) }], fx: { float: true, alpha: 0.92 }, moves: ["floats off"] })],
    ["Pumpkin cat", merge({ fur: "#d9822b" }, { top: [{ f: "#e07b28", d: ell(6.5, 2.6, 3, 1.8) }, { s: "#b85d18", w: 0.4, d: "M5.4 1.2Q4.8 2.6 5.4 4M7.6 1.2Q8.2 2.6 7.6 4" }, { s: "#5d7a3a", w: 0.8, d: "M6.5 0.8L7 -0.4" }], fx: { spark: "leaf" }, moves: ["leaf fall"] })],
    ["Santa paws", merge(HOUSE, merge(gear.santa(), { fx: { spark: "snow" }, moves: ["snow flurry"] }))],
    ["Temple cat", merge({ fur: "#cdb08a", ear: "fox" }, { top: [{ s: "#e8b830", w: 0.9, d: "M2.4 10.8Q6.4 12.6 10.4 10.8" }, { f: "#4b84b6", d: ell(6.4, 12.2, 0.6, 0.6) }, { f: "#e8b830", d: ell(10.8, 5.4, 0.4, 0.4) }], fx: { glow: "#f2d27a" }, moves: ["shines"] })],
    ["Royal lion", merge(sp.lion("#d8a858"), gear.crown()), 1],
    ["Tea-time cat", merge({ fur: "#7f8a99" }, merge(gear.bowtie("#8a4a8a"), { top: [{ s: "#e8b830", w: 0.4, d: ell(8.1, 6.6, 1.5, 1.4) + "M9.6 6.8Q10.4 9.4 9.8 11.6" }], moves: ["sips tea"] }))]
];
legend.forEach(([n, s, w]) => add("legendary", n, s, w));

// mythic
const WING = "M16 7.2C15 4.6 16.6 2 20 1.2C19.6 2.4 20.2 3 21.4 3C21 3.8 21.4 4.6 22.6 4.8C21.4 5.8 20 6.8 18.6 7.6Z";
// a bird's wing folded at its side, held a little up: from the shoulder its arm rises to the wrist under rounded coverts (c),
// a row of secondaries (s) hangs from it to the back, and the long primaries (p) run from the wrist back to the rump, closed together, each
// feather its own leaf edged in line, as are the coverts, so it reads on a pale coat and a pale ground (fold: it stays
// along the back sitting, not tilted up, CafeCat). A dragon's: a membrane
// (c) on an arm and three long finger bones (line) to the scalloped trailing edge, a claw at the wrist
const leaf = (x0, y0, x1, y1, w) => {
    const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * w, ny = (x1 - x0) / l * w, f = x => +x.toFixed(2);
    return `M${x0} ${y0}Q${f((x0 + x1) / 2 + nx)} ${f((y0 + y1) / 2 + ny)} ${x1} ${y1}Q${f((x0 + x1) / 2 - nx)} ${f((y0 + y1) / 2 - ny)} ${x0} ${y0}Z`;
};
const birdWing = (c, s, p, line) => [
    { f: p, s: line, w: 0.18, fold: 1, d: [[19.6, 5.6, 26.8, 5.9], [19, 5.1, 26.6, 5.2], [18.4, 4.6, 26.2, 4.5], [17.8, 4.2, 25.6, 3.8]].map(([x0, y0, x, y]) => leaf(x0, y0, x, y, 0.85)).join("") },
    { f: s, s: line, w: 0.18, d: [[21, 5.6, 25, 6.9], [19.4, 5.6, 23.3, 7.3], [17.8, 5.7, 21.5, 7.6], [16.2, 5.8, 19.7, 7.8], [14.6, 6, 17.9, 8]].map(([x0, y0, x, y]) => leaf(x0, y0, x, y, 0.95)).join("") },
    { f: c, s: line, w: 0.22, d: "M12.6 8.4C12.2 5.9 13.6 4 16.2 3.7C18.6 3.4 21.2 3.8 23.4 5C21.4 5.9 19.4 6.4 17.2 6.9C15.6 7.3 14 7.9 12.6 8.4Z" },
    { s: line, w: 0.25, d: "M14 6.4Q15 6.9 16 6.4Q17 6.8 18 6.3Q19 6.6 20.2 6M14.8 5Q15.8 5.4 16.8 4.9Q17.8 5.2 19 4.8" }];
// a firebird's wing folded along its upright body (CatMoves.js shapes fowl): the bird's wing turned down from where it
// joins the shoulder, its tips laid back over the root of the tail
const foldWing = (c, s, p, line) => birdWing(c, s, p, line).map(m => Object.assign({}, m, { d: m.d.replace(/(-?\d*\.?\d+) (-?\d*\.?\d+)/g, (_, x, y) => {
    const a = 14 * Math.PI / 180, u = x - 12.6, v = y - 8.4;
    return r2(12.6 + u * Math.cos(a) - v * Math.sin(a)) + " " + r2(8.4 + 1.5 + u * Math.sin(a) + v * Math.cos(a));
}) }));
// a firebird's crest, behind its head in profile (in place of ears, which turn as they twitch): plumes of different
// lengths grown from the back of its head and swept back, each a curved blade bent up (plume), and their paler hearts
const plume = (x0, y0, x1, y1, w, b) => {
    const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * w, ny = (x1 - x0) / l * w, mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - b;
    return `M${x0} ${y0}Q${r2(mx + nx)} ${r2(my + ny)} ${x1} ${y1}Q${r2(mx - nx)} ${r2(my - ny)} ${x0} ${y0}Z`;
};
const CRESTS = [[7.4, 3.6, 15.4, -3.4, 2.2, 1.2], [9.2, 4.2, 17.6, -0.4, 2, 1], [10.4, 5.4, 16.2, 3, 1.6, 0.6], [5.8, 3.4, 10.4, -1.2, 1.4, 0.6]];
const CREST = CRESTS.map(q => plume(...q)); // one mark each: they cross
const CREST_IN = CRESTS.map(([x0, y0, x1, y1, w, b]) => plume(x0 + (x1 - x0) * 0.3, y0 + (y1 - y0) * 0.3, x0 + (x1 - x0) * 0.85, y0 + (y1 - y0) * 0.85, w * 0.4, b * 0.5));
// a koi's fins: its dorsal fin, a clear front edge and then long and low along the back, its rays (on the body, uv: x along it,
// 0 the neck .. 20 the rump, y below 0 above the back); its pectoral fin, a paddle folded back against its belly from behind the
// gill (uv too: it follows the body as it tilts, and lying it stays on the floor)
const KOI_DORSAL = "M5 0.6L5.6 -2.2Q6.4 -2 8 -1.6Q11.6 -1 15 -0.5Q16.6 -0.2 17.6 0.6Z";
const KOI_RAYS = "M5.9 0.3L6.2 -1.8M7.6 0.3L7.9 -1.4M9.4 0.3L9.7 -1.1M11.2 0.3L11.5 -0.8M13 0.3L13.3 -0.6M14.8 0.3L15.1 -0.4";
const KOI_PECTORAL = "M0.6 6.2Q3 6.6 5.2 8.8Q6.2 10 5.8 10.5Q3.6 10.3 2.2 9Q0.9 7.8 0.6 6.2Z";
// the edge of its gill cover, a soft curve on the front of the body (head pixels)
const KOI_GILL = "M8.7 5.4Q10.4 7.9 8.6 10.8";
// its scales: rows of small arcs down the flank, bowed toward the tail (uv)
const KOI_SCALES = [2.4, 4.2, 6, 7.8].map((v, r) => Array.from({ length: 10 }, (_, i) => { const u = r2(3 + i * 1.5 + (r % 2) * 0.75); return `M${u} ${r2(v - 0.9)}Q${r2(u + 0.9)} ${v} ${u} ${r2(v + 0.9)}`; }).join("")).join("");
// a griffin's: the same wing, grown taller and a little longer from where it joins the shoulder, so it reads at 1x
const bigWing = (c, s, p, line) => birdWing(c, s, p, line).map(m => Object.assign({}, m, { d: m.d.replace(/(-?\d*\.?\d+) (-?\d*\.?\d+)/g, (_, x, y) => r2(12.6 + (x - 12.6) * 1.35) + " " + r2(8.4 + (y - 8.4) * 1.3)) }));
// a griffin's face: one brow ridge over its eye sloping down to the beak (its ruffled nape is the eagle skull's hackles)
const EAGLE_BROW = "M9 3.9Q6.6 3.5 4.6 4.5Q3.2 5.3 2.4 6.9Q3.8 5.9 5 5.4Q6.8 4.7 9 4.7Z";
// a horse's mane (the unicorn's, the kirin's: CatMoves.js shapes steed): locks laid along the crest of its neck from
// the poll down to the withers, a, b, c from the top edge in, in the head's pixels
const horseMane = (a, b, c) => [{ f: a, d: "M9.2 0.8Q12.6 1.4 14.6 4Q15.8 5.6 16.8 7.6L15 7.2L15.2 8.4Q13.4 6.8 12.2 5.6Q11 4.4 10.4 3.6Z" },
    { f: b, d: "M10.2 2Q12.8 3 14.4 5.4Q15.2 6.6 15.6 8.2Q14.2 7.2 13.2 6.2Q12 5 10.8 4.2Z" }, { f: c, d: "M10.6 3.2Q12.6 4.4 13.6 6.2Q14 7 14.2 8Q13.2 7.2 12.4 6.4Q11.6 5.6 10.8 5Z" }];
// a fairy's wings, a dragonfly's: two clear pairs rising up and back from the shoulder, a long forewing and a rounder
// hindwing, veined and edged in v so they read on any ground
const fairyWing = (c, v) => [
    { f: c, o: 0.55, d: "M16.6 7.4C16 4.4 17.6 0.8 21.4 -0.4C22.6 -0.6 23 0.4 22.2 1.6C20.8 3.8 18.8 5.8 17.4 7.6ZM17 7.6C18.6 5.6 21.6 4.6 23.8 5.2C24.8 5.6 24.6 6.6 23.4 7.2C21.6 8 19.4 8 17.4 7.9Z" },
    { s: v, w: 0.2, d: "M16.6 7.4C16 4.4 17.6 0.8 21.4 -0.4C22.6 -0.6 23 0.4 22.2 1.6C20.8 3.8 18.8 5.8 17.4 7.6M17 7.6C18.6 5.6 21.6 4.6 23.8 5.2C24.8 5.6 24.6 6.6 23.4 7.2C21.6 8 19.4 8 17.4 7.9" },
    { s: v, w: 0.13, o: 0.8, d: "M17 7.2Q18.4 3.8 21.6 0.4M17.8 5.6Q19.4 4.4 21.4 3.6M18.2 4.2L19.6 1.6M17.4 7.7Q20.4 6.2 23.8 6M19.6 7.3L21.2 5.3M21.4 7.4L22.8 6" },
    { f: v, d: "M16.2 7.6C16.2 6.8 17.6 6.8 17.6 7.6C17.6 8.2 16.2 8.2 16.2 7.6Z" }];
const batWing = (c, line) => [
    { f: c, d: "M17 7.4L20.6 1.4L28.4 3.6Q26.6 4.3 27 6.1Q25.1 5.9 24.2 7.5Q21 7 17.6 8.2Z" },
    { s: line, w: 0.45, d: "M17.2 7.3L20.6 1.4L28.4 3.6M20.6 1.4L27 6.1M20.6 1.4L24.2 7.5" }, { f: line, d: "M20.4 1.6L20 0.4L21.1 1.2Z" }];
// a nemes: the pharaoh's striped headcloth over the crown down to a band on the brow, flared out behind the temples and
// falling in two lappets beside the face; c its ground, b its stripes
function nemes(c, b) {
    const xl = y => y < 8.2 ? 1.2 - 1.8 * (y - 4.4) / 3.8 : 0.6 - 0.4 * (y - 8.6) / 4.8;
    const st = [5.1, 6.1, 7.1, 8, 9.1, 10.3, 11.4, 12.5].map(y => { const a = r2(xl(y) + 0.15), z = r2(13 - xl(y) - 0.15); return y < 9.5 ? `M${a} ${y}L${z} ${y}` : `M${a} ${y}L2.5 ${y}M10.5 ${y}L${z} ${y}`; }).join("");
    return { ear: "none",
        behind: [{ f: c, s: darker(b, 0.2), w: 0.25, d: "M1.2 4.4Q6.5 0.4 11.8 4.4L13.6 8.2L12.4 8.6L12.8 13.4L10.4 13.4L10.2 9.6L2.8 9.6L2.6 13.4L0.2 13.4L0.6 8.6L-0.6 8.2Z" }, { s: b, w: 0.45, d: st }],
        top: [{ f: c, s: darker(b, 0.2), w: 0.2, d: "M1.6 5Q1.8 2.2 6.5 1.6Q11.2 2.2 11.4 5Q6.5 3.8 1.6 5Z" }, { s: b, w: 0.4, d: "M2.1 4.1Q6.5 2.9 10.9 4.1M3 3Q6.5 2 10 3" },
            { s: darker(c, 0.25), w: 0.5, d: "M1.6 5Q6.5 3.8 11.4 5" }, { f: b, d: "M6.5 4.4Q5.9 3.6 6.5 2.6Q7.1 3.6 6.5 4.4Z" }] };
}
// a kirin's horns: two short smooth ones, a gap between them, each tapering back from the brow over the poll, as a
// qilin's are drawn, not a stag's tall branched antlers; its beard: a small point under the chin; its scales: rows of
// them along the back and flank
const KIRIN_HORN = "M6.3 3.1Q6.2 0.6 10.6 -1.2Q7.8 0.9 7.9 2.9Z", KIRIN_HORN_FAR = "M8.8 2.8Q8.9 0.6 12.8 -0.6Q10.2 1.2 10.2 2.6Z";
const KIRIN_BEARD = "M2.6 11.2Q2.9 12.8 3.5 14.2Q3.9 12.8 4.8 11.5Z";
const scaleRow = (y, x0, x1) => { let d = ""; for (let x = x0; x < x1 - 0.1; x += 1.6) d += `M${r2(x)} ${y}Q${r2(x + 0.8)} ${r2(y + 1.1)} ${r2(x + 1.6)} ${y}`; return d; };
const KIRIN_SCALES = scaleRow(1.4, 3.2, 17.6) + scaleRow(3, 4, 16.8) + scaleRow(4.6, 4.8, 16) + scaleRow(6.2, 5.6, 15.2);
// horns that read on any coat: on a pale one darker than it, on a dark one paler, edged all round
const beastHorns = c => { const h = lum(c) > 0.55 ? mix(c, "#6a5038", 0.5) : lighter(c, 0.4), g = gear.horns(h); return { top: [Object.assign({}, g.top[0], { s: darker(h, 0.45), w: 0.3 })].concat(g.top.slice(1)) }; };
// spooky: a leg that fades to nothing (CatLeg's gradient to a clear colour), a dark round mouth; a skeleton's bones; a mummy's wraps
const CLEAR = "#00000000", BONE = "#ece6da";
const ghostly = { stripes: false, plan: "ghost", legs: [CLEAR, CLEAR], paw: CLEAR, dark: "#9aa0b8" }; // a friendly cat's mouth: a banshee's wail and a wisp's O are their own
const bones = { stripes: false, nose: "#141216", eye: "#141216", iris: "#141216", paw: "#cfc8ba", tail: { ring: BONE, w: 2.2 },
    body: [{ f: BONE, uv: true, d: [1, 2.6, 4.2, 5.8, 7.4, 9, 10.6, 12.2, 13.8].map(u => ell(u, 0.9, 0.55, 0.5)).join("") },
        { s: BONE, w: 0.8, uv: true, d: [2.4, 4.2, 6, 7.8, 9.6].map(u => `M${u} 1.4Q${r2(u + 1.6)} 4.4 ${r2(u + 0.6)} 7.4`).join("") },
        { f: BONE, uv: true, d: "M15 0.6Q17.6 0.2 19.8 1.2Q20 3.6 18.6 5Q17.4 4.2 16.4 5.2Q15 3.2 15 0.6Z" }, { f: "#141216", uv: true, d: ell(17.5, 2.6, 0.65, 0.8) }],
    leg: [{ up: true, s: BONE, w: 0.75, d: "M2 0H8.4" }, { up: true, f: BONE, d: ell(8.6, 0, 1.1, 2.2) + ell(1.6, 0, 0.9, 1.8) },
        { s: BONE, w: 0.6, d: "M0.6 -1H8.6M0.6 1H8.6" }, { f: BONE, d: ell(0.6, 0, 0.9, 2.6) + ell(9, 0, 0.8, 2.4) }],
    head: [{ f: BONE, d: "M2 6.4C2 3.6 4.2 2.9 6.4 2.9C8.8 2.9 10.9 3.9 10.9 6.6C10.9 8.2 10.1 9 9 9.5L8.4 11.6H3.6L3.2 9.6C2.4 9 2 7.8 2 6.4Z" },
        { f: "#141216", d: ell(4.3, 6.6, 1.4, 1.35) + ell(8.1, 6.6, 1.4, 1.35) + "M5 8.3L4.3 9.5H5.7Z" },
        { s: "#141216", w: 0.28, d: "M3.8 10.5H8.2M4.7 10V11.2M5.7 10V11.2M6.7 10V11.2M7.6 10V11.2" }] };
const wraps = (c, l) => { const B = darker(c, 0.1), E = darker(c, 0.45), strip = (x, w, k, n, y0, y1) => Array.from({ length: n }, (_, i) => { const a = x + i * w; return `M${r2(a)} ${y0}H${r2(a + w * 0.55)}L${r2(a + w * 0.55 + k)} ${y1}H${r2(a + k)}Z`; }).join("");
    return { stripes: false, fur: c, shade: darker(c, 0.16), paw: darker(c, 0.08), tail: { ring: l }, // each strip edged a shade darker (E), so the wraps read on a pale ground
        body: [{ f: B, s: E, w: 0.3, uv: true, d: strip(-3, 2.6, 3, 9, -0.3, 10.6) }, { s: l, w: 0.3, uv: true, d: "M-1.6 -0.3L2.4 10.6M3.6 -0.3L7.6 10.6M8.8 -0.3L12.8 10.6M14 -0.3L18 10.6" },
            { f: c, s: l, w: 0.3, uv: true, d: "M9.4 -0.3H11L8.6 10.6H7Z" }],
        leg: [{ up: true, f: B, s: E, w: 0.3, d: strip(0, 2.6, 1.2, 4, -5, 5) }, { f: B, s: E, w: 0.3, d: strip(0, 2.4, 1, 4, -5, 5) }, { s: l, w: 0.3, d: "M1.4 -5L2.4 5M4 -5L5 5M6.6 -5L7.6 5" }],
        head: [{ f: B, s: E, w: 0.3, d: "M1.6 3.8L11.6 3L11.6 4.4L1.4 5.2ZM1.4 8.2L11.6 7.4V8.8L1.6 9.6ZM2.4 10.4L10.6 9.8L10 11L3.2 11.6Z" },
            { s: l, w: 0.3, d: "M2.8 4.85L10 4.3M2.4 8.8L10.6 8.2M3.4 10.9L9.6 10.5" }, { f: darker(c, 0.24), d: "M2.8 5.4L9.8 4.9L9.9 8L2.8 8.4Z" }] }; };
const FEATHER = "M16 7.4C14.6 4.6 15.6 2 18.4 1C18.4 2 19.2 2.6 20.2 2.4C20 3.4 20.8 4 21.8 3.8C21.4 5 22.4 5.8 23.4 5.8C21.6 7 19.6 7.8 17.4 8Z";
// a wyrm's build: a long low serpent's body on four short legs (CatMoves.js shapes serpent), a dragon's head in profile
// with one eye (skulls wyrm), a long tail out behind in a hump (tail carry serpent)
// and a row of spines along its back from the shoulders to the rump
const WYRM_RIDGE = c => coat({ f: c, under: false, d: "M1 0.3" + Array.from({ length: 13 }, (_, i) => { const u = 1 + i * 1.45; return `L${r2(u + 0.45)} ${r2(-1.3 + i * 0.05)}L${r2(u + 1.45)} 0.3`; }).join("") + "Z" });
const WYRM = { body: { shape: "serpent", depth: 1 }, legs: { len: 0.4, paw: 0.8 }, head: { k: 0.68, skull: "wyrm", eyes: 1, eye: "round", eyeK: 0.9, eyeX: 3, eyeY: 0, muzzle: 0.55, slant: 0 },
    tail: { len: 1.2, carry: "serpent" } };
const mythic = [
    ["Dragon", { fur: "#4a8a5a", shade: "#2e5e3a", inner: "#c8d890", iris: "#f2c14e", ear: "frill", earIn: "#c8d890", stripes: false, plan: "dragon", tail: { ring: "#2e5e3a", tip: "#2e5e3a" },
        back: batWing("#3a7048", "#24442c"),
        body: [{ f: "#2e5e3a", d: "M12 6.4L13 4.8L14 6.2L15 4.6L16 6L17 4.6L18 6.2L19 5L20 6.6Z" }, { f: "#c8d890", o: 0.7, d: "M9 12.6Q14 15 20 13.6Q16 15.6 10 14.4Z" }],
        top: [{ f: "#e8dcc0", s: "#a89878", w: 0.2, d: "M3.8 3.4Q2.4 0.4 0.4 -0.8Q3 -0.4 5 2.6ZM8.8 2.8Q10.4 -0.4 12.8 -1.2Q11.4 0.8 10.6 3.4Z" }], moves: ["breathes fire", "takes flight"] }],
    // a white fox spirit: nine brushes tipped in flame, red sweeps from the eyes and a flame on the brow, a red cord and bell
    ["Kitsune", { fur: "#f6efe4", inner: "#ffffff", nose: "#2a1a14", ear: "fox", earIn: "#d8473a", stripes: false, plan: "kitsune", tail: { w: 3.4, tip: "#e2502e", n: 9 },
        head: [{ f: "#ffffff", d: MUZZLE }, { s: "#c9b9a6", w: 0.45, d: "M2.2 10.3Q4.2 11.7 6.9 11.2M7.5 10.9Q9.6 10.3 10.6 8.4" },
            { f: "#d63a3a", d: "M3.2 6.3Q1.8 6 1 4.3Q2.6 5.1 4 5.2Q3.9 6 3.2 6.3ZM9.5 6.2Q10.9 5.9 11.7 4.2Q10.1 5 8.7 5.1Q8.8 5.9 9.5 6.2Z" },
            { f: "#d63a3a", d: "M6.5 5.4Q5.3 4.5 5.8 3.2Q6.1 2.4 6.7 1.9Q6.7 2.9 7.3 3.5Q7.8 4.4 6.5 5.4Z" }],
        top: [{ s: "#c8352a", w: 0.9, d: "M2.4 10.8Q6.4 12.6 10.4 10.8" }, 
            { f: "#e8b830", s: "#a07818", w: 0.25, d: ell(6.4, 12.4, 0.85, 0.85) }, { s: "#a07818", w: 0.25, d: "M5.7 12.5H7.1" }],
        fx: { spark: "foxfire" }, moves: ["foxfire", "nine-tail fan"] }],
    ["Ghost", merge(ghostly, { fur: "#eef0f4", shade: "#c8ccd8", inner: "#ffffff", eye: "#2a2a44", iris: "#2a2a44", nose: "#b8bccc", fx: { alpha: 0.82, float: true, glow: "#c8d8ff" }, moves: ["boo", "fades through the bar", "floats off"] })],
    // a robot, built from parts: rounded panels on its body, bolted joints at the shoulders, hips, elbows and knees, plate
    // ears with vent slots, a domed crown, a dark visor with two round lenses in it, a square jaw plate with a grille under it, a
    // tapering metal tail of short links with thin joints ending in a cap (plans tail.links), one green status light on its shoulder
    ["Robot", { fur: "#a8b0b8", shade: "#78808a", inner: "#c4ccd4", eye: "#40e0f0", iris: "#40e0f0", nose: "#4a525c", paw: "#5a626c", ear: "plate", earIn: "#4a525c", dark: "#1a2026", stripes: false,
        planOver: { head: { whiskers: 0, eye: "round" }, tail: { taper: 0.6, links: 1 } }, tail: { c: "#a8b0b8", ring: "#3a424c" },
        body: [coat({ f: "#b4bcc4", s: "#4a525c", w: 0.45, d: rrect(0.6, 0.8, 9.4, 9.4, 1.4) + rrect(10.2, 0.8, 19.4, 9.4, 1.4) }), coat({ s: "#d4dce4", w: 0.3, d: "M1.4 1.6H8.4M11 1.6H18.4" }),
            coat({ f: "#4a525c", d: [[1.8, 8.2], [8.2, 8.2], [11.4, 8.2], [18.2, 8.2]].map(([u, v]) => ell(u, v, 0.3, 0.3)).join("") }), coat({ f: "#6ad05a", s: "#2a5a2a", w: 0.15, d: ell(7.6, 2.8, 0.5, 0.5) })],
        head: [{ f: "#1a2026", d: "M1.8 5.3Q6.5 4.4 11.2 5.3Q11.7 6.6 11.2 7.9Q6.5 8.8 1.8 7.9Q1.3 6.6 1.8 5.3Z" }, { s: "#5a626c", w: 0.35, d: "M1.4 8.8Q2.2 10.8 4.4 11.8M11.6 8.8Q10.8 10.8 8.6 11.8" },
            { f: "#4a525c", d: ell(1.5, 9, 0.4, 0.4) + ell(11.5, 9, 0.4, 0.4) },
            { s: "#5a626c", w: 0.35, d: "M2.2 4.8Q6.5 1.8 10.8 4.8" }, { f: "#c4ccd4", s: "#4a525c", w: 0.35, d: rrect(2.6, 8.5, 10.4, 12, 1) }, { s: "#4a525c", w: 0.3, d: "M4.4 10.9H8.6M4.4 11.4H8.6" }],
        leg: [{ up: true, f: "#5a626c", s: "#d0d8e0", w: 0.3, d: ell(0.9, 0, 1.4, 1.4) }, { up: true, f: "#d0d8e0", d: ell(0.9, 0, 0.4, 0.4) }, { f: "#5a626c", s: "#d0d8e0", w: 0.3, d: ell(0.2, 0, 1, 1) }],
        moves: ["reboot", "scans"] }],
    ["Galaxy", { fur: "#2a2a5a", shade: "#1a1a3a", inner: "#5a4a9a", eye: "#f0e8ff", nose: "#c8b8ff", stripes: false,
        body: [{ f: "#ffffff", d: ell(12, 8, 0.3, 0.3) + ell(15.4, 7, 0.25, 0.25) + ell(18, 9.6, 0.35, 0.35) + ell(21, 8, 0.25, 0.25) + ell(23.6, 11.4, 0.3, 0.3) + ell(14, 12, 0.25, 0.25) }, { f: "#806ac8", o: 0.5, d: ell(18, 9, 4, 1.6) }],
        head: [{ f: "#ffffff", d: ell(5.6, 4, 0.25, 0.25) + ell(9.6, 5.6, 0.3, 0.3) }], fx: { spark: "star" }, moves: ["wish star"] }],
    ["Phoenix", { fur: "#e0502a", shade: "#b02a1a", inner: "#f8c040", iris: "#f8c040", nose: "#f0b030", paw: "#e8a030", ear: "none", behind: CREST.map(d => ({ f: "#e0502a", d })).concat(CREST_IN.map(d => ({ f: "#f8c040", d }))), stripes: false, plan: "phoenix",
        tail: { w: 1.5, c: "#f08a2a", tip: "#f8d040", n: 3 }, back: foldWing("#e8602a", "#f08a2a", "#f8c040", "#b02a1a"),
        body: [{ f: "#f8c040", o: 0.55, d: "M8.6 12.4Q11 15 15 14.2Q11.4 15.8 9 14.6Z" }], fx: { spark: "ember", glow: "#ffb040" }, moves: ["rises from the ashes", "takes flight", "breathes fire"] }],
    // a white horse with a spiral horn, gold hooves and a mane of three pastel locks falling down its neck
    ["Unicorn", { fur: "#f6f2fa", shade: "#d8d0e8", inner: "#f8d8e8", nose: "#c8a8c0", eye: "#1e1414", iris: "#3a2a24", paw: "#e8c860", ear: "pony", earIn: "#f8d8e8", stripes: false, plan: "unicorn", tail: { w: 1.9, c: "#c8a0e0", tip: "#a0c8f0" },
        behind: horseMane("#f0a0c0", "#a0c8f0", "#c8a0e0"),
        top: [{ f: "#f0a0c0", d: "M9 1.8Q7.6 2.2 7 3.4Q8.2 2.8 9.6 2.8Z" }, { f: "#e8c860", s: "#c09838", w: 0.2, d: "M6.6 2.9L5 -2.4L7.9 2.3Z" }], fx: { spark: "sparkle" }, moves: ["horn sparkle", "rainbow sneeze"] }],
    ["Rainbow", { fur: "#e06a8a", stripes: false, fx: { hue: true, spark: "sparkle" }, moves: ["rainbow sneeze"] }],
    ["Golden", { fur: "#e8b830", shade: "#b8861c", inner: "#f8e090", iris: "#fff2b0", fx: { glow: "#ffe9a0", spark: "sparkle" }, moves: ["shines"] }, 1],
    ["Void", { fur: "#0c0a14", shade: "#1c1830", inner: "#2a2040", eye: "#b070ff", nose: "#b070ff", iris: "#b070ff", stripes: false, fx: { glitch: true, glow: "#5a2aa0" }, moves: ["glitches out", "opens a portal"] }, 0.1]
];
mythic.forEach(([n, s, w]) => add("mythic", n, s, w));

// ---- more shapes, for the tins after the first 300 ----
// a five-point star at cx, cy; a heart of scale k (1 is 4 px tall) with its middle at x, y
function starP(cx, cy, r, k) {
    let d = "";
    for (let i = 0; i < 10; i++) {
        const a = Math.PI * i / 5 - Math.PI / 2, q = i % 2 ? r * k : r;
        d += (i ? "L" : "M") + (cx + q * Math.cos(a)).toFixed(2) + " " + (cy + q * Math.sin(a)).toFixed(2);
    }
    return d + "Z";
}
function hp(x, y, k) {
    const f = n => +n.toFixed(2);
    return `M${f(x)} ${f(y + 2 * k)}L${f(x - 1.9 * k)} ${f(y)}A${f(1.1 * k)} ${f(1.1 * k)} 0 1 1 ${f(x)} ${f(y - 1.4 * k)}A${f(1.1 * k)} ${f(1.1 * k)} 0 1 1 ${f(x + 1.9 * k)} ${f(y)}Z`;
}
const COLLAR = "M2.4 10.8Q6.4 12.4 10.4 10.8";
ears.fennec = { L: "M2.6 5.4L0.4 -2.2L6 2.8Z", Li: "M3 4.4L1.3 -0.8L5 2.8Z" };
ears.fennec.R = mx(ears.fennec.L);
ears.fennec.Ri = mx(ears.fennec.Li);
Object.assign(pat, {
    van: c => ({ stripes: false, earC: c, tail: { c }, head: [{ f: c, d: "M1.5 7.2C1.5 5.6 2.2 4.6 3 4.1C4.1 3.1 5.3 2.8 6.6 2.8C8 2.8 9.3 3.2 10.1 4.2C11 5.2 11.6 6.6 11.5 8C10.8 7.4 10 6 9 5.2C8.2 4.7 7.4 4.8 6.9 5.1L6.5 3.9L6.1 5.1C5.4 4.8 4.4 4.8 3.6 5.2C2.6 5.8 2 6.4 1.5 7.2Z" }],
        body: [coat({ f: c, d: "M11.6 0.1Q14.4 -0.2 16.6 0.4Q17.2 2 16.2 3.2Q14 3.8 12.4 2.8Q11.2 1.6 11.6 0.1Z" })] }),
    bicolor: () => ({ stripes: false, paw: W, sock: W, body: [coat({ f: W, d: "M0 3Q2.4 4.6 4 6.4Q7 7.4 11 7.2Q16 7 20 8L20 10.5L0 10.5Z" })],
        leg: [whiteSock(0.6, 0.45, false), whiteSock(1.6, 1, false), whiteSock(3.4, 0.45, true), whiteSock(4.4, 1, true)],
        head: [{ f: W, d: THROAT }, { f: W, d: MUZZLE }] }),
    // a bandit's mask: round each eye, out to the cheeks, pinched over the bridge of the nose
    mask: c => ({ stripes: false, tail: { ring: c }, head: [{ f: c, d: "M0.9 6.4Q2.2 4.8 4.2 5.2Q5.6 5.6 6.5 6.2Q7.4 5.6 8.8 5.2Q10.8 4.8 12.1 6.4Q11.8 8.4 10.2 8.6Q8.4 8.7 7.2 7.6L6.5 7.2L5.8 7.6Q4.6 8.7 2.8 8.6Q1.2 8.4 0.9 6.4Z" }] }),
    // a harlequin: a van with a few big patches on the back, not a dotting all over
    harlequin: c => merge(pat.van(c), Object.assign(pat.calico(c, c), { head: NONE })),
    // agouti: each hair banded, so the coat shades darker towards the spine, no marks down the flank; faint bars on the legs
    ticked: t => ({ stripes: false, tail: { tip: t }, body: [coat({ f: t, o: 0.22, d: spine(0.4, 20, 4.4) }), coat({ f: t, o: 0.5, d: spine(0.4, 20, 2) })],
        leg: [{ s: t, w: 0.45, o: 0.5, up: true, hind: true, d: bands([3, 6]) }, { s: t, w: 0.35, o: 0.45, hind: false, d: bands([4.4]) }],
        head: [{ s: t, w: 0.45, d: "M5.6 3.4L5.9 4.6M7.4 3.4L7.1 4.6" }] }),
    blaze: () => ({ stripes: false, paw: W, body: [chest(W)], head: [{ f: W, d: THROAT }, { f: W, d: "M6.5 2.6L7.4 5.6L8 8L6.5 9.4L5 8L5.6 5.6Z" }, { f: W, d: MUZZLE }] })
});
Object.assign(gear, {
cap: c => ({ top: [{ f: c, s: darker(c, 0.45), w: 0.3, d: "M2.8 5Q2.6 1.2 6.5 1Q10.4 1.2 10.8 5Z" }, { f: darker(c, 0.18), d: "M7.6 1.1Q10.4 1.5 10.8 5H8.8Q9.2 2.6 7.6 1.1Z" }, { s: darker(c, 0.35), w: 0.3, d: "M6.5 1Q7.2 2.8 6.9 4.6" }, { f: darker(c, 0.3), d: ell(6.5, 1, 0.6, 0.35) },
        { f: darker(c, 0.15), s: darker(c, 0.45), w: 0.3, d: "M-1.4 6.1Q-0.3 4.1 2.6 4L7.6 4.6Q7.8 5.4 7.2 5.5Q2.9 4.9 0.2 6Q-0.8 6.5 -1.4 6.1Z" }] }),
    // a silk top hat: the crown flares a little to its lit top, shadowed on the far side, its band in c, its brim curled up at the sides
    tophat: c => ({ top: [{ f: "#262120", d: "M3.7 3.9L3.4 -2.1Q6.5 -2.8 9.6 -2.1L9.3 3.9Z" }, { f: "#151211", d: "M7.7 -2.5Q8.8 -2.4 9.6 -2.1L9.3 3.9Q8.5 4.1 7.9 4.1Z" },
        { f: "#3e3634", d: ell(6.5, -2.15, 3.1, 0.5) }, { f: c, d: "M3.55 2.1Q6.5 2.7 9.45 2.1L9.38 3.3Q6.5 3.9 3.62 3.3Z" }, { f: darker(c, 0.3), d: "M7.9 2.5Q8.8 2.4 9.45 2.1L9.38 3.3Q8.8 3.5 7.95 3.6Z" },
        { s: "#5e5550", w: 0.3, d: "M4.3 -1.5L4.45 1.9" }, { f: "#262120", d: "M1 3.9Q1.5 3.1 3.2 3.5Q6.5 4.1 9.8 3.5Q11.5 3.1 12 3.9Q11.2 5.1 6.5 5.1Q1.8 5.1 1 3.9Z" }, { s: "#5e5550", w: 0.35, d: "M1.5 4Q6.5 4.8 11.5 4" }] }),
    monocle: () => ({ top: [{ s: "#d8a830", w: 0.4, d: ell(8.1, 6.6, 1.6, 1.5) }, { f: "#30ffffff", d: ell(8.1, 6.6, 1.45, 1.35) }, { s: "#d8a830", w: 0.25, d: "M9.6 7.2Q10.6 9.6 9.2 11.4" }] }),
tie: c => ({ top: [{ f: c, s: darker(c, 0.45), w: 0.28, d: "M6 12.4H7.1L7.75 13.8L6.55 14.35L5.35 13.8Z" }, { f: darker(c, 0.2), d: "M6.55 12.5H7.05L7.65 13.75L6.55 14.25Z" }, { f: c, s: darker(c, 0.45), w: 0.28, d: "M5.6 11.5H7.5L7.15 12.5H5.95Z" }] }),
    straw: c => ({ top: [{ f: "#e8c878", d: ell(6.5, 3.8, 6.4, 1.2) }, { f: "#e8c878", d: "M3.6 3.6C3.6 0.6 9.4 0.6 9.4 3.6Z" }, { f: c, d: "M3.6 2.6H9.4V3.4H3.6Z" }] }),
    // a cowboy hat: the crown with a soft crease along its top, shadowed on the far side, a dark band, the brim rolled up at the sides
    cowboy: c => ({ top: [{ f: c, d: "M3.2 4.2Q2.8 1.4 3.7 0Q5 -0.4 6.5 0.1Q8 -0.4 9.3 0Q10.2 1.4 9.8 4.2Z" }, { f: darker(c, 0.22), d: "M6.5 0.1Q8 -0.4 9.3 0Q10.2 1.4 9.8 4.2H7.6Q7.9 2 6.5 0.1Z" },
        { s: lighter(c, 0.22), w: 0.3, d: "M4.2 3.4Q3.8 1.6 4.4 0.4" }, { f: darker(c, 0.5), d: "M3.25 2.9Q6.5 3.4 9.75 2.9V3.9Q6.5 4.4 3.25 3.9Z" },
        { f: c, d: "M0 3.2Q1 4.4 6.5 4.4Q12 4.4 13 3.2Q13.4 4.8 11.4 5.3Q6.5 6.2 1.6 5.3Q-0.4 4.8 0 3.2Z" }, { f: darker(c, 0.3), d: "M1.6 5.3Q6.5 6.2 11.4 5.3Q10 6 6.5 6.1Q3 6 1.6 5.3Z" }] }),
earmuffs: c => ({ top: [{ s: "#3a2c20", w: 1, d: "M2 5C2 -0.9 11 -0.9 11 5" }, { s: "#7a6450", w: 0.5, d: "M2 5C2 -0.9 11 -0.9 11 5" }, { f: mix(c, "#2a2420", 0.06), s: darker(c, 0.45), w: 0.3, d: ell(1.6, 5.6, 1.7, 1.8) + ell(11.4, 5.6, 1.7, 1.8) },
        { s: lighter(c, 0.4), w: 0.35, d: "M0.8 5Q1 4.5 1.5 4.4M10.6 5Q10.8 4.5 11.3 4.4" }, { s: darker(c, 0.25), w: 0.3, d: "M1.2 6.6Q1.8 6.8 2.3 6.4M11 6.6Q11.6 6.8 12.1 6.4" }] }),
    // a bib laid on the chest over the tops of the front legs (on the trunk, so it goes with it however it stands, sits or lies, on any build), a pocket
    // across it, its strap round the neck under the jaw, and the waist tie back along the flank to a bow with a hanging end
    apron: c => ({ body: [{ f: c, uv: true, d: "M0 1.6Q2.8 1.4 4.2 3Q5.4 6.4 5 10.5L0 10.5Z" }, { s: darker(c, 0.3), w: 0.25, uv: true, d: "M0.8 7.4H3.9" },
            coat({ s: darker(c, 0.3), w: 0.35, d: "M4.6 5.6Q7.6 5.2 10.2 5.6" }), coat({ f: darker(c, 0.3), d: "M10.4 5.6L9.6 5V6.2ZM10.4 5.6L11.2 5V6.2ZM10.3 5.7L10.6 7.4L10.9 7.3L10.6 5.7Z" })],
        top: [{ s: darker(c, 0.3), w: 0.45, d: "M2.6 10.6Q6.5 12.7 10.4 10.6" }] }),
headband: c => ({ top: [{ f: darker(c, 0.28), d: "M11 3.9L13.8 4.8L13.2 5.8L11 5ZM11 4.3L12.8 6.7L11.8 7.2L10.6 5.1Z" }, { f: c, s: darker(c, 0.45), w: 0.3, d: "M1.6 3.9Q6.5 2.4 11.4 3.9V5.3Q6.5 3.8 1.6 5.3Z" }, { s: lighter(c, 0.3), w: 0.3, d: "M2.2 4.2Q6.5 2.9 10.8 4.2" }] }),
    // the streak tin's: metal c, stone g
    // a band with a dark edge so it shows on a white or silver coat, the gem lit
    circlet: (c, g) => ({ top: [{ s: darker(c, 0.6), w: 1, d: "M1.8 4.4Q6.5 2.8 11.2 4.4" }, { s: c, w: 0.6, d: "M1.8 4.4Q6.5 2.8 11.2 4.4" }, { f: g && lighter(g, 0.2), s: darker(c, 0.6), w: 0.3, d: ell(6.5, 3.4, 0.85, 0.85) }] }),
    gemcollar: (c, g) => ({ top: [{ s: darker(c, 0.55), w: 1.1, d: COLLAR }, { s: c, w: 0.75, d: COLLAR }, { f: g && lighter(g, 0.15), s: darker(c, 0.55), w: 0.3, d: "M6.4 11.2L7.5 12.6L6.4 14L5.3 12.6Z" }] }),
    // a wreath set up between the ears and over their roots, open in the middle, well clear of the eyes: from a gold tie at
    // each root a gold stem runs up and out, three leaves along it pointing up and outward and one at its end; on a
    // ginger or brown coat a gilt leaf would vanish, so its leaves go green there (worn: green), the tie and stem stay gold
    laurel: c => (c = leafC(c), { top: [{ s: darker(GILT, 0.55), w: 0.5, d: LAUREL + mx(LAUREL) }, { s: GILT, w: 0.3, d: LAUREL + mx(LAUREL) },
        Object.assign({ f: c, s: darker(c, 0.55), w: 0.3, d: [[5.6, 3.9, 5.25, 2.35], [4.6, 3.66, 3.95, 2.1], [3.7, 3.2, 2.8, 1.85], [3.3, 2.85, 2.05, 2.4]]
            .map(q => leaf(...q, 0.75)).map(l => l + mx(l)).join("") }, c === GILT ? { green: "#4f8a3c" } : {}),
        { f: GILT, s: darker(GILT, 0.55), w: 0.3, d: ell(6.05, 3.95, 0.38, 0.32) + ell(6.95, 3.95, 0.38, 0.32) }] }),
    medal: (c, g) => ({ top: [{ s: g, w: 0.8, d: "M4.6 10.6L6.4 12.6L8.2 10.6" }, { f: c, s: darker(c, 0.3), w: 0.25, d: ell(6.4, 13.2, 1.1, 1.1) }] }),
    earring: (c, g) => ({ top: [{ s: c, w: 0.3, d: ell(10.8, 5.6, 0.5, 0.5) }, { f: g, d: ell(10.9, 6.6, 0.45, 0.6) }] }),
    // a tiara: a silver band rising to five points, the middle one tallest, a stone in each, the big one in g; worn
    // as an accessory (one colour) the metal stays silver and the stones take the colour
    tiara: (c, g) => { const m = g ? c : "#dcdce4", s = g ?? c;
        return { top: [{ f: m, d: "M2.3 4.3L2.9 2.6L4.2 3.3L5 1.6L6.5 -0.2L8 1.6L8.8 3.3L10.1 2.6L10.7 4.3Q6.5 3.5 2.3 4.3Z" }, { f: darker(m, 0.3), d: "M6.5 -0.2L8 1.6L8.8 3.3L10.1 2.6L10.7 4.3Q8.6 3.9 6.5 3.9Z" },
            { s: darker(m, 0.4), w: 0.2, d: "M2.3 4.3Q6.5 3.5 10.7 4.3" }, { f: s, d: ell(6.5, 2.1, 0.75, 0.9) + ell(4.4, 3.3, 0.35, 0.4) + ell(8.6, 3.3, 0.35, 0.4) }, { f: "#e0ffffff", d: ell(6.3, 1.8, 0.25, 0.3) }] }; },
halo: c => ({ top: [{ s: c, w: 1.5, o: 0.3, d: ell(6.5, -1, 3.2, 0.95) }, { s: c, w: 0.75, d: ell(6.5, -1, 3.2, 0.95) }, { s: lighter(c, 0.6), w: 0.3, d: "M3.6 -0.8Q4.4 -0.2 6.2 -0.1" }], fx: { glow: lighter(c, 0.4) } }),
    chain: c => (c = metalC(c), { top: [{ s: darker(c, 0.5), w: 0.6, d: ell(3, 11.32, 0.62, 0.4) + ell(4.1, 11.64, 0.62, 0.4) + ell(5.2, 11.83, 0.62, 0.4) + ell(6.4, 11.9, 0.62, 0.4) + ell(7.6, 11.83, 0.62, 0.4) + ell(8.7, 11.64, 0.62, 0.4) + ell(9.8, 11.32, 0.62, 0.4) }, { s: c, w: 0.32, d: ell(3, 11.32, 0.62, 0.4) + ell(4.1, 11.64, 0.62, 0.4) + ell(5.2, 11.83, 0.62, 0.4) + ell(6.4, 11.9, 0.62, 0.4) + ell(7.6, 11.83, 0.62, 0.4) + ell(8.7, 11.64, 0.62, 0.4) + ell(9.8, 11.32, 0.62, 0.4) }] }),
    // the holidays'
    // horns: two curved, ridged points; bat wings: the dragon's membrane wings, finger bones and all
    horns: c => ({ top: [{ f: c, d: "M2.6 4.2Q0.2 1.6 1.4 -3Q2.4 0.4 5.2 2.6ZM10.4 4.2Q12.8 1.6 11.6 -3Q10.6 0.4 7.8 2.6Z" }, { s: darker(c, 0.3), w: 0.3, d: "M1.6 1.4L2.8 0.8M1.4 -0.4L2.4 -0.8M11.4 1.4L10.2 0.8M11.6 -0.4L10.6 -0.8" }] }),
    batwings: c => ({ back: batWing(c, lum(c) < 0.25 ? lighter(c, 0.35) : darker(c, 0.35)) }),
    // a cape from the shoulders over the back and down the flank to a hem in soft folds, its high collar standing up
    // behind the head, a clasp at the throat
    cape: c => ({ body: [{ f: c, uv: true, d: "M0.4 -0.3Q7 -0.7 12.6 0.1Q13.6 3.6 14.1 7.3Q12.2 8 10.4 7.2Q8.4 8.2 6.4 7.3Q4.2 8.1 2.2 7.1Q1 3.4 0.4 -0.3Z" },
            { s: darker(c, 0.3), w: 0.35, uv: true, d: "M5.4 0.6Q6 4 6.4 7.2M9.8 0.5Q10.5 4 10.4 7.1" }],
        top: [{ s: darker(c, 0.3), w: 0.5, d: "M2.4 11.4Q6.5 13.6 10.6 11.4" }, { f: "#e8c050", d: ell(6.5, 12.6, 0.6, 0.6) }] }),
    // a vampire's cape: black, lined in c, from the shoulders over the back and the haunch to a hem in points that shows
    // the lining, its tall collar standing up behind the head, a gold clasp at the throat
    vampcape: c => { const L = lum(c) < 0.2 ? "#a01e30" : c, K = "#141016";
        return { body: [{ f: L, uv: true, d: "M0.2 -0.4Q9 -0.9 17.6 -0.2Q18.4 4.4 18.6 9.4L16.4 8.4L14.2 9.8L12 8.6L9.8 10L7.6 8.6L5.4 9.8L3.2 8.4L1.4 9.2Q0.6 4.4 0.2 -0.4Z" },
            { f: K, uv: true, d: "M0.2 -0.4Q9 -0.9 17.6 -0.2Q18.2 4 18.2 8.4L16.4 7.4L14.2 8.8L12 7.6L9.8 9L7.6 7.6L5.4 8.8L3.2 7.4L1.4 8.2Q0.6 4 0.2 -0.4Z" },
            { s: "#2e2830", w: 0.35, uv: true, d: "M5.4 0.6Q6 4.6 5.4 8.4M9.8 0.4Q10.4 4.8 9.8 8.6M14.2 0.4Q14.8 4.6 14.2 8.4" }],
        behind: [{ f: K, d: "M0.2 11.2Q-2.2 6 -1.4 1.2Q1.4 4.6 3.2 8.8ZM12.8 11.2Q15.2 6 14.4 1.2Q11.6 4.6 9.8 8.8Z" },
            { f: L, d: "M0.6 10.4Q-1.2 6.4 -0.8 2.6Q1.4 5.4 2.6 8.8ZM12.4 10.4Q14.2 6.4 13.8 2.6Q11.6 5.4 10.4 8.8Z" }],
        top: [{ s: K, w: 0.8, d: "M1.6 11.2Q6.5 13.6 11.4 11.2" }, { f: "#e8c050", s: "#8a6a20", w: 0.2, d: ell(6.5, 12.6, 0.7, 0.7) }] }; },
    fangs: () => ({ top: [{ f: W, d: "M4 10.05L4.4 11.2L4.8 10.05ZM5.2 10.05L5.6 11.2L6 10.05Z" }] }),
    // antlers: tall, branched, a tine forward and two up from each beam
antlers: c => ({ top: [{ s: darker(c, 0.45), w: 1.15, d: "M4 3.6Q3.6 1.4 2.2 -0.2Q1 -1.8 1.2 -4.4M3.2 1L0.6 0.2M1.6 -1.4L3.2 -3.6M8.8 3.6Q9.2 1.4 10.6 -0.2Q11.8 -1.8 11.6 -4.4M9.6 1L12.2 0.2M11.2 -1.4L9.6 -3.6" },
        { s: c, w: 0.7, d: "M4 3.6Q3.6 1.4 2.2 -0.2Q1 -1.8 1.2 -4.4M3.2 1L0.6 0.2M1.6 -1.4L3.2 -3.6M8.8 3.6Q9.2 1.4 10.6 -0.2Q11.8 -1.8 11.6 -4.4M9.6 1L12.2 0.2M11.2 -1.4L9.6 -3.6" }] }),
elfhat: c => ({ top: [{ f: c, s: darker(c, 0.45), w: 0.3, d: "M2.2 4.5Q4 -0.6 8.6 -1.9Q12.4 -2.6 13 0.2Q11 -0.5 9.8 0.8Q11.2 2.4 11.1 4.5Z" }, { f: darker(c, 0.2), d: "M9.4 0.4Q10.8 -0.8 13 0.2Q11 -0.5 9.8 0.8Q11.2 2.4 11.1 4.5H8.9Q9.6 2.2 8.2 1Z" },
        { f: darker(c, 0.3), s: darker(c, 0.45), w: 0.3, d: "M1.7 3.7Q6.5 4.3 11.5 3.7V5.2Q6.5 5.8 1.7 5.2Z" }, { f: "#f2c14e", s: "#8a6420", w: 0.25, d: ell(13, 0.5, 0.85, 0.85) }] }),
    wreath: c => ({ top: [{ s: "#3a7a3a", w: 1, d: COLLAR }, { f: c, d: ell(4, 11.6, 0.4, 0.4) + ell(6.4, 12.1, 0.45, 0.45) + ell(8.8, 11.6, 0.4, 0.4) }] }),
    // a jumper over the chest, shoulders and ribs to the waist, a ribbed hem before the haunch, a knitted zigzag
    // round it, and a rolled collar under the chin
    jumper: c => ({ stripes: false, body: [{ f: c, uv: true, d: "M-0.4 -0.2Q7 -0.6 13 -0.3Q13.6 5 13.3 10.3H-0.4Z" },
            { s: darker(c, 0.25), w: 0.3, uv: true, d: "M12.2 0V10.2M12.7 0V10.2" }, { s: W, w: 0.4, uv: true, d: "M0.4 5L1.8 4L3.2 5L4.6 4L6 5L7.4 4L8.8 5L10.2 4L11.6 5" }],
        top: [{ f: c, d: "M2 10.8Q6.5 13.8 11 10.8Q11.5 11.8 11.1 12.7Q6.5 15.6 1.9 12.7Q1.5 11.8 2 10.8Z" }, { s: darker(c, 0.25), w: 0.3, d: "M2.6 12Q6.5 14.4 10.4 12" }] }),
    hearthead: c => ({ top: [{ s: "#2a2420", w: 0.4, d: "M2 4.6C2 1 11 1 11 4.6M4.4 2.2L3.6 -0.4M8.6 2.2L9.4 -0.4" }, { f: c, d: hp(3.6, -0.6, 0.5) + hp(9.4, -0.6, 0.5) }] }),
    // a cupid's: one small wing raised from the shoulder and swept up and back, four long primaries fanned out from under
    // rounded coverts, each feather its own leaf edged dark, so the rows read and the wing holds on a pale coat and ground;
    // one closed shape a shade darker behind them, so no ground shows between the feathers
    cupidwings: c => ({ back: [{ f: darker(c, 0.18), d: "M17 7.4L17.4 5.2Q19.8 0.8 22.6 0.4Q23.7 1.7 23.3 2.9Q23.1 4.1 22.2 5Q21.5 6.1 20.5 6.7Q18.8 7.5 17 7.4Z" }, { f: darker(c, 0.1), s: darker(c, 0.5), w: 0.25, d: [[17.4, 5.6, 22.6, 0.9, 2], [17.6, 6.2, 22.9, 2.9, 2], [17.6, 6.7, 21.9, 4.9, 1.8], [17.4, 7.1, 20.3, 6.5, 1.6]].map(a => leaf(...a)).join("") },
        { f: c, s: darker(c, 0.5), w: 0.3, d: "M15 7.6C14.6 4.8 16.2 2 19.6 0.8C20.8 0.4 21.4 1.2 20.6 2Q19.8 3.4 18.8 4.4Q18.4 5.2 18.6 5.8Q17.8 6.6 17.6 7.6Z" },
        { s: darker(c, 0.5), w: 0.22, d: "M15.4 5.6Q16 4.9 16.6 5.4Q17 4.4 17.8 4.6Q18 3.4 18.9 3.4" }] }),
    // cupid: the wings and a small gold bow at the paw, a heart-tipped arrow on its string
    cupid: c => merge(gear.cupidwings(c), { top: [{ s: "#d8a830", w: 0.55, d: "M4.4 12.8Q0.4 11.2 1.4 6.6" }, { s: "#8a6a3a", w: 0.15, d: "M1.4 6.6L4.4 12.8" },
        { s: "#8a6a3a", w: 0.25, d: "M3.6 9.4L-1.4 9.8" }, { f: "#d64560", d: "M-1.4 9.8L-0.6 9.1Q-0.2 8.7 0.1 9.2Q0.5 9.7 0 10.1Z" }] }),
    rose: c => ({ top: [{ f: "#4a7a3a", s: "#24381a", w: 0.2, d: "M8.8 4.2Q7.4 5.4 6.6 4.6Q7.4 3.6 8.8 4.2Z" }, { f: c, s: darker(c, 0.55), w: 0.25, d: ell(9.6, 3.3, 1.3, 1.2) }, { s: darker(c, 0.55), w: 0.3, d: "M9.6 3.3Q10.2 3 9.9 2.6Q9.3 2.3 8.9 3Q8.7 4 9.7 4.2Q10.7 4.2 10.8 3.1Q10.7 2.3 10 2.1" }] }),
    heartglasses: c => ({ top: [{ f: c, o: 0.85, d: hp(4.3, 6.5, 0.75) + hp(8.1, 6.5, 0.75) }, { s: c, w: 0.35, d: "M5.6 6.2Q6.2 5.8 6.8 6.2" }] }),
    ribbon: c => ({ top: [{ f: c, s: darker(c, 0.5), w: 0.22, d: "M8.4 3.2L7.7 5.3L8.3 5.1L8.6 5.6L8.8 3.3ZM8.8 3.2L9.7 5.2L9.1 5.1L8.9 5.6L8.5 3.3ZM8.6 3C7.6 1.2 6 1.4 6.1 2.6C6.2 3.8 7.6 3.7 8.6 3ZM8.6 3C9.6 1.2 11.2 1.4 11.1 2.6C11 3.8 9.6 3.7 8.6 3Z" }, { f: darker(c, 0.3), s: darker(c, 0.5), w: 0.2, d: ell(8.6, 3, 0.55, 0.5) }] }),
    bigbow: c => ({ top: [{ f: c, d: "M6.4 11.8L3.4 10.2V13.4ZM6.4 11.8L9.4 10.2V13.4Z" }, { f: darker(c, 0.3), d: ell(6.4, 11.8, 0.8, 0.8) }] }),
bunnyears: c => ({ top: [{ s: "#a89c8c", w: 0.7, d: "M2 4.8Q2.6 2 6.4 2T10.8 4.8" }, { f: W, s: "#a89c8c", w: 0.28, d: "M3.6 3.2C2.6 0.6 2.6 -2.8 4 -3.4C5.4 -3.2 5.8 0.2 5.3 2.7ZM7.6 2.7C7.2 0.2 7.8 -3.2 9.4 -3.4C10.8 -2.8 10.4 0.8 9.3 3.2Z" }, { f: c, d: "M4.1 2.2C3.5 0.2 3.5 -1.9 4.1 -2.4C4.7 -2 4.9 0.2 4.6 1.9ZM8.2 1.9C8 0.2 8.5 -2 9.2 -2.4C9.8 -1.9 9.5 0.3 8.8 2.2Z" }] }),
    // the top half of the egg it hatched from, worn on the crown between the ears: a tall dome edged dark, its broken rim
    // four big teeth across the brow with the shell's shaded inside between them and a shadow right under them on the
    // head, a shade down its far side, speckles (c)
    eggshell: c => ({ top: [{ s: "#2a2018", o: 0.3, w: 0.55, d: "M3.2 4.6L3.6 5.5L4.45 3.5L5.3 5.5L6.15 3.5L7 5.5L7.85 3.5L8.7 5.5L9.8 4.6" },
        { f: "#fbf6ea", s: "#9a8c74", w: 0.35, d: "M3 4L3.1 2.2Q3.8 -2.2 6.5 -2.4Q9.2 -2.2 9.9 2.2L10 4L8.7 5.1L7.85 3.1L7 5.1L6.15 3.1L5.3 5.1L4.45 3.1L3.6 5.1Z" },
        { f: "#e0d4bc", d: "M8.2 -1.8Q9.8 -0.6 9.9 2.2L10 4L9.4 4.5Q9.6 0.8 8.2 -1.8Z" }, { f: "#c8b898", d: "M3.6 5.1L4.45 3.1L5.3 5.1L6.15 3.1L7 5.1L7.85 3.1L8.7 5.1L9.2 4.7Q6.3 3.7 3.3 4.7Z" },
        { f: c, d: ell(5.4, 0.2, 0.55, 0.45) + ell(7.9, 1, 0.45, 0.4) + ell(4.4, 2, 0.35, 0.3) }] }),
    bonnet: c => ({ top: [{ f: c, d: "M1 6.6C0.6 1.6 4 0.8 7 1C10.4 1.2 12.6 3 12.2 6.2Q11 3.8 6.6 3.6Q2.4 3.6 1 6.6Z" }, { s: W, w: 0.5, d: "M1.4 6.6Q3.6 9.6 5 11.2" }, { f: "#f4b0c4", d: ell(10.6, 2.6, 0.7, 0.7) }] }),
    confetti: c => ({ body: [{ f: c, d: ell(12, 8, 0.4, 0.3) + ell(19, 10, 0.4, 0.3) + ell(25, 13, 0.4, 0.3) }, { f: "#4b84b6", d: ell(15, 7, 0.4, 0.3) + ell(22, 9, 0.4, 0.3) + ell(14, 13, 0.35, 0.3) },
        { f: "#f2c14e", d: ell(17, 12, 0.4, 0.3) + ell(13, 10.6, 0.35, 0.3) + ell(23.6, 11.4, 0.4, 0.3) }] }),
    // a red paper lantern on a hairpin tucked behind the ear: ribbed, lit from inside, gold caps, a tassel
    lantern: c => ({ top: [{ s: "#8a6a40", w: 0.35, d: "M8.4 3.8L12.9 2.5" }, { s: "#3a2a20", w: 0.15, d: "M12.7 2.6V4.4" }, { f: "#ffd27a", o: 0.25, d: ell(12.7, 5.8, 2.2, 2) },
        { f: c, s: darker(c, 0.35), w: 0.18, d: ell(12.7, 5.8, 1.4, 1.05) }, { f: darker(c, 0.2), d: "M13.3 4.85Q14.5 5.8 13.3 6.75Q13.8 5.8 13.3 4.85Z" }, { f: "#fff0c0", o: 0.55, d: ell(12.35, 5.6, 0.45, 0.55) },
        { s: darker(c, 0.35), w: 0.12, d: "M12.7 4.8V6.8M11.9 4.95Q11.55 5.8 11.9 6.65M13.5 4.95Q13.85 5.8 13.5 6.65" }, { f: "#d8a830", d: "M12 4.4H13.4V4.85H12ZM12.1 6.75H13.3V7.15H12.1Z" },
        { s: "#d8a830", w: 0.3, d: "M12.7 7.15V8" }, { s: "#d8a830", w: 0.15, d: "M12.5 7.9L12.4 8.7M12.7 7.9V8.8M12.9 7.9L13 8.7" }] }),
    // a scholar's skullcap: six ribbed panels in c shadowed on the far side, a black brim band, a gold knot on top
    mandarin: c => ({ top: [{ f: c, d: "M2 4.8C2 0.6 11 0.6 11 4.8Z" },
        { f: darker(c, 0.25), d: "M7.6 1.3C10 1.7 11 3 11 4.8H8.4Q8.6 2.8 7.6 1.3Z" }, { s: darker(c, 0.4), w: 0.2, d: "M6.5 1.4V4.4M4.2 1.9Q3.8 3 4 4.4M8.8 1.9Q9.2 3 9 4.4" },
        { f: "#1e1a1c", d: "M1.8 3.9Q6.5 3.3 11.2 3.9V5.1Q6.5 4.5 1.8 5.1Z" }, { f: "#d8a830", d: ell(6.5, 1.1, 0.6, 0.55) }] }),
    knot: c => ({ top: [{ s: c, w: 0.6, d: COLLAR }, { f: c, d: "M6.4 11.6L7.4 12.6L6.4 13.6L5.4 12.6Z" }, { s: c, w: 0.3, d: "M6 13.6L5.7 14.3M6.8 13.6L7.1 14.3" }] }),
    blossom: c => ({ top: [{ f: lighter(c, 0.15), s: darker(c, 0.4), w: 0.2, d: ell(9.6, 2.15, 0.62, 0.62) + ell(10.6, 2.88, 0.62, 0.62) + ell(10.22, 4.05, 0.62, 0.62) + ell(8.98, 4.05, 0.62, 0.62) + ell(8.6, 2.88, 0.62, 0.62) }, { f: "#f2c14e", s: "#a87a1e", w: 0.15, d: ell(9.6, 3.2, 0.45, 0.45) }] }),
    daisychain: () => ({ top: [{ s: "#6a9a4a", w: 0.4, d: COLLAR }, { f: W, d: ell(3.6, 11.4, 0.6, 0.6) + ell(6.4, 12.1, 0.6, 0.6) + ell(9.2, 11.4, 0.6, 0.6) }, { f: "#f2c14e", d: ell(3.6, 11.4, 0.25, 0.25) + ell(6.4, 12.1, 0.25, 0.25) + ell(9.2, 11.4, 0.25, 0.25) }] }),
    leafcrown: c => ({ top: [{ s: "#24381a", w: 1.1, d: "M1.8 4.6Q6.5 2 11.2 4.6" }, { s: "#6a9a44", w: 0.7, d: "M1.8 4.6Q6.5 2 11.2 4.6" }, { f: lighter(c, 0.3), s: darker(c, 0.6), w: 0.22, d: ell(2.6, 3.8, 0.9, 0.55) + ell(4.4, 3, 0.9, 0.55) + ell(6.5, 2.6, 0.9, 0.55) + ell(8.6, 3, 0.9, 0.55) + ell(10.4, 3.8, 0.9, 0.55) }] }),
    // a gold candle holder on the head: the dish, a candle in c with its wax run down, the flame lit within
    candle: c => ({ top: [{ f: c, d: "M5.7 3.4V0H7.3V3.4Z" }, { f: darker(c, 0.25), d: "M6.7 0H7.3V3.4H6.7Z" }, { f: lighter(c, 0.4), d: ell(6.5, 0, 0.8, 0.28) + "M5.7 0V1.6Q6 1.9 6.1 1.2V0Z" },
        { f: "#f8a040", d: "M6.5 -0.4Q7.5 -1.4 6.5 -3.1Q5.5 -1.4 6.5 -0.4Z" }, { f: "#fff0a0", d: "M6.5 -0.6Q6.95 -1.2 6.5 -2.1Q6.05 -1.2 6.5 -0.6Z" },
        { f: "#d8a830", d: "M3.8 3.6Q6.5 2.6 9.2 3.6Q6.5 4.8 3.8 3.6Z" }, { f: "#a07818", d: "M3.8 3.6Q6.5 4.8 9.2 3.6Q9.2 4.2 6.5 4.9Q3.8 4.2 3.8 3.6Z" }, { s: "#d8a830", w: 0.3, d: "M9.2 3.7Q10.4 3.6 10.2 4.6Q9.8 5 9.2 4.5" }] }),
papercrown: c => ({ top: [{ f: c, s: darker(c, 0.45), w: 0.3, d: "M2.5 4.6L2.1 0.9L4.3 2.4L6.5 -0.1L8.7 2.4L10.9 0.9L10.5 4.6Q6.5 5.4 2.5 4.6Z" }, { f: darker(c, 0.15), d: "M8.7 2.4L10.9 0.9L10.5 4.6L9 4.9Z" }, { s: lighter(c, 0.45), w: 0.35, d: "M2.8 3.8Q6.5 4.6 10.3 3.8" }] }),
    pumpkin: () => ({ top: [{ f: "#e07b28", d: ell(6.5, 2.6, 3, 1.8) }, { s: "#b85d18", w: 0.4, d: "M5.4 1.2Q4.8 2.6 5.4 4M7.6 1.2Q8.2 2.6 7.6 4" }, { s: "#5d7a3a", w: 0.8, d: "M6.5 0.8L7 -0.4" }] }),
    star: c => ({ top: [{ f: c, s: darker(c, 0.3), w: 0.2, d: starP(6.5, 0.6, 2.4, 0.45) }] })
});
// a charm on a ribbon at the collar: the holiday tins' commons wear one
const charms = {
    pumpkin: [{ f: "#e07b28", d: ell(6.4, 12.4, 0.9, 0.7) }, { s: "#5d7a3a", w: 0.35, d: "M6.4 11.8V11.05" }],
    star: [{ f: "#f2c14e", d: starP(6.4, 12.4, 1, 0.45) }],
    heart: [{ f: "#d64560", d: hp(6.4, 12.3, 0.4) }],
    egg: [{ f: "#a8d8e8", d: ell(6.4, 12.4, 0.6, 0.8) }, { s: "#e88aa4", w: 0.25, d: "M5.9 12.4L6.4 12L6.9 12.4" }],
    coin: [{ f: "#e8b830", d: ell(6.4, 12.4, 0.8, 0.8) }, { f: "#b8282a", d: "M6.1 12.1H6.7V12.7H6.1Z" }],
    flower: [{ f: W, d: ell(6.4, 11.8, 0.4, 0.4) + ell(6.9, 12.3, 0.4, 0.4) + ell(6.4, 12.8, 0.4, 0.4) + ell(5.9, 12.3, 0.4, 0.4) }, { f: "#f2c14e", d: ell(6.4, 12.3, 0.32, 0.32) }]
};
const charm = (k, c) => ({ top: [{ s: c, w: 0.6, d: COLLAR }].concat(charms[k]) });
// every colour of a look pulled towards c by its lightness: a statue or a crystal of it
function recolour(s, c) {
    const k = x => typeof x === "string" && x[0] === "#" ? mix(darker(c, 0.5), lighter(c, 0.55), lum(x)) : x;
    const marks = m => (m ?? []).map(o => Object.assign({}, o, o.f ? { f: k(o.f) } : {}, o.s ? { s: k(o.s) } : {}));
    const o = Object.assign({}, s, { fur: k(s.fur), shade: s.shade && k(s.shade), inner: s.inner && k(s.inner), earC: s.earC && k(s.earC), earIn: s.earIn && k(s.earIn),
        paw: s.paw && k(s.paw), legs: s.legs && s.legs.map(k), eye: darker(c, 0.7), tail: Object.assign({}, s.tail, s.tail?.c ? { c: k(s.tail.c) } : {}, s.tail?.tip ? { tip: k(s.tail.tip) } : {}, s.tail?.ring ? { ring: k(s.tail.ring) } : {}) });
    for (const g of ["body", "head", "top", "back", "behind"])
        o[g] = marks(s[g]);
    return o;
}
// a grey squirrel (and its black form): plain round ears, smaller eye rings, a fuller brush, a deeper body (it reads
// shorter, not a ferret's tube)
const greySquirrel = (f, w) => Object.assign(sp.squirrel(f, w), { ear: "squirrelR", tail: { w: 6.6, c: f },
    head: [{ f: w, d: ell(3.8, 6.6, 0.95, 0.85) + ell(8.6, 6.6, 0.95, 0.85) + ell(5, 11, 2.2, 1) }] });
Object.assign(sp, {
    // a pale ring round each eye and a pale chin, the bib running on from it up the front of the throat; the red one's ears tufted, a grey's (and a black's) plain and round
    squirrel: (f, w) => ({ fur: f, inner: w, plan: "squirrel", eye: "#1e1414", iris: "#3a2a24", ear: "squirrel", earIn: w, stripes: false, tail: { w: 6.4, c: f }, body: [coat({ f: w, d: "M0 1.4Q2.8 2.2 3.6 5.6Q4 8.8 3.2 10.5L0 10.5Z" })],
        head: [{ f: w, d: ell(3.8, 6.6, 1.05, 0.95) + ell(8.6, 6.6, 1.05, 0.95) + ell(5, 11, 2.2, 1) }], moves: ["stuffs its cheeks"] }),
    // the white running from its crown down the back and on along the top of its brush (a black one's clean white over
    // black, no tip shading in); black ears, nose and feet
    skunk: (f, s) => ({ fur: f, inner: f, nose: "#1a1616", plan: "skunk", ear: "small", earIn: f, stripes: false, tail: { w: 5, c: f, tip: lum(f) < 0.3 ? "" : s, top: s }, body: [coat({ f: s, under: false, d: spine(0, 20, 3) })], head: [{ f: s, d: "M6.5 2.4L7.2 5.8L6.5 7.4L5.8 5.8Z" }], moves: ["vanishes in smoke"] }),
    // a European badger in profile: a white face, a dark stripe from the nose back through the eye and over the ear,
    // a white band over the crown and one along the cheek, both running back onto the neck and thinning out there (no
    // edge round the head), the back of its head grey as its neck; a grey back over a dark belly, dark legs; pale-rimmed ears
    badger: (f, w) => ({ fur: f, inner: "#3a3430", ear: "mustelid", earC: w, earIn: "#2a2420", stripes: false, eye: "#2a1e18", iris: "#1a1210", plan: "badger", rim: "#84766a", legs: ["#2a2420", "#2a2420"], paw: "#2a2420", nose: "#1a1616", tail: { k: "stub", c: f, w: 1.4 },
        body: [coat({ f: "#2a2420", d: "M2 10.5L2.4 8.4Q7 7.4 11.6 7.8Q16.4 8.2 20.6 7.4L20.6 10.5Z" }), coat({ f: "#2a2420", o: 0.55, under: false, d: "M-0.4 0.9Q1.6 1.2 3.6 2.4Q1.6 3.4 -0.4 3.4Z" }),
            coat({ f: w, o: 0.5, under: false, d: "M-0.4 0Q1.4 0.2 2.8 0.9Q1.2 1.2 -0.4 1Z" })],
        head: [{ f: w, d: "M1.6 9C1.5 8.2 2.2 7.2 3 6.2C4.2 4.8 6.2 3.6 8.8 3.5C10.6 3.5 12.2 4 13.8 4.9Q11.6 4.8 10 5.6C10.4 6.8 11.4 7.2 13 7.6C11.6 8.6 10.4 9.6 8.6 10.2C6.6 10.8 4.4 10.6 3 10.2C2.2 9.9 1.7 9.6 1.6 9Z" },
            { f: "#2a2420", d: "M2.3 7.3C3.2 6.5 4.2 5.8 5.4 5.4C7 4.9 8.6 4.1 10 3.9C11.2 3.9 12.4 4.6 14.8 6.4C12.6 6.4 11.4 6.6 10.4 7C9 7.6 7.6 7.6 6.4 7.6C5 7.6 3.6 7.8 2.6 8.3C2.1 8.1 2 7.6 2.3 7.3Z" },
            { f: "#2a2420", o: 0.45, d: "M12.4 5.2C13.6 5.6 15 6.2 16.4 7Q14.6 7 12.6 6.8Z" }], moves: ["scratches its back"] }),
    fennec: (f, w) => ({ fur: f, inner: w, ear: "fennec", earIn: "#f0c0b0", stripes: false, tail: { w: 3.8, tip: "#2a2018" }, body: [chest(w)], head: [{ f: w, d: MUZZLE }], moves: ["mouse dive"], plan: "fennec" }),
    // the cheetah's tear lines, bold enough to see on the bar, from the eye to the corner of the mouth
    cheetah: (f, s) => merge({ fur: f, inner: W, ear: "round", earIn: lighter(f, 0.4), plan: "cheetah", head: [{ s: s, w: 1.15, d: "M3.7 7.7Q3.28 8.82 3.35 10.09M8.8 7.7Q9.29 8.82 9.24 10.09" }], moves: ["charges"] }, pat.spots(s)),
    jaguar: (f, s) => merge({ fur: f, inner: W, ear: "round", earIn: lighter(f, 0.4), plan: "jaguar", moves: ["roar"] }, pat.rosettes(s)),
    corgi: (f, w) => ({ fur: f, inner: w, ear: "fox", earIn: w, stripes: false, tail: { k: "stub", c: f, w: 1.6 }, plan: "corgi", legs: [f, f], paw: w, body: [chest(w)], head: [{ f: w, d: MUZZLE + "M6.5 3L7.2 6L6.5 8L5.8 6Z" }], moves: ["play bow"] }),
    // the mask: a white face under a dark cap that comes down to a point between the eyes, white brow spots; the
    // tail a brush curled over the back, white beneath
    // a husky: its tail a full plume in the coat's colour, a pale round end; white legs (on a coat darker than them); a dark cap down to a point between the eyes
    // (cap), white brow spots, and the white mask under the eyes kept behind the nose
    husky: (f, w, cap) => Object.assign(lum(f) > 0.7 ? {} : { legs: [mix(w, f, 0.42), mix(w, f, 0.14)], paw: mix(w, f, 0.1) }, { fur: f, inner: w, ear: "fox", earIn: w, eye: "#5aa0d8", stripes: false, tail: { c: f, tip: cap ? "" : mix(w, f, 0.45), w: 4.4 }, body: [chest(w)], plan: "husky",
        head: (cap ? [{ f: cap, d: "M1.8 6.6C1.9 5.6 2.3 4.7 3 4.1C4.1 3.1 5.3 2.8 6.6 2.8C8 2.8 9.3 3.2 10.1 4.2C10.7 4.9 11.1 5.7 11.2 6.6Q10.4 5.4 8.1 5.2Q6.9 5.3 6.5 6.4L6.2 7.6L5.9 6.4Q5.5 5.3 4.3 5.2Q2.6 5.4 1.8 6.6Z" }] : [])
            .concat([{ f: w, d: "M2.6 7.6Q3.2 6.5 4.3 7.9Q5.4 8.5 6.2 7.9Q7 8.5 8.1 7.9Q9.6 6.4 10.6 7.4Q10.9 10 9.4 11.1Q6.4 12 4 11.1Q3 10.4 2.6 7.6Z" + ell(4.4, 4.6, 0.7, 0.4) + ell(8, 4.6, 0.7, 0.4) }, { f: w, d: THROAT }]), moves: ["howl"] }),
    koala: (f, m) => ({ fur: f, inner: W, ear: "koala", earC: f, earIn: m, stripes: false, nose: "#2a2420", eye: "#1e1612", tail: { k: "none" }, plan: "koala", head: [{ f: lighter(f, 0.4), d: MUZZLE }], moves: ["scratches its back"] }),
    // its spines (tail.c, CafeCat draws the coat by the plan's coat.spines) dark with pale tips (tail.tip); a crest of
    // them behind the head
    hedgehog: (f, s) => ({ fur: f, inner: lighter(f, 0.5), ear: "small", eye: "#1e1612", iris: "#2a1e18", nose: "#1e1612", stripes: false, tail: { k: "none", c: s, tip: lighter(f, 0.55) }, plan: "hedgehog",
        behind: [{ f: s, d: "M6.2 3.4L6.8 0.6L7.9 2.6L9.4 0.2L10 2.6L11.9 1.2L11.8 3.6L13.8 3.2L12.8 5.2L14.6 5.8L12.8 6.9L14.2 8.4L11.8 8.6Z" }],
        head: [{ f: lighter(f, 0.55), d: MUZZLE }], moves: ["scratches its back"] }),
    fawn: f => ({ fur: f, inner: W, plan: "fawn", eye: "#1e1414", iris: "#3a2a24", paw: "#3a2a20", ear: "deer", earIn: "#f0c8b8", stripes: false, tail: { k: "stub", c: W, w: 1.2 },
        body: [{ f: W, d: ell(13, 8, 0.5, 0.45) + ell(15.6, 7.4, 0.5, 0.45) + ell(18, 8, 0.5, 0.45) + ell(20.6, 7.6, 0.5, 0.45) + ell(14.6, 10, 0.45, 0.4) + ell(19.4, 10.2, 0.45, 0.4) + ell(23, 9, 0.5, 0.45) }], head: [{ f: lighter(f, 0.5), d: MUZZLE }], moves: ["binky"] }),
    seal: (f, s) => ({ fur: f, inner: lighter(f, 0.3), plan: "seal", eye: "#1e1414", iris: "#3a2a24", paw: f, ear: "small", earC: f, earIn: f, stripes: false, legs: [f, f], tail: { c: f, w: 2.6 },
        body: s ? [{ f: s, d: ell(17, 7.2, 0.7, 0.5) + ell(16, 10.6, 0.6, 0.5) + ell(21, 9, 0.7, 0.6) + ell(23, 12, 0.6, 0.5) }] : [], head: [{ f: lighter(f, 0.25), d: MUZZLE }], moves: ["blows bubbles"] })
});

// main tin, the next 200 ----
// common: teas, French pastries, the world's bakes, the orchard
const moreCommons = {
    tea: [["Darjeeling", "#a0603a"], ["Assam", "#7a3a1e"], ["Oolong", "#b07840"], ["Sencha", "#a8b060"], ["Genmaicha", "#c8b070"], ["Rooibos", "#b0502e"], ["Chamomile", "#e8d070"], ["Peppermint", "#a8c8a0"],
        ["Jasmine", "#e8e0c0"], ["Lapsang", "#4a3424"], ["Pu-erh", "#5a2e1e"], ["Yerba mate", "#8a9a4a"], ["Hibiscus", "#b04050"], ["Lavender", "#a898c0"], ["Rose tea", "#d8a0a0"]],
    patisserie: [["Macaron", "#e8b8c0"], ["Madeleine", "#e0b060"], ["Canelé", "#7a3a1a"], ["Kouign-amann", "#c8843a"], ["Pain au chocolat", "#a8682e"], ["Éclair", "#6a3a24"], ["Profiterole", "#d8b080"], ["Mille-feuille", "#ecd8b0"],
        ["Financier", "#c89a58"], ["Tarte tatin", "#b8602a"], ["Crème brûlée", "#e8c878"], ["Choux", "#d8a868"], ["Praline", "#a87048"], ["Nougat", "#f0e4cc"], ["Pistachio", "#a8b878"]],
    worldbake: [["Strudel", "#c89050"], ["Babka", "#7a4a2a"], ["Stollen", "#ece4d4"], ["Panettone", "#e0a848"], ["Churro", "#c8803a"], ["Cannoli", "#e8d4a8"], ["Tiramisu", "#9a6a48"], ["Baklava", "#d8a040"],
        ["Halva", "#d8c4a0"], ["Pastel de nata", "#e8b850"], ["Melonpan", "#e8d080"], ["Dorayaki", "#a8642e"], ["Taiyaki", "#c8803e"], ["Castella", "#f0c860"], ["Kanelbulle", "#b06a34"]],
    orchard: [["Pecan", "#8a4a26"], ["Walnut", "#6a4a32"], ["Cashew", "#e0c8a0"], ["Macadamia", "#ecdcb8"], ["Fig", "#6a4060"], ["Date", "#6a3a22"], ["Plum", "#7a4a6a"], ["Morello", "#8a2a2a"],
        ["Blackberry", "#3a2638"], ["Quince", "#e0c060"], ["Pear", "#c8c070"], ["Apple", "#c86a4a"], ["Lemon curd", "#f0d870"], ["Elderflower", "#ece6c8"], ["Rhubarb", "#c85a6a"]]
};
for (const k in moreCommons)
    moreCommons[k].forEach(([n, f]) => add("common", n, { fur: f }, 10, [k]));
// uncommon: five more patterns
const tenCoats = [["Black", "#222024"], ["Grey", "#6a6a70"], ["Ginger", "#d9822b"], ["Brown", "#7a5034"], ["Caramel", "#c08550"], ["Blue", "#7f8a99"], ["Cream", "#e0c49c"], ["Chocolate", "#5a3220"], ["Lilac", "#9a8c90"], ["Cinnamon", "#8a4a24"]];
tenCoats.forEach(([n, c]) => add("uncommon", n + " van", merge({ fur: W, shade: "#d8ccbc" }, pat.van(c)), 10, ["van"]));
tenCoats.forEach(([n, c]) => add("uncommon", n + " bicolor", merge({ fur: c }, pat.bicolor()), 10, ["bicolor"]));
tenCoats.forEach(([n, c]) => add("uncommon", n + " bandit", merge({ fur: lighter(c, 0.55) }, pat.mask(c)), 10, ["bandit"]));
[["Ruddy", "#b8743a"], ["Sorrel", "#c88a5a"], ["Blue", "#8a94a4"], ["Fawn", "#d8b898"], ["Silver", "#c4c4c8"], ["Chocolate", "#7a4a30"], ["Lilac", "#b4a8ac"], ["Cinnamon", "#a8643a"], ["Golden", "#d8a850"], ["Smoke", "#6a6664"]
].forEach(([n, f]) => add("uncommon", n + " ticked", merge({ fur: f }, pat.ticked(darker(f, 0.4))), 10, ["ticked"]));
tenCoats.forEach(([n, c]) => add("uncommon", n + " blaze", merge({ fur: c }, pat.blaze()), 10, ["blaze"]));
// rare: nine more pieces of gear
[["in a cap", "cap"], ["in a top hat", "tophat"], ["with a monocle", "monocle"], ["in a tie", "tie"], ["in a straw hat", "straw"], ["in a cowboy hat", "cowboy"], ["in earmuffs", "earmuffs"], ["in an apron", "apron"], ["in a headband", "headband"]
].forEach(([n, g], gi) => bases.forEach(([b, coat], bi) => add("rare", b + " " + n, merge(coat, gear[g](gearColours[(bi + gi + 2) % 5])), 10, ["gear", gearKind[g]])));
// epic: more animals
[["Red squirrel", sp.squirrel("#b8582a", "#f2e6d4")], ["Grey squirrel", greySquirrel("#8a8682", "#ece8e2")], ["Black squirrel", Object.assign(greySquirrel("#3c3632", "#544c46"), { rim: "#6e645c" })],
 ["Skunk", sp.skunk("#222024", W)], ["Cream skunk", sp.skunk("#e8d8b8", "#fbf6ee")], ["Badger", sp.badger("#8a8682", W)], ["Honey badger", merge(Object.assign(sp.badger("#322b27", "#d8d0c4"), { earC: "#d8d0c4", earIn: "#c4bcb0", rim: "#a29486", body: [], planOver: { head: { k: 0.62 }, ear: { scale: 0.6 } }, head: [{ f: "#d8d0c4", d: "M3.3 5.9C4.1 5.1 4.6 4.7 5.2 4.4C6.2 3.8 7.6 3.5 9.2 3.6C10.4 3.7 11.2 4 11.7 4.4L14.8 5.3L16.6 5.9L16.6 9.6C14 8.4 12 7.1 10.6 6.5C8.6 5.8 6.6 5.5 5.2 5.5C4.4 5.5 3.8 5.7 3.3 5.9Z" }] }),
     { inner: "#2a2420", body: [coat({ f: "#d8d0c4", under: false, d: "M-0.6 0L21.4 0L21.4 3.2Q16 4.4 10 4.2Q4 4 -0.6 3.4Z" })],
         leg: [{ f: "#d8d0c4", up: true, hind: true, uv: true, d: spine(0, 20, 4.2).replace(/ 0L/g, " -4L") }] })], // its face black below the pale mantle, which runs in one piece from the brow back over the neck (head) and the back (body), its edge level along the side, over a small pale ear; and the same mantle (raised to cover the haunch above the back line) kept to the thigh, where the far haunch shows over the back lying, one lower edge from neck to tail; its short legs black
 ["Fennec fox", sp.fennec("#e8c890", W)], ["Pale fennec", sp.fennec("#f2e6cc", W)], ["Cheetah", sp.cheetah("#e0b060", "#2a2018")], ["King cheetah", merge(sp.cheetah("#e0b060", "#2a2018"), { body: [coat({ f: "#2a2018", under: false, d: spine(2, 19, 1.5).replace(/(\d) (-?[\d.]+)/g, (m, x, y) => x + " " + r2(+y + 0.8)) })] })],
 ["Jaguar", sp.jaguar("#d89a48", "#2a1a10")], ["Black jaguar", merge(sp.jaguar("#2f2926", "#1f1a19"), { eye: "#e8c860", inner: "#3a3230", shade: "#37302d", rim: "#86776b", tail: { c: "#2c2624", ring: "#262120", w: 2.6 }, planOver: { tail: { carry: "low" } } })],
 ["Pembroke corgi", sp.corgi("#d8843a", W)], ["Tricolour corgi", merge(sp.corgi("#2a2420", W), { head: [{ f: "#c87a3a", d: ell(3, 7.2, 1.2, 0.9) + ell(10, 7.2, 1.2, 0.9) }] })], ["Sable corgi", sp.corgi("#8a5a34", "#f2e6d4")],
 ["Grey husky", sp.husky("#6a6a70", W, "#3e3e44")], ["Red husky", merge(sp.husky("#b8643a", W, "#5e2a14"), { body: [coat({ f: "#5e2a14", o: 0.8, d: "M2.6 0Q10 -0.3 17.4 0Q16.6 3 13 3.8Q8 4.2 4.6 2.8Q3 2 2.6 0Z" })] })], ["White husky", sp.husky("#f2efe8", W)],
 ["Koala", sp.koala("#9a9694", "#f2e6e0")], ["Snowy koala", sp.koala("#d8d4d0", "#fbf6ee")], ["Hedgehog", sp.hedgehog("#c8a888", "#5a4430")], ["Blonde hedgehog", sp.hedgehog("#ecdcc0", "#c8b090")],
 ["Deer fawn", sp.fawn("#b8743a")], ["Harbour seal", sp.seal("#8a8682", "#4a4642")]
].forEach(([n, s]) => add("epic", n, s, 10, [speciesTag(n)]));
// legendary
[["Gardener", merge(HOUSE, merge(gear.straw("#6a9a4a"), merge(gear.apron("#6a9a4a"), { fx: { spark: "petal" }, moves: ["petal shower"] })))],
 ["Sailor", merge({ fur: "#f2efe8" }, merge(gear.bandana("#2e4a7a"), { top: [{ f: W, s: "#c8c0b4", w: 0.25, d: "M2 4.6C2 2.2 11 2.2 11 4.6Z" }, { f: "#2e4a7a", d: "M2 3.8H11V4.6H2Z" }], fx: { spark: "bubble" }, moves: ["spyglass"] }))],
 ["Viking", merge({ fur: "#d9822b" }, { top: [{ f: "#9a9590", s: "#5a5654", w: 0.3, d: "M1.8 5.4C1.6 1.4 11.4 1.4 11.2 5.4Z" }, { f: "#efe4cc", d: "M2.2 3.4Q0.4 2 0.8 -1Q2 1.4 3.4 2.4ZM10.8 3.4Q12.6 2 12.2 -1Q11 1.4 9.6 2.4Z" }, { s: "#5a5654", w: 0.4, d: "M6.5 2V5.4" }], moves: ["charges", "roar"] })],
 ["Mermaid cat", merge({ fur: "#e8c8a8" }, merge(gear.flowers("#f4b0c4"), { tail: { c: "#3aa08a", w: 3.4, tip: "#7ad0c0" }, body: [{ s: "#3aa08a", w: 0.4, d: "M18 12Q19 11 20 12Q21 11 22 12Q23 11 24 12M19 14Q20 13 21 14Q22 13 23 14Q24 13 25 14" }], fx: { spark: "bubble" }, moves: ["blows bubbles", "juggles a pebble"] }))],
 ["Scarecrow", merge({ fur: "#d8b070" }, merge(gear.straw("#8a4a2a"), { body: [{ f: "#6a8aa0", d: "M15 8H19V11.6H15Z" }, { s: "#5a3a20", w: 0.3, d: "M15 8.6H19M15 11H19M15.6 8V11.6M18.4 8V11.6" }], head: [{ s: "#5a3a20", w: 0.35, d: "M2 10.4L3 10M3.4 10.6L4.2 10.1" }], fx: { spark: "leaf" }, moves: ["leaf fall"] }))],
 ["Alchemist", merge({ fur: "#5a6068" }, { top: [{ s: "#a07818", w: 0.5, d: ell(4.3, 6.6, 1.6, 1.5) + ell(8.1, 6.6, 1.6, 1.5) + "M1 5.6L2.8 6.2M11.4 5.6L9.6 6.2" }, { f: "#4080f0a0", d: ell(4.3, 6.6, 1.4, 1.3) + ell(8.1, 6.6, 1.4, 1.3) }],
    body: [{ f: "#7ad04a", o: 0.7, d: ell(15, 11, 1, 0.7) + ell(21, 9, 0.7, 0.5) }], fx: { spark: "sparkle", glow: "#80f0a0" }, moves: ["casts a spell"] })],
 ["Lighthouse keeper", merge({ fur: "#8a8478" }, merge(gear.beanie("#c0392b"), merge(gear.apron("#e8c040"), { fx: { glow: "#fff2b0" }, moves: ["shines", "spyglass"] })))],
 ["Beekeeper", merge({ fur: "#d8a040" }, merge(gear.straw("#f2efe8"), { top: [{ f: "#40ffffff", s: "#60ffffff", w: 0.2, d: "M0.6 4.4H12.4L11.6 11H1.4Z" }], body: [{ s: "#2a2420", w: 0.8, d: "M14 6.4V10.4M18 6.2V10.2M22 7V10.8" }], fx: { spark: "firefly" }, moves: ["shines"] }))],
 ["Pastry chef", merge({ fur: "#efd9b4" }, merge(gear.toque(), merge(gear.apron("#f6efe4"), { fx: { spark: "steam" }, moves: ["pounds mochi"] })))],
 ["Astronomer", merge({ fur: "#7f8a99" }, merge(gear.glasses(), { top: [{ f: "#2e3a7a", d: "M1.6 4.6C1.6 1.4 11.4 1.4 11.4 4.6Z" }, { f: "#f2c14e", d: starP(6.5, 2.8, 0.8, 0.45) }], fx: { spark: "star" }, moves: ["wish star", "spyglass"] }))],
 ["Rock star", merge({ fur: "#2a2420" }, merge(gear.shades(), merge(gear.bandana("#c0392b"), { behind: [{ f: "#1a1614", d: "M8 2Q12 1 13.4 4Q12 3.6 11.6 5Q13.2 6 13 8Q11 6.4 9 6Z" }], fx: { spark: "note" }, moves: ["drops a beat"] })))],
 ["Hiker", merge({ fur: "#b88040" }, merge(gear.cap("#3a7a5a"), { body: [{ f: "#8a5a34", d: "M15 5.6H21V11.6H15Z" }, { f: "#6a4428", d: "M15 8H21V9H15Z" }], fx: { spark: "leaf" }, moves: ["spyglass"] }))],
 ["Night owl", merge({ fur: "#6a5a48", ear: "tuft" }, { top: [{ s: "#2a2018", w: 0.5, d: ell(4.3, 6.6, 1.8, 1.7) + ell(8.1, 6.6, 1.8, 1.7) }], head: [{ f: "#e8dcc4", d: ell(4.3, 6.6, 1.7, 1.6) + ell(8.1, 6.6, 1.7, 1.6) }], fx: { glow: "#c8d8ff", spark: "star" }, moves: ["shines"] })],
 ["Lantern cat", merge({ fur: "#2a2420" }, merge(gear.lantern("#d64541"), { fx: { glow: "#ffb060", spark: "ember" }, moves: ["shines"] }))],
 ["Jester", merge({ fur: "#a898c0" }, { top: [{ f: "#d64541", d: "M2 4.6Q0.4 1 -1 1.6Q1 0 3.4 2.6Q6.5 -1.6 9.6 2.6Q12 0 14 1.6Q12.6 1 11 4.6Z" }, { f: "#2e4a7a", d: "M6.5 4.6L5.2 1L6.5 0.2L7.8 1Z" }, { f: "#f2c14e", d: ell(-1, 1.8, 0.6, 0.6) + ell(14, 1.8, 0.6, 0.6) }],
    body: [{ f: "#f2c14e", d: "M7 10.4L8.4 12L9.6 10.2L10.8 12L11.6 10Z" }], fx: { spark: "sparkle" }, moves: ["juggles a pebble"] })]
].forEach(([n, s, w]) => add("legendary", n, s, w));
// mythic
[["Griffin", { fur: "#c8a060", shade: "#8a6a3a", inner: "#f2e6cc", iris: "#f2c14e", stripes: false, ear: "none", plan: "griffin", tail: { tip: "#5a3a20" },
    back: bigWing("#f2ece0", "#d8c8a8", "#8a6a3a", "#a89878"), eye: "#1e1414", iris: "#f2c14e", head: [{ f: "#8a6a3a", d: EAGLE_BROW }], nose: "#d8a030", fx: { spark: "feather" }, moves: ["takes flight", "roar"] }],
// a sphinx: a lion's thin tail with a dark tassel at its end (plans tail.tuft)
 ["Sphinx", merge(nemes("#e8b830", "#2e4a7a"), { fur: "#e8c8b0", shade: "#c8a088", inner: "#f0c0b0", stripes: false, iris: "#4a9ad0", planOver: { tail: { tuft: 1 } }, tail: { w: 1.7, tip: mix("#e8c8b0", "#2e1a0c", 0.62) }, fx: { glow: "#f2d27a", spark: "sparkle" }, moves: ["shines", "casts a spell"] })],
 ["Crystal", { fur: "#cfe8f4", shade: "#9ac8e0", inner: "#f0faff", eye: "#3a6a8a", stripes: false, body: [{ s: "#ffffff", w: 0.3, d: "M11 7L14 11L18 6.6L21 11.6L24 8M14 11L16 15M21 11.6L20 15.4" }],
    head: [{ s: "#ffffff", w: 0.25, d: "M3 3.6L5 6M10 3.6L8 6M6.5 2.6V4.4" }], fx: { alpha: 0.82, glow: "#bfefff", spark: "sparkle" }, moves: ["shines"] }],
 ["Eclipse", { fur: "#141018", shade: "#2a2430", inner: "#3a2a20", eye: "#f2c14e", nose: "#f2c14e", stripes: false, top: [{ s: "#f2c14e", w: 0.7, d: ell(6.5, -1, 3.2, 0.9) }], fx: { glow: "#f2c14e", spark: "star" }, moves: ["opens a portal", "shines"] }, 1],
 // a sea serpent: the wyrm's long build (WYRM) on fore-flippers, a fin along its back, its tail ending in a fluke
 ["Leviathan", { fur: "#2a5a6a", shade: "#1a3a48", inner: "#7ad0c0", ear: "none", stripes: false, plan: "dragon", rim: "#4a8a9a", paw: "#3aa08a",
    planOver: { body: WYRM.body, head: WYRM.head, legs: { len: 0.3, thick: 1.1, paw: 1.3, foot: "flipper" }, tail: { len: 1.2, carry: "serpent", taper: 1, flipper: 1.8 } }, tail: { w: 3, c: "#2a5a6a", tip: "#3aa08a" },
    body: [WYRM_RIDGE("#3aa08a"), { s: "#4a8a9a", w: 0.35, d: "M13 9Q14 8 15 9Q16 8 17 9Q18 8 19 9Q20 8 21 9Q22 8 23 9M14 11.4Q15 10.4 16 11.4Q17 10.4 18 11.4Q19 10.4 20 11.4Q21 10.4 22 11.4" }],
    fx: { spark: "bubble", glow: "#40c0d0" }, moves: ["blows bubbles", "calls lightning"] }]
].forEach(([n, s, w]) => add("mythic", n, s, w));

// ---- the streak tin: won only by keeping the streak ----
block("streak", ["streak"]);
const stones = [["Granite", "#8a8480"], ["Basalt", "#3e3c3e"], ["Sandstone", "#d0a878"], ["Limestone", "#e0d8c4"], ["Flint", "#5a5450"], ["Shale", "#6a6a72"], ["Clay", "#b06a4a"],
    ["Terracotta", "#c0603a"], ["Ochre", "#c8902a"], ["Umber", "#6a4a2e"], ["Sienna", "#a0522d"], ["Chalk", "#f0ece2"], ["Jet", "#18161a"], ["Pumice", "#b8b0a8"]];
const styles = [["", "plain", f => ({ fur: f })], [" tabby", "tabby", f => merge({ fur: f }, pat.tabby(lum(f) < 0.25 ? lighter(f, 0.3) : darker(f, 0.35)))], [" with socks", "socks", f => merge({ fur: f }, pat.socks())],
    [" tuxedo", "tuxedo", f => merge({ fur: f }, pat.tuxedo())], [" point", "point", f => merge({ fur: lighter(f, 0.6), iris: "#5aa0d8" }, pat.point(f))]];
for (const [st, tag, mk] of styles)
    stones.forEach(([n, f]) => add("common", n + st, mk(f), 10, ["stone", tag]));
const gems = [["Opal", "#d8d0e8"], ["Amber", "#d8902a"], ["Jade", "#4a9a6a"], ["Garnet", "#8a2a3a"], ["Topaz", "#e0a840"], ["Lapis", "#2e4a9a"], ["Malachite", "#2a7a5a"],
    ["Onyx", "#2a282c"], ["Moonstone", "#d8dce8"], ["Tiger's eye", "#a8702a"], ["Rose quartz", "#e8b8c0"]];
[[" calico", "calico", g => merge({ fur: "#f2ece2", shade: "#d8ccbc" }, pat.calico(g, darker(g, 0.5)))], [" tortie", "tortie", g => merge({ fur: darker(g, 0.55) }, pat.tortie(lighter(g, 0.2)))],
 [" spotted", "spotted", g => merge({ fur: lighter(g, 0.45) }, pat.spots(darker(g, 0.45)))], [" rosette", "rosette", g => merge({ fur: lighter(g, 0.4) }, pat.rosettes(darker(g, 0.5)))],
 [" marbled", "marbled", g => merge({ fur: lighter(g, 0.35) }, pat.tabby(darker(g, 0.4)))]
].forEach(([st, tag, mk]) => gems.forEach(([n, g]) => add("uncommon", n + st, mk(g), 10, ["gem", tag])));
const metals = [["Bronze", "#b8763a", "#6a4a32", "#3aa08a"], ["Sterling", "#c8ccd4", "#5a6068", "#4b84b6"], ["Gilt", "#e8b830", "#f2efe8", "#d64541"], ["Platinum", "#e4e4ec", "#1e1c22", "#9ad0f0"], ["Obsidian", "#2a2430", "#e8d0a8", "#b070ff"]];
[["circlet", "crown"], ["gem collar", "jewel"], ["laurel", "crown"], ["medal", "jewel"], ["earring", "jewel"], ["tiara", "crown"], ["halo", "crown"], ["chain", "jewel"]
].forEach(([g, kind]) => metals.forEach(([n, c, f, s]) => add("rare", n + " " + g, merge({ fur: f }, gear[g.replace(" ", "")](c, s)), 10, [kind, n.toLowerCase()])));
const statues = [["fox", sp.fox("#d0702a", W, "#2a2018")], ["lynx", sp.lynx("#c8a070", "#7a5a3a")], ["wolf", sp.wolf("#8a8580", "#d8d2c8", "#4a4642")], ["tiger", sp.tiger("#e0802a", "#2a1810")],
    ["bunny", sp.bunny("#9a7050")], ["bear", sp.bear("#7a5030", "#b08860")], ["otter", sp.otter("#6a4a32", "#c8a888")], ["shiba", sp.shiba("#d8843a", W)], ["red panda", sp.redpanda("#b84a1e", "#2a1610")], ["axolotl", sp.axolotl("#f2a8b8", "#d8607a")]];
statues.forEach(([n, s]) => add("epic", "Bronze " + n, recolour(s, "#b8763a"), 10, ["statue", "bronze"]));
statues.forEach(([n, s]) => add("epic", "Crystal " + n, merge(recolour(s, "#9ad0f0"), { fx: { alpha: 0.85, glow: "#bfefff" }, moves: ["shines"] }), 10, ["statue", "crystal"]));
const SIGIL = "M6.5 2.6L7.1 3.6L6.5 4.6L5.9 3.6Z";
// a fire creature's flames: a few tongues of different sizes licking up off its back, laid back toward the rump (uv), hot
// cores inside them, a flame on its crown between the ears (head pixels) and a brush of a tail tipped in the flame's colour
// four flames of different sizes, each leaning its own way back, with gaps between: [start, width, height, lean]
const FLAMES = [[0.6, 3.6, 3.4, 1], [5, 2, 1.8, 0.3], [9.2, 4.4, 4.4, 1.8], [15.6, 2.4, 2.4, 0.6]];
const tongues = (k, o) => FLAMES.map(([u0, w0, h0, l]) => { const w = w0 * k, h = h0 * k, u = u0 + w0 * (1 - k) * 0.3 + o;
    return `M${r2(u)} 0.6Q${r2(u + w * 0.2)} ${r2(-h * 0.55)} ${r2(u + w * 0.9 + l * k)} ${r2(-h)}Q${r2(u + w * 0.7)} ${r2(-h * 0.35)} ${r2(u + w)} 0.6Z`; }).join("");
const CROWN_FLAME = "M6.5 3.9Q4.3 3.1 5 0.8Q5.5 -0.6 6.9 -2.6Q6.7 -0.9 7.9 0.2Q8.9 1.4 8.2 2.9Q7.6 3.9 6.5 3.9Z", CROWN_CORE = "M6.6 3.5Q5.3 2.9 5.9 1.4Q6.2 0.6 6.9 -0.5Q7 0.8 7.6 1.6Q7.9 2.9 6.6 3.5Z";
const fire = (c, hot) => ({ body: [coat({ f: c, under: false, d: tongues(1, 0) }), coat({ f: hot, under: false, d: tongues(0.5, 0.3) })], top: [{ f: c, d: CROWN_FLAME }, { f: hot, d: CROWN_CORE }],
    tail: { tip: c }, planOver: { tail: { fluff: 0.8 } } });
[["Ember spirit", "#e0502a", "ember", "#ff9a40", ["breathes fire"]], ["Tide spirit", "#3a8ab0", "bubble", "#80d0f0", ["blows bubbles"]], ["Gale spirit", "#d8e4ec", "leaf", "#e8f4ff", ["floats off"]],
 ["Thunder spirit", "#4a5068", "bolt", "#f2d040", ["calls lightning"]], ["Frost spirit", "#e0f0fa", "snow", "#d0e8ff", ["snow flurry"]], ["Bloom spirit", "#f0b0c8", "petal", "#ffd0e0", ["petal shower"]],
 ["Sun spirit", "#f2c040", "sparkle", "#ffe080", ["shines"]], ["Moon spirit", "#c8ccdc", "star", "#e8ecff", ["wish star"]], ["Star spirit", "#2a2a5a", "star", "#a0b8ff", ["wish star", "floats off"]]
].forEach(([n, c, s, g, m]) => add("legendary", n, merge({ fur: c, stripes: false, body: [{ f: lighter(c, 0.4), o: 0.6, d: ell(14, 8, 2, 1) + ell(20, 7.6, 2.4, 1.1) }], head: [{ f: g, d: SIGIL }],
    tail: { tip: lighter(c, 0.5) }, fx: { alpha: 0.88, float: s === "leaf" || n === "Star spirit", glow: g, spark: s }, moves: m }, s === "ember" ? fire("#f08a2a", "#f8d040") : {}), 10, ["spirit"]));
add("legendary", "Stone guardian", { fur: "#8a8480", ear: "fox", stripes: false, body: [{ s: "#80e0f0", w: 0.4, d: "M13 8L14 10L13 12M17 7.6H19M18 7.6V10.4M22 8.4L23.4 10L22 11.6" }], head: [{ f: "#80e0f0", d: SIGIL }], eye: "#80e0f0",
    fx: { glow: "#80e0f0" }, moves: ["roar"] }, 10, ["spirit"]);
[["Hourglass", { fur: "#e8d8b0", shade: "#b8a070", stripes: false, body: [{ f: "#60ffffff", s: "#a07818", w: 0.35, d: "M15 6.4H21L18.6 9.6L21 12.8H15L17.4 9.6Z" }, { f: "#d8a040", d: "M16 12.6H20L18 10.6Z" }], fx: { glow: "#f2d27a", spark: "sparkle" }, moves: ["opens a portal"] }],
 ["Diamond", { fur: "#f4fbff", shade: "#c8e4f4", inner: "#ffffff", eye: "#4a7a9a", stripes: false, body: [{ s: "#a8d8f0", w: 0.3, d: "M11 7L14 11L18 6.6L21 11.6L24 8M14 11L16 15M21 11.6L20 15.4" }], fx: { alpha: 0.8, glow: "#ffffff", spark: "sparkle" }, moves: ["shines"] }],
 ["Aurora", { fur: "#2a4a5a", stripes: false, body: [{ f: "#80f0d0", o: 0.5, d: "M11 8Q16 5 20 8Q24 11 27 9V11Q23 13 19 10Q15 7 11 10Z" }], fx: { hue: true, glow: "#80f0d0", spark: "sparkle" }, moves: ["wish star"] }],
 ["Everflame", merge(fire("#f08a2a", "#f8d040"), { fur: "#c83a1a", shade: "#8a2010", inner: "#f8c040", iris: "#f8c040", stripes: false, tail: { w: 3.4 }, fx: { spark: "ember", glow: "#ff8a30" }, moves: ["rises from the ashes", "breathes fire"] })],
 ["Constellation", { fur: "#141a3a", shade: "#0a0e24", inner: "#3a4a8a", eye: "#e8ecff", stripes: false, body: [{ s: "#a0b8ff", w: 0.3, d: "M12 8L15.4 7L18 9.6L21 8L23.6 11.4" }, { f: "#ffffff", d: ell(12, 8, 0.35, 0.35) + ell(15.4, 7, 0.3, 0.3) + ell(18, 9.6, 0.4, 0.4) + ell(21, 8, 0.3, 0.3) + ell(23.6, 11.4, 0.35, 0.35) }],
    fx: { glow: "#a0b8ff", spark: "star", float: true }, moves: ["wish star", "floats off"] }, 1]
].forEach(([n, s, w]) => add("mythic", n, s, w, ["eternal"]));

// building the catalogue makes far more short-lived objects than it keeps, and the shell's JS engine collects
// them too late to hand its pages back: a collection before each big section keeps the shell ~17 MB smaller
const settle = typeof gc === "function" ? gc : () => {}; // node (the tests) has no gc
settle();
// ---- the holiday tins: one a day in the week around each, while at the desk ----
// at(y): the day itself in year y; from, to: the window in days around it
function easter(y) { // Meeus/Jones/Butcher
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mo = Math.floor((h + l - 7 * m + 114) / 31), da = (h + l - 7 * m + 114) % 31 + 1;
    return new Date(y, mo - 1, da);
}
const lunarDays = { 2026: "02-17", 2027: "02-06", 2028: "01-26", 2029: "02-13", 2030: "02-03", 2031: "01-23", 2032: "02-11", 2033: "01-31", 2034: "02-19", 2035: "02-08" };
const md = (y, s) => s ? new Date(y, +s.slice(0, 2) - 1, +s.slice(3, 5)) : null;
const H = [
    { id: "halloween", name: "Halloween", c: "#e07b28", at: y => md(y, "10-31"), from: -6, to: 0, charm: "pumpkin", spark: "ember", move: "boo",
        pal: [["Pumpkin", "#e07b28", "#2a2230"], ["Candy corn", "#f2c14e", "#e8602a"], ["Cauldron", "#3a3a44", "#7ad04a"], ["Bat", "#2a2228", "#8a4a8a"], ["Moonlit", "#c8ccd8", "#f2c14e"], ["Potion", "#6a3a8a", "#7ad04a"],
            ["Bonfire", "#c84a1a", "#f2c14e"], ["Cobweb", "#b8b4ac", "#2a2420"], ["Crypt", "#4a4a50", "#8a1a2a"]],
        roles: [["witch", "witch"], ["horns", "imp"], ["batwings", "bat"], ["vampcape", "vampire"], ["fangs", "ghoul"]],
        legends: [["Jack-o'-lantern", merge({ fur: "#e07b28" }, merge(gear.pumpkin(), { fx: { glow: "#ff9a40", spark: "ember" }, moves: ["leaf fall", "boo"] }))],
            ["Mummy", merge(wraps("#e8e0cc", "#b8ac94"), { eye: "#7ad04a", iris: "#b8f070", fx: { spark: "dust" }, moves: ["boo"] })],
            ["Frankencat", { fur: "#7a9a5a", shade: "#5a7a44", stripes: false, planOver: { size: 1.06, body: { depth: 1.06 }, legs: { thick: 1.22, paw: 1.1 } },
                top: [{ f: "#1e1a18", d: "M1.6 4.6V1.6H11.4V4.4L10.4 3.6L9.4 4.4L8.4 3.6L7.4 4.4L6.4 3.6L5.4 4.4L4.4 3.6L3.4 4.4L2.6 3.6Z" },
                    { f: "#8a8a90", s: "#4a4a50", w: 0.25, d: "M0 10.4H2V11.6H0ZM11 10.2H13V11.4H11Z" }, { f: "#4a4a50", d: "M-0.6 10H0.1V12H-0.6ZM12.9 9.8H13.6V11.8H12.9Z" }],
                head: [{ f: "#4e6a3a", d: "M2.4 5.6Q6.4 4.6 10.6 5.6V6Q6.4 5.2 2.4 6Z" }, { s: "#1e1a18", w: 0.32, d: "M6.6 3.2L9.6 4.8M7.2 3.2L6.8 4M8 3.6L7.6 4.4M8.8 4L8.4 4.8" }],
                body: [{ s: "#2a2a26", w: 0.4, uv: true, d: "M9.6 -0.2Q10.4 5 9.8 10.4M2 4.6Q5 5.4 8 4.2" }, { s: "#2a2a26", w: 0.3, uv: true, d: "M9 1H10.6M9.2 3H10.8M9.2 5H10.8M9.1 7H10.7M9 9H10.6M3 4L3.4 5.6M5 4.4L5.2 5.8M7 4L7.2 5.4" }],
                fx: { spark: "bolt" }, moves: ["calls lightning", "reboot"] }],
            ["Count Purrcula", merge({ fur: "#3a3440", shade: "#28232c", iris: "#d64541", stripes: false, head: [{ f: "#16121a", d: "M2.2 4.6Q4 3 6.4 3.6Q8.8 3 10.8 4.6L10.8 3.4Q6.4 1.6 2.2 3.4Z" }, { f: "#16121a", d: "M5.4 3.6L6.4 5.4L7.4 3.6Z" }] }, merge(gear.vampcape("#b01e30"), merge(gear.fangs(), { top: [{ f: W, d: "M3.9 10.05L4.4 11.7L4.9 10.05ZM5.3 10.05L5.8 11.7L6.3 10.05Z" }], fx: { glow: "#8a1a2a" }, moves: ["vanishes in smoke", "takes flight"] })))],
            ["Skeleton", merge(bones, { fur: "#1e1c20", shade: "#2c2a30", moves: ["boo"] })],
            ["Hex witch", merge({ fur: "#3a2a4a" }, merge(gear.witch("#7ad04a"), { fx: { glow: "#7ad04a", spark: "star" }, moves: ["casts a spell"] }))]],
        mythics: [["Banshee", merge(ghostly, { fur: "#dfe4ee", shade: "#b8c0d0", eye: "#2a2a44", iris: "#2a2a44", nose: "#a8b0c4",
                behind: [{ f: "#f0f2f8", d: "M2.4 4.6Q3.6 0.2 8 0.4Q12 0.6 14.8 2.8Q18 5 22.4 4.4Q19.6 6.4 16.4 6.2Q18.6 8 21.6 8.2Q17.8 9.6 14.6 7.8Q15.2 10 17.4 11.4Q13.6 11.4 12.2 8.6Q11 10.6 11.8 12.6Q9.4 11 10.4 7.4Z" },
                    { s: "#b8c0d4", w: 0.3, d: "M9.6 1.6Q13 2.4 15.4 4.6Q18 6 21 5M11.2 3.6Q13.6 5.6 15.6 7.4Q17.4 8.4 19.6 8.4M11.4 5.6Q13 8 15.4 10.4" }],
                head: [{ f: "#2a2a44", d: ell(4.9, 10.7, 0.7, 1.1) }], fx: { alpha: 0.75, float: true, glow: "#a0b0ff", spark: "dust" }, moves: ["boo", "fades through the bar"] })],
            // a will-o'-wisp: a drifting light, pale blue-green and glowing, a cold flame on its crown, its tail drawn to a wisp
            ["Will-o'-wisp", merge(ghostly, { planOver: { size: 0.72 }, fur: "#bfeaee", shade: "#7cbcc6", inner: "#eafcff", dark: "#5a9aa4", eye: "#1e4a52", iris: "#1e4a52", nose: "#7cbcc6", tail: { tip: "#f2feff" }, head: [{ f: "#1e4a52", d: ell(5, 11, 0.6, 0.75) }],
                top: [{ f: "#7ad0ff", d: CROWN_FLAME }, { f: "#f2feff", d: CROWN_CORE }], fx: { alpha: 0.85, float: true, glow: "#7ad0ff", spark: "foxfire" }, moves: ["foxfire", "floats off"] })]] },
    { id: "christmas", name: "Christmas", c: "#c0392b", at: y => md(y, "12-25"), from: -7, to: 1, charm: "star", spark: "snow", move: "snow flurry",
        pal: [["Holly", "#3a6a3a", "#c0392b"], ["Candy cane", "#f2efe8", "#c0392b"], ["Ginger snap", "#b0602a", "#f2efe8"], ["Tinsel", "#c8ccd4", "#d8a830"], ["Mistletoe", "#5a7a4a", "#f2efe8"], ["Eggnog", "#ecdcb0", "#a0603a"],
            ["Pine", "#2e4a34", "#d8a830"], ["Frost", "#dfe8f0", "#4b84b6"], ["Ember log", "#6a3a20", "#e8602a"]],
        roles: [["santa", "santa"], ["antlers", "reindeer"], ["elfhat", "elf"], ["wreath", "caroler"], ["jumper", "knitter"]],
        legends: [["Nutcracker", merge({ fur: "#e8dcc8" }, merge(gear.jumper("#c0392b"), { top: [{ f: "#c0392b", d: "M3.4 4L3.6 -2.2H9.4L9.6 4Z" }, { f: "#d8a830", d: "M3.5 2.6H9.5V3.4H3.5Z" }], moves: ["charges"] }))],
            ["Snowcat", merge({ fur: "#f8f8f6", nose: "#e8802a" }, merge(gear.scarf("#c0392b"), merge(gear.tophat("#c0392b"), { fx: { spark: "snow" }, moves: ["snow flurry"] })))],
            ["Star topper", merge({ fur: "#2e4a34" }, merge(gear.star("#f2c14e"), { fx: { glow: "#ffe9a0", spark: "sparkle" }, moves: ["shines"] }))],
            ["Gift wrap", merge({ fur: "#c0392b", stripes: false }, merge(gear.bigbow("#f2c14e"), { body: [{ f: "#f2c14e", d: "M17.2 5.8H18.6V15.8H17.2ZM10 10.4H25.6V11.6H10Z" }], moves: ["beckons"] }))],
            ["Mrs. Claws", merge({ fur: "#f2efe8" }, merge(gear.bonnet("#c0392b"), merge(gear.glasses(), { moves: ["sips tea"] })))],
            ["Sugar plum", merge({ fur: "#b890c8" }, merge(gear.tiara("#e4e4ec", "#e88aa4"), { fx: { spark: "sparkle" }, moves: ["shines"] }))]],
        mythics: [["Northern star", merge({ fur: "#1e2a4a", eye: "#e8ecff", stripes: false }, merge(gear.star("#f8f0c0"), { fx: { glow: "#e8ecff", spark: "star", float: true }, moves: ["wish star"] }))],
            ["Winter spirit", { fur: "#eaf4fb", shade: "#c0d8e8", stripes: false, fx: { alpha: 0.8, glow: "#d0e8ff", spark: "snow", float: true }, moves: ["snow flurry", "floats off"] }]] },
    { id: "valentine", name: "Valentine's", c: "#d64560", at: y => md(y, "02-14"), from: -4, to: 2, charm: "heart", spark: "heart", move: "beckons",
        pal: [["Rose", "#c0394b", "#f2efe8"], ["Blush", "#f0c0c0", "#d64560"], ["Cocoa truffle", "#5a3424", "#f0c0c0"], ["Cherry", "#a02030", "#f2efe8"], ["Lace", "#f6f0ea", "#d64560"], ["Strawberry", "#e05a6a", "#6a9a4a"],
            ["Velvet", "#6a1a2a", "#f2c0c8"], ["Lilac love", "#c8a8d8", "#d64560"], ["Candy heart", "#f8d0d8", "#d64560"]],
        roles: [["hearthead", "sweetheart"], ["cupid", "cupid"], ["rose", "romantic"], ["heartglasses", "lovebird"], ["ribbon", "valentine"]],
        legends: [["Cupid", merge({ fur: "#f6efe4" }, merge(gear.cupid(W), merge(gear.hearthead("#d64560"), { fx: { float: true, spark: "heart" }, moves: ["floats off", "takes flight"] })))],
            ["Love letter", { fur: "#f2e6d8", body: [{ f: "#f6f0ea", s: "#c8b8a8", w: 0.25, d: "M14 7.4H22V12.6H14Z" }, { s: "#c8b8a8", w: 0.25, d: "M14 7.4L18 10.4L22 7.4" }, { f: "#d64560", d: hp(18, 10.4, 0.4) }], moves: ["beckons"] }],
            ["Chocolatier", merge({ fur: "#8a5a3a" }, merge(gear.toque(), merge(gear.apron("#5a3424"), { moves: ["pulls a shot"] })))],
            ["Rose knight", merge({ fur: "#9a9590" }, { top: [{ f: "#b8bcc4", s: "#6a6e78", w: 0.3, d: "M1.6 6.6C1.4 1.8 11.6 1.8 11.4 6.6Z" }, { s: "#3a3e48", w: 0.5, d: "M2.4 5.8H10.6" }, { f: "#d64560", d: ell(9.6, 1.6, 1.2, 1.1) }], moves: ["charges"] })],
            ["Heartbeat", { fur: "#e05a6a", stripes: false, body: [{ f: "#f8d0d8", d: hp(13, 8, 0.4) + hp(17, 7.4, 0.45) + hp(15, 11, 0.4) + hp(21, 9, 0.45) + hp(19, 12.4, 0.4) + hp(24, 11.4, 0.4) }], fx: { glow: "#ff8aa0" }, moves: ["shines"] }],
            ["Matchmaker", merge({ fur: "#7f8a99" }, merge(gear.heartglasses("#d64560"), merge(gear.bowtie("#d64560"), { fx: { spark: "heart" }, moves: ["beckons"] })))]],
        mythics: [["True love", merge({ fur: "#f8e0e6", stripes: false }, merge(gear.cupidwings("#f2c14e"), { fx: { glow: "#ff8aa0", spark: "heart" }, moves: ["takes flight", "shines"] }))],
            ["Heartstring", { fur: "#c0394b", stripes: false, body: [{ s: "#f2c0c8", w: 0.4, d: "M10 8Q13 6 16 8T22 8T28 8" }], fx: { glow: "#ff8aa0", spark: "heart" }, moves: ["wish star"] }]] },
    { id: "easter", name: "Easter", c: "#a8c8e0", at: easter, from: -3, to: 3, charm: "egg", spark: "petal", move: "binky",
        pal: [["Pastel blue", "#b8d0e8", "#f2c14e"], ["Daffodil", "#f2d870", "#6a9a4a"], ["Lilac egg", "#d0c0e0", "#f2c14e"], ["Mint", "#c0e0c8", "#e88aa4"], ["Chick", "#f8e080", "#e8902a"], ["Robin egg", "#a8d8d8", "#6a4a3a"],
            ["Hot cross", "#c8904a", "#f2efe8"], ["Spring lamb", "#f4efe4", "#e88aa4"], ["Tulip", "#e87a8a", "#6a9a4a"]],
        roles: [["bunnyears", "bunny"], ["eggshell", "hatchling"], ["flowers", "posy"], ["bonnet", "bonnet"], ["bowtie", "parade"]],
        legends: [["Egg hunter", merge(HOUSE, merge(gear.straw("#e88aa4"), { body: [{ f: "#c8904a", d: "M8 12H13L12.4 15.6H8.6Z" }, { f: "#a8d8e8", d: ell(9.6, 11.6, 0.6, 0.8) }, { f: "#f2d870", d: ell(11.4, 11.6, 0.6, 0.8) }], moves: ["spyglass"] }))],
            ["Chocolate bunny", merge(sp.bunny("#5a3424"), merge(gear.bigbow("#f2c14e"), { fx: { spark: "sparkle" }, moves: ["binky"] }))],
            ["Painted egg", { fur: "#f4efe4", stripes: false, body: [{ s: "#e88aa4", w: 0.5, d: "M11 8L13 7L15 8L17 7L19 8L21 7L23 8" }, { s: "#6aa0d8", w: 0.5, d: "M11 10.4L13 9.4L15 10.4L17 9.4L19 10.4L21 9.4L23 10.4L25 9.4" }, { s: "#f2c14e", w: 0.5, d: "M12 12.8L14 11.8L16 12.8L18 11.8L20 12.8L22 11.8L24 12.8" }], moves: ["shines"] }],
            ["Spring hare", merge(sp.bunny("#b08a68"), merge(gear.flowers("#f4b0c4"), { fx: { spark: "petal" }, moves: ["binky", "petal shower"] }))],
            ["Basket weaver", merge({ fur: "#c8a070" }, merge(gear.bonnet("#e8c878"), { body: [{ s: "#a07040", w: 0.4, d: "M8 12H13M8 13.2H13M8 14.4H13M9 12V15.6M10.6 12V15.6M12.2 12V15.6" }], moves: ["pounds mochi"] }))],
            ["March hare", merge(sp.bunny("#9a7050"), merge(gear.tophat("#e88aa4"), merge(gear.bowtie("#e88aa4"), { moves: ["sips tea"] })))]],
        mythics: [["Golden egg", merge({ fur: "#e8b830", shade: "#b8861c", stripes: false }, merge(gear.eggshell("#fff2b0"), { fx: { glow: "#ffe9a0", spark: "sparkle" }, moves: ["shines"] }))],
            ["Spring spirit", merge({ fur: "#c8e8c0", stripes: false }, merge(gear.flowers("#f4b0c4"), { fx: { alpha: 0.85, float: true, glow: "#d0ffd0", spark: "petal" }, moves: ["petal shower", "floats off"] }))]] },
    { id: "newyear", name: "New Year's Eve", c: "#d8a830", at: y => md(y, "12-31"), from: -3, to: 3, charm: "coin", spark: "sparkle", move: "drops a beat",
        pal: [["Bubbly", "#f2e2a8", "#d8a830"], ["Twelve bells", "#c8ccd4", "#d8a830"], ["Glitter", "#e0d0e8", "#b070ff"], ["Firework", "#2a2a4a", "#e8602a"], ["Confetti", "#f2efe8", "#d64545"], ["Gold rush", "#d8a830", "#2a2420"],
            ["Sparkler", "#3a3440", "#f2c14e"], ["Ballroom", "#6a1a3a", "#d8a830"], ["Silver lining", "#9aa0a8", "#f2efe8"]],
        roles: [["partyhat", "reveller"], ["tophat", "toff"], ["confetti", "popper"], ["bowtie", "dancer"], ["tiara", "star"]],
        legends: [["Countdown", { fur: "#2a2a30", body: [{ f: "#f2efe8", d: ell(18, 9.4, 2.6, 2.6) }, { s: "#2a2420", w: 0.35, d: "M18 9.4V7.4M18 9.4L19.4 10" }], moves: ["wish star"] }],
            ["Pyrotechnic", { fur: "#e8602a", fx: { spark: "ember", glow: "#ffb040" }, moves: ["calls lightning"] }],
            ["Disco ball", { fur: "#c8ccd4", shade: "#8a9098", stripes: false, body: [coat({ s: "#ffffff", w: 0.3, d: "M0 3H20M0 5.6H20M0 8.2H20M4 0V10.5M8 0V10.5M12 0V10.5M16 0V10.5" })], fx: { spark: "sparkle" }, moves: ["drops a beat"] }],
            ["Toastmaster", merge({ fur: "#4a3426" }, merge(gear.tophat("#d8a830"), merge(gear.bowtie("#2a2420"), { moves: ["sips tea"] })))],
            ["First light", { fur: "#f2d8a8", fx: { glow: "#ffd890", spark: "sparkle" }, moves: ["shines"] }],
            ["Resolution", merge({ fur: "#7f8a99" }, merge(gear.glasses(), merge(gear.headband("#d8a830"), { moves: ["paints"] })))]],
        mythics: [["Midnight chime", merge({ fur: "#141428", eye: "#f2c14e" }, merge(gear.bell("#d8a830"), { fx: { glow: "#d8a830", spark: "star" }, moves: ["wish star"] }))],
            ["New dawn", { fur: "#f8c890", stripes: false, fx: { glow: "#ffb080", float: true, spark: "sparkle" }, moves: ["rises from the ashes"] }]] },
    { id: "lunar", name: "Lunar New Year", c: "#b8282a", at: y => md(y, lunarDays[y]), from: -3, to: 3, charm: "coin", spark: "ember", move: "beckons",
        pal: [["Lacquer red", "#b8282a", "#e8b830"], ["Gold coin", "#e8b830", "#b8282a"], ["Plum blossom", "#e8b8c8", "#8a2a4a"], ["Jadeite", "#6aa080", "#e8b830"], ["Tangerine", "#e8802a", "#3a7a3a"], ["Paper lantern", "#e84a3a", "#f2c14e"],
            ["Ink", "#2a2628", "#b8282a"], ["Peach bloom", "#f2c0a8", "#b8282a"], ["Firecracker", "#d8302a", "#f2c14e"]],
        roles: [["lantern", "lamplighter"], ["mandarin", "scholar"], ["horns", "dragonet"], ["knot", "fortune"], ["blossom", "florist"]],
        legends: [["Lion dancer", { fur: "#d8302a", stripes: false, behind: [{ f: "#f2c14e", d: ell(6.5, 7.4, 6.6, 6.2) }], top: [{ f: "#f2c14e", d: ell(6.5, 1.6, 1.2, 1.2) }, { f: W, d: "M2.4 4.6Q4 3.6 5.6 4.6V5.2Q4 4.4 2.4 5.2ZM7.4 4.6Q9 3.6 10.6 4.6V5.2Q9 4.4 7.4 5.2Z" }], moves: ["roar"] }],
            ["Red envelope", { fur: "#e8dcc8", body: [{ f: "#b8282a", d: "M14 7H20.6V13H14Z" }, { f: "#e8b830", d: ell(17.3, 9.6, 1, 1) }], moves: ["beckons"] }],
            ["Kite flyer", merge({ fur: "#c08550" }, merge(gear.headband("#b8282a"), { body: [{ s: "#f2efe8", w: 0.3, d: "M10 8Q8 4 9 0" }, { f: "#d64545", s: "#8a2626", w: 0.3, d: "M9 -3.6L10.4 -1.6L9 0L7.6 -1.6Z" }, { s: "#8a2626", w: 0.3, d: "M9 -3.6V0M7.6 -1.6H10.4" }], moves: ["wish star"] }))],
            ["Dumpling chef", merge({ fur: "#f2efe8" }, merge(gear.toque(), merge(gear.apron("#b8282a"), { fx: { spark: "steam" }, moves: ["pounds mochi"] })))],
            ["Plum poet", merge({ fur: "#7f8a99" }, merge(gear.mandarin("#2a2628"), merge(gear.blossom("#e8b8c8"), { fx: { spark: "petal" }, moves: ["paints"] })))],
            ["Drum master", merge({ fur: "#a07448" }, merge(gear.headband("#b8282a"), { body: [{ f: "#b8282a", d: ell(18, 10, 2.6, 2) }, { s: "#e8b830", w: 0.4, d: "M15.4 10H20.6" }], fx: { spark: "note" }, moves: ["drops a beat"] }))]],
        // a loong: no wings, the wyrm's long serpent build (WYRM) in gold, a red mane along its back, a red tuft at the
        // nape, and two long whiskers flowing back from its snout
        mythics: [["Golden dragon", { fur: "#e8b830", shade: "#b8861c", inner: "#fff2b0", iris: "#b8282a", ear: "none", stripes: false, plan: "dragon", planOver: WYRM, rim: "#8a6010",
                tail: { w: 3, c: "#e8b830" }, body: [WYRM_RIDGE("#b8282a")],
                head: [{ f: "#b8282a", d: "M10.6 6.4Q12.8 6.6 14 8.2Q12.6 8 12.8 9.2Q11.6 8.4 11.4 10Q10.6 8.6 10.6 6.4Z" }, { s: "#fff2b0", w: 0.9, d: "M2.2 8.6Q3.6 10.6 5.8 11.6Q7.8 12.4 9.8 11.8M2.6 9.6Q3.6 12 5.4 13Q7 13.8 8.6 13.4" }],
                fx: { glow: "#ffd060" }, moves: ["breathes fire", "takes flight"] }],
            // a koi (plans koi): its dorsal fin along its back (laid on the body, uv), a pectoral fin folded back against its belly
            ["Koi spirit", { fur: "#f2efe8", ear: "none", stripes: false, plan: "koi", nose: "#f2c6b0", tail: { c: "#f2efe8", w: 1.2 }, body: [coat({ s: "#cdbfae", w: 0.22, d: KOI_SCALES }), { f: "#e8802a", d: ell(14, 8, 2, 1.4) + ell(21, 10, 2.4, 1.6) },
                { f: "#f2efe8", s: "#cbbfb0", w: 0.25, o: 0.8, uv: true, d: KOI_DORSAL }, { s: "#d8cdc0", w: 0.15, uv: true, d: KOI_RAYS },
                { f: "#f2efe8", s: "#cbbfb0", w: 0.25, o: 0.85, uv: true, d: KOI_PECTORAL }], head: [{ f: "#e8802a", d: ell(9.4, 6, 1.6, 1.1) }, { s: "#ddd2c4", w: 0.35, d: KOI_GILL }],
                fx: { float: true, alpha: 0.9, spark: "bubble", glow: "#ffc080" }, moves: ["blows bubbles", "floats off"] }]] },
    { id: "midsummer", name: "Midsummer", c: "#6a9a4a", at: y => md(y, "06-21"), from: -3, to: 3, charm: "flower", spark: "firefly", move: "petal shower",
        pal: [["Meadow", "#9ab060", "#f2efe8"], ["Birch", "#ece6da", "#2a2420"], ["Wild strawberry", "#d8505a", "#6a9a4a"], ["Elderberry", "#4a2a4a", "#e8e0c0"], ["Sunlit", "#f2c860", "#e8802a"], ["Lakeside", "#6a9ab0", "#f2efe8"],
            ["Solstice", "#e8a040", "#f2e080"], ["Clover", "#6a9a5a", "#f2b0c8"], ["Cornflower", "#6a80c8", "#f2c14e"]],
        roles: [["leafcrown", "dancer"], ["flowers", "garland"], ["straw", "picnicker"], ["shades", "sunbather"], ["daisychain", "daisy"]],
        legends: [["Maypole dancer", merge({ fur: "#f2e0b0" }, merge(gear.flowers("#f4b0c4"), { body: [{ s: "#d64545", w: 0.5, d: "M10 7Q14 12 12 15.6" }, { s: "#4b84b6", w: 0.5, d: "M11 6.6Q17 11 16 15.6" }], moves: ["petal shower"] }))],
            ["Fiddler", merge({ fur: "#8a5a34" }, merge(gear.cap("#3a6a3a"), { fx: { spark: "note" }, moves: ["drops a beat"] }))],
            ["Midnight sun", { fur: "#f8d070", stripes: false, fx: { glow: "#ffe080", spark: "sparkle" }, moves: ["shines"] }],
            ["Herb gatherer", merge({ fur: "#a07448" }, merge(gear.straw("#6a9a4a"), { body: [{ s: "#5a8a3a", w: 0.5, d: "M8 15.6L9 11M9 15.6L10.6 11.4M10 15.6L12 12" }, { f: "#a898c0", d: ell(9, 11, 0.5, 0.5) + ell(12, 12, 0.5, 0.5) }], fx: { spark: "leaf" }, moves: ["leaf fall"] }))],
            ["Lake swimmer", merge(sp.otter("#6a4a32", "#c8a888"), merge(gear.flowers("#f2efe8"), { fx: { spark: "bubble" }, moves: ["blows bubbles", "juggles a pebble"] }))],
            ["Flower queen", merge({ fur: "#f2efe8" }, merge(gear.flowers("#f4b0c4"), merge(gear.tiara("#e8b830", "#d64560"), { fx: { spark: "petal" }, moves: ["petal shower"] })))]],
        mythics: [["Solar spirit", { fur: "#f8b030", stripes: false, fx: { alpha: 0.9, float: true, glow: "#ffd060", spark: "ember" }, moves: ["shines", "floats off"] }],
            ["Pixie", merge({ fur: "#c8e0b0", stripes: false, ear: "fox" }, merge({ back: fairyWing("#e8fcf0", "#7aa868") }, { fx: { float: true, glow: "#e0ffd0", spark: "sparkle" }, moves: ["takes flight", "casts a spell"] }))]] },
    { id: "birthday", name: "Birthday", c: "#e88aa4", at: null, from: -3, to: 3, charm: "heart", spark: "star", move: "wish star",
        pal: [["Frosting", "#f8e8f0", "#e88aa4"], ["Sprinkles", "#f2efe8", "#4b84b6"], ["Buttercream", "#f2e0b0", "#e88aa4"], ["Chocolate cake", "#5a3424", "#f2efe8"], ["Balloon", "#d64545", "#f2efe8"], ["Lemon drizzle", "#f2d870", "#f2efe8"],
            ["Red velvet", "#9a2a30", "#f2efe8"], ["Funfetti", "#f6f0e4", "#b070ff"], ["Candle glow", "#e8c070", "#e8602a"]],
        roles: [["partyhat", "partygoer"], ["candle", "wishmaker"], ["bigbow", "gift"], ["confetti", "funster"], ["papercrown", "royal"]],
        legends: [["Birthday cake", merge({ fur: "#f8e8f0", stripes: false }, merge(gear.candle("#4b84b6"), { body: [{ f: "#e88aa4", d: "M10 9.6H26V11H10Z" }, { f: "#5a3424", d: "M10 12.4H26V13.6H10Z" }], moves: ["wish star"] }))],
            ["Piñata", { fur: "#e88aa4", stripes: false, body: [coat({ s: "#f2c14e", w: 0.8, d: "M0 3H20" }), coat({ s: "#4b84b6", w: 0.8, d: "M0 5.6H20" }), coat({ s: "#6a9a4a", w: 0.8, d: "M0 8.2H20" })], moves: ["juggles a pebble"] }],
            ["Balloon artist", merge({ fur: "#7f8a99" }, { top: [{ s: "#f2efe8", w: 0.3, d: "M10 4L12 -0.6" }, { f: "#d64545", d: ell(12.2, -1, 1.2, 1.4) }], moves: ["floats off"] })],
            ["Party magician", merge({ fur: "#2a2420" }, merge(gear.tophat("#b070ff"), merge(gear.bowtie("#b070ff"), { fx: { spark: "star" }, moves: ["casts a spell"] })))],
            ["Gift giver", merge({ fur: "#4b84b6", stripes: false }, merge(gear.bigbow("#f2c14e"), { body: [{ f: "#f2c14e", d: "M17.2 5.8H18.6V15.8H17.2Z" }], moves: ["beckons"] }))],
            ["Sparkler", { fur: "#2a2420", fx: { glow: "#ffd890", spark: "sparkle" }, moves: ["shines"] }]],
        mythics: [["Wish", { fur: "#e8ecff", shade: "#c0c8e8", stripes: false, fx: { glow: "#ffffff", spark: "star", float: true, alpha: 0.85 }, moves: ["wish star", "floats off"] }],
            ["Golden candle", merge({ fur: "#e8b830", shade: "#b8861c", stripes: false }, merge(gear.candle("#fff2b0"), { fx: { glow: "#ffe9a0", spark: "ember" }, moves: ["shines"] }))]] }
];
// the twelve animals of each holiday's menagerie, taken in turn from these
const roster = [["fox", () => sp.fox("#d0702a", W, "#2a2018")], ["red panda", () => sp.redpanda("#b84a1e", "#2a1610")], ["raccoon", () => sp.raccoon("#8a8580", "#2a2624")], ["lynx", () => sp.lynx("#c8a070", "#7a5a3a")],
    ["tiger", () => sp.tiger("#e0802a", "#2a1810")], ["shiba", () => sp.shiba("#d8843a", W)], ["wolf", () => sp.wolf("#8a8580", "#d8d2c8", "#4a4642")], ["bunny", () => sp.bunny("#9a7050")], ["hamster", () => sp.hamster("#d89a50", W)],
    ["otter", () => sp.otter("#6a4a32", "#c8a888")], ["bear", () => sp.bear("#7a5030", "#b08860")], ["panda", () => sp.panda("#f4f2ee", "#2a2828")], ["squirrel", () => sp.squirrel("#b8582a", "#f2e6d4")],
    ["fennec", () => sp.fennec("#e8c890", W)], ["hedgehog", () => sp.hedgehog("#c8a888", "#5a4430")], ["corgi", () => sp.corgi("#d8843a", W)], ["husky", () => sp.husky("#6a6a70", W)], ["fawn", () => sp.fawn("#b8743a")],
    ["skunk", () => sp.skunk("#222024", W)], ["koala", () => sp.koala("#9a9694", "#f2e6e0")], ["mouse", () => sp.mouse("#9a7a5a")], ["axolotl", () => sp.axolotl("#f2a8b8", "#d8607a")]];
const cap1 = s => s[0].toUpperCase() + s.slice(1);
const coatStyles = [["", f => ({ fur: f })], [" tabby", (f, a) => merge({ fur: f }, pat.tabby(lum(f) < 0.25 ? lighter(f, 0.3) : darker(f, 0.35)))], [" with socks", f => merge({ fur: f }, pat.socks())],
    [" tuxedo", f => merge({ fur: f }, pat.tuxedo())], [" spotted", (f, a) => merge({ fur: f }, pat.spots(a))]];
const rarePats = [f => pat.tabby(darker(f, 0.35)), () => pat.tuxedo(), () => pat.socks(), (f, a) => pat.spots(a), (f, a) => pat.tortie(a)];
// an animal dressed up (the holidays' epics): Santa's whole suit, red with white fur trim at the collar and hem and a
// black belt with a gold buckle; a bat's costume, black wings (whatever the palette) on a strap round the chest and a
// headband of pointed bat ears, so the animal under it stays itself
const BATC = "#2a2228", BAT_RIM = lighter(BATC, 0.35);
// a garment's panel on the flank from x0 to x1, the back line down to under the belly, in steps (a mark bends only at its points)
const flank = (x0, x1) => { const xs = Array.from({ length: 9 }, (_, i) => r2(x0 + (x1 - x0) * i / 8)); return `M${xs.map(x => x + " 0").join("L")}L${xs.reverse().map(x => x + " 10.3").join("L")}Z`; };
const suits = {
    // the coat in short steps so it lies along the back's curve (lying), and over the near legs so sitting keeps it on chest and back
    santa: () => ({ stripes: false, body: [coat({ f: "#c0392b", over: true, d: flank(-0.4, 14.6) }), coat({ f: W, over: true, d: flank(13.4, 16.1) }),
            coat({ f: "#1c1410", over: true, d: flank(7.2, 8.8) }), coat({ f: "#e8b830", over: true, d: "M6.9 5.4H9.1V7.8H6.9Z" }), coat({ f: "#1c1410", over: true, d: "M7.5 6H8.5V7.2H7.5Z" })],
        top: [{ f: W, d: "M2 10.6Q6.5 13.6 11 10.6Q11.6 11.8 11.1 12.8Q6.5 15.4 1.9 12.8Q1.4 11.8 2 10.6Z" }, { s: "#d8ccbc", w: 0.25, d: "M2.6 12Q6.5 14.2 10.4 12" }] }),
    batwings: () => ({ back: batWing(BATC, BAT_RIM), top: [{ s: BATC, w: 0.7, d: "M2.4 10.8Q6.4 12.8 10.4 10.8" }, { s: BATC, w: 0.6, d: "M2.2 4Q6.5 1.4 10.8 4" },
        { f: BATC, s: BAT_RIM, w: 0.2, d: "M4 2.8L3.4 -0.8L5.8 2Z" + "M9 2.8L9.6 -0.8L7.2 2Z" }] })
};
H.forEach((h, hi) => {
    const gearOf = (g, c) => gear[g](c, lighter(c, 0.5));
    block(h.id, [h.id, "coat"]);
    for (const [st, mk] of coatStyles)
        h.pal.slice(0, 7).forEach(([n, f, a]) => add("common", n + st, merge(mk(f, a), charm(h.charm, a)), 10, [st ? st.trim().replace("with ", "") : "plain"]));
    block(h.id, [h.id, "costume"]);
    h.roles.forEach(([g, r]) => h.pal.slice(0, 5).forEach(([n, f, a]) => add("uncommon", n + " " + r, merge({ fur: f }, gearOf(g, a)), 10, [r])));
    block(h.id, [h.id, "dressup"]);
    h.roles.forEach(([g, r], ri) => h.pal.slice(5).forEach(([n, f, a]) => add("rare", n + " " + r, merge(merge({ fur: f }, rarePats[ri](f, a)), merge(gearOf(g, a), { fx: { spark: "sparkle" } })), 10, [r])));
    block(h.id, [h.id, "menagerie"]);
    for (let j = 0; j < 12; j++) {
        const [n, mk] = roster[(hi * 5 + j) % roster.length], [g, r] = h.roles[j % 5], a = h.pal[j % 9][2];
        add("epic", cap1(r) + " " + n, merge(mk(), merge(merge(gearOf(g, a), suits[g] ? suits[g]() : {}), { fx: { spark: h.spark }, moves: [h.move] })));
    }
    block(h.id, [h.id, "legend"]);
    h.legends.forEach(([n, s]) => add("legendary", n, s));
    h.mythics.forEach(([n, s]) => add("mythic", n, s));
});
block("main", []);

settle();
// ---- the 5× catalogue: generated families on top of the hand-made ones, then the weather pools ----
// Pun names wink at films (tag reel), TV (screen) and games (arcade) without using a title. Pun skins carry a move
// of their own and a bigMove the cat learns for them at cat level 100 (CafeCat.qml).
const OLD = list.length; // skins before the 5×: the first Mythics set keeps to these
// add candidates in order until n skins of the tier are in; a name already in the pool is skipped
function fill(tier, n, cands) {
    let k = 0;
    for (const c of cands) {
        // by index, not `const [name, spec, tags, w] of`: the shell's JS engine left w from the row before when a row was shorter
        const name = c[0], spec = c[1], tags = c[2], w = c[3];
        if (k === n)
            break;
        if (byId[(POOL === "main" ? "" : POOL + "-") + slug(name)])
            continue;
        add(tier, name, spec, w, tags);
        k++;
    }
    if (k < n)
        throw new Error(`Skins: ${POOL} ${tier} has ${k} of ${n}`); // the tests catch it before the shell does
}
const tone = (c, t) => t > 0 ? lighter(c, t) : deep(c, -t);
// a named part: a species, a pattern or a piece of gear, in fur f and accent a (a hamster keeps its pale muzzle and belly: the accent is its gear's)
const part = (k, f, a) => sp[k] ? (k === "bunny" ? sp.bunny(f) : k === "hamster" ? sp.hamster(f, W) : sp[k](f, a, darker(a, 0.5))) : pat[k] ? pat[k](a, darker(a, 0.5)) : gear[k](a, lighter(a, 0.5));
// a pun row: [name, fur, accent, "part+part", spark, move, bigMove]
function pun([name, f, a, parts, spark, move, big], tags, fx) {
    const s = parts.split("+").filter(k => k).reduce((o, k) => merge(o, part(k, f, a)), { fur: f });
    return [name, merge(s, { fx: Object.assign({ spark }, fx), moves: [move], bigMove: big }), tags];
}
// round-robin over lists of candidates, so a family short of names doesn't crowd the rest out
const flatMap = (a, f) => [].concat(...a.map(f)); // the shell's JS engine has no Array.flat or flatMap
const weave = (...ls) => [].concat(...Array.from({ length: Math.max(...ls.map(l => l.length)) }, (_, i) => ls.map(l => l[i]).filter(x => x)));
// the five Insanity looks of a tin, on any base spec
const wildFx = [
    (c) => ({ fx: { hue: true, glow: lighter(c, 0.4) } }),
    (c) => ({ fx: { glow: c, float: true } }),
    (c) => ({ fx: { glow: "#f0f0ff", float: true, spark: "star" } }),
    (c) => ({ fx: { glitch: true, hue: true } }),
    (c) => merge(gear.halo("#ffe8a0"), { fx: { glow: "#ffe8a0", float: true } })
];
const wildNames = ["Infinite", "Primordial", "Celestial", "Paradox", "Ascended"];
const wild = (base, c, i, spark, move) => merge(merge(i === 1 ? recolour(base, darker(c, 0.4)) : base, { fx: { spark } }), merge(wildFx[i](c), { moves: [move], bigMove: "grand finale" }));
// a comet's dragon: the wyrm's dragon head in profile (horns and all) on the dragon's build, a ridge of spines down its back,
// plates under its neck and belly, two membrane wings (the far one up behind the near), its tail drawn out into a comet's
// trail of star-blue; its pale hide edged and shaded darker, so it holds on a pale ground
const farWing = (c, line) => batWing(c, line).map(m => Object.assign({}, m, { d: m.d.replace(/(-?\d*\.?\d+) (-?\d*\.?\d+)/g, (_, x, y) => r2(+x + 2.2 + (x - 17) * 0.05) + " " + r2(y - 1.6 - (x - 17) * 0.06)) }));
const cometDragon = c => { const sh = darker(c, 0.34), ln = darker(c, 0.55), pl = mix(c, "#9ab4f4", 0.4);
    return { plan: "dragon", planOver: { head: WYRM.head, tail: { taper: 0.45, fluff: 0.85 } }, ear: "none", stripes: false, shade: sh, inner: pl, nose: ln, paw: sh, eye: "#1e1414", iris: "#5a7ae0",
        back: farWing(darker(c, 0.42), ln).concat(batWing(mix(darker(c, 0.18), "#9ab4f4", 0.2), ln)), tail: { w: 3.2, c, tip: "#a8bef8", fade: 1 },
        body: [WYRM_RIDGE(sh), coat({ f: pl, s: sh, w: 0.25, d: "M-0.6 3.2Q1.4 6.4 4 7.8Q9 8.8 14.6 8.4V10.8Q7 11.2 -0.6 10.8Z" }),
            coat({ s: ln, w: 0.22, d: "M-0.6 4.6L0.8 4.4M-0.6 6.2L1.8 5.9M-0.6 7.8L3 7.4" + [4.4, 6.2, 8, 9.8, 11.6, 13.4].map(u => `M${u} ${r2(8 + 0.03 * u)}V10.8`).join("") })],
        moves: ["breathes fire"] }; };
// a winged or horned beast for the mythics, in colour c
const beasts = [
    ["dragon", (c, sky) => sky === "Comet" ? cometDragon(c) : merge(beastHorns(c), { plan: "dragon", ear: "frill", stripes: false, back: batWing(darker(c, 0.2), darker(c, 0.45)), tail: { w: 3.6 }, moves: ["breathes fire"] })],
    // a phoenix; a comet's (sky Comet) white, its crest and tail feathers in a comet's cool star-blue to violet, its beak a raptor's horn-grey;
    // a pale one's crest edged as its body is
    ["phoenix", (c, sky) => { const cm = sky === "Comet", hot = cm ? "#9ab4f4" : "#f8c040";
        return { plan: "phoenix", ear: "none", behind: CREST.map(d => Object.assign({ f: c, d }, lum(c) > 0.7 ? { s: darker(c, 0.42), w: 0.6 } : {})).concat(CREST_IN.map(d => ({ f: hot, d }))), stripes: false,
            nose: cm ? "#8e9199" : "#f0b030", paw: cm ? "#a8aed0" : "#e8a030", tail: { w: 1.5, c: cm ? "#c4d0f8" : lighter(c, 0.2), tip: cm ? "#8a6ae0" : "#f8d040", n: 3 },
            back: foldWing(lighter(c, 0.1), lighter(c, 0.25), hot, darker(c, 0.3)), fx: { spark: "ember", float: true }, moves: ["rises from the ashes"] }; }],
    // a comet's brush drawn out to a finer point (plans tail.point): pale, lying, it read as a paddle
    ["griffin", (c, sky) => ({ plan: "griffin", planOver: sky === "Comet" ? { tail: { point: 1 } } : undefined, ear: "none", stripes: false, nose: "#d8a030", paw: "#77716c", shade: darker(c, 0.34), eye: "#1e1414", iris: "#f2c14e", head: [{ f: darker(c, 0.3), d: EAGLE_BROW }],
        back: bigWing(lighter(c, 0.45), lighter(c, 0.25), darker(c, 0.25), darker(c, 0.2)), moves: ["takes flight"] })],
    // a kirin: a horse's head and neck (the unicorn's plan), a mane, two short horns curved back from the brow over
    // small laid-back ears, a small beard, scales along its back and flank, an ox's tail with a pointed brush
    ["kirin", (c, sky) => { const h = lum(c) > 0.55 ? mix(c, "#6a5038", 0.5) : lighter(c, 0.4), m = darker(c, 0.3);
        return { plan: "unicorn", planOver: { tail: Object.assign({ tuft: 1.1, brush: 1, fluff: 0, len: 0.9 }, sky === "Comet" ? { point: 1 } : {}) }, ear: "kirin", stripes: false, paw: h, eye: "#1e1414", iris: "#3a2a24", tail: { w: 1.6, tip: m }, behind: horseMane(m, m, darker(c, 0.2)),
            top: [{ f: darker(h, 0.12), s: darker(h, 0.45), w: 0.3, d: KIRIN_HORN_FAR }, { f: h, s: darker(h, 0.45), w: 0.3, d: KIRIN_HORN }], head: [{ f: m, d: KIRIN_BEARD }], body: [coat({ s: darker(c, 0.22), w: 0.28, d: KIRIN_SCALES })],
            fx: { glow: lighter(c, 0.45) }, moves: ["horn sparkle"] }; }],
    // a wyrm: a wingless dragon-serpent (plans dragon, CatMoves.js shapes serpent, skulls wyrm), no ears; its tail as
    // thick as its thin rump, so it runs on out of it; a dark one edged lighter, so it holds on a dark ground
    ["wyrm", c => merge(Object.assign(pat.ticked(darker(c, 0.3)), { head: [] }), { plan: "dragon", planOver: WYRM, ear: "none", rim: lighter(c, 0.3), tail: { w: 3, c }, body: [WYRM_RIDGE(darker(c, 0.2))], moves: ["opens a portal"] })]
];
const gearName = { beanie: "beanie", scarf: "scarf", bowtie: "bow tie", beret: "beret", cap: "cap", tophat: "top hat", tie: "tie", headband: "headband", bell: "bell", ribbon: "ribbon",
    monocle: "monocle", circlet: "circlet", gemcollar: "gem collar", laurel: "laurel", medal: "medal", earring: "earring", tiara: "tiara", halo: "halo", chain: "chain", crown: "crown",
    straw: "straw hat", shades: "shades", flowers: "flower crown", bandana: "bandana", glasses: "glasses", earmuffs: "earmuffs", headphones: "headphones", lantern: "lantern",
    jumper: "jumper", cape: "cape", horns: "horns", bigbow: "big bow" };

// main · common: coffee origins, spices and blooms, each in a dozen tones
const origins = [["Ethiopian", "#8a5a3a"], ["Kenyan", "#7a3a2a"], ["Colombian", "#6a4428"], ["Brazilian", "#9a6a3a"], ["Sumatran", "#4a3424"], ["Guatemalan", "#7a4a30"], ["Yemeni", "#8a4a2a"],
    ["Kona", "#a8784a"], ["Costa Rican", "#6a3a22"], ["Rwandan", "#8a3a3a"], ["Peruvian", "#9a7448"], ["Honduran", "#5a3a26"], ["Panama", "#b08050"], ["Burundi", "#7a4a3a"], ["Java", "#4a3020"],
    ["Mexican", "#a06a40"], ["Nicaraguan", "#6a4a34"], ["Ugandan", "#5a3220"], ["Tanzanian", "#8a6040"], ["Salvadoran", "#7a5434"]];
const processes = [["washed", 0.3], ["natural", -0.1], ["honey", 0.15], ["anaerobic", -0.25], ["light roast", 0.42], ["medium roast", 0], ["dark roast", -0.4], ["cold brew", -0.2],
    ["pour-over", 0.22], ["French press", -0.15], ["espresso", -0.32], ["ristretto", 0.08]];
const spices = [["Cinnamon", "#a0582a"], ["Cardamom", "#a8a070"], ["Nutmeg", "#8a5a3a"], ["Clove", "#5a3424"], ["Ginger", "#d0903a"], ["Vanilla", "#f0e0b8"], ["Saffron", "#e0a020"],
    ["Anise", "#6a5040"], ["Maple", "#b8703a"], ["Honey", "#d8a040"], ["Molasses", "#3a2418"], ["Hazelnut", "#a07850"], ["Almond", "#e0c8a0"], ["Cocoa", "#5a3a2a"], ["Mint", "#a8d8b8"],
    ["Orange", "#e8883a"], ["Cherry", "#a83040"], ["Coconut", "#f2ece0"], ["Toffee", "#b8804a"], ["Pistachio", "#b8c888"]];
const treats = [["bun", 0.25], ["biscuit", 0.1], ["cake", 0.35], ["latte", 0.45], ["swirl", -0.1], ["crumble", -0.2], ["loaf", 0.05], ["tart", -0.3], ["cookie", 0.18], ["fudge", -0.38],
    ["scone", 0.3], ["roll", -0.05]];
const blooms = [["Rose", "#d87a8a"], ["Lilac", "#b8a0d0"], ["Peony", "#f0a0b8"], ["Tulip", "#e05a5a"], ["Iris", "#6a6ab8"], ["Poppy", "#d8402a"], ["Marigold", "#e8a030"], ["Violet", "#8a5ab0"],
    ["Daffodil", "#f0d050"], ["Orchid", "#c870c0"], ["Magnolia", "#f0d8d0"], ["Camellia", "#d8506a"], ["Dahlia", "#a8304a"], ["Aster", "#9a8ad0"], ["Heather", "#a87a9a"], ["Foxglove", "#c880b0"],
    ["Bluebell", "#7a8ad8"], ["Clover", "#d8a0b8"], ["Thistle", "#9a7ab0"], ["Lotus", "#f0b8c8"]];
const forms = [["petal", 0.3], ["bud", -0.15], ["bloom", 0], ["meadow", -0.3], ["posy", 0.15], ["garland", -0.08], ["dew", 0.42], ["blush", 0.22], ["stem", -0.22], ["wreath", -0.36],
    ["bouquet", 0.08], ["leaf", -0.42]];
const family = (names, mods, tag) => flatMap(names, ([n, c]) => mods.map(([m, t]) => [n + " " + m, { fur: tone(c, t) }, [tag]]));
fill("common", 600, weave(family(origins, processes, "origin"), family(spices, treats, "spice"), family(blooms, forms, "bloom")));

// main · uncommon: the sixty coats above in nine mixed patterns
const coats60 = origins.concat(spices, blooms);
const combos = [
    ["harlequin", c => merge({ fur: W, shade: "#d8ccbc" }, pat.harlequin(c))],
    ["masked", c => merge({ fur: c }, pat.mask(darker(c, 0.45)))],
    ["mitted", c => merge(merge({ fur: c }, pat.socks()), pat.blaze())],
    ["smoke", c => merge({ fur: darker(c, 0.3) }, pat.ticked(lighter(c, 0.25)))],
    ["lynx point", c => merge(merge({ fur: lighter(c, 0.6) }, pat.point(c)), Object.assign(pat.tabby(deep(c, 0.4)), { body: NONE }))], // stripes on the points only
    // stripes within the calico's two back patches, not across its white
    ["caliby", c => merge(merge({ fur: W }, pat.calico(c, deep(c, 0.5))), { tail: { ring: deep(c, 0.3) }, body: [coat({ f: deep(c, 0.3), o: 0.7, d: [[5.6, 4, 0.45, 0], [8.4, 4.2, 0.45, 0.2], [15, 4.6, 0.45, 0.3], [17.8, 4.4, 0.4, 0.5]].map(a => stripe(...a)).join("") })] })],
    ["torbie", c => merge(merge({ fur: c }, pat.tortie(lighter(c, 0.4))), pat.tabby(deep(c, 0.35)))], // light patches over the dark stripes, as a red over a brown
    ["blaze tuxedo", c => merge(merge({ fur: darker(c, 0.4) }, pat.tuxedo()), pat.blaze())],
    ["ghost tabby", c => merge({ fur: lighter(c, 0.3) }, pat.tabby(lighter(c, 0.1)))]
];
fill("uncommon", 480, weave(...combos.map(([k, mk]) => coats60.map(([n, c]) => [n + " " + k, mk(c), [k.replace(" ", "")]]))));

// main · rare: thirty-five outfits in seven trades, on thirteen coats
const outfits = [
    ["harbour", "#2e4a7a", [["harbour pilot", "cap", "scarf"], ["deckhand", "beanie", "bandana"], ["lighthouse keeper", "earmuffs", "scarf"], ["harbour master", "cap", "tie"], ["sailor", "beret", "bowtie"]]],
    ["alpine", "#c0392b", [["ski bum", "beanie", "shades"], ["mountaineer", "headband", "scarf"], ["chalet host", "earmuffs", "bell"], ["alpine guide", "cap", "bandana"], ["snowshoer", "earmuffs", "shades"]]],
    ["atelier", "#8a4a8a", [["painter", "beret", "apron"], ["sculptor", "headband", "apron"], ["tailor", "glasses", "tie"], ["milliner", "tophat", "ribbon"], ["designer", "shades", "bigbow"]]],
    ["parlour", "#d8a030", [["card sharp", "tophat", "bowtie"], ["dealer", "cap", "tie"], ["magician", "tophat", "cape"], ["socialite", "tiara", "chain"], ["dowager", "bonnet", "chain"]]],
    ["orchestra", "#7a2a3a", [["conductor", "glasses", "bowtie"], ["cellist", "beret", "scarf"], ["drummer", "headphones", "bandana"], ["soprano", "flowers", "bigbow"], ["pianist", "glasses", "tie"]]],
    ["meadow", "#6a9a4a", [["beekeeper", "straw", "scarf"], ["shepherd", "straw", "bell"], ["botanist", "glasses", "flowers"], ["meadow picnic", "straw", "bigbow"], ["hayrider", "cowboy", "bandana"]]],
    ["lodge", "#7a4a2a", [["trapper", "beanie", "scarf"], ["woodcutter", "cap", "bandana"], ["fireside reader", "glasses", "scarf"], ["innkeeper", "apron", "bowtie"], ["lodge cook", "toque", "apron"]]]
];
const coats13 = tenCoats.concat([["Smoke", "#4a4a52"], ["Fawn", "#d8b898"], ["Silver", "#b8b8c0"]]);
const gearOn = (g, c) => gear[g](c, lighter(c, 0.5));
fill("rare", 420, weave(...flatMap(outfits, ([tag, c, os]) => os.map(([o, g1, g2]) =>
    coats13.map(([n, f]) => [n + " " + o, merge(merge({ fur: f }, gearOn(g1, c)), gearOn(g2, c)), [tag]])))));

// main · epic: thirty animals in ten jobs
const roster30 = roster.concat([["seal", () => sp.seal("#8a8a90", "#6a6a72")], ["badger", () => sp.badger("#6a6a6a", W)], ["cheetah", () => sp.cheetah("#e0b060", "#2a2018")],
    ["jaguar", () => sp.jaguar("#d8a050", "#2a2018")], ["ferret", () => sp.ferret("#c8a878", "#5a4430", "#3a2a1e")], ["capybara", () => sp.capybara("#9a6a40")],
    ["leopard", () => sp.leopard("#d8b070", "#3a2a1a")], ["lion", () => sp.lion("#d8a050")]]);
const jobs = [["barista", [["apron", "#3a7a5a"]]], ["chef", [["toque", "#f6efe4"]]], ["captain", [["cap", "#2e4a7a"], ["scarf", "#f6efe4"]]], ["dandy", [["tophat", "#2a2420"], ["monocle", "#d8a030"]]],
    ["bard", [["beret", "#8a4a8a"], ["scarf", "#d8a030"]]], ["ranger", [["leafcrown", "#6a9a4a"], ["scarf", "#7a5a3a"]]], ["cowpoke", [["cowboy", "#8a5a2a"], ["bandana", "#c0392b"]]],
    ["rocker", [["headphones", "#c0392b"], ["shades", "#2a2420"]]], ["monarch", [["crown", "#d8a030"], ["cape", "#8a2a3a"]]], ["sage", [["glasses", "#2a2420"], ["bowtie", "#3a5a8a"]]]];
// an apron: a capybara's big head hides its chest, so in place of an apron it
// wears a small neckerchief knotted round its throat, its point down over the upper chest, hung from the head as the
// seal's strap is, so it goes with the neck however it stands, sits or lies
const shapeOf = o => plans[o.plan] && plans[o.plan].body && plans[o.plan].body.shape;
const apronOn = (o, c) => shapeOf(o) === "barrel" ? { top: [{ f: c, s: darker(c, 0.35), w: 0.25, d: "M4.4 11.2Q7.8 12.6 11.2 10.8L8.2 14.2Z" }, { s: darker(c, 0.3), w: 0.45, d: "M4.4 11.2Q7.8 12.6 11.2 10.8" }] }
    : gearOn("apron", c);
fill("epic", 280, weave(...jobs.map(([j, gs]) => roster30.map(([n, mk]) => [cap1(j) + " " + n, gs.reduce((o, [g, c]) => merge(o, g === "apron" ? apronOn(o, c) : gearOn(g, c)), mk()), [j]]))));

// main · puns for the legendary and mythic tiers
const reel = [
    ["Lord of the Rinds", "#c8a060", "#d8a030", "", "sparkle", "casts a spell", "opens a portal", 1],
    ["Purrassic Park", "#6a8a4a", "#c8b070", "horns", "leaf", "roar", "breathes fire", 1],
    ["Star Paws", "#e8dcc8", "#3a5a9a", "", "star", "charges", "takes flight", 1],
    ["The Catrix", "#1a1a1a", "#3ac060", "", "sparkle", "glitches out", "somersault", 1],
    ["Furzen", "#e0f0f8", "#7ab8e0", "", "snow", "snow flurry", "wish star", 1],
    ["The Lyin' King", "#d8a050", "#8a4a1e", "", "sun", "roar", "crowns itself", 1],
    ["Bread Runner", "#2a2a3a", "#e05a8a", "shades+chain", "drop", "scans", "fades through the bar", 1],
    ["Interstellatte", "#1a1a2a", "#e8e0f0", "", "star", "floats off", "opens a portal", 1],
    ["Catatouille", "#8a8a90", "#f6efe4", "", "croissant", "juggles beans", "takes a bow"],
    ["Mewception", "#4a4a52", "#c8c8d0", "tie+chain", "gear", "spins on the spot", "opens a portal"],
    ["Jumeownji", "#7a5a2a", "#3a6a2a", "leopard+bandana", "leaf", "drums the bar", "war dance"],
    ["The Meowtian", "#d86a3a", "#f6efe4", "headband", "dust", "balances a bean", "victory lap"],
    ["Back to the Furture", "#b8b0a8", "#d8802a", "", "bolt", "charges", "fades through the bar"],
    ["The Godfurther", "#2a2420", "#c0392b", "", "petal", "beckons", "crowns itself"],
    ["Furry Road", "#c8803a", "#3a3a3a", "shades+bandana", "flame", "charges", "breathes fire"],
    ["The Purrminator", "#3a3a40", "#d64541", "", "gear", "scans", "reboot"],
    ["Ghost Dusters", "#d8c8a0", "#d8802a", "", "ghost", "boo", "vanishes in smoke"],
    ["Catanic", "#e8d8c8", "#2e4a7a", "", "drop", "takes a bow", "floats off"],
    ["Catsablanca", "#d8c8b0", "#4a3a2a", "cap+tie", "note", "sips tea", "blows a kiss"],
    ["Purrates of the Caribbean", "#8a5a3a", "#c0392b", "", "coin", "spyglass", "somersault"],
    ["The Princess Pride", "#e8c8a0", "#8a2a3a", "tiara+cape", "heart", "blows a kiss", "crowns itself"],
    ["Groundcat Day", "#8a6a4a", "#d8a030", "hamster+scarf", "sun", "spins on the spot", "moonwalk"],
    ["Bite Club", "#c8b8a8", "#c0392b", "bandana", "bubble", "charges", "war dance"],
    ["Mean Purrls", "#f2c0d0", "#e8608a", "bigbow+heartglasses", "heart", "blows a kiss", "takes a bow"],
    ["The Sound of Mewsic", "#c8a878", "#6a9a4a", "flowers+apron", "note", "spins on the spot", "drops a beat"],
    ["Night at the Mewseum", "#5a4a3a", "#d8a030", "cap+tie", "star", "beckons", "fades through the bar"],
    ["Ocean's Elevenses", "#3a3a40", "#d8a030", "tie+shades", "coin", "pulls a bean from its ear", "vanishes in smoke"],
    ["Top Bun", "#c8a060", "#3a5a2a", "shades+cap", "croissant", "takes flight", "victory lap"],
    ["Gravitea", "#f0f0f8", "#5a6a8a", "headphones", "cup", "floats off", "somersault"],
    ["The Whining", "#6a4a3a", "#c0392b", "jumper", "z", "beckons", "fades through the bar"],
    ["Ameowlie", "#2a2420", "#c0392b", "beret", "heart", "blows a kiss", "wish star"],
    ["Twilatte", "#e8e0d8", "#8a2a3a", "fangs+cape", "sparkle", "shines", "takes flight"],
    ["Meowlien", "#2a2a30", "#7ac060", "fangs", "drop", "glitches out", "vanishes in smoke"]
];
const screen = [
    ["Game of Scones", "#d8d0c8", "#3a3a3a", "", "flame", "breathes fire", "crowns itself", 1],
    ["Stranger Strings", "#6a4a3a", "#d64541", "", "bolt", "glitches out", "opens a portal", 1],
    ["Doctor Mew", "#7a5a3a", "#2e4a7a", "", "policebox", "vanishes in smoke", "opens a portal", 1],
    ["Furturama", "#e08a3a", "#2a6ab8", "", "gear", "reboot", "takes flight", 1],
    ["House of the Flagon", "#f0e8e0", "#c0392b", "", "ember", "breathes fire", "takes flight", 1],
    ["Star Treat", "#d8b040", "#2a2420", "", "star", "spins on the spot", "wish star", 1],
    ["The Coffice", "#c8b090", "#2e4a7a", "tie+glasses", "mug", "sneaks a sip", "takes a bow"],
    ["Purrlock", "#3a3a40", "#8a6a4a", "", "spyglass", "scans", "pulls a bean from its ear"],
    ["Peaky Blenders", "#4a4a4a", "#2a2420", "cap+tie", "dust", "beckons", "charges"],
    ["Downton Tabby", "#c8a070", "#2a2420", "tabby+bowtie", "cup", "sips tea", "takes a bow"],
    ["Breaking Bread", "#c8b080", "#e8c030", "", "croissant", "pulls a shot", "vanishes in smoke"],
    ["Barks and Recreation", "#c89060", "#3a7a5a", "cap+scarf", "leaf", "waves its tail", "victory lap"],
    ["The Walking Bread", "#8a9a7a", "#5a4a3a", "", "croissant", "moonwalk", "rises from the ashes"],
    ["Westwhirled", "#c89060", "#8a5a2a", "cowboy+bandana", "gear", "reboot", "glitches out"],
    ["The Bean", "#2a2a30", "#c0392b", "", "bean", "balances a bean", "juggles beans"],
    ["Brooklyn Nine Lives", "#3a3a40", "#d8a030", "", "star", "high five", "victory lap"],
    ["The Last Hairbender", "#e0a050", "#3a6ab8", "headband+ticked", "fluff", "spins on the spot", "leaf fall"],
    ["The Sopurranos", "#3a3a3a", "#e8e0d0", "chain+shades", "coin", "beckons", "crowns itself"],
    ["Gilmore Purrls", "#a87a5a", "#c0392b", "beanie+scarf", "mug", "sneaks a sip", "pulls a shot"],
    ["The Whisker Files", "#5a5a60", "#7ac060", "tie+glasses", "star", "scans", "opens a portal"],
    ["Furgo", "#f0f0f0", "#8a4a2a", "earmuffs+scarf", "snow", "snow flurry", "spins on the spot"],
    ["True Defective", "#4a4440", "#6a5a4a", "tie", "dust", "sulks", "fades through the bar"],
    ["Mad Mew", "#c89870", "#2a2420", "tie", "sparkle", "sips tea", "takes a bow"],
    ["Twin Teaks", "#7a5a4a", "#c0392b", "cap", "mug", "sneaks a sip", "moonwalk"]
];
const arcade = [
    ["Purrcraft", "#6a9a4a", "#7a5a3a", "ticked", "pebble", "juggles a pebble", "opens a portal", 1],
    ["Feline Fantasy", "#f0f0f8", "#3a3a6a", "cape+chain", "sparkle", "casts a spell", "calls lightning", 1],
    ["Purrtal", "#e8e8e8", "#3a8ad8", "", "portal", "opens a portal", "somersault", 1],
    ["Elden Purring", "#c8a878", "#d8a030", "circlet+cape", "ember", "casts a spell", "rises from the ashes", 1],
    ["Hollow Kitten", "#1a1a1a", "#f6efe4", "", "firefly", "charges", "somersault", 1],
    ["Dark Scones", "#5a5a5a", "#d8802a", "chain+cape", "ember", "shines", "rises from the ashes", 1],
    ["Breath of the Mild", "#e8c890", "#3a8a4a", "cap+bandana", "sparkle", "takes flight", "calls lightning", 1],
    ["Meowtroid", "#e08a3a", "#c0392b", "headband", "bolt", "spins on the spot", "calls lightning", 1],
    ["Catris", "#3a5ab8", "#e8c030", "tuxedo", "gem", "spins on the spot", "victory lap"],
    ["Mortal Kombucha", "#e0c040", "#2a2420", "bandana+headband", "flame", "war dance", "breathes fire"],
    ["Half-Latte", "#d88a3a", "#2a2a2a", "glasses", "foam", "pulls a shot", "charges"],
    ["Star Brew Valley", "#c88a5a", "#6a9a4a", "straw+bandana", "leaf", "waves its tail", "wish star"],
    ["Undertail", "#e8e0d0", "#d64541", "hearthead", "heart", "beckons", "takes a bow"],
    ["Animal Crossaint", "#d8a868", "#6a9a4a", "leafcrown", "leaf", "waves its tail", "petal shower"],
    ["Pac-Mew", "#f0d030", "#2a2420", "", "", "juggles beans", "victory lap"],
    ["Spice Invaders", "#3ac060", "#2a2420", "horns", "star", "drums the bar", "glitches out"],
    ["Street Biter", "#e8d0b0", "#c0392b", "headband", "bang", "war dance", "somersault"],
    ["Kettle Gear Solid", "#7a7a6a", "#3a3a3a", "", "box", "vanishes in smoke", "fades through the bar"],
    ["Cod of War", "#d8d0c8", "#c0392b", "tabby", "fish", "war dance", "calls lightning"],
    ["The Latte of Us", "#6a5a4a", "#3a6a3a", "beanie+bandana", "leaf", "sneaks a sip", "takes a bow"],
    ["Red Bread Redemption", "#8a4a2a", "#c0392b", "cowboy+bandana", "dust", "charges", "victory lap"],
    ["Mughead", "#f0e8e0", "#c0392b", "", "mug", "spins on the spot", "somersault"],
    ["A Mug Us", "#c0392b", "#a8d8e8", "", "", "scans", "vanishes in smoke"],
    ["Untitled Mouse Game", "#f6efe4", "#d8802a", "bell", "feather", "sneaks a sip", "charges"],
    ["Catamari", "#6ac040", "#d64541", "crown", "star", "spins on the spot", "rainbow sneeze"],
    ["Overbrewed", "#d8a868", "#c0392b", "toque+apron", "steam", "pulls a shot", "juggles beans"],
    ["Disco Mewsium", "#6a5a5a", "#3a7a5a", "tie", "note", "drops a beat", "moonwalk"],
    ["Catslevania", "#3a2a3a", "#8a2a3a", "chain+cape", "flame", "charges", "takes flight"],
    ["Bioscone", "#a8c8d8", "#c8a040", "tophat", "bubble", "blows bubbles", "floats off"],
    ["Grand Theft Tuna", "#5a5a5a", "#3a7a5a", "shades+chain", "fish", "sneaks a sip", "victory lap"]
];
const puns = [[reel, "reel"], [screen, "screen"], [arcade, "arcade"]];
const punsOf = myth => weave(...puns.map(([rows, t]) => rows.filter(r => !!r[7] === myth).map(r => pun(r, [t], myth ? { glow: lighter(r[2], 0.45) } : {}))));
// main · legendary: the puns, then ten elements in ten callings
const elements = [["Ember", "#c8482a", "ember", "breathes fire"], ["Frost", "#9ac8e0", "snow", "snow flurry"], ["Tide", "#2a7a9a", "bubble", "blows bubbles"], ["Gale", "#b8c8c8", "leaf", "leaf fall"],
    ["Thorn", "#5a7a3a", "petal", "petal shower"], ["Dusk", "#4a3a6a", "star", "vanishes in smoke"], ["Dawn", "#f0a878", "sun", "shines"], ["Storm", "#4a5260", "bolt", "calls lightning"],
    ["Moss", "#6a8a4a", "firefly", "leaf fall"], ["Ash", "#6a6262", "dust", "fades through the bar"]];
// a calling's gear in its element's colour, lighter; a green element's laurel gilt, not green on green
const callings = [["sage", ["glasses", "scarf"]], ["warden", ["cape"]], ["monk", ["knot"]], ["bard", ["beret"]], ["oracle", ["circlet"]], ["wanderer", ["headband", "scarf"]],
    ["keeper", ["lantern"]], ["druid", ["antlers"]], ["alchemist", ["glasses", "apron"]], ["herald", ["laurel", "cape"]]];
fill("legendary", 160, punsOf(false).concat(weave(...callings.map(([t, gs]) => elements.map(([e, c, spark, move]) =>
    [e + " " + t, merge(gs.reduce((o, g) => merge(o, gearOn(g, g === "laurel" && hueSat(c)[0] > 60 && hueSat(c)[0] < 170 ? "#d8a030" : lighter(c, 0.35))), { fur: c }), { fx: { spark, glow: lighter(c, 0.4) }, moves: [move] }), [e.toLowerCase()]])))));
// main · mythic: the grandest puns, then eight skies in five beasts
const skies = [["Comet", "#e8e0d0", "star", { float: true }], ["Nebula", "#6a4a9a", "sparkle", { hue: true }], ["Aurora", "#4ac8a0", "sparkle", { hue: true }], ["Eclipse", "#1a1820", "star", { glow: "#f0c060" }],
    ["Solstice", "#f0a030", "sun", { glow: "#ffe0a0" }], ["Quasar", "#3a5ad0", "bolt", { float: true }], ["Zenith", "#f0f0f8", "star", { glow: "#f0f0ff" }], ["Nova", "#f06a4a", "ember", { float: true }]];
fill("mythic", 60, punsOf(true).concat(weave(...beasts.map(([b, mk]) => skies.map(([n, c, spark, fx]) =>
    [n + " " + b, merge(merge({ fur: c }, mk(c, n)), { fx: Object.assign({ spark, glow: lighter(c, 0.4) }, fx) }), ["cosmos"]])))));
// main · insanity: one in ten million tins
fill("insanity", 5, [
    ["A Space Mewdyssey", { fur: "#101018", shade: "#202030", eye: "#f04040", stripes: false, fx: { glow: "#f0f0ff", float: true, spark: "star" }, moves: ["opens a portal"], bigMove: "grand finale" }, ["reel"]],
    ["The Neverending Purry", { fur: "#f0c8e0", fx: { hue: true, spark: "rainbow", glow: "#ffe0f0" }, moves: ["wish star"], bigMove: "grand finale" }, ["reel"]],
    ["Everything Everywhere All a Latte", merge({ fur: "#d8b088" }, { fx: { glitch: true, hue: true, spark: "sparkle" }, moves: ["glitches out"], bigMove: "grand finale" }), ["reel"]],
    ["The Infinite Crema", merge(merge({ fur: "#c08550", shade: "#94603a" }, gear.halo("#ffe0a0")), { fx: { glow: "#ffe0a0", float: true, spark: "foam" }, moves: ["pulls a shot"], bigMove: "grand finale" }), []],
    ["Godcat", merge(merge({ fur: "#f6efe4" }, gear.crown()), merge(gear.halo("#ffe8a0"), { fx: { glow: "#ffe8a0", float: true, spark: "sparkle" }, moves: ["crowns itself"], bigMove: "grand finale" })), []]
]);

settle();
// ---- streak tin ×5: minerals, ores, alloys, carvings, geode guardians, titans ----
block("streak", ["streak"]);
const minerals = [["Quartz", "#e8e0e0"], ["Feldspar", "#e0b8a0"], ["Mica", "#b8a890"], ["Calcite", "#f0e8d0"], ["Gypsum", "#f2ece4"], ["Talc", "#e0e0d8"], ["Fluorite", "#9a7ac0"],
    ["Apatite", "#4ab0b0"], ["Beryl", "#9ad0b0"], ["Corundum", "#a04a5a"], ["Pyrite", "#c8b060"], ["Galena", "#6a6a74"], ["Hematite", "#5a3a3a"], ["Magnetite", "#3a3a40"], ["Cinnabar", "#c0402a"],
    ["Azurite", "#2a4aa0"], ["Rhodonite", "#d07080"], ["Serpentine", "#6a8a5a"], ["Obsidian", "#1e1a22"], ["Pumice", "#c8c0b4"], ["Marble", "#ece8e0"], ["Slate", "#4a5058"], ["Travertine", "#d8c8a8"],
    ["Soapstone", "#8a9088"], ["Jasper", "#a04a30"], ["Agate", "#b07a5a"], ["Chalcedony", "#a8b8c8"], ["Dolomite", "#e0d4c4"], ["Selenite", "#f0f0ec"], ["Lepidolite", "#b090b8"]];
const finishes = [["Polished", c => ({ fur: c, stripes: false })], ["Rough", c => merge({ fur: c }, pat.ticked(darker(c, 0.25)))], ["Banded", c => merge({ fur: c }, pat.tabby(darker(c, 0.3)))],
    ["Veined", c => merge({ fur: c }, pat.tortie(lighter(c, 0.35)))], ["Speckled", c => merge({ fur: c }, pat.spots(darker(c, 0.4)))], ["Frosted", c => merge({ fur: lighter(c, 0.3) }, pat.socks())],
    ["Tumbled", c => merge({ fur: c }, pat.calico(lighter(c, 0.3), darker(c, 0.3)))], ["Cracked", c => merge({ fur: c }, pat.tiger(darker(c, 0.45)))],
    ["Layered", c => merge({ fur: lighter(c, 0.6) }, pat.van(c))], ["Dusted", c => merge({ fur: lighter(c, 0.45) }, pat.point(c))]];
fill("common", 280, weave(...finishes.map(([f, mk]) => minerals.map(([n, c]) => [f + " " + n.toLowerCase(), mk(c), ["mineral", f.toLowerCase()]]))));
const ores = [["Bauxite", "#b8704a"], ["Chromite", "#3a3a3a"], ["Cassiterite", "#5a4030"], ["Cuprite", "#8a2a2a"], ["Sphalerite", "#a07030"], ["Bornite", "#5a4a8a"], ["Chalcopyrite", "#b8a040"],
    ["Ilmenite", "#2a2a30"], ["Rutile", "#a05a2a"], ["Wolframite", "#3a3430"], ["Molybdenite", "#7a7a88"], ["Stibnite", "#6a6a70"], ["Realgar", "#d0502a"], ["Orpiment", "#e0a030"],
    ["Smithsonite", "#8ac0c0"], ["Vanadinite", "#c0402a"], ["Wulfenite", "#e08a2a"], ["Crocoite", "#e06a2a"], ["Dioptase", "#2a9a7a"], ["Celestine", "#a8c0e0"], ["Barite", "#e0d8c8"],
    ["Siderite", "#8a6a4a"], ["Covellite", "#2a3a7a"], ["Galaxite", "#2a2028"]];
const orePats = [["tabby", c => pat.tabby(darker(c, 0.35))], ["tuxedo", () => pat.tuxedo()], ["socks", () => pat.socks()], ["point", c => pat.point(darker(c, 0.4))],
    ["calico", c => pat.calico(lighter(c, 0.35), darker(c, 0.4))], ["tortie", c => pat.tortie(darker(c, 0.4))], ["spotted", c => pat.spots(darker(c, 0.4))],
    ["rosette", c => pat.rosettes(darker(c, 0.45))], ["masked", c => pat.mask(darker(c, 0.45))], ["blaze", () => pat.blaze()]];
fill("uncommon", 220, weave(...orePats.map(([p, mk]) => ores.map(([n, c]) => [n + " " + p, merge({ fur: c }, mk(c)), ["ore", p]]))));
const alloyGear = ["circlet", "gemcollar", "laurel", "medal", "earring", "tiara", "halo", "chain", "crown", "beanie", "scarf", "bowtie", "beret", "cap", "tophat", "tie", "headband", "bell", "ribbon", "monocle"];
fill("rare", 160, weave(...alloys.map(([n, c], ai) => alloyGear.map((g, gi) =>
    [n + " " + gearName[g], merge(merge({ fur: stones[(ai * 7 + gi) % stones.length][1] }, gearOn(g, c)), { fx: { spark: "sparkle" } }), [slug(n).replace("-", "")]]))));
const carvings = [["Alabaster", "#f0e8dc"], ["Onyx", "#2a2628"], ["Malachite", "#2a8a5a"], ["Moonstone", "#c8d0e0"], ["Jade", "#5aa07a"]];
fill("epic", 80, weave(...carvings.map(([m, c]) => roster.map(([n, mk]) => [m + " " + n, merge(recolour(mk(), c), { fx: { spark: "dust" } }), ["carved", m.toLowerCase()]]))));
const geodes = [["Amethyst", "#8a5ab8"], ["Citrine", "#e8b030"], ["Celestite", "#9ab8e0"], ["Aquamarine", "#6ac8d0"], ["Peridot", "#9ac040"], ["Tanzanite", "#4a4ab0"], ["Sunstone", "#e8803a"],
    ["Labradorite", "#4a6a7a"], ["Opal", "#e8e0f0"], ["Garnet", "#8a1e2e"]];
const guardians = [["lion", () => sp.lion("#d8a050")], ["wolf", () => sp.wolf("#8a8580", "#d8d2c8", "#4a4642")], ["bear", () => sp.bear("#7a5030", "#b08860")],
    ["fox", () => sp.fox("#d0702a", W, "#2a2018")], ["tiger", () => sp.tiger("#e0802a", "#2a1810")]];
fill("legendary", 40, weave(...guardians.map(([g, mk]) => geodes.map(([n, c]) =>
    [n + " " + g, merge(recolour(mk(), c), { fx: { spark: "gem", glow: lighter(c, 0.4) }, moves: ["shines"] }), ["vault"]]))));
const titanOf = [["Magma", "#c8402a", "ember"], ["Glacier", "#a8d0e8", "snow"], ["Bedrock", "#5a5048", "dust"], ["Meteorite", "#3a3440", "star"], ["Starfall", "#e8e0f8", "sparkle"]];
const titanForms = [["titan", c => merge(recolour(sp.lion("#d8a050"), c), gear.crown())], ["colossus", c => merge(recolour(sp.bear("#7a5030", "#b08860"), c), gear.halo(lighter(c, 0.5)))],
    ["wyrm", c => merge({ fur: c }, beasts[4][1](c))], ["phoenix", c => merge({ fur: c }, beasts[1][1](c))],
    ["sentinel", c => merge(recolour(sp.wolf("#8a8580", "#d8d2c8", "#4a4642"), c), gear.circlet(lighter(c, 0.4), lighter(c, 0.7)))]];
fill("mythic", 20, weave(...titanForms.map(([t, mk]) => titanOf.map(([n, c, spark]) =>
    [n + " " + t, merge(mk(c), { fx: { spark, glow: lighter(c, 0.4) } }), ["titan"]]))));
fill("insanity", 5, ["Primordial Ore", "The Living Mountain", "Infinite Geode", "Starforged", "Heart of the World"].map((n, i) =>
    [n, wild(recolour(sp.bear("#7a5030", "#b08860"), ["#6a5040", "#5a6a4a", "#8a5ab8", "#e8e0f8", "#c8402a"][i]), ["#d8a030", "#6a9a4a", "#b88ae0", "#f0f0ff", "#f06a4a"][i], i, "gem", "shines"), []]));

settle();
// ---- holiday tins ×5 ----
const holidayPuns = {
    halloween: ["The Nightmare Before Catmas", "Hocus Mocha"], christmas: ["Home a Scone", "Pie Hard"], valentine: ["Love Catually", "Knotting Hill"], easter: ["The Great Eggscape", "Eggs Machina"],
    newyear: ["Midnight in Purris", "Saturday Night Purr"], lunar: ["Kung Fu Pawnda", "Crouching Tabby Hidden Dragon"], midsummer: ["A Midsummer Night's Cream", "Dirty Prancing"],
    birthday: ["Sixteen Crumbles", "Cake Expectations"] };
// a pun whose name wants its own body, not a recolour of the holiday's mythic: a panda in a plain red cloth headband,
// its tails knotted behind, and a gold cloth sash round its waist, the ends hanging from the knot
const punLooks = { "Kung Fu Pawnda": () => merge(merge(sp.panda("#f4f2ee", "#2a2828"), gear.headband("#b8282a")), {
    top: [{ f: "#b8282a", d: "M11.2 4.3Q13 4.4 14.4 6.2L13.6 6.6Q12.6 5.4 11.2 5.2Z" + "M11.2 4.6Q12.6 5.6 13 7.6L12.2 7.6Q11.8 6 11 5.2Z" }],
    body: [{ f: "#d8a030", d: "M16.4 5.6H18.2V15.6H16.4Z" }, { f: "#b8861c", d: "M16.6 10.2L18 10.2L19 13.8L18.2 14Z" + "M16.8 10.4L16.2 14.2L15.4 14L16.2 10.2Z" }] }) };
const holidayBig = { halloween: "vanishes in smoke", christmas: "wish star", valentine: "rainbow sneeze", easter: "somersault", newyear: "grand finale", lunar: "breathes fire",
    midsummer: "petal shower", birthday: "victory lap" };
const holidayStyles = [[" ticked", (f, a) => pat.ticked(a)], [" smoke", (f, a) => merge({ fur: darker(f, 0.3) }, pat.ticked(lighter(f, 0.2)))], [" van", (f, a) => merge({ fur: W }, pat.van(f))],
    [" bicolor", () => pat.bicolor()], [" masked", (f, a) => pat.mask(darker(f, 0.45))], [" point", (f, a) => pat.point(a)], [" calico", (f, a) => pat.calico(a, darker(f, 0.4))],
    [" tortie", (f, a) => pat.tortie(darker(f, 0.4))], [" blaze", () => pat.blaze()], [" striped", (f, a) => pat.tiger(darker(f, 0.4))], [" rosette", (f, a) => pat.rosettes(darker(f, 0.45))],
    [" mitted", () => merge(pat.socks(), pat.blaze())], [" harlequin", (f, a) => merge({ fur: W }, pat.harlequin(f))], [" torbie", (f, a) => merge(pat.tortie(a), pat.tabby(darker(f, 0.3)))],
    [" caliby", (f, a) => merge(pat.calico(a, darker(f, 0.4)), pat.tabby(darker(f, 0.3)))], [" lynx point", (f, a) => merge(pat.point(a), pat.tabby(darker(f, 0.2)))], [" ghost", f => ({ fur: lighter(f, 0.35), fx: { alpha: 0.85 } })]];
const festwear = [["beanie", "a beanie"], ["scarf", "a scarf"], ["beret", "a beret"], ["bowtie", "a bow tie"], ["bandana", "a bandana"], ["bell", "a bell"], ["cap", "a cap"],
    ["headband", "a headband"], ["ribbon", "a ribbon"], ["bigbow", "a big bow"], ["earmuffs", "earmuffs"], ["flowers", "flowers"]];
const relics = [["Golden", (s, h) => merge(recolour(s, "#d8a030"), { fx: { glow: "#ffe0a0" } })], ["Midnight", (s, h) => merge(recolour(s, "#2a3050"), { fx: { spark: "star" } })],
    ["Frosted", (s, h) => merge(recolour(s, "#c8e0f0"), { fx: { spark: "snow" } })], ["Ghostly", (s, h) => merge(s, { fx: { alpha: 0.6, float: true } })]];
H.forEach((h, hi) => {
    const gearOf = (g, c) => gear[g](c, lighter(c, 0.5));
    block(h.id, [h.id, "patterned"]);
    fill("common", 140, weave(...holidayStyles.map(([st, mk]) => h.pal.map(([n, f, a]) => [n + st, merge(merge({ fur: f }, mk(f, a)), charm(h.charm, a))]))));
    block(h.id, [h.id, "festwear"]);
    fill("uncommon", 100, weave(...festwear.map(([g, w]) => h.pal.map(([n, f, a]) => [n + " in " + w, merge({ fur: f }, gearOf(g, a))]))));
    block(h.id, [h.id, "masquerade"]);
    fill("rare", 80, weave(...flatMap([["masked", (f, a) => pat.mask(darker(f, 0.45))], ["ticked", (f, a) => pat.ticked(a)]], ([p, mk]) => h.roles.map(([g, r]) =>
        h.pal.map(([n, f, a]) => [n + " " + p + " " + r, merge(merge({ fur: f }, mk(f, a)), merge(gearOf(g, a), { fx: { spark: h.spark } }))])))));
    block(h.id, [h.id, "troupe"]);
    fill("epic", 48, Array.from({ length: 70 }, (_, j) => {
        const [n, mk] = roster[(hi * 7 + j) % roster.length], [pn, f, a] = h.pal[j % 9], [g] = h.roles[j % 5];
        return [pn + " " + n, merge(recolour(mk(), f), merge(gearOf(g, a), { fx: { spark: h.spark }, moves: [h.move] }))];
    }));
    block(h.id, [h.id, "relic"]);
    fill("legendary", 24, weave(...relics.map(([r, mk]) => h.legends.map(([n, s]) => [r + " " + n, mk(s, h)]))));
    block(h.id, [h.id, "spectacle"]);
    fill("mythic", 8, holidayPuns[h.id].map((n, i) => [n, merge(punLooks[n] ? punLooks[n]() : recolour(h.mythics[i][1], h.c), { fx: { glow: lighter(h.c, 0.4), spark: h.spark }, moves: [h.move], bigMove: holidayBig[h.id] })])
        .concat(weave(...relics.filter(([r]) => r !== "Frosted").concat([relics[2]]).map(([r, mk]) => h.mythics.map(([n, s]) => [r + " " + n, mk(s, h)])))));
    block(h.id, [h.id]);
    fill("insanity", 5, wildNames.map((w, i) => [w + " " + h.name, wild(h.mythics[i % 2][1], h.c, i, h.spark, h.move)]));
});

settle();
// ---- weather pools: no tin of their own; while it rains (Weather.qml), a share of café tins draw from the rain's pool ----
const WX = [
    { kind: "clear", name: "Clear skies", word: "Sunshine", title: "Sun", c: "#f0b030", spark: "sun", move: "shines", big: "wish star", adj: "Sunlit",
        pal: [["Sunbeam", "#f2c060"], ["Noon", "#f0d890"], ["Honey sky", "#e8a840"], ["Marigold", "#e89030"], ["Saffron", "#e8b020"], ["Apricot", "#f0a070"], ["Haze", "#f0e0b0"], ["Golden hour", "#d89040"], ["Zest", "#f0c830"], ["Glare", "#fff0c8"]],
        gear: ["straw", "shades", "cap", "flowers", "bandana"],
        puns: [["Eternal Sunshine of the Spotless Tabby", "tabby+flowers"], ["Little Mew Sunshine", "straw+bigbow"], ["Some Like It Hot Chocolate", "shades+chain"]] },
    { kind: "partly", name: "Sun and cloud", word: "Silver lining", title: "Patchwork", c: "#a8b8c8", spark: "fluff", move: "waves its tail", big: "somersault", adj: "Dappled",
        pal: [["Silver lining", "#c8ccd4"], ["Patch", "#a8b0b8"], ["Peekaboo", "#d8c890"], ["Break", "#b8c0c8"], ["Dapple", "#98a0a8"], ["Lull", "#c0b8a8"], ["Halfsun", "#e0c890"], ["Drift", "#b0b8c0"], ["Breeze", "#c8d0d8"], ["Mottle", "#8a929a"]],
        gear: ["cap", "scarf", "headband", "beret", "glasses"],
        puns: [["Partly Purrdy", "beret+bowtie"], ["Silver Linings Pawbook", "glasses+scarf"], ["The True Meow Show", "cap+tie"]] },
    { kind: "cloudy", name: "Cloudy", word: "Overcast", title: "Cloud", c: "#8a929a", spark: "fluff", move: "floats off", big: "takes flight", adj: "Overcast",
        pal: [["Overcast", "#8a929a"], ["Nimbus", "#6a727a"], ["Cumulus", "#d8dce0"], ["Stratus", "#a0a8b0"], ["Pewter sky", "#7a8088"], ["Ashen", "#9a9898"], ["Dove", "#c0bcb8"], ["Slate cloud", "#5a6068"], ["Murk", "#4a4e54"], ["Billow", "#e8eaec"]],
        gear: ["beanie", "scarf", "earmuffs", "headphones", "beret"],
        puns: [["Cloudy with a Chance of Meowballs", "beanie+glasses"], ["Cloud Catlas", "scarf+ticked"], ["Catsle in the Sky", "cape+headband"]] },
    { kind: "fog", name: "Fog", word: "Fog", title: "Fog", c: "#b8b8b0", spark: "dust", move: "fades through the bar", big: "vanishes in smoke", adj: "Misty",
        pal: [["Mist", "#c8c8c0"], ["Haar", "#b0b4b0"], ["Brume", "#a8a8a0"], ["Murk", "#7a7a74"], ["Vapour", "#d8d8d0"], ["Shroud", "#9a9a94"], ["Pall", "#8a8a84"], ["Smog", "#9a9080"], ["Wisp", "#e4e4dc"], ["Veil", "#bcb8b0"]],
        gear: ["scarf", "earmuffs", "glasses", "beanie", "lantern"],
        puns: [["Silent Chill", "lantern+scarf"], ["The Mog", "ticked"], ["Purrillas in the Mist", "bear+scarf"]] },
    { kind: "drizzle", name: "Drizzle", word: "Drizzle", title: "Drizzle", c: "#7a98b0", spark: "drop", move: "sips tea", big: "blows bubbles", adj: "Dewy",
        pal: [["Dewdrop", "#a8c0d0"], ["Spritz", "#8ab0c8"], ["Mizzle", "#7a98b0"], ["Sprinkle", "#b8d0e0"], ["Damp", "#6a8090"], ["Spatter", "#90a8b8"], ["Seep", "#5a7080"], ["Trickle", "#a0b8c8"], ["Drip", "#7088a0"], ["Puddle", "#4a6070"]],
        gear: ["cap", "scarf", "bandana", "beanie", "ribbon"],
        puns: [["The Umbrellas of Purrbourg", "beret+ribbon"], ["The Big Drizzle", "cap+scarf"], ["Dew Hard", "bandana+tie"]] },
    { kind: "rain", name: "Rain", word: "Downpour", title: "Rain", c: "#3a5a80", spark: "drip", move: "blows bubbles", big: "calls lightning", adj: "Soaked",
        pal: [["Downpour", "#3a5a80"], ["Deluge", "#2a4a70"], ["Torrent", "#4a6a90"], ["Monsoon", "#2a5a6a"], ["Shower", "#6a8aa8"], ["Cloudburst", "#3a4a60"], ["Gutter", "#4a5460"], ["Rainfall", "#5a7a98"], ["Petrichor", "#6a6458"], ["Splash", "#7aa0c0"]],
        gear: ["cap", "bandana", "beanie", "scarf", "headphones"],
        puns: [["Purrin' in the Rain", "tophat+bowtie"], ["Floodborne", "cape+chain"], ["Rain Whirled", "headphones+shades"]] },
    { kind: "snow", name: "Snow", word: "Winter", title: "Snow", c: "#e0e8f0", spark: "snow", move: "snow flurry", big: "wish star", adj: "Frosted",
        pal: [["Powder", "#f0f4f8"], ["Flurry", "#e0e8f0"], ["Sleet", "#b8c4d0"], ["Blizzard", "#d0dce8"], ["Frostbite", "#a8c0d8"], ["Drift", "#e8ecf0"], ["Hoarfrost", "#c8d4dc"], ["Icicle", "#b8d8e8"], ["Slush", "#9aa4ac"], ["Snowcap", "#f8f8f8"]],
        gear: ["beanie", "earmuffs", "scarf", "jumper", "headband"],
        puns: [["Snowpurrcer", "beanie+scarf"], ["Ice Sage", "seal+scarf"], ["March of the Purrguins", "tuxedo+bowtie"]] },
    { kind: "storm", name: "Thunderstorm", word: "Storm", title: "Storm", c: "#4a4a6a", spark: "bolt", move: "calls lightning", big: "breathes fire", adj: "Thundering",
        pal: [["Thunder", "#4a4a6a"], ["Squall", "#5a6070"], ["Gale", "#6a7080"], ["Tempest", "#3a3a5a"], ["Cyclone", "#5a5a7a"], ["Lightning", "#d8d8a0"], ["Rumble", "#4a4450"], ["Hail", "#c0c8d0"], ["Maelstrom", "#2a2a40"], ["Thunderhead", "#3e4250"]],
        gear: ["headphones", "cape", "bandana", "shades", "horns"],
        puns: [["The Purrfect Storm", "cape+horns"], ["Whisker Twister", "cowboy+bandana"], ["Thunderhairball", "headphones+chain"]] }
];
const wxStyles = [["", f => ({ fur: f })], [" tabby", f => merge({ fur: f }, pat.tabby(darker(f, 0.35)))], [" with socks", f => merge({ fur: f }, pat.socks())], [" tuxedo", f => merge({ fur: f }, pat.tuxedo())],
    [" spotted", f => merge({ fur: f }, pat.spots(darker(f, 0.4)))], [" ticked", f => merge({ fur: f }, pat.ticked(darker(f, 0.3)))], [" smoke", f => merge({ fur: darker(f, 0.3) }, pat.ticked(lighter(f, 0.2)))],
    [" masked", f => merge({ fur: f }, pat.mask(darker(f, 0.45)))]];
const wxRoles = [["watcher", f => pat.tabby(darker(f, 0.35))], ["rambler", f => pat.spots(darker(f, 0.4))], ["chaser", f => pat.tortie(darker(f, 0.4))], ["dreamer", f => pat.point(darker(f, 0.4))],
    ["keeper", f => pat.calico(lighter(f, 0.3), darker(f, 0.4))]];
const wxSpirits = ["fox", "wolf", "lynx", "tiger", "bear", "otter", "fennec", "husky", "hedgehog"].map(n => roster.find(r => r[0] === n));
WX.forEach((x, xi) => {
    const pool = "wx-" + x.kind, acc = darker(x.c, 0.35);
    block(pool, ["weather", pool, "wxcoat"]);
    fill("common", 70, weave(...wxStyles.map(([st, mk]) => x.pal.map(([n, f]) => [n + st, mk(f)]))));
    block(pool, ["weather", pool, "wxwear"]);
    fill("uncommon", 50, weave(...x.gear.concat(["bell"]).map(g => x.pal.map(([n, f]) => [n + " " + gearName[g], merge({ fur: f }, gearOn(g, acc))]))));
    block(pool, ["weather", pool, "wxwalker"]);
    fill("rare", 40, weave(...wxRoles.map(([r, mk], ri) => x.pal.map(([n, f]) => [n + " " + r, merge(merge({ fur: f }, mk(f)), merge(gearOn(x.gear[ri], acc), { fx: { spark: x.spark } }))]))));
    block(pool, ["weather", pool, "wxbeast"]);
    fill("epic", 20, Array.from({ length: 22 }, (_, j) => {
        const [n, mk] = roster[(xi * 3 + j) % roster.length];
        return [x.adj + " " + n, merge(mk(), merge(gearOn(x.gear[j % 5], x.c), { fx: { spark: x.spark }, moves: [x.move] }))];
    }));
    block(pool, ["weather", pool, "wxspirit"]);
    const wxPun = ([n, parts], myth) => pun([n, x.pal[myth ? 0 : 2][1], acc, parts, x.spark, x.move, x.big], ["wxpun"], myth ? { glow: lighter(x.c, 0.4), float: true } : { glow: lighter(x.c, 0.4) });
    fill("legendary", 10, x.puns.slice(0, 2).map(p => wxPun(p, false)).concat(wxSpirits.map(([n, mk]) =>
        [x.title + " " + n, merge(recolour(mk(), x.c), { fx: { spark: x.spark, glow: lighter(x.c, 0.4) }, moves: [x.move] })])));
    fill("mythic", 5, [wxPun(x.puns[2], true)].concat(beasts.map(([b, mk]) =>
        [x.title + " " + b, merge(merge({ fur: x.c }, mk(x.c)), { fx: { spark: x.spark, glow: lighter(x.c, 0.45) } })])));
    block(pool, ["weather", pool]);
    fill("insanity", 5, wildNames.map((w, i) => [w + " " + x.word.toLowerCase(), wild(merge({ fur: x.c }, beasts[i][1](x.c)), x.c, i, x.spark, x.move)]));
});
// six weather coats drawn as their weather, not only in its colours: the outline or the stuff of the cat changes
// (ids, names, tiers and pools as they were). Spikes and rain run off the body (uv: above the back, low: below the belly)
{
    const r1 = v => Math.round(v * 100) / 100;
    // a thundercloud: its back and rump are the cloud's own outline, four round billows lit on top with creases between,
    // a flat dark underside raining, a flicker inside it; its tail one thick bolt standing off the rump
    const cb = "#4e5268";
    const bil = [[2.2, 6.6, 1.5], [6.6, 11.4, 2.5], [11.4, 15.8, 2], [15.8, 19.8, 1.7]];
    Object.assign(byId["wx-storm-thunder"], { fur: cb, tail: { k: "none" }, body: [
        { f: cb, uv: true, d: "M2.2 0.8L2.2 -0.2" + bil.map(([a, b, h]) => `Q${a} ${-h} ${r1((a + b) / 2)} ${-h}Q${b} ${-h} ${b} -0.2`).join("") + "L19.8 0.8Z" },
        { s: "#8a90b0", w: 0.45, uv: true, d: bil.map(([a, b, h]) => `M${r1(a + 0.5)} -0.5Q${r1(a + 0.5)} ${r1(0.3 - h)} ${r1((a + b) / 2)} ${r1(0.3 - h)}`).join("") },
        { s: "#33364a", w: 0.35, uv: true, d: "M6.6 -0.2Q6.9 0.4 6.6 1M11.4 -0.2Q11.7 0.4 11.4 1M15.8 -0.2Q16.1 0.4 15.8 1" },
        coat({ f: "#2c2f40", d: "M0.4 7.2L19.8 7.2V10.6H0.4Z" }),
        { s: "#fff3b0", w: 0.45, uv: true, d: "M7.4 9.2L8.8 8.2L8.6 9.4L10.2 8.4" },
        { s: "#7fa6d8", w: 0.4, uv: true, low: true, d: "M3.4 11.2L2.9 14.2M6.2 11.6L5.7 14.8M9 11.2L8.5 14.4M11.8 11.6L11.3 14.8M14.6 11.2L14.1 14.2M17.2 11.4L16.8 13.8" },
        { f: "#ffd23a", s: "#9a6a10", w: 0.3, uv: true, d: "M17.4 0.5L19 -3.2L17.9 -3.4L19.7 -8.2L19.4 -4.4L20.2 -4.2L18.9 0.5Z" }] });
    // static: all its fur puffed out, the outline ragged all round (back, belly, cheeks, crown) in uneven tufts, a
    // shade layer between them; dark hair lines so it holds on latte; a bottle-brush tail (a brush's locks)
    const sf = "#8c88b8", sl = darker(sf, 0.42);
    const tufts = (x0, x1, y, dir, ws, hs, js) => { // a ragged edge from x0 to x1 standing off y (dir -1 up, 1 down)
        let x = x0, i = 0, d = `M${x0} ${y}`;
        while (x < x1 - 0.4) {
            const w = Math.min(ws[i % ws.length], x1 - x), m = x + w / 2;
            d += `L${r1(m + (m - 10) * 0.07 + js[i % js.length])} ${r1(y + dir * hs[i % hs.length])}L${r1(x + w)} ${r1(y + dir * 0.2 * (i % 2))}`;
            x += w; i++;
        }
        return [d + `L${x1} ${r1(y - dir)}L${x0} ${r1(y - dir)}Z`, d];
    };
    const W1 = [1.2, 0.9, 1.4, 1, 1.3, 0.8, 1.1, 1.5, 0.9], J = [-0.3, 0.2, 0, -0.2, 0.3, 0.1, -0.1];
    const [bkF, bkL] = tufts(0.4, 20, 0.5, -1, W1, [1.5, 2.3, 1.7, 2.7, 1.9, 2.4, 1.3, 2.1, 2.9, 1.8, 2.4, 1.6], J);
    const [bkS] = tufts(1, 19.6, 0.5, -1, W1.slice(3).concat(W1.slice(0, 3)), [2.4, 1.8, 2.8, 2, 2.6, 1.9, 2.5], J.slice(2).concat(J.slice(0, 2)));
    const [blF, blL] = tufts(0.8, 19.6, 9.4, 1, W1.slice(2).concat(W1.slice(0, 2)), [1.2, 1.8, 1.4, 2, 1.1, 1.7, 1.5], J);
    const cheek = "M2.3 6.2L0.3 6.6L1.6 7.5L-0.2 8.5L1.4 9L0.2 10.5L1.9 10.3L1.2 12L2.8 11.1L2.8 12.9L3.9 11.7L4.5 13.4L5.4 12";
    const crown = "M5.5 3.7L5.3 2L6.1 3.1L6.5 1.4L7 3L7.8 2L7.6 3.6";
    Object.assign(byId["wx-storm-lightning"], { fur: sf, tail: { k: "cat", w: 4.4, c: sf }, planOver: { tail: { fluff: 1 } }, fx: {}, body: [
        { f: darker(sf, 0.18), uv: true, d: bkS }, { f: sf, uv: true, d: bkF }, { s: sl, w: 0.3, uv: true, d: bkL },
        { f: sf, uv: true, low: true, d: blF }, { s: sl, w: 0.3, uv: true, low: true, d: blL }],
        head: [{ f: sf, d: cheek + "Q2.6 11 2.3 6.2Z" + mx(cheek + "Q2.6 11 2.3 6.2Z") + crown + "Z" }, { s: sl, w: 0.3, d: cheek + mx(cheek) + crown }] });
    // frost: a few big ice shards of different sizes grown from the shoulders and the back, each a clear crystal, its lit
    // facet and its shaded one; icicles hanging under the belly and the chin; hoar on the back line
    const ice = "#eef7ff", iceS = "#b4d0ec", iceL = "#4a6e98";
    const shard = (x, h, b, lean) => [ // a crystal: its sides straight up two thirds, then to its point; the facet line down its middle
        `M${r1(x - b)} 0.6L${r1(x - b + lean * 0.66)} ${r1(-h * 0.66)}L${r1(x + lean)} ${-h}L${r1(x + b + lean * 0.66)} ${r1(-h * 0.66)}L${r1(x + b)} 0.6Z`,
        `M${x} 0.6L${r1(x + lean * 0.66)} ${r1(-h * 0.66)}L${r1(x + lean)} ${-h}L${r1(x + b + lean * 0.66)} ${r1(-h * 0.66)}L${r1(x + b)} 0.6Z`,
        `M${x} 0.6L${r1(x + lean * 0.66)} ${r1(-h * 0.66)}L${r1(x + lean)} ${-h}`];
    const sh = [[3.4, 3.6, 0.8, -1], [5.6, 2.2, 0.6, -0.4], [10.6, 4.4, 0.95, 0.3], [13.2, 2.6, 0.65, 0.7], [16.6, 1.7, 0.5, 0.6]].map(a => shard(...a));
    const icicle = (x, y, l) => `M${r1(x - 0.35)} ${y}L${r1(x + 0.05)} ${r1(y + l)}L${r1(x + 0.35)} ${y}Z`;
    const bellyI = [[3.6, 1.4], [5, 2.2], [8.4, 1.2], [11.4, 1.9], [12.6, 1.1], [15.8, 1.6]].map(([x, l]) => icicle(x, 9.6, l)).join("");
    const chinI = [[4.4, 1.1], [5.6, 1.8], [6.8, 1.3], [8, 0.9]].map(([x, l]) => icicle(x, 11.7, l)).join("");
    Object.assign(byId["wx-snow-frostbite"], { body: [
        { s: "#ffffff", w: 0.5, uv: true, d: "M0.6 0.5Q10 0.1 19.6 0.6" },
        { f: ice, s: iceL, w: 0.3, uv: true, d: sh.map(s => s[0]).join("") }, { f: iceS, uv: true, d: sh.map(s => s[1]).join("") }, { s: iceL, w: 0.3, uv: true, d: sh.map(s => s[2]).join("") },
        { f: ice, s: iceL, w: 0.3, uv: true, low: true, d: bellyI }],
        head: [{ f: ice, s: iceL, w: 0.3, d: chinI }] });
    // fog: whole at the head, the edges going and the cat thinning to nothing toward the tail (CafeCat fade); on latte
    // a darker edge (rimLight) so its face does not melt into the ground
    Object.assign(byId["wx-fog-mist"], { fx: { fade: true }, rimLight: "#7a7a72" });
    // a puddle: it stands in rainwater, its reflection upside down in it (CafeCat puddle)
    Object.assign(byId["wx-drizzle-damp"], { fx: { puddle: true } });
    // a clear night: a night-blue coat with the Plough on its flank and Cassiopeia over the rump, the stars joined by fine lines
    const night = "#1e2748", stars = [[3.6, 5.4, 0.5], [5.8, 4.6, 0.45], [8, 5, 0.5], [10, 5.9, 0.55], [10.4, 8.2, 0.5], [13.4, 8.4, 0.55], [13.6, 6.2, 0.6], [15, 1.8, 0.45], [16.2, 3.1, 0.5], [17.2, 1.7, 0.55], [18.3, 3, 0.45], [19.2, 1.6, 0.5]];
    Object.assign(byId["wx-clear-haze"], { fur: night, legs: undefined, body: [
        { s: "#b8c4ec", w: 0.3, o: 0.75, uv: true, d: "M3.6 5.4L5.8 4.6L8 5L10 5.9L10.4 8.2L13.4 8.4L13.6 6.2L10 5.9M15 1.8L16.2 3.1L17.2 1.7L18.3 3L19.2 1.6" },
        { f: "#fff4c8", uv: true, d: stars.map(([x, y, r]) => ell(x, y, r, r)).join("") },
        { f: "#c8d0f0", uv: true, d: [[2, 2.4], [7, 2.2], [12, 3], [6.4, 8.2], [16.6, 6.6], [11.6, 1.4]].map(([x, y]) => ell(x, y, 0.28, 0.28)).join("") }],
        head: [{ f: "#fff4c8", d: ell(4.6, 4.4, 0.32, 0.32) + ell(9.2, 4.8, 0.28, 0.28) }] });
}
const weatherAt = { clear: "in the sunshine", partly: "under sun and cloud", cloudy: "under cloud", fog: "in the fog", drizzle: "in the drizzle", rain: "in the rain", snow: "in the snow", storm: "in the storm" };
const weathers = WX.map(x => ({ id: "wx-" + x.kind, kind: x.kind, name: x.name, c: x.c, at: weatherAt[x.kind] }));
block("main", []);
// the holidays on now: at a date, with the birthday as "MM-DD" (or "" when not set)
function holidaysOn(date, birthday) {
    const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    return H.filter(h => {
        for (const y of [day.getFullYear() - 1, day.getFullYear(), day.getFullYear() + 1]) {
            const at = h.id === "birthday" ? md(y, birthday) : h.at(y);
            if (!at)
                continue;
            const diff = Math.round((day - at) / 864e5);
            if (diff >= h.from && diff <= h.to)
                return true;
        }
        return false;
    }).map(h => h.id);
}
const holidays = H.map(h => ({ id: h.id, name: h.name, c: h.c, spark: h.spark }));
// the day a holiday's week next starts on or after `date` (null: a birthday not set)
function holidayNext(id, date, birthday) {
    const h = H.find(x => x.id === id), day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    for (const y of [day.getFullYear(), day.getFullYear() + 1, day.getFullYear() + 2]) {
        const at = !h ? null : h.id === "birthday" ? md(y, birthday) : h.at(y);
        if (at) {
            const start = new Date(at.getFullYear(), at.getMonth(), at.getDate() + h.from);
            if (start >= day)
                return start;
        }
    }
    return null;
}

settle();
// ---- sets: small groups of skins by tin, tag and tier; each brings a little trick the cat can do ----
// reward: { m: a move of CatMoves.extra } or { t: rise | rain | toss | orbit | pop, p: a prop }
const sets = [];
let index = null, indexAt = -1; // pool -> tag -> places in the list: a set reads the skins under its first tag, not all 9,000
function set(pool, name, tags, reward, tier, upTo) { // upTo: only skins added before that index
    const id = pool + "-" + slug(name);
    if (indexAt !== list.length) {
        index = Object.create(null);
        list.forEach((s, i) => {
            const p = index[s.pool] = index[s.pool] ?? Object.create(null);
            for (const t of [""].concat(s.tags)) { // "": the whole pool
                const at = p[t] = p[t] ?? [];
                if (at[at.length - 1] !== i)
                    at.push(i);
            }
        });
        indexAt = list.length;
    }
    const end = upTo ?? list.length, skins = [];
    for (const i of index[pool]?.[tags[0] ?? ""] ?? []) {
        const s = list[i];
        if (i < end && (!tier || s.tier === tier) && tags.every(t => s.tags.includes(t)))
            skins.push(s.id);
    }
    sets.push({ id, name, pool, tags, tier: tier ?? "", reward, skins });
}
[["Dark roast", "dark", "rise", "steam"], ["Milk bar", "milk", "toss", "cup"], ["Cuppa", "cuppa", "orbit", "cup"], ["Sweet tooth", "sweet", "pop", "candy"], ["Bakery", "bakery", "toss", "croissant"],
 ["Real coats", "coat", "rise", "fluff"], ["Tea house", "tea", "rain", "leaf"], ["Patisserie", "patisserie", "pop", "macaron"], ["World bakes", "worldbake", "toss", "croissant"], ["Orchard", "orchard", "rain", "apple"],
 ["Tabbies", "tabby", "orbit", "yarn"], ["Tuxedos", "tuxedo", "pop", "note"], ["Socks", "socks", "toss", "yarn"], ["Points", "point", "rise", "sparkle"], ["Calicos", "calico", "toss", "fish"], ["Torties", "tortie", "rain", "leaf"],
 ["Spotted", "spotted", "orbit", "fly"], ["Vans", "van", "pop", "heart"], ["Bicolors", "bicolor", "toss", "bean"], ["Bandits", "bandit", "toss", "coin"], ["Ticked", "ticked", "orbit", "butterfly"], ["Blazes", "blaze", "rise", "star"],
 ["Winter wear", "winter", "rain", "snow"], ["Bookish", "bookish", "pop", "q"], ["Party", "party", "rain", "confetti"], ["Studio", "studio", "orbit", "note"], ["Kitchen", "kitchen", "rise", "steam"], ["Dapper", "dapper", "pop", "sparkle"], ["Outdoors", "outdoors", "orbit", "butterfly"],
 ["Forest", "forest", "rain", "leaf"], ["Canines", "canine", "toss", "bean"], ["Big cats", "bigcat", "pop", "roar"], ["Small and quick", "small", "toss", "cheese"], ["Bears", "bear", "toss", "fish"], ["Water folk", "water", "rise", "bubble"]
].forEach(([n, t, k, p]) => set("main", n, [t], { t: k, p }));
set("main", "Fantasy", ["fantasy"], { m: "opens a portal" });
set("main", "Sky", ["sky"], { m: "wish star" });
set("main", "Ocean", ["ocean"], { m: "blows bubbles" });
set("main", "Café staff", ["staff"], { m: "pulls a shot" });
set("main", "Adventure", ["adventure"], { m: "spyglass" });
set("main", "Stage", ["stage"], { m: "drops a beat" });
set("main", "Elements", ["elements"], { m: "calls lightning" });
set("main", "Mythics", [], { m: "rainbow sneeze" }, "mythic", OLD);
[["plain", "Quarry", "pebble"], ["tabby", "Striped stone", "pebble"], ["socks", "Stone socks", "dust"], ["tuxedo", "Stone tuxedos", "gem"], ["point", "Stone points", "gem"]
].forEach(([t, n, p]) => set("streak", n, ["stone", t], { t: "toss", p }));
[["calico", "Gem calicos"], ["tortie", "Gem torties"], ["spotted", "Gem spots"], ["rosette", "Gem rosettes"], ["marbled", "Marbled gems"]
].forEach(([t, n]) => set("streak", n, ["gem", t], { t: "orbit", p: "gem" }));
set("streak", "Crowns", ["crown"], { t: "pop", p: "star" });
set("streak", "Jewels", ["jewel"], { t: "rain", p: "gem" });
set("streak", "Bronze age", ["bronze"], { t: "rise", p: "coin" });
set("streak", "Crystal cave", ["crystal"], { t: "orbit", p: "sparkle" });
set("streak", "Spirits", ["spirit"], { m: "floats off" });
set("streak", "Eternals", ["eternal"], { m: "opens a portal" });
const setProps = { halloween: ["pumpkin", "candy", "ghost"], christmas: ["gift", "snow", "snowball"], valentine: ["heart", "envelope", "heart"], easter: ["egg", "petal", "egg"],
    newyear: ["confetti", "sparkle", "coin"], lunar: ["lantern", "coin", "envelope"], midsummer: ["petal", "firefly", "butterfly"], birthday: ["balloon", "confetti", "gift"] };
H.forEach(h => {
    const [a, b, c] = setProps[h.id];
    set(h.id, h.name + " coats", ["coat"], { t: "toss", p: a });
    set(h.id, h.name + " costumes", ["costume"], { t: "rain", p: b });
    set(h.id, h.name + " dress-up", ["dressup"], { t: "orbit", p: c });
    set(h.id, h.name + " menagerie", ["menagerie"], { t: "pop", p: a });
    set(h.id, h.name + " legends", ["legend"], { m: h.move });
});

// ---- sets for the 5x catalogue: one per family the generator made, the rarest by tier
[["Origins", "origin", "rise", "steam"], ["Spice rack", "spice", "toss", "candy"], ["Flower shop", "bloom", "rain", "petal"],
 ["Harlequins", "harlequin", "pop", "confetti"], ["Masks", "masked", "toss", "coin"], ["Mittens", "mitted", "toss", "yarn"], ["Smokes", "smoke", "rise", "dust"],
 ["Lynx points", "lynxpoint", "orbit", "sparkle"], ["Calibies", "caliby", "toss", "fish"], ["Torbies", "torbie", "rain", "leaf"], ["Blaze tuxedos", "blazetuxedo", "pop", "note"],
 ["Ghost tabbies", "ghosttabby", "orbit", "ghost"], ["Harbour", "harbour", "rise", "bubble"], ["Alpine", "alpine", "rain", "snow"], ["Atelier", "atelier", "pop", "paint"],
 ["Parlour", "parlour", "orbit", "coin"], ["Orchestra", "orchestra", "pop", "note"], ["Meadow", "meadow", "rain", "butterfly"], ["Lodge", "lodge", "rise", "ember"],
 ["Baristas", "barista", "rise", "foam"], ["Chefs", "chef", "toss", "croissant"], ["Cowpokes", "cowpoke", "toss", "dust"],
 ["Embers", "ember", "orbit", "ember"], ["Frost", "frost", "orbit", "snow"], ["Tides", "tide", "orbit", "bubble"], ["Gales", "gale", "orbit", "leaf"], ["Thorns", "thorn", "orbit", "petal"],
 ["Dusk", "dusk", "orbit", "firefly"], ["Dawn", "dawn", "orbit", "sun"], ["Storms", "storm", "orbit", "bolt"], ["Moss", "moss", "orbit", "leaf"], ["Ash", "ash", "orbit", "dust"]
].forEach(([n, t, k, p]) => set("main", n, [t], { t: k, p }));
[["Captains", "captain", "spyglass"], ["Dandies", "dandy", "takes a bow"], ["Bards", "bard", "drops a beat"], ["Rangers", "ranger", "leaf fall"],
 ["Rockers", "rocker", "drums the bar"], ["Monarchs", "monarch", "crowns itself"], ["Sages", "sage", "sips tea"]
].forEach(([n, t, m]) => set("main", n, [t], { m }));
set("main", "Silver screen", ["reel"], { m: "takes a bow" }, "legendary");
set("main", "Box set", ["screen"], { m: "moonwalk" }, "legendary");
set("main", "High score", ["arcade"], { m: "victory lap" }, "legendary");
set("main", "Cosmos", ["cosmos"], { m: "opens a portal" }, "mythic");
set("main", "Insanity", [], { m: "grand finale" }, "insanity");
["polished", "rough", "banded", "veined", "speckled", "frosted", "tumbled", "cracked", "layered", "dusted"]
    .forEach(f => set("streak", f[0].toUpperCase() + f.slice(1) + " minerals", ["mineral", f], { t: "toss", p: "pebble" }));
["tabby", "tuxedo", "socks", "point", "calico", "tortie", "spotted", "rosette", "masked", "blaze"]
    .forEach(t => set("streak", t[0].toUpperCase() + t.slice(1) + " ore", ["ore", t], { t: "orbit", p: "gem" }));
[["brass", "Brass"], ["pewter", "Pewter"], ["electrum", "Electrum"], ["rosegold", "Rose gold"], ["damascus", "Damascus"],
 ["titanium", "Titanium"], ["cobalt", "Cobalt"], ["orichalcum", "Orichalcum"], ["bismuth", "Bismuth"], ["gunmetal", "Gunmetal"]
].forEach(([t, n]) => set("streak", n, [t], { t: "pop", p: "coin" }));
["alabaster", "onyx", "malachite", "moonstone", "jade"].forEach(t => set("streak", "Carved " + t, ["carved", t], { t: "rise", p: "dust" }));
set("streak", "The vault", ["vault"], { m: "shines" });
set("streak", "Titans", ["titan"], { m: "rises from the ashes" });
set("streak", "Streak insanity", [], { m: "grand finale" }, "insanity");
H.forEach(h => {
    const [a, b, c] = setProps[h.id];
    set(h.id, h.name + " patterns", ["patterned"], { t: "toss", p: a });
    set(h.id, h.name + " festwear", ["festwear"], { t: "rain", p: b });
    set(h.id, h.name + " masquerade", ["masquerade"], { t: "orbit", p: c });
    set(h.id, h.name + " troupe", ["troupe"], { t: "pop", p: b });
    set(h.id, h.name + " relics", ["relic"], { t: "rise", p: c });
    set(h.id, h.name + " spectacle", ["spectacle"], { m: holidayBig[h.id] });
    set(h.id, h.name + " insanity", [], { m: "grand finale" }, "insanity");
});
WX.forEach(x => {
    const pool = "wx-" + x.kind;
    set(pool, x.name + " coats", ["wxcoat"], { t: "rain", p: x.spark });
    set(pool, x.name + " wear", ["wxwear"], { t: "toss", p: x.spark });
    set(pool, x.name + " walkers", ["wxwalker"], { t: "orbit", p: x.spark });
    set(pool, x.name + " beasts", ["wxbeast"], { m: x.move });
    set(pool, x.name + " spirits", ["wxspirit"], { m: x.big });
    set(pool, x.name + " insanity", [], { m: "grand finale" }, "insanity");
});

settle();
// ---- a look, fully resolved for CafeCat.qml ----
// shiny: one in SHINY tins comes out in other colours, the same turn of the wheel for the same skin every time
const SHINY = 256;
function hsl(c) {
    const [r, g, b] = rgb(c).map(v => v / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m;
    if (!d)
        return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1));
    const h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
}
function fromHsl(h, s, l) {
    const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    return hex([0, 8, 4].map(n => 255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))));
}
function hash(s) {
    let x = 7;
    for (let i = 0; i < s.length; i++)
        x = (x * 31 + s.charCodeAt(i)) >>> 0;
    return x;
}
function shine(c, turn) {
    if (typeof c !== "string" || c[0] !== "#")
        return c;
    const a = c.length === 9 ? c.slice(1, 3) : "", [h, s, l] = hsl(c);
    const out = s < 0.15 ? fromHsl((turn * 2) % 360, 0.35, l) : fromHsl((h + turn) % 360, s, l);
    return a ? "#" + a + out.slice(1) : out;
}
function look(id, shiny) {
    const s = byId[id] ?? byId.house;
    const fur = s.fur, L = lum(fur), dk = L < 0.2;
    const white = L > 0.82 && Math.max(...rgb(fur)) - Math.min(...rgb(fur)) < 24; // a white or near-white coat: its shade a cool blue-grey, not a warm grey that reads as dirt
    const shade = s.shade ?? (dk ? lighter(fur, 0.14) : white ? mix(fur, "#7484a4", 0.36) : deep(fur, 0.34));
    const inner = s.inner ?? (dk ? mix(fur, "#c89890", 0.5) : L > 0.82 ? "#f2c6c0" : mix(lighter(fur, 0.46), "#f0a8a0", 0.2)); // pads and inner ears a little pink, as the house cat's
    const dark = s.dark ?? "#3a271a";
    const e = ears[s.ear ?? "cat"];
    const t = s.tail ?? {}, plan = planFor(s);
    // a head with cheek pouches (a hamster's) is low and round: what stands up behind it (a vampire's cape collar) stands
    // half as high, so its points read as a collar, not horns
    const low = m => Object.assign({}, m, { d: m.d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (q, x, y) => x + " " + r2(11.2 - (11.2 - y) / 2)) });
    const lk = {
        id: s.id, name: s.name, tier: s.tier, pool: s.pool, shiny: false,
        fur, shade, inner, dark,
        eye: s.eye ?? (dk ? "#e8c860" : dark),
        nose: s.nose ?? (dk ? "#6a5450" : dark),
        iris: s.iris ?? "#d9a63a",
        paw: s.paw ?? inner,
        sock: s.sock ?? "transparent",
        legs: s.legs ?? [shade, fur],
        rim: s.rim ?? "", // a light edge round the dark parts (CafeCat edge), so a dark coat, ear or leg holds on a dark ground
        rimLight: s.rimLight ?? "", // a darker edge round a pale-ish coat on a light ground only (CafeCat edge): a fog's face on latte
        sleeves: s.sleeves ?? false, // the legs' colour runs up over the shoulder and thigh (a panda's), not only below the knee
        ear: { L: e.L, Li: e.Li, R: e.R ?? mx(e.L), Ri: e.Ri ?? mx(e.Li), x: e.x ?? "M0 0", c: s.earC ?? fur, inC: s.earIn ?? inner },
        tail: Object.assign({ k: t.k ?? "cat", w: t.w ?? 2.6, c: t.c ?? (t.n > 1 || dk ? fur : white && !s.shade ? mix(fur, shade, 0.45) : shade), tip: t.tip ?? "", ring: t.ring ?? "", top: t.top ?? "", edge: t.edge ?? "", n: t.n ?? 1 }, t.fade ? { fade: 1 } : {}), // a fan of tails is the coat's own colour
        plan,
        marks: {
            back: s.back ?? [],
            body: (s.stripes === false || white ? [] : [coat({ f: shade, d: STRIPES })]).concat((s.body ?? []).map(m => m.uv ? m : worn(m, fur))), // a plain white cat has no tabby stripes; a prop on the body read as a worn piece
            leg: s.leg ?? [],
            behind: plan.head && plan.head.pouch ? (s.behind ?? []).map(low) : s.behind ?? [],
            head: s.head ?? [],
            top: (s.top ?? []).map(m => worn(m, fur))
        },
        fx: Object.assign({ alpha: 1, float: false, hue: false, glow: "", spark: "", glitch: false, fade: false, puddle: false }, s.fx),
        moves: s.moves ?? [],
        bigMove: s.bigMove ?? "" // the cat's at level 100
    };
    if (s.rimDark) // a lighter rim on a dark ground (CafeCat rimC), so a near-black coat holds on espresso as on latte
        lk.rimDark = s.rimDark;
    else if (L < 0.25) // any dark coat gets one: a cool light edge that keeps its far legs, tail and head apart from espresso (the darkest a stronger one)
        lk.rimDark = mix(s.rim || fur, "#c4cede", s.rim ? 0.3 : L < 0.15 ? 0.55 : 0.4);
    else { // and a lighter coat's dark parts (a seal point's legs, tail and ears)
        const dp = [lk.legs[0], lk.legs[1], lk.tail.c, lk.ear.c].filter(c => /^#[0-9a-f]{6}$/i.test(c) && lum(c) < 0.25).sort((a, b) => lum(a) - lum(b))[0];
        if (dp)
            lk.rimDark = mix(s.rim || dp, "#c4cede", 0.4);
    }
    if (s.still) // its own pose in still pictures, over CatMoves.js rest (CafeCat restPose, the phone's CatRig.still)
        lk.still = s.still;
    if (!shiny)
        return lk;
    const turn = 140 + hash(s.id) % 80, k = c => shine(c, turn);
    const marks = m => m.map(o => Object.assign({}, o, o.f ? { f: k(o.f) } : {}, o.s ? { s: k(o.s) } : {}));
    return Object.assign(lk, {
        shiny: true, rim: lk.rim && k(lk.rim), rimLight: lk.rimLight && k(lk.rimLight), rimDark: lk.rimDark && k(lk.rimDark), fur: k(fur), shade: k(shade), inner: k(inner), paw: k(lk.paw), sock: k(lk.sock), legs: lk.legs.map(k),
        ear: Object.assign(lk.ear, { c: k(lk.ear.c), inC: k(lk.ear.inC) }),
        tail: Object.assign(lk.tail, { c: k(lk.tail.c), tip: k(lk.tail.tip), ring: k(lk.tail.ring), top: k(lk.tail.top), edge: k(lk.tail.edge) }),
        marks: { back: marks(lk.marks.back), body: marks(lk.marks.body), leg: marks(lk.marks.leg), behind: marks(lk.marks.behind), head: marks(lk.marks.head), top: marks(lk.marks.top) },
        fx: Object.assign(lk.fx, { spark: lk.fx.spark || "sparkle", glow: lk.fx.glow ? k(lk.fx.glow) : lighter(k(fur), 0.45) }) // every shiny glows
    });
}
// the same look as a flat shape in one colour, for skins not yet won
function shadow(lk, c) {
    const flat = m => m.map(x => Object.assign({}, x, { f: x.f ? c : undefined, s: x.s ? c : undefined }));
    return Object.assign({}, lk, {
        fur: c, shade: c, inner: c, dark: c, eye: c, nose: c, iris: c, paw: c, sock: lk.sock === "transparent" ? lk.sock : c, legs: [c, c],
        ear: Object.assign({}, lk.ear, { c, inC: c }),
        tail: Object.assign({}, lk.tail, { c, tip: lk.tail.tip ? c : "", ring: "", top: lk.tail.top ? c : "", edge: "" }),
        marks: { back: flat(lk.marks.back), body: flat(lk.marks.body), leg: flat(lk.marks.leg), behind: flat(lk.marks.behind), head: flat(lk.marks.head), top: flat(lk.marks.top) },
        fx: { alpha: 1, float: false, hue: false, glow: "", spark: "", glitch: false, fade: false, puddle: false }
    });
}

// ---- secrets: sixty-seven skins no tin drops; each turns up the first time its club stat (Club.qml) reaches n ----
block("secret", ["secret"]);
const secretPool = { id: "secret", name: "Secret", c: "#6a5a8a" };
// the later secrets: a coat in its colours, its parts and a spark, with a soft glow
const secretSpec = (f, a, parts, spark) => merge(parts.split("+").reduce((o, k) => merge(o, part(k, f, a)), { fur: f }), { fx: { spark, glow: lighter(a, 0.45) } });
// how each secret was earned, shown once it is found: # is the count, % the weather
const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const deeds = {
    pet3: "Petted the cat at three in the morning", pets: "Petted the cat # times", rare: "Met the courier # times",
    questWeeks: "Finished all three weekly quests, # weeks", grumpy: "Let the cat's mood sink below 20",
    deskHours: "Spent # hours at the desk", pity: "Drew a Legendary after a dry spell", early: "Opened a tin between 5 and 7 am",
    night: "Opened a tin between 2 and 5 am", earned: "Earned # beans", accs: "Owned # accessories", count: "Owned # skins",
    shots: "Took # screenshots", tastes: "Picked # colours off the screen", breaks: "Locked the screen # times",
    hops: "Switched desks # times", drains: "Ran the battery low # times", joy: "Kept the cat's mood above 88",
    visitors: "Greeted # visitors", fish: "Caught # fish", toggles: "Switched on # set rewards", receipts: "Read # collection receipts to the end",
    launches: "Launched # apps", trades: "Made # trade-ins", holidayTins: "Opened # holiday tins", opened: "Opened # tins",
    shinies: "Owned # shinies", maxDup: "Drew one skin # times", catLevel: "Got the cat to level #", level: "Reached club level #",
    sets: "Completed # sets", themes: "Bought # café themes", ach: "Earned # achievements", "t-ins": "Drew an Insanity skin",
    "p-wx-": "Owned # % skins", lasers: "Sent the cat after the laser # times", flings: "Flung a toy # times",
    placeRain: "Visited the cat's place in the rain", treats: "Gave the cat # treats", toyPlays: "Played with a toy # times",
    miro: "A gift from the house", cRenown: "Earned # renown"
};
const secrets = [
    ["Night shift", "pet3", 1, "Someone's up past three.", { fur: "#2a3050", shade: "#1a2038", inner: "#4a5078", eye: "#f0e0a0", stripes: false,
        top: [{ f: "#f0e0a0", d: "M9 -0.6A1.8 1.8 0 1 0 11 2.6A1.4 1.4 0 1 1 9 -0.6Z" }], fx: { spark: "star", glow: "#8090d0" } }],
    ["Regular's favourite", "pets", 1000, "A thousand strokes.", { fur: "#f2d8c8", shade: "#d8a890", inner: "#f8c0c0", stripes: false,
        body: [{ f: "#e8708a", d: "M14 8.4C13.4 7.6 12.4 8.2 13 9.2L14 10.2L15 9.2C15.6 8.2 14.6 7.6 14 8.4ZM20 9.9C19.4 9.1 18.4 9.7 19 10.7L20 11.7L21 10.7C21.6 9.7 20.6 9.1 20 9.9Z" }], fx: { spark: "heart" } }],
    ["Courier", "rare", 5, "The one with the parcel, five times over.", merge({ fur: "#c88a4a" }, merge(gear.beret("#2e4a7a"),
        { body: [{ s: "#6a4a2a", w: 0.7, d: "M11 7L19 13" }, { f: "#b08850", s: "#6a4a2a", w: 0.3, d: "M18.4 12H22.4V15.2H18.4Z" }] }))],
    ["Head barista", "questWeeks", 1, "Three for three.", merge({ fur: "#2a2420" }, merge(gear.toque(), gear.bowtie("#3a7a5a")))],
    ["Storm cloud", "grumpy", 1, "Leave it alone long enough.", { fur: "#6a7280", shade: "#4a5260", inner: "#9aa2b0",
        head: [{ s: "#2a3038", w: 0.6, d: "M3 4.4L5.4 5.2M10 4.4L7.6 5.2" }], top: [{ f: "#c8ccd4", d: ell(5, -0.4, 1.4, 1) + ell(7, -0.8, 1.6, 1.2) + ell(8.8, -0.2, 1.2, 0.9) }], fx: { spark: "bubble" } }],
    ["Monk", "deskHours", 100, "A hundred hours at the counter.", merge({ fur: "#d8b890", shade: "#b89068" }, merge(gear.scarf("#d8802a"), { fx: { glow: "#ffe0a0" } }))],
    // a glazed figurine sat up tall: a short bobtail (a plan of its own, so its white coat gets a fired edge), a red bib under a
    // collar, a big gold bell on it, a gloss on its crown and flank
    ["Lucky", "pity", 1, "Twenty tins and nothing to show.", { fur: "#f6efe4", inner: "#f8c8c0", stripes: false, planOver: { body: { rear: 2 }, tail: { len: 0.5 } }, head: [{ f: "#e8a040", d: ell(4.2, 3.6, 1.2, 1) }, { f: "#ffffff", o: 0.9, d: "M7.6 3.4Q9.6 3.5 10.4 5.2Q9.2 4.3 7.6 4.1Z" }],
        body: [{ f: "#2a2420", d: ell(20, 9, 2, 1.6) }, { f: "#ffffff", o: 0.8, under: false, uv: true, d: "M6 1.6Q10 0.9 14 1.8Q10 1.9 6 2.4Z" }],
        top: [{ f: "#c0392b", s: "#8a2418", w: 0.25, d: "M2.2 10.6Q6.4 12.4 10.6 10.6Q10.2 13.6 6.4 14.2Q2.6 13.6 2.2 10.6Z" }, { f: "#e8b830", s: "#a07818", w: 0.3, d: ell(6.4, 13, 1.25, 1.25) },
            { s: "#a07818", w: 0.25, d: "M5.3 13.2H7.5M6.4 13.2V14.2" }, { f: "#fff4c0", d: ell(6, 12.5, 0.35, 0.3) }], fx: { spark: "sparkle" }, still: BECKON }],
    ["Dawn", "early", 1, "Before the first customer.", { fur: "#f0b890", shade: "#d88a70", inner: "#f8d8c8", fx: { glow: "#ffd0a0", spark: "petal" } }],
    ["Owl", "night", 1, "A tin while the city sleeps.", { fur: "#8a6a4a", shade: "#5a4430", inner: "#c8a880",
        head: [{ s: "#e8d8b0", w: 0.5, d: ell(4.3, 6.6, 1.6, 1.5) + ell(8.1, 6.6, 1.6, 1.5) }], fx: { spark: "star" } }],
    ["Roasted bean", "earned", 5000, "Five thousand beans through the till.", { fur: "#4a2e1c", shade: "#2e1c10", inner: "#7a5038", eye: "#e8c860", stripes: false,
        body: [{ s: "#2e1c10", w: 0.8, d: "M11 8Q16 11 14 13Q19 9 25 11" }], fx: { glow: "#d8a030", spark: "sparkle" } }],
    ["Dandy", "accs", 15, "Something for every slot, and then some.", merge({ fur: "#b8a8d0" }, merge(gear.beret("#8a4a8a"), gear.glasses()))],
    ["Archivist", "count", 500, "Five hundred on the shelves.", merge({ fur: "#c8b088", shade: "#a08860" }, merge(gear.glasses(), { fx: { spark: "note" } }))],
    ["Shutterbug", "shots", 25, "Twenty-five pictures of the screen.", secretSpec("#3a3a40", "#d8a030", "glasses", "sparkle")],
    ["Darkroom", "shots", 250, "Two hundred and fifty frames developed.", secretSpec("#2a2228", "#c0392b", "beret", "star")],
    ["Palette", "tastes", 25, "Twenty-five colours lifted off the screen.", secretSpec("#e8c8a0", "#8a4a8a", "beret+apron", "paint")],
    ["Sommelier", "tastes", 250, "A nose for every hue.", secretSpec("#6a2a3a", "#d8a030", "bowtie+glasses", "drop")],
    ["Coffee break", "breaks", 50, "Fifty times the screen went dark.", secretSpec("#8a5a3a", "#f6efe4", "scarf", "steam")],
    ["Long lunch", "breaks", 500, "Five hundred breaks, all well earned.", secretSpec("#c8a070", "#3a7a5a", "straw", "croissant")],
    ["Commuter", "hops", 1000, "A thousand trips between desks.", secretSpec("#5a6a7a", "#d8802a", "cap+bandana", "dust")],
    ["Globetrotter", "hops", 10000, "Ten thousand desks later.", secretSpec("#3a6a8a", "#d8a030", "straw+scarf", "star")],
    ["Flat battery", "drains", 10, "Ran on fumes ten times.", secretSpec("#6a6a70", "#d64541", "headphones", "bolt")],
    ["Shift lead", "questWeeks", 5, "Five weeks of orders, every one filled.", secretSpec("#2a2420", "#3a7a5a", "cap+apron", "foam")],
    ["Master roaster", "questWeeks", 20, "Twenty weeks behind the counter.", secretSpec("#4a2e1c", "#d8a030", "toque+apron", "steam")],
    ["Sunny side", "joy", 1, "Kept it purring at the top.", secretSpec("#f0c060", "#e8608a", "flowers", "heart")],
    ["Lap cat", "pets", 100, "A hundred strokes.", secretSpec("#e8d0c0", "#e8608a", "bell", "heart")],
    ["Velvet paw", "pets", 10000, "Ten thousand strokes.", secretSpec("#c8a8d8", "#8a4a8a", "ribbon+bigbow", "heart")],
    ["Doorman", "visitors", 50, "Fifty guests greeted.", secretSpec("#3a3a40", "#c0392b", "cap+bowtie", "note")],
    ["Maître d'", "visitors", 500, "Five hundred guests, every one by name.", secretSpec("#2a2420", "#f6efe4", "tophat+bowtie", "sparkle")],
    ["Angler", "fish", 10, "Ten from the pond.", secretSpec("#4a6a8a", "#d8a030", "straw", "fish")],
    ["Old salt", "fish", 100, "A hundred from the pond.", secretSpec("#7a8a9a", "#2e4a7a", "cap+scarf", "fish")],
    ["Switchboard", "toggles", 100, "A hundred switches flicked.", secretSpec("#5a5a60", "#3ac060", "headphones", "bolt")],
    ["Ledger", "receipts", 10, "Ten receipts read to the end.", secretSpec("#c8b090", "#2a2420", "glasses+tie", "envelope")],
    ["Regular hours", "deskHours", 500, "Five hundred hours at the counter.", secretSpec("#a08060", "#3a5a8a", "scarf+glasses", "mug")],
    ["Lifer", "deskHours", 2000, "Two thousand hours, and still here.", secretSpec("#6a5a4a", "#d8a030", "laurel+scarf", "cup")],
    ["Quick draw", "launches", 100, "A hundred apps called up.", secretSpec("#d88a3a", "#2a2420", "cap", "gear")],
    ["Power user", "launches", 1000, "A thousand apps, never a menu.", secretSpec("#3a5ab8", "#e8c030", "headphones+shades", "gear")],
    ["Haggler", "trades", 10, "Ten trade-ins at the counter.", secretSpec("#8a6a4a", "#d8a030", "tophat", "coin")],
    ["Broker", "trades", 100, "A hundred trade-ins, never short-changed.", secretSpec("#2a3a2a", "#d8a030", "tophat+monocle", "coin")],
    ["Festive spirit", "holidayTins", 25, "Twenty-five tins for the holidays.", secretSpec("#c0392b", "#f6efe4", "partyhat", "confetti")],
    ["Every season", "holidayTins", 200, "Two hundred holiday tins.", secretSpec("#6a9a4a", "#d8a030", "wreath+scarf", "confetti")],
    ["Can-do", "opened", 100, "A hundred tins opened.", secretSpec("#b8b0a8", "#c08550", "bandana", "bean")],
    ["Stacked high", "opened", 1000, "A thousand tins, stacked to the ceiling.", secretSpec("#8a8a90", "#c08550", "cap+apron", "bean")],
    ["Hoarder", "opened", 10000, "Ten thousand tins.", secretSpec("#5a4a3a", "#d8a030", "crown+chain", "coin")],
    ["Shelf stacker", "count", 2000, "Two thousand on the shelves.", secretSpec("#c8a878", "#7a4a2a", "glasses+apron", "note")],
    ["Curator", "count", 5000, "Five thousand on the shelves.", secretSpec("#e8e0d0", "#8a2a3a", "monocle+bowtie", "star")],
    ["Till keeper", "earned", 50000, "Fifty thousand beans through the till.", secretSpec("#3a2418", "#e8c860", "glasses+chain", "bean")],
    ["Glint", "shinies", 10, "Ten that shine.", secretSpec("#2a2a30", "#e8e0f0", "earring", "sparkle")],
    ["Hall of mirrors", "shinies", 50, "Fifty that shine.", secretSpec("#d8e0e8", "#a8b8d8", "circlet+chain", "sparkle")],
    ["Echo", "maxDup", 50, "Fifty of the same one.", secretSpec("#9a9aa0", "#6a5a8a", "headphones", "bubble")],
    ["Old soul", "catLevel", 50, "Halfway to a hundred.", secretSpec("#8a7a6a", "#d8a030", "glasses+scarf", "leaf")],
    ["Nine lives", "catLevel", 100, "The cat's hundredth level.", secretSpec("#f6efe4", "#d8a030", "halo", "sparkle")],
    ["Club veteran", "level", 50, "Level fifty in the club.", secretSpec("#7a2a3a", "#d8a030", "medal+cape", "star")],
    ["Full set", "sets", 50, "Fifty sets complete.", secretSpec("#3a5a3a", "#d8a030", "laurel", "gem")],
    ["Decorator", "themes", 3, "Three palettes on the walls.", secretSpec("#d8a868", "#8a4a8a", "beret+bigbow", "paint")],
    ["Medallist", "ach", 50, "Fifty achievements.", secretSpec("#c8a040", "#2a2420", "medal", "coin")],
    ["Wild card", "t-insanity", 1, "One in ten million.", secretSpec("#e8308c", "#f0e0f8", "crown", "rainbow")],
    ["Rainmaker", "p-wx-rain", 50, "Fifty from the rain.", secretSpec("#3a5a80", "#a8c8e0", "cap+scarf", "drip")],
    ["Snow angel", "p-wx-snow", 50, "Fifty from the snow.", secretSpec("#f0f4f8", "#7ab8e0", "earmuffs+halo", "snow")],
    ["Lightning rod", "p-wx-storm", 25, "Twenty-five from the storm.", secretSpec("#4a4a6a", "#e8e060", "horns", "bolt")],
    ["Fog walker", "p-wx-fog", 25, "Twenty-five from the fog.", secretSpec("#b8b8b0", "#5a5a54", "lantern+scarf", "dust")],
    // from the cat's place
    ["Red dot", "lasers", 500, "Never caught it. Never stopped.", secretSpec("#2a2420", "#ff3b30", "shades", "sparkle")],
    ["Fetch", "flings", 250, "Thrown and brought back, again and again.", secretSpec("#c89a5a", "#3a7a5a", "bandana", "dust")],
    ["Window seat", "placeRain", 1, "Rain on the glass, a warm rug inside.", secretSpec("#8a9aa8", "#3a5a80", "scarf", "drip")],
    ["Fishmonger", "treats", 100, "A hundred fish, and still asking.", secretSpec("#d8d0c8", "#4a7aa0", "apron", "fish")],
    ["Toy chest", "toyPlays", 1000, "A thousand games on the rug.", secretSpec("#c8604a", "#e8c860", "partyhat", "confetti")],
    // from the café counter: the first renown milestone
    ["Renowned", "cRenown", 25, "Twenty-five new cafés' worth of fame.", secretSpec("#d8b878", "#a8541c", "toque+bowtie", "star")],
    // a gift, there from the start (no stat counts "miro", so 0 >= 0): all black, a white spot on the throat, muted
    // yellow eyes. In the cat's place its treat is a green heart lollipop, and now and then it bangs on the post for one
    ["Miro", "miro", 0, "Bangs on the post until the green heart comes.", { fur: "#151214", shade: "#221d20", inner: "#2e2629", paw: "#1c181a",
        eye: "#c4ad5e", iris: "#a8923e", nose: "#2a2226", stripes: false, treat: "lollipop", head: [{ f: W, d: ell(5.8, 11.8, 1.45, 1) }] }, "unique"]
].map(([name, key, n, riddle, spec, tier]) => {
    add(tier ?? "legendary", name, spec);
    return { id: list[list.length - 1].id, key, n, riddle, deed: (deeds[key] ?? deeds[key.slice(0, 5)]).replace("#", fmt(n)).replace("%", key.slice(5)) };
});
const secretOf = {};
secrets.forEach(x => secretOf[x.id] = x);
block("main", []);

// ---- accessories: worn on top of any skin, one each on the head, face, neck, back and paw; bought once with
// beans, every colour in gearColours included. Some teach the cat a move of their own while worn ----
// the pieces only an accessory wears. top: head coords (a paw's grip is near 3.8 12); body and back: the cat's
const tri = (x, y) => `M${x - 0.35} ${y}L${x} ${y + 0.9}L${x + 0.35} ${y}Z`;
Object.assign(gear, {
    // the streak tin's metals, with the stone or ribbon in the colour picked
    gemcirclet: c => gear.circlet("#d8d8e0", c), jewelcollar: c => gear.gemcollar("#e8b830", c), medalribbon: c => gear.medal("#e8b830", c), hoop: c => ({ top: [{ s: "#7a5410", w: 0.55, d: ell(11.1, 5.9, 0.85, 1) }, { s: "#e8b830", w: 0.32, d: ell(11.1, 5.9, 0.85, 1) }, { s: "#fff0b0", w: 0.14, d: "M10.35 5.6Q10.5 5 11 4.92" }, { f: c, s: "#7a5410", w: 0.15, d: ell(11.1, 6.95, 0.42, 0.42) }, { f: W, d: ell(10.95, 6.8, 0.12, 0.12) }] }),
    // head
    pickyhat: () => ({ top: [{ f: "#6a5038", d: "M0.8 4.6Q6.5 6 12.2 4.6Q10.6 3.8 9.6 3.6Q9.4 0 7 -1.4Q5.6 -2.4 4.6 -1.2Q6.4 -1.2 6.2 0.6Q4.6 1.4 3.4 3.6Q2 3.8 0.8 4.6Z" }, { s: "#3e2c1e", w: 0.3, d: "M5 2.4Q6.5 3 8.4 2.2M4.6 3.8Q6.4 4.4 8.4 3.8" }] }),
// a long soft cone with no band: it rises off the brow, folds over and falls behind the head to its point
    herocap: c => ({ top: [{ f: c, d: "M2.9 5Q2.9 0.7 6 -0.3Q9.8 -1.4 12.9 0.8Q16.4 3.4 17.4 9Q17.5 9.9 16.8 9.3Q14.6 7.2 12.2 6Q11 5.4 10.9 5Q6.8 4 2.9 5Z" },
        { f: darker(c, 0.22), d: "M10.9 5Q11.2 3.2 9.8 1.6Q13.6 3 16.8 9.3Q14.6 7.2 12.2 6Q11 5.4 10.9 5Z" }, { s: darker(c, 0.35), w: 0.35, d: "M2.9 5Q6.8 4 10.9 5M5.4 0.9Q7.6 0.2 9.8 1.6" }] }),
// a soft crown puffed over its band, a short peak, a round badge left blank
    plumbercap: c => ({ top: [{ f: c, d: "M3 4.5Q2.2 2.4 3.3 0Q4.8 -2.2 7.1 -2.1Q9.6 -1.9 10.1 0.3Q11.2 2.6 10.5 4.5Z" }, { f: darker(c, 0.22), d: "M8.3 -1.8Q9.7 -1.3 10.1 0.3Q11.2 2.6 10.5 4.5H8.8Q9.8 1.4 8.3 -1.8Z" },
        { f: darker(c, 0.32), d: "M2.6 4H10.8V5.2H2.6Z" }, { f: darker(c, 0.15), s: darker(c, 0.4), w: 0.25, d: "M-0.7 5.9Q0.4 4.2 3 4.1L7 4.6Q7.2 5.3 6.6 5.4Q2.6 5 -0.7 5.9Z" }, { f: W, s: darker(c, 0.4), w: 0.25, d: "M4.1 0.3C4.1 -0.45 4.73 -1.05 5.5 -1.05C6.27 -1.05 6.9 -0.45 6.9 0.3C6.9 1.05 6.27 1.65 5.5 1.65C4.73 1.65 4.1 1.05 4.1 0.3Z" }] }),
    // a tricorne: the crown behind, the brim turned up into three points, the front one low between the eyes, trimmed in gold, a cockade on the near side
    tricorne: () => ({ top: [{ f: "#151211", d: "M3 3.4C3 -0.8 10 -0.8 10 3.4Z" },
        { f: "#26201d", d: "M-0.5 3.1Q0.4 1.5 2.6 1.3Q4.6 2.3 6.5 2.1Q8.4 2.3 10.4 1.3Q12.6 1.5 13.5 3.1Q10.2 3.8 6.5 5.1Q2.8 3.8 -0.5 3.1Z" },
        { f: "#151211", d: "M6.5 2.1Q8.4 2.3 10.4 1.3Q12.6 1.5 13.5 3.1Q10.2 3.8 6.5 5.1Z" }, { s: "#d8a830", w: 0.3, d: "M-0.5 3.1Q0.4 1.5 2.6 1.3Q4.6 2.3 6.5 2.1Q8.4 2.3 10.4 1.3Q12.6 1.5 13.5 3.1" },
        { f: "#e8e4dc", d: ell(3.2, 2.9, 0.75, 0.7) }, { f: "#c0392b", d: ell(3.2, 2.9, 0.35, 0.33) }] }),
    viking: () => ({ top: [{ f: "#f2ead8", s: "#b8a888", w: 0.2, d: "M2.2 3Q0.4 2.6 0 0Q1.4 1.6 2.8 1.8ZM10.8 3Q12.6 2.6 13 0Q11.6 1.6 10.2 1.8Z" }, { f: "#a8a8b0", d: "M1.8 4.8C1.8 0.8 11.2 0.8 11.2 4.8Z" }, { f: "#8a6a40", d: "M1.6 4H11.4V5H1.6Z" }] }),
    // a knight's bascinet: a domed steel skull with a ridge and a rivet band, cheek guards down both sides, the nasal bar
    // between the eyes, the face left open; shadowed on the far side, a red plume swept back
    knighthelm: () => ({ top: [{ f: "#c0372b", d: "M7 1.4Q7.6 -2.2 11.6 -2.4Q13.4 -2.2 13.6 -0.8Q11.6 -1.4 10.4 0.2Q9.4 1.2 8.6 2Z" }, { f: "#8a221a", d: "M8.6 2Q9.4 0.6 11 -0.4Q12.6 -1.2 13.6 -0.8Q12 -0.2 10.6 1.2Z" },
        { f: "#b8bcc4", d: "M0.6 9.6Q0 0.4 6.5 0.4Q13 0.4 12.4 9.6L11.2 9.8Q11.4 6.2 10.8 5.2Q6.5 4.2 2.2 5.2Q1.6 6.2 1.8 9.8Z" },
        { f: "#8a9099", d: "M8.6 0.8Q12.8 1.8 12.4 9.6L11.2 9.8Q11.4 6.2 10.8 5.2Q10 4.9 9.4 4.8Q9.8 2.6 8.6 0.8Z" }, { s: "#e8ecf0", w: 0.35, d: "M1.4 7.4Q1.2 3.2 3.6 1.6" }, { s: "#6a7078", w: 0.3, d: "M6.5 0.6V4.6" },
        { f: "#a0a6ae", s: "#6a7078", w: 0.15, d: "M5.95 4.4H7.05V7.6Q6.5 8 5.95 7.6Z" }, { s: "#6a7078", w: 0.25, d: "M1.5 4.6Q6.5 3.4 11.5 4.6" }, { f: "#6a7078", d: ell(2.6, 4.3, 0.18, 0.18) + ell(4.6, 3.9, 0.18, 0.18) + ell(8.4, 3.9, 0.18, 0.18) + ell(10.4, 4.3, 0.18, 0.18) }] }),
    spacehelmet: () => ({ top: [{ f: "#30d8ecff", s: "#a8c8e0", w: 0.35, d: ell(6.5, 6.4, 6.6, 6.4) }, { s: "#a0ffffff", w: 0.4, d: "M2.2 4Q3.6 1.4 6.4 0.8" }, { f: "#e8e8ec", s: "#a8a8b0", w: 0.2, d: "M1.4 11.4Q6.5 13.8 11.6 11.4V12.8Q6.5 15 1.4 12.8Z" }] }),
    // a fedora: the crown with a crease along its top and pinched at the front, a dark band, the brim snapped down at the front
    fedora: () => ({ top: [{ f: "#8a6a48", d: "M3 4.4Q2.6 1.6 3.5 0.5Q5 0.1 6.5 0.6Q8 0.1 9.5 0.5Q10.4 1.6 10 4.4Z" }, { f: "#6e5236", d: "M6.5 0.6Q8 0.1 9.5 0.5Q10.4 1.6 10 4.4H7.6Q8 2.4 6.5 0.6Z" },
        { s: "#4a3620", w: 0.25, d: "M4.4 0.9Q6.5 1.6 8.6 0.9" }, { s: "#a8885e", w: 0.3, d: "M3.9 3.4Q3.6 1.8 4.1 0.9" }, { f: "#3a2a1a", d: "M2.9 3.1Q6.5 3.6 10.1 3.1V4.2Q6.5 4.7 2.9 4.2Z" },
        { f: "#8a6a48", d: "M-0.2 4.3Q1.4 3.7 3 4Q6.5 4.6 10 4Q11.6 3.7 13.2 4.1Q12.2 5.4 6.5 5.6Q1 5.4 -0.2 4.3Z" }, { f: "#5e4630", d: "M1 5Q6.5 6 12.2 4.9Q11 5.6 6.5 5.7Q2.2 5.7 1 5Z" }] }),
    deerstalker: () => ({ top: [{ f: "#b8995e", s: "#3e2c18", w: 0.25, d: "M2.2 4.8L1.9 7.4Q2.6 7.9 3.3 7.3L3.4 4.8ZM10.8 4.8L11.1 7.4Q10.4 7.9 9.7 7.3L9.6 4.8Z" }, { f: "#b8995e", s: "#3e2c18", w: 0.3, d: "M1.6 4.8C1.6 1 11.4 1 11.4 4.8ZM2 4.1L-1.2 5Q0.2 6 2.2 5.2ZM11 4.1L14.2 5Q12.8 6 10.8 5.2Z" }, { s: "#4e3620", w: 0.3, d: "M3.6 2.5V4.7M5.5 2V4.7M7.5 2V4.7M9.4 2.5V4.7M2.4 3.1H10.6M2 4H11M2.4 5.8V7.2M10.6 5.8V7.2" }, { s: "#e4cc94", w: 0.14, d: "M4.55 2.2V4.7M6.5 1.9V4.7M8.45 2.2V4.7M2.2 3.55H10.8" }, { s: "#3e2c18", w: 0.35, d: "M6.5 1.4V0.6" }] }),
    propeller: c => ({ top: [{ f: c, d: "M1.6 5C1.4 1.4 11.6 1.4 11.4 5Z" }, { f: "#f2c14e", d: "M6.5 1.6C9 1.6 11.4 2.6 11.4 5H6.5Z" }, { s: "#3a3a40", w: 0.4, d: "M6.5 1.6V0.2" }, { f: "#d84040", d: "M3.6 0Q6.5 -0.8 6.5 0.2Q6.5 1 3.6 0.2ZM9.4 0Q6.5 -0.8 6.5 0.2Q6.5 1 9.4 0.2Z" }] }),
    // the last one's: slender, wound like a shell, thicker at the foot
    unicorn: () => ({ top: [{ f: "#f6eef8", s: "#a890b8", w: 0.25, d: "M5 3.8Q5.5 2 5.7 0.6L6.9 -6.2L8 0.4Q8.1 2 8.5 3.6Q6.6 4.4 5 3.8Z" }, { f: "#d6c4e4", d: "M6.9 -6.2L8 0.4Q8.1 2 8.5 3.6L7.3 3.9Q7.3 0 6.9 -6.2Z" },
        { s: "#a890b8", w: 0.35, d: "M5.3 2.6Q7 2.8 8.2 1.6M5.7 0.7Q7 0.9 7.9 -0.3M6 -1.1Q7 -0.9 7.6 -2M6.3 -2.9Q7 -2.7 7.3 -3.7" }, { s: "#ffffff", w: 0.3, d: "M5.9 1.6L6.1 0.9M6.2 -0.3L6.4 -1" }] }),
    jester: c => ({ top: [{ f: c, d: "M1.6 4.6Q1 1 -0.6 0.4Q2 0 4 2Q5.4 -1.6 6.5 -2.6Q7.6 -1.6 9 2Q11 0 13.6 0.4Q12 1 11.4 4.6Z" }, { f: darker(c, 0.3), d: "M6.5 -2.6Q7.6 -1.6 9 2Q11 0 13.6 0.4Q12 1 11.4 4.6H6.5Z" }, { f: "#f2c14e", d: ell(-0.6, 0.4, 0.5, 0.5) + ell(6.5, -2.6, 0.5, 0.5) + ell(13.6, 0.4, 0.5, 0.5) }] }),
    // a mortarboard: the skullcap, the square board seen from the front and a little above, its thick edge, the tassel on a cord to the side
    gradcap: () => ({ top: [{ f: "#1e1a18", d: "M2.8 4.8Q2.6 2.8 3.2 2.3H9.8Q10.4 2.8 10.2 4.8Q6.5 4 2.8 4.8Z" }, { f: "#0e0c0b", d: "M0.3 2.1L6.5 4L12.7 2.1V2.7L6.5 4.7L0.3 2.7Z" },
        { f: "#2e2926", d: "M0.3 2.1L6.5 0.1L12.7 2.1L6.5 4Z" }, { f: "#48413c", d: "M0.3 2.1L6.5 0.1L7.6 0.45L1.6 2.5Z" }, { s: "#f2c14e", w: 0.3, d: "M6.5 2.1Q9.8 2.5 11.6 3.1V5.4" },
        { f: "#f2c14e", d: ell(6.5, 2.1, 0.4, 0.28) + "M11.1 5.2H12.1L12.4 7.2H10.8Z" }, { s: "#c8962a", w: 0.15, d: "M11.3 5.6L11.2 7.1M11.9 5.6L12 7.1" }] }),
    powerhair: () => ({ top: [{ f: "#f8d848", s: "#d8a020", w: 0.2, d: "M1.4 5Q0 2.4 -1 1.6Q1 1.6 2 2.2Q1.6 -0.6 2.6 -2Q3.6 0 4.6 0.6Q5.4 -2.6 6.8 -3.4Q7.2 -1 7.6 0.2Q9.4 -1.8 11 -2Q10.4 0 10.4 1.2Q12.4 0.6 13.8 1Q12.4 2.4 11.8 5Q6.5 3 1.4 5Z" }], fx: { glow: "#fff0a0" } }),
    mushroom: c => ({ top: [{ f: c, d: "M0.8 4.6C0.4 -1 12.6 -1 12.2 4.6Z" }, { f: W, d: ell(3.6, 1.8, 1, 0.8) + ell(8.4, 1.2, 1.2, 0.9) + ell(6.2, 3.4, 0.8, 0.6) + ell(11, 3.2, 0.6, 0.6) }] }),
    // face
    // the digital leader's: a wide strap with a clasp at the side, two lenses cut at the corners
    goggles: c => ({ top: [{ f: "#2e2a30", d: "M1.4 2.83Q6.5 1.92 11.6 2.83V4.13Q6.5 3.21 1.4 4.13Z" }, { f: "#c4c9d1", s: "#4a4e56", w: 0.25, d: "M10.3 2.38L11.3 2.53V4.05L10.3 3.9Z" }, { s: c, w: 0.9, d: "M5.6 3.14H7.2" },
        { f: "#8fd4e8", s: c, w: 0.75, d: "M2.2 2.76L2.9 2.15H5.3L6 2.76V3.59L5.3 4.2H2.9L2.2 3.59ZM6.8 2.76L7.5 2.15H9.8L10.5 2.76V3.59L9.8 4.2H7.5L6.8 3.59Z" }, { s: "#ffffff", w: 0.4, d: "M3.3 3.52L4.3 2.76M7.9 3.52L8.9 2.76" }] }),
    // a wrap-round visor: a dark frame across the eyes, a ruby lens lit along its top edge, the hinges at the temples
    visor: () => ({ top: [{ f: "#3e424a", d: "M0.8 5.5Q6.5 4.5 12.2 5.5L12.4 7.9Q6.5 7.1 0.6 7.9Z" }, { f: "#b8222a", d: "M1.6 5.85Q6.5 5.05 11.4 5.85V7.25Q6.5 6.65 1.6 7.25Z" },
        { f: "#ff7060", d: "M2 5.95Q6.5 5.25 11 5.95V6.35Q6.5 5.75 2 6.35Z" }, { f: "#8a929c", d: ell(0.9, 6.7, 0.5, 0.8) + ell(12.1, 6.7, 0.5, 0.8) }] }),
    // a chrome eyepiece over the far eye: a curved plate lit along its top, shadowed below, riveted, the red lens glowing in its socket
    endoeye: () => ({ top: [{ f: "#9aa2ac", d: "M6.6 5.2Q8 4 10.4 4.6Q11.8 5.4 11.6 7.4Q11.2 9 9.4 9.2Q7.4 9.2 6.8 7.8Q6.2 6.4 6.6 5.2Z" },
        { f: "#6a727c", d: "M11.6 7.4Q11.2 9 9.4 9.2Q7.4 9.2 6.8 7.8Q8.6 8.6 10.4 8Q11.4 7.6 11.6 7.4Z" }, { f: "#dfe4ea", d: "M7.1 5.3Q8.4 4.5 10 4.9Q8.4 5 7.4 5.9Z" },
        { f: "#1e1a1c", d: ell(8.4, 6.7, 1.15, 1.05) }, { f: "#ff3030", d: ell(8.4, 6.7, 0.62, 0.62) }, { f: "#4a5058", d: ell(10.7, 5.6, 0.2, 0.2) + ell(10.8, 8, 0.2, 0.2) + ell(7.3, 8.3, 0.2, 0.2) }] }),
    eyepatch: () => ({ top: [{ s: "#1e1a18", w: 0.35, d: "M1.6 4.4L11.6 8" }, { f: "#1e1a18", d: ell(8.1, 6.7, 1.5, 1.3) }] }),
    cinema: () => ({ top: [{ f: "#f6f2ea", s: "#c8c0b4", w: 0.2, d: "M2.4 5.6H10.6V7.8H2.4Z" }, { f: "#d84040", d: "M2.9 6H5.8V7.4H2.9Z" }, { f: "#3a8ad8", d: "M7.2 6H10.1V7.4H7.2Z" }] }),
    // dark drops in a thin gold rim with a double bridge
    aviators: () => ({ top: [{ f: "#e0281c16", s: "#d8a830", w: 0.4, d: "M2.1 5.7Q4 5.1 5.9 5.8Q6.2 8.2 4.5 8.9Q2.1 8.9 2.1 5.7ZM6.9 5.8Q8.8 5.1 10.8 5.7Q10.8 8.9 8.4 8.9Q6.6 8.2 6.9 5.8Z" }, { s: "#d8a830", w: 0.35, d: "M5.4 5.4H7.4M5.9 6.4Q6.4 6 6.9 6.4" }, { s: "#90ffffff", w: 0.4, d: "M2.9 7.4L4 6.1M7.8 7.4L8.9 6.1" }] }),
    wizardspecs: () => ({ top: [{ s: "#1e1a18", w: 0.4, d: ell(4.3, 6.6, 1.5, 1.5) + ell(8.1, 6.6, 1.5, 1.5) + "M5.8 6.5Q6.2 6.2 6.6 6.5" }, { s: "#b8483a", w: 0.3, d: "M7.6 2.4L7 3.4L7.8 3.6L7.2 4.6" }] }),
    starglasses: c => ({ top: [{ f: c, d: starP(4.3, 6.6, 1.8, 0.5) + starP(8.1, 6.6, 1.8, 0.5) }, { s: c, w: 0.3, d: "M5.6 6.3H6.8" }] }),
    moustache: () => ({ top: [{ f: "#2a2018", d: "M2.2 9.3Q1 8.8 0.2 9.6Q-0.4 9.4 -0.6 8.8Q-0.6 10.4 1 10.2Q1.8 10 2.2 9.8Q2.8 10 4 10.2Q5.4 10.4 5.4 8.8Q5 9.4 4.4 9.6Q3.4 8.8 2.2 9.3Z" }] }),
    clownnose: () => ({ top: [{ f: "#e03030", d: ell(2.2, 8.7, 1, 0.9) }, { f: "#80ffffff", d: ell(1.9, 8.4, 0.3, 0.25) }] }),
    // a hard half mask with a ridge and two slits, the cloth it is laced to knotted behind
    shinobi: c => ({ top: [{ f: darker(c, 0.3), d: "M10 8.2L13.6 7L13.3 8.6L10.2 9.6ZM10.3 9L12.9 10.2L12.2 11.2L9.8 10Z" }, { f: darker(c, 0.3), d: "M2 8Q6.4 7.2 10.8 8L10.3 9.9Q6.4 10.6 2.5 9.9Z" },
        { f: c, s: darker(c, 0.55), w: 0.3, d: "M2.9 8.5Q4.8 8.2 6.3 7.5Q7.9 8.2 9.8 8.5Q9.9 9.9 9 10.9Q7.9 11.8 6.35 11.9Q4.8 11.8 3.7 10.9Q2.8 9.9 2.9 8.5Z" }, { f: lighter(c, 0.2), d: "M3.1 8.7Q4.9 8.4 6.3 7.8V9.1Q4.7 9.7 3.2 9.7Z" }, { s: darker(c, 0.6), w: 0.4, d: "M4.6 10.5L5.7 10.7M7 10.7L8.1 10.5" }, { s: darker(c, 0.5), w: 0.3, d: "M6.3 7.7V9.9" }] }),
    turtlemask: c => ({ top: [{ f: c, d: "M1.4 5.4Q6.5 4.4 11.6 5.4V7.8Q6.5 6.8 1.4 7.8Z" + ell(4.3, 6.5, 0.9, 0.75) + ell(8.1, 6.5, 0.9, 0.75) + "M11.4 5.8L13.8 7.6L13 8.2L11.4 7.2Z" }] }),
    pixelshades: () => ({ top: [{ f: "#141210", d: "M1.6 5.6H11V6.4H10.4V7.4H9.6V8H7.8V7.4H7V6.6H6V7.4H5.2V8H3.4V7.4H2.6V6.4H1.6Z" }, { f: W, d: "M3.4 6.4H4V7H3.4ZM7.8 6.4H8.4V7H7.8Z" }] }),
    masquerade: c => ({ top: [{ f: "#f2c14e", d: "M10.4 5.4Q11.6 2 13.4 1.4Q12.8 3.6 11.4 5.8Z" }, { f: c, d: "M1.6 6Q2.4 4.4 4.3 5Q6.5 5.8 8.1 5Q10.4 4.4 11.4 6Q10.6 8.6 8.1 8Q6.5 7.4 4.3 8Q2 8.6 1.6 6Z" + ell(4.3, 6.5, 0.9, 0.7) + ell(8.1, 6.5, 0.9, 0.7) }] }),
    // a snorkel mask: a blue rubber frame round a two-lobed glass with a glint, the J tube up the far side, its orange tip
    snorkel: () => ({ top: [{ s: "#f2c14e", w: 0.6, d: "M10.6 9.4Q12.6 9 12.6 6.6V1.6" }, { f: "#e8802a", d: "M12.05 1.8V0.4Q12.6 -0.1 13.15 0.4V1.8Z" }, { f: "#2a2e33", d: "M9.8 9Q10.6 8.6 11 9.4Q10.6 10.2 9.8 9.8Z" },
        { f: "#3a8ad8", d: "M1.7 5.6Q1.7 4.5 3 4.5H9.6Q10.9 4.5 10.9 5.6V7.6Q10.9 8.9 9.4 8.7Q7 8.2 6.3 8.3Q5.6 8.2 3.2 8.7Q1.7 8.9 1.7 7.6Z" },
        { f: "#a0d4ecf4", d: "M2.4 5.8Q2.4 5.2 3.2 5.2H9.4Q10.2 5.2 10.2 5.8V7.4Q10.2 8 9.4 7.9Q7 7.5 6.3 7.6Q5.6 7.5 3.2 7.9Q2.4 8 2.4 7.4Z" },
        { s: "#d0ffffff", w: 0.3, d: "M3 6.6L3.8 5.6M8.6 6.6L9.4 5.6" }, { s: "#2a5a98", w: 0.2, d: "M1.8 7.8Q6.3 8.6 10.8 7.8" }] }),
    blush: c => ({ top: [{ f: c, o: 0.5, d: ell(2.8, 8.4, 0.9, 0.5) + ell(9.6, 8.4, 0.9, 0.5) }] }),
    // neck
    ascot: c => ({ top: [{ f: c, d: ell(6.4, 11.9, 1.3, 0.9) + "M5.4 12.4L6.4 14.4L7.4 12.4Z" }, { f: "#e8b830", d: ell(6.4, 12.4, 0.3, 0.3) }] }),
    // an island lei: open five-petalled blossoms in c and paler, golden hearts, leaves between, the far end in shade
// five open flowers lying over each other, a leaf between them
    lei: c => ({ top: [{ f: "#4a8a4a", s: "#2a5a30", w: 0.25, d: "M2.6 11.6L1.8 13.4L3.8 12.6ZM5 12.6L5 14.25L6.4 13.4ZM8 12.8L8.5 14.25L9.4 12.8ZM10.6 11.6L12.4 12.8L11.6 10.9Z" }, { f: c, s: darker(c, 0.4), w: 0.28, d: "M3.6 11.35C3.02 10.3 4.98 10.3 4.4 11.35L4.4 11.35C5.22 10.47 5.82 12.34 4.64 12.11L4.64 12.11C5.73 12.62 4.15 13.77 4 12.58L4 12.58C3.85 13.77 2.27 12.62 3.36 12.11L3.36 12.11C2.18 12.34 2.78 10.47 3.6 11.35ZM8.6 11.35C8.02 10.3 9.98 10.3 9.4 11.35L9.4 11.35C10.22 10.47 10.82 12.34 9.64 12.11L9.64 12.11C10.73 12.62 9.15 13.77 9 12.58L9 12.58C8.85 13.77 7.27 12.62 8.36 12.11L8.36 12.11C7.18 12.34 7.78 10.47 8.6 11.35Z" },
        { f: lighter(c, 0.55), s: darker(c, 0.4), w: 0.28, d: "M1.54 10.01C1.02 9.06 2.78 9.06 2.26 10.01L2.26 10.01C3 9.22 3.54 10.89 2.48 10.69L2.48 10.69C3.46 11.15 2.03 12.18 1.9 11.11L1.9 11.11C1.77 12.18 0.34 11.15 1.32 10.69L1.32 10.69C0.26 10.89 0.8 9.22 1.54 10.01ZM6.08 11.92C5.45 10.79 7.55 10.79 6.92 11.92L6.92 11.92C7.8 10.98 8.44 12.97 7.18 12.72L7.18 12.72C8.35 13.26 6.66 14.49 6.5 13.22L6.5 13.22C6.34 14.49 4.65 13.26 5.82 12.72L5.82 12.72C4.56 12.97 5.2 10.98 6.08 11.92ZM10.74 10.01C10.22 9.06 11.98 9.06 11.46 10.01L11.46 10.01C12.2 9.22 12.74 10.89 11.68 10.69L11.68 10.69C12.66 11.15 11.23 12.18 11.1 11.11L11.1 11.11C10.97 12.18 9.54 11.15 10.52 10.69L10.52 10.69C9.46 10.89 10 9.22 10.74 10.01Z" }, { f: "#f2c14e", d: "" + ell(1.9, 10.5, 0.45, 0.45) + ell(4, 11.9, 0.45, 0.45) + ell(6.5, 12.5, 0.45, 0.45) + ell(9, 11.9, 0.45, 0.45) + ell(11.1, 10.5, 0.45, 0.45) }] }),
    pearls: () => ({ top: [{ s: "#a89c88", w: 0.15, d: COLLAR }, { f: "#f6f2ea", s: "#8a7e6c", w: 0.2, d: ell(2.8, 11.15, 0.58, 0.58) + ell(4.15, 11.55, 0.58, 0.58) + ell(5.55, 11.76, 0.58, 0.58) + ell(7.25, 11.76, 0.58, 0.58) + ell(8.65, 11.55, 0.58, 0.58) + ell(10, 11.15, 0.58, 0.58) }, { f: W, d: ell(2.62, 10.97, 0.16, 0.16) + ell(3.97, 11.37, 0.16, 0.16) + ell(5.37, 11.58, 0.16, 0.16) + ell(7.07, 11.58, 0.16, 0.16) + ell(8.47, 11.37, 0.16, 0.16) + ell(9.82, 10.97, 0.16, 0.16) }] }),
// two tags, one behind the other, on a ball chain
    dogtag: () => ({ top: [{ s: "#5a5e66", w: 0.35, d: COLLAR }, { f: "#e4e8ee", s: "#4a4e56", w: 0.2, d: ell(2.4, 10.8, 0.3, 0.3) + ell(3.13, 11.06, 0.3, 0.3) + ell(3.85, 11.28, 0.3, 0.3) + ell(4.58, 11.43, 0.3, 0.3) + ell(5.31, 11.54, 0.3, 0.3) + ell(6.04, 11.59, 0.3, 0.3) + ell(6.76, 11.59, 0.3, 0.3) + ell(7.49, 11.54, 0.3, 0.3) + ell(8.22, 11.43, 0.3, 0.3) + ell(8.95, 11.28, 0.3, 0.3) + ell(9.67, 11.06, 0.3, 0.3) + ell(10.4, 10.8, 0.3, 0.3) }, { f: "#a4aab4", s: "#3e4249", w: 0.28, d: "M7.1 11.6Q7.6 11.1 8.2 11.5L9.5 13.3Q9.8 13.9 9.2 14.2Q8.6 14.5 8.2 14L7 12.3Q6.8 11.9 7.1 11.6Z" },
        { f: "#dfe3ea", s: "#3e4249", w: 0.28, d: "M5.3 12.2Q5.3 11.4 6.1 11.4T6.9 12.2V13.6Q6.9 14.35 6.1 14.35T5.3 13.6Z" }, { f: "#3e4249", d: ell(6.1, 12, 0.22, 0.22) }] }),
// the cunning plan's: one deep starched collar, its edge laid in folds
    ruff: () => ({ top: [{ f: W, s: "#7a7264", w: 0.3, d: "M1.8 10L-0.3 10.55Q-1.13 11.54 0.2 11.6Q-0.22 12.93 1.35 12.54Q1.49 14.06 3.1 13.24Q3.79 14.8 5.25 13.61Q6.4 15.06 7.55 13.61Q9.01 14.8 9.7 13.24Q11.31 14.06 11.45 12.54Q13.02 12.93 12.6 11.6Q13.93 11.54 13 10.52L11 10Q6.4 12 1.8 10Z" }, { f: "#cfc6b4", d: "M1.5 10.2L-0.29 10.69L-0.3 11.16ZM1.95 10.65L0.21 11.79L0.51 12.26ZM2.92 11.03L1.45 12.74L2.03 13.15ZM4.32 11.29L3.3 13.43L4.07 13.74ZM5.97 11.41L5.51 13.77L6.4 13.94ZM7.67 11.37L7.84 13.72L8.73 13.74ZM9.22 11.18L9.99 13.29L10.77 13.15ZM10.43 10.85L11.71 12.53L12.29 12.26ZM11.15 10.43L12.79 11.53L13.1 11.16Z" }, { s: "#a89e8a", w: 0.3, d: "M1.8 10Q6.4 12 11 10" }] }),
    stethoscope: () => ({ top: [{ s: "#3a3a40", w: 0.4, d: "M3 10.4Q2.6 13.6 5 14Q7 14 7 12.8M9.8 10.4Q10.4 12.6 9 13.6" }, { f: "#b8b8c0", s: "#6a6a70", w: 0.15, d: ell(7, 12.4, 0.6, 0.6) }] }),
    camera: () => ({ top: [{ s: "#2a2420", w: 0.35, d: COLLAR }, { f: "#2a2420", d: "M4.4 12H8.6V14.4H4.4Z" }, { f: "#6a8ab0", s: "#b8b8c0", w: 0.2, d: ell(6.5, 13.3, 0.8, 0.8) }, { f: "#e8e8ec", d: "M7.6 12.3H8.3V12.8H7.6Z" }] }),
    whistle: () => ({ top: [{ s: "#a82e2e", w: 0.5, d: COLLAR }, { s: "#d84040", w: 0.3, d: COLLAR }, { f: "#d0d4dc", s: "#5a5e66", w: 0.25, d: "M4.6 12.2H7.3Q8.3 12.2 8.3 13.2Q8.3 14.2 7.3 14.2Q6.5 14.2 6.3 13.6H4.6Z" }, { f: "#3a3a40", d: "M5.8 12.2H6.6V12.7H5.8Z" }, { f: "#5a5e66", d: ell(7.3, 13.2, 0.3, 0.3) }] }),
    locket: c => ({ top: [{ s: "#b08820", w: 0.4, d: COLLAR }, { s: "#e8b830", w: 0.22, d: COLLAR }, { f: c, s: "#e8b830", w: 0.35, d: hp(6.4, 12.4, 0.8) }, { f: W, o: 0.7, d: ell(5.6, 12.2, 0.22, 0.22) }] }),
    hourglass: () => ({ top: [{ s: "#b08820", w: 0.4, d: COLLAR }, { s: "#e8b830", w: 0.22, d: COLLAR }, { f: "#f0e4b8", s: "#8a6a20", w: 0.22, d: "M5.6 12.2H7.2L6.55 13.05L7.2 13.9H5.6L6.25 13.05Z" }, { f: "#c08a28", d: "M5.85 13.85L6.4 13.4L6.95 13.85Z" }, { f: "#e8b830", s: "#8a6a20", w: 0.15, d: "M5.2 11.7H7.6V12.2H5.2ZM5.2 13.85H7.6V14.3H5.2Z" }] }),
// the road warrior's: wide leather, cone studs of two sizes, a buckle
    spikes: c => ({ top: [{ f: darker(c, 0.35), s: "#1c1410", w: 0.3, d: "M1.9 9.7Q6.4 11.7 10.9 9.7L11.3 11.6Q6.4 13.9 1.5 11.6Z" }, { f: "#d4d8e0", s: "#3a3e46", w: 0.28, d: "M1.87 10.46L0.89 11.4L1.01 11.62L2.33 11.34ZM3.2 11.36L2.63 13.03L2.87 13.19L4.2 12.04ZM5.2 12.03L5.44 13.07L5.68 13.11L6.2 12.17ZM7.02 12.17L7.92 13.68L8.21 13.59L8.18 11.83ZM8.82 11.82L9.88 12.5L10.07 12.34L9.58 11.18Z" },
        { s: "#d8b04a", w: 0.5, d: "M9.9 10.2L11 9.9L11.2 11.1L10.2 11.5Z" }, { s: darker(c, 0.1), w: 0.3, d: "M2.2 10.3Q6.2 12 9.6 10.7" }] }),
// the floor show's: a rope of soft feathers of uneven length, one end thrown over the back
    boa: c => ({ body: [{ f: c, s: darker(c, 0.35), w: 0.3, uv: true, d: "M0.04 4.73C0.21 5.01 0.68 4.74 0.52 4.45L0.52 4.45C0.8 4.98 1.35 4.73 1.13 4.17L1.13 4.17C1.37 4.78 1.83 4.63 1.64 3.99L1.64 3.99C1.78 4.46 2.33 4.34 2.26 3.86L2.26 3.86C2.36 4.48 2.89 4.43 2.87 3.8L2.87 3.8C2.89 4.32 3.22 4.32 3.24 3.8L3.24 3.8C3.23 4.03 3.57 4.06 3.6 3.83L3.6 3.83C3.51 4.55 4.11 4.67 4.31 3.97L4.31 3.97C4.14 4.56 4.56 4.7 4.77 4.12L4.77 4.12C4.66 4.43 5.1 4.62 5.24 4.32L5.24 4.32C4.9 5.04 5.63 5.44 6.05 4.77L6.05 4.77C5.68 5.36 6.22 5.74 6.64 5.18L6.64 5.18C6.28 5.66 7.03 6.29 7.43 5.83L8.57 4.57C9 4.09 8.18 3.41 7.79 3.92L7.79 3.92C8.13 3.47 7.58 3.07 7.26 3.53L7.26 3.53C7.55 3.12 6.71 2.6 6.47 3.04L6.47 3.04C6.83 2.39 5.8 1.9 5.53 2.59L5.53 2.59C5.8 1.92 4.96 1.64 4.77 2.34L4.77 2.34C4.91 1.81 3.95 1.61 3.87 2.15L3.87 2.15C3.96 1.5 3.01 1.44 3.01 2.09L3.01 2.09C3.01 1.57 2.46 1.59 2.5 2.11L2.5 2.11C2.46 1.56 1.47 1.71 1.59 2.25L1.59 2.25C1.46 1.65 0.59 1.9 0.79 2.48L0.79 2.48C0.58 1.89 -0.1 2.16 0.16 2.74L0.16 2.74C0.06 2.52 -0.42 2.76 -0.31 2.97L-0.31 2.97C-0.51 2.59 -1.07 2.91 -0.84 3.27Z" }, { s: darker(c, 0.25), w: 0.35, uv: true, d: "M0.3 3.61Q0.15 3.14 0.75 2.83M1.7 3.1Q1.85 3.57 2.15 3.89M3.1 2.94Q2.95 2.54 3.55 2.27M4.5 3.14Q4.65 3.5 4.95 3.74M5.9 3.7Q5.75 3.4 6.35 3.2M7.3 4.61Q7.45 5.05 7.75 5.34" }],
        top: [{ f: c, s: darker(c, 0.35), w: 0.3, d: "M0.96 11.91C0.85 12.17 1.45 12.42 1.56 12.16L1.56 12.16C1.27 12.89 2.35 13.26 2.58 12.51L2.58 12.51C2.41 13.08 2.98 13.24 3.13 12.67L3.13 12.67C3 13.15 3.92 13.36 4.02 12.87L4.02 12.87C3.94 13.26 4.48 13.35 4.54 12.96L4.54 12.96C4.45 13.6 5.1 13.68 5.16 13.04L5.16 13.04C5.1 13.66 6.22 13.72 6.23 13.1L6.23 13.1C6.22 13.55 6.84 13.54 6.83 13.09L6.83 13.09C6.86 13.91 7.76 13.85 7.68 13.03L7.68 13.03C7.72 13.42 8.49 13.32 8.43 12.94L8.43 12.94C8.52 13.49 9.29 13.34 9.17 12.79L9.17 12.79C9.33 13.53 10.13 13.32 9.93 12.6L9.93 12.6C10 12.86 10.6 12.67 10.51 12.42L10.51 12.42C10.74 13.11 11.74 12.74 11.46 12.07L11.46 12.07C11.64 12.5 12.03 12.34 11.84 11.91L10.96 9.89C10.85 9.63 10.33 9.84 10.44 10.11L10.44 10.11C10.3 9.76 9.91 9.91 10.03 10.26L10.03 10.26C9.81 9.64 9.31 9.81 9.5 10.43L9.5 10.43C9.39 10.09 8.81 10.24 8.9 10.6L8.9 10.6C8.72 9.86 7.95 10.02 8.07 10.76L8.07 10.76C7.95 10.07 7.41 10.14 7.49 10.84L7.49 10.84C7.46 10.61 7.02 10.65 7.04 10.88L7.04 10.88C7.01 10.41 6.51 10.43 6.52 10.9L6.52 10.9C6.51 9.93 5.72 9.9 5.65 10.87L5.65 10.87C5.66 10.66 5.25 10.62 5.22 10.83L5.22 10.83C5.29 10.2 4.64 10.11 4.53 10.73L4.53 10.73C4.65 10.04 4.11 9.92 3.95 10.61L3.95 10.61C4.06 10.15 3.37 9.96 3.23 10.41L3.23 10.41C3.38 9.92 2.84 9.74 2.66 10.22L2.66 10.22C2.97 9.37 2.2 9.06 1.84 9.89Z" }, { s: darker(c, 0.25), w: 0.35, d: "M2.11 11.39Q1.96 11.02 2.56 10.78M3.54 11.84Q3.69 12.17 3.99 12.39M4.97 12.11Q4.82 11.67 5.42 11.38M6.4 12.2Q6.55 12.52 6.85 12.73M7.83 12.11Q7.68 11.7 8.28 11.42M9.26 11.84Q9.41 12.22 9.71 12.47M10.69 11.39Q10.54 11.08 11.14 10.87" }, { s: lighter(c, 0.35), w: 0.35, d: "M2.23 11.04Q2.08 10.57 2.68 10.26M3.9 11.52Q4.05 12 4.35 12.31M5.57 11.77Q5.42 11.37 6.02 11.1M7.23 11.77Q7.38 12.12 7.68 12.36M8.9 11.52Q8.75 11.22 9.35 11.02M10.57 11.04Q10.72 11.48 11.02 11.77" }] }),
    // back
    backpack: c => ({ body: [{ f: c, d: "M15 3.6Q15 2.8 16 2.8H20Q21 2.8 21 3.8V8.4H15Z" }, { f: darker(c, 0.25), d: "M15 3.6Q15 2.8 16 2.8H20Q21 2.8 21 3.8V5.2H15Z" }, { s: darker(c, 0.35), w: 0.5, d: "M15.6 8.4Q14.4 10 15.4 12" }, { f: "#e8b830", d: "M17.6 4.8H18.4V5.6H17.6Z" }] }),
    // a jetpack on the back: twin rocket tanks, lit on top and shadowed under, red nose cones forward, a strap, the nozzles aft and their flame
    jetpack: () => ({ body: [{ f: "#f8a040", o: 0.9, d: "M23.4 4.3Q26.6 4.7 27.8 5.7Q26.6 6.7 23.4 7.1Q24.4 5.7 23.4 4.3Z" }, { f: "#fbe27a", d: "M23.4 4.9Q25.2 5.3 25.9 5.7Q25.2 6.1 23.4 6.5Z" },
        { f: "#4a4f57", d: "M21.8 4L23.6 3.6V7.8L21.8 7.4Z" }, { f: "#c4c9d1", d: "M14.6 3.8H22V5.7H14.6Q13.6 5.7 13.6 4.75Q13.6 3.8 14.6 3.8ZM14.6 5.7H22V7.6H14.6Q13.6 7.6 13.6 6.65Q13.6 5.7 14.6 5.7Z" },
        { f: "#8a9099", d: "M14 5.1H22V5.7H14ZM14 7H22V7.6H14.6Z" }, { f: "#eef1f5", d: "M15.2 4.1H21.6V4.45H15.2ZM15.2 6H21.6V6.35H15.2Z" },
        { f: "#d64541", d: "M13.6 4.75Q13.6 3.8 14.6 3.8H15.2V5.7H14.6Q13.6 5.7 13.6 4.75ZM13.6 6.65Q13.6 5.7 14.6 5.7H15.2V7.6H14.6Q13.6 7.6 13.6 6.65Z" },
        { s: "#4a4f57", w: 0.35, d: "M18.4 3.8V7.6M15.8 7.6Q15 9.4 15.6 11" }] }),
    turtleshell: () => ({ body: [{ f: "#4a8a3a", s: "#2a5a20", w: 0.3, d: "M12 7.2Q13 1.6 19 1.8Q25.4 2.4 26.6 9Q19 6.4 12 7.2Z" }, { s: "#2a5a20", w: 0.3, d: "M15 6.6L16.4 3.4H20.2L22.6 5L24 7.6M18.4 6.4V3.4M16.4 3.4L15.4 2.6M20.2 3.4L20.8 2.2M22.6 5L24.6 4.6" }] }),
    snailshell: c => ({ body: [{ f: c, d: ell(19, 4.2, 3.6, 3.4) }, { s: darker(c, 0.3), w: 0.4, d: "M19.4 4.4Q20.4 4 20.2 5.2Q19.6 6.6 18 6Q16.4 5 17.4 3.2Q18.8 1.6 21 2.4Q22.8 3.6 22.2 5.8" }] }),
    fairywings: c => ({ back: [{ f: c, o: 0.55, d: "M16.4 7Q12.6 0.4 15.6 -0.6Q18.4 0 17.6 6.6ZM17.6 7Q20.4 2 22.4 2.6Q23.4 4.4 18.4 7.4Z" }, { s: W, w: 0.15, o: 0.8, d: "M16.8 6.6L15.6 0.6M18 7L21.8 3" }] }),
    dragonwings: c => ({ back: [{ f: c, d: "M16 7.4Q15 3 16.6 0Q17.8 1.4 19 1.2Q19.2 2.6 20.8 2.6Q20.8 4 22.6 4.4Q21.4 6 23.6 7.2Q20 7.4 17.4 8.2Z" }, { s: darker(c, 0.35), w: 0.3, d: "M16.4 7.4L16.6 0M16.8 7.4L19 1.2M17 7.6L20.8 2.6M17.2 7.8L22.6 4.4" }] }),
    // butterfly wings: the far pair behind in shade, the near forewing and hindwing edged in black with veins and white spots
    butterflywings: c => ({ back: [{ f: darker(c, 0.3), d: "M17.2 7Q16.4 1.4 19.6 0.2Q21.4 0 21 2.2Q20.4 5 17.6 7.2Z" },
        { f: c, s: "#2a2420", w: 0.3, d: "M16.6 7.2Q13.6 2.4 14.8 0.2Q16 -1 18.6 0.6Q20 2.2 17.6 7.2Z" }, { f: lighter(c, 0.15), s: "#2a2420", w: 0.3, d: "M17 7.4Q19.6 5 21.4 6Q22.4 7.2 21 8.4Q19 9 17.2 7.8Z" },
        { f: "#2a2420", d: "M14.8 0.2Q16 -1 18.6 0.6Q19.4 1.4 19 2.8Q18.2 1.2 16.4 0.6Q15.4 0.4 14.8 0.2Z" }, { s: darker(c, 0.45), w: 0.18, d: "M16.8 7L15.4 1.4M17 7L17.4 1.2M17.4 7.5L20.6 6.6M17.4 7.6L20.4 8" },
        { f: W, d: ell(16.2, 0.5, 0.3, 0.25) + ell(17.6, 0.8, 0.28, 0.24) + ell(21, 7.2, 0.3, 0.3) }] }),
    beewings: () => ({ back: [{ f: "#80dff0ff", s: "#a0c0d8", w: 0.2, d: ell(16.4, 3.4, 1.4, 2.6) + ell(19, 4, 1.4, 2.2) }] }),
    mechwings: () => ({ back: [{ f: "#8a929c", s: "#4a5058", w: 0.25, d: "M16.4 7.4L15.2 1.6L16.4 1L18 6.8ZM17 7.4L18.6 1.8L19.8 2.2L18.4 7.6ZM17.6 7.6L21.6 3.6L22.4 4.6L18.6 8Z" }, { f: "#5ad0f0", d: ell(15.8, 1.3, 0.4, 0.4) + ell(19.2, 2, 0.4, 0.4) + ell(22, 4.1, 0.4, 0.4) }] }),
    phoenixwings: () => ({ back: [{ f: "#e8602a", d: FEATHER }, { f: "#f8c040", d: "M16.4 7.4C15.4 5 16.2 3 18.2 2.4C18.6 3.6 19.6 4 20.6 3.8C20.4 5 21.2 5.8 22 6C20.4 7 18.6 7.6 16.8 7.8Z" }] }),
    broom: () => ({ body: [{ s: "#8a6a40", w: 0.6, low: true, d: "M18 6M18 3.2M20 2.83M10.4 4.6L22.4 2.4" }, { f: "#d8b060", low: true, d: "M18 6M18 3.2M20 2.83M22.2 1.8L25.8 0.6L26.4 3.8L22.6 3.2Z" }, { s: "#a07838", w: 0.2, low: true, d: "M18 6M18 3.2M20 2.83M23 2.2L26 1.6M23.2 2.8L26.2 3" }] }),
    // a hero's cape from the shoulders, flying back past the rump, an emblem clasp at the throat
    herocape: c => ({ body: [{ f: c, uv: true, d: "M0.4 -0.3Q8 -0.9 15 -0.5Q18.6 0.1 21 1.2Q19.8 4 18.4 6Q15.2 5 12.2 6.2Q8.8 5.4 5.8 6.6Q3 6 1.6 5.4Q0.9 2.6 0.4 -0.3Z" },
            { s: darker(c, 0.3), w: 0.35, uv: true, d: "M6 0.4Q7.4 3.4 5.8 6.4M12 0Q13.4 3 12.2 6M17 0.2Q18.2 2.6 18.2 5.6" }],
        top: [{ s: darker(c, 0.3), w: 0.5, d: "M2.4 11.4Q6.5 13.6 10.6 11.4" }, { f: "#f2c14e", d: "M6.5 11.9L7.6 12.9L6.5 13.9L5.4 12.9Z" }] }),
    // a long ranger's cloak from the shoulders to below the belly, its hood up round the back of the head, a leaf clasp
    cloak: c => ({ body: [{ f: c, uv: true, d: "M0.3 -0.3Q8 -0.7 14.8 -0.1Q15.4 5 15.8 10.5Q12 11 8 10.4Q4 11 1.2 10.4Q0.6 5 0.3 -0.3Z" },
            { s: darker(c, 0.2), w: 0.35, uv: true, d: "M5 0.4Q5.6 5 5.2 10.4M10.4 0.2Q11 5 10.8 10.4" }],
        behind: [{ f: darker(c, 0.4), d: HOOD + "L6.5 9Z" }], // the hood's inside, seen under the jaw
        top: [{ f: c, d: HOOD + HOODRIM + "Z" }, { s: darker(c, 0.25), w: 0.25, d: "M7.4 1.8Q11.6 2.6 12.3 7.4" }, { s: darker(c, 0.45), w: 0.35, d: "M9.4 13.4" + HOODRIM },
            { s: darker(c, 0.3), w: 0.3, d: "M10.2 12.9Q11.4 13.4 12.3 12.7M10.8 13.9Q11.6 13.9 12.2 13.5" },
            { f: "#6a9a4a", s: "#d8c070", w: 0.15, d: "M5.5 12.5Q6.5 11.5 7.5 12.5Q6.5 13.4 5.5 12.5Z" }] }),
    // a leather quiver slung across the back, shaded on the far side, two straps round it, a lit edge; three arrows fletched red, cream and green
    quiver: () => ({ body: [{ s: "#5a3a20", w: 0.4, d: "M17.91 3.26L11.6 9.2" }, { s: "#c8a060", w: 0.22, d: "M17.71 2.49L16.84 -0.18M17.09 2.69L16.07 -0.45M16.52 2.87L15.71 0.4" },
        { f: "#8a5a34", s: "#4a2e18", w: 0.18, d: "M17.73 8.16Q17.98 8.76 18.98 8.44Q19.98 8.11 19.82 7.48L18.13 2.14L15.94 2.86Z" }, { f: "#6a4226", d: "M19.82 7.48Q19.98 8.11 19.17 8.38L17.46 2.36L18.13 2.14Z" },
        { s: "#c08a5a", w: 0.18, d: "M17.75 7.1L16.58 3.7" }, { s: "#3a2414", w: 0.3, d: "M17.51 7.5L19.6 6.81M16.16 3.52L18.34 2.81" }, { s: "#c8a050", w: 0.35, d: "M15.84 2.89L18.22 2.11" },
        { s: "#c0392b", w: 0.55, d: "M16.92 0.22L16.76 -0.41" }, { s: "#f2efe8", w: 0.55, d: "M16.14 -0.05L15.99 -0.69" }, { s: "#3a8a4a", w: 0.55, d: "M15.79 0.8L15.64 0.17" }] }),
    // a hero's sword in a blue sheath across the back, held by a strap: a violet grip and a wide steel guard over the shoulder, a steel tip past the rump
    bladeback: () => ({ body: [{ s: "#3a2414", w: 1.3, uv: true, d: "M11.6 -0.3L7.9 10.4" }, { s: "#8a5a34", w: 0.8, uv: true, d: "M11.6 -0.3L7.9 10.4" },
        { f: "#d8b04a", s: "#5a4018", w: 0.25, uv: true, d: "M9.1 3.6L11 4.3L10.4 5.9L8.5 5.2Z" },
        { s: "#1c2448", w: 2, low: true, d: "M12 7.5M17.2 5M18.2 5.69M14.2 3.0L22.7 8.9" }, { s: "#4a5aa8", w: 1.3, low: true, d: "M12 7.5M17.2 5M18.2 5.69M14.2 3.0L22.7 8.9" }, { s: "#8a9ae0", w: 0.35, low: true, d: "M12 7.5M17.2 5M18.2 5.69M14.9 3.1L21.8 8.0" }, { s: "#c8d0d8", w: 1.5, low: true, d: "M12 7.5M17.2 5M18.2 5.69M21.9 8.35L23.0 9.1" },
        { s: "#2a1a40", w: 1.5, low: true, d: "M12 7.5M17.2 5M18.2 5.69M13.8 2.7L10.9 0.7" }, { s: "#7a52a8", w: 0.9, low: true, d: "M12 7.5M17.2 5M18.2 5.69M13.8 2.7L10.9 0.7" }, { s: "#5a626c", w: 1.4, low: true, d: "M12 7.5M17.2 5M18.2 5.69M15.3 0.9L12.8 4.4" }, { s: "#c8d0d8", w: 0.8, low: true, d: "M12 7.5M17.2 5M18.2 5.69M15.3 0.9L12.8 4.4" }, { f: "#c8d0d8", s: "#5a626c", w: 0.3, low: true, d: "M12 7.5M17.2 5M18.2 5.69M9.55 0.3Q9.55 -0.55 10.4 -0.55Q11.25 -0.55 11.25 0.3Q11.25 1.15 10.4 1.15Q9.55 1.15 9.55 0.3Z" }] }),
    // a knight's heater shield on its back, all original: a gold rim round a night-blue field strewn with small gold stars, shaded on the far side
// round, two rings about a blank middle, slung on the back
    starshield: (_, SL = "M12 7.5M17.2 5M18.2 5.69") => ({ body: [{ f: "#b8302c", s: "#4a1410", w: 0.35, low: true, d: SL + ell(17.6, 5.5, 4.5, 4.5) }, { f: "#eef0f4", low: true, d: SL + ell(17.6, 5.5, 3.4, 3.4) }, { f: "#b8302c", low: true, d: SL + ell(17.6, 5.5, 2.5, 2.5) }, { f: "#2c4a8c", s: "#142448", w: 0.25, low: true, d: SL + ell(17.6, 5.5, 1.55, 1.55) },
        { s: "#ffffff", o: 0.55, w: 0.5, low: true, d: SL + "M14.3 3.7Q15.2 2.1 17 1.7" }] }),
    // a spook-catcher pack: a dark frame and box, a ribbed panel, two lamps, a ring cyclotron at the bottom, and its hose down to the wand
    protonpack: () => ({ body: [{ s: "#2a2e33", w: 0.55, d: "M14.6 7.2Q12.4 8 12.2 11" }, 
        { f: "#4a5058", d: "M14.6 4Q14.6 3.2 15.4 3.2H20.2Q21 3.2 21 4V9.4H14.6Z" }, { f: "#343940", d: "M19.4 3.2H20.2Q21 3.2 21 4V9.4H19.4Z" }, { f: "#6a727c", d: "M15.2 3.8H18.8V5.8H15.2Z" },
        { s: "#2a2e33", w: 0.3, d: "M15.6 4.8H18.4" }, { f: "#8a929c", s: "#2a2e33", w: 0.2, d: ell(18.4, 7.7, 1.3, 1.3) }, { f: "#d84040", d: ell(18.4, 7.7, 0.5, 0.5) },
        { f: "#5ad05a", d: ell(15.6, 6.8, 0.35, 0.35) }, { f: "#f2c14e", d: ell(16.6, 6.8, 0.35, 0.35) }, { f: "#b8bcc4", d: "M14 2.8H15V9.8H14Z" }] }),
    // a bard's lute slung on the back: a pear-shaped bowl lit along the top and shaded below, a rose sound-hole, a bridge, the neck with its bent-back pegbox
    lute: () => ({ body: [{ s: "#6a4420", w: 0.35, d: "M21.71 7.25Q15.6 9.4 11.6 9.4" }, { f: "#4a2e14", s: "#2a1a0c", w: 0.12, d: "M17.6 5.62L13.32 3.24L13.61 2.67L18.02 4.82Z" }, { f: "#3a2410", d: "M13.38 3.34L12.25 2.26L12.75 1.73L13.73 2.66Z" },
        { s: "#f2e2b8", w: 0.2, d: "M13.11 2.99L12.9 3.39M12.73 2.63L12.53 3.03" },
        { f: "#e2b070", s: "#4a2e14", w: 0.22, d: "M17.36 5.66C17.77 7.45 18.77 8.99 20.11 9.24C21.54 9.31 23.3 5.94 22.42 4.81C21.46 3.85 19.62 3.91 17.91 4.59Z" },
        { f: "#b07838", d: "M17.36 5.66C17.77 7.45 18.77 8.99 20.11 9.24C21.54 9.31 22.79 6.91 22.32 5.88C21.3 7.6 18.76 7.07 17.59 5.21Z" }, { s: "#f8dca0", w: 0.22, d: "M18.85 4.52C20.2 4.32 21.62 4.61 22.15 5.34" },
        { f: "#2a1a0c", s: "#8a5a28", w: 0.15, d: ell(19.14, 5.91, 0.62, 0.56) }, { s: "#3a2414", w: 0.3, d: "M20.59 7.46L21.24 6.22" }, { s: "#f6efe4", w: 0.09, d: "M21.24 7.29L13.41 3.06M21.47 6.85L13.52 2.85" }] }),
    balloons: () => ({ body: [{ s: "#6a5a4a", w: 0.15, d: "M18 5.8L14.6 -1.6M18 5.8L17.6 -2.6M18 5.8L20.6 -1.8M18 5.8L16.2 -0.4M18 5.8L19.4 -0.2" }, { f: "#d84040", d: ell(14.6, -2.6, 1.1, 1.3) }, { f: "#f2c14e", d: ell(17.6, -3.6, 1.1, 1.3) }, { f: "#4b84b6", d: ell(20.6, -2.8, 1.1, 1.3) },
        { f: "#5ab06a", d: ell(16.2, -1.2, 1, 1.2) }, { f: "#e88aa4", d: ell(19.4, -1, 1, 1.2) }] }),
    scuba: () => ({ body: [{ s: "#2a2420", w: 0.35, d: "M13.4 4.4Q11 4.6 10.6 7.6" }, { f: "#f2c14e", s: "#a07818", w: 0.2, d: "M14.4 3.4Q14.4 2.4 15.4 2.4H21Q22 2.4 22 3.4V5.2Q22 6.2 21 6.2H15.4Q14.4 6.2 14.4 5.2Z" }, { f: "#8a929c", d: "M13.4 3.6H14.4V5H13.4Z" }] }),
    bindle: () => ({ body: [{ s: "#8a6a40", w: 0.45, low: true, d: "M18 6M16.2 5.5M18.2 3.94M11 9.6L21 1.8" }, { f: "#c0392b", low: true, d: "M18 6M16.2 5.5M18.2 3.94" + ell(21.4, 1.8, 1.6, 1.3) }, { f: W, low: true, d: "M18 6M16.2 5.5M18.2 3.94" + ell(21, 1.4, 0.25, 0.25) + ell(21.9, 2.2, 0.25, 0.25) + ell(20.6, 2.4, 0.25, 0.25) }] }),
    hoverboard: () => ({ body: [{ f: "#e85a9a", low: true, d: "M18 6M18.5 4.4M20.5 4.4M12.4 4.4Q12.4 3.4 13.6 3.4H23.4Q24.6 3.4 24.6 4.4Q24.6 5.4 23.4 5.4H13.6Q12.4 5.4 12.4 4.4Z" }, { f: "#5ad0f0", low: true, d: "M18 6M18.5 4.4M20.5 4.4M14 4.1H23V4.7H14Z" }] }),
    // paw, held out front
    // an elder twig wand: a knotted brown twig raised up, a small star of light at its tip
// the elder twig: knots along the wood, a grip of bone at its thick end
    wand: () => ({ top: [{ f: "#9a6c42", s: "#2e1c10", w: 0.28, d: "M3.75 13.44Q3.69 12.84 3.82 12.17Q3.94 11.5 4.03 11.26Q4.12 11.02 4.05 10.81Q3.97 10.61 4.13 10.38Q4.28 10.15 4.38 9.76Q4.49 9.38 4.44 9.17Q4.4 8.97 4.55 8.79Q4.71 8.61 5.02 7.64Q5.33 6.68 5.3 6.5Q5.28 6.32 5.43 6.16Q5.58 6.01 6.06 4.9L6.53 3.79L6.67 3.81Q5.98 6.06 6.02 6.24Q6.07 6.42 5.94 6.58Q5.8 6.74 5.57 7.72Q5.34 8.69 5.4 8.9Q5.47 9.11 5.33 9.29Q5.2 9.47 5.14 9.86Q5.08 10.25 5.14 10.51Q5.2 10.77 5.06 10.95Q4.91 11.13 4.92 11.38Q4.93 11.62 4.88 12.31Q4.83 12.99 4.74 13.28L4.65 13.56Z" }, { f: "#e8dcc0", s: "#6a5a3c", w: 0.2, d: "M3.75 13.45L3.95 11.7L4.85 11.8L4.7 13.55Z" }, { s: "#c89a68", w: 0.22, d: "M4.5 11.2Q4.9 8.4 5.9 5.6" }] }),
    lasersword: c => ({ top: [{ s: c, w: 2, o: 0.35, d: "M5.05 9.6L6.7 1.4" }, { s: c, w: 1.1, d: "M5.05 9.6L6.7 1.4" }, { s: lighter(c, 0.7), w: 0.45, d: "M5.05 9.6L6.6 1.9" },
        { s: "#8a8a92", w: 1, d: "M4.3 13.4L4.95 10.2" }, { s: "#4a4a52", w: 0.3, d: "M4.05 12.4L4.85 12.55M4.25 11.5L5.05 11.65M4.45 10.6L5.2 10.75" }, { s: "#5a5a62", w: 0.55, d: "M4.1 9.9L6 10.3" },
        { f: "#3a3a42", d: ell(4.25, 13.6, 0.55, 0.45) }] }),
    mercblade: () => ({ top: [{ f: "#b8c0c8", s: "#6a7078", w: 0.2, d: "M3.2 11.75L-3.6 13.3L-4.5 13.8L3.3 12.75Z" }, { f: "#6a7078", d: ell(-0.6, 13.05, 0.28, 0.28) + ell(1, 12.7, 0.28, 0.28) }, { f: "#5a4a3a", d: "M3.2 11.1L3.8 11L4.1 13.3L3.5 13.4Z" }, { s: "#3a2a20", w: 0.6, d: "M4 12.2L5.6 11.9" }] }), // its tip down on the floor ahead
    keysword: c => ({ top: [{ s: "#9aa0ac", w: 0.6, d: "M3.8 11.6L-0.6 5.2" }, { f: "#9aa0ac", d: "M-0.8 5.4L-1.8 6.6L-1.2 7.2L-0.6 6.4L-0.2 6.8L0.2 6.2Z" }, { s: c, w: 0.5, d: ell(4.2, 12.2, 0.9, 0.9) }] }),
    // the grey pilgrim's staff: a knotted wooden shaft standing upright from the paw beside the head (leaning back, clear
    // of the face), its crooked top holding a small light; no glow round the cat
    staff: () => ({ top: [{ s: "#2e241c", w: 1.35, d: "M4.2 14L5.6 2L6.6 -6.2Q6.8 -7.6 5.8 -7.8" }, { s: "#7c6450", w: 0.85, d: "M4.2 14L5.6 2L6.6 -6.2Q6.8 -7.6 5.8 -7.8" }, { s: "#a89078", w: 0.22, d: "M4.55 12.6L5.7 2.6M5.85 1.2L6.6 -5.4" },
        { f: "#5a4636", d: ell(5.3, 4.6, 0.6, 0.5) + ell(5.9, -1.4, 0.55, 0.5) }, { f: "#f4f6ff", o: 0.5, d: ell(5.9, -7, 1, 1) }, { f: "#ffffff", d: ell(5.9, -7, 0.45, 0.45) }] }),
    // a thunder hammer laid on the floor ahead of the paw: its heavy dark steel head standing on one face, the wrapped handle level back to the paw
    hammer: () => ({ top: [{ s: "#3a2a1a", w: 1.15, d: "M-0.8 12.1L5.4 12.1" }, { s: "#7a5a3a", w: 0.75, d: "M-0.8 12.1L5.4 12.1" }, { s: "#4a3420", w: 0.3, d: "M2.6 11.7V12.5M3.5 11.7V12.5M4.4 11.7V12.5" },
        { f: "#7a808a", s: "#3a3e46", w: 0.3, d: "M-3.6 10.2H-0.8V13.6H-3.6Z" }, { f: "#5a6068", d: "M-1.4 10.2H-0.8V13.6H-1.4Z" }, { s: "#b8c0c8", w: 0.25, d: "M-3 10.7V13.1" },
        { f: "#3a3e46", d: "M-3.85 9.75H-0.55V10.4H-3.85Z" + "M-3.85 13.4H-0.55V14H-3.85Z" }] }),
    trident: () => ({ top: [{ s: "#d8a830", w: 0.45, d: "M4.6 13L0.6 5.4M-0.6 6.2L1.8 4.6M-0.6 6.2L-1.8 4.6M0.6 5.4L-0.6 3.8M1.8 4.6L0.6 3" }] }),
    spyglass: () => ({ top: [{ s: "#b08030", w: 1.2, d: "M4.6 12.4L2.6 10.4" }, { s: "#d8a830", w: 0.9, d: "M2.6 10.4L0.2 8.2" }, { f: "#a8d0e8", d: ell(0.2, 8.2, 0.45, 0.45) }] }),
// the celestial brush: a thick ink brush, its wet tip curled, a cord at the end
    brush: c => ({ top: [{ s: "#3a2414", w: 1.15, d: "M4.6 12.8L1.9 8.6" }, { s: "#b8824a", w: 0.75, d: "M4.6 12.8L1.9 8.6" }, { s: c, w: 0.4, d: "M4.7 12.5Q5.9 11.7 6.3 12.9M4.7 12.5Q5.6 12.3 5.6 13.1" }, { f: "#d8b04a", s: "#5a4018", w: 0.25, d: "M1.1 8.9L2.5 8L2 7.2L0.6 8.1Z" },
        { f: "#f2ecde", s: "#4a4038", w: 0.28, d: "M0.6 8.1L2 7.2Q2 5.4 0.6 4.5Q-1.2 5.6 0.6 8.1Z" }, { f: "#1c1a20", d: "M-0.1 6.3Q1 5.9 1.9 6.1Q1.9 4.4 -0.6 3.4Q0 4.3 -0.3 5.1Q-0.3 5.8 -0.1 6.3Z" }] }),
    teacup: c => ({ top: [{ s: "#80ffffff", w: 0.3, d: "M2.6 9.6Q3 8.8 2.6 8M3.6 9.6Q4 8.8 3.6 8" }, { s: c, w: 0.35, d: "M1.7 10.9Q0.8 11.2 1.8 12" }, { f: c, d: "M1.6 10.4H4.6L4.2 12.4Q3.1 13 2 12.4Z" }, { f: "#a0603a", d: ell(3.1, 10.45, 1.5, 0.3) }] }),
    // a mochi mallet laid on the floor ahead of the paw: its big wooden barrel head standing on one face with two dark bands, the pale handle level back to the paw
    mallet: () => ({ top: [{ s: "#4a3018", w: 1.05, d: "M-0.6 12.1L5.4 12.1" }, { s: "#d8b080", w: 0.6, d: "M-0.6 12.1L5.4 12.1" }, { f: "#b07c48", s: "#4a3018", w: 0.45, d: "M-3.8 10.2Q-2.2 9.7 -0.6 10.2V13.2Q-2.2 13.7 -3.8 13.2Z" },
        { s: "#6a4a28", w: 0.4, d: "M-3.8 11Q-2.2 10.5 -0.6 11M-3.8 12.5Q-2.2 12 -0.6 12.5" }, { s: "#c89a68", w: 0.25, d: "M-3.3 10.4V13.1" }] }),
    bubblewand: c => ({ top: [{ s: c, w: 0.4, d: "M4.4 12.4L1.4 8.6" }, { s: c, w: 0.35, d: ell(0.8, 7.8, 1, 1) }, { s: "#a0d8f0", w: 0.25, d: ell(-1.4, 5.8, 0.7, 0.7) + ell(0.4, 4.4, 0.45, 0.45) }] }),
    // a pair of drumsticks held out ahead of the paw, pale wood, bead tips: one raised, one down on the floor
    drumsticks: () => ({ top: [{ s: "#5a3a1c", w: 0.95, d: "M5 12.2L-1.4 10.6M5 12.8L-1.2 13.3" }, { s: "#d8a868", w: 0.55, d: "M5 12.2L-1.4 10.6M5 12.8L-1.2 13.3" }, { f: "#e8d0a8", s: "#a87a42", w: 0.15, d: ell(-1.65, 10.55, 0.5, 0.5) + ell(-1.45, 13.3, 0.5, 0.5) }] }),
    mic: () => ({ top: [{ s: "#7a7470", w: 1.4, d: "M4.4 13.2L5.1 8.8" }, { s: "#2a2420", w: 1, d: "M4.4 13.2L5.1 8.8" }, { s: "#5a5450", w: 0.3, d: "M4.7 10.6L5.2 10.7" }, { f: "#b8b8c0", s: "#5a5a62", w: 0.3, d: ell(5.35, 7.4, 1.45, 1.45) },
        { s: "#7a7a82", w: 0.2, d: "M4.1 6.9Q5.35 6.5 6.6 6.9M3.95 7.6Q5.35 7.2 6.75 7.6M4.2 8.3Q5.35 7.95 6.5 8.3M5.35 6V8.8" }] }),
    torch: () => ({ top: [{ s: "#7a5a3a", w: 0.6, d: "M4.4 12.6L2 9.6" }, { f: "#f8a040", d: "M2 9.6Q0 9 0.8 6.4Q1.2 7.6 1.8 7.2Q1.6 6 2.4 5.6Q2.6 7 3.4 7.6Q3.6 9 2 9.6Z" }, { f: "#f8e060", d: ell(2, 8.6, 0.5, 0.7) }] }),
    umbrella: c => ({ top: [{ s: "#3a2a20", w: 0.35, d: "M1.4 3.4L3.6 12.6Q3.8 13.6 4.6 13.2" }, { f: c, d: "M-2.2 4.2Q1.4 -1.2 5 3Q4 2.4 3.2 3.4Q2.4 2.6 1.4 3.6Q0.4 2.8 -0.6 3.8Q-1.4 3.4 -2.2 4.2Z" }] }),
    balloon: c => ({ top: [{ s: "#6a5a4a", w: 0.2, d: "M4 12.2Q2.6 9 1.2 6.2" }, { f: c, d: ell(0.8, 3.8, 1.9, 2.4) + "M1.2 6L0.8 6.6L1.6 6.6Z" }, { f: "#60ffffff", d: ell(0.2, 3, 0.45, 0.7) }] }),
    portalgun: () => ({ top: [{ f: "#e8e8ec", s: "#8a8a90", w: 0.2, d: "M5 12.8L1.4 10.4L2.2 9.2L5.6 11.6Z" }, { f: "#5ad05a", d: ell(1.4, 9.6, 0.9, 0.9) }, { f: "#c8ffc0", d: ell(1.4, 9.6, 0.4, 0.4) }] }),
    // a gold gauntlet on the paw: a flared cuff up the leg, the plated paw shadowed underneath, jointed toes, a stone on each knuckle, the cuff and the back
// fingers apart, five stones along the knuckles and one on the back of the hand
    gauntlet: () => ({ top: [{ f: "#d09a2c", s: "#5a3c0c", w: 0.3, d: "M2.85 12.41L2.77 11.04Q2.09 10.82 2.16 10.13Q2.62 9.83 3.15 10.28V8.92Q3.53 8.46 3.83 8.92L3.91 9.9L4.06 8.54Q4.44 8.08 4.75 8.54V9.9L5.05 8.76Q5.43 8.46 5.66 8.92L5.51 11.04L5.35 12.41Z" }, { f: "#a87818", s: "#5a3c0c", w: 0.3, d: "M2.54 12.26H5.66L5.89 13.4H2.31Z" }, { s: "#f6d878", w: 0.3, d: "M2.62 12.72H5.66" },
        { f: "#e0483c", d: ell(2.77, 10.51, 0.25, 0.25) }, { f: "#9a5ad0", d: ell(3.53, 10.28, 0.25, 0.25) }, { f: "#4a90e0", d: ell(4.29, 10.13, 0.25, 0.25) }, { f: "#f08a30", d: ell(5.05, 10.28, 0.25, 0.25) }, { f: "#4ac070", d: ell(5.05, 11.42, 0.25, 0.25) }, { f: "#f4e060", s: "#5a3c0c", w: 0.2, d: ell(3.99, 11.35, 0.42, 0.38) }] }),
    // a white evening glove on the paw: rolled cuff up the leg, stitched back, the toes shaped in it, shade underneath, a rhinestone glint
// one flat glove with a cuff, a few points of light on it
    glove: () => ({ top: [{ f: "#fbf8f2", s: "#7a7268", w: 0.28, d: "M2.95 12.64L2.87 11.33Q2.21 11 2.38 10.43Q2.79 10.18 3.28 10.68L3.36 9.36Q3.69 8.95 3.94 9.36L4.02 10.35L4.18 9.04Q4.51 8.63 4.76 9.04V10.35L5.08 9.28Q5.41 8.95 5.66 9.36L5.41 11.33L5.25 12.64Z" }, { f: "#e4dccf", s: "#7a7268", w: 0.28, d: "M2.71 12.48H5.49V13.3H2.71Z" },
        { f: "#a8c8f0", d: ell(3.61, 11.58, 0.18, 0.18) + ell(4.67, 11.25, 0.18, 0.18) + ell(4.18, 12.07, 0.18, 0.18) + ell(4.51, 9.77, 0.15, 0.15) }] }),
    whip: () => ({ top: [{ s: "#6a4428", w: 0.4, d: "M3 11.4Q0.2 10.6 0 8.4Q0 6.4 2 6.6Q3.6 7 2.6 8.6Q1.6 9.6 -1.4 9" }, { s: "#3a2418", w: 0.7, d: "M4.6 12.8L3 11.4" }] }),
    pickaxe: () => ({ top: [{ s: "#8a6a40", w: 0.5, d: "M4.4 12.6L1.8 7.4" }, { f: "#5ad0c8", d: "M-0.8 9V8H0.2V7.2H1.2V6.6H2.6V7.4H3.6V8.2H2.2V7.8H1.4V8.4H0.4V9Z" }] }),
    // a plain gold ring the paw rests on, glowing a little, its band dark-edged to read on the floor, a glint
    ring: () => ({ top: [{ f: "#f8d860", o: 0.25, d: ell(0.6, 12, 2.1, 2) }, { s: "#6a4a10", w: 0.95, d: ell(0.6, 12.1, 1.3, 1.4) },
        { s: "#e8b830", w: 0.6, d: ell(0.6, 12.1, 1.3, 1.4) }, { s: "#fff0b0", w: 0.2, d: "M-0.4 11.6Q-0.2 10.9 0.6 10.75" }, { f: W, d: starP(-0.4, 10.7, 0.6, 0.35) }] }),
    // an original sonic tool: a slim grey-brown body with a ribbed collar and a short clawed head, a blue light at its tip
    sonic: () => ({ top: [{ s: "#7a6a5a", w: 0.95, d: "M4.4 13.2L5.2 8.6" }, { s: "#b8b8c0", w: 0.75, d: "M5.15 8.9L5.35 7.6" }, { s: "#5a5a62", w: 0.25, d: "M4.75 11.2L5.45 11.3M4.85 10.6L5.55 10.7M4.95 10L5.65 10.1" },
        { s: "#b8b8c0", w: 0.3, d: "M5.35 7.6L4.8 6.8M5.35 7.6L5.9 6.8" }, { f: "#7ad0f0", o: 0.5, d: ell(5.35, 6.7, 1, 1) }, { f: "#c8f0ff", d: ell(5.35, 6.8, 0.45, 0.5) }] }),
    fan: c => ({ top: [{ f: c, d: "M3.8 12.2L-1.6 8.4Q-1.2 5.6 1.4 5.2Z" }, { s: darker(c, 0.3), w: 0.2, d: "M3.8 12.2L-0.8 7M3.8 12.2L0 6M3.8 12.2L0.8 5.4" }] }),
    // a golden flutterball hovering over the paw: a shaded gold ball with its seams, a feathered silver wing each side
    snitch: () => ({ top: [{ f: "#e4e4dc", s: "#a8a8b0", w: 0.12, d: "M2.4 8.3Q3.6 6.6 4.9 6.9Q4.5 7.5 4 7.7Q4.7 7.8 4.9 8.1Q3.8 8.8 2.5 8.7Z" },
        { f: "#e8b830", s: "#7a5410", w: 0.18, d: ell(1.8, 8.6, 0.85, 0.85) }, { f: "#c0901e", d: "M2.62 8.45Q2.7 9.45 1.8 9.45Q1.05 9.45 0.95 8.75Q1.8 9.35 2.62 8.45Z" },
        { s: "#8a6414", w: 0.1, d: "M1.05 8.4Q1.8 8 2.6 8.4M1.8 7.75Q1.55 8.6 1.8 9.45" }, { f: "#fff4c0", d: ell(1.5, 8.2, 0.25, 0.18) },
        { f: "#fbfbf6", s: "#a8a8b0", w: 0.12, d: "M1.1 8.3Q-0.4 6.2 -2 6.5Q-1.5 7.2 -0.9 7.5Q-1.8 7.6 -2.2 7.4Q-1.5 8.6 1 8.75Z" }, { s: "#c8c8d0", w: 0.08, d: "M0.6 8.3Q-0.5 7.3 -1.6 6.8M0.5 8.55Q-0.6 8.1 -1.8 7.6" }] }),
    // a cup of joe at the paw: a cream diner mug outlined to stand off the bar, a red band, the coffee in it, the paw at its handle, and steam
    coffee: () => ({ top: [{ s: "#a89c8c", w: 0.25, o: 0.8, d: "M0.5 9.3Q0.1 8.5 0.7 7.9Q1.2 7.3 0.8 6.6M1.7 9.3Q1.3 8.5 1.9 7.9" }, { s: "#8a7a68", w: 0.4, d: "M2.8 10.9Q4.1 10.9 3.9 11.9Q3.7 12.7 2.6 12.6" },
        { f: "#f2efe8", s: "#8a7a68", w: 0.25, d: "M-0.6 9.9H3L2.6 13.5Q1.2 14 -0.2 13.5Z" }, { f: "#d8cfc2", d: "M1.8 9.9H3L2.6 13.5Q2.2 13.7 1.6 13.7Z" }, { f: "#c0392b", d: "M-0.48 11H2.88L2.82 11.6H-0.42Z" },
        { f: "#5a3a24", d: ell(1.2, 9.95, 1.65, 0.32) }] })
});

// ---- IP pun skins drawn as their source (original drawings: no logos, no faces): a garment laid on the body (uv), a
// head piece, the signature prop at the paw (top, the grip near 3.8 12), the source's palette and, for a creature, its
// body plan. Applied over the pun's own row (its parts left empty) once the accessories' drawings above exist ----
// a prop held in the front paw (top, paw: drawn round the grip 4.4 12.6), drawn 1.8 times the size so it reads at 1x;
// its path in M L Q Z only, an oval as four Qs
const oval = (cx, cy, rx, ry) => `M${r2(cx - rx)} ${cy}Q${r2(cx - rx)} ${r2(cy - ry)} ${cx} ${r2(cy - ry)}Q${r2(cx + rx)} ${r2(cy - ry)} ${r2(cx + rx)} ${cy}Q${r2(cx + rx)} ${r2(cy + ry)} ${cx} ${r2(cy + ry)}Q${r2(cx - rx)} ${r2(cy + ry)} ${r2(cx - rx)} ${cy}Z`;
const held = m => Object.assign({ paw: true }, m, m.w ? { w: r2(m.w * 1.5) } : {}, { d: m.d.replace(/(-?\d*\.?\d+) (-?\d*\.?\d+)/g, (_, x, y) => r2(4.4 + (x - 4.4) * 1.8) + " " + r2(12.6 + (y - 12.6) * 1.8)) });
const costumes = {
    // a pirate: a navy coat with gold trim and a red sash, a cutlass
    "pirate": () => merge(gear.tricorne(), merge(gear.eyepatch(), {
        body: [{ f: "#2a2c48", uv: true, d: "M-0.5 -0.4Q8 -0.9 16.6 -0.3Q17.4 5 17.8 10.8L-0.5 10.8Z" }, { s: "#d8a830", w: 0.45, uv: true, d: "M-0.4 0.1Q8 -0.4 16.6 0.2Q17.4 5 17.6 10.6" },
            { f: "#c0392b", uv: true, d: "M9.8 -0.5H12.2V10.8H9.8Z" }, { f: "#d8a830", uv: true, d: ell(1.5, 3, 0.5, 0.45) + ell(1.8, 5.4, 0.5, 0.45) + ell(2.1, 7.8, 0.5, 0.45) }],
        top: [{ f: "#2a2c48", s: "#d8a830", w: 0.3, d: "M1.6 10.4Q6.5 13.4 11.4 10.4L11.8 12.6Q6.5 15.4 1.2 12.6Z" },
            { f: "#d8dce4", s: "#8a8e98", w: 0.2, d: "M3.4 11.2Q-0.2 8.6 -2 4Q0.8 7.2 4 10.2Z" }, { f: "#d8a830", d: ell(3.8, 11, 1, 0.55) }, { s: "#5a3a24", w: 0.7, d: "M4.6 12.8L3.9 11.4" }] })),
    // a knight: plate armour under a red tabard with a white cross, steel on every leg, a sword
    "knight": () => merge(gear.knighthelm(), {
        body: [{ f: "#b8bcc4", uv: true, d: "M-0.5 -0.4Q10 -0.9 20.5 -0.4V10.6H-0.5Z" }, { s: "#6a7078", w: 0.35, uv: true, d: "M12.6 -0.3V10.5M15.6 -0.3V10.5M18.4 -0.3V10.5" }, { s: "#eef0f4", w: 0.35, uv: true, d: "M11 0.8H20" },
            { f: "#c0392b", uv: true, d: "M-0.4 -0.5H11.2V9.6L5.4 11L-0.4 9.6Z" }, { f: "#f2ece0", uv: true, d: "M5 1.4H6V8.2H5ZM2.6 4H8.4V5H2.6Z" }, { s: "#d8a830", w: 0.35, uv: true, d: "M-0.4 9.4L5.4 10.8L11.2 9.4" }],
        leg: [{ up: true, f: "#a8acb4", d: "M0 -5H10V5H0Z" }, { f: "#b8bcc4", d: "M0 -5H10V5H0Z" }, { s: "#6a7078", w: 0.3, d: "M3.4 -5V5M6.8 -5V5" }, { f: "#d0d4da", d: ell(0.8, 0, 1.4, 3.2) }],
        top: [{ s: "#d8dce4", w: 0.9, d: "M3.4 10.6L-1.2 0.8" }, { s: "#8a8e98", w: 0.2, d: "M3.2 10.2L-0.8 1.6" }, { s: "#d8a830", w: 0.7, d: "M2.2 11.6L4.8 10.2" }, { s: "#5a3a24", w: 0.7, d: "M4.6 12.6L3.8 11" }] }),
    // a ninja: wrapped in black to the eyes, a red belt, a sword across the back
    "ninja": () => merge(gear.headband("#c0392b"), { legs: ["#16161c", "#24242c"], sleeves: true, paw: "#3a3a44",
        body: [{ f: "#1a1a20", uv: true, d: "M-0.5 -0.6H20.5V10.6H-0.5Z" }, { s: "#34343c", w: 0.3, uv: true, d: "M2 1L4 9.6M14 0.6L16.4 9.8" }, { f: "#c0392b", uv: true, d: "M10 -0.5H11.8V10.6H10Z" },
            { s: "#8a8a98", w: 1.7, low: true, d: "M12 7.5M17.2 5M18.2 5.69M14.0 3.1L24.4 10.3" }, { s: "#2a2a30", w: 1.1, low: true, d: "M12 7.5M17.2 5M18.2 5.69M14.0 3.1L24.4 10.3" }, { s: "#d8a830", w: 1.3, low: true, d: "M12 7.5M17.2 5M18.2 5.69M23.5 9.7L24.6 10.4" },
            { s: "#4a1410", w: 1.5, low: true, d: "M12 7.5M17.2 5M18.2 5.69M13.7 2.8L10.5 0.6" }, { s: "#c0392b", w: 0.9, low: true, d: "M12 7.5M17.2 5M18.2 5.69M13.7 2.8L10.5 0.6" }, { s: "#d8a830", w: 0.8, low: true, d: "M12 7.5M17.2 5M18.2 5.69M14.6 1.9L13.3 3.8" }, { s: "#c0392b", w: 1.2, low: true, d: "M12 7.5M17.2 5M18.2 5.69M18.2 4.4L16.6 6.5" }],
        head: [{ f: "#1a1a20", d: "M1.2 5.6C1.2 2.6 4 2.2 6.6 2.2C9.4 2.2 11.9 3 11.9 5.6ZM1.2 7.7H11.9C11.9 10.6 10.4 12.4 6.4 12.4C2.6 12.4 1.2 10.6 1.2 7.7Z" }] }),
    // a detective: a checked tweed cape-coat, the deerstalker, a magnifying glass
    "detective": () => merge(gear.deerstalker(), {
        body: [{ f: "#7c7868", uv: true, d: "M-0.5 -0.4Q8 -0.9 16 -0.3Q16.8 4.4 17 9.4Q8 10.2 -0.5 9.4Z" }, { s: "#58544a", w: 0.25, uv: true, d: "M-0.4 2.4H16.4M-0.4 5H16.8M-0.4 7.4H16.9M3 -0.4V9.6M6.6 -0.5V9.8M10.2 -0.5V9.8M13.6 -0.4V9.6" },
            { s: "#4a463c", w: 0.4, uv: true, d: "M-0.4 5.6Q5 6.6 9.6 5.4" }],
        top: [{ f: "#7c7868", s: "#4a463c", w: 0.25, d: "M1.6 10.4Q6.5 13.2 11.4 10.4L11.8 12.4Q6.5 15.2 1.2 12.4Z" }, { s: "#3a2a1a", w: 0.65, d: "M4.6 12.8L2.6 10.6" },
            { f: "#60d8ecf4", s: "#c8a040", w: 0.45, d: ell(1.6, 9.4, 1.6, 1.6) }, { s: "#ffffff", w: 0.25, o: 0.8, d: "M0.7 8.9Q1 8.2 1.7 8.1" }] }),
    // a desert monk: a cream tunic under a brown hooded robe, a belt, a glowing blue light-blade held up
    "star-paws": () => ({ fur: "#b08860", stripes: false,
        body: [{ f: "#efe4cc", uv: true, d: "M-0.5 -0.3H10V10.6H-0.5Z" }, { s: "#d0c2a4", w: 0.3, uv: true, d: "M1 1.2Q4 6 3.4 10.4M5.6 0.4Q6.4 5 6 10.4" },
            { f: "#5a3a22", uv: true, d: "M7 -0.6Q14 -1 20.6 -0.3Q21.2 5 21 10.8Q18 11.4 15.4 10.6Q12.6 11.4 9.6 10.6Q8 5 7 -0.6Z" },
            { s: "#3e2616", w: 0.35, uv: true, d: "M11.4 0.4Q12.4 5 12.4 10.4M16.4 0.2Q17.2 5 17.6 10.4" }, { f: "#3a2616", uv: true, d: "M8.6 -0.2H10V10.6H8.6Z" }],
        top: [{ f: "#5a3a22", d: "M0.4 10.6Q-0.6 4.4 2.6 1.4Q6.5 -1.6 10.4 1.4Q13.6 4.4 12.6 10.6Q11.4 12.4 9.6 12.6Q11.2 9 10.6 6.2Q9.6 3 6.5 2.9Q3.4 3 2.4 6.2Q1.8 9 3.4 12.6Q1.4 12.4 0.4 10.6Z" },
            { s: "#3e2616", w: 0.3, d: "M1.4 9Q1.2 4.6 3.6 2.4M11.6 9Q11.8 4.6 9.4 2.4" },
            { s: "#5ab4ff", w: 1.5, o: 0.45, d: "M3.2 11L-2.6 1.8" }, { s: "#eaf6ff", w: 0.55, d: "M3.2 11L-2.6 1.8" }, { s: "#a0a0a8", w: 0.95, d: "M4.5 12.9L3.2 11" },
            { s: "#2a2a2e", w: 0.3, d: "M3.6 12L4.3 11.6" }],
        fx: { glow: "#8ac8ff" } }),
    // a long black leather trench to the floor, its collar up, tiny oval black glasses with green in them; green code falls
    "the-catrix": () => ({ fur: "#3a3a40", stripes: false,
        body: [{ f: "#0c0c0e", uv: true, d: "M-0.6 -0.4Q10 -0.9 20.6 -0.3Q21.4 5 22 10.9L-0.6 10.9Z" },
            { s: "#4a5450", w: 0.3, uv: true, d: "M1 0.4Q10 0 19.6 0.5M3.6 1.6Q4.4 6 4 10.6M12.6 1.4Q13.6 6 13.2 10.6" }],
        top: [{ f: "#0c0c0e", d: "M1.8 10.2Q6.5 13.2 11.2 10.2L11.8 12.8Q6.5 15.8 1.2 12.8Z" }, { s: "#4a5450", w: 0.25, d: "M2.2 11.2Q6.5 14 10.8 11.2" },
            { f: "#050506", d: ell(4.3, 6.6, 1.05, 0.6) + ell(8.1, 6.6, 1.05, 0.6) }, { s: "#050506", w: 0.3, d: "M5.35 6.5Q6.2 6.1 7.05 6.5" },
            { s: "#6af08a", w: 0.2, o: 0.8, d: "M3.7 6.4L4.4 6.15M7.5 6.4L8.2 6.15" }],
        fx: { glow: "#3ac060", spark: "glyph" } }),
    // a wide-brimmed brown felt hat, a very long scarf in bands of mustard, rust, plum, olive and sand wound round the
    // neck, one end hanging to the floor and the other thrown back over the shoulder; the sonic tool in the paw
    "doctor-mew": () => {
        const S = ["#c8902a", "#9a3a26", "#5a3a6a", "#6a7a3a", "#d8b888"];
        const bands = (x0, x1, y0, n, h) => Array.from({ length: n }, (_, i) => ({ f: S[i % 5], d: `M${x0} ${r2(y0 + i * h)}H${x1}V${r2(y0 + (i + 1) * h)}H${x0}Z` }));
        return merge({ top: [{ s: "#7a6a5a", w: 0.7, d: "M4.4 12.6L2.2 9.8" }, { s: "#b8b8c0", w: 0.25, d: "M2.4 10.2L1.6 9.8M2.6 9.8L2.4 9" }, { f: "#7ad0f0", d: ell(1.8, 9.3, 0.5, 0.6) }] }, { fur: "#8a6a48",
            body: [{ f: S[0], uv: true, d: "M3.6 -0.4L7 -0.4L15 10.6L11.6 10.6Z" }].concat([0.8, 2.6, 4.4, 6.2, 8, 9.6].map((v, i) => ({ s: S[(i + 1) % 5], w: 0.9, uv: true, d: `M${r2(3.9 + v * 0.73)} ${v}L${r2(6.7 + v * 0.73)} ${v}` }))),
            top: [{ f: S[0], d: "M2.2 10.4Q6.5 12.8 10.8 10.4Q11.3 11.2 11.1 12.1Q6.5 14.4 1.9 12.1Q1.7 11.2 2.2 10.4Z" },
                { s: S[1], w: 0.8, d: "M4 11.6V13M6.5 12V13.6" }, { s: S[2], w: 0.8, d: "M5.2 11.9V13.4M8.6 11.6V13.1" }]
                .concat(bands(9.1, 10.9, 11.8, 3, 0.75), [],
                    [{ f: "#5a3a24", d: ell(6.5, 3.7, 6.8, 1.15) }, { f: "#5a3a24", d: "M3.4 3.7C3.2 0.6 4.6 -0.4 6.5 0.2C8.4 -0.4 9.8 0.6 9.6 3.7Z" }, { f: "#3a2618", d: "M3.4 2.8H9.6V3.7H3.4Z" }, { s: "#3a2618", w: 0.3, d: "M5.6 0.6Q6.5 1.4 7.4 0.6" }]),
            fx: { glow: "#5a8ad8" } });
    },
    // a grey-green travelling cloak with a green leaf brooch at the throat, and the plain gold ring held up, glowing
    "lord-of-the-rinds": () => ({ fur: "#a8825a",
        body: [{ f: "#6a7458", uv: true, d: "M0.2 -0.5Q8 -0.9 16.6 -0.2Q17.4 4 17.6 9.6Q15 10.4 12.6 9.6Q10 10.4 7.6 9.6Q5 10.4 2.4 9.6Q1 5 0.2 -0.5Z" },
            { s: "#4e5840", w: 0.35, uv: true, d: "M5.2 0.6Q6 5 6.2 9.4M10.8 0.4Q11.6 5 11.6 9.4" }],
        top: [{ f: "#6a7458", d: "M1.6 10.2Q6.5 13.6 11.4 10.2L11.8 12.2Q6.5 15.6 1.2 12.2Z" }, { s: "#c8ccd0", w: 0.25, d: "M2.6 11.4Q4 12.6 5.6 12.8" },
            { f: "#4e8a3a", s: "#d8dce0", w: 0.25, d: "M5.4 13Q6.5 11.4 7.8 12.6Q6.6 14.2 5.4 13Z" },
            { s: "#d8d8d0", w: 0.2, d: "M4 12Q2.8 12.2 2.2 11" }, { f: "#60ffd860", d: ell(2, 9.4, 2.7, 2.7) }, { s: "#f0c040", w: 0.8, d: ell(2, 9.4, 1.5, 1.35) }, { s: "#ff7a30", w: 0.2, o: 0.9, d: "M0.9 8.8Q2 7.7 3.1 8.8" }],
        behind: [{ f: "#5e6850", d: ell(10.4, 9.8, 2.8, 2.4) }],
        fx: { glow: "#ffd860" } }),
    // a lion, his mane a deep red-brown, in a sunset's glow
    "the-lyin-king": () => Object.assign(sp.lion("#d8a050"), { behind: [{ f: "#7a2e14", d: locks(8.6, 7.8, 7.4, 5.6, 16, 0.18, 0.3) }, { f: "#a84a22", d: locks(7.8, 7.6, 6.1, 4.8, 14, 0.17, 0.3) }],
        tail: { w: 2.4, tip: "#7a2e14" }, fx: { glow: "#f0a040" } }),
    // a blue-grey rat in a chef's toque, a wooden spoon in its paw
    "catatouille": () => merge(merge(sp.mouse("#6e7684"), gear.toque()), { planOver: { size: 0.7, tail: { len: 1.7 } }, body: [chest("#b8bcc4")],
        top: [{ s: "#b8844a", w: 0.5, d: "M4.4 13L1.8 8.8" }, { f: "#b8844a", d: ell(1.4, 8.1, 0.8, 1.1) }] }),
    // a beige flight suit, the pack on its back, the wand in its paw throwing an orange stream
    "ghost-dusters": () => merge(gear.protonpack(), { fur: "#d08a48", stripes: false,
        body: [{ f: "#c8b68c", uv: true, d: "M-0.5 -0.3Q10 -0.8 20.5 -0.3V10.6H-0.5Z" }, { s: "#a08c64", w: 0.3, uv: true, d: "M0.6 3.4H9.4M4 3.4V8M11.6 0.4V10.4" }],
        top: [{ f: "#c8b68c", d: "M2 10.6Q6.5 13.4 11 10.6L11.4 12.4Q6.5 15 1.6 12.4Z" },
            { s: "#ff8a30", w: 1.1, o: 0.85, d: "M1.6 9L0.8 7.4L-0.4 7.8L-1.2 5.8L-2.4 6L-3 3.8" }, { s: "#9ad8ff", w: 0.25, d: "M1.6 9L0.8 7.4L-0.4 7.8L-1.2 5.8L-2.4 6L-3 3.8" },
            { s: "#3a3a40", w: 0.85, d: "M4.4 12.8L2 9.6" }, { f: "#d84040", d: ell(1.8, 9.3, 0.4, 0.4) }],
        fx: { glow: "#8ad84a" } }),
    // a red puffer vest over a denim jacket; a bolt of the clock tower's lightning
    "back-to-the-furture": () => ({ fur: "#b8b0a8", stripes: false,
        body: [{ f: "#4a6a9a", uv: true, d: "M-0.5 -0.3Q10 -0.7 20.5 -0.3V10.6H-0.5Z" }, { s: "#3a5680", w: 0.3, uv: true, d: "M14 0.4V10.4M18 1V10.4" },
            { f: "#c83a30", uv: true, d: "M-0.5 -0.4Q6 -0.8 11.4 -0.4V8.4Q6 9 -0.5 8.4Z" }, { s: "#962a24", w: 0.35, uv: true, d: "M0 1.8H11M0 3.8H11M0 5.8H11" }],
        top: [{ f: "#4a6a9a", d: "M1.6 10.2Q6.5 13.4 11.4 10.2L11.8 12.8Q6.5 15.6 1.2 12.8Z" }, { f: "#c83a30", d: "M2.2 10.6Q6.5 13.2 10.8 10.6L11 12.4Q6.5 15 2 12.4Z" },
            { s: "#962a24", w: 0.3, d: "M2.6 11.6Q6.5 14 10.4 11.6" }],
        fx: { glow: "#ffc060" } }),
    // a black leather jacket, its collar up; one dark lens, and on the other side of the face the steel beneath, its eye red
    "the-purrminator": () => merge(gear.endoeye(), { fur: "#5a5458", stripes: false,
        body: [{ f: "#141416", uv: true, d: "M-0.5 -0.4Q6 -0.8 12.4 -0.4V10.6H-0.5Z" }, { s: "#5a5a62", w: 0.3, uv: true, d: "M1 0.6Q6 0.2 11 0.6M2.6 1.6Q3 6 2.8 10.4M11.6 0.2V10.4" }],
        top: [{ f: "#141416", d: "M1.6 10.2Q6.5 13.2 11.4 10.2L12.2 12.6Q6.5 15.8 0.8 12.6Z" }, { s: "#5a5a62", w: 0.25, d: "M6.5 12V14.2" },
            { f: "#050506", d: "M2.6 5.8H6.1L5.8 7.3Q4.3 7.9 2.9 7.3Z" }, { s: "#050506", w: 0.35, d: "M6.1 6H7" }],
        fx: { glow: "#d64541" } }),
    // a captain's tricorne over a red bandana, beaded locks, a white shirt with a red sash, a brass compass in the paw
    "purrates-of-the-caribbean": () => ({ fur: "#8a5a3a",
        body: [{ f: "#e4d8be", s: "#a8987a", w: 0.3, uv: true, d: "M-0.5 0.6H10.2V10.6H-0.5Z" }, { s: "#b8a88a", w: 0.3, uv: true, d: "M3 1.4Q3.8 6 3.2 10.4M6.6 1.2Q7.4 6 7 10.4" }, { f: "#a82a2a", uv: true, d: "M10.2 -0.2H12V10.6H10.2Z" }],
        top: [{ f: "#e4d8be", s: "#a8987a", w: 0.25, d: "M2.6 10.6L6.5 13.4L10.4 10.6L11 12Q6.5 15 2 12Z" }, { f: "#b02a2a", d: "M1.4 4.8Q6.5 2.6 11.6 4.8L11.8 6Q6.5 4 1.2 6ZM11.4 5.2L13.6 7.6L12.6 8L11 6Z" },
            { s: "#3a2618", w: 0.45, d: "M11.2 6L12 9.8M11.8 5.6L12.9 9.2" }, { f: "#d8a030", d: ell(12, 9.9, 0.32, 0.32) + ell(12.9, 9.3, 0.32, 0.32) }, { f: "#3a8aa8", d: ell(11.7, 8.2, 0.34, 0.34) }]
            .concat(gear.tricorne().top, [{ f: "#c89a3a", s: "#6a4a1e", w: 0.25, d: ell(2.6, 10.8, 1.15, 1.15) }, { f: "#f0e8d0", d: ell(2.6, 10.8, 0.75, 0.75) }, { s: "#c03030", w: 0.3, d: "M2.2 11.2L3 10.4" }]) }),
    // a white suit with grey joints and a helmet ring; behind it a black hole in its bright ring
    "interstellatte": () => merge(gear.spacehelmet(), { fur: "#c8a878", stripes: false,
        back: [{ s: "#ffd890", w: 0.8, o: 0.9, d: ell(19, 2.2, 5.6, 0.8) }, { f: "#050508", s: "#fff0c8", w: 0.45, d: ell(19, 2.2, 2.6, 2.6) }, { s: "#ffd890", w: 0.6, d: "M14.4 2.4Q19 3.6 23.6 2.4" }],
        body: [{ f: "#e8e8ec", uv: true, d: "M-0.5 -0.3Q10 -0.8 20.5 -0.3V10.6H-0.5Z" }, { s: "#a8acb4", w: 0.5, uv: true, d: "M6 0V10.4M14.4 0V10.4" }, { f: "#5a8ad0", uv: true, d: "M2 3H4.4V4.6H2Z" }],
        fx: { glow: "#fff0c8" } }),
    // an ice-blue bodice, a sheer cape strewn with snowflakes, a platinum braid over the shoulder
    "furzen": () => ({ fur: "#e0d4c0", stripes: false,
        body: [{ f: "#7ab8e0", uv: true, d: "M-0.5 0.6H9V10.6H-0.5Z" }, { f: "#b8e4f8", o: 0.6, uv: true, d: "M1 -0.6Q10 -1 20.4 -0.3Q21 5 21.4 10.8Q16 11.4 11 10.6Q8 6 1 -0.6Z" },
            { s: W, w: 0.3, uv: true, d: "M13 3L14.2 4.2M14.2 3L13 4.2M13.6 2.8V4.4M17 6L18.2 7.2M18.2 6L17 7.2M17.6 5.8V7.4M9.4 1.6L10.6 2.8M10.6 1.6L9.4 2.8" }],
        top: [{ f: "#f6eedc", d: "M2.4 4.4Q5 1.4 9 2Q11.2 2.6 11.2 4.6Q8 3.4 5.6 4Q4 4.4 2.4 4.4Z" },
            { f: "#f6eedc", s: "#c8b890", w: 0.2, d: "M9.6 3.4Q12.8 4.6 12.5 8Q12.2 11 10.8 13.2L9.7 12.7Q10.8 10.6 10.9 8Q11 5.2 9.2 4.2Z" }, { s: "#c8b890", w: 0.25, d: "M10.3 4.6L11.8 5.4M10.8 6.3L12.3 7M10.9 8.1L12.3 8.7M10.8 9.8L12 10.4M10.4 11.4L11.4 12" },
            { f: "#7ab8e0", d: ell(10.3, 13.3, 0.5, 0.4) }],
        fx: { glow: "#a8e0ff" } }),
    // a dark leather jerkin under a thick grey fur mantle over the shoulders, a plain longsword held up; snow falls
    "game-of-scones": () => ({ fur: "#a08460", stripes: false,
        body: [{ f: "#18181c", uv: true, d: "M-0.5 -0.3Q10 -0.8 20.5 -0.3V10.6H-0.5Z" }, { s: "#3a3a42", w: 0.35, uv: true, d: "M0.4 6.4H20M13.4 0.4V10.4" }, { f: "#5a4430", uv: true, d: "M-0.5 6H20.5V7.2H-0.5Z" },
            { f: "#4a3e36", uv: true, d: "M-0.6 -0.7Q6 -1.1 11.6 -0.6Q12.2 2 11 4.6Q9.8 3.6 8.6 4.8Q7.2 3.6 5.8 4.9Q4.4 3.7 3 4.8Q1.6 3.8 -0.6 4.6Z" },
            { s: "#8a7e70", w: 0.3, uv: true, d: "M1.4 0.6L1.8 3.4M4 0.4L4.2 3.6M6.6 0.4L6.8 3.6M9.2 0.4L9.6 3.4" }],
        top: [{ f: "#4a3e36", d: "M0.6 9.4Q6.5 13.8 12.4 9.4Q13.6 11 12.6 12.8Q6.5 16 0.4 12.8Q-0.4 11 0.6 9.4Z" }, { s: "#8a7e70", w: 0.3, d: "M1.6 10.8L1.4 12.4M4 12L3.8 13.8M6.5 12.4V14.2M9 12L9.2 13.8M11.4 10.8L11.6 12.4" },
            { f: "#d0d6dc", s: "#6a7078", w: 0.2, d: "M3.2 10.6L-2.6 1.4L-2 0.8L3.9 10.1Z" }, { s: "#3a3a40", w: 0.65, d: "M2.4 11.2L4.8 9.4" }, { s: "#3a2a20", w: 0.6, d: "M3.8 10.6L5 12.2" }, { f: "#8a8a90", d: ell(5.1, 12.4, 0.4, 0.4) }],
        fx: { glow: "#a8c0d8", spark: "snow" } }),
    // a pink dress with a white collar, a strand of coloured fairy lights along the back, a waffle in the paw; the
    // red glow of the other side
    "stranger-strings": () => ({ fur: "#6a4a3a",
        body: [{ f: "#e8a0b0", uv: true, d: "M-0.5 -0.3Q10 -0.8 20.5 -0.3V10.8Q15 11.4 10 10.8Q5 11.4 -0.5 10.8Z" }, { s: "#c87a8c", w: 0.3, uv: true, d: "M5 1Q5.6 6 5 10.6M12 1Q12.6 6 12.4 10.6M17 1V10.6" },
            { s: "#2a3a2a", w: 0.25, uv: true, d: "M1 0.4Q4 2.2 7 0.6Q10 2.4 13 0.6Q16 2.4 19 0.8" },
            { f: "#ff4a3a", uv: true, d: ell(2.5, 1.3, 0.5, 0.65) + ell(11.5, 1.6, 0.5, 0.65) }, { f: "#ffd040", uv: true, d: ell(5.5, 1.5, 0.5, 0.65) + ell(14.5, 1.6, 0.5, 0.65) },
            { f: "#40c060", uv: true, d: ell(8.5, 1.6, 0.5, 0.65) + ell(17.5, 1.6, 0.5, 0.65) }, { f: "#40a0ff", uv: true, d: ell(10, 1.7, 0.5, 0.65) + ell(4, 1.5, 0.5, 0.65) }],
        top: [{ f: W, s: "#d8d0c4", w: 0.2, d: "M2 10.6Q4.4 13.6 6.5 12.4Q8.6 13.6 11 10.6Q11.6 12 10.6 13Q8.4 14.6 6.5 13.4Q4.6 14.6 2.4 13Q1.4 12 2 10.6Z" },
            { f: "#e0a848", s: "#a8742a", w: 0.25, d: "M-0.2 8.2Q1.6 6.8 3.4 8.2Q4.6 10 3.4 11.8Q1.6 13.2 -0.2 11.8Q-1.4 10 -0.2 8.2Z" },
            { s: "#a8742a", w: 0.22, d: "M0.2 9H3M-0.4 10.1H3.6M0.2 11.1H3M0.8 7.8V12.4M1.6 7.4V12.8M2.4 7.8V12.4" }],
        fx: { glow: "#d64541", spark: "dust" } }),
    // a red jacket over a white tee, a parcel to deliver under the paw
    "furturama": () => ({ fur: "#e08a3a",
        body: [{ f: "#c83a30", uv: true, d: "M-0.5 -0.3Q10 -0.8 20.5 -0.3V10.6H-0.5Z" }, { f: W, uv: true, d: "M-0.5 2.4Q3 2 5.4 2.6V10.6H-0.5Z" }, { s: "#962a24", w: 0.35, uv: true, d: "M5.4 2.6V10.4M12 0.4V10.4M0 9.6H20" }],
        top: [{ f: W, d: "M2.6 10.6Q6.5 12.8 10.4 10.6L10.6 12.2Q6.5 14.6 2.4 12.2Z" }, { f: "#c83a30", d: "M1.4 10Q2.6 12.4 4.6 13.6L3.8 14.4Q1.4 13 0.8 11ZM11.6 10Q10.4 12.4 8.4 13.6L9.2 14.4Q11.6 13 12.2 11Z" },
            { f: "#b88a52", s: "#7a5a32", w: 0.25, d: "M-0.8 8.4H3.6V12.6H-0.8Z" }, { s: "#e8d8b0", w: 0.45, d: "M1.4 8.4V12.6M-0.8 10.5H3.6" }],
        fx: { glow: "#6ad05a", spark: "robot" } }),
    // long platinum hair down the back, a black tunic edged in red, red leather wings of a dragon's rider; embers
    "house-of-the-flagon": () => merge(gear.dragonwings("#9a2a22"), { fur: "#efe6da", stripes: false,
        behind: [{ f: "#f4eee2", s: "#c8bca8", w: 0.25, d: "M2 3Q6.5 -1 11.8 2.6Q14.6 5.6 15 10Q15.4 12.6 16.6 13.6Q13.6 14 12.4 12Q11.6 10.6 11.6 8.4Q11.8 5.6 9.6 3.8Z" }, { s: "#c8bca8", w: 0.25, d: "M12.2 4.6Q13.8 7.4 13.8 10.6Q14 12.4 15.2 13.4M10.8 4.2Q12.4 6.6 12.6 9.6" }],
        body: [{ f: "#1c1618", uv: true, d: "M-0.5 -0.3Q10 -0.8 20.5 -0.3V10.6H-0.5Z" }, { s: "#a82a22", w: 0.5, uv: true, d: "M-0.4 0.2Q10 -0.3 20.4 0.2M2 0.4Q2.6 6 2 10.4" }, { s: "#5a1a16", w: 0.3, uv: true, d: "M9 1V10.4M16 1V10.4" }],
        top: [{ f: "#f4eee2", d: "M2.4 4.4Q4.6 1.8 8.6 2Q11 2.6 11.4 4.4Q9.4 3.4 6.5 3.6Q4.2 3.8 2.4 4.4Z" }, { f: "#1c1618", d: "M1.6 10.2Q6.5 13.2 11.4 10.2L11.8 12.6Q6.5 15.6 1.2 12.6Z" }, { s: "#a82a22", w: 0.4, d: "M1.8 11.6Q6.5 14.6 11.2 11.6" }],
        fx: { glow: "#e05030", spark: "ember" } }),
    // a gold duty tunic with black shoulders, a small chevron pin on the chest, a palm-sized grey hand tool
    "star-treat": () => ({ fur: "#8a6a4a", stripes: false,
        body: [{ f: "#e0b030", uv: true, d: "M-0.5 -0.3Q10 -0.8 20.5 -0.3V10.6H-0.5Z" }, { f: "#18181c", uv: true, d: "M-0.5 -0.4Q10 -0.9 20.5 -0.4V3.4Q10 3 -0.5 3.4Z" }, { s: "#b08820", w: 0.3, uv: true, d: "M8 3.6V10.4M15 3.6V10.4" }],
        top: [{ f: "#18181c", d: "M1.6 10.2Q6.5 13.2 11.4 10.2L11.8 12.6Q6.5 15.6 1.2 12.6Z" }, { f: "#e0b030", d: "M3.6 12.6Q6.5 14.2 9.4 12.6L9.6 13.4Q6.5 15.4 3.4 13.4Z" },
            { f: "#e8c860", s: "#8a6a1a", w: 0.15, d: "M8.6 12.2L9.2 13.8L8.6 13.4L8 13.8Z" },
            { f: "#5a5e66", s: "#2a2c30", w: 0.2, d: "M4.6 12.6L1 10.2Q0.4 9.4 1.2 9L4.8 11.4Z" }, { f: "#3ab0f0", d: ell(0.9, 9.6, 0.3, 0.3) }],
        fx: { glow: "#e8c040", spark: "star" } }),
    // a deerstalker, a short caped coat in brown check, a curved pipe and a magnifying glass
    "purrlock": () => merge(gear.deerstalker(), { fur: "#4a4048", stripes: false,
        body: [{ f: "#8a6a48", uv: true, d: "M-0.5 -0.3Q10 -0.8 20.5 -0.3V10.6H-0.5Z" }, { s: "#6a5034", w: 0.25, uv: true, d: "M2 0V10.6M6 0V10.6M10 0V10.6M14 0V10.6M18 0V10.6M-0.5 2.6H20.5M-0.5 6.2H20.5" },
            { f: "#a88a5a", uv: true, d: "M-0.6 -0.6Q6 -1 12 -0.5Q12.6 3 12 6.4Q6 7 -0.6 6.4Z" }, { s: "#6a5034", w: 0.25, uv: true, d: "M2 -0.4V6.4M6 -0.6V6.6M10 -0.4V6.4M-0.6 3H12" }],
        top: [{ f: "#a88a5a", d: "M1 10Q6.5 13.4 12 10L12.4 12.8Q6.5 16.2 0.6 12.8Z" }, { s: "#6a5034", w: 0.25, d: "M3.4 11.4L3.2 13.6M6.5 12V14.3M9.6 11.4L9.8 13.6" },
            { s: "#5a3a24", w: 0.55, d: "M5.2 9.6Q4.6 11.2 3.4 11.4" }, { f: "#5a3a24", d: "M2.2 10.8H3.8L3.6 12.6Q3 13 2.4 12.6Z" },
            { s: "#3a2a20", w: 0.6, d: "M4.4 13L2.4 10.6" }, { f: "#a0c8e8f8", s: "#c89a3a", w: 0.4, d: ell(1.4, 9.2, 1.4, 1.4) }],
        fx: { spark: "spyglass" } }),
    // a yellow protective suit with its hood up, a black respirator over the muzzle; blue crystals
    "breaking-bread": () => ({ fur: "#c8b080", stripes: false,
        body: [{ f: "#e8c830", uv: true, d: "M-0.5 -0.3Q10 -0.8 20.5 -0.3V10.6H-0.5Z" }, { s: "#b89820", w: 0.35, uv: true, d: "M0.4 1Q1 6 0.6 10.4M7 0.4V10.4M14 0.4V10.4M0 5.4H20" }],
        top: [{ f: "#e8c830", d: "M0.8 12Q-0.6 3.4 3.4 1.2Q6.5 -0.4 9.6 1.2Q13.6 3.4 12.2 12Q11.6 13.6 9.4 13.8Q11.4 9.4 10.8 6Q9.6 3 6.5 2.9Q3.4 3 2.2 6Q1.6 9.4 3.6 13.8Q1.4 13.6 0.8 12Z" },
            { s: "#b89820", w: 0.3, d: "M2.4 3.6Q1.4 7 1.8 11M10.6 3.6Q11.6 7 11.2 11" },
            { f: "#202024", d: "M4.2 8.4Q6.5 7.6 8.8 8.4L8.6 10.4Q6.5 11.6 4.4 10.4Z" }, { f: "#38383e", s: "#101012", w: 0.2, d: ell(3.6, 10, 1, 1) + ell(9.4, 10, 1, 1) }, { s: "#5a5a60", w: 0.2, d: "M3.1 10H4.1M8.9 10H9.9" }],
        fx: { glow: "#5ab4e8", spark: "gem" } }),
    // a brown tweed jacket, a skinny red tie, a small brown teddy bear under the paw
    "the-bean": () => ({ fur: "#2a2a30",
        body: [{ f: "#7a5a3c", uv: true, d: "M-0.5 -0.3Q10 -0.8 20.5 -0.3V10.6H-0.5Z" }, { s: "#5e4430", w: 0.25, uv: true, d: "M1 0V10.6M3.5 0V10.6M6 0V10.6M8.5 0V10.6M11 0V10.6M13.5 0V10.6M16 0V10.6M18.5 0V10.6" }, { f: "#f0ece4", uv: true, d: "M-0.5 3Q2 2.6 3.6 3.2V10.6H-0.5Z" }],
        top: [{ f: "#f0ece4", d: "M3 10.6Q6.5 12.6 10 10.6L10.2 12Q6.5 14.4 2.8 12Z" }, { f: "#7a5a3c", d: "M1.4 10Q2.8 12.4 5 13.4L4.2 14.4Q1.4 13 0.8 11ZM11.6 10Q10.2 12.4 8 13.4L8.8 14.4Q11.6 13 12.2 11Z" },
            { f: "#c0302a", d: "M6.1 12.2H6.9L7 13.9L6.5 14.4L6 13.9Z" },
            { f: "#8a5a34", d: ell(1.2, 10.8, 1.4, 1.5) + ell(1.2, 8.4, 1.1, 1) + ell(0.3, 7.5, 0.4, 0.4) + ell(2.1, 7.5, 0.4, 0.4) }, { f: "#2a1a10", d: ell(0.9, 8.3, 0.15, 0.15) + ell(1.5, 8.3, 0.15, 0.15) + ell(1.2, 8.9, 0.2, 0.15) }],
        fx: { spark: "bean" } }),
    // a great blue heart of a stone on a fine chain, a pale evening wrap; far behind, a liner with four funnels
    "catanic": () => ({ fur: "#e8d8c8",
        back: [{ f: "#1c1c22", d: "M13.6 -1.4H25.4L24.6 0.4H14.6Z" }, { f: W, d: "M14.8 -2.4H24.4V-1.4H14.8Z" }, { f: "#e8a040", d: "M16 -4.8H17V-2.4H16ZM18 -4.8H19V-2.4H18ZM20 -4.8H21V-2.4H20ZM22 -4.8H23V-2.4H22Z" },
            { f: "#1c1c22", d: "M16 -5.2H17V-4.6H16ZM18 -5.2H19V-4.6H18ZM20 -5.2H21V-4.6H20ZM22 -5.2H23V-4.6H22Z" }, { s: "#7aa8d0", w: 0.3, o: 0.7, d: "M12.6 0.6Q19.4 1.4 26.4 0.6" }],
        body: [{ f: "#d8c8e0", o: 0.8, uv: true, d: "M-0.6 -0.6Q6 -1 12.4 -0.5Q13 3 12.4 5.6Q6 6.4 -0.6 5.6Z" }],
        top: [{ s: "#d8dce0", w: 0.2, d: "M2.6 10.8Q6.5 13.6 10.4 10.8" }, { f: "#1e5aa8", s: "#e8ecf0", w: 0.3, d: "M6.5 14.3L4.6 12.3Q4 11.3 4.9 10.8Q5.8 10.5 6.5 11.5Q7.2 10.5 8.1 10.8Q9 11.3 8.4 12.3Z" },
            { f: "#80b8f0", d: ell(5.6, 11.7, 0.35, 0.3) }],
        fx: { glow: "#7aa8d0", spark: "drop" } }),
    // a black dinner suit, white shirt, black bow tie and a red rose in the lapel; a small white cat held to the chest
    "the-godfurther": () => ({ fur: "#4a3e36", stripes: false,
        body: [{ f: "#141214", uv: true, d: "M-0.5 -0.3Q10 -0.8 20.5 -0.3V10.6H-0.5Z" }, { f: "#f0ece4", uv: true, d: "M-0.5 2.4Q2 2 3.4 2.6V10.6H-0.5Z" }, { s: "#3a3438", w: 0.3, uv: true, d: "M3.4 2.6L5 10.4M12 0.4V10.4" }],
        top: [{ f: "#f0ece4", d: "M3 10.6Q6.5 12.6 10 10.6L10.2 12Q6.5 14.4 2.8 12Z" }, { f: "#141214", d: "M1.4 10Q2.8 12.4 5 13.4L4.2 14.4Q1.4 13 0.8 11ZM11.6 10Q10.2 12.4 8 13.4L8.8 14.4Q11.6 13 12.2 11Z" },
            { f: "#141214", d: "M4.8 11.6L6.5 12.4L4.8 13.2ZM8.2 11.6L6.5 12.4L8.2 13.2Z" }, { f: "#c0302a", d: ell(10, 12.6, 0.65, 0.6) }, { s: "#3a7a3a", w: 0.25, d: "M10.2 13.2L10.6 14" },
            { f: "#f6f2ea", s: "#c8c0b4", w: 0.2, d: ell(1.4, 11.6, 2.4, 1.6) + ell(-0.8, 9.4, 1.5, 1.3) + "M-2 8.6L-2.1 6.8L-1 8ZM-0.4 8L0.4 6.8L0.4 8.6Z" + "M3.4 12.4Q5.2 12.6 5.4 10.8" }, { f: "#3a8a7a", d: ell(-1.4, 9.2, 0.22, 0.22) + ell(-0.4, 9.2, 0.22, 0.22) }],
        fx: { spark: "petal" } }),
    // a crewmate cat: a round red suit with cat ears on its helmet, a cat's tail low off its back, a visor of its own (two-lobed, a cat's
    // mask) and a mug of coffee worn on its back where a pack would be, so nothing it carries (no flying mugs) crosses its visor
    "a-mug-us": () => ({ fur: "#c0392b", shade: "#8a2620", inner: "#a02c22", paw: "#a02c22", stripes: false, ear: "none", tail: { k: "none" }, plan: "hamster", planOver: { size: 0.95, body: { shape: "bean" }, legs: { len: 0.5, thick: 2, paw: 1.3 }, head: { k: 0.95, pouch: 0, whiskers: 0 } },
        top: [{ s: "#8a2620", w: 1.9, d: "M11.8 13Q15.6 14 17.2 12.4Q18.4 11.2 18.6 9.6" }, { s: "#c0392b", w: 1.2, d: "M11.8 13Q15.6 14 17.2 12.4Q18.4 11.2 18.6 9.6" }, { s: "#5a3a26", w: 1.2, d: "M14.6 6.4Q17 6.4 17 8.3Q17 10.2 14.6 10.2" }, { s: "#f0e8dc", w: 0.6, d: "M14.6 6.4Q17 6.4 17 8.3Q17 10.2 14.6 10.2" },
            { f: "#f0e8dc", s: "#5a3a26", w: 0.35, d: "M11.2 4.2H15.4V11Q15.4 12.2 14.2 12.2H12.4Q11.2 12.2 11.2 11Z" }, { f: "#6a4428", d: "M11.4 4.4H15.2V5.3H11.4Z" },
            { f: "#c0392b", s: "#8a2620", w: 0.3, d: "M1.4 4.4L2.2 -1.4L5.8 1.8Z" + "M7 1.8L10.6 -1.4L11.4 4.4Z" }, { f: "#e8a0a0", d: "M2.4 3L2.7 0.2L4.6 1.9Z" + "M8.2 1.9L10.1 0.2L10.4 3Z" },
            { f: "#c0392b", s: "#8a2620", w: 0.3, d: "M0.4 12.4Q0 1.4 6.4 1.2Q12.8 1.4 12.4 12.4Q12.4 14.8 10.2 14.8H2.6Q0.4 14.8 0.4 12.4Z" }, { f: "#a02c22", d: "M9.6 3Q12.4 4.6 12.2 12.4Q12.2 14.4 10.4 14.6Q11.4 9 9.6 3Z" },
            { f: "#a8d8e8", s: "#2a2420", w: 0.45, d: "M-0.4 6.4Q-0.6 3.6 1.8 4Q3.4 4.3 4.3 5.1Q5.2 4.3 6.8 4Q9.2 3.6 9 6.4Q8.8 8.8 6.6 8.8H2Q-0.2 8.8 -0.4 6.4Z" },
            { f: "#6a9aac", d: "M0.1 7.6Q0.6 8.4 2 8.4H6.6Q8.2 8.4 8.6 7.2Q8.4 8.8 6.6 8.8H2Q0.3 8.8 0.1 7.6Z" }, { f: W, o: 0.85, d: "M0.8 5.4Q1.2 4.6 2.6 4.8L3 5.4Q1.8 5.3 1.2 5.9Z" }] }),
    // a round yellow cat, ears and whiskers and a short tail, its wedge of a mouth open; a trail of coffee beans before it,
    // and after it a wisp of coffee steam, cream edged brown; no spark (a bean on the ball read as a second mouth or eye)
    "pac-mew": () => ({ fur: "#f0d030", shade: "#d8b018", stripes: false, ear: "none", tail: { k: "none" }, plan: "hamster", planOver: { size: 0.9, body: { shape: "ball" }, head: { k: 1, pouch: 0, whiskers: 0 } },
        back: [{ f: "#f0e2c8", s: "#7a5434", w: 0.4, d: "M30.4 10.2Q29.6 8.4 31 7Q32.4 5.6 31.6 4Q31 2.6 32.4 1.8Q32.4 3.2 33.6 4.2Q35.4 5.8 34.4 7.6Q34 8.6 35 8.9Q36.2 9.2 36.8 8Q37.4 9.6 36 10.2Q33.2 10.8 30.4 10.2Z" },
            { s: "#c8a47c", w: 0.35, d: "M31.8 9.4Q31.2 8.2 32.4 7.2" }, { f: "#5a3a24", d: ell(31.9, 6.4, 0.4, 0.45) + ell(33.2, 6.4, 0.4, 0.45) }],
        top: [{ f: "#f0d030", s: "#c8a010", w: 0.3, d: "M11.8 8.6Q14.2 8.4 14.8 6.4Q15.2 5.2 16 5.6Q16.6 6.2 16 7.6Q15 10.2 12.2 10.8Z" + "M1.8 3.6L2.4 -1.2L5.8 1.4Z" + "M7.4 1.4L10.8 -1.2L11.4 3.6Z" },
            { f: "#e0a030", d: "M2.8 2.6L3 0.2L4.6 1.5Z" + "M8.6 1.5L10.2 0.2L10.4 2.6Z" },
            { f: "#f0d030", s: "#c8a010", w: 0.3, d: ell(6.6, 7.2, 6.4, 6.4) }, { f: "#2a2420", d: "M7.2 7.4L0.3 3.2Q-0.4 7.4 0.3 11.6Z" }, { f: "#2a2420", d: ell(6.4, 3.4, 0.85, 0.85) },
            { s: "#5a4020", w: 0.35, d: "M3.8 4.4L0.4 2.4M4 5L0 3.4M3.8 10.4L0.2 12.2M4 11L0.8 13.2" },
            { f: "#7a4a28", s: "#c8946a", w: 0.2, d: ell(-1.4, 10.4, 0.8, 0.55) + ell(-4, 10.4, 0.8, 0.55) + ell(-6.6, 10.4, 0.8, 0.55) + ell(-9.6, 10.4, 1.3, 0.9) },
            { s: "#e0c090", w: 0.2, d: "M-1.9 10.5Q-1.4 10.2 -0.9 10.5M-4.5 10.5Q-4 10.2 -3.5 10.5M-7.1 10.5Q-6.6 10.2 -6.1 10.5M-10.4 10.6Q-9.6 10.1 -8.8 10.6" }],
    }),
    // a white cup for a head with a striped straw in it, red shorts, white gloves
    "mughead": () => ({ fur: "#f0e8e0", stripes: false,
        body: [{ f: "#c8302a", uv: true, d: "M12 -0.4Q16 -0.8 20.5 -0.3V10.6H12Z" }, { s: "#8a2020", w: 0.3, uv: true, d: "M12 -0.2V10.6M17 4V10.6" }, { f: W, uv: true, d: ell(14.6, 2.6, 0.6, 0.6) + ell(18.4, 2.6, 0.6, 0.6) }],
        top: [{ f: W, s: "#c8c0b8", w: 0.35, d: "M1 3.8Q1.2 -0.4 6.5 -0.4Q11.8 -0.4 12 3.8Q6.5 5 1 3.8Z" }, { f: "#5a3020", d: ell(6.5, 0.1, 5.2, 0.9) }, { s: "#c8c0b8", w: 0.3, d: ell(6.5, -0.1, 5.4, 1.1) },
            { s: W, w: 1, d: "M12 0.6Q14.6 0.4 14.2 2.4Q13.8 3.8 11.8 3.2" }, { s: "#c8c0b8", w: 0.25, d: "M12 0.6Q14.6 0.4 14.2 2.4Q13.8 3.8 11.8 3.2" },
            { s: W, w: 0.8, d: "M8 0.2L10.4 -4.4L12.4 -4.6" }],
        fx: { spark: "mug" } }),
    // a pale horned shell of a mask over the brow, a small dark cloak, a short pale nail held up; fireflies
    "hollow-kitten": () => ({ fur: "#1a1a1e", stripes: false,
        body: [{ f: "#2a3040", uv: true, d: "M0.3 -0.5Q8 -0.9 15 -0.3Q15.8 5 16.2 10.8Q13 11.6 10 10.6Q6.6 11.6 3.4 10.6Q1 5 0.3 -0.5Z" }, { s: "#1a1e28", w: 0.35, uv: true, d: "M5.2 0.4Q6 5 6 10.4M10.4 0.2Q11.2 5 11 10.4" }],
        top: [{ f: "#2a3040", d: "M1.2 10Q6.5 13.6 11.8 10L12.2 12.8Q6.5 16 0.8 12.8Z" },
            { f: "#f4f0ea", s: "#b8b0a8", w: 0.3, d: "M0.6 8.6Q-0.4 2.2 3.4 1.2Q1.4 -1.4 1.6 -4.6Q2.6 -2 4.8 0.8Q6.5 0.4 8.2 0.8Q10.4 -2 11.4 -4.6Q11.6 -1.4 9.6 1.2Q13.4 2.2 12.4 8.6Q11.6 6.8 10.6 5.6Q6.5 4.2 2.4 5.6Q1.4 6.8 0.6 8.6Z" },
            { f: "#e8e4dc", s: "#9a948c", w: 0.2, d: "M3.8 11.6L-1.8 3L-1.3 2.4Q-0.8 2.4 -0.6 2.8L4.6 11Z" }, { s: "#4a4a50", w: 0.6, d: "M3.4 11.4L4.4 12.8" }],
        fx: { glow: "#c8d8f0", spark: "firefly" } }),
    // a white tank top over an orange jumpsuit, a white device lit blue in the paw, a blue portal open behind
    "purrtal": () => ({ fur: "#c8a070", stripes: false,
        back: [{ f: "#a8e0ff", s: "#2a8ae8", w: 0.8, d: ell(24.6, 3.6, 2.2, 4.8) }, { s: "#6ac0ff", w: 0.3, d: ell(24.6, 3.6, 2.8, 5.4) }],
        body: [{ f: "#e87a2a", uv: true, d: "M-0.5 -0.3Q10 -0.8 20.5 -0.3V10.6H-0.5Z" }, { f: "#f4f2ee", uv: true, d: "M-0.5 -0.4Q5 -0.8 9.6 -0.4V10.6H-0.5Z" }, { s: "#b85a1a", w: 0.35, uv: true, d: "M9.6 4.6H14.4M13 0.4V10.4" }],
        top: [{ f: "#f4f2ee", d: "M2.6 10.6Q6.5 12.8 10.4 10.6L10.6 12.2Q6.5 14.6 2.4 12.2Z" },
            { f: "#f4f2ee", s: "#8a8a90", w: 0.2, d: "M5.2 12.8L1.2 10.4L1.8 8.8L5.8 11.4Z" }, { f: "#3a3a40", d: "M4 11.4L5.4 12.4L5 12.8L3.6 11.8Z" }, { f: "#2a8ae8", d: ell(1.2, 9.4, 0.8, 0.8) }, { f: "#c8ecff", d: ell(1.2, 9.4, 0.35, 0.35) }],
        fx: { glow: "#5ab0ff", spark: "portal" } }),
    // an alien cat of its own (no film creature's likeness): a long smooth skull swept back off its crown in place of ears,
    // ribs across its back, a tail of tapering segments, a wet shine on its dark hide; green slit eyes, fangs; no drops; on a dark ground its rim and the skull's edge lighter (rimDark, night)
    "meowlien": () => ({ fur: "#24242c", shade: "#16161c", inner: "#30303a", nose: "#16161c", paw: "#30303a", eye: "#0c0c10", iris: "#8ad860", ear: "none", stripes: false, rim: "#5a5a6a", rimDark: "#8c8ca4",
        planOver: { head: { whiskers: 0 }, tail: { len: 1.25, taper: 0.8 } }, tail: { c: "#24242c", ring: "#3c3c48" },
        behind: [{ f: "#24242c", s: "#5a5a6a", w: 0.3, d: "M2.6 5Q3 1.6 7.4 0.8Q12 0 15.8 -1.6Q17.6 -2.2 17.4 -0.6Q16.8 2 13 4.8Q11.4 6.2 10.8 7.2Z" },
            { s: "#c8d0e0", w: 0.35, o: 0.55, d: "M6.6 1.8Q10.6 0.6 15.6 -1.1" },
            { night: 1, s: "#8c8ca4", w: 0.35, d: "M2.6 5Q3 1.6 7.4 0.8Q12 0 15.8 -1.6Q17.6 -2.2 17.4 -0.6Q16.8 2 13 4.8" }],
        body: [coat({ f: "#34343e", s: "#14141a", w: 0.3, d: [2, 4.2, 6.4, 8.6, 10.8, 13, 15.2].map(u => `M${u} -0.2Q${r2(u + 1.4)} 0.4 ${r2(u + 1.6)} 3.6Q${r2(u + 0.8)} 3.8 ${r2(u + 0.2)} 3.2Z`).join("") }),
            coat({ s: "#c8d0e0", w: 0.25, o: 0.45, d: [2.4, 6.8, 11.2].map(u => `M${u} 0.4Q${r2(u + 0.8)} 0.6 ${r2(u + 1)} 1.6`).join("") + "M1 6Q6 7.6 12 7.2" })],
        head: [{ s: "#c8d0e0", w: 0.3, o: 0.5, d: "M3.6 3.8Q5.4 2.9 7.2 3" }],
        fx: { spark: "" } }),
    // a white spacesuit with grey joints and a chest pack, under a clear round helmet
    "a-space-mewdyssey": () => merge(gear.spacehelmet(), {
        body: [{ f: "#ecebe6", uv: true, d: "M-0.5 -0.3Q10 -0.8 20.5 -0.3V10.6H-0.5Z" }, { s: "#b4b2ac", w: 0.35, uv: true, d: "M4 0.4V10.4M15 0.4V10.4M0 8.6H20" },
            { f: "#c8c6c0", s: "#9a9892", w: 0.2, uv: true, d: "M0.6 2.4H4V6.2H0.6Z" }, { f: "#d84a3a", uv: true, d: "M1.2 3H2.2V3.8H1.2Z" }],
        legs: ["#ecebe6", "#ecebe6"], sleeves: true, paw: "#b4b2ac" }),
    // a grey suit and a fan of three playing cards held up in the paw
    "ocean-s-elevenses": () => ({
        body: [{ f: "#5a5e6a", uv: true, d: "M-0.5 -0.3Q10 -0.8 20.5 -0.3V10.6H-0.5Z" }, { s: "#44474f", w: 0.3, uv: true, d: "M0.6 0.6Q2.6 4 2.2 10.4M10 0.4V10.4" }],
        top: [held({ f: "#f8f6f0", s: "#7a7a80", w: 0.15, d: "M0.89 9.94L2.39 9.14L3.51 11.26L2.01 12.06Z" }), held({ f: "#f8f6f0", s: "#7a7a80", w: 0.15, d: "M1.99 9.13L3.67 8.89L4.01 11.27L2.33 11.51Z" }),
            held({ f: "#f8f6f0", s: "#7a7a80", w: 0.15, d: "M3.37 8.93L5.02 9.34L4.43 11.67L2.78 11.26Z" }), held({ f: "#c0392b", d: oval(4, 9.9, 0.32, 0.32) + oval(3.1, 9.8, 0.28, 0.28) })] }),
    // a navy windbreaker, a gold detective's shield on a chain round its neck, a pair of handcuffs in the paw
    "brooklyn-nine-lives": () => ({
        body: [{ f: "#2a3450", uv: true, d: "M-0.5 -0.3Q10 -0.8 20.5 -0.3V10.6H-0.5Z" }, { s: "#1c2438", w: 0.3, uv: true, d: "M0.6 0.6Q2.4 4 2 10.4M-0.4 9.4H20" }],
        top: [{ s: "#a8acb4", w: 0.3, d: "M3.8 10L5.8 11.6M9.2 10L7.2 11.6" }, { f: "#e0b840", s: "#8a6a20", w: 0.25, d: "M5.3 11.4L6.5 10.9L7.7 11.4L7.6 12.8Q7.3 13.7 6.5 14.1Q5.7 13.7 5.4 12.8Z" },
            { f: "#8a6a20", d: oval(6.5, 12.2, 0.42, 0.42) },
            held({ s: "#c8ccd4", w: 0.4, d: oval(2.2, 10.2, 0.85, 0.85) + oval(3.6, 11.6, 0.85, 0.85) }), held({ s: "#8a8e96", w: 0.35, d: "M2.8 10.8L3.1 11.1" })] }),
    // a rumpled khaki suit, a thick dark ledger of case notes held in the paw
    "true-defective": () => ({
        body: [{ f: "#a89878", uv: true, d: "M-0.5 -0.3Q10 -0.8 20.5 -0.3V10.6H-0.5Z" }, { s: "#86785c", w: 0.3, uv: true, d: "M0.6 0.6Q2.6 4 2.2 10.4M9 0.6Q9.6 5 9.2 10.4M3 5.4Q6 6.2 8.4 5.2" }],
        top: [held({ f: "#4a2e1e", s: "#24160c", w: 0.2, d: "M1.13 9.06L3.65 8.44L4.47 11.74L1.95 12.36Z" }), held({ f: "#e8dcc0", d: "M1.57 9.15L3.61 8.64L4.33 11.55L2.29 12.06Z" }), held({ f: "#4a2e1e", d: "M1.52 9.19L3.46 8.7L4.18 11.61L2.24 12.1Z" })] }),
    // a slim charcoal suit with a white pocket square, a short glass of whisky on ice in the paw
    "mad-mew": () => ({
        body: [{ f: "#3a3c44", uv: true, d: "M-0.5 -0.3Q10 -0.8 20.5 -0.3V10.6H-0.5Z" }, { s: "#2a2c32", w: 0.3, uv: true, d: "M0.6 0.6Q2.6 4 2.2 10.4M10 0.4V10.4" }, { f: "#f4f2ec", uv: true, d: "M2.6 3.2L4.6 3L3.8 4.2Z" }],
        top: [held({ f: "#c87a2a", d: "M1.9 10.9L4.5 10.9L4.3 12.4L2.1 12.4Z" }), held({ f: "#e8f0f4", d: "M2.5 10.6L3.6 10.6L3.6 11.6L2.5 11.6Z" }), held({ f: "#ffffff", o: 0.3, d: "M1.7 9.6L4.7 9.6L4.4 12.6L2 12.6Z" }), held({ s: "#4a5a64", w: 0.22, d: "M1.7 9.6L2 12.6L4.4 12.6L4.7 9.6" })] }),
    // a sheriff's tan shirt with a star badge, a brown wide-brimmed hat
    "the-walking-bread": () => merge(gear.cowboy("#7a5a3a"), {
        body: [{ f: "#c8b088", uv: true, d: "M-0.5 -0.3Q10 -0.8 20.5 -0.3V10.6H-0.5Z" }, { s: "#a08a64", w: 0.3, uv: true, d: "M0.6 0.6Q2.4 4 2 10.4M3 2.6H6.4V5H3Z" }, { f: "#e0b840", s: "#8a6a20", w: 0.15, uv: true, d: "M4.7 2.15L5.02 2.96L5.89 3.01L5.22 3.57L5.43 4.41L4.7 3.95L3.97 4.41L4.18 3.57L3.51 3.01L4.38 2.96Z" }] }),
    // a butler's black tailcoat over a white shirt front, a silver tray with a cup of tea held level in the paw
    "downton-tabby": () => ({
        body: [{ f: "#1c1a1e", uv: true, d: "M-0.5 -0.3Q10 -0.8 20.5 -0.3V10.6H-0.5Z" }, { f: "#f4f2ec", uv: true, d: "M-0.5 2.4Q1.8 2.8 3.2 5V10.6H-0.5Z" }, { s: "#3a383e", w: 0.3, uv: true, d: "M3.2 5Q3.6 8 3.2 10.4" }],
        top: [held({ f: "#f4f2ec", s: "#a8a8b0", w: 0.15, d: "M1.6 10.2L3.6 10.2L3.4 11.6Q2.6 12 1.8 11.6Z" }), held({ s: "#f4f2ec", w: 0.3, d: "M3.6 10.5Q4.4 10.7 3.5 11.3" }),
            held({ f: "#ccd0d8", s: "#7a7e86", w: 0.25, d: oval(2.8, 12, 2.8, 0.55) })] }),
    // a grey sneaking suit, a bandana whose long tails stream behind; the back half under a cardboard box
    "kettle-gear-solid": () => ({ fur: "#7a7060", stripes: false,
        body: [{ f: "#4a5058", uv: true, d: "M-0.5 -0.3Q10 -0.8 20.5 -0.3V10.6H-0.5Z" }, { s: "#30343a", w: 0.3, uv: true, d: "M0.6 5H10M4 0.4V10.4M8 0.4V10.4" },
            { f: "#b8925a", s: "#7a5a32", w: 0.3, d: "M9.6 -2.2H22.6V10.4H9.6Z" }, { f: "#a07a46", s: "#7a5a32", w: 0.3, d: "M9.6 -2.2L11.6 -3.6H24.4L22.6 -2.2Z" }, { s: "#d8c088", w: 1, d: "M16.1 -3.4L16.1 10.4" }],
        top: [{ f: "#2a2c34", d: "M1.4 4.6Q6.5 3.2 11.6 4.6V5.8Q6.5 4.4 1.4 5.8Z" }, { s: "#2a2c34", w: 0.55, d: "M11.4 5.2Q13.6 5 15.6 7.6M11.4 5.4Q13.4 6.4 14.6 9.2" }],
        fx: { spark: "bang" } })
};
for (const id in costumes)
    Object.assign(byId[id], merge(byId[id], costumes[id]()));
// ---- six plain coats redrawn as a film or a game (pilot6): each keeps its id, tier and weight; only its name, its
// drawing and its tags change, the old coat's marks replaced, not added to. Its tags drop the family it was made in, so it
// leaves that family's set (tags: its tier, as add() tags an untagged skin); a set only gets smaller.
// A garment's edge over the back is drawn with straight runs (H, L): markD lays a curve by its control points only, so one
// long curve would cut across the bend of the back and leave a strip of fur above it
// a flat strap round the body at x, w wide (uv): it follows the barrel and ends on the belly line, never past it
const band = (x, w) => { const l = r2(x - w / 2), r = r2(x + w / 2); return `M${l} 0H${r}V2.5V5V7.5V10H${l}V7.5V5V2.5Z`; };
const recast = {
    // a white headcloth over the ears, a doubled gold cord flat and high on the crown, the cloth falling behind in straight
    // folds over the nape; a long white robe with a cool shadow side and a cool edge (white on latte), a gold edge down its
    // front, a gold sash and a curved dagger; desert dust
    "yemeni-anaerobic": () => ({ name: "Lawrence of Arabica", tags: ["common"], fur: "#c8945c", stripes: false, legs: ["#c6cbd5", "#f3f2ed"], sleeves: true, rimLight: "#8c919c",
        behind: [{ f: "#e2e5ea", s: "#8c919c", w: 0.3, d: "M0.6 5.6L-0.6 13.8L3.6 13.8L3.1 8.6ZM12.3 5.2L15.6 9.4L15.4 14.2L9.2 13.8L9.9 8.8Z" },
            { s: "#c6cbd5", w: 0.3, d: "M1.5 7.6L0.9 13.6M13.6 8.4L13.4 14M11.6 8.6L11.4 13.8" }],
        body: [{ f: "#f3f2ed", uv: true, d: "M-0.5 -0.6H21V10.8H-0.5Z" }, { f: "#cdd2dc", uv: true, d: "M-0.5 6.4L5 6.8L10 6.9L15 6.8L21 6.4V10.8H-0.5Z" },
            { s: "#d6dae2", w: 0.3, uv: true, d: "M5.4 0.6L5.6 6.4M10.8 0.6L11 6.4M15.8 0.6L16 6.4" }, { s: "#8c919c", w: 0.35, uv: true, d: "M-0.5 -0.6H21" },
            { s: "#c89a30", w: 0.45, uv: true, d: "M2.6 -0.5L2.8 10.7" }, { f: "#c89a30", uv: true, d: "M-0.5 4.6L6 4.9L12 4.6V5.6L6 5.9L-0.5 5.6Z" },
            { f: "#e0b040", s: "#7a5a18", w: 0.2, uv: true, d: "M6.2 4.4H7.4L7.4 6.4Q7.6 8 9 8.6Q7 8.8 6.4 7.2Z" }],
        leg: [{ up: true, uv: true, f: "#f3f2ed", d: "M-3 -4H24V10.8H-3Z" }], // the robe over shoulder and thigh, up over the haunch where it stands above the back
        top: [{ f: "#f3f2ed", s: "#8c919c", w: 0.3, d: "M0.2 12.6Q-0.8 6 0.8 2.4Q1.2 -0.4 2.6 -0.2Q4 0.6 4.8 1Q6.5 0.4 8.2 1Q9 0.6 10.4 -0.2Q11.8 -0.4 12.2 2.4Q13.8 6 12.8 12.6Q11.4 14.2 9.6 13.4Q11 9.4 10.4 6.4Q9.4 4 6.5 4Q3.6 4 2.6 6.4Q2 9.4 3.4 13.4Q1.6 14.2 0.2 12.6Z" },
            { s: "#cdd2dc", w: 0.5, d: "M3.1 13.5Q1.7 9.4 2.3 6.3Q3.4 3.7 6.5 3.7Q9.6 3.7 10.7 6.3Q11.3 9.4 9.9 13.5" }, { s: "#d6dae2", w: 0.3, d: "M1.2 4.6L0.9 12M11.8 4.6L12.1 12" },
            { s: "#6a4e14", w: 0.8, d: "M1.4 1.7Q6.5 1.1 11.6 1.7M1.2 2.7Q6.5 2.1 11.8 2.7" }, { s: "#e0b040", w: 0.5, d: "M1.4 1.7Q6.5 1.1 11.6 1.7M1.2 2.7Q6.5 2.1 11.8 2.7" }],
        fx: { spark: "dust" } }),
    // a dark brown wide-brimmed hat, its crown pinched, a black band, the brim snapped down at the front; a dark leather
    // jacket catching the light along the back, open over a khaki shirt; an olive canvas strap from the shoulder to a pale
    // canvas satchel
    "peruvian-anaerobic": () => ({ name: "Indiana Scones", tags: ["common"], fur: "#b88a5a", stripes: false,
        leg: [{ up: true, uv: true, hind: false, f: "#4a2a18", d: "M-3 -4H24V10.6H-3Z" }],
        body: [{ f: "#4a2a18", uv: true, d: "M-0.5 -0.6H21V10.6H-0.5Z" }, { f: "#6a4028", uv: true, d: "M3.4 -0.6H21V1.4L12 1.8L3.4 1.4Z" }, { s: "#9a6a46", w: 0.3, uv: true, d: "M5 0.2L12 0.5L18.6 0.2" },
            { f: "#c8b488", uv: true, d: "M-0.5 -0.6H1.6L3.4 0.4V10.6H-0.5Z" }, { s: "#2a160c", w: 0.3, uv: true, d: "M3.4 0.4V10.4M13.4 1.6L13.6 10.4" },
            { s: "#5a4e30", w: 0.95, uv: true, d: "M2 -0.6L9.6 5.6" }, { s: "#8c7c50", w: 0.7, uv: true, d: "M2 -0.6L9.6 5.6" },
            { f: "#cbbb8e", s: "#6e623e", w: 0.25, uv: true, d: "M8.6 5.4H12.8V9.8H8.6Z" }, { f: "#b0a072", s: "#6e623e", w: 0.2, uv: true, d: "M8.6 5.4H12.8V7.6L10.7 8.1L8.6 7.6Z" },
            { f: "#6e623e", uv: true, d: "M10.4 7.5H11V8.9H10.4Z" }],
        top: [{ f: "#c8b488", d: "M2.6 10.6L6.5 13L10.4 10.6L10.8 12.2Q6.5 14.6 2.2 12.2Z" }, { f: "#4a2a18", d: "M1.2 10Q2.6 12.6 4.6 13.4L3.8 14.4Q1.4 13 0.8 11ZM11.8 10Q10.4 12.6 8.4 13.4L9.2 14.4Q11.6 13 12.2 11Z" },
            { f: "#6a4a2e", d: "M2.6 4.2Q2.2 1.2 3.4 -0.3Q5 -0.7 6.5 0.2Q8 -0.7 9.6 -0.3Q10.8 1.2 10.4 4.2Z" }, { f: "#523820", d: "M6.5 0.2Q8 -0.7 9.6 -0.3Q10.8 1.2 10.4 4.2H7.8Q8.2 1.6 6.5 0.2Z" },
            { f: "#1a120c", d: "M2.5 2.8Q6.5 3.4 10.5 2.8V4Q6.5 4.6 2.5 4Z" },
            { f: "#6a4a2e", d: "M-1.6 5Q0.4 3.6 2.6 3.8Q6.5 4.4 10.4 3.8Q12.8 3.6 14.6 4.4Q13.4 5.8 6.5 6Q0.6 6 -1.6 5Z" }, { f: "#3e2816", d: "M-1.6 5Q0.6 6 6.5 6Q13.4 5.8 14.6 4.4Q13.6 6.4 6.5 6.6Q0.2 6.6 -1.6 5Z" },
            { s: "#a07a4e", w: 0.3, d: "M-1.3 4.8Q0.4 3.8 2.6 4M10.4 4Q12.6 3.8 14.3 4.4M3 3.4Q2.7 1.2 3.6 0" }] }),
    // a grey coat over a white belly, a hard dark line between them, three gill slits behind the cheek, and a shark's fin
    // growing out of the back (laid on it, so its base keeps to the back in every pose): broad at the base, leaning back,
    // the rear edge curved in
    "honduran-anaerobic": () => ({ name: "Claws", tags: ["common"], fur: "#7c868e", shade: "#5c646c", stripes: false,
        body: [coat({ f: W, under: false, d: "M-0.5 6.2Q5 7.2 10 6.6Q15 6 20.5 7V10.8H-0.5Z" }), coat({ s: "#4e565e", w: 0.25, under: false, d: "M-0.5 6.2Q5 7.2 10 6.6Q15 6 20.5 7" }), chest(W),
            { s: "#454d55", w: 0.3, uv: true, d: "M3.2 2Q3.7 3.4 3.4 4.8M4.3 1.8Q4.8 3.2 4.5 4.6M5.4 1.6Q5.9 3 5.6 4.4" },
            { f: "#6a737b", uv: true, d: "M8.4 0.8L9 -0.2Q10.2 -3.8 14.6 -6Q13 -2.6 13.4 -0.2L14 0.8Z" }, { f: "#a8b0b8", uv: true, d: "M9.6 -0.3Q10.8 -3.4 14 -5.6Q11.8 -2.8 11.4 -0.3Z" },
            { s: "#3a4046", w: 0.3, uv: true, d: "M9 -0.2Q10.2 -3.8 14.6 -6Q13 -2.6 13.4 -0.2" }] }),
    // a bright yellow raincoat, its pointed hood up over the ears; long: over the haunch, a hem below the belly that falls
    // to the floor sitting, sleeves to the middle of the leg; a placket of snaps down the front, a flapped pocket
    "sumatran-french-press": () => ({ name: "Little Nightmeows", tags: ["common"], stripes: false,
        body: [{ f: "#e8b520", uv: true, low: true, d: "M-0.5 -0.6H21.2L21.4 12.4L16 12.8L10 12.6L4 12.8L-0.5 12.4Z" }, { s: "#a87c0c", w: 0.35, uv: true, low: true, d: "M21.4 12.4L16 12.8L10 12.6L4 12.8L-0.5 12.4" },
            { s: "#b88a10", w: 0.35, uv: true, d: "M2.6 0.4L2.8 10.8" }, { f: "#7a5806", uv: true, d: ell(2.7, 3.4, 0.22, 0.22) + ell(2.75, 6.4, 0.22, 0.22) + ell(2.8, 9.4, 0.22, 0.22) },
            { f: "#c89814", s: "#a87c0c", w: 0.2, uv: true, d: "M10.4 5.8H13.6V6.8L12 7.1L10.4 6.8Z" }, { s: "#b88a10", w: 0.25, uv: true, d: "M10.4 6.8V9.4H13.6V6.8" }],
        leg: [{ up: true, uv: true, f: "#e8b520", d: "M-3 -4H24V12.4H-3Z" }, // over the shoulders and the haunch
            { hind: false, f: "#e8b520", d: "M-3 -5.5H4.6V5.5H-3Z" }, { hind: false, s: "#a87c0c", w: 0.3, d: "M4.4 -4.4V4.4" }, // the sleeves, to mid-leg
            { hind: true, f: "#e8b520", d: "M-3 -5.5H2.4V5.5H-3Z" }, { hind: true, sit: true, f: "#e8b520", d: "M-3 -5.5H7.4V5.5H-3Z" }], // sitting, the coat down over the folded hind leg to the floor
        behind: [{ f: "#6a4e0c", d: HOOD + "L6.5 9Z" }],
        top: [{ f: "#e8b520", d: HOOD + HOODRIM + "Z" }, { s: "#b88a10", w: 0.25, d: "M7.4 1.8Q11.6 2.6 12.3 7.4" }, { s: "#8a6408", w: 0.35, d: "M9.4 13.4" + HOODRIM },
            { f: "#e8b520", d: "M1.6 10.2Q6.5 13.2 11.4 10.2L11.8 12.6Q6.5 15.6 1.2 12.6Z" }, { s: "#b88a10", w: 0.3, d: "M6.5 12.2V13.6" }] }),
    // a pale coat in black leather buckled with straps, a messy mop of black hair, wider than the head, tufts falling to the sides and over the brow (in the
    // head's marks: a black worn on top would get a warm edge on espresso, the hair keeps its own cool one), and from the
    // near front paw four scissor blades, one from each toe, of different lengths: a straight back, a straight edge with its
    // bevel, a pivot hole at the root
    "sumatran-anaerobic": () => ({ name: "Edward Whiskerhands", tags: ["common"], fur: "#d6d0ca", shade: "#b4aca4", rimDark: "#8a8a96", stripes: false, legs: ["#1e1e24", "#2a2a30"], sleeves: true,
        body: [{ f: "#2a2a30", uv: true, d: "M-0.5 -0.6H21V10.6H-0.5Z" }, { s: "#64646e", w: 0.45, uv: true, d: "M-0.4 2.4L10 3.2L20.4 2.6M-0.4 5.4L10 6.2L20.4 5.6M-0.4 8.4L10 9L20.4 8.6" },
            { f: "#c8ccd4", uv: true, d: "M4.6 2.4H5.6V3.6H4.6ZM11.6 5.6H12.6V6.8H11.6ZM7 8.4H8V9.6H7ZM16 2.6H17V3.8H16Z" }],
        head: [{ f: "#141318", s: "#6a7486", w: 0.2, d: "M2.6 4.4Q1.4 4.6 0.2 5.8Q0.4 4.2 1.4 3.4Q-0.4 3.4 -0.8 2.2Q0.6 2.4 1.6 2Q0.8 0.6 1.6 -0.6Q2.4 0.6 3.4 0.6Q3.2 -1 4.4 -2Q4.6 -0.4 5.4 -0.2Q5.6 -2 7 -2.6Q6.8 -0.8 7.4 -0.2Q8.4 -1.8 9.8 -1.6Q9 -0.4 9.4 0.4Q10.8 -0.2 12 0.2Q10.8 1 10.8 1.6Q12.4 1.8 13.6 2.8Q12.2 2.8 11.4 3.2Q12.4 4 12.8 5.6Q11.6 4.6 10.6 4.2Q9.4 3.6 8.4 3.9Q7.6 3.4 7 4.6Q6.4 3.4 5.4 3.8Q4.6 3.4 3.6 4.4Q3.4 3.8 2.6 4.4Z" }, { s: "#34363e", w: 0.2, d: "M4 1.6Q4.6 0.6 5.4 0.4M7.4 1Q8.4 0.6 9 1.2M3 3Q3.6 2.4 4.6 2.6M9.4 2.8Q10.4 2.6 11 3.2" },
            { f: "#2a2a30", s: "#8a94a6", w: 0.22, d: "M1.2 10Q6.5 13.6 11.8 10L12.2 12.8Q6.5 16 0.8 12.8Z" }, { s: "#c8ccd4", w: 0.3, d: "M2.4 12Q6.5 14.6 10.6 12" }],
        top: [held({ f: "#e6e9ee", s: "#6c727c", w: 0.12, d: "M3.51 13.39L0.51 13.53L3.49 13.11ZM3.41 13.04L-0.87 12.59L3.43 12.76ZM3.47 12.69L-0.11 11.72L3.53 12.41ZM3.64 12.35L1.3 11.23L3.76 12.09Z" }),
            held({ s: "#a8aeb8", w: 0.1, d: "M3 13.27L0.86 13.5M2.92 12.84L-0.52 12.63M3.02 12.42L0.23 11.81M3.25 12L1.62 11.37" }),
            held({ f: "#2a2a30", d: oval(3.2, 13.27, 0.08, 0.08) + oval(3.12, 12.87, 0.08, 0.08) + oval(3.21, 12.48, 0.08, 0.08) + oval(3.43, 12.1, 0.08, 0.08) })] }),
    // a white coat with bold red markings over shoulder, back and haunch (laid over the legs, so the same in every pose), a
    // red mark on the brow; on the back a round bronze mirror (a grey-green face, one bright diagonal highlight, a light rim), flames licking back round its back half, each a
    // pale core in an orange tongue (laid on the back as one stiff piece, so it sits on it in every pose); petals
    "coconut-ghost-tabby": () => ({ name: "Okamilk", tags: ["uncommon"], fur: "#f8f4ee", shade: "#dcd4ca", stripes: false, tail: { ring: "" },
        head: [{ f: "#c8202a", d: "M5.6 3.5Q6.5 1.5 7.4 3.5Q6.5 4.6 5.6 3.5Z" }],
        body: [{ s: "#c8202a", w: 0.95, uv: true, d: "M1.6 0.2Q4.6 1.2 4.8 3.8Q4.8 5.4 3.4 5.4Q2.4 5.2 2.8 4.2Q3.2 3.6 3.8 4M7 0.2Q10.4 0.8 11 3Q11.2 4.4 10 4.4Q9.2 4.2 9.6 3.4M13.8 0.4Q17.6 1 18 4.2Q18 6 16.4 6Q15.2 5.8 15.6 4.6Q16 4 16.6 4.4" },
            { f: "#e8602a", d: "M15.99 2.59Q17.32 1.07 19.79 1.92Q18.35 2.03 17.07 2.3ZM17.1 2.3Q18.82 1.21 20.76 2.57Q19.27 2.74 18.14 2.68ZM18.17 2.7Q20.04 2.2 21.26 3.62Q19.74 3.85 18.81 3.61ZM18.82 3.64Q20.4 3.72 20.96 4.76Q19.54 5.03 18.82 4.76ZM18.81 4.79Q19.87 5.1 20.11 5.57Q18.81 5.91 18.17 5.7Z" },
            { f: "#ffd890", d: "M16.18 2.27Q17.46 1.54 17.9 1.42Q18.12 2.08 16.78 2.11ZM17.44 2.15Q18.67 1.83 19.19 1.87Q19 2.7 18.02 2.36ZM18.54 2.77Q19.6 2.74 20.08 2.99Q19.49 3.7 18.89 3.28ZM19.08 3.91Q19.85 4 20.14 4.42Q19.41 4.8 19.07 4.53ZM18.87 5.15Q19.44 5.15 19.45 5.58Q18.82 5.7 18.51 5.66Z" },
            { f: "#7d8a6c", s: "#e2cf88", w: 0.6, d: ell(17, 4.2, 2.1, 2.1) }, { s: "#f6f6e8", w: 0.4, d: "M15.5 4.3L16.6 3" }],
        leg: [],
        fx: { spark: "petal" } }),
    // ---- batch 1: ten more, the same way ----
    // a midnight tuxedo: satin shawl lapels piped in gold over a white shirt front, gold at the cuffs, a wing collar and a
    // black bow tie (in the head's marks, with a cool edge, so it holds on espresso), the satin lit on espresso; a small
    // champagne coupe held low and forward, clear of the tie and the shirt: a wide shallow bowl, a thin stem, a round foot
    "panama-anaerobic": () => ({ name: "The Great Catsby", tags: ["common"], fur: "#d6b585", shade: "#b38f62", stripes: false, legs: ["#121218", "#1a1a22"], sleeves: true, rimDark: "#7a8496",
        body: [{ f: "#1a1a22", uv: true, d: "M-0.5 -0.6H21V10.6H-0.5Z" }, { s: "#34343f", w: 0.4, uv: true, d: "M5 0.3L12 0.5L18.6 0.3" }, { s: "#26262f", w: 0.3, uv: true, d: "M12.2 0.8L12.4 10.4" },
            { f: W, uv: true, d: "M-0.5 1.6Q1.2 2 1.8 4.2L2 10.6H-0.5Z" }, { f: "#30303e", uv: true, d: "M-0.5 -0.6H1.4L2.2 0.6Q3.6 3.4 3.4 7L3 10.6H2L1.8 4.2Q1.2 2 -0.5 1.6Z" },
            { s: "#6a6a7e", w: 0.3, uv: true, d: "M1.9 1Q2.9 3.4 2.8 6.4" }, { night: 1, s: "#9a9cb4", w: 0.3, uv: true, d: "M1.9 1Q2.9 3.4 2.8 6.4" }, { s: "#d4ac48", w: 0.35, uv: true, d: "M1.4 -0.6L2.2 0.6Q3.6 3.4 3.4 7L3 10.6" },
            { night: 1, s: "#7a8496", w: 0.35, uv: true, d: "M-0.5 -0.6H21" }],
        leg: [{ up: true, uv: true, f: "#1a1a22", d: "M-3 -4H24V10.6H-3Z" }, { hind: false, f: W, d: "M8.2 -5.5H9.2V5.5H8.2Z" }, { hind: false, s: "#d4ac48", w: 0.45, d: "M8 -5V5" }],
        head: [{ f: "#30303e", d: "M0.6 10.2Q1.2 13 6.4 14.2Q11.6 13 12.4 10.2L11 10.4Q10.2 12.4 6.4 13.4Q2.8 12.4 2 10.4Z" }, { f: W, d: "M2 10.4Q2.8 12.4 6.4 13.4Q10.2 12.4 11 10.4Q6.5 12.6 2 10.4Z" },
            { s: "#d4ac48", w: 0.3, d: "M2 10.4Q2.8 12.4 6.4 13.4Q10.2 12.4 11 10.4" }, { s: "#6a6a7e", w: 0.25, d: "M1.4 11Q2.4 13 5.4 13.8" }, { night: 1, s: "#9a9cb4", w: 0.3, d: "M1.4 11Q2.4 13 5.4 13.8M11.6 11Q10.6 13 7.6 13.8" },
            { f: W, s: "#c8ccd4", w: 0.15, d: "M2.6 10.6Q6.5 12.6 10.4 10.6L10.6 12Q6.5 13.8 2.4 12Z" },
            { f: "#121216", s: "#7a8496", w: 0.18, d: "M4 11.3L6.4 12.3L4 13.3ZM8.8 11.3L6.4 12.3L8.8 13.3Z" }, { f: "#121216", s: "#7a8496", w: 0.15, d: ell(6.4, 12.3, 0.55, 0.5) }],
        top: [held({ f: "#e0b23a", d: "M-1.24 11.09H1.44Q1.24 12.03 0.1 12.09Q-1.04 12.03 -1.24 11.09Z" }), held({ f: "#e8f0f4", o: 0.3, d: "M-1.31 11.02H1.51Q1.31 12.09 0.1 12.16Q-1.11 12.09 -1.31 11.02Z" }),
            held({ s: "#6a7682", w: 0.2, d: "M-1.31 11.02Q-1.11 12.09 0.1 12.16Q1.31 12.09 1.51 11.02" + oval(0.1, 11.02, 1.41, 0.17) }), held({ s: "#ffffff", w: 0.15, o: 0.85, d: "M-0.91 11.36Q-0.64 11.76 -0.17 11.83" }),
            held({ s: "#b8c4cc", w: 0.22, d: "M0.1 12.16Q0.17 12.7 0.23 13.03" }), held({ f: "#d0dae0", s: "#8a96a2", w: 0.12, d: oval(0.3, 13.07, 0.67, 0.15) })] }),
    // a dark blue-violet dress to the knee, the hem a little below the belly, sitting over the folded hind leg; a big red bow
    // on the crown, two loops folded in, a knot and two short tails; a besom held up beside the head: a wooden stick, a
    // bound bundle of twigs (a bread basket hung on the stick did not read at 1x)
    "kenyan-anaerobic": () => ({ name: "Kiki's Delivery Purrvice", tags: ["common"], fur: "#b8875a", shade: "#96683e", stripes: false,
        body: [{ f: "#2a2846", uv: true, low: true, d: "M-0.5 -0.6H21V11.4L16 11.8L10 11.6L4 11.8L-0.5 11.4Z" }, { s: "#1c1a30", w: 0.3, uv: true, low: true, d: "M6 2L5.4 11.6M12 2.4L12.2 11.6M17 2L17.6 11.6" },
            { s: "#3a3860", w: 0.35, uv: true, d: "M5 0.2L12 0.4L18.6 0.2" }, { s: "#16142a", w: 0.35, uv: true, low: true, d: "M21 11.4L16 11.8L10 11.6L4 11.8L-0.5 11.4" },
            { night: 1, s: "#8a8ca8", w: 0.35, uv: true, d: "M-0.5 -0.6H21" }],
        leg: [{ up: true, uv: true, f: "#2a2846", d: "M-3 -4H24V11.4H-3Z" }, { hind: true, sit: true, f: "#2a2846", d: "M-3 -5.5H4.4V5.5H-3Z" }],
        head: [{ f: "#2a2846", d: "M1.6 10.4Q6.5 12.8 11.4 10.4L11.6 11.8Q6.5 14.6 1.4 11.8Z" }],
        top: [{ f: "#d42a3a", s: "#961826", w: 0.2, d: "M8 1.2Q5.6 -1.6 4.8 0.2Q4.4 1.8 5 3Q6.4 3.2 8 1.6ZM8.4 1.2Q10.8 -1.8 11.8 0Q12.2 1.6 11.6 2.8Q10.2 3.2 8.4 1.6Z" },
            { f: "#961826", d: "M8 1.4Q6.6 0.4 5.6 1Q6.4 1.6 8 1.6ZM8.4 1.4Q9.8 0.3 11 0.9Q10 1.6 8.4 1.6Z" }, { s: "#f06070", w: 0.25, d: "M5.4 0.4Q6 -0.6 7 0.2M9.6 0Q10.6 -0.8 11.3 0" },
            { f: "#d42a3a", s: "#961826", w: 0.18, d: "M7.8 2Q7.2 3.4 6.8 4.2L7.6 4L8 2.2ZM8.6 2Q9.4 3.4 10 4L9.2 4.2L8.4 2.2Z" }, { f: "#b82030", s: "#961826", w: 0.15, d: ell(8.2, 1.5, 0.75, 0.8) },
            held({ lift: 1, laid: 17, s: "#5a3e24", w: 0.75, d: "M4.3 13.2L5.5 3.4" }), held({ lift: 1, laid: 17, s: "#a07850", w: 0.4, d: "M4.3 13.2L5.5 3.4" }),
            held({ lift: 1, laid: 17, f: "#d0b070", s: "#8a6c3a", w: 0.15, d: "M5.1 2.4Q3.8 0 3.6 -2.8Q4.8 -2.4 5.6 -3Q6.7 -2.4 7.9 -2.6Q7.1 0 6.2 2.5Z" }),
            held({ lift: 1, laid: 17, s: "#8a6c3a", w: 0.18, d: "M5.3 2Q4.5 -0.2 4.3 -2.4M5.7 2Q5.6 -0.4 5.7 -2.7M6 2Q6.7 -0.2 7.3 -2.4" }),
            held({ lift: 1, laid: 17, f: "#6a4a2a", d: "M5.1 3.6L6.3 3.7L6.2 2.4L5.1 2.3Z" })] }),
    // a blue parka to below the belly, zipped, a drawstring at the hem with its two ends, a flapped pocket, sleeves to the
    // middle of the leg, its hood down at the nape; red hair, the ears standing through it, a side fringe over the brow and one long pointed
    // lock falling behind the ear to the shoulder; a strawberry in the paw
    "brazilian-anaerobic": () => ({ name: "Celestail", tags: ["common"], fur: "#ebdfcd", shade: "#cbbba4", stripes: false,
        body: [{ f: "#3c66b0", uv: true, low: true, d: "M-0.5 -0.6H21.2L21.4 11.8L16 12.2L10 12L4 12.2L-0.5 11.8Z" }, { s: "#5a84cc", w: 0.35, uv: true, d: "M5 0.2L12 0.4L18.6 0.2" },
            { s: "#2a4a86", w: 0.35, uv: true, low: true, d: "M-0.5 10.8L4 11.2L10 11L16 11.2L21.4 10.8M2.6 0.4L2.8 11.6M21.4 11.8L16 12.2L10 12L4 12.2L-0.5 11.8" },
            { f: "#2a4a86", uv: true, d: "M10.4 5.8H13.6V6.8L12 7.1L10.4 6.8Z" }, { s: "#2a4a86", w: 0.25, uv: true, d: "M10.4 6.8V9.2H13.6V6.8" },
            { s: "#f2eee6", w: 0.25, uv: true, low: true, d: "M3.4 11.2L3.6 13M4.2 11.2L4.6 12.8" }, { f: "#f2eee6", uv: true, low: true, d: ell(3.6, 13.1, 0.28, 0.3) + ell(4.6, 12.9, 0.28, 0.3) }],
        leg: [{ up: true, uv: true, f: "#3c66b0", d: "M-3 -4H24V11.8H-3Z" }, { hind: false, f: "#3c66b0", d: "M-3 -5.5H4.6V5.5H-3Z" }, { hind: false, s: "#2a4a86", w: 0.3, d: "M4.4 -4.4V4.4" },
            { hind: true, f: "#3c66b0", d: "M-3 -5.5H2.4V5.5H-3Z" }, { hind: true, sit: true, f: "#3c66b0", d: "M-3 -5.5H7.4V5.5H-3Z" }],
        behind: [{ f: "#d63a2a", s: "#8e1e14", w: 0.2, d: "M9.2 2.4Q12.6 3 13.2 6.6Q13.6 9.4 13.6 12.6Q12.6 9.8 11.8 7.8Q11 5.8 9.4 4.6Z" }, { s: "#8e1e14", w: 0.2, d: "M10.6 3.6Q12.4 5.6 12.8 9.6" },
            { f: "#3c66b0", s: "#2a4a86", w: 0.25, d: "M8.6 10.2Q11.6 8.4 13.6 10Q14.4 12 12.8 13.6Q10.6 14.2 9 13Z" }, { f: "#2a4a86", d: "M9.6 11Q11.6 9.8 13 10.8Q12.6 12.2 10.6 12.4Z" }],
        head: [{ f: "#d63a2a", s: "#8e1e14", w: 0.2, d: "M4.4 2.4Q5.2 0.6 7 0.4Q8.6 0.4 9.4 1.6Q9.8 2.6 9.4 3.6Q8.2 3.2 7 3.6Q5.4 4 3.8 5.2Q2.8 5.6 2 5.4Q3 4.6 3.6 3.6Q3.9 2.9 4.4 2.4Z" },
            { s: "#8e1e14", w: 0.2, d: "M8.8 1.8Q7 2 5.2 3.4M9 2.8Q7.4 2.8 5.6 4" }, { s: "#f06a4a", w: 0.25, d: "M5.4 1.6Q6.4 0.8 7.8 0.9" },
            { f: "#3c66b0", s: "#2a4a86", w: 0.2, d: "M1.4 10.2Q6.5 13.4 11.6 10.2L11.8 12.4Q6.5 15.4 1.2 12.4Z" }],
        top: [held({ f: "#d8283a", s: "#8a1420", w: 0.12, d: "M2.2 10.2Q3.4 9.6 4.4 10.2Q4.6 11.6 3.3 12.6Q2 11.6 2.2 10.2Z" }),
            held({ f: "#f6d878", d: oval(2.8, 10.9, 0.1, 0.13) + oval(3.7, 10.8, 0.1, 0.13) + oval(3.2, 11.6, 0.1, 0.13) + oval(3.9, 11.5, 0.1, 0.13) }),
            held({ f: "#3e8a3a", d: "M2.2 10.2Q2.6 9.4 3.3 9.9Q3.8 9.2 4.4 10.2Q3.3 10.6 2.2 10.2Z" }), held({ s: "#3e8a3a", w: 0.2, d: "M3.3 9.9L3.5 9.2" })] }),
    // a hide parka, its hood up with a thick ruff of pale fur round the face, fur at the hem and the cuffs; bone snow goggles
    // across the eyes, two slits; a lit lantern in the paw: a cage round the glass, a cap, a bail handle, a glow round it
    "java-anaerobic": () => ({ name: "Frostpurr", tags: ["common"], stripes: false,
        body: [{ f: "#6c5440", uv: true, low: true, d: "M-0.5 -0.6H21.2L21.4 11.6L16 12L10 11.8L4 12L-0.5 11.6Z" }, { s: "#8a6e54", w: 0.35, uv: true, d: "M4 0.3L11 0.5L18 0.3" },
            { s: "#4a3828", w: 0.3, uv: true, d: "M2.6 0.4L2.8 11M9 0.6L9.2 10.8M15 0.6L15.2 10.8" }, { s: "#e8dfcc", w: 1, uv: true, low: true, d: "M-0.5 11.2L4 11.6L10 11.4L16 11.6L21.4 11.2" }],
        leg: [{ up: true, uv: true, f: "#6c5440", d: "M-3 -4H24V11.6H-3Z" }, { hind: false, f: "#6c5440", d: "M-3 -5.5H5V5.5H-3Z" }, { hind: false, s: "#e8dfcc", w: 0.9, d: "M5 -5V5" },
            { hind: true, f: "#6c5440", d: "M-3 -5.5H2.4V5.5H-3Z" }, { hind: true, sit: true, f: "#6c5440", d: "M-3 -5.5H7.4V5.5H-3Z" }],
        behind: [{ f: "#2a1e16", d: HOOD + "L6.5 9Z" }],
        top: [{ f: "#6c5440", d: HOOD + HOODRIM + "Z" }, { s: "#4a3828", w: 0.25, d: "M7.4 1.8Q11.6 2.6 12.3 7.4" },
            { s: "#b0a48c", w: 1.6, d: "M9.4 13.4" + HOODRIM }, { s: "#e8dfcc", w: 1.2, d: "M9.4 13.4" + HOODRIM },
            { s: "#b0a48c", w: 0.2, d: "M10.9 11L11.6 11.3M11.2 8.6L11.9 8.6M10.8 5.6L11.4 5.2M9.2 3.6L9.6 2.9M6.4 2.8V2.1M3.6 3.6L3.2 3M2.2 5.6L1.5 5.3" },
            { f: "#d8ccb0", s: "#6a5a40", w: 0.2, d: "M2.2 5.6Q6.2 4.9 10 5.6L10 7.5Q6.2 7 2.2 7.4Z" }, { s: "#1a1410", w: 0.45, d: "M3.2 6.4Q4.3 6.1 5.4 6.4M7 6.3Q8.1 6 9.2 6.3" },
            held({ f: "#ffc860", o: 0.22, d: oval(3.2, 10.6, 2.8, 2.8) }), held({ s: "#3a3a40", w: 0.22, d: "M2 8.8Q3.2 7 4.4 8.8" }), held({ f: "#4a4a52", d: "M2.2 8.9H4.2L4.5 9.5H1.9Z" }),
            held({ f: "#ffd070", d: "M2.1 9.5H4.3Q4.8 10.9 4.3 12.1H2.1Q1.6 10.9 2.1 9.5Z" }), held({ f: "#fff2c0", d: oval(3.2, 10.9, 0.45, 0.7) }),
            held({ s: "#3a3a40", w: 0.2, d: "M2.1 9.5Q1.6 10.9 2.1 12.1M4.3 9.5Q4.8 10.9 4.3 12.1M3.2 9.5V12.1" }), held({ f: "#4a4a52", d: "M1.8 12.1H4.6V12.7H1.8Z" })] }),
    // an orange space suit in the café look's own orange (Twenty-two minutes: twentytwo), folds at the joints, a thigh
    // pocket, a brown harness and belt, a metal neck ring; a marshmallow toasted on a stick, its far end browned, as the look's own
    "kona-anaerobic": () => ({ name: "Outer Whisks", tags: ["common"], stripes: false, legs: ["#c8681e", "#ee8430"], sleeves: true,
        body: [{ f: "#ee8430", uv: true, d: "M-0.5 -0.6H21V10.6H-0.5Z" }, { s: "#f6a860", w: 0.35, uv: true, d: "M5 0.2L12 0.4L18.6 0.2" },
            { s: "#c0601e", w: 0.3, uv: true, d: "M6.4 1.4Q7 4 6.2 7M13.6 1.6Q14.4 4.6 13.8 7.4M4 8.4Q9 9.4 16 8.6" },
            { f: "#d8701e", s: "#c0601e", w: 0.2, uv: true, d: "M15.6 4.4H18.4V7.4H15.6Z" }, { s: "#c0601e", w: 0.2, uv: true, d: "M15.6 5.2H18.4" },
            { s: "#5a3a24", w: 0.95, uv: true, d: "M2.2 -0.6L2.4 10.6M9.6 -0.6L9.8 10.6M2.3 5H9.7" }, { s: "#8a5a3a", w: 0.65, uv: true, d: "M2.2 -0.6L2.4 10.6M9.6 -0.6L9.8 10.6M2.3 5H9.7" },
            { f: "#b8bcc4", s: "#5a3a24", w: 0.15, uv: true, d: "M9 4.3H10.4V5.7H9Z" }],
        leg: [{ up: true, uv: true, f: "#ee8430", d: "M-3 -4H24V10.6H-3Z" }, { hind: false, s: "#6a6e78", w: 0.6, d: "M8.4 -5V5" }],
        head: [{ f: "#8a909a", s: "#4e525a", w: 0.2, d: "M1.6 10.6Q6.5 13.1 11.4 10.6L11.5 11.7Q6.5 14.3 1.5 11.7Z" }, { s: "#c8ccd4", w: 0.22, d: "M2.4 11Q6.5 13.2 10.6 11" }],
        top: [held({ s: "#8a5a3a", w: 0.35, d: "M4.6 12.8L1.2 9.4" }), held({ f: "#f2e6c8", s: "#b08a5a", w: 0.15, d: "M0.5 7.36L-0.84 8.7L0.5 10.04L1.84 8.7Z" }),
            held({ f: "#a8642a", d: "M0.5 7.36L-0.84 8.7L-0.17 9.37L1.17 8.03Z" })] }),
    // a white hood up, its front edge drawn down to a point over the brow, falling into a short cape over the shoulders,
    // its back in a cool shadow and its edge clear (white on latte); a white coat over the whole back,
    // two tails at the haunch, its lower part in the cool shadow; a wide red sash over it round the waist, knotted, two ends hanging
    "almond-ghost-tabby": () => ({ name: "Assassin's Cream", tags: ["uncommon"], fur: "#5e4636", shade: "#463428", stripes: false, tail: { ring: "" },
        body: [{ f: "#f4f3ef", uv: true, low: true, d: "M-0.5 -0.6H5H10H15H21V10.6H-0.5ZM15.2 9.4L14.6 13.4L16.4 12.6L17.4 9.6ZM17.8 9.6L18.6 13.2L20.4 12.2L20.8 9.2Z" },
            { f: "#cdd2dc", uv: true, low: true, d: "M-0.5 7L5 7.4L10 7.2L15 7.4L21 7V10.6H-0.5ZM15.2 9.4L14.6 13.4L16.4 12.6L17.4 9.6ZM17.8 9.6L18.6 13.2L20.4 12.2L20.8 9.2Z" },
            { s: "#8c919c", w: 0.3, uv: true, d: "M-0.5 -0.6H21M-0.5 10.6H21" }, { s: "#8c919c", w: 0.25, uv: true, low: true, d: "M15.2 9.4L14.6 13.4L16.4 12.6L17.4 9.6M17.8 9.6L18.6 13.2L20.4 12.2L20.8 9.2" },
            { f: "#f4f3ef", uv: true, d: "M-0.5 -0.6H3H6H8.8L9.2 2.8L8.8 6.8L6.8 7.4L4.6 7.8L2.4 7.6L-0.5 7.2Z" }, { f: "#cdd2dc", uv: true, d: "M-0.5 5.6L3 6.1L6 6L9 5.2L8.8 6.8L6.8 7.4L4.6 7.8L2.4 7.6L-0.5 7.2Z" },
            { s: "#8c919c", w: 0.3, uv: true, d: "M-0.5 -0.6H8.8L9.2 2.8L8.8 6.8L6.8 7.4L4.6 7.8L2.4 7.6L-0.5 7.2" }, { s: "#cdd2dc", w: 0.3, uv: true, d: "M3 0.2L2.6 7.2M6 0.2L6.2 7.4" },
            { f: "#b8202c", uv: true, d: "M10.2 -0.6H12.8L13 10.6H10.4Z" }, { s: "#7a121a", w: 0.25, uv: true, d: "M10.2 -0.6L10.4 10.6M12.8 -0.6L13 10.6" }, { s: "#d84a50", w: 0.25, uv: true, d: "M11.5 -0.4L11.7 10.4" },
            { f: "#b8202c", s: "#7a121a", w: 0.2, uv: true, low: true, d: "M11 8.4L10.2 13.4L11.2 13.1L11.6 8.6ZM11.8 8.6L12.4 13L13.3 12.6L12.4 8.4Z" }, { f: "#9a1822", s: "#7a121a", w: 0.2, uv: true, d: ell(11.7, 8.2, 0.9, 0.8) }],
        leg: [{ up: true, uv: true, f: "#f4f3ef", d: "M-3 -4H24V10.6H-3Z" }, { up: true, uv: true, f: "#cdd2dc", d: "M-3 7L24 7V10.6H-3Z" },
            { up: true, uv: true, hind: false, f: "#f4f3ef", d: "M-0.5 -0.6H3H6H8.8L9.2 2.8L8.8 6.8L6.8 7.4L4.6 7.8L2.4 7.6L-0.5 7.2Z" }, { up: true, uv: true, hind: false, f: "#cdd2dc", d: "M-0.5 5.6L3 6.1L6 6L9 5.2L8.8 6.8L6.8 7.4L4.6 7.8L2.4 7.6L-0.5 7.2Z" }],
        head: [],
        behind: [{ f: "#9aa0ac", d: HOOD + "L6.5 9Z" }],
        top: [{ f: "#f4f3ef", d: HOOD + "C10 12.4 10.4 11.2 10.5 9.6C10.6 7.6 10.3 5.6 9.2 4.4C8.4 3.7 7.6 3.6 7 4L6.1 5.6L5.4 3.9C4.6 3.6 3.6 3.9 3 4.6C2.3 5.2 1.9 5.9 1.8 6.7Z" },
            { f: "#cdd2dc", d: "M11 3C12.2 4.4 12.8 6.4 12.7 8.2C12.6 10 12.2 11.4 11.6 12.4L10.6 12Q11.4 9.6 11.2 7Q11 4.8 9.8 3.4Z" },
            { s: "#8c919c", w: 0.3, d: "M1.3 6.6C1 5 1.4 3.6 2 2.6C1.7 1.4 1.9 0.1 2.4 0C3.2 -0.1 5 1.4 6.2 2C6.9 1.8 7.3 1.8 7.8 1.7C8.8 0.9 10.2 0 10.7 0.2C11.2 0.4 11.2 2 11 3C12.2 4.4 12.8 6.4 12.7 8.2C12.6 10 12.2 11.4 11.6 12.4" },
            { s: "#cdd2dc", w: 0.3, d: "M7.4 1.8Q10.2 2.4 11.2 4.4M6.2 5.1L6.6 2.4" },
            { s: "#8c919c", w: 0.35, d: "M9.4 13.4C10 12.4 10.4 11.2 10.5 9.6C10.6 7.6 10.3 5.6 9.2 4.4C8.4 3.7 7.6 3.6 7 4L6.1 5.6L5.4 3.9C4.6 3.6 3.6 3.9 3 4.6C2.3 5.2 1.9 5.9 1.8 6.7" },
            { f: "#f4f3ef", s: "#8c919c", w: 0.22, d: "M1.4 10.4Q6.5 13.4 11.6 10.4L12 12.6Q6.5 16 1 12.6Z" }, { s: "#cdd2dc", w: 0.3, d: "M2.4 12.2Q6.5 14.6 10.8 12.2" }] }),
    // a red bandana tied over the crown, the ears through, its folded edge over the brow, a pale print, knotted behind with
    // two ends; a spyglass held forward, two drawn brass tubes, a leather barrel and a brass lens end (the lantern at the hip did not read at 1x)
    "colombian-anaerobic": () => ({ name: "Tea of Thieves", tags: ["common"], stripes: false,
        top: [{ f: "#b82a2a", s: "#7a1616", w: 0.2, d: "M12.2 4.2Q13.6 5.6 13.4 7.6L12.6 7.2Q12.8 5.6 11.8 4.4ZM12.4 3.8Q14.2 4.2 14.8 6L14 6.2Q13.4 4.8 12.2 4.4Z" },
            { f: "#b82a2a", s: "#7a1616", w: 0.2, d: "M1.4 4.8Q1.2 2.6 3 1.8Q6.5 0.6 10 1.8Q11.8 2.6 11.6 4.6Q6.5 3.2 1.4 4.8Z" }, { s: "#7a1616", w: 0.35, d: "M1.6 4.4Q6.5 3 11.4 4.2" },
            { f: "#f2e4cc", d: ell(4, 2.8, 0.28, 0.28) + ell(6.4, 2, 0.28, 0.28) + ell(8.8, 2.6, 0.28, 0.28) + ell(5.2, 3.4, 0.2, 0.2) + ell(7.6, 3.2, 0.2, 0.2) },
            { f: "#b82a2a", s: "#7a1616", w: 0.2, d: ell(11.8, 3.8, 0.8, 0.7) },
            held({ f: "#c89a38", s: "#6a4a14", w: 0.12, d: "M4.93 12.33L3.73 11.73L3.47 12.27L4.67 12.87Z" }), held({ f: "#dcb04c", s: "#6a4a14", w: 0.12, d: "M3.79 11.62L2.19 10.82L1.81 11.58L3.41 12.38Z" }),
            held({ f: "#a87c28", d: "M3.93 11.61L3.73 11.51L3.29 12.4L3.48 12.5Z" }), held({ f: "#4a2e1c", s: "#24160c", w: 0.12, d: "M2.27 10.66L-0.5 9.19L-1.1 10.41L1.73 11.74Z" }),
            held({ s: "#7a5a40", w: 0.22, d: "M1.9 10.8L-0.4 9.6" }), held({ f: "#c89a38", s: "#6a4a14", w: 0.12, d: "M2.3 10.61L1.98 10.45L1.39 11.63L1.7 11.79ZM-0.16 9.29L-0.47 9.14L-1.13 10.46L-0.82 10.62Z" }),
            held({ f: "#dcb04c", s: "#6a4a14", w: 0.12, d: "M-0.45 9.1L-1.14 8.73L-1.86 10.17L-1.15 10.5Z" }), held({ s: "#f4d88a", w: 0.18, d: "M3.6 11.8L2.3 11.1M-0.6 9.15L-1.1 8.9" })] }),
    // a horned iron helmet over the ears: a round dome, its far side in shadow, a riveted rim, a spike on a knob on top, two
    // pale horns curving out and up from its sides; a wolf-grey fur mantle over the shoulders, a ragged edge and a few long locks
    "guatemalan-anaerobic": () => {
        // a cold wolf-grey mass of fur over the shoulders (OKLab L .645 against the coat .403, more than the helmet .532), its ragged lower edge in dark grey, a few long locks hanging past it, pale tips here and there (b1-furcape)
        const fur = [{ f: "#8a8e94", s: "#55585e", w: 0.3, d: "M-0.5 -0.8H2.5H5H7.5H10L10.6 1.2L9.8 2.4L10.8 3.6L9.4 4.2L9.8 5.8L8.4 5.2L8 7L6.8 5.8L6 7.4L5.2 6.2L4 7.8L3.4 6.2L2 7.2L1.6 5.8L0.2 6.8L-0.5 5.8Z" },
            { f: "#7e8288", s: "#55585e", w: 0.2, d: "M0.4 3Q0.6 6.4 1.6 9.6Q2 6.4 1.8 3.2ZM3.8 3.4Q4 7 5.2 10.2Q5.4 6.8 5 3.6ZM7.2 2.8Q7.4 5.6 8.4 8.4Q8.6 5.4 8.2 3Z" },
            { s: "#c8ccd0", w: 0.25, d: "M1.2 0.4Q1.8 1.8 1.4 3.2M4.6 0.2Q5.4 1.2 5 2.8M8.4 0.6Q8.6 2 9.2 3M2.8 3.6Q3.2 4.8 2.6 5.8M6.2 3Q6.4 4.6 7 5.2M1 6.2Q1.3 7.6 1.5 9M4.4 6.6Q4.8 8.2 5 9.6" }];
        return { name: "The Elder Scones", tags: ["common"], stripes: false,
        body: fur.map(m => Object.assign({ uv: true }, m)),
        leg: fur.map(m => Object.assign({ up: true, uv: true, hind: false }, m)),
        top: [{ f: "#e6dcc2", s: "#a8987a", w: 0.2, d: "M1.2 4.2Q-1 3.8 -1.8 1.6Q-2.2 0 -1.6 -1.4Q-1.2 0.2 -0.4 1Q0.3 1.8 1.1 2.4ZM11.8 4.2Q14 3.8 14.8 1.6Q15.2 0 14.6 -1.4Q14.2 0.2 13.4 1Q12.7 1.8 11.9 2.4Z" },
            { s: "#a8987a", w: 0.2, d: "M-1.6 1.2Q-0.9 1.2 -0.6 0.6M14.6 1.2Q13.9 1.2 13.6 0.6" },
            { s: "#44464e", w: 0.5, d: "M6.5 -1.4V-3.8" }, { f: "#6a6c74", s: "#9aa0ae", w: 0.15, d: ell(6.5, -1.8, 0.6, 0.45) },
            { f: "#6a6c74", s: "#9aa0ae", w: 0.2, d: "M0.8 5.2C0.6 1 1.6 -1.6 6.5 -1.6C11.4 -1.6 12.4 1 12.2 5.2Z" }, { f: "#4c4e56", d: "M8.6 -1.4C11.4 -1 12.4 1 12.2 5.2H9.8Q10.2 1.4 8.6 -1.4Z" },
            { s: "#a4a8b2", w: 0.35, d: "M2.2 3.4Q2.2 0.4 5 -0.8" }, { f: "#4c4e56", s: "#9aa0ae", w: 0.15, d: "M0.6 4.3H12.4V5.6H0.6Z" },
            { f: "#a4a8b2", d: ell(2.2, 4.95, 0.25, 0.25) + ell(5, 4.95, 0.25, 0.25) + ell(8, 4.95, 0.25, 0.25) + ell(10.8, 4.95, 0.25, 0.25) }] }; },
    // bone armour of laced plates in rows over the back and the shoulder, a leather strap across; an oversized greatsword
    // carried across the back (laid on it, stiff, so it turns with the back and never swings): a broad blade with a lit
    // edge, a wide cross-guard with a ring at each side, a long wrapped grip and a round pommel
    "costa-rican-anaerobic": () => { const P = (v0, v1, o) => Array.from({ length: 11 }, (_, i) => { const u = r2(-0.6 + i * 2 + o), x = r2(u + 1.9); return `M${u} ${v0}H${x}V${r2(v1 - 0.5)}Q${x} ${v1} ${r2(x - 0.5)} ${v1}H${r2(u + 0.5)}Q${u} ${v1} ${u} ${r2(v1 - 0.5)}Z`; }).join("");
        const S = "M8.23 -0.22M25.38 8.23"; // the sword's own bounds on every one of its marks, so all of them are laid stiff together (CatMoves layOut)
        return { name: "Mouser Hunter", tags: ["common"], stripes: false,
        body: [{ f: "#4a3626", uv: true, d: "M-0.5 -0.6H21V10.6H-0.5Z" }, { f: "#e4dac4", s: "#a89a7e", w: 0.2, uv: true, d: P(-0.6, 2.6, 0) + P(2.4, 5.4, 1) + P(5.2, 8.2, 0) },
            { s: "#7a3a2a", w: 0.3, uv: true, d: "M-0.5 2.5H21M-0.5 5.3H21" }, { s: "#3a2618", w: 0.8, uv: true, d: "M1.6 -0.6L6 10.6" },
            { s: "#4a4a52", w: 0.7, d: "M13.34 0.28L11.46 4.92" + S }, { s: "#4a4a52", w: 0.3, d: ell(13.5, 1.21, 0.5, 0.5) + ell(12.23, 4.36, 0.5, 0.5) + S }, { f: "#b8bec8", s: "#5a606c", w: 0.2, d: "M12.77 1.67L24.64 6.47L25.38 7.84L23.93 8.23L12.03 3.53Z" + S }, { s: "#7a808c", w: 0.35, d: "M12.72 2.62L24.12 7.23" + S }, { s: "#eef2f6", w: 0.25, d: "M13.05 2.05L24.55 6.7" + S }, { s: "#3a2418", w: 0.85, d: "M12.4 2.6L9.25 1.33" + S }, { s: "#6a4428", w: 0.55, d: "M12.4 2.6L9.25 1.33" + S }, { s: "#3a2418", w: 0.15, d: "M11.81 1.93L11.23 2.56M11.07 1.63L10.49 2.26M10.32 1.33L9.75 1.96" + S }, { f: "#6a6c74", s: "#3a3c44", w: 0.15, d: ell(8.78, 1.14, 0.55, 0.55) + S }],
        leg: [{ up: true, uv: true, hind: false, f: "#e4dac4", s: "#a89a7e", w: 0.2, d: P(-0.6, 2.6, 0) + P(2.4, 5.4, 1) }, { up: true, uv: true, hind: false, s: "#7a3a2a", w: 0.3, d: "M-3 2.5H24" }] }; },
    // a border guard's peaked cap: a stiff olive crown wider than its band, its far side in shadow, a dark band, a glossy
    // black peak (in the head's marks, with a cool edge, so it holds on espresso), no badge; a plain grey-olive coat over the
    // whole back, a dark collar, one row of buttons, no badge; a red rubber stamp held low in the paw, clear of the chin:
    // a round wooden handle on a neck, a red block
    "burundi-anaerobic": () => ({ name: "Papers, Fleas", tags: ["common"], stripes: false,
        body: [{ f: "#6c705a", uv: true, d: "M-0.5 -0.6H5H10H15H21V10.6H-0.5Z" }, { s: "#868a72", w: 0.35, uv: true, d: "M5 0.2L12 0.4L18.6 0.2" },
            { s: "#525642", w: 0.3, uv: true, d: "M3.6 0.4L3.8 10.4M12.4 0.8L12.6 10.4" }, { f: "#c8b070", s: "#7a6a3a", w: 0.1, uv: true, d: oval(4.4, 2.6, 0.32, 0.32) + oval(4.45, 5, 0.32, 0.32) + oval(4.5, 7.4, 0.32, 0.32) + oval(4.55, 9.6, 0.32, 0.32) }],
        leg: [{ up: true, uv: true, f: "#6c705a", d: "M-3 -4H24V10.6H-3Z" }, { hind: false, f: "#6c705a", d: "M-3 -5.5H5V5.5H-3Z" }, { hind: false, s: "#525642", w: 0.35, d: "M4.8 -4.6V4.6" }],
        head: [{ f: "#34362c", s: "#7a8496", w: 0.15, d: "M1.2 10.2Q6.5 13.2 11.8 10.2L12 11.8Q6.5 14.8 1 11.8Z" }, { f: "#53573f", s: "#6e7458", w: 0.2, d: "M0.4 1.4Q1.2 -0.8 6.5 -1.2Q11.8 -0.8 12.6 1.4L11.4 3H1.6Z" }, { f: "#3e4230", d: "M9.2 -0.8Q11.8 -0.6 12.6 1.4L11.4 3H9.6Q10.4 1.2 9.2 -0.8Z" },
            { s: "#6e7458", w: 0.3, d: "M1.4 1Q6.5 -0.8 11.6 1" }, { f: "#2a2c22", s: "#7a8496", w: 0.12, d: "M1.5 2.6H11.5V3.8H1.5Z" },
            { f: "#16161a", s: "#7a8496", w: 0.2, d: "M0.2 4Q3.6 3.2 8.2 3.8Q7.8 5 4.4 5.2Q1.6 5.2 0.2 4Z" }, { s: "#5c6270", w: 0.3, d: "M1.2 4.1Q3.6 3.6 6.4 3.9" }],
        top: [held({ f: "#c02028", s: "#6a1014", w: 0.15, d: "M0.06 11.79H2.94V12.89H0.06Z" }), held({ f: "#4a0c10", d: "M0.23 12.89H2.78V13.4H0.23Z" }),
            held({ f: "#c8a070", s: "#8a6440", w: 0.12, d: "M1.16 10.76H1.84V11.79H1.16Z" }), held({ f: "#d8b080", s: "#8a6440", w: 0.15, d: oval(1.5, 10.42, 0.77, 0.64) }),
            held({ s: "#f0d8b0", w: 0.2, d: "M1.08 10.17Q1.33 9.91 1.67 9.91" })] }),
    // ---- batch 2: ten more, the same way ----
    // a frock coat in a warm orange-brown to below the belly, closing down the front with two buttons, a seam at the waist and
    // a vent at the back, sleeves to the paw over a white cuff; its collar round the neck; a very tall black top hat, the
    // crown a little waisted, a contrasting tan band, the brim curled up at the sides (b2-tophat/c3, b2-frock/w1)
    "kenyan-french-press": () => ({ name: "Professor Latte-ton", tags: ["common"], fur: "#efe2c8", shade: "#d2c2a4", stripes: false, rimDark: "#8a8a96",
        body: [{ f: "#4a3020", uv: true, low: true, d: "M-0.5 -0.6H5H10H15H21.2L21.4 12.2L16 12.6L10 12.4L4 12.6L-0.5 12.2Z" }, { s: "#6a4a34", w: 0.35, uv: true, d: "M5 0.2L12 0.4L18.6 0.2" },
            { s: "#2a1a10", w: 0.3, uv: true, low: true, d: "M2.6 0.4L2.8 12.2M3 5.8L10 6.1L18 5.8M17.8 6.4L18 12.4M21.4 12.2L16 12.6L10 12.4L4 12.6L-0.5 12.2" },
            { night: 1, s: "#8a8a96", w: 0.35, uv: true, d: "M-0.5 -0.6H21" }, { f: "#c8a050", uv: true, d: ell(3.4, 3, 0.32, 0.32) + ell(3.45, 5, 0.32, 0.32) }],
        leg: [{ up: true, uv: true, f: "#4a3020", d: "M-3 -4H24V12.2H-3Z" }, { hind: false, f: "#4a3020", d: "M-3 -5.5H8V5.5H-3Z" }, { hind: false, s: "#2a1a10", w: 0.35, d: "M7.8 -5V5" },
            { hind: true, f: "#4a3020", d: "M-3 -5.5H2.4V5.5H-3Z" }, { hind: true, sit: true, f: "#4a3020", d: "M-3 -5.5H7.4V5.5H-3Z" }],
        head: [{ f: "#4a3020", s: "#8a8a96", w: 0.2, d: "M0.8 10Q1.4 12.8 6.4 14Q11.6 12.8 12.2 10L10.8 10.4Q10 12.4 6.4 13.2Q3 12.4 2.2 10.4Z" },
            { f: "#d8782a", s: "#9a4e14", w: 0.15, d: "M2.2 10.4Q3 12.4 6.4 13.2Q10 12.4 10.8 10.4Q6.5 12.4 2.2 10.4Z" },
            { f: "#1c1a1e", s: "#7a8496", w: 0.2, d: "M3.7 4Q4.2 0.4 3.3 -3.2Q6.5 -3.8 9.7 -3.2Q8.8 0.4 9.3 4Z" }, { f: "#0e0d10", d: "M8.2 -3.5Q9 -3.4 9.7 -3.2Q8.8 0.4 9.3 4H8.2Q8.7 0.4 8.2 -3.5Z" },
            { s: "#4a4c56", w: 0.3, d: "M4.4 -2.6Q4.8 0.4 4.4 3.4" }, { f: "#d08a42", s: "#7a4a1e", w: 0.15, d: "M3.85 2.2Q6.5 2.6 9.15 2.2L9.3 3.6Q6.5 4 3.7 3.6Z" },
            { f: "#1c1a1e", s: "#7a8496", w: 0.2, d: "M1.2 4.4Q0.9 3.1 2.1 3.4Q6.5 4.4 10.9 3.4Q12.1 3.1 11.8 4.4Q11 5.2 6.5 5.3Q2 5.2 1.2 4.4Z" }] }),
    // a yellow tracksuit, one black stripe down the flank and down each leg, a zip down the front; a stand-up collar with a
    // black edge; a katana held up: a long gently curved blade, a small round black guard, a dark wrapped grip (b2-tracksuit/w4, w3; b2-katana/w2, w1)
    "java-french-press": () => ({ name: "Krill Bill", tags: ["common"], stripes: false, legs: ["#d8a810", "#f2c21a"], sleeves: true,
        body: [{ f: "#f2c21a", uv: true, d: "M-0.5 -0.6H5H10H15H21V10.6H-0.5Z" }, { s: "#f8dc6a", w: 0.35, uv: true, d: "M5 0.2L12 0.4L18.6 0.2" },
            { f: "#141418", uv: true, d: "M-0.5 4.5L5 4.7L10 4.7L15 4.7L21 4.5V5.9L15 6.1L10 6.1L5 6.1L-0.5 5.9Z" }, { s: "#b88a0a", w: 0.3, uv: true, d: "M2.6 0.4L2.8 10.4" }],
        leg: [{ up: true, uv: true, f: "#f2c21a", d: "M-3 -4H24V10.6H-3Z" }, { up: true, uv: true, f: "#141418", d: "M-3 4.5H24V5.9H-3Z" }, { s: "#141418", w: 1.1, d: "M-3 0H9.2" }],
        head: [{ f: "#f2c21a", s: "#b88a0a", w: 0.2, d: "M1.4 10.2Q6.5 13 11.6 10.2L11.8 12Q6.5 15 1.2 12Z" }, { s: "#141418", w: 0.45, d: "M1.3 10.4Q6.5 13.2 11.7 10.4" }, { s: "#b88a0a", w: 0.3, d: "M6.5 12.6V13.9" }],
        top: [held({ s: "#1c1c22", w: 0.7, d: "M5.5 12.95L3.95 12.55" }), held({ s: "#d8d0b8", w: 0.2, d: "M5.3 12.7L5.1 13.1M4.9 12.6L4.7 13M4.5 12.5L4.3 12.9" }),
            held({ f: "#e6eaf0", s: "#5a606c", w: 0.15, d: "M3.55 12.3Q0 12.1 -3.6 11.1Q-0.2 12.6 3.55 12.75Z" }), held({ s: "#ffffff", w: 0.15, d: "M3.1 12.4Q0 12.25 -3 11.35" }),
            held({ f: "#1a1a1e", s: "#c8a040", w: 0.15, d: oval(3.75, 12.52, 0.3, 0.62) })] }),
    // a yellow scuba tank laid along the back as one stiff piece (a darker lower half, a light along its top, two black bands,
    // the valve and its knob at the front), a black harness strap from each band down the flank; a round mask: a black rubber
    // skirt round one oval glass, a thin steel rim, its strap back round the head; flippers for hind feet and blue gloves
    // (b2-tank/w1, w2; b2-mask/w1, c4; b2-fins/c4)
    "nicaraguan-anaerobic": () => { const T = "M8.1 2.5M22.3 5.5"; // the tank's own bounds on each of its marks, laid stiff together
        return { name: "Subnauticat", tags: ["common"], stripes: false, paw: "#2a6ab8", planOver: { legs: { foot: "paw", fore: "flipper", paw: 1.3 } },
        body: [{ s: "#141418", w: 0.6, uv: true, d: "M7 -0.2L6.4 9.6M12.6 -0.2L13.2 9.6" },
            { f: "#f0c020", s: "#7a5a0a", w: 0.25, d: "M11 2.7H21Q22.2 2.7 22.2 4Q22.2 5.3 21 5.3H11Q9.8 5.3 9.8 4Q9.8 2.7 11 2.7Z" + T },
            { f: "#c8960e", d: "M9.9 4.3H22.1Q22 5.3 21 5.3H11Q10 5.3 9.9 4.3Z" + T }, { s: "#fff0a0", w: 0.35, d: "M11 3.2H20.8" + T },
            { s: "#141418", w: 0.55, d: "M13 2.65V5.35M18.6 2.65V5.35" + T }, { f: "#5a5e66", d: "M8.9 3.5H9.9V4.5H8.9Z" + T }, { f: "#2a2c32", s: "#8a8e96", w: 0.15, d: ell(8.6, 4, 0.5, 0.55) + T }],
        head: [{ s: "#1e2228", w: 0.7, d: "M9.9 6.2L12.6 5.4M2.6 6.4L1.2 5.6" }],
        top: [{ f: "#9ad8e8", o: 0.4, d: ell(6.2, 6.5, 3.5, 2.1) }, { s: "#1e2228", w: 0.8, d: ell(6.2, 6.5, 3.6, 2.2) }, { s: "#c8ccd4", w: 0.3, d: ell(6.2, 6.5, 3.1, 1.75) },
            { s: "#ffffff", w: 0.3, o: 0.8, d: "M4 5.6L5.2 4.9" }] }; },
    // a loose oatmeal bathrobe to the floor, its shawl collar a darker band round the neck and down the front, a belt round
    // the waist knotted with two ends hanging, wide sleeves to the middle of the leg; a dark blue bowling ball held low and
    // forward: three finger holes, one highlight, a cool rim for a dark ground (b2-bathrobe/c2, w1; b2-bowling/w4, w3)
    "brazilian-french-press": () => ({ name: "The Big Lebrewski", tags: ["common"], stripes: false,
        body: [{ f: "#d6c8ae", uv: true, low: true, d: "M-0.5 -0.6H5H10H15H21V10.4L18 10.2L15 11.4L10 12L4 12.4L-0.5 12.2Z" }, { s: "#8a7656", w: 0.35, uv: true, d: "M-0.5 -0.6H21" },
            { s: "#5e4c32", w: 0.5, uv: true, low: true, d: "M21 10.4L18 10.2L15 11.4L10 12L4 12.4L-0.5 12.2" },
            { f: "#8e7454", uv: true, low: true, d: "M-0.5 -0.6H1.8Q3.4 3 3.6 7L3.8 12.4H2.2L2 7Q1.6 3.4 -0.5 1.8Z" },
            { f: "#8e7454", uv: true, d: "M8.8 -0.6H10.4L10.6 10.6H9Z" }, { f: "#8e7454", s: "#5e4c32", w: 0.2, uv: true, low: true, d: "M9.6 6.2L9 12.8L10 12.7L10.3 6.4Z" },
            { f: "#7a6246", s: "#5e4c32", w: 0.2, uv: true, d: ell(9.8, 5.9, 0.9, 0.8) }],
        leg: [{ up: true, uv: true, hind: false, f: "#d6c8ae", d: "M-3 -4H24V12.2H-3Z" }, { up: true, uv: true, hind: true, f: "#d6c8ae", d: "M-3 -4H24V10.4H-3Z" },
            { up: true, uv: true, hind: true, s: "#5e4c32", w: 0.5, d: "M-3 10.4H24" },
            { hind: false, f: "#d6c8ae", d: "M-3 -6H5.4V6H-3Z" }, { hind: false, f: "#e6dcca", d: "M4 -6H5.4V6H4Z" }, { hind: false, s: "#8a7656", w: 0.35, d: "M5.4 -5.6V5.6" }],
        head: [{ f: "#8e7454", s: "#5e4c32", w: 0.2, d: "M0.8 10Q1.4 12.8 6.4 14Q11.6 12.8 12.2 10L10.8 10.4Q10 12.4 6.4 13.2Q3 12.4 2.2 10.4Z" }],
        top: [held({ f: "#1e2a5a", s: "#8a9ac0", w: 0.15, d: oval(0.4, 12.1, 1.35, 1.35) }), held({ f: "#34488a", d: "M-0.6 11.4Q0.4 10.9 1.2 11.6Q0.2 11.8 -0.6 11.4Z" }),
            held({ f: "#06060c", d: oval(0.05, 11.45, 0.22, 0.22) + oval(0.8, 11.45, 0.22, 0.22) + oval(0.6, 12.75, 0.24, 0.24) }), held({ s: "#ffffff", w: 0.2, o: 0.85, d: "M-0.5 11.6Q-0.6 12.4 -0.1 12.9" })] }),
    // a dark indigo kimono over the back and the legs, a cool edge on a dark ground; a wide shallow straw kasa low over the
    // ears, woven rings round it, its far side in shade, the dark rim under it; a long pale scarf round the neck, one end
    // laid back over the shoulder and down the flank, a cool shadow and a clear edge; a sheathed katana at the hip, hilt
    // forward: red lacquer, a gold guard, a white-wrapped grip (b2-kasa/w1, w4; b2-scarf/w2; b2-katana/w3)
    "ethiopian-french-press": () => ({ name: "Ghost of Sushima", tags: ["common"], stripes: false, legs: ["#24262f", "#2c2e3a"], sleeves: true, rimDark: "#8a8ca8",
        body: [{ f: "#2c2e3a", uv: true, d: "M-0.5 -0.6H5H10H15H21V10.6H-0.5Z" }, { s: "#40445a", w: 0.35, uv: true, d: "M5 0.2L12 0.4L18.6 0.2" }, { night: 1, s: "#8a8ca8", w: 0.35, uv: true, d: "M-0.5 -0.6H21" },
            { s: "#5a1e1a", w: 0.9, uv: true, d: "M6.4 4.6L16.6 7.4" }, { s: "#a8382e", w: 0.5, uv: true, d: "M6.4 4.6L16.6 7.4" }, { s: "#ece6da", w: 0.7, uv: true, d: "M5.8 4.4L2.6 3.4" },
            { f: "#d8a830", s: "#6a4a14", w: 0.15, uv: true, d: "M5.6 3.6L6.6 3.9L6.3 5.2L5.3 4.9Z" },
            { f: "#ece6da", s: "#8c919c", w: 0.25, uv: true, d: "M-0.5 -0.6L2 -0.6L4.4 -0.2L6.2 1L7.2 3L7.8 6.2L8.4 9L6.9 9.4L6.2 6.6L5.4 3.8L4 2.2L2 1.6L-0.5 1.6Z" },
            { s: "#b8bcc6", w: 0.3, uv: true, d: "M4.6 1L6 2.6L6.8 5.6" }],
        leg: [{ up: true, uv: true, f: "#2c2e3a", d: "M-3 -4H24V10.6H-3Z" }],
        head: [{ f: "#ece6da", s: "#8c919c", w: 0.22, d: "M1.4 10.2Q6.5 13.2 11.6 10.2L11.9 12.2Q6.5 15.4 1.1 12.2Z" }, { s: "#b8bcc6", w: 0.3, d: "M2.4 12Q6.5 14.4 10.8 12" },
            { f: "#c9a866", s: "#7a6236", w: 0.2, d: "M-2.8 4.4L6.5 -1.9L15.8 4.4Q6.5 5.8 -2.8 4.4Z" }, { f: "#a88848", d: "M6.5 -1.9L15.8 4.4Q12.6 5 9.4 5.2Z" },
            { f: "#6a5430", d: "M-2.8 4.4Q6.5 5.8 15.8 4.4Q6.5 6.6 -2.8 4.4Z" }, { s: "#8a6c38", w: 0.25, d: "M-0.6 2.9Q6.5 4.2 13.6 2.9M1.8 1.3Q6.5 2.2 11.2 1.3M4.2 -0.3Q6.5 0.2 8.8 -0.3" },
            { f: "#8a6c38", d: ell(6.5, -1.9, 0.45, 0.3) }] }),
    // a tan pith helmet: a round dome, its far side in shade, a pleated band, a brim sloping down front and back, a button on
    // top; a miner's lamp on the brow, a bright lens in a dark case and a glow round it; a plain red neckerchief knotted at the
    // throat, its point down (the rope across the body read as a scratch at 1x and is dropped) (b2-pith/w3; b2-headlamp/w3)
    "colombian-french-press": () => ({ name: "Spelunkitty", tags: ["common"], stripes: false,
        top: [{ f: "#c0392b", s: "#7a1e16", w: 0.25, d: "M2.4 10.6Q6.4 12 10.4 10.6L6.6 14.2Z" }, { s: "#e06a5a", w: 0.2, d: "M3.6 11.3Q6.4 12.2 9.2 11.3" },
            { f: "#a02a20", s: "#7a1e16", w: 0.2, d: "M9.4 10.4L11.2 10.9L10.8 12L9.6 11.6Z" },
            { f: "#d8bc88", s: "#8a6a3a", w: 0.2, d: "M1.6 4.3C1.4 0.4 3.4 -1.6 6.5 -1.6C9.6 -1.6 11.6 0.4 11.4 4.3Z" }, { f: "#b89a68", d: "M8.2 -1.4C10.4 -0.8 11.6 1 11.4 4.3H9.6Q10 0.8 8.2 -1.4Z" },
            { f: "#a88a5c", d: "M1.5 2.6Q6.5 3.4 11.5 2.6L11.45 4.3Q6.5 5.1 1.55 4.3Z" }, { s: "#c4a674", w: 0.2, d: "M1.6 3.1Q6.5 3.9 11.4 3.1M1.6 3.7Q6.5 4.5 11.4 3.7" },
            { f: "#cdb07c", s: "#7a6038", w: 0.25, d: "M-1.4 5.7Q-0.4 3.9 1.6 4.2Q6.5 5 11.4 4.2Q13.4 4 14.4 5.3Q13 5.7 11 5.3Q6.5 6 2 5.5Q0.2 5.7 -1.4 5.7Z" },
            { f: "#a88a5c", d: ell(6.5, -1.7, 0.6, 0.35) }, { f: "#ffe680", o: 0.3, d: ell(5.4, 2.8, 2.2, 1.8) }, { f: "#3a3a40", s: "#8a8e96", w: 0.15, d: ell(5.4, 2.9, 1.1, 1.05) },
            { f: "#fff4b0", d: ell(5.3, 2.9, 0.65, 0.62) }] }),
    // a short black leather jacket over the back, open over the chest, a cool edge on a dark ground; a small silver cross on a
    // chain at the throat; a wooden stake held point up and forward, three facets to its point; a small crossbow slung across
    // the back, laid stiff: a wooden stock, a dark bow at its front, the pale string (b2-crossbow/w3, w1)
    "magnolia-ghost-tabby": () => ({ name: "Fluffy the Vampire Slayer", tags: ["uncommon"], stripes: false, tail: { ring: "" },
        body: [{ f: "#1e1c20", uv: true, d: "M-0.5 -0.6H5H10H15H21V8.4L15 8.8L10 8.6L5 8.8L-0.5 8.4Z" }, { f: "#f5e1d8", uv: true, d: "M-0.5 1.4Q1 1.8 1.6 4L1.8 8.6H-0.5Z" },
            { s: "#4a4852", w: 0.35, uv: true, d: "M5 0.2L12 0.4L18.6 0.2M1.6 4L1.8 8.6" }, { s: "#5a5862", w: 0.3, uv: true, d: "M-0.5 8.4L5 8.8L10 8.6L15 8.8L21 8.4" }, { night: 1, s: "#8a8ca8", w: 0.35, uv: true, d: "M-0.5 -0.6H21" }],
        leg: [{ up: true, uv: true, f: "#1e1c20", d: "M-3 -4H24V8.4H-3Z" }, { hind: false, f: "#1e1c20", d: "M-3 -5.5H4.4V5.5H-3Z" }],
        head: [{ f: "#1e1c20", s: "#7a8496", w: 0.2, d: "M0.8 10Q1.4 12.6 4.4 13.6L4.8 12.6Q2.8 11.8 2.2 10.2ZM12.2 10Q11.6 12.6 8.6 13.6L8.2 12.6Q10.2 11.8 10.8 10.2Z" },
            { s: "#c8ccd4", w: 0.25, d: "M4 11.6Q6.5 12.8 9 11.6" }, { f: "#e8ecf2", s: "#6a707a", w: 0.12, d: "M6.25 12.2H6.75V13.9H6.25ZM5.7 12.6H7.3V13.05H5.7Z" }],
        top: [held({ f: "#c09060", s: "#5a3a1e", w: 0.12, d: "M3 11.9L3.1 12.4L0.6 12.1L-0.6 11.6L0.7 11.6Z" }), held({ f: "#9a6c40", d: "M3.05 12.15L3.1 12.4L0.6 12.1L-0.6 11.6L0.65 11.85Z" }),
            held({ s: "#e0b888", w: 0.12, d: "M2.9 12L0.8 11.75" })] }),
    // a black flat-crowned hat with a very wide flat brim; a black mask over the eyes, its ties behind; a black cape from a
    // stand-up collar over the whole back, falling to the floor and flaring out past the rump in folds, a cool edge; black
    // boots; a rapier held low and forward: a thin blade, a swept gold hilt (b2-cordobes/w1; b2-cape/w4; b2-rapier/w2)
    "honey-ghost-tabby": () => ({ name: "The Mask of Purro", tags: ["uncommon"], stripes: false, tail: { ring: "" }, rimDark: "#8a8ca8",
        body: [{ f: "#18161a", uv: true, low: true, d: "M-0.5 -0.6H5H10H15H21L22.6 6L23 12.4L19.4 12.8L16 12.4L12 12.8L8 12.4L4 12.8L-0.5 12.4Z" },
            { s: "#3a3844", w: 0.3, uv: true, low: true, d: "M8 2L7.6 12.4M13.4 1.6L13.8 12.6M19 1.4L20.6 12.6" }, { night: 1, s: "#8a8ca8", w: 0.35, uv: true, low: true, d: "M-0.5 -0.6H21L22.6 6L23 12.4L19.4 12.8L16 12.4L12 12.8L8 12.4L4 12.8L-0.5 12.4" }],
        leg: [{ up: true, uv: true, f: "#18161a", d: "M-3 -4H24V12.4H-3Z" }, { hind: true, sit: true, f: "#18161a", d: "M-3 -5.5H7.4V5.5H-3Z" }, { f: "#18161a", d: "M4.4 -5.5H10V5.5H4.4Z" }, { s: "#4a4852", w: 0.3, d: "M4.6 -5V5" }],
        behind: [{ f: "#18161a", s: "#6a7486", w: 0.2, d: "M8.4 10Q11.6 7.2 13.6 8.6Q14 11.4 12.4 13.6L9.4 12.8Z" }],
        head: [{ f: "#18161a", d: "M1 5.5Q6.5 4.4 12 5.5L11.8 7.9Q9.6 7.2 7.6 7.8Q6.5 7 5.4 7.8Q3.4 7.2 1.2 7.9Z" }, { f: "#18161a", d: "M11.6 5.6L13.6 5.2L13.2 6.4L14 7.6L11.8 7.2Z" },
            { f: "#18161a", s: "#7a8496", w: 0.2, d: "M1.2 10.2Q6.5 12.8 11.8 10.2L12 11.6Q6.5 14.4 1 11.6Z" },
            { f: "#18161a", s: "#7a8496", w: 0.2, d: "M3.5 3.6L3.6 0.2Q6.5 -0.2 9.4 0.2L9.5 3.6Z" }, { f: "#3a3842", d: "M3.5 2.6H9.5V3.4H3.5Z" },
            { f: "#18161a", s: "#7a8496", w: 0.2, d: "M-2.6 3.6H15.6Q16.2 4 15.6 4.5H-2.6Q-3.2 4 -2.6 3.6Z" }],
        top: [held({ s: "#dfe4ea", w: 0.22, d: "M3.6 12.5L-3.2 12.9" }), held({ s: "#5a606c", w: 0.12, d: "M3.6 12.7L-3.2 13" }), held({ s: "#c8a040", w: 0.25, d: "M3.9 11.4L3.7 13.4M3.7 11.6Q5.2 12.2 4.8 13.2Q4.2 13.7 3.6 13.4" }),
            held({ s: "#3a2418", w: 0.45, d: "M3.9 12.6L5 12.5" }), held({ f: "#c8a040", d: oval(5.2, 12.5, 0.28, 0.28) })] }),
    // a plain black suit over the back and the legs, narrow lapels over a white shirt front, a narrow black tie; a black
    // trilby, the crown pinched, a narrow brim and a dark band; dark glasses in a thick black frame (b2-trilby/w2;
    // b2-shades/w2; b2-blazer/w1)
    "cardamom-ghost-tabby": () => ({ name: "The Mews Brothers", tags: ["uncommon"], stripes: false, tail: { ring: "" }, legs: ["#121218", "#1a1a22"], sleeves: true, rimDark: "#7a8496",
        body: [{ f: "#1a1a22", uv: true, d: "M-0.5 -0.6H5H10H15H21V10.6H-0.5Z" }, { s: "#30303a", w: 0.4, uv: true, d: "M5 0.3L12 0.5L18.6 0.3M12.2 0.8L12.4 10.4" },
            { f: W, uv: true, d: "M-0.5 1.6Q1.2 2 1.8 4.2L2 10.6H-0.5Z" }, { f: "#141418", uv: true, d: "M0.1 1.8L0.5 1.9L0.7 8.6L0.2 9.2L-0.3 8.6Z" },
            { f: "#24242e", uv: true, d: "M-0.5 -0.6H1.4L2.2 0.6Q3.4 3.2 3.2 6.4L2.9 10.6H2L1.8 4.2Q1.2 2 -0.5 1.6Z" }, { night: 1, s: "#7a8496", w: 0.35, uv: true, d: "M-0.5 -0.6H21" }],
        leg: [{ up: true, uv: true, f: "#1a1a22", d: "M-3 -4H24V10.6H-3Z" }],
        head: [{ f: "#24242e", d: "M0.6 10.2Q1.2 13 6.4 14.1Q11.6 13 12.4 10.2L10.6 10.4L6.45 14L2.4 10.4Z" }, { f: W, s: "#c8ccd4", w: 0.15, d: "M2.4 10.4Q6.5 11.4 10.6 10.4L6.45 14Z" },
            { night: 1, s: "#9a9cb4", w: 0.3, d: "M1.4 11Q2.4 13 5.4 13.8M11.6 11Q10.6 13 7.6 13.8" }, { f: "#0e0e12", d: "M6.1 10.9H6.8L6.9 13.2L6.45 13.8L6 13.2Z" },
            { f: "#16161c", s: "#7a8496", w: 0.2, d: "M3.6 3.8Q3.2 1.2 4 0Q5.2 -0.6 6.5 0Q7.8 -0.6 9 0Q9.8 1.2 9.4 3.8Z" }, { f: "#0c0c10", d: "M6.5 0Q7.8 -0.6 9 0Q9.8 1.2 9.4 3.8H7.8Q8.2 1.8 6.5 0Z" },
            { f: "#34343e", d: "M3.55 2.8H9.45V3.7H3.55Z" }, { s: "#4a4c58", w: 0.25, d: "M6.5 0.2V1.4" },
            { f: "#16161c", s: "#7a8496", w: 0.2, d: "M2.2 3.8Q6.5 3.2 10.8 3.8Q11 4.7 9.8 4.7Q6.5 4.4 3.2 4.7Q2 4.7 2.2 3.8Z" },
            { night: 1, s: "#8a94a6", w: 0.3, d: "M3.6 3.5Q3.2 1.2 4 0Q5.2 -0.6 6.5 0Q7.8 -0.6 9 0Q9.8 1.2 9.4 3.5M2.2 3.8Q2 4.7 3.2 4.7Q6.5 4.4 9.8 4.7Q11 4.7 10.8 3.8" }],
        top: [{ f: "#0e0e12", s: "#5c6270", w: 0.2, d: "M2.2 5.4H10.8V6.3L10.2 8H7.5L6.9 6.5H6.1L5.5 8H2.8L2.2 6.3Z" }, { s: "#0e0e12", w: 0.5, d: "M2.4 5.6L1.1 4.9M10.6 5.6L11.9 4.9" }, { s: "#0e0e12", w: 0.7, d: "M2.1 5.5H10.9" },
            { s: "#ffffff", w: 0.3, o: 0.5, d: "M3.4 6.2L4 7.2M7.8 6.2L8.4 7.2" }] }),
    // a pastel pink jacket over the back, its sleeves pushed up to the middle of the leg with a rolled cuff, a patch pocket,
    // open over a plain teal tee; a teal crew neck inside pink lapels; aviator sunglasses, dark teardrop lenses in a thin gold
    // rim (b2-blazer/w2; b2-shades/w3)
    "costa-rican-french-press": () => ({ name: "Miami Mice", tags: ["common"], stripes: false,
        body: [{ f: "#f2b4c4", uv: true, d: "M-0.5 -0.6H5H10H15H21V9.2L15 9.4L10 9.4L5 9.4L-0.5 9.2Z" }, { s: "#b86a84", w: 0.35, uv: true, d: "M-0.5 -0.6H21" },
            { s: "#a85a74", w: 0.5, uv: true, d: "M21 9.2L15 9.4L10 9.4L5 9.4L-0.5 9.2" },
            { f: "#2aa8a8", uv: true, d: "M-0.5 0.6Q1.8 1.2 2.6 4.4L2.8 10.6H-0.5Z" }, { f: "#d886a0", s: "#a85a74", w: 0.2, uv: true, d: "M-0.5 -0.6H1.8L3 0.4Q4.4 3.4 4.2 6.6L4 9.3H2.8L2.6 4.4Q1.8 1.2 -0.5 0.6Z" },
            { s: "#fad0da", w: 0.35, uv: true, d: "M6 0.2L12 0.4L18.6 0.2" }],
        leg: [{ up: true, uv: true, f: "#f2b4c4", d: "M-3 -4H24V9.2H-3Z" }, { up: true, uv: true, s: "#a85a74", w: 0.5, d: "M-3 9.2H24" },
            { hind: false, f: "#f2b4c4", d: "M-3 -5.5H2.6V5.5H-3Z" }, { hind: false, f: "#d886a0", d: "M2.6 -5.6H3.8V5.6H2.6Z" }, { hind: false, s: "#a85a74", w: 0.4, d: "M3.8 -5.4V5.4" }],
        head: [{ f: "#2aa8a8", d: "M2.2 10.4Q6.5 11.4 10.8 10.4L6.45 14Z" }, { f: "#d886a0", s: "#a85a74", w: 0.2, d: "M0.6 10.2Q1.2 13 6.4 14Q11.6 13 12.4 10.2L10.8 10.4L6.45 14L2.2 10.4Z" },
            { s: "#f2b4c4", w: 0.25, d: "M1.2 10.6Q2 12.6 5 13.6M11.8 10.6Q11 12.6 8 13.6" }],
        top: [{ f: "#26323e", o: 0.92, d: "M2.5 5.8H5.9Q6.1 8.4 4.2 8.4Q2.4 8.2 2.5 5.8ZM6.9 5.8H10.3Q10.4 8.2 8.6 8.4Q6.7 8.4 6.9 5.8Z" },
            { s: "#d8b048", w: 0.3, d: "M2.5 5.8H5.9Q6.1 8.4 4.2 8.4Q2.4 8.2 2.5 5.8ZM6.9 5.8H10.3Q10.4 8.2 8.6 8.4Q6.7 8.4 6.9 5.8ZM5.9 5.9Q6.4 5.6 6.9 5.9M5.9 5.4H6.9M2.5 5.9L1.3 5.3M10.3 5.9L11.6 5.3" },
            { s: "#ffffff", w: 0.25, o: 0.6, d: "M3.2 6.4L3.8 7.4M7.6 6.4L8.2 7.4" }] }),
    // ---- batch 3: the same way ----
    // a green tunic over the back, its hem cut in points, a brown belt and buckle, sleeves to the middle of the leg; a pointed
    // green felt cap, the point swept back, a dark cord round the band, a long red feather at its side; a large leather quiver
    // laid stiff on the back, three clear fletchings fanned out of its mouth, red, white, red (the bow did not read at 1x
    // and is dropped) (b3-feathercap/w2, w5; b3-quiver/w2)
    "mexican-french-press": () => { const Q = "M10.6 -1.9M18 7.9"; // the quiver's own bounds on each of its marks, laid stiff together
        return { name: "Robin Hoodie", tags: ["common"], fur: "#d8a868", shade: "#b88848", stripes: false,
        body: [{ f: "#2f6a34", uv: true, low: true, d: "M-0.5 -0.6H5H10H15H21V10.4L19 11.4L17 10.4L15 11.4L13 10.4L11 11.4L9 10.4L7 11.4L5 10.4L3 11.4L1 10.4L-0.5 11Z" },
            { s: "#4a8a48", w: 0.35, uv: true, d: "M5 0.2L12 0.4L18.6 0.2" }, { s: "#1e4a22", w: 0.3, uv: true, low: true, d: "M21 10.4L19 11.4L17 10.4L15 11.4L13 10.4L11 11.4L9 10.4L7 11.4L5 10.4L3 11.4L1 10.4L-0.5 11" },
            { f: "#6a4422", uv: true, d: "M8.8 -0.6H10.2L10.4 10.6H9Z" }, { f: "#d8b048", s: "#7a5a18", w: 0.15, uv: true, d: "M9 5H10.2V6.4H9Z" },
            { f: "#7a4a24", s: "#3a2210", w: 0.3, d: "M10.85 6.51L14.65 0.71L16.15 1.69L12.35 7.49Z" + Q }, { s: "#c89a5a", w: 0.5, d: "M14.65 0.71L16.15 1.69" + Q }, { s: "#e8dcc0", w: 0.3, d: "M14.94 0.9L15.13 0.44M15.4 1.2L15.67 0.78M15.86 1.5L16.21 1.14" + Q },
            { f: "#d84a3a", s: "#6a1a12", w: 0.2, d: "M15.13 0.44L16.02 -0.28L15.97 -1.6L15 -0.7Z" + Q }, { f: "#f6f0e4", s: "#6a5a4a", w: 0.2, d: "M15.67 0.78L16.68 0.25L16.88 -1.06L15.76 -0.36Z" + Q }, { f: "#d84a3a", s: "#6a1a12", w: 0.2, d: "M16.21 1.14L17.3 0.81L17.74 -0.44L16.51 0.04Z" + Q }],
        leg: [{ up: true, uv: true, f: "#2f6a34", d: "M-3 -4H24V10.4H-3Z" }, { hind: false, f: "#2f6a34", d: "M-3 -5.5H4.4V5.5H-3Z" }, { hind: false, s: "#1e4a22", w: 0.35, d: "M4.3 -5V5" }],
        head: [{ f: "#2f6a34", s: "#1e4a22", w: 0.2, d: "M1.4 10.2Q6.5 13.2 11.6 10.2L11.8 12Q6.5 15 1.2 12Z" }],
        top: [{ f: "#4a8a3c", s: "#1e3a1a", w: 0.2, d: "M1.4 4.4Q1.8 1.2 5 0.1Q8.4 -0.9 12.8 -1.8Q11.4 0.6 11.8 2.6L12.2 4.4Z" }, { f: "#356a2c", d: "M8.4 -0.6Q10.6 -1.2 12.8 -1.8Q11.4 0.6 11.8 2.6L12.2 4.4H9.8Q10.2 1.6 8.4 -0.6Z" },
            { f: "#356a2c", s: "#1e3a1a", w: 0.2, d: "M0.6 4.9Q6.5 3.8 12.8 4.2L13.2 3.2Q13.4 5.4 6.5 5.6Q1.6 5.7 0.6 4.9Z" }, { s: "#1e3a1a", w: 0.4, d: "M1.4 4.3Q6.5 3.4 12.2 4" },
            { f: "#c83a2a", s: "#7a1a12", w: 0.15, d: "M10.2 3.8Q12.4 0.6 15.4 -1.6Q13.6 1.6 11 4.2Z" }, { s: "#f0a080", w: 0.15, d: "M10.6 4Q12.8 1 15 -1.2" }] }; },
    // a khaki ranger's shirt over the back, short sleeves with a hem, two flapped chest pockets; a campaign hat: a low round
    // crown with two dents, one dark leather band above a flat wide brim; a dark belt with a pale buckle (the radio is
    // dropped) (b3-campaignhat/w1, w3)
    "guatemalan-french-press": () => ({ name: "Firewhisk", tags: ["common"], stripes: false,
        body: [{ f: "#c8b080", uv: true, d: "M-0.5 -0.6H5H10H15H21V10.6H-0.5Z" }, { s: "#e0cca0", w: 0.35, uv: true, d: "M5 0.2L12 0.4L18.6 0.2" }, { s: "#8a744a", w: 0.3, uv: true, d: "M-0.5 10.6H21M2.4 0.4L2.6 10.4" },
            { f: "#b09868", s: "#8a744a", w: 0.2, uv: true, d: "M3.2 2.4H6V3.4L4.6 3.7L3.2 3.4Z" }, { s: "#8a744a", w: 0.2, uv: true, d: "M3.2 3.4V5.4H6V3.4" },
            { f: "#2e2014", uv: true, d: "M8.6 -0.6H10.2L10.4 10.6H8.8Z" }, { f: "#e8d8a8", s: "#7a6438", w: 0.15, uv: true, d: "M8.6 4.6H10.4V6.6H8.6Z" }, { f: "#2e2014", uv: true, d: "M9.1 5.1H9.9V6.1H9.1Z" }],
        leg: [{ up: true, uv: true, f: "#c8b080", d: "M-3 -4H24V10.6H-3Z" }, { hind: false, f: "#c8b080", d: "M-3 -5.5H1.4V5.5H-3Z" }, { hind: false, s: "#8a744a", w: 0.4, d: "M1.4 -5.2V5.2" }],
        head: [{ f: "#c8b080", s: "#8a744a", w: 0.2, d: "M1.4 10.2Q6.5 13.2 11.6 10.2L11.8 12Q6.5 15 1.2 12Z" },
            { f: "#a8844c", s: "#5a4020", w: 0.2, d: "M3.4 3.9Q3.2 0.4 5 -0.6Q5.8 -1 6.5 -0.3Q7.2 -1 8 -0.6Q9.8 0.4 9.6 3.9Z" }, { f: "#8a6a38", d: "M7.2 -0.9Q9.8 0.2 9.6 3.9H8.4Q8.6 0.8 7.2 -0.9Z" },
            { s: "#5a4020", w: 0.4, d: "M5.6 -0.6Q6 0.6 5.7 2M7.4 -0.6Q7 0.6 7.3 2" }, { f: "#2e1e10", d: "M3.4 2.5H9.6V3.9H3.4Z" },
            { f: "#a8844c", s: "#5a4020", w: 0.2, d: "M-2 3.9H15Q15.6 4.3 15 4.8H-2Q-2.6 4.3 -2 3.9Z" }] }),
    // a duffle coat in deep teal to below the belly, a darker yoke over the shoulders, three pale toggles on dark loops down
    // the front, the hood down at the nape, sleeves to the middle of the leg; a soft raspberry bucket hat, its brim drooping
    // all round; a jar of marmalade held low and forward: an orange glass jar, a paper label, a pale lid (b3-duffle/w3, w5;
    // b3-buckethat/w3; b3-marmalade/w3). Its own colours: a nod, not a copy
    "brazilian-cold-brew": () => ({ name: "Pawdington", tags: ["common"], fur: "#c89a5a", shade: "#a87a40", stripes: false,
        body: [{ f: "#24607a", uv: true, low: true, d: "M-0.5 -0.6H5H10H15H21.2L21.4 11.8L16 12.2L10 12L4 12.2L-0.5 11.8Z" }, { s: "#3a7a96", w: 0.35, uv: true, d: "M9 0.3L14 0.4L18.6 0.2" },
            { f: "#1a4e64", s: "#3a7a96", w: 0.2, uv: true, d: "M-0.5 -0.6H5H8.6V3L4 3.4L-0.5 3.2Z" }, { s: "#16404e", w: 0.35, uv: true, low: true, d: "M21.4 11.8L16 12.2L10 12L4 12.2L-0.5 11.8M2.6 0.4L2.8 11.6" },
            { s: "#2a1e14", w: 0.3, uv: true, d: "M1.2 3.6H4.2M1.2 6.4H4.2M1.2 9.2H4.2" }, { f: "#efe4c8", s: "#8a7a5a", w: 0.15, uv: true, d: oval(2.7, 3.6, 0.85, 0.32) }, { f: "#efe4c8", s: "#8a7a5a", w: 0.15, uv: true, d: oval(2.7, 6.4, 0.85, 0.32) }, { f: "#efe4c8", s: "#8a7a5a", w: 0.15, uv: true, d: oval(2.7, 9.2, 0.85, 0.32) }],
        leg: [{ up: true, uv: true, f: "#24607a", d: "M-3 -4H24V11.8H-3Z" }, { hind: false, f: "#24607a", d: "M-3 -5.5H4.6V5.5H-3Z" }, { hind: false, s: "#16404e", w: 0.35, d: "M4.4 -5V5" },
            { hind: true, f: "#24607a", d: "M-3 -5.5H2.4V5.5H-3Z" }, { hind: true, sit: true, f: "#24607a", d: "M-3 -5.5H7.4V5.5H-3Z" }],
        behind: [{ f: "#24607a", s: "#16404e", w: 0.25, d: "M8.6 10.2Q11.6 8.4 13.6 10Q14.4 12 12.8 13.6Q10.6 14.2 9 13Z" }, { f: "#16404e", d: "M9.6 11Q11.6 9.8 13 10.8Q12.6 12.2 10.6 12.4Z" }],
        head: [{ f: "#24607a", s: "#16404e", w: 0.2, d: "M1.4 10.2Q6.5 13.4 11.6 10.2L11.8 12.4Q6.5 15.4 1.2 12.4Z" }],
        top: [{ f: "#b8304c", s: "#6a1426", w: 0.2, d: "M1.6 4.8Q1.2 0.8 6.5 0.4Q11.8 0.8 11.4 4.8Z" }, { f: "#902238", d: "M8.4 0.7Q11.8 1.2 11.4 4.8H9.6Q10 2 8.4 0.7Z" },
            { s: "#d8506a", w: 0.25, d: "M2.6 3.4Q3 1.4 5.6 1" },
            { f: "#b8304c", s: "#6a1426", w: 0.2, d: "M-0.8 6Q0.4 4.2 2 4.4Q6.5 5.2 11 4.4Q12.6 4.2 13.8 6Q12.6 6.6 11 6Q6.5 6.6 2 6Q0.4 6.6 -0.8 6Z" },
            held({ f: "#e8841e", s: "#9a4a0a", w: 0.15, d: "M-0.5 11.3Q-0.5 11 -0.2 11H1.2Q1.5 11 1.5 11.3V12.7Q1.5 13 1.2 13H-0.2Q-0.5 13 -0.5 12.7Z" }),
            held({ f: "#f2e8d0", d: "M-0.3 11.7H1.3V12.4H-0.3Z" }), held({ f: "#d8d4cc", s: "#7a7670", w: 0.12, d: "M-0.6 10.5H1.6V11.05H-0.6Z" }), held({ s: "#ffd8a0", w: 0.15, d: "M1.2 11.2V12.8" })] }),
    // a white karate gi to the hip, its skirt below the belly, a cool shadow on its lower half and a clear edge (white on
    // latte); the lapels crossed at the chest; white trousers; a black belt round the waist, knotted, two ends hanging; a
    // plain white headband round the brow, its two ends flying behind (b3-gi/w3, w2; b3-hachimaki/w2). The crane stance is a
    // rig change and is left out
    "kenyan-cold-brew": () => ({ name: "The Karate Kit", tags: ["common"], stripes: false, legs: ["#cdd2dc", "#f4f3ef"], sleeves: true,
        body: [{ f: "#f4f3ef", uv: true, low: true, d: "M-0.5 -0.6H5H10H15H21V11.4L16 11.8L10 11.6L4 11.8L-0.5 11.4Z" }, { f: "#cdd2dc", uv: true, low: true, d: "M-0.5 7.4L5 7.8L10 7.6L15 7.8L21 7.4V11.4L16 11.8L10 11.6L4 11.8L-0.5 11.4Z" },
            { s: "#8c919c", w: 0.35, uv: true, low: true, d: "M-0.5 -0.6H21M21 11.4L16 11.8L10 11.6L4 11.8L-0.5 11.4" }, { s: "#b4bac6", w: 0.3, uv: true, d: "M-0.5 0.6Q2.2 2 3.2 6.6" },
            { f: "#1a1a1e", uv: true, d: "M8.4 -0.6H9.8L10 10.6H8.6Z" }, { f: "#1a1a1e", s: "#5a5e68", w: 0.15, uv: true, low: true, d: "M8.9 6L8.2 11.6L9.1 11.5L9.4 6.3ZM9.6 6.3L10.4 11.2L11.2 10.9L10 6Z" },
            { f: "#2a2a30", s: "#5a5e68", w: 0.15, uv: true, d: ell(9.3, 5.9, 0.8, 0.7) }],
        leg: [{ up: true, uv: true, f: "#f4f3ef", d: "M-3 -4H24V11.4H-3Z" }, { up: true, uv: true, f: "#cdd2dc", d: "M-3 7.4H24V11.4H-3Z" }, { hind: false, s: "#8c919c", w: 0.35, d: "M4.6 -5V5" }],
        behind: [{ f: "#f4f3ef", s: "#8c919c", w: 0.2, d: "M11.4 3.4L14.6 4.2L13.8 5L11.6 4.4ZM11.4 4L13.8 6.6L12.9 7L11.4 4.6Z" }],
        head: [{ f: "#f4f3ef", s: "#8c919c", w: 0.2, d: "M0.8 10Q1.4 12.8 6.4 14Q11.6 12.8 12.2 10L10.8 10.4Q10 12.4 6.4 13.2Q3 12.4 2.2 10.4Z" }, { s: "#b4bac6", w: 0.3, d: "M2.2 10.6L7.4 13.6" },
            { f: "#f4f3ef", s: "#8c919c", w: 0.2, d: "M1.6 3.2Q6.5 2 11.4 3.2L11.6 4.5Q6.5 3.3 1.4 4.5Z" }] }),
    // a deep olive wool poncho over the whole back line to the hip, hanging over the shoulder and the
    // foreleg to the elbow in a pointed lower edge, one broad pale band with a rust zigzag across it (OKLab 0.35 on a 0.527 coat); a dark brown hat, a round low crown, a pale band, a flat
    // wide brim with a cool edge (b3-poncho/w4, w1; b3-cowboyhat/w1, w4)
    "peruvian-cold-brew": () => { const P = [{ f: "#36421e", d: "M-0.5 -0.6H3H6H9H12H15H18L18.6 3L18 6.4L14 7.6L9 9.6L5 12.2L2.4 10.4L-0.5 9.6Z" }, { f: "#e0d4b0", d: "M-0.5 3.2H18.7V5.6H-0.5Z" },
            { s: "#7a3a1e", w: 0.4, d: "M-0.5 4.4L1 3.8L2.5 5L4 3.8L5.5 5L7 3.8L8.5 5L10 3.8L11.5 5L13 3.8L14.5 5L16 3.8L17.5 5" }, { s: "#1e2610", w: 0.4, d: "M18 -0.6L18.6 3L18 6.4L14 7.6L9 9.6L5 12.2L2.4 10.4L-0.5 9.6" },
            { night: 1, s: "#8a8ca8", w: 0.35, d: "M-0.5 -0.6H18L18.6 3L18 6.4L14 7.6L9 9.6L5 12.2L2.4 10.4L-0.5 9.6" }];
        return { name: "The Good, the Bad and the Furry", tags: ["common"], stripes: false, rimDark: "#8a8ca8",
        body: P.map(m => Object.assign({ uv: true, low: true }, m)),
        leg: P.map(m => Object.assign({ up: true, uv: true, low: true, hind: false }, m)),
        head: [{ f: "#36421e", s: "#1e2610", w: 0.2, d: "M1.2 10.2Q6.5 13.2 11.8 10.2L12 12Q6.5 15 1 12Z" }, { s: "#e0d4b0", w: 0.5, d: "M1.4 11.2Q6.5 14 11.8 11.2" },
            { f: "#4a3626", s: "#7a8496", w: 0.2, d: "M3.4 3.9Q3.2 0.6 6.5 0.4Q9.8 0.6 9.6 3.9Z" }, { f: "#36261a", d: "M7.6 0.5Q9.8 0.8 9.6 3.9H8.2Q8.6 1.6 7.6 0.5Z" }, { f: "#a08868", d: "M3.4 2.9H9.6V3.6H3.4Z" },
            { f: "#4a3626", s: "#7a8496", w: 0.2, d: "M-1.8 3.9H14.8Q15.4 4.3 14.8 4.8H-1.8Q-2.4 4.3 -1.8 3.9Z" }] }; },
    // a wide sash in three bands, blue, white and red, from the shoulder across the back to the far hip, edged; a plain red
    // flag on a wooden pole held up in front, the cloth flying back above the head, its folds shaded, a gilt finial
    // (b3-sash/w2; b3-redflag/w1)
    "java-cold-brew": () => { const F = "M10.6 -10.6M23.2 7"; // the banner's own bounds on each of its marks, laid stiff together
        return { name: "Les Mewsérables", tags: ["common"], stripes: false,
        body: [{ f: "#2a4a9a", uv: true, d: "M-0.5 -0.6L0.6 -0.6L13 10.6L11.9 10.6Z" }, { f: "#f2efe8", uv: true, d: "M0.6 -0.6L1.7 -0.6L14.1 10.6L13 10.6Z" },
            { f: "#c8242a", uv: true, d: "M1.7 -0.6L2.8 -0.6L15.2 10.6L14.1 10.6Z" }, { s: "#141018", w: 0.25, uv: true, d: "M-0.5 -0.6L11.9 10.6M2.8 -0.6L15.2 10.6" },
            { s: "#5a3e1e", w: 0.7, d: "M11.4 6.2L12.6 -9.4" + F }, { s: "#a8844c", w: 0.25, d: "M11.25 5.8L12.4 -9" + F }, { f: "#d8a830", s: "#6a4a14", w: 0.15, d: "M12.65 -10.5L13.1 -9.7L12.6 -9.2L12.2 -9.8Z" + F },
            { f: "#2a1e14", s: "#6a5a4a", w: 0.15, d: "M10.7 5L12.1 5.1L11.9 7L10.9 6.9Z" + F },
            { f: "#c8242a", s: "#7a1014", w: 0.2, d: "M12.55 -8.8Q15.2 -9.9 17.8 -8.8Q20.4 -7.7 23 -8.8L23.2 -3.2Q20.6 -2.1 18 -3.2Q15.4 -4.3 12.2 -3.4Z" + F },
            { s: "#9a1a20", w: 0.35, d: "M16.2 -9Q16.4 -6.4 16.2 -3.8M19.8 -7.8Q20 -5.2 19.8 -2.6" + F }],
        head: [{ f: "#2a4a9a", d: "M1.6 10.4Q4 11.8 6 12.2L6.4 13.4Q3.6 13 1.4 11.6Z" }] }; },
    // ---- batch 3, the last three ----
    // a bronze helmet of the old Greek kind, short, ending above the muzzle: a round dome over the ears, its far side in
    // shadow, a lit edge, a short nasal, a pointed cheek plate of its own on each side with a clear eye opening, so the face
    // shows; a deep red horsehair crest swept from the brow to the nape (b3-helmet/w1; b3-roundshield/w4)
    "ethiopian-cold-brew": () => ({ name: "Clawdiator", tags: ["common"], stripes: false,
        top: [{ f: "#9a1c1c", s: "#4a0a0a", w: 0.25, d: "M5 -1.2Q4.2 -4.6 6.4 -6.2L7 -5.6L7.6 -6.8L8.2 -6L9 -7L9.4 -6.1L10.4 -6.8L10.6 -5.8L11.6 -6.2L11.6 -5.2L12.8 -5.2L12.4 -4.2L13.8 -3.8L13.2 -2.9L14.6 -2.2L13.8 -1.5L14.8 -0.4L13.6 0.2L14.2 1.6Q12.6 0.8 12 -0.4Q10.8 -2.2 8.4 -2.2Q6.6 -2.2 6.4 -1.2Z" },
            { s: "#d04a3a", w: 0.3, d: "M6 -2Q6.4 -4.4 8.2 -5.2M8.4 -2.6Q9.8 -4.6 11.4 -4.6M10.6 -2Q12.4 -3 13.2 -2.4M12 -0.6Q13 -0.8 13.8 -0.2" },
            { f: "#b8843a", s: "#4a2e10", w: 0.2, d: "M0.8 4.8C0.6 0.6 1.6 -1.6 6.5 -1.6C11.4 -1.6 12.4 0.6 12.2 4.8Q9.6 4.2 6.7 4.6V6.2H5.9V4.6Q3.4 4.2 0.8 4.8Z" },
            { f: "#946426", d: "M8.6 -1.4C11.4 -1 12.4 0.6 12.2 4.8Q11 4.5 9.8 4.4Q10.4 1.6 8.6 -1.4Z" }, { s: "#f0cc80", w: 0.35, d: "M1.8 3.8Q1.8 0.4 5 -0.8" },
            { f: "#b8843a", s: "#4a2e10", w: 0.2, d: "M0.6 4.6L2.9 4.8Q3 6.6 1.9 8.4Q0.9 7.2 0.6 4.6Z" }, { f: "#946426", s: "#4a2e10", w: 0.2, d: "M12.4 4.6L10.1 4.8Q10 6.6 11.1 8.4Q12.1 7.2 12.4 4.6Z" },
            { f: "#d8a848", s: "#4a2e10", w: 0.15, d: "M5.6 -2.2H7.4V-1.2H5.6Z" }] }),
    // a khaki scout shirt over the back, short sleeves with a hem, a flapped chest pocket; a yellow neckerchief round the neck,
    // its point lying on the shoulders, its two ends in front through a brown slide; a fur cap with a ragged brim and a ringed
    // tail hanging from its back down behind the ear (b3-scoutshirt/w2; b3-coonskin/w4, w5 and procyon-lotor-raccoon/3 for the tail)
    "guatemalan-cold-brew": () => ({ name: "Moonrise Kittendom", tags: ["common"], stripes: false,
        body: [{ f: "#c2ae7e", uv: true, d: "M-0.5 -0.6H5H10H15H21V10.6H-0.5Z" }, { s: "#dccaa0", w: 0.35, uv: true, d: "M5 0.2L12 0.4L18.6 0.2" }, { s: "#8a764c", w: 0.3, uv: true, d: "M-0.5 10.6H21" },
            { f: "#e8bc2c", s: "#8a6a10", w: 0.2, uv: true, d: "M-0.5 -0.6H5.4L0.4 4.2L-0.5 3.4Z" },
            { f: "#b09c6c", s: "#7a6a44", w: 0.2, uv: true, d: "M1.4 4.6H4.4V5.6L2.9 6L1.4 5.6Z" }, { s: "#7a6a44", w: 0.2, uv: true, d: "M1.4 5.6V8H4.4V5.6" }],
        leg: [{ up: true, uv: true, f: "#c2ae7e", d: "M-3 -4H24V10.6H-3Z" }, { hind: false, f: "#c2ae7e", d: "M-3 -5.5H1.4V5.5H-3Z" }, { hind: false, s: "#8a764c", w: 0.4, d: "M1.4 -5.2V5.2" }],
        behind: [{ f: "#a08c68", s: "#3a2e22", w: 0.2, d: "M10 1.2Q13.6 2 14.6 5.8Q15.2 9 14.4 12L12.8 11.8Q13.4 8.8 12.8 6.4Q12 3.8 9.6 3Z" },
            { s: "#3a2e22", w: 0.7, d: "M12 2L11.2 3.6M13.6 3.6L12.4 4.8M14.6 6L13 6.6M14.9 8.6L13.2 8.8" }, { f: "#3a2e22", d: "M13.1 10.4L14.7 10.6L14.4 12L12.8 11.8Z" }],
        head: [{ f: "#e8bc2c", s: "#8a6a10", w: 0.2, d: "M1.4 10.2Q6.5 13.2 11.6 10.2L11.8 11.8Q6.5 14.8 1.2 11.8Z" },
            { f: "#e8bc2c", s: "#8a6a10", w: 0.2, d: "M5 12.6L4.2 14L5.4 13.9ZM6 12.6L6.6 14L7.4 13.6Z" }, { f: "#8a4a24", s: "#3a1e10", w: 0.15, d: oval(5.6, 12.7, 0.7, 0.5) }],
        top: [{ f: "#94805e", s: "#4e3e2a", w: 0.2, d: "M1.2 4.6C1 0.8 2.6 -1.4 6.5 -1.4C10.4 -1.4 12 0.8 11.8 4.6L11 4.1L10.2 5L9.2 4.3L8.2 5L7.2 4.3L6.2 5L5.2 4.3L4.2 5L3.2 4.3L2.2 5Z" },
            { f: "#76644a", d: "M8.6 -1.2C11 -0.6 12 1.2 11.8 4.6L11 4.1L10.2 5L9.6 4.6Q10.2 1.4 8.6 -1.2Z" },
            { s: "#c8b896", w: 0.25, d: "M2.4 2.6L2.9 1.6M3.8 0.8L4.5 0.1M5.6 1.6L6.2 0.6M7.4 0.2L8 -0.6M4.2 3.2L4.8 2.2M7 2.8L7.6 1.8" }] }),
    // a blue gingham pinafore over a white blouse: the pinafore smooth along the back, a fine soft check inside its outline,
    // a gathered waist, the skirt below the belly to a clear white-trimmed hem; the blouse's puffed sleeves on the forelegs
    // and its round white collar; red sparkling shoes with a round toe and a bow on the front paws; the basket did not
    // read at 1x and is dropped (b3-pinafore/w2; b3-redshoes/w3, w4)
    "mexican-cold-brew": () => ({ name: "The Wizard of Paws", tags: ["common"], stripes: false,
        body: [{ f: "#f4f2ec", uv: true, d: "M-0.5 -0.6H5H10H15H21V10.6H-0.5Z" },
            { f: "#7c9ed4", uv: true, low: true, d: "M2.4 -0.6H6H10H15H21V11.6L16 12L10 11.8L4 12L2.4 11.6Z" },
            { s: "#5a82c4", w: 0.7, uv: true, low: true, d: "M4.4 0V11.2M6.4 0V11.4M8.4 0V11.4M10.4 0V11.4M12.4 0V11.4M14.4 0V11.4M16.4 0V11.4M18.4 0V11.4M20.2 0V11.2" },
            { s: "#5a82c4", w: 0.7, o: 0.7, uv: true, low: true, d: "M2.8 0.8H20.6M2.8 2.8H20.6M2.8 4.8H20.6M2.8 8H20.6M2.8 10H20.6" },
            { s: "#1e3a6a", w: 0.35, uv: true, d: "M2.4 6.2H21" }, { s: "#1e3a6a", w: 0.2, uv: true, d: "M3.6 6.4L3.4 7.4M5.6 6.4L5.4 7.4M7.6 6.4L7.4 7.4M9.6 6.4L9.4 7.4M11.6 6.4L11.4 7.4M13.6 6.4L13.4 7.4M15.6 6.4L15.4 7.4M17.6 6.4L17.4 7.4M19.6 6.4L19.4 7.4" },
            { s: "#f4f2ec", w: 0.5, uv: true, low: true, d: "M20.8 11.1L16 11.5L10 11.3L4 11.5L2.6 11.1" },
            { s: "#1e3a6a", w: 0.35, uv: true, low: true, d: "M2.4 11.6V-0.6H21M21 11.6L16 12L10 11.8L4 12L2.4 11.6" }],
        leg: [{ up: true, uv: true, f: "#f4f2ec", d: "M-3 -4H24V10.6H-3Z" }, { hind: false, f: "#f4f2ec", s: "#b4bac6", w: 0.2, d: "M-3 -5.5H1.6Q2.6 0 1.6 5.5H-3Z" },
            { hind: false, f: "#c8202a", d: "M7.4 -5.5H10.4V5.5H7.4Z" }, { hind: false, s: "#6a0c12", w: 0.35, d: "M7.4 -5V5" },
            { hind: false, f: "#9a1018", s: "#4a060a", w: 0.12, d: "M6.6 -1.6L7.8 0L6.6 1.6ZM9 -1.6L7.8 0L9 1.6Z" }, { hind: false, f: "#ffc0c0", d: oval(8.6, -3.2, 0.3, 0.3) + oval(9.4, 2.8, 0.3, 0.3) + oval(8.8, 3.8, 0.2, 0.2) }],
        head: [{ f: "#f4f2ec", s: "#8c919c", w: 0.2, d: "M2.6 10.8Q4.2 13.4 6.5 12.6Q8.8 13.4 10.4 10.8L10.6 11.8Q9.2 14.2 6.5 13.6Q3.8 14.2 2.4 11.8Z" }] }),
    // a wide pale felt hat, its far brim turned up against the crown, a dark band; a long white plume from the band, one
    // curve over the crown and down behind, its edge ragged; a wide white lace collar flat on the shoulders
    // (b4-cavalier/w2 for the brims and collar; b4-bicorne/w2 for the curled plume, drawn large)
    "peruvian-french-press": () => ({ name: "The Three Mewsketeers", tags: ["common"], stripes: false,
        top: [{ f: "#f4f0e8", s: "#8c919c", w: 0.25, d: "M0.6 10.2Q3.4 12.4 6.5 11.8Q9.6 12.4 12.4 10.2L12.8 12Q11.2 14.4 9 13.8Q7.6 14.8 6.5 13.8Q5.4 14.8 4 13.8Q1.8 14.4 0.2 12Z" },
            { s: "#c6cbd5", w: 0.2, d: "M2.6 12.4L2.2 13.6M4.6 12.6L4.4 13.8M8.4 12.6L8.6 13.8M10.4 12.4L10.8 13.6" },
            { f: "#cfcbc2", s: "#5e5a52", w: 0.25, d: "M2.8 4.4Q2.4 0.6 4.2 -0.6Q6.5 -1.4 8.8 -0.6Q10.4 0.4 10.2 4.4Z" }, { f: "#aeaaa0", d: "M7.6 -1Q10.4 -0.2 10.2 4.4H8.6Q9 0.8 7.6 -1Z" },
            { f: "#5a2e22", d: "M2.7 2.6Q6.5 3.3 10.3 2.6V3.8Q6.5 4.5 2.7 3.8Z" },
            { f: "#dad6ce", s: "#5e5a52", w: 0.25, d: "M-2.8 5.6Q-1.2 3.6 2.8 3.9Q6.5 4.5 10.2 3.9L11 -0.6Q12.6 -1.6 13.4 -0.6Q13.2 2.8 12 4.8Q9.6 6.2 6.5 6.2Q0.4 6.4 -2.8 5.6Z" },
            { f: "#b6b2a8", d: "M10.4 3.6L11.2 -0.2Q12.4 -0.8 13 -0.4Q12.8 2.6 11.8 4.4Z" },
            { f: "#f6f4ee", s: "#7c818c", w: 0.25, d: "M10.6 3Q11.8 -0.8 14.6 -1.6Q17.4 -2 18.4 0.4Q19 2.4 17.8 4.6L17.4 3.6L16.8 4.8L16.6 3.6L15.8 4.6L15.8 3.2Q15.6 1.4 14.4 1Q12.6 0.8 11.6 3.4Z" },
            { f: "#d6d9e0", d: "M11.6 3.4Q12.6 0.8 14.4 1Q15.6 1.4 15.8 3.2L15.8 4.6L16.6 3.6L16.8 4.8L17.4 3.6Q17.6 1 15.8 0.2Q13.2 -0.6 11.6 3.4Z" },
            { s: "#ffffff", w: 0.3, d: "M11.4 1.8Q12.8 -0.8 15.2 -1Q17.6 -1 17.9 1.6" }] }),
    // a black bicorne worn side to side, high in the middle and pointed at both ends, a gold braid along its top edge, one
    // red, white and blue cockade on the near side (b4-bicorne/w1 for the high middle; w4 for the cockade and braid)
    "kona-french-press": () => ({ name: "Napawleon", tags: ["common"], stripes: false,
        top: [{ f: "#1a1a20", s: "#4a4a56", w: 0.25, d: "M-3.4 3.6Q-0.6 2.4 1.8 0.6Q4.2 -2.8 6.5 -2.8Q8.8 -2.8 11.2 0.6Q13.6 2.4 16.4 3.6Q12 5.4 6.5 5.2Q1 5.4 -3.4 3.6Z" },
            { f: "#2c2c36", d: "M6.5 -2.8Q8.8 -2.8 11.2 0.6Q13.6 2.4 16.4 3.6Q12 5.4 8.4 5.2Q10.4 2 6.5 -2.8Z" },
            { s: "#d8a838", w: 0.45, d: "M-3 3.4Q-0.6 2.3 1.8 0.5Q4.2 -2.6 6.5 -2.6Q8.8 -2.6 11.2 0.5Q13.6 2.3 16 3.4" },
            { f: "#1e3a8a", s: "#0e1a40", w: 0.15, d: oval(3.4, 1.4, 1.5, 1.5) }, { f: "#f4f2ec", d: oval(3.4, 1.4, 1, 1) }, { f: "#c8202a", d: oval(3.4, 1.4, 0.5, 0.5) },
            { s: "#d8a838", w: 0.3, d: "M3.4 2.9V4.6" }] }),
    // a tall black hair tower standing up and a little back from the brow, its strands sweeping up; one white zigzag up
    // each side of it (b4-beehive/w2 and w1 for the mass and its strands; the zigzags are our own)
    "panama-french-press": () => ({ name: "Bride of Frankenkitten", tags: ["common"], stripes: false,
        top: [{ f: "#1c1a1e", s: "#4a4852", w: 0.25, d: "M1.4 4.6Q0.6 1 1.8 -2.4Q2.6 -6.2 5.6 -7.6Q9.4 -8.6 11.2 -5.6Q12.6 -2.6 12.2 1Q12 3.2 11.6 4.6Q9.6 3.2 6.5 3.4Q3.4 3.2 1.4 4.6Z" },
            { s: "#3e3c44", w: 0.3, d: "M3.4 3.4Q3 -1.6 5.4 -5.8M6.2 3.2Q5.8 -2 7.6 -6.8M9 3.2Q9.6 -1.6 9.8 -6.2" },
            { f: "#f4f2ec", s: "#8c919c", w: 0.15, d: "M1.8 3.4L2.8 1.2L1.9 0.2L3.2 -2.4L2.6 -3.2L4 -5.6L3.7 -3.4L4.3 -2.6L3.2 0.2L4 1.2L2.7 3.6Z" },
            { f: "#f4f2ec", s: "#8c919c", w: 0.15, d: "M11.4 3.4L10.6 1.2L11.6 0L10.4 -2.4L11.2 -3.4L10.2 -5.8L11.8 -3.6L11 -2.4L12.2 0.2L11.6 1.2L12 3.6Z" }] }),
    // one long green stem from the crown, bent once, its leaf held up at the top: one broad leaf, a pale midrib
    // (b4-sprout/w3 for the bent stem and its single leaf; w1 for the leaf's surface)
    "rwandan-french-press": () => ({ name: "Pikmeow", tags: ["common"], stripes: false,
        top: [{ s: "#2e4a1c", w: 1.1, d: "M6.6 1.8Q6.2 -1.6 7.2 -3.4Q8.2 -5 7.8 -6.6" }, { s: "#6a9a3a", w: 0.7, d: "M6.6 1.8Q6.2 -1.6 7.2 -3.4Q8.2 -5 7.8 -6.6" },
            { f: "#7cb848", s: "#2e4a1c", w: 0.25, d: "M7.8 -6.4Q7 -9 9 -10.4Q11.6 -11.8 14.2 -10.8Q13.4 -8 11.4 -6.8Q9.6 -5.8 7.8 -6.4Z" },
            { f: "#5e9a34", d: "M7.8 -6.4Q11.2 -8.4 14.2 -10.8Q13.4 -8 11.4 -6.8Q9.6 -5.8 7.8 -6.4Z" }, { s: "#c8e898", w: 0.3, d: "M7.9 -6.5Q11 -8.4 13.6 -10.4" }] }),
    // a stack of four cases on the back, straight and stiff, turning as one block: the largest in the middle, one signal
    // orange, no writing; behind them one L of frame, an upright with a short shelf under the stack (b4-packframe/w4 for the bare
    // frame; w1 for a load on a frame, from the side)
    "rwandan-anaerobic": () => { const T = "M8 2M22 5"; // the frame and its stack laid stiff together, turning as one block
        return { name: "Purr Stranding", tags: ["common"], stripes: false,
        body: [{ s: "#3c4046", w: 0.8, d: "M19.8 5.4V-6.4M19.8 5.4H9.2" + T }, { s: "#b8bec6", w: 0.4, d: "M19.8 5.2V-6.2M19.6 5.4H9.4" + T },
            { f: "#9a8a6a", s: "#4a4030", w: 0.25, d: "M10.6 2.4H18.2V5H10.6Z" + T }, { f: "#7a6c50", d: "M10.6 4.2H18.2V5H10.6Z" + T },
            { f: "#6a7462", s: "#343a2e", w: 0.25, d: "M9.4 -1.4H19V2.4H9.4Z" + T }, { f: "#545c4c", d: "M9.4 1.4H19V2.4H9.4Z" + T },
            { f: "#e8781e", s: "#6a3006", w: 0.25, d: "M11 -3.8H17.2V-1.4H11Z" + T }, { f: "#c45e10", d: "M11 -2.2H17.2V-1.4H11Z" + T },
            { f: "#3c4048", s: "#1a1c20", w: 0.25, d: "M12.4 -5.6H16.4V-3.8H12.4Z" + T },
            { s: "#e8e4d8", w: 0.25, d: "M10.8 2.8H18M9.6 -1H18.8M11.2 -3.4H17" + T }] }; },
    // a grey coat over a pale belly; one huge leaf held up over the head like an umbrella, wider than the head, its veins
    // fanning from the notch where the stem joins; the stem down to the shoulder (b4-bigleaf/w2 for outline, veins and notch; w4)
    "ethiopian-anaerobic": () => ({ name: "My Neighbour Purroro", tags: ["common"], fur: "#8a8e94", shade: "#6c7076", stripes: false,
        body: [coat({ f: "#e4dccb", under: false, d: "M-0.5 5.4Q5 6.6 10 6.2Q15 5.8 20.5 6.6V10.8H-0.5Z" }), coat({ s: "#6c7076", w: 0.25, under: false, d: "M-0.5 5.4Q5 6.6 10 6.2Q15 5.8 20.5 6.6" }), chest("#e4dccb")],
        behind: [{ s: "#2e5a22", w: 0.9, d: "M12.4 12.6Q13.6 5 9.6 -2.6" }, { s: "#5e9a40", w: 0.55, d: "M12.4 12.6Q13.6 5 9.6 -2.6" }],
        top: [{ f: "#4e9a3c", s: "#24501a", w: 0.3, d: "M-4.2 -2.4Q-2.6 -8.2 4.6 -9.2Q12.6 -9.6 16.2 -4Q16.8 -2.6 15.4 -2.8Q13 -3.6 10.6 -2.8L9.6 -4.4L8.4 -2.6Q5 -3.6 2 -2.6Q-1 -1.6 -4.2 -2.4Z" },
            { f: "#3c7e2c", d: "M-4.2 -2.4Q-1 -1.6 2 -2.6Q5 -3.6 8.4 -2.6L9.6 -4.4L10.6 -2.8Q13 -3.6 15.4 -2.8Q16.8 -2.6 16.2 -4Q13.6 -5 9.6 -4.4Q4 -5.2 -4.2 -2.4Z" },
            { s: "#9ad07a", w: 0.3, d: "M9.6 -4.6Q4 -7 -1.6 -6M9.6 -4.6Q7 -8 3.6 -8.6M9.6 -4.6Q10.2 -8 10.4 -9.2M9.6 -4.6Q13 -6.8 14.8 -5.6" }] }),
    // two round golden buns high on the head, a long golden tail from each falling behind the ear along the neck and
    // shoulder to a point, the far one in shade behind it; a plain navy sailor collar at the neck with one white stripe
    // (b4-buns/w1 for where the two buns sit; w3 for a bun's volume; the long tails are our own)
    "honduran-french-press": () => ({ name: "Sailor Mewn", tags: ["common"], stripes: false,
        behind: [{ f: "#c89a28", s: "#8a6a18", w: 0.25, d: "M9.4 0.8Q15.2 1.6 16 5.6Q16.4 9.6 17.8 13.6Q15.8 12.6 15 9.6Q14.4 6.4 11.4 3.4Z" },
            { f: "#f0c84a", s: "#8a6a18", w: 0.25, d: "M10.8 0.6Q13.8 1.8 14.4 5.6Q14.8 9.6 16.2 14Q14.2 12.8 13.4 9.8Q12.8 6.6 11.6 3.8Z" },
            { s: "#fff0a8", w: 0.25, d: "M12 1.6Q13.4 3 13.6 5.6" }],
        top: [{ f: "#1e3a6a", s: "#0e1a34", w: 0.2, d: "M1 10Q3.4 12.6 6.5 12.4Q9.6 12.6 12 10L12.4 11.8Q10.4 14.2 6.5 14Q2.6 14.2 0.6 11.8Z" }, { s: "#f4f2ec", w: 0.3, d: "M1.2 11.2Q3.6 13.2 6.5 13.1Q9.4 13.2 11.8 11.2" },
            { f: "#f0c84a", s: "#8a6a18", w: 0.25, d: oval(2.6, 0.2, 2.1, 2) }, { f: "#c89a28", d: "M2.6 2.2Q4.6 2.2 4.7 0.2Q4.4 1.6 2.6 1.4Z" }, { s: "#fff0a8", w: 0.25, d: "M1.4 -0.8Q2.2 -1.4 3.2 -1.2" },
            { f: "#f0c84a", s: "#8a6a18", w: 0.25, d: oval(10.4, 0.2, 2.1, 2) }, { f: "#c89a28", d: "M10.4 2.2Q12.4 2.2 12.5 0.2Q12.2 1.6 10.4 1.4Z" }, { s: "#fff0a8", w: 0.25, d: "M9.2 -0.8Q10 -1.4 11 -1.2" }] }),
    // a green turtle shell on the back, domed and stiff, its large plates parted by dark seams, a pale rim where it meets
    // the body; a warm ochre mask band across the eyes, two short knot ends behind the head (b5-shell/w4 for the dome and how it sits; w2 seams only)
    "panama-light-roast": () => { const T = "M8 2M22 5"; // the shell laid stiff, turning as one block
        return { name: "Teenage Mutant Ninja Kittens", tags: ["common"], stripes: false,
        body: [{ f: "#4e7a32", s: "#22381a", w: 0.3, d: "M8.4 5.2Q8.4 -1.6 15 -2Q21.6 -1.6 21.6 5.2Z" + T }, { f: "#3e6428", d: "M15 -2Q21.6 -1.6 21.6 5.2H18.6Q19.2 -0.4 15 -2Z" + T },
            { s: "#22381a", w: 0.35, d: "M11 4.6L11.8 1.2L15 -0.2L18.2 1.2L19 4.6M11.8 1.2L9.2 2.8M18.2 1.2L20.8 2.8M15 -0.2V-1.9M15 -0.2V4.6" + T },
            { s: "#8ab060", w: 0.25, d: "M10 1.6Q11.4 -0.8 14.2 -1.4" + T }, { f: "#c8b070", s: "#6a5a30", w: 0.25, d: "M8.2 4.4H21.8V5.6H8.2Z" + T }] ,
        behind: [{ f: "#e0a420", s: "#6a4a08", w: 0.2, d: "M11.8 6.2L14.6 5L14.2 6.4L11.8 7ZM11.8 6.6L14.4 7L15 8.4L11.8 7.4Z" }],
        head: [{ f: "#e0a420", s: "#6a4a08", w: 0.2, d: "M0.6 5.6Q6.5 4.8 12.4 5.6V7.6Q6.5 6.8 0.6 7.6Z" }] }; },
    // a standing stone carried upright on the back, heavy: nearly as wide as the back is long at its thickest, a third of
    // the way up, a blunt uneven top, one side in shade, a crack and two patches of lichen (b5-menhir/w4 for the flat
    // sides and the uneven top; w2 for its height; a thin pointed stone read as a blade)
    "mexican-honey": () => { const T = "M8 2M22 5"; // the stone laid stiff
        return { name: "Purrbelix", tags: ["common"], stripes: false,
        body: [{ f: "#a2a29a", s: "#4a4a46", w: 0.3, d: "M10.4 5.2L9.4 0.6L9.6 -4.4L10.8 -8.6L12.4 -10.6L14.2 -10.2L15.4 -11L17 -9.4L18.4 -5L18.8 -0.4L17.8 5.2Z" + T },
            { f: "#7c7c76", d: "M15.4 -11L17 -9.4L18.4 -5L18.8 -0.4L17.8 5.2H15.6L16.4 -0.6L16 -6Z" + T },
            { s: "#c4c4bc", w: 0.35, d: "M10.6 3.6L10.2 0.4L10.4 -4.2L11.4 -8" + T }, { s: "#5e5e58", w: 0.3, d: "M13.2 -6.4L13.8 -3.6L13.2 -1.4" + T },
            { f: "#b8b48a", o: 0.6, d: ell(12, 1.6, 0.9, 0.6) + ell(16.6, -3.2, 0.7, 0.5) + T }] }; },
    // a blue knight's helmet over the whole head, one slit for the eyes, a steel ridge, two steel horns fixed to the bowl, curving
    // up and forward; no shovel (b5-hornhelm/w2 for horns fixed to the bowl; w1 for the curve of the horns)
    "java-espresso": () => ({ name: "Shovel Kitten", tags: ["common"], stripes: false,
        top: [{ f: "#c8ccd2", s: "#4a4e56", w: 0.25, d: "M1.8 1.8Q-1.2 0.6 -1.6 -3.4Q0 -0.8 2.6 0.2ZM11.2 1.8Q14.2 0.6 14.6 -3.4Q13 -0.8 10.4 0.2Z" },
            { f: "#3a6ac8", s: "#142a5a", w: 0.3, d: "M0.8 9.2C0.4 1.4 2.8 -1.8 6.5 -1.8C10.2 -1.8 12.6 1.4 12.2 9.2Q9.6 10 6.5 10Q3.4 10 0.8 9.2Z" },
            { f: "#2a52a4", d: "M8.6 -1.6C11 -1 12.6 1.4 12.2 9.2Q11 9.6 9.8 9.8Q10.8 3 8.6 -1.6Z" }, { s: "#8ab0f0", w: 0.35, d: "M2 4Q2.2 0.4 5 -0.9" },
            { f: "#10141e", d: "M2.4 5.4H10.6V6.6H2.4Z" }, { s: "#c8ccd2", w: 0.4, d: "M6.5 -1.6V5.2" }] }),
    // a grey trilby, its crown pinched, a dark band, the brim turned down at the front; a small propeller standing well
    // clear above the crown on a thin shaft, its two blades twisted (b5-trilby/w1 and w2; b5-propeller/w1 for twist and hub)
    "sumatran-washed": () => ({ name: "Inspector Gadcat", tags: ["common"], stripes: false,
        top: [{ s: "#3a3e44", w: 0.35, d: "M6.5 -0.6V-5" },
            { f: "#c8ccd2", s: "#4a4e56", w: 0.2, d: "M6.5 -5.2Q4 -6.6 1.2 -5.8Q3.4 -4.6 6.5 -5.2ZM6.5 -5.2Q9 -3.8 11.8 -4.6Q9.6 -5.8 6.5 -5.2Z" },
            { f: "#9aa0a8", d: "M6.5 -5.2Q3.6 -5 1.2 -5.8Q3.4 -4.6 6.5 -5.2ZM6.5 -5.2Q9.4 -5.4 11.8 -4.6Q9.6 -5.8 6.5 -5.2Z" }, { f: "#c0392b", s: "#5a1410", w: 0.15, d: oval(6.5, -5.2, 0.6, 0.45) },
            { f: "#7e8288", s: "#2e3036", w: 0.25, d: "M2.6 3.8Q2.2 0.2 3.6 -0.8Q5 -0.2 6.5 -0.6Q8 -0.2 9.4 -0.8Q10.8 0.2 10.4 3.8Z" }, { f: "#686c72", d: "M7.6 -0.4Q8.6 -0.4 9.4 -0.8Q10.8 0.2 10.4 3.8H8.6Q9.2 1 7.6 -0.4Z" },
            { f: "#2a2c30", d: "M2.5 2.4Q6.5 3 10.5 2.4V3.6Q6.5 4.2 2.5 3.6Z" },
            { f: "#7e8288", s: "#2e3036", w: 0.25, d: "M-1.2 4.4Q0.8 3.2 2.6 3.6Q6.5 4.2 10.4 3.6Q12.2 3.2 14.2 4.4Q13 6.2 6.5 6.2Q0 6.2 -1.2 4.4Z" },
            { s: "#a8acb2", w: 0.25, d: "M-0.8 4.4Q0.8 3.5 2.6 3.8M3 2Q2.8 0.4 3.6 -0.4" }] }),
    // a yellow hard hat, two ridges over the crown, a brim all round, a shine on its near side (b5-hardhat/w3 for the
    // side, ridges and brim, yellow as in w4)
    "honduran-espresso": () => ({ name: "Bob the Mewlder", tags: ["common"], stripes: false,
        top: [{ f: "#f2c21a", s: "#7a5a06", w: 0.3, d: "M1.4 4.4C1.2 0 3.4 -2.2 6.5 -2.2C9.6 -2.2 11.8 0 11.6 4.4Z" }, { f: "#d8a408", d: "M8.6 -2C10.8 -1.4 11.8 0.4 11.6 4.4H9.8Q10.2 0.4 8.6 -2Z" },
            { s: "#a87e08", w: 0.45, d: "M5.6 -2Q5.3 1 5.5 4.2M7.4 -2Q7.7 1 7.5 4.2" }, { s: "#fff0a0", w: 0.35, d: "M2.6 2.6Q2.8 0 4.6 -1.2" },
            { f: "#f2c21a", s: "#7a5a06", w: 0.3, d: "M-0.8 4.8Q0 3.8 1.4 4Q6.5 4.6 11.6 4Q13 3.8 13.8 4.8Q12 6.2 6.5 6.2Q1 6.2 -0.8 4.8Z" }, { f: "#c8960a", d: "M-0.8 4.8Q1 5.6 6.5 5.6Q12 5.6 13.8 4.8Q12 6.2 6.5 6.2Q1 6.2 -0.8 4.8Z" }] }),
    // a tall battered brown pointed hat on a wide brim, its tip bent over to one side, creased and worn, one patch; no
    // face in its folds (b5-witchhat/w1 for the cone, brim and cloth folds; the bent tip and the wear are our own)
    "kona-light-roast": () => ({ name: "Harry Pawter", tags: ["common"], stripes: false,
        top: [{ f: "#6a4a2e", s: "#2a1a0e", w: 0.3, d: "M2.8 4.2Q3.6 0 5.2 -3.6Q6 -6 7.6 -7.2Q10 -7.6 11.6 -5.2L10.8 -4.6Q9.8 -6 8.6 -5.4Q8.4 -2 10.2 4.2Z" },
            { f: "#523820", d: "M8.6 -5.4Q8.4 -2 10.2 4.2H8.4Q7.4 -1 8.6 -5.4ZM10.8 -4.6Q9.8 -6 8.6 -5.4L9 -6.4Q10.4 -6.6 11.6 -5.2Z" },
            { s: "#3a2614", w: 0.3, d: "M4 1.4L6.2 0.6M4.8 -1.4L6.8 -2.4M7.6 -3.6L8.4 -4.4M8.6 1.2L9.6 2.2" },
            { f: "#8a6a44", s: "#3a2614", w: 0.15, d: "M5.6 2H7.2V3.4H5.6Z" },
            { f: "#6a4a2e", s: "#2a1a0e", w: 0.3, d: "M-2.6 5Q-0.2 3.6 2.8 3.8Q6.5 4.4 10.2 3.8Q13.2 3.6 15.6 5Q13.6 6.6 6.5 6.6Q-0.6 6.6 -2.6 5Z" },
            { f: "#523820", d: "M-2.6 5Q-0.6 6.6 6.5 6.6Q13.6 6.6 15.6 5Q13.4 5.8 6.5 5.8Q-0.4 5.8 -2.6 5Z" }, { s: "#8a6a44", w: 0.25, d: "M-1.8 4.8Q0.2 3.9 2.8 4.1" }] }),
    // a stack of three pale pink pastry boxes on the back, all the same width, laid stiff, each lid a little wider than its
    // box; one blue ribbon round the whole stack, tied in a bow on top; a small plain plum pillbox cap with a gold edge, no
    // lettering (b5-giftbox/w1 for the ribbon crossing and the bow; b5-box/w3 for a plain box and its lid edge; b5-pillbox/w1, w4 for the cap)
    "panama-cold-brew": () => { const T = "M8 2M22 5"; // the stack laid stiff, turning as one block
        return { name: "The Grand Budapest Hotpaw", tags: ["common"], stripes: false,
        body: [{ f: "#f2cdd6", s: "#7a4a5a", w: 0.25, d: "M10.8 5.2V2.6H18.4V5.2Z" + T }, { f: "#f8dde4", s: "#7a4a5a", w: 0.25, d: "M10.4 2.6V1.8H18.8V2.6Z" + T },
            { f: "#f2cdd6", s: "#7a4a5a", w: 0.25, d: "M10.8 1.8V-0.8H18.4V1.8Z" + T }, { f: "#f8dde4", s: "#7a4a5a", w: 0.25, d: "M10.4 -0.8V-1.6H18.8V-0.8Z" + T },
            { f: "#f2cdd6", s: "#7a4a5a", w: 0.25, d: "M10.8 -1.6V-4.2H18.4V-1.6Z" + T }, { f: "#f8dde4", s: "#7a4a5a", w: 0.25, d: "M10.4 -4.2V-5H18.8V-4.2Z" + T },
            { f: "#d8aab6", d: "M16.6 5.2V-5H18.4V5.2Z" + T },
            { f: "#5a8ac8", s: "#24406a", w: 0.2, d: "M14.2 5.2V-5H15.2V5.2Z" + T },
            { f: "#5a8ac8", s: "#24406a", w: 0.2, d: "M14.7 -5Q12.8 -7 12.2 -5.6Q12.6 -4.8 14.7 -5ZM14.7 -5Q16.6 -7 17.2 -5.6Q16.8 -4.8 14.7 -5Z" + T }] ,
        top: [{ f: "#5a2a5a", s: "#24102a", w: 0.25, d: "M3.4 1.4L3.6 -1.2Q6.5 -2 9.4 -1.2L9.6 1.4Q6.5 2.2 3.4 1.4Z" }, { f: "#7a4a7a", d: ell(6.5, -1.2, 2.9, 0.7) },
            { s: "#d8a838", w: 0.35, d: "M3.5 0.9Q6.5 1.7 9.5 0.9" }] }; },
    // a dark pack on the back, laid stiff: a tall case, a ribbed block on top, a lit blue bar on its face, a big round
    // drum at its foot standing out behind it, red lights round the drum's rim; the wand clipped upright at its front,
    // a silver tip at the top and a clear tube at the bottom, a black ribbed hose hanging from the pack's foot in one loop
    // to the wand's foot; no emblem (b6-pack2/w2 for the case, the ribbed block, the blue bar and the round drum at its
    // foot with its red lights; w3 for the wand clipped upright at the side and its hose)
    "kona-ristretto": () => { const T = "M8 2M22 5"; // the pack, hose and wand laid stiff together
        return { name: "Ghostpurrsters", tags: ["common"], stripes: false,
        body: [{ f: "#40444c", s: "#141518", w: 0.3, d: "M11.8 4.4V-5.4Q11.8 -6.2 12.6 -6.2H17.6Q18.4 -6.2 18.4 -5.4V0.4H15.6V4.4Z" + T },
            { s: "#9aa0aa", w: 0.3, d: "M12.2 4V-5.3Q12.2 -5.8 12.7 -5.8H16.4" + T },
            { f: "#6e737c", s: "#141518", w: 0.25, d: "M12.6 -7.8H16V-6.2H12.6Z" + T }, { s: "#3a3d44", w: 0.25, d: "M13.7 -7.7V-6.3M14.9 -7.7V-6.3" + T },
            { f: "#5ab4f0", s: "#123a5a", w: 0.15, d: "M16.6 -5H17.6V-1.4H16.6Z" + T },
            { f: "#2a2c32", s: "#141518", w: 0.3, d: oval(16.8, 2.4, 3.2, 3) + T }, { s: "#8a8e98", w: 0.35, d: oval(16.8, 2.4, 2.2, 2) + T },
            { f: "#ff3a1e", s: "#5a0a04", w: 0.12, d: oval(14.7, 2.6, 0.45, 0.45) + oval(16.8, 0.4, 0.45, 0.45) + oval(18.9, 2.2, 0.45, 0.45) + oval(16.6, 4.4, 0.45, 0.45) + T },
            { s: "#141518", w: 1, d: "M13.2 4.4Q12.6 9.4 10.4 8.8Q9.2 8.4 9.6 4.4" + T }, { s: "#555962", w: 0.3, d: "M13 5.6L12.3 5.6M12.6 7L11.9 6.8M11.6 8.4L11.4 7.8M10.2 8.4L10.4 7.8M9.6 7L9 7.2M9.6 5.6L9 5.6" + T },
            { f: "#1c1d20", s: "#0a0a0c", w: 0.2, d: "M8.8 -6.6H10.6V3H8.8Z" + T }, { f: "#c8ccd4", s: "#3a3e46", w: 0.15, d: "M9 -7.8H10.4V-6.6H9Z" + T },
            { f: "#c8dce4", s: "#4a5a62", w: 0.15, d: "M9.1 3H10.3V4.6H9.1Z" + T }, { s: "#9aa0aa", w: 0.25, d: "M9.3 -6.2V0" + T }] }; },
    // a tall olive canvas pack on the back, laid stiff, a rolled blanket strapped across its top, a coil of rope hung on its
    // front edge; the large thing is a flat round frying pan in light steel with a dark rim, hung outside the pack at its back
    // edge by its handle, the handle up (b6-pan/w3 for the round pan, its rim and the long straight handle; w1 for the
    // flat bowl inside the rim; b6-framepack/w4 for the straps round the load; w3 for a soft pack's flap)
    "peruvian-ristretto": () => { const T = "M8 2M22 5"; // the pack, the pan and the rope laid stiff together
        return { name: "Samwhisker", tags: ["common"], stripes: false,
        body: [{ s: "#2a2a2e", w: 1.2, d: "M22.6 -2.4L23.4 -8.4" + T }, { s: "#8a8e96", w: 0.5, d: "M22.6 -2.4L23.4 -8.4" + T }, { s: "#2a2a2e", w: 0.25, d: oval(23.3, -7.6, 0.25, 0.25) + T },
            { f: "#3a3c42", s: "#141518", w: 0.35, d: oval(22.4, 1.6, 4.6, 4.3) + T }, { f: "#d4d8de", d: oval(22.4, 1.6, 3.9, 3.6) + T }, { f: "#a4a8b0", s: "#7a7e86", w: 0.2, d: oval(22.6, 1.9, 2.7, 2.4) + T }, { s: "#f2f4f6", w: 0.35, d: "M19.4 0.2Q20 -1.4 21.8 -1.8" + T },
            { f: "#8a8a5a", s: "#34341c", w: 0.3, d: "M11 5.2V-3.2Q11 -4 11.8 -4H18.8Q19.6 -4 19.6 -3.2V5.2Z" + T }, { f: "#70703e", d: "M17.8 -4H18.8Q19.6 -4 19.6 -3.2V5.2H17.8Z" + T },
            { s: "#34341c", w: 0.3, d: "M11.2 -1.6H19.4" + T },
            { f: "#c4b48c", s: "#4a4230", w: 0.3, d: "M11.4 -4Q9.8 -4 9.8 -5.6Q9.8 -7.2 11.4 -7.2H19.2Q20.8 -7.2 20.8 -5.6Q20.8 -4 19.2 -4Z" + T }, { s: "#5a5038", w: 0.25, d: oval(11.2, -5.6, 0.9, 1.3) + T },
            { s: "#3a2c18", w: 0.45, d: "M13.4 -7.3V-3.9M17.6 -7.3V-3.9" + T },
            { s: "#d8b470", w: 0.5, d: oval(10.6, 1.6, 1, 1.6) + oval(10.4, 1.8, 0.6, 1.1) + T }] }; },
    // a round-topped blue shield over most of the back, laid stiff, a steel rim, its foot pointed over the flank, no
    // crest; a sword's hilt standing up behind it over the shoulder: a broad crossguard, a wrapped grip, a round pommel
    // (b6-shield/w1 for a shield's outline only; b6-hilt/w2 for the straight crossguard and the round pommel)
    "panama-ristretto": () => { const T = "M8 2M22 5"; // the shield and hilt laid stiff together
        return { name: "The Legend of Kitda", tags: ["common"], stripes: false,
        body: [{ s: "#a8b0bc", w: 0.9, d: "M11.2 -7.4L13.6 -2" + T },
            { f: "#2e5aa8", s: "#101e3e", w: 0.35, d: "M8.8 2.4V-2.2Q8.8 -7.2 15 -7.2Q21.2 -7.2 21.2 -2.2V2.4Q21.2 6.8 15 9.6Q8.8 6.8 8.8 2.4Z" + T },
            { f: "#24488a", d: "M18 -6.8Q21.2 -5.6 21.2 -2.2V2.4Q21.2 6.8 15 9.6Q19.2 6.6 19.2 2.4V-2.2Q19.2 -5 18 -6.8Z" + T },
            { s: "#c0c8d4", w: 0.55, d: "M9.6 2.4V-2.2Q9.6 -6.4 15 -6.4Q20.4 -6.4 20.4 -2.2V2.4Q20.4 6.2 15 8.7Q9.6 6.2 9.6 2.4" + T },
            { s: "#3a2416", w: 1.2, d: "M11.2 -7.4L9.9 -10.4" + T }, { s: "#8a5a34", w: 0.7, d: "M11.2 -7.4L9.9 -10.4" + T }, { s: "#d8c8a0", w: 0.25, d: "M10.6 -8.6L11.3 -8.9M10.2 -9.6L10.9 -9.9" + T },
            { s: "#2a3040", w: 1.1, d: "M9.2 -6.5L13.2 -8.3" + T }, { s: "#a8b8d0", w: 0.6, d: "M9.2 -6.5L13.2 -8.3" + T },
            { f: "#a8b8d0", s: "#2a3040", w: 0.25, d: oval(9.6, -11, 0.9, 0.9) + T }] }; },
    // a small crooked house on the back, laid stiff: a timbered lower floor, a narrower floor leaning on it under a
    // steep slate turret roof, a red tiled roof of another pitch beside it with a brick chimney and a puff of smoke,
    // lit windows (b6-crookedhouse/w2 for the dark timbers on pale walls and a pitched tiled roof; w1 for windows
    // set into a timbered upper floor; the lean and the mismatch are our own)
    "ethiopian-ristretto": () => { const T = "M8 2M22 5"; // the house laid stiff
        return { name: "Howl's Meowing Castle", tags: ["common"], stripes: false,
        body: [{ f: "#e8dcc0", s: "#3a2a1a", w: 0.3, d: "M10.2 5.2L10.4 -0.2H20.2L20 5.2Z" + T }, { s: "#4a3222", w: 0.35, d: "M13.6 -0.1V5.1M17 -0.1V5.1M10.4 2.4H20M13.6 2.4L17 -0.1" + T },
            { f: "#f2c050", s: "#4a3222", w: 0.15, d: "M11.4 3.2H12.8V4.6H11.4ZM17.8 3.2H19.2V4.6H17.8Z" + T },
            { f: "#a8b0b8", s: "#2e3238", w: 0.3, d: "M11 -0.1L11.8 -5H15.8L15.8 -0.1Z" + T }, { f: "#f2c050", s: "#2e3238", w: 0.15, d: "M12.8 -3.8H14.4V-2.2H12.8Z" + T },
            { f: "#4a5a7a", s: "#1e2638", w: 0.3, d: "M10.8 -4.8L13.4 -11L16.6 -4.8Z" + T }, { f: "#3a4862", d: "M13.4 -11L16.6 -4.8H14.8Z" + T },
            { f: "#8a4a3a", s: "#2a1810", w: 0.25, d: "M18 -3.2V-6H19.4V-3.2Z" + T },
            { f: "#b84a30", s: "#4a1a0e", w: 0.3, d: "M15.4 0L16.8 -3.6H20.2L21.4 0Z" + T }, { s: "#7a2a18", w: 0.2, d: "M15.9 -1.2H20.9M16.4 -2.4H20.5" + T },
            { f: "#d8d6d0", o: 0.85, d: oval(19, -7.2, 0.9, 0.7) + oval(20.2, -8.2, 1.1, 0.8) + T }] }; },
    // a charcoal coat; six big plates standing up along the back from the neck to the root of the tail, following it,
    // pointed and ragged like maple leaves, small at the neck and tail and clearly biggest over the middle, mid grey with
    // a pale edge, gaps between them so the row's top line is jagged; no wings (b6-plates/w3 for the row from the side,
    // the largest over the middle and their ragged edges; w2 for how they stand off the back)
    // a thin dark outline under the pale edge, as the other props have: on latte the pale edge alone melted into the cream
    "mexican-ristretto": () => { const d = [[1.8, 2.4, 2.4], [5, 3.6, 4.6], [9, 4.4, 7.4], [13, 4, 6], [16.4, 3.2, 4], [19.2, 2.2, 2.4]]
            .map(([c, w, h]) => "M" + [[-0.12, 0], [-0.3, -0.24], [-0.5, -0.3], [-0.38, -0.44], [-0.5, -0.64], [-0.28, -0.6], [-0.3, -0.84], [-0.13, -0.7], [0, -1], [0.13, -0.7], [0.3, -0.84], [0.28, -0.6], [0.5, -0.64], [0.38, -0.44], [0.5, -0.3], [0.3, -0.24], [0.12, 0]]
                .map(([x, y]) => r2(c + x * w) + " " + (y ? r2(y * h) : 0.4)).join("L") + "Z").join("");
        return { name: "Catzilla", tags: ["common"], fur: "#3c3c40", shade: "#28282c", stripes: false,
        body: [{ f: "#8c8c88", s: "#1e1e22", w: 0.8, uv: true, d }, { f: "#8c8c88", s: "#e8e8e2", w: 0.35, uv: true, d }] }; },
    // a rounded one-colour orange suit over the whole cat, its back raised into a dome so the body reads as one bean; the
    // head inside a hood of the same suit, no ears, one wide pale visor across the face with a glint; a small square pack
    // on the dome of the back (b6-spacesuit/w1 for a one-colour suit with a wide dark-rimmed visor; w4 for a square pack
    // on the back; drawn round and plain, away from our white bubble-helmet Astronaut)
    "brazilian-ristretto": () => ({ name: "Among Paws", tags: ["common"], fur: "#e07a2a", shade: "#b45a1a", ear: "none", stripes: false,
        body: [coat({ f: "#e07a2a", under: false, d: "M-0.6 0.6Q4 -2.6 10 -2.8Q16 -2.6 20.6 0.6V10.6H-0.6Z" }), coat({ f: "#b45a1a", under: false, d: "M14 -2.4Q18.4 -1.6 20.6 0.6V10.6H18.6Q19.4 4 14 -2.4Z" }),
            { f: "#c4661e", s: "#6a3008", w: 0.3, uv: true, d: "M7.6 -2.6V-6.6H12.4V-2.6Z" }, { f: "#a8521a", uv: true, d: "M11 -2.6V-6.6H12.4V-2.6Z" }],
        top: [{ f: "#e07a2a", s: "#6a3008", w: 0.3, d: "M0.6 8.6Q0 1.6 6.5 1.2Q13 1.6 12.4 8.6Z" }, { f: "#b45a1a", d: "M9.6 1.8Q13 2.8 12.4 8.6H10.8Q11.4 4 9.6 1.8Z" },
            { f: "#b8dcea", s: "#3a4a58", w: 0.35, d: "M1.4 6Q1.4 3.8 4.4 3.8H8.6Q11.6 3.8 11.6 6Q11.6 8.2 8.6 8.2H4.4Q1.4 8.2 1.4 6Z" }, { f: "#8ab0c4", d: "M1.6 6.8Q4 8.2 8.6 8.2Q11.6 8.2 11.6 6Q10.4 7.4 6.5 7.4Q3 7.4 1.6 6.8Z" },
            { s: "#ffffff", w: 0.4, d: "M3.2 5Q4.4 4.5 6.4 4.5" }] }),
    // a pale grey cube carried on the back, laid stiff: a big rounded plate on each corner, a short one on the middle of
    // each edge, a round plate in the middle with one soft pink spot, no heart (b6-cube2/w5 for the corner and edge
    // plates round a round middle plate; w4 for the grey of the plain cube under them)
    "guatemalan-ristretto": () => { const T = "M8 2M22 5"; // the cube laid stiff
        return { name: "Weighted Companion Cat", tags: ["common"], stripes: false,
        body: [{ f: "#9aa0a6", s: "#3e4248", w: 0.3, d: "M10.6 5.2V-4.4H20.2V5.2Z" + T },
            { f: "#e8eaec", s: "#5e6268", w: 0.25, d: ["M10.4 -4.6H13.8Q14.1 -4.6 14.1 -4.3V-1.6Q14.1 -1.3 13.8 -1.3H10.9L10.4 -1.8Z", "M20.4 -4.6H17Q16.7 -4.6 16.7 -4.3V-1.6Q16.7 -1.3 17 -1.3H19.9L20.4 -1.8Z",
                "M10.4 5.4H13.8Q14.1 5.4 14.1 5.1V2.4Q14.1 2.1 13.8 2.1H10.9L10.4 2.6Z", "M20.4 5.4H17Q16.7 5.4 16.7 5.1V2.4Q16.7 2.1 17 2.1H19.9L20.4 2.6Z",
                "M14.7 -4.6H16.1V-3.6H14.7Z", "M14.7 5.4H16.1V4.4H14.7Z", "M10.4 -0.1H11.4V1.5H10.4Z", "M20.4 -0.1H19.4V1.5H20.4Z"].join("") + T },
            { f: "#dcdee0", s: "#5e6268", w: 0.25, d: oval(15.4, 0.4, 1.9, 1.9) + T }, { f: "#f2a4c4", d: oval(15.4, 0.4, 1, 1) + T }] }; },
    // in square steps: a grass-topped dirt block on the back, laid stiff, its grass edge dripping down in steps; behind
    // it a pickaxe of square steps, its handle from the block up over the shoulder, its blue head across the top end
    // (b6-sod2/w5 for green grass on brown earth; b6-pickaxe/w3 for the head across the end of a long handle, curving
    // back at both points; the steps are our own)
    "burundi-ristretto": () => { const T = "M8 2M22 5", sq = cells => cells.map(([x, y]) => `M${x} ${y}H${x + 1}V${y + 1}H${x}Z`).join(""); // the block and pick laid stiff together
        return { name: "Minecat", tags: ["common"], stripes: false,
        body: [{ f: "#7a5232", s: "#2e1c0e", w: 0.2, d: sq([[10, -8], [11, -7], [12, -6], [13, -5], [14, -4], [15, -3]]) + T },
            { f: "#5ac8c0", s: "#1e4a48", w: 0.2, d: sq([[8, -5], [8, -6], [8, -7], [9, -8], [9, -9], [10, -9], [11, -10], [12, -10], [13, -10]]) + T },
            { f: "#8a5a34", s: "#2e1c0e", w: 0.3, d: "M11.4 5.2V-2.8H19.4V5.2Z" + T }, { f: "#6a4426", d: sq([[12.4, 0.4], [16.4, 1.4], [14, 3], [17.6, -0.6]]) + T },
            { f: "#5aa03a", s: "#24481a", w: 0.25, d: "M11.4 -2.8H19.4V-0.6H18.4V0.4H17.4V-0.6H15.4V0.4H14.4V-0.6H13.4V0.4H12.4V-0.6H11.4Z" + T }, { f: "#7cc04a", d: sq([[12.4, -2.8], [16.4, -2.8]]) + T }] }; },
    // a wicker basket on the back, laid stiff, wider at the rim than its foot, a thick rim; over the rim a big round
    // striped melon, a pale parsnip standing up with its leaves, a purple aubergine leaning out (b6-basket2/w1 for the
    // woven rows and the thick rim; w2 for a round basket's rim; b6-basket/w1 for a root's taper and the leaves from its
    // crown; w3 for the aubergine's curve and green cap)
    "rwandan-ristretto": () => { const T = "M8 2M22 5"; // the basket and what is in it laid stiff together
        return { name: "Purrdew Valley", tags: ["common"], stripes: false,
        body: [{ f: "#5e2a6a", s: "#2a0e30", w: 0.25, d: "M17.8 0.4Q19 -3.4 21.6 -4.4Q23 -4.4 22.6 -3Q21.4 -0.4 19.8 0.8Z" + T }, { f: "#7cb040", d: "M17.8 0.2Q18.2 -1.2 19.2 -1.8L20.2 0.2Z" + T },
            { f: "#3e8a3a", s: "#1a3e18", w: 0.3, d: oval(16.2, -1.2, 3.1, 2.9) + T }, { s: "#a8d070", w: 0.35, d: "M14.4 -3.6Q13.6 -1.2 14.4 1.2M16.2 -4V1.6M18 -3.6Q18.8 -1.2 18 1.2" + T },
            { s: "#3e7a2a", w: 0.5, d: "M12.6 -5Q11.6 -8 10 -8.8M12.8 -5Q12.6 -8.4 13.4 -9.6M13 -5Q14.2 -7.2 15.6 -7.8" + T },
            { f: "#f0e6c8", s: "#6a5a3a", w: 0.3, d: "M11.4 0.6Q11.2 -3.6 12.2 -5Q13.4 -5.2 13.9 -3.8Q14.2 -1.2 13.9 0.6Z" + T },
            { f: "#c8945a", s: "#4a3016", w: 0.3, d: "M10.4 -0.4H20.6L19.6 5.2H11.4Z" + T }, { f: "#a8743e", d: "M18.2 -0.4H20.6L19.6 5.2H17.8Z" + T },
            { s: "#7a4e24", w: 0.3, d: "M10.6 1.4H20.4M10.9 3H20.1M11.2 4.5H19.8M13.4 -0.4V5.2M15.8 -0.4V5.2" + T },
            { f: "#d8a868", s: "#4a3016", w: 0.3, d: "M10 -1.2H21V0.4H10Z" + T }] }; },
    // a white shirt with a red tie; a cricket bat across the back on a strap: the whole wrapped grip over the shoulder, round
    // shoulders, then a broad flat willow blade down past the rump, a paler edge down one side, a scuffed toe
    // (b7-bat/w4 for the blade's width against the grip and its shoulders; w3 for the ridge down the back of the blade)
    "kenyan-ristretto": () => {
        return { name: "Shaun of the Bread", tags: ["common"], stripes: false,
        body: [{ f: "#f2f2ee", uv: true, d: "M-0.5 -0.6H21V8.4H-0.5Z" }, { f: "#d2d6dc", uv: true, d: "M-0.5 5.6H21V8.4H-0.5Z" }, { s: "#8c919c", w: 0.3, uv: true, d: "M-0.5 -0.6H21V8.4H-0.5M12.6 0V8.2" },
            { s: "#2e2018", w: 1.7, uv: true, d: "M11.6 -0.3L8.8 7.4" }, { s: "#7a5230", w: 1, uv: true, d: "M11.6 -0.3L8.8 7.4" },
            { s: "#1c1a1c", w: 1.9, low: true, d: "M12 7.5M17.2 5M18.2 5.69M10.2 -0.5L14.9 3.3" }, { s: "#c23a30", w: 1.2, low: true, d: "M12 7.5M17.2 5M18.2 5.69M10.2 -0.5L14.9 3.3" }, { s: "#7a1e18", w: 0.3, low: true, d: "M12 7.5M17.2 5M18.2 5.69M11.1 -0.4L10.4 0.5M12.2 0.4L11.5 1.3M13.2 1.3L12.5 2.2M14.3 2.1L13.6 3.0" },
            { f: "#e2c084", s: "#4a3216", w: 0.45, low: true, d: "M12 7.5M17.2 5M18.2 5.69M14.2 3.9Q13.7 3.1 14.6 2.4Q15.6 1.8 16.7 2.5L25.1 9.2Q25.3 11.2 23.4 11.9L14.7 5.2Q14.0 4.6 14.2 3.9Z" }, { f: "#c69c5a", low: true, d: "M12 7.5M17.2 5M18.2 5.69M14.6 4.0L24.0 11.4L23.4 11.9L14.7 5.2Q14.3 4.6 14.6 4.0Z" }, { s: "#f4dfb0", w: 0.45, low: true, d: "M12 7.5M17.2 5M18.2 5.69M16.1 3.1L24.4 9.6" },
            { s: "#2e2018", w: 1.7, low: true, d: "M12 7.5M17.2 5M18.2 5.69M20.5 5.3L18.3 8.1" }, { s: "#7a5230", w: 1, low: true, d: "M12 7.5M17.2 5M18.2 5.69M20.5 5.3L18.3 8.1" }],
        top: [{ f: "#f2f2ee", s: "#8c919c", w: 0.25, d: "M2 10L6.5 12.2L5.1 13.7L1.4 11.6Z" }, { f: "#f2f2ee", s: "#8c919c", w: 0.25, d: "M11 10L6.5 12.2L7.9 13.7L11.6 11.6Z" },
            { f: "#c8281e", s: "#6a100a", w: 0.25, d: "M5.5 11.5H7.5L7 12.3L7.6 13.4L6.5 14.1L5.4 13.4L6 12.3Z" }] }; },
    // a big white blanket over the whole cat, up over the ears as a hood and falling to the floor in heavy folds, a woven
    // blue band near its edge; between its edges at the chest one warm light glows through (the basket of the first draft
    // bent with the back, so it was dropped; b7-towel/w6 for the heavy folds of a thrown blanket)
    "colombian-ristretto": () => ({ name: "E.T. the Extra-Purrestrial", tags: ["common"], stripes: false,
        body: [{ f: "#f1f0ea", uv: true, low: true, d: "M-0.5 -0.9H21.2L21.6 12.6L18 13L14 12.5L9 13L4 12.6L-0.5 13Z" }, { f: "#d3d7de", uv: true, low: true, d: "M-0.5 7.6L6 8.4L13 7.8L21.4 8.6L21.6 12.6L18 13L14 12.5L9 13L4 12.6L-0.5 13Z" },
            { s: "#6f93bd", w: 0.7, uv: true, low: true, d: "M-0.5 10.8L4 10.5L9 10.9L14 10.4L18 10.9L21.5 10.5" }, { s: "#9aa2ae", w: 0.35, uv: true, low: true, d: "M21.6 12.6L18 13L14 12.5L9 13L4 12.6L-0.5 13M4.6 1L5.4 9M10 0.4L9.6 9.4M15.6 0.8L16.4 9M-0.5 -0.9H21.2" }],
        leg: [{ up: true, uv: true, f: "#f1f0ea", d: "M-3 -4H24V12.4H-3Z" }],
        behind: [{ f: "#b9bfc9", d: HOOD + "L6.5 9Z" }],
        top: [{ f: "#f1f0ea", s: "#9aa2ae", w: 0.3, d: HOOD + HOODRIM + "Z" }, { s: "#9aa2ae", w: 0.4, d: "M9.4 13.4" + HOODRIM }, { s: "#d3d7de", w: 0.4, d: "M7.4 1.8Q11.4 2.8 12.2 7.6" },
            { f: "#ff9a4a", o: 0.35, d: oval(6.5, 13.2, 1.9, 1.25) }, { f: "#ff5a2a", d: oval(6.5, 13.25, 1.05, 0.95) }, { f: "#ffd8a0", d: oval(6.3, 13.1, 0.45, 0.4) }] }),
    // a bulky orange life vest in stitched panels, a dark opening at the neck, two black straps with pale buckles; along the
    // outside of the vest, held by two loops, a wooden oar, its grip over the shoulder and its long narrow blade past the rump (b7-vest/w5 for the padded panels, the thick collar and
    // the straps round it; b7-oar/w1 for the oar's long blade running into its shaft)
    "sumatran-ristretto": () => {
        return { name: "Life of Pie", tags: ["common"], stripes: false,
        body: [{ f: "#ef7a1c", s: "#8a3a06", w: 0.35, uv: true, d: "M0.6 -1.8Q7 -2.6 13.6 -1.8V8Q7 8.8 0.6 8Z" }, { f: "#c85a0c", uv: true, d: "M0.6 6.4H13.6V8Q7 8.8 0.6 8Z" },
            { s: "#8a3a06", w: 0.35, uv: true, d: "M4.8 -1.4V8.2M9.2 -1.4V8.2" }, { s: "#ffb060", w: 0.35, uv: true, d: "M1.6 -0.9H4M5.8 -1.1H8.2M10.2 -0.9H12.6" },
            { s: "#1c1a1c", w: 0.9, uv: true, d: "M0.6 2H13.6M0.6 6H13.6" }, { f: "#d8dce0", s: "#1c1a1c", w: 0.2, uv: true, d: "M6 1.2H8V2.8H6Z" }, { f: "#d8dce0", s: "#1c1a1c", w: 0.2, uv: true, d: "M6 5.2H8V6.8H6Z" },
            { s: "#3a2410", w: 1.6, low: true, d: "M12 7.5M17.2 5M18.2 5.69M9.8 0.6L19.7 6.9" }, { s: "#c08a4a", w: 0.95, low: true, d: "M12 7.5M17.2 5M18.2 5.69M9.8 0.6L19.7 6.9" }, { s: "#3a2410", w: 1.6, low: true, d: "M12 7.5M17.2 5M18.2 5.69M10.6 -0.7L9.0 1.8" }, { s: "#c08a4a", w: 0.95, low: true, d: "M12 7.5M17.2 5M18.2 5.69M10.6 -0.7L9.0 1.8" },
            { f: "#d8a45e", s: "#3a2410", w: 0.45, low: true, d: "M12 7.5M17.2 5M18.2 5.69M18.4 6.1Q19.3 5.0 20.7 5.7L26.0 9.4Q26.5 11.2 24.8 11.3L19.1 7.8Q18.1 7.1 18.4 6.1Z" }, { s: "#f0cc90", w: 0.4, low: true, d: "M12 7.5M17.2 5M18.2 5.69M20.0 6.5L25.1 9.9" },
            { s: "#1c1a1c", w: 0.9, low: true, d: "M12 7.5M17.2 5M18.2 5.69M13.2 1.6L12.0 3.5M17.5 4.3L16.2 6.2" }],
        top: [{ f: "#ef7a1c", s: "#8a3a06", w: 0.3, d: "M0.8 9.6Q6.5 13.2 12.2 9.6L12.8 12.1Q6.5 16.2 0.2 12.1Z" }, { s: "#ffb060", w: 0.35, d: "M2 11.1Q6.5 13.7 11 11.1" }] }; },
    // white hair swept back from the brow and down the nape; two swords in their sheaths across the back, side by side, one
    // long and one short, each with a straight guard and a round pommel, tips clear of the rump; two straps over the chest; dark studded leather (b7-swords/w4 and w6 for the
    // long grip, the straight guard and the round pommel)
    "honduran-ristretto": () => {
        return { name: "The Itcher", tags: ["common"], stripes: false,
        body: [{ f: "#3a3436", uv: true, d: "M-0.5 -0.6H21V9.6H-0.5Z" }, { f: "#2a2528", uv: true, d: "M-0.5 6H21V9.6H-0.5Z" }, { s: "#6e6468", w: 0.35, uv: true, d: "M-0.5 -0.6H21" },
            { f: "#b8bcc4", uv: true, d: [3, 6, 9, 12, 15, 18].map(x => oval(x, 2, 0.35, 0.35) + oval(x + 1.5, 4.6, 0.35, 0.35)).join("") }, { s: "#141518", w: 1.5, uv: true, d: "M10 -0.3L7.4 7.4M13 -0.3L10.4 7.4" }, { s: "#8a6238", w: 0.9, uv: true, d: "M10 -0.3L7.4 7.4M13 -0.3L10.4 7.4" },
            { f: "#6a4a30", s: "#141518", w: 0.45, low: true, d: "M12 7.5M17.2 5M18.2 5.69M15.8 1.9L23.5 7.5L24.0 8.6L22.7 8.6L14.9 3.3Z" }, { f: "#d8c070", s: "#141518", w: 0.35, low: true, d: "M12 7.5M17.2 5M18.2 5.69M22.6 6.7L23.5 7.5L24.1 8.8L22.7 8.6L21.7 8.0Z" },
            { s: "#141518", w: 1.5, low: true, d: "M12 7.5M17.2 5M18.2 5.69M15.3 2.6L12.4 0.6" }, { s: "#6a3a2a", w: 0.85, low: true, d: "M12 7.5M17.2 5M18.2 5.69M15.3 2.6L12.4 0.6" }, { s: "#141518", w: 1.5, low: true, d: "M12 7.5M17.2 5M18.2 5.69M16.3 0.8L13.9 4.1" }, { s: "#d8c070", w: 0.8, low: true, d: "M12 7.5M17.2 5M18.2 5.69M16.3 0.8L13.9 4.1" }, { f: "#d8c070", s: "#141518", w: 0.3, low: true, d: "M12 7.5M17.2 5M18.2 5.69" + oval(11.9, 0.3, 0.85, 0.85) },
            { f: "#4a3a34", s: "#141518", w: 0.45, low: true, d: "M12 7.5M17.2 5M18.2 5.69M14.1 3.2L24.1 10.2L24.5 11.4L23.3 11.4L13.2 4.6Z" }, { f: "#c4c8d0", s: "#141518", w: 0.35, low: true, d: "M12 7.5M17.2 5M18.2 5.69M23.1 9.4L24.1 10.2L24.7 11.5L23.3 11.4L22.2 10.7Z" },
            { s: "#141518", w: 1.5, low: true, d: "M12 7.5M17.2 5M18.2 5.69M13.7 3.9L10.8 1.8" }, { s: "#8a5a34", w: 0.85, low: true, d: "M12 7.5M17.2 5M18.2 5.69M13.7 3.9L10.8 1.8" }, { s: "#141518", w: 1.5, low: true, d: "M12 7.5M17.2 5M18.2 5.69M14.6 2.0L12.3 5.4" }, { s: "#c4c8d0", w: 0.8, low: true, d: "M12 7.5M17.2 5M18.2 5.69M14.6 2.0L12.3 5.4" }, { f: "#c4c8d0", s: "#141518", w: 0.3, low: true, d: "M12 7.5M17.2 5M18.2 5.69" + oval(10.2, 1.5, 0.85, 0.85) }],
        behind: [{ f: "#dfe3ea", s: "#7e8696", w: 0.3, d: "M3 4.6Q3.2 0.2 6.8 -0.2Q10.4 0 11.6 2.6Q13.8 4.6 14.6 8.2Q15 11.4 16 13.4Q13.8 13.2 13 12Q12.8 13.4 11.6 14.2L8.6 9Z" }],
        top: [{ f: "#eef0f4", s: "#7e8696", w: 0.25, d: "M4.2 3.9Q4.2 1.2 6.4 0.6Q8.6 0.4 9.2 2.2Q9.4 3 9 4.2Q8 2.9 7 3.2Q6.4 3.4 6 4.6Q5.4 3.4 4.2 3.9Z" }, { s: "#b4bcc8", w: 0.3, d: "M5.2 3Q5.6 1.8 6.8 1.4M7.6 2.6Q7.8 1.8 7.4 1.2" }, { s: "#c4ccd6", w: 0.35, d: "M12 6.6Q13.2 9 13.6 11.4" }] }; },
    // a saucepan worn upside down between the ears: a flat base on top, straight sides, a rolled rim, one long dark handle
    // out to the side and slightly up (b7-pan/w5 for the straight sides, the rim and the long black handle with its socket)
    "java-ristretto": () => { const T = "M8 2M22 5"; // the flower laid stiff
        return { name: "Plants vs. Zoomies", tags: ["common"], stripes: false,
        body: [{ s: "#1e4a18", w: 1.2, d: "M14.6 5.4Q15.8 1.4 15 -2.4" + T }, { s: "#58a838", w: 0.7, d: "M14.6 5.4Q15.8 1.4 15 -2.4" + T },
            { f: "#58a838", s: "#1e4a18", w: 0.25, d: "M15.2 2.6Q17 -0.4 20 0.6Q18.6 3.4 15.2 2.6ZM15 3.4Q12.8 0.8 10.2 2.2Q11.8 4.6 15 3.4Z" + T },
            { f: "#ffc822", s: "#8a5a04", w: 0.25, d: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => { const a = k * Math.PI / 5; return oval(r2(15 + 2.7 * Math.cos(a)), r2(-5 + 2.7 * Math.sin(a)), 1.25, 1.25); }).join("") + T },
            { f: "#7a4a1c", s: "#4a2a0c", w: 0.25, d: oval(15, -5, 2.1, 2.1) + T }, { f: "#a8702c", d: oval(14.5, -5.5, 0.9, 0.8) + T }],
        top: [{ s: "#6c6e78", w: 1.7, d: "M3 1.9L-5.4 -0.7" }, { s: "#26262b", w: 1.1, d: "M0.6 1.2L-5.2 -0.6" }, { s: "#b4bac4", w: 0.9, d: "M3 1.9L0.4 1.1" },
            { f: "#b4bac4", s: "#3a3e46", w: 0.35, d: "M2.2 3.4L2.5 -0.9Q2.6 -1.8 3.5 -1.8H9.5Q10.4 -1.8 10.5 -0.9L10.8 3.4Z" }, { f: "#8a909c", d: "M8.6 -1.8H9.5Q10.4 -1.8 10.5 -0.9L10.8 3.4H8.8Z" }, { s: "#eef1f5", w: 0.5, d: "M3.9 -0.8L3.7 2.4" },
            { f: "#ccd1d8", s: "#3a3e46", w: 0.3, d: "M1.6 3H11.4V4.2H1.6Z" }] }; },
    // a tartan dressing gown to below the belly, a plain shawl collar; over the back the large thing, a
    // plain cream towel hanging past the hem, two teal bands near its end and a short fringe (b7-robe/w3 for the shawl collar and the
    // belt; b7-tartan/w1 for the broad bands with fine lines; b7-towel/w3 for the towel's woven band)
    "costa-rican-ristretto": () => ({ name: "The Hitchpurrer's Guide to the Galaxy", tags: ["common"], stripes: false,
        body: [{ f: "#8e2a2e", uv: true, d: "M-0.5 -0.6H21V11H-0.5Z" }, { s: "#24344e", w: 1.5, o: 0.75, uv: true, d: "M3.4 0.4V10M10.2 0.4V10M17 0.4V10M0.4 3H20M0.4 9H20" }, { s: "#e8c86a", w: 0.25, uv: true, d: "M6.8 -0.6V11M13.6 -0.6V11M-0.5 0.9H21M-0.5 6.2H21" },
            { s: "#4a1216", w: 0.4, uv: true, d: "M-0.5 11H21" }, 
            { f: "#f4efdc", s: "#6e6a52", w: 0.35, uv: true, low: true, d: "M8.6 -1.9Q11.4 -2.7 14 -1.9L15.2 5L15.4 12.4H8.6L8.2 5Z" }, { f: "#d6cfb2", uv: true, low: true, d: "M12.8 -2.2L14 -1.9L15.2 5L15.4 12.4H13.4L13.4 5Z" },
            { s: "#c4bc9a", w: 0.3, uv: true, low: true, d: "M10 -1.8L10 7M11.8 -2L11.8 7" }, { s: "#3f8f8a", w: 0.8, uv: true, low: true, d: "M8.5 8.6H15.3M8.5 10.2H15.4" }, { s: "#6e6a52", w: 0.35, uv: true, low: true, d: "M9 12.4V13.6M10.2 12.4V13.6M11.4 12.4V13.6M12.6 12.4V13.6M13.8 12.4V13.6M15 12.4V13.6" }],
        leg: [{ up: true, uv: true, hind: true, f: "#8e2a2e", d: "M-3 -4H24V11H-3Z" }, { hind: true, sit: true, f: "#8e2a2e", d: "M-3 -5.5H5.4V5.5H-3Z" }],
        top: [{ f: "#2c4468", s: "#101a2a", w: 0.3, d: "M0.8 9.2Q3 11.2 6.4 11.9Q10 11.2 12.2 9.2L12.8 11.3Q10.6 13.5 6.7 14.3Q2.4 13.5 0.2 11.3Z" }, { s: "#6f8cb8", w: 0.3, d: "M1.5 10.5Q3.4 12.4 6.6 13.1Q10 12.4 11.7 10.5" }] }),
    // a cut green crystal hanging above the head, a clear gap to the brow and both ears: a long double point, three faces
    // above the girdle and three below, light on the left, dark on the right (b8-crystal/w6 for the light and dark
    // facets side by side; the double point is the reference's own form)
    "ethiopian-espresso": () => ({ name: "The Sips", tags: ["common"], stripes: false,
        top: [{ f: "#3fce5e", s: "#0c4a1e", w: 0.45, d: "M6.5 -8.8L9.1 -4.5L6.5 -0.2L3.9 -4.5Z" },
            { f: "#a4f4b0", d: "M6.5 -8.8L3.9 -4.5L5.6 -3.9Z" }, { f: "#48d868", d: "M6.5 -8.8L5.6 -3.9L7.7 -3.9Z" }, { f: "#1f9a44", d: "M6.5 -8.8L7.7 -3.9L9.1 -4.5Z" },
            { f: "#62e07c", d: "M3.9 -4.5L5.6 -3.9L6.5 -0.2Z" }, { f: "#26ac4c", d: "M5.6 -3.9L7.7 -3.9L6.5 -0.2Z" }, { f: "#127030", d: "M7.7 -3.9L9.1 -4.5L6.5 -0.2Z" },
            { s: "#e8ffec", w: 0.35, d: "M5.9 -7L4.8 -4.9" }] }),
    // a covered wagon over the back, laid stiff: white canvas over hoops, sagging a little between them, its round mouth
    // open to the front and dark inside, a plank bed under it, two spoked wheels against the flank (b8-wagon/w6 for the
    // canvas higher and wider at the mouth, the hoops showing through, the plank bed and the rust red wheels)
    "kenyan-espresso": () => { const T = "M8 2M22 5"; // canvas, bed and wheels laid stiff together
        const wheel = x => oval(x, 7.6, 2.2, 2.2), spokes = x => `M${r2(x - 2)} 7.6H${r2(x + 2)}M${x} 5.6V9.6M${r2(x - 1.4)} 6.2L${r2(x + 1.4)} 9M${r2(x - 1.4)} 9L${r2(x + 1.4)} 6.2`;
        return { name: "The Oregon Tail", tags: ["common"], stripes: false,
        body: [{ f: "#f6f1e4", s: "#5a5040", w: 0.35, d: "M9.4 4L8.8 -3.2Q9.4 -6.8 11.4 -6.6Q12.6 -5.7 13.8 -5.9Q15.2 -5.1 16.6 -5.3Q18 -4.5 19.4 -4.6Q21.6 -4 21.6 -1.4L21 4Z" + T },
            { f: "#d6ccb6", d: "M9.4 4L9.3 2.1Q15 2.9 21.2 1.9L21 4Z" + T }, { s: "#b4a88e", w: 0.4, d: "M13.7 -5.6Q14.4 -0.8 14 3.8M16.6 -5Q17.2 -0.8 16.8 3.8M19.4 -4.3Q19.9 -0.8 19.4 3.8" + T },
            { f: "#3a2e24", s: "#f6f1e4", w: 0.9, d: oval(10, -1.3, 1.7, 4.5) + T }, { s: "#5a5040", w: 0.25, d: oval(10, -1.3, 2.2, 5) + T },
            { f: "#7a5230", s: "#2e1c0e", w: 0.35, d: "M8.4 3.8H21.8L21.2 6.6H9.2Z" + T }, { s: "#4e3018", w: 0.25, d: "M8.8 5.2H21.4" + T },
            { f: "#40000000", d: wheel(12) + wheel(18.8) + T }, { s: "#d8703a", w: 0.35, d: spokes(12) + spokes(18.8) + T }, { s: "#8e3c1a", w: 0.7, d: wheel(12) + wheel(18.8) + T },
            { f: "#e8b070", s: "#4a1e0c", w: 0.2, d: oval(12, 7.6, 0.5, 0.5) + oval(18.8, 7.6, 0.5, 0.5) + T }] }; },
    // a ginger mackerel tabby; above its ears, on a narrow foot between them, a lit taxi roof light: a low, wide yellow
    // box, its top corners round, one row of black and white chequers, a warm glow round it; no lettering (from
    // the known form, no photo)
    "colombian-espresso": () => merge({ name: "Crazy Tabby", tags: ["common"], fur: "#d9822b", shade: "#b5651c",
        behind: [{ f: "#30ffd860", d: oval(6.6, -3.2, 6.6, 4.8) }, { f: "#40ffe07a", d: oval(6.6, -3.2, 5.4, 3.7) }],
        top: [{ f: "#3a3632", s: "#141210", w: 0.3, d: "M5.6 -0.6H7.6V1.8H5.6Z" + oval(6.6, 2.4, 2.2, 0.8) }, // the foot, narrow between the ears
            { f: "#ffd02a", s: "#5a3a04", w: 0.4, d: "M2.4 -0.6V-4.4Q2.4 -5.9 3.9 -5.9H9.3Q10.8 -5.9 10.8 -4.4V-0.6Z" }, { f: "#fff4b4", d: "M3.2 -3.5V-4.3Q3.2 -5.1 4 -5.1H9.2Q10 -5.1 10 -4.3V-3.5Z" },
            { f: "#fbf8ee", d: "M2.6 -2.9H10.6V-0.9H2.6Z" }, { f: "#1a1816", d: [0, 1, 2, 3].map(k => `M${r2(2.6 + k * 2)} -2.9H${r2(3.6 + k * 2)}V-1.9H${r2(2.6 + k * 2)}ZM${r2(3.6 + k * 2)} -1.9H${r2(4.6 + k * 2)}V-0.9H${r2(3.6 + k * 2)}Z`).join("") }] }, pat.tabby("#8e4410")),
    // a great double axe slung over the back, laid stiff: one wide golden blade each side of the shaft, waisted at the
    // socket and flaring to horned corners, a pale ground edge; a bound wooden shaft held by a small
    // leather loop (b8-axe/w6 for the waisted blade, its concave flanks and the drawn out corners)
    "brazilian-espresso": () => { const T = "M8 2M22 5", A = 0.47, B = 0.88; // the axe laid stiff, leaning back: along its shaft (A, B)
        const at = (x, y) => `${r2(13.4 + x * B + y * A)} ${r2(-1 - x * A + y * B)}`, P = (...q) => q.map(([c, ...n]) => c + [0, 2].filter(i => i < n.length).map(i => at(n[i], n[i + 1])).join(" ")).join("") + T;
        const blade = m => P(["M", 0.4 * m, -1.5], ["Q", 3 * m, -1.7, 4.4 * m, -4.6], ["Q", 7 * m, 0, 4.4 * m, 4.6], ["Q", 3 * m, 1.7, 0.4 * m, 1.5]).replace(T, "Z" + T);
        const edge = m => P(["M", 4.4 * m, -4.4], ["Q", 6.8 * m, 0, 4.4 * m, 4.4]);
        return { name: "Golden Snacks", tags: ["common"], fur: "#d6ab5c", shade: "#b4873c", stripes: false,
        body: [
            { s: "#2e1a0c", w: 1.5, d: P(["M", 0, -3], ["L", 0, 11.2]) }, { s: "#8a5a34", w: 0.9, d: P(["M", 0, -3], ["L", 0, 11.2]) }, { s: "#e8c890", w: 0.3, d: P(["M", -0.5, 5], ["L", 0.5, 5.5], ["M", -0.5, 6.2], ["L", 0.5, 6.7], ["M", -0.5, 7.4], ["L", 0.5, 7.9]) },
            { f: "#f0b422", s: "#6a4204", w: 0.4, d: blade(1) }, { f: "#d8941a", s: "#6a4204", w: 0.4, d: blade(-1) }, { s: "#fff0b4", w: 0.7, d: edge(1) + edge(-1) },
            { f: "#b87a14", s: "#5a3804", w: 0.3, d: P(["M", -1, -2.4], ["L", 1, -2.4], ["L", 1, 2.4], ["L", -1, 2.4]).replace(T, "Z" + T) }, { f: "#f0b422", s: "#6a4204", w: 0.3, d: P(["M", -0.8, -2.4], ["L", 0, -4.6], ["L", 0.8, -2.4]).replace(T, "Z" + T) }, { s: "#3a2010", w: 1.3, d: P(["M", -0.9, 8.6], ["Q", 0, 9.3, 0.9, 8.6]) }, { s: "#a8683a", w: 0.6, d: P(["M", -0.9, 8.6], ["Q", 0, 9.3, 0.9, 8.6]) }] }; },
    // a miner's hard helmet over the ears, a ridge from front to back and a short brim, a big round lamp at its brow, lit,
    // its cable over the crown to a small battery at the back; a short
    // beard from the cheeks, two short braids in gold rings under the chin, clear of the muzzle (b8-minerhelmet/w6 for the large lamp in a dark rim standing off the
    // front, the ribbed crown, the brim turned out all round and the cable)
    "guatemalan-espresso": () => ({ name: "Deep Rock Galactose", tags: ["common"], fur: "#868a92", shade: "#646870", stripes: false,
        top: [{ f: "#c8582a", s: "#3e1608", w: 0.4, d: "M1.4 3.4C1.2 -5 11.8 -5 11.6 3.4Z" }, { f: "#9a3e1a", d: "M8.4 -2.4C10.6 -1.2 11.6 1 11.6 3.4H9.4C9.6 1 9.4 -1 8.4 -2.4Z" },
            { s: "#ee8a56", w: 0.6, d: "M2.6 1.2Q3 -1.4 4.6 -2.2" }, { s: "#7a2e12", w: 0.4, d: "M7.6 -2.8Q9 -0.4 9 3" },
            { f: "#a84620", s: "#3e1608", w: 0.35, d: "M0.6 3.1Q6.5 1.9 12.4 3.1L12.8 4.4Q6.5 3 0.2 4.4Z" },
            { s: "#26262b", w: 0.6, d: "M6.6 -1.6Q8.4 -3.4 10 -1.9Q11.2 -0.8 11.4 0.8" }, { f: "#3a3e46", s: "#141518", w: 0.3, d: "M10.4 0.6H12.6V3.2H10.4Z" }, { s: "#ffcc2a", w: 0.4, d: "M11 1.3H12" },
            { f: "#38fff0b0", d: oval(5.2, -0.2, 3.7, 3.5) }, { f: "#4a4e56", s: "#1a1c20", w: 0.35, d: oval(5.2, -0.2, 2.5, 2.4) }, { f: "#fff2b4", s: "#c8a030", w: 0.3, d: oval(5.2, -0.2, 1.7, 1.6) }, { f: "#ffffff", d: oval(4.7, -0.7, 0.7, 0.6) },
            { f: "#c8641e", s: "#5e2808", w: 0.35, d: "M1.3 7.2C2 7.8 2.3 9 2.9 10.2C3.5 11.1 4.6 11.5 5.8 11.5C7.4 11.5 8.6 11 9.2 10C9.8 9 10.2 7.8 11.3 6.8C12 9.4 11 11.8 9.2 12.8L8.7 14.2H7.4L6.9 13.2H4.7L4.3 14.2H3L2.5 12.8C1 11.4 0.7 9.2 1.3 7.2Z" },
            { s: "#8e3e0e", w: 0.3, d: "M1.8 9.2Q2.2 10.8 3.2 11.8M10.8 9Q10.3 10.8 9 11.8M5.8 12V12.9" }, { s: "#ffd24a", w: 0.5, d: "M2.9 13.3H4.5M7.2 13.3H8.8" }] }),
    // a one-piece jellybean suit, round over the back and under the belly, one light along the top, its hood closed snug
    // round the face and under the chin; a small crown set between the ears (from the known form: a bean's smooth
    // outline, no face or sign on it)
    "peruvian-espresso": () => { const face = "M5.8 3.8C3.2 3.8 1.8 5.6 1.8 7.8C1.8 10 3.2 11.8 5.8 11.9C8.6 12 10.5 10.6 10.5 8.2C10.5 5.8 8.6 3.8 5.8 3.8Z"; // wound against the hood, so it is its opening
        return { name: "Furball Guys", tags: ["common"], stripes: false, legs: ["#cc4680", "#f0609c"], sleeves: true,
        body: [{ f: "#f0609c", uv: true, low: true, d: "M-0.5 0Q3 -2.6 9.6 -3.4Q16.6 -3.2 20.6 -0.4Q22 5 20.4 10.4Q14 13 8 12.6Q2 12.4 -0.5 9Z" }, { s: "#8a2450", w: 0.35, uv: true, d: "M3 -1.8Q6 -3 9.6 -3.4Q16.6 -3.2 20.6 -0.4" }, { s: "#ffa8cc", w: 0.8, uv: true, d: "M6.4 -1.4Q10 -2.3 15.2 -1.5" }],
        leg: [{ up: true, uv: true, f: "#f0609c", d: "M-3 -4H24V13H-3Z" }],
        top: [{ f: "#f0609c", d: HOOD + "C12.8 4.8 13.2 8 12.2 10.2C11 12.8 8.4 13.6 5.6 13.3C2.6 13 0.8 10.8 0.7 8.2Q0.7 7.2 1.3 6.6Z" + face }, { s: "#8a2450", w: 0.35, d: "M11.6 3.8C13 6 13 8.6 12.2 10.2C11 12.8 8.4 13.6 5.6 13.3" }, { s: "#8a2450", w: 0.35, d: face }, { s: "#ffa8cc", w: 0.5, d: "M9.4 3Q11.4 4.6 11.7 7.2" },
            { f: "#ffcc2a", s: "#7a5204", w: 0.35, d: "M4.2 2.2L3.6 -2.2L5.4 -0.6L6.6 -3L7.8 -0.6L9.6 -2.2L9 2.2Z" }, { s: "#fff0a8", w: 0.4, d: "M4.7 1.2H8.6" }] }; },
    // eight balloons in three tiers, wide at the top and narrow at the knot, every string running to one brass ring on a
    // walking harness; tied at the ring they float straight up in every pose (b9-balloons/w4 for the crowd as one mass, the
    // tiers overlapping, the strings meeting in one point)
    "panama-espresso": () => { const T = "M15.9 6.3", K = [15.9, 5.7]; // where the bunch is tied
        const R0 = "#d8402e", R1 = "#7a1a10", bunch = [[13.6, -5.5, "#e0483e", "#8a1c16"], [16.6, -6.1, "#ffd23a", "#96700a"], [19.4, -5.1, "#4a9ae0", "#1c4c82"], [12.1, -2.8, "#58b858", "#1e6426"],
            [20.4, -2.3, "#f08838", "#92460c"], [14.9, -3.3, "#a878dc", "#543088"], [18, -3.1, "#f27cae", "#983460"], [16.3, -0.7, "#42c0b4", "#12665e"]];
        return { name: "Catch Up", tags: ["common"], stripes: false,
        body: [{ f: R0, s: R1, w: 0.2, uv: true, d: "M0.2 4.2Q3 6 6 5.2T9 4V6.4Q7.4 6.6 6 7.6T0.2 6.8Z" }, { f: R0, s: R1, w: 0.2, uv: true, d: band(9.4, 2) }, { s: "#ffb49a", w: 0.2, uv: true, d: "M8.8 0.6V9.2M10 0.6V9.2" },
            { s: "#6a6058", w: 0.25, low: true, d: T + bunch.map(b => `M${b[0]} ${b[1]}L${K[0]} ${K[1]}`).join("") }]
            .concat(...bunch.map(([x, y, f, s]) => [{ f, s, w: 0.3, low: true, d: T + `M${x} ${r2(y - 2.5)}C${r2(x + 2.9)} ${r2(y - 2.5)} ${r2(x + 2.5)} ${r2(y + 1)} ${x} ${r2(y + 2.3)}C${r2(x - 2.5)} ${r2(y + 1)} ${r2(x - 2.9)} ${r2(y - 2.5)} ${x} ${r2(y - 2.5)}Z` },
                { s: "#b0ffffff", w: 0.45, low: true, d: T + `M${r2(x - 1.1)} ${r2(y - 0.3)}Q${r2(x - 1.2)} ${r2(y - 1.4)} ${r2(x - 0.4)} ${r2(y - 1.8)}` }]))
            .concat([{ f: "#f0c24a", s: "#6a4a08", w: 0.3, low: true, d: T + oval(K[0], K[1], 0.9, 0.9) }]) }; },
    // plain blocks stacked on the back, laid stiff: two cubes seen from above, each with a lit top, a mid and a dark side,
    // the third short and flat-topped with one dark eye slot; one thin strap over them, the body strap right under them; a pale cape, a band along its
    // hem, a little shorter at the back, a small collar (own drawing, the look's own block)
    "kona-espresso": () => { const T = "M8 2M22 5", x = 14.6, line = { s: "#8a80a8", w: 0.12 };
        const cube = (y, a, h, top, l, r) => [Object.assign({ f: l, d: `M${r2(x - a)} ${y}L${x} ${r2(y + a / 2)}V${r2(y + a / 2 + h)}L${r2(x - a)} ${r2(y + h)}Z` + T }, line), Object.assign({ f: r, d: `M${r2(x + a)} ${y}L${x} ${r2(y + a / 2)}V${r2(y + a / 2 + h)}L${r2(x + a)} ${r2(y + h)}Z` + T }, line),
            Object.assign({ f: top, d: `M${x} ${r2(y - a / 2)}L${r2(x + a)} ${y}L${x} ${r2(y + a / 2)}L${r2(x - a)} ${y}Z` + T }, line)];
        return { name: "Meownument Valley", tags: ["common"], fur: "#b7a59c", shade: "#97857e", stripes: false,
        body: [{ f: "#ece4f8", uv: true, low: true, d: "M1.6 -1Q11 -2 19.4 -0.8L18.8 7.4Q11 11 1 10Z" }, { s: "#8a74c4", w: 1, uv: true, low: true, d: "M1.1 9.4Q11 10.4 18.8 6.9" }, { s: "#c4b6e4", w: 0.35, uv: true, low: true, d: "M6 -0.6Q5.4 4 5.8 9M16.6 -0.6Q17 4 16.6 7.2" },
            { f: "#6a4a34", uv: true, d: band(8.2, 1.3) },
            ...cube(-0.2, 3.9, 3, "#f8dcae", "#eaa58c", "#c27468"), ...cube(-3.7, 3.1, 2.4, "#c8ece4", "#8accc4", "#5a9c9c"), ...cube(-6.5, 2.3, 1.9, "#f8c8cc", "#e494a4", "#b4687c"),
            { f: "#2a2440", d: "M12.7 -5.6L14.2 -4.9V-3.9L12.7 -4.6Z" + T },
            { s: "#6a4a34", w: 0.35, d: "M14.6 -5.2V5.8" + T }],
        top: [{ f: "#dcd0f2", s: "#6a5a94", w: 0.3, d: "M1.4 9.6Q3.4 11.4 6.4 11.9Q9.8 11.4 11.6 9.6L12 11Q10 12.8 6.6 13.3Q3 12.8 1 11Z" }] }; },
    // two thick tentacles from the top of the head falling back over the neck, one longer, each tapering to a curled end
    // dipped in the other colour, pale suckers on the underside only; an ink tank strapped on the back, two thirds full; blots
    // of the second colour on a bright coat (b9-tentacle/w1 for the taper and the curl, w2 for the suckers, larger towards the thick part)
    "sumatran-espresso": () => { const T = "M8 2M22 5", A = "#ff7a22", D = "#8e3204", B = "#3a50e8", E = "#141c78";
        return { name: "Splatabby", tags: ["common"], fur: "#ffd23c", shade: "#dca41c", stripes: false, tail: { tip: B },
        body: [{ f: B, uv: true, d: "M3.6 3.4Q4.6 1.6 6.2 3Q8.4 2.4 8 4.6Q9.6 6.2 7.4 6.8Q7 9 5.2 7.4Q2.6 8 3.4 5.8Q2 4.4 3.6 3.4Z" }, { f: B, uv: true, d: "M16.6 4.4Q18 3 18.8 4.8Q20 5.4 18.8 6.6Q18.2 8.2 17 6.8Q15.4 6.4 16.6 4.4Z" + oval(13.6, 8.2, 0.5, 0.7) },
            { f: "#26262e", uv: true, d: band(12.4, 1.3) },
            { f: "#e4f4ff", s: "#1c2430", w: 0.35, d: "M17.36 -1.31H21.44V4.98Q21.44 6 20.42 6H18.38Q17.36 6 17.36 4.98Z" + T }, { f: B, d: "M17.79 0.73Q18.72 0.13 19.48 0.73T21.02 0.73V4.81Q21.02 5.58 20.25 5.58H18.55Q17.79 5.58 17.79 4.81Z" + T },
            { f: "#7c8cff", d: oval(18.8, 3.11, 0.34, 0.34) + oval(20, 2.09, 0.26, 0.26) + T }, { s: "#ffffff", w: 0.45, d: "M18.21 -0.54V3.79" + T },
            { f: "#2e3440", s: "#12161e", w: 0.3, d: "M16.93 -2.5H21.87V-1.22H16.93Z" + T }, { f: "#2e3440", s: "#12161e", w: 0.3, d: "M18.55 -3.52H20.25V-2.5H18.55Z" + T }, { s: "#2e3440", w: 0.55, d: "M21.61 -1.91Q23.14 -1.65 22.71 0.39Q22.46 1.75 22.88 2.94" + T }],
        behind: [{ f: A, s: D, w: 0.4, d: "M4.68 2.04Q6.06 0.07 7.07 -0.61Q8.08 -1.28 9.22 -1.56Q10.37 -1.83 11.53 -1.65Q12.68 -1.47 13.68 -0.78Q14.67 -0.08 15.25 1.07Q15.84 2.22 15.95 2.98Q16.06 3.75 16.07 4.42Q16.07 5.08 16.05 5.68Q16.03 6.29 16.04 6.86Q16.05 7.43 16.14 8.00Q16.24 8.57 16.46 9.18Q16.69 9.79 16.97 10.17Q17.25 10.54 17.55 10.72Q17.86 10.89 18.13 10.91Q18.40 10.94 18.59 10.85Q18.78 10.76 18.88 10.57Q18.97 10.38 18.90 9.97L18.83 9.55Q19.03 8.98 19.57 9.25Q19.98 10.40 19.81 10.94Q19.65 11.47 19.20 11.79Q18.75 12.11 18.16 12.16Q17.58 12.20 16.97 11.96Q16.37 11.71 15.84 11.16Q15.31 10.61 14.93 9.87Q14.56 9.12 14.36 8.41Q14.16 7.70 14.08 7.03Q14.00 6.36 13.96 5.74Q13.91 5.13 13.86 4.56Q13.80 3.99 13.68 3.49Q13.56 2.98 13.16 2.33Q12.76 1.67 12.27 1.40Q11.77 1.13 11.19 1.10Q10.61 1.08 10.00 1.29Q9.40 1.49 8.90 1.90Q8.39 2.31 8.06 2.94L7.72 3.56Z" }, { f: B, s: E, w: 0.3, d: "M16.24 8.57Q16.69 9.79 16.97 10.17Q17.25 10.54 17.55 10.72Q17.86 10.89 18.13 10.91Q18.40 10.94 18.59 10.85Q18.78 10.76 18.88 10.57Q18.97 10.38 18.90 9.97L18.83 9.55Q19.03 8.98 19.57 9.25Q19.98 10.40 19.81 10.94Q19.65 11.47 19.20 11.79Q18.75 12.11 18.16 12.16Q17.58 12.20 16.97 11.96Q16.37 11.71 15.84 11.16Q15.31 10.61 14.93 9.87L14.56 9.12Z" }, { f: "#ffe0c0", s: D, w: 0.15, d: oval(8.35, 1.15, 0.57, 0.57) + oval(10.54, 0.28, 0.53, 0.53) + oval(12.69, 0.72, 0.49, 0.49) + oval(13.80, 1.86, 0.45, 0.45) + oval(14.47, 4.52, 0.40, 0.40) + oval(14.59, 6.97, 0.36, 0.36) + oval(15.02, 8.97, 0.31, 0.31) },
            { f: A, s: D, w: 0.4, d: "M6.37 2.39Q7.38 1.05 8.03 0.61Q8.68 0.16 9.42 0.04Q10.16 -0.09 10.85 0.17Q11.55 0.43 12.05 1.01Q12.55 1.60 12.80 2.40Q13.05 3.20 13.09 3.67Q13.14 4.14 13.12 4.57Q13.09 4.99 13.04 5.37Q13.00 5.75 12.97 6.09Q12.94 6.43 12.95 6.75Q12.97 7.07 13.06 7.39Q13.15 7.71 13.29 7.94Q13.44 8.16 13.59 8.26Q13.75 8.35 13.90 8.36Q14.05 8.37 14.16 8.32Q14.26 8.27 14.32 8.18Q14.37 8.09 14.33 7.87L14.28 7.65Q14.48 7.25 14.92 7.35Q15.20 8.10 15.08 8.48Q14.97 8.85 14.66 9.08Q14.35 9.31 13.95 9.35Q13.55 9.39 13.14 9.22Q12.73 9.05 12.39 8.67Q12.05 8.29 11.86 7.82Q11.67 7.36 11.60 6.92Q11.52 6.48 11.51 6.06Q11.50 5.65 11.51 5.28Q11.52 4.91 11.50 4.57Q11.49 4.23 11.42 3.92Q11.35 3.60 11.14 3.07Q10.92 2.53 10.68 2.30Q10.45 2.08 10.25 2.03Q10.04 1.99 9.82 2.06Q9.59 2.13 9.31 2.37Q9.02 2.62 8.73 3.11L8.43 3.61Z" }, { f: B, s: E, w: 0.3, d: "M12.97 7.07Q13.15 7.71 13.29 7.94Q13.44 8.16 13.59 8.26Q13.75 8.35 13.90 8.36Q14.05 8.37 14.16 8.32Q14.26 8.27 14.32 8.18Q14.37 8.09 14.33 7.87L14.28 7.65Q14.48 7.25 14.92 7.35Q15.20 8.10 15.08 8.48Q14.97 8.85 14.66 9.08Q14.35 9.31 13.95 9.35Q13.55 9.39 13.14 9.22Q12.73 9.05 12.39 8.67Q12.05 8.29 11.86 7.82L11.67 7.36Z" }, { f: "#ffe0c0", s: D, w: 0.15, d: oval(8.95, 1.84, 0.40, 0.40) + oval(10.42, 1.47, 0.36, 0.36) + oval(11.62, 2.80, 0.32, 0.32) + oval(11.95, 4.93, 0.28, 0.28) + oval(12.03, 7.28, 0.24, 0.24) }],
        top: [
            { f: A, s: D, w: 0.35, d: "M4.4 3.7Q4.6 1 6.4 0.6Q8.2 0.8 8.6 3.5Q7.6 4.2 6.4 4.1Q5.2 4.2 4.4 3.7Z" }, { s: "#ffc08a", w: 0.5, d: "M5 2Q5.8 1.2 7 1.2" }] }; },
    // a one-piece work suit, zipped, one broad yellow stripe down its side and round the collar, a leather belt; on the front leg
    // a wide cuff with a small lit screen (from the known form, no photo)
    "yemeni-espresso": () => ({ name: "Pawlout", tags: ["common"], fur: "#d2b48c", shade: "#b08e64", stripes: false,
        body: [{ f: "#2f62a8", uv: true, low: true, d: "M-0.5 -0.7H21V11.4H-0.5Z" }, { f: "#234c86", uv: true, low: true, d: "M-0.5 8.4Q10 9.6 21 8.4V11.4H-0.5Z" },
            { f: "#ffc93a", s: "#7a5604", w: 0.25, uv: true, d: "M-0.5 3H21V5.4H-0.5Z" }, { f: "#5a3418", uv: true, d: band(11.4, 1.8) }, { f: "#e8d8a8", s: "#4a3a14", w: 0.25, uv: true, d: "M10.6 5.8H12.2V8H10.6Z" }, { s: "#17345e", w: 0.4, uv: true, d: "M-0.5 -0.5H21" }],
        leg: [{ up: true, uv: true, f: "#2f62a8", d: "M-3 -4H24V11.8H-3Z" }, { up: true, uv: true, hind: true, f: "#ffc93a", d: "M-3 3H24V5.4H-3Z" }, { hind: true, f: "#2f62a8", d: "M-3 -5.5H5V5.5H-3Z" }, { hind: true, s: "#17345e", w: 0.4, d: "M5 -5V5" }, { hind: false, f: "#2f62a8", d: "M-3 -5.5H2.4V5.5H-3Z" },
            { hind: false, near: true, f: "#6a4a2c", s: "#2a1a0c", w: 0.3, d: "M1.6 -5.6H8.4V5.6H1.6Z" }, { hind: false, near: true, f: "#3c4038", s: "#14160f", w: 0.3, d: "M2.6 -3.2H7.4V3.2H2.6Z" }, { hind: false, near: true, f: "#7dff7a", d: "M3.4 -2.2H6.6V2.2H3.4Z" }],
        top: [{ f: "#2f62a8", s: "#17345e", w: 0.3, d: "M0.9 9.2Q3 11.4 6.4 12Q10 11.4 12 9.2L12.8 11.2Q10.6 13.5 6.6 14.2Q2.4 13.5 0.2 11.2Z" }, { f: "#ffc93a", s: "#7a5604", w: 0.25, d: "M5.4 11.9Q6.4 12.1 7.5 11.9L7.7 14Q6.5 14.3 5.2 14Z" }] }),
    // a dark suit, glowing lines along the back, down the flank and round each leg, all inside its outline; a ring of light
    // clipped flat on the back; a line across the brow (from the known form, no photo)
    "costa-rican-espresso": () => { const T = "M8 2M22 5", C = "#6cf4ff", G = "#5040dcff", N = "#1b2330"; const glow = (o, ...d) => [].concat(...d.map(x => [Object.assign({ s: G, w: 1.5, d: x }, o), Object.assign({ s: C, w: 0.6, d: x }, o)])); const uv = { uv: true }, ring = r => `M${r2(14.8 - r)} 0A${r} ${r} 0 1 1 ${r2(14.8 + r)} 0A${r} ${r} 0 1 1 ${r2(14.8 - r)} 0Z`;
        return { name: "Tron: Legacat", tags: ["common"], fur: "#3a4454", shade: "#262e3a", stripes: false, rim: "#5a6a80", legs: [N, N], tail: { tip: C },
        body: [{ f: N, uv: true, low: true, d: "M-0.5 -0.6H21V11.4H-0.5Z" }, { s: "#4a5a72", w: 0.35, uv: true, d: "M-0.5 -0.4H21" },
            ...glow(uv, "M1 3H7L9 5.4H15.4L17 3.4H20", "M1 7.8H6.6L8 9.2"),
            { s: "#5040dcff", w: 3.2, d: ring(4) + T }, { s: "#141a24", w: 2.3, d: ring(4) + T }, { s: "#e8ffff", w: 1, d: ring(4) + T }, { s: C, w: 0.35, d: ring(2.7) + T }],
        leg: [{ up: true, uv: true, f: N, d: "M-3 -4H24V13H-3Z" }, { up: true, uv: true, hind: true, s: C, w: 0.6, d: "M14.6 5.6L16.4 7.4H19" }, { s: G, w: 1.6, d: "M3 -5V5" }, { s: C, w: 0.7, d: "M3 -5V5" }],
        top: [{ f: N, s: "#4a5a72", w: 0.3, d: "M0.9 9.2Q3 11.4 6.4 12Q10 11.4 12 9.2L12.6 11Q10.6 13.2 6.6 13.9Q2.4 13.2 0.4 11Z" }, ...glow({}, "M1.6 10.6Q3.6 12.3 6.5 12.8Q10 12.3 11.6 10.6"),
            { s: N, w: 1.9, d: "M2 4.7Q6.2 2.9 10.6 4.7" }, ...glow({}, "M2.2 4.7Q6.2 3 10.4 4.7")] }; },
    // cut in two: a dead straight line down the middle of the body, the front half in a dark office suit with one blue badge
    // on a clip, the rear half in a pale quilted winter coat (own drawing)
    "rwandan-espresso": () => ({ name: "Severpaws", tags: ["common"], fur: "#b4aca2", shade: "#8e867c", stripes: false,
        body: [{ f: "#222b3a", uv: true, low: true, d: "M-0.5 -0.8H10V11.2H-0.5Z" }, { f: "#e4f0f8", uv: true, low: true, d: "M10 -1.4H20.6Q21.6 5 20.6 11.6H10Z" }, { s: "#9ab4c8", w: 0.4, uv: true, d: "M10.2 1.9H20.8M10.2 5H21M10.2 8.1H21" },
            { s: "#5a6880", w: 0.35, uv: true, d: "M-0.5 -0.5H9.8M5.6 0.4Q5.2 5 5.6 10" }],
        leg: [{ up: true, uv: true, hind: false, f: "#222b3a", d: "M-3 -4H10V11.6H-3Z" }, { hind: false, f: "#222b3a", d: "M-3 -5.5H4.6V5.5H-3Z" }, { hind: false, f: "#fbfcfe", d: "M4.6 -5.5H5.8V5.5H4.6Z" },
            { up: true, uv: true, hind: true, f: "#e4f0f8", d: "M10 -4H24V13H10Z" }, { up: true, uv: true, hind: true, f: "#9ab4c8", d: "M10 4.8H24V5.3H10ZM10 7.9H24V8.4H10Z" }, { hind: true, f: "#e4f0f8", d: "M-3 -5.5H4.6V5.5H-3Z" }, { hind: true, f: "#fbfcfe", s: "#9ab4c8", w: 0.2, d: "M4.2 -5.5H6V5.5H4.2Z" }],
        top: [{ f: "#222b3a", s: "#10151e", w: 0.3, d: "M0.9 9.2Q3 11.4 6.4 12Q10 11.4 12 9.2L12.8 11.4Q10.6 13.6 6.6 14.2Q2.4 13.6 0.2 11.4Z" }, { f: "#fbfcfe", d: "M3.6 11.2Q5 11.9 6.4 12Q8 11.9 9.4 11.2L6.6 14.2Z" },
            { f: "#c8ced8", s: "#10151e", w: 0.2, d: "M5.9 9.9H7.3V11.1H5.9Z" }, { f: "#1f7af0", s: "#fbfcfe", w: 0.5, d: "M5 10.9H8.2V14.2H5Z" }, { f: "#fbfcfe", d: "M5.9 11.6H7.3V12.8H5.9Z" }] }),
    // the five older cats that showed nothing of their game: drawings only
    // a wide green headpiece lying across behind the ears, round ends, a band before each, a thin antenna with a round tip
    "catamari": () => ({ fur: "#eadcc4", shade: "#c8b494", stripes: false, head: [], body: [{ f: "#7a4fb0", uv: true, d: "M0.2 -0.4Q7 -0.8 12 0V10.5H0Z" }, { f: "#ffd23c", uv: true, d: "M9.8 -0.3L12 0V10.5H9.8Z" }, { s: "#3e2468", w: 0.35, uv: true, d: "M12 -0.2V10.4" }],
        behind: [{ s: "#1e5a1c", w: 0.7, d: "M6.6 -4.6V-8.4" }, { f: "#ff5a4a", s: "#7a1a12", w: 0.35, d: oval(6.6, -9, 1.2, 1.2) },
            { f: "#58c43c", s: "#1e5a1c", w: 0.45, d: "M-0.6 -4.6H13.8Q17.4 -4.2 17.4 -0.5Q17.4 3.2 13.8 3.6H-0.6Q-4.2 3.2 -4.2 -0.5Q-4.2 -4.2 -0.6 -4.6Z" }, { f: "#3a9a26", d: "M-3.7 1.2Q6.6 2.4 16.9 1.2Q16.2 3.2 13.8 3.4H-0.6Q-3 3.2 -3.7 1.2Z" }, { s: "#b4f49a", w: 0.7, d: "M0.8 -3.3H12.4" },
            { f: "#ffd23c", s: "#1e5a1c", w: 0.25, d: "M-1.4 -4.6H0V3.6H-1.4ZM13.2 -4.6H14.6V3.6H13.2Z" }],
        top: [{ s: "#3a9a26", w: 0.8, d: "M0.9 8.6Q2.6 11.8 6.2 12Q10 11.8 12 8.6" }] }),
    // a worn leather hat turned up on three sides, high stiff collar, a short cape torn along its hem; the rain stays
    "wx-rain-floodborne": () => ({ fx: { spark: "drip" }, fur: "#8c93a0", shade: "#6a717e", stripes: false, head: [], behind: [{ f: "#2a2630", s: "#0e0c12", w: 0.35, d: "M-0.6 5.6L-1.6 13.4L4 13.4L9 13.4L14.4 13.4L13.6 5.6Q12.4 8 6.6 8Q0.8 8 -0.6 5.6Z" }],
        body: [{ f: "#3a3440", s: "#0e0c12", w: 0.3, uv: true, low: true, d: "M0 -0.8Q7 -1.4 13.6 -0.4L14.6 7L13.2 5.6L12.6 9.2L10.8 6.8L9.8 10.4L8 7.6L6.6 10.8L5 8L3.2 11L2 8.4L0.4 10.2Z" }, { s: "#5e5668", w: 0.4, uv: true, d: "M4 0Q4.2 4 3.8 7M8 0Q8.4 4 8 7M11.4 0.2Q12 3 11.8 6" }, { s: "#7c2028", w: 0.6, uv: true, low: true, d: "M0.2 0.3Q7 -0.4 13.6 0.5" }],
        top: [{ f: "#54453a", s: "#14100c", w: 0.4, d: "M2.6 1.6Q2.4 -3 6.6 -3.2Q10.8 -3 10.6 1.6Z" }, { f: "#3a2e24", s: "#14100c", w: 0.45, d: "M-1.8 -4Q0.8 -1.4 6.6 -0.9Q12.4 -1.4 15 -4Q15 1.6 11.2 3.3Q8.4 4 6.6 5.2Q4.8 4 2 3.3Q-1.8 1.6 -1.8 -4Z" },
            { s: "#b09468", w: 0.5, d: "M-1.6 -3.4Q1 -0.8 6.6 -0.3Q12.2 -0.8 14.8 -3.4" }, { s: "#1e1610", w: 0.4, d: "M6.6 -0.3V4.6" }, { s: "#6a5644", w: 0.4, d: "M0.4 0.4L1.6 1.8M11.4 1.6L12.8 0.2M3.6 1.4L4.4 2.6" },
            { f: "#2a2630", s: "#0e0c12", w: 0.35, d: "M-0.4 7.6Q1.2 10.6 4.4 12L4 14.3Q0.4 13.6 -1.2 11.6ZM13.4 7.6Q11.8 10.6 8.4 12L8.8 14.3Q12.6 13.6 14.2 11.6Z" }, { f: "#7c2028", s: "#2e080c", w: 0.25, d: "M4.4 11.8Q6.4 12.4 8.4 11.8L8 14.1Q6.4 14.4 4.8 14.1Z" }] }),
    // a round brass diving helmet, its front port open on the face, a lit port each side behind bars, bolts round the
    // collar; an air tank strapped on the back
    "bioscone": () => { const T = "M8 2M22 5", face = "M5.8 3.5C3 3.5 1.5 5.5 1.5 7.8C1.5 10.1 3.1 11.9 5.8 11.9C8.8 12 10.7 10.4 10.7 8C10.7 5.6 8.8 3.5 5.8 3.5Z";
        return { fur: "#a8b4bc", shade: "#7e8c96", stripes: false, head: [], behind: [],
        body: [{ f: "#3a2410", uv: true, d: band(9.6, 1.3) + band(15, 1.3) },
            { f: "#8a6a30", s: "#2e2008", w: 0.4, d: "M11.8 -0.8Q11.8 -2.4 13.4 -2.4H20.4Q22.6 -2.4 22.6 1Q22.6 4.4 20.4 4.4H13.4Q11.8 4.4 11.8 2.8Z" + T }, { f: "#c89c4c", d: "M12.4 -0.6Q12.6 -1.7 13.6 -1.7H20.2Q21.6 -1.6 21.9 0.2H12.4Z" + T }, { s: "#5a4214", w: 0.7, d: "M14.1 -2.3V4.3M19.6 -2.3V4.3" + T },
            { f: "#4a5a54", s: "#1a221e", w: 0.3, d: "M10.2 0H11.8V2H10.2Z" + T }, { s: "#2a2622", w: 0.8, d: "M10.4 0.2Q8.8 -1.8 7.2 0.2" + T }],
        top: [{ f: "#c08a34", s: "#3e2606", w: 0.45, d: "M6 -2.8C0.6 -2.8 -2 1.6 -2 6.2C-2 10.6 1 13.6 6 13.6C11.4 13.6 14.4 10.6 14.4 6.2C14.4 1.6 11.4 -2.8 6 -2.8Z" + "M5.8 3.5C8.8 3.5 10.7 5.6 10.7 8C10.7 10.4 8.8 12 5.8 11.9C3.1 11.9 1.5 10.1 1.5 7.8C1.5 5.5 3 3.5 5.8 3.5Z" },
            { f: "#8e6220", d: "M9.4 -1.9C12.6 -0.4 14 2.8 14 6.2C14 10.2 11.4 13 7.2 13.3C11 12.2 12.4 9.6 12.4 6.2C12.4 3 11.4 0.2 9.4 -1.9Z" }, { s: "#f4d084", w: 0.7, d: "M0 2.2Q1.4 -0.6 4.4 -1.4" },
            { s: "#5e4010", w: 1.3, d: face }, { s: "#f0c468", w: 0.5, d: face }, { f: "#5e4010", d: [30, 75, 120, 165, 210, 255, 300, 345].map(a => oval(r2(6.1 + 5.4 * Math.cos(a * Math.PI / 180)), r2(7.7 + 5 * Math.sin(a * Math.PI / 180)), 0.35, 0.35)).join("") },
            { f: "#ffe27a", s: "#5e4010", w: 0.6, d: oval(12.9, 5.8, 1, 1.7) + oval(-0.7, 5.8, 0.9, 1.6) }, { s: "#5e4010", w: 0.3, d: "M12.9 4.2V7.4M-0.7 4.3V7.3" },
            { f: "#ffe27a", s: "#5e4010", w: 0.6, d: oval(6, 0.4, 2, 1.3) }, { s: "#5e4010", w: 0.35, d: "M5.2 -0.7V1.5M6.8 -0.7V1.5" }, { f: "#8e6220", s: "#3e2606", w: 0.35, d: "M4.8 -4.4H7.2V-2.6H4.8Z" }] }; },
    // a goose costume: a white hood, its orange beak standing out over the brow, a dark eye each side of it, the cat's face in
    // the opening under it; a folded wing on the flank, a tuft at the tail
    "untitled-mouse-game": () => { const face = "M5.8 4.9C3.2 4.9 1.8 6.4 1.8 8.2C1.8 10.2 3.2 11.8 5.8 11.9C8.6 12 10.5 10.6 10.5 8.6C10.5 6.6 8.6 4.9 5.8 4.9Z";
        return { fur: "#8e7a68", shade: "#6e5c4c", stripes: false, legs: ["#ee8a22", "#ee8a22"], paw: "#ee8a22", tail: { c: "#d2ccb8" }, head: [], behind: [],
        body: [{ f: "#fbfaf4", uv: true, low: true, d: "M-0.5 -0.4Q3 -2 9.6 -2.4Q16.6 -2.2 20.6 -0.8Q22.4 5 20.4 10.4Q14 12.6 8 12.2Q2 12 -0.5 9Z" }, { s: "#a8a496", w: 0.35, uv: true, d: "M3 -1.4Q6 -2.2 9.6 -2.4Q16.6 -2.2 20.6 -0.8" },
            { f: "#e6e3d6", s: "#a8a496", w: 0.35, uv: true, d: "M5 2.4Q11 0.6 19.8 2.6Q17.6 4.4 18.6 5.2Q15.8 6 16 7.2Q12.8 7.4 12.2 8.6Q6.4 8.4 5 2.4Z" }, { s: "#a8a496", w: 0.3, uv: true, d: "M9 4.4Q13 3.6 17.4 4.6M9.6 6.4Q12.4 5.8 15.2 6.4" }],
        leg: [{ up: true, uv: true, f: "#fbfaf4", d: "M-3 -4H24V12.2H-3Z" }, { f: "#8e7a68", d: "M-1 -5.5H2V5.5H-1Z" }, { f: "#ee8a22", d: "M2 -5.5H7V5.5H2Z" }, { s: "#a85a08", w: 0.35, d: "M2 -5V5" }],
        top: [{ f: "#fbfaf4", s: "#a8a496", w: 0.35, d: "M6.2 -4.2C2.6 -4.2 0.6 -1.4 0.5 2.6C0.4 5 0 7 0.4 9C0.9 12.2 3.2 13.6 6 13.6C9.4 13.6 11.8 12 12.2 9C12.5 7 12.1 5 12 2.6C11.8 -1.4 9.8 -4.2 6.2 -4.2Z" + "M5.8 4.9C8.6 4.9 10.5 6.6 10.5 8.6C10.5 10.6 8.6 12 5.8 11.9C3.2 11.8 1.8 10.2 1.8 8.2C1.8 6.4 3.2 4.9 5.8 4.9Z" }, { s: "#a8a496", w: 0.35, d: face },
            { f: "#f28a1c", s: "#8a4204", w: 0.4, d: "M3 1.2Q6 -0.6 9 1.2Q9.4 3.2 7.4 4.6Q6 5.6 4.6 4.6Q2.6 3.2 3 1.2Z" }, { s: "#8a4204", w: 0.4, d: "M3.1 2.4Q6 3.6 8.9 2.4" }, { f: "#ffc070", d: oval(4.9, 1.4, 0.7, 0.4) },
            { f: "#17140f", d: oval(2.5, -0.6, 0.75, 0.9) + oval(9.6, -0.6, 0.75, 0.9) }, { f: "#ffffff", d: oval(2.3, -0.9, 0.25, 0.3) + oval(9.4, -0.9, 0.25, 0.3) }] }; },
    // a wide, flat onion behind the ears, papery brown-gold skin with a few veins, a short pointed tip in a small gold crown
    "overbrewed": () => ({ head: [], behind: [{ f: "#c47e2c", s: "#5a3008", w: 0.45, d: "M7.4 -10.6C6.6 -8.4 7.8 -6 9.6 -5C12.8 -4 14.4 -2 14.4 0.2C14.4 3 11.2 4.6 6.6 4.6C2 4.6 -1.2 3 -1.2 0.2C-1.2 -2 0.4 -4 3.6 -5C5.4 -6 5.8 -8.6 7.4 -10.6Z" },
            { f: "#e6b260", d: "M4 -4.6C1 -3.6 -0.6 -2 -0.6 0.2C-0.5 1.4 0.2 2.2 1.2 2.8C0.6 0.4 1.4 -2.4 4 -4.6Z" }, { s: "#8a4e14", w: 0.3, d: "M5.6 -5.2Q3 -2 3.2 3M7.6 -5.2Q10.4 -2 10 3M8.8 -5Q13 -2.6 12.6 2" }, { s: "#f8e0b0", w: 0.5, d: "M1.4 -2.6Q0.4 -1.4 0.3 0" },
            { f: "#ffcc2a", s: "#7a5204", w: 0.35, d: "M4 -4.3L3.4 -6.8L5 -5.8L6.6 -7.2L8.2 -5.8L9.8 -6.8L9.2 -4.3Q6.6 -3.5 4 -4.3Z" }, { f: "#d8343c", d: oval(6.6, -5, 0.5, 0.5) }],
        body: [{ f: "#c0392b", uv: true, d: "M0.4 -0.3Q7 -0.7 12.6 0.1Q13.6 3.6 14.1 8.6Q7 10 1.6 8.8Q1 3.4 0.4 -0.3Z" }, { s: "#f6f0e2", w: 1, uv: true, d: "M1.7 8.4Q7 9.4 14 8.2" }],
        top: [{ f: "#c0392b", s: "#5e1610", w: 0.3, d: "M1 9.4Q3 11.4 6.4 11.9Q10 11.4 12 9.4L12.4 10.8Q10.4 12.8 6.6 13.4Q2.6 12.8 0.6 10.8Z" }] }),
    // second cats of looks that are built: drawings only
    // a grey box carried on the back by two straps round the body, laid stiff: four pale corner pads, a seam between them, a round
    // plate on its side with a pink heart (own drawing)
    "peony-stem": () => { const T = "M8 2M22 5", E = "#4a505c", P = (x, y) => `M${x} ${y}H${r2(x + 4)}V${r2(y + 4)}H${x}Z`;
        return { name: "Companion Cub", tags: ["common"], fur: "#5c6270", shade: "#444a56", stripes: false,
        body: [{ f: "#ff7ab4", s: "#a8326a", w: 0.3, uv: true, d: band(4.6, 1.7) }, { f: "#ff7ab4", s: "#a8326a", w: 0.3, uv: true, d: band(12.8, 1.7) },
            { f: "#9aa2ae", s: E, w: 0.4, d: "M8 -5.8H20.6V7H8Z" + T }, { f: "#7c8490", d: "M8.4 4.2H20.2V6.7H8.4Z" + T },
            { s: "#5a6270", w: 0.9, d: "M14.3 -5.6V6.8M8.2 0.6H20.4" + T }, { s: "#ff8cc0", w: 0.35, d: "M14.3 -5.6V6.8M8.2 0.6H20.4" + T },
            { f: "#e0e4ea", s: E, w: 0.35, d: P(7.5, -6.3) + P(17.1, -6.3) + P(7.5, 3.4) + P(17.1, 3.4) + T },
            { f: "#e0e4ea", s: E, w: 0.35, d: oval(14.3, 0.6, 3.9, 3.9) + T }, { f: "#ffd0e4", s: "#e0508c", w: 0.35, d: oval(14.3, 0.6, 3, 3) + T },
            { f: "#ee3c86", d: "M14.3 3L11.9 0.6Q11.3 -0.9 12.6 -1.4Q13.8 -1.5 14.3 -0.4Q14.8 -1.5 16 -1.4Q17.3 -0.9 16.7 0.6Z" + T }],
        top: [{ f: "#ff7ab4", s: "#a8326a", w: 0.3, d: "M1 9.4Q3 11.4 6.4 11.9Q10 11.4 12 9.4L12.4 10.8Q10.4 12.8 6.6 13.4Q2.6 12.8 0.6 10.8Z" }] }; },
    // built from cubes: a coat of upright square blocks in three greens, set unevenly, each tied to the body at its corner and
    // never turned with it, and a square hood with two square ears (own drawing, no face on the hood)
    "peony-wreath": () => { const G = ["#58b848", "#8ee07a", "#3a8a30", "#74cc60"], E = "#1c4a18";
        const box = (n, x, y, w, h) => ({ f: G[n], low: true, d: `M${x} ${y}H${r2(x + w)}V${r2(y + (h || w))}H${x}Z` });
        return { name: "Purreeper", tags: ["common"], fur: G[0], shade: G[2], stripes: false, legs: [G[2], G[0]], sleeves: true, rimLight: "#2a6a22", rimDark: "#3a8a30", paw: "#2a6a22", tail: { c: G[2] },
        body: [{ f: G[0], uv: true, d: "M-0.5 -0.6H5H10H15H21V10.6H-0.5Z" }, box(1, 9.4, 5.6, 3.9), box(2, 13.3, 4.9, 3.9), box(2, 9.8, 9.5, 3.6), box(1, 13.6, 8.8, 3.9), box(1, 17.6, 5.4, 3.7)],
        leg: [{ up: true, uv: true, f: G[0], d: "M-3 -4H24V10.6H-3Z" }, { up: true, f: G[0], d: "M2 -5H11V5H2Z" }, { f: G[2], d: "M5.4 -5.5H9V5.5H5.4Z" }],
        head: [{ f: "#a8805c", d: "M1.5 4H11V12H1.5Z" }, { f: "#825e40", d: "M8.8 4H11V12H8.2Q9.6 8 8.8 4Z" }], // the cat's own face in the opening
        top: [{ f: G[0], s: E, w: 0.4, d: "M-0.6 -0.4H0.6V-3.4H4.2V-0.4H8.6V-3.4H12.2V-0.4H13.4V13.2H-0.6ZM1.8 4.4V11.8H10.8V4.4Z" },
            { f: G[1], d: "M4.2 -0.1H7.8V2.6H4.2ZM10.8 4.4H13.1V8H10.8ZM0.9 -3.1H3.9V-0.4H0.9Z" }, { f: G[2], d: "M-0.3 2.6H1.8V6.2H-0.3ZM7.8 -0.1H11.2V1.6H7.8ZM10.8 9.6H13.1V12.9H8.4V11.8H10.8Z" }, { f: G[3], d: "M-0.3 8H1.8V11.8H4V12.9H-0.3Z" },
            { s: E, w: 0.35, d: "M1.8 4.4H10.8V11.8H1.8Z" }] }; },
    // hair swept up and back off the brow in long uneven locks, none below the cheeks; goggles pushed up on the brow, two round
    // silver cups on a dark strap; a white coat, open in front, its lapel, a breast pocket, sleeves (b10-labcoat/w4 for the
    // notched lapel and the pocket low on the side; b10-goggles/w2 for the deep round cup in a bright rim)
    "nutmeg-fudge": () => ({ name: "Doc Brownie", tags: ["common"], fur: "#a87850", shade: "#845a38", stripes: false, legs: ["#d8dce2", "#fbfbf8"], sleeves: true,
        body: [{ f: "#fbfbf8", uv: true, low: true, d: "M2.4 -0.8H21V11.6Q14 12.6 7 11.8L4.6 8Q3 4 2.4 -0.8Z" }, { s: "#9aa2ac", w: 0.4, uv: true, low: true, d: "M21 11.6Q14 12.6 7 11.8L4.6 8Q3 4 2.4 -0.8" },
            { f: "#e6e9ec", s: "#8c949e", w: 0.3, uv: true, d: "M2.4 -0.6L6.6 -0.4L7 3L5.6 3.4L6.6 5.4L5 7.6Q3.4 4 2.4 -0.6Z" }, { f: "#e4e8ec", s: "#66707c", w: 0.45, uv: true, d: "M8.2 5H11.2V8.4H8.2Z" }, { s: "#2f6ac0", w: 0.5, uv: true, d: "M9.2 3.9V5M10.3 3.9V5" }, { s: "#c4cad0", w: 0.35, uv: true, d: "M13 0Q12.6 5 13 10.4M17.8 0Q18.4 5 18 10.4" }],
        leg: [{ up: true, uv: true, f: "#fbfbf8", d: "M-3 -4H24V12H-3Z" }, { up: true, f: "#fbfbf8", d: "M2 -5H11V5H2Z" }, { s: "#9aa2ac", w: 0.5, d: "M4.4 -5V5" }],
        behind: [{ f: "#f4f4f0", s: "#8c949e", w: 0.4, d: "M1.4 5.6Q-0.4 4.2 -2.2 4.2Q-1 2.8 0.4 2Q-0.8 0.2 -2.2 -0.6Q0 -1 1.9 -0.4Q1 -2.8 0.4 -4.4Q2.6 -3.6 4.2 -2Q4.4 -4.8 5.6 -7Q7 -5 7.4 -2.4Q9 -5 11.6 -6.4Q11.6 -4 10.6 -1.4Q13 -3.4 16 -3.8Q14.6 -1.6 12.8 0.4Q15.4 -0.4 18 0.4Q15.8 1.8 13.2 2.8Q15.4 3.2 17 4.8Q14.6 5 12.4 4.8Q13.8 5.8 14.2 7.4Q12.4 7.2 11 6.2Z" },
            { s: "#b8c0c8", w: 0.5, d: "M5.6 -1.6Q5.6 -3.8 6 -5M9.4 -1.4Q9.8 -3.4 10.6 -4.6M11.8 0.4Q13 -1.4 14.2 -2.6M12.6 2.2Q14.4 1.2 15.8 0.8M1.8 0.4Q0.8 -0.2 -0.4 -0.4" }],
        top: [{ f: "#f4f4f0", s: "#8c949e", w: 0.35, d: "M4.2 1.8Q3 0 3.8 -1.8Q4.6 -0.4 5.8 -0.2Q5.8 -2 7.2 -3Q7 -1.2 8 -0.4Q8.6 -1.4 10 -1.6Q9 0 9.2 1.8Z" },
            { s: "#33302e", w: 1.3, d: "M1.4 3.7Q6.5 1.9 11.8 3.7" },
            { f: "#c4ccd6", s: "#3a424e", w: 0.4, d: oval(4.3, 2.9, 2.1, 1.9) + oval(8.9, 2.9, 2.1, 1.9) }, { f: "#2f6a5c", s: "#7a8694", w: 0.3, d: oval(4.3, 2.9, 1.3, 1.15) + oval(8.9, 2.9, 1.3, 1.15) }, { s: "#d8fff0", w: 0.4, d: "M3.6 2.7L4.4 2.1M8.2 2.7L9 2.1" }] }),
    // a round dome from geometry: half a sphere on a flat rim, two panel lines on it, one lens; a white barrel suit with
    // blue panels, short white legs with a blue cuff (own drawing)
    "nutmeg-cookie": () => { const B = "#2a5cc4", E = "#14306e", L = "#8c98a8";
        return { name: "Artoo-Tea-Too", tags: ["common"], fur: "#d0d4da", shade: "#a4abb6", stripes: false, legs: ["#dfe4ea", "#f6f8fa"], paw: "#8c98a8", tail: { tip: B },
        body: [{ f: "#f6f8fa", uv: true, low: true, d: "M-0.5 -1Q10 -1.8 20.6 -1Q22.2 5 20.6 11.2Q10 12 -0.5 11.2Z" }, { s: L, w: 0.35, uv: true, d: "M-0.5 -0.9Q10 -1.7 20.6 -0.9M7.6 0V10.4M15.4 0V10.4" },
            { f: B, s: E, w: 0.25, uv: true, d: "M1.4 1H6.2V2.6H1.4ZM1.4 3.6H6.2V5.2H1.4ZM9 1H14V6.4H9ZM16.8 1H19.4V9H16.8Z" }, { f: "#c4ccd6", s: L, w: 0.25, uv: true, d: "M10 2H13V5.4H10ZM1.4 6.6H3.4V9.6H1.4ZM4.2 6.6H6.2V9.6H4.2ZM9 7.6H14V9.4H9Z" }],
        leg: [{ up: true, uv: true, f: "#f6f8fa", d: "M-3 -4H24V11.6H-3Z" }, { up: true, uv: true, hind: true, f: B, d: "M14.6 4H18.4V8H14.6Z" }, { f: B, d: "M3 -5.5H5.2V5.5H3Z" }],
        top: [{ f: "#ccd4de", s: "#4a5462", w: 0.4, d: "M-0.3 3.4A6.8 6.8 0 0 1 13.3 3.4Z" }, { f: "#a4aebc", d: "M9.4 -2.6A6.8 6.8 0 0 1 13 3.1H11Q11.2 -0.4 9.4 -2.6Z" }, { s: "#ffffff", w: 0.6, d: "M1.4 1Q2.2 -1.4 4.2 -2.4" },
            { f: B, s: E, w: 0.25, d: "M0.6 1.4H3.2V3H0.3Q0.4 2.2 0.6 1.4ZM9.6 1.4H12.4Q12.7 2.2 12.7 3H9.6Z" }, { s: "#5a6472", w: 0.4, d: "M0.6 0.9H12.4M3 -1.9Q6.5 -1.1 10 -1.9" },
            { f: B, s: E, w: 0.3, d: "M4.2 -1.2H8.8V2.6H4.2Z" }, { f: "#101820", s: "#e8ecf2", w: 0.5, d: oval(6.5, 0.6, 1.4, 1.4) }, { f: "#ffffff", d: oval(6.1, 0.1, 0.4, 0.4) }, { f: "#ff4a3a", d: oval(10.9, -0.2, 0.6, 0.6) },
            { f: "#e8ecf2", s: "#4a5462", w: 0.35, d: "M-0.8 3.2H13.8V4.5H-0.8Z" },
            { f: "#f6f8fa", s: L, w: 0.3, d: "M0.9 9.4Q3 11.4 6.4 12Q10 11.4 12 9.4L12.6 11Q10.6 13.2 6.6 13.9Q2.4 13.2 0.4 11Z" }] }; },
    // a nearly black suit in ribs, a thick dark tube from the nose along the cheek; a sand cloak from the shoulders over the back,
    // falling in long folds to a torn hem, its hood up with the ears through it, a scarf at the throat; deep blue eyes
    // (b10-cloak/w5 for the long folds from one point at the shoulder, the hem lower behind)
    "lilac-garland": () => { const N = "#222126", C = "#dcb67e", D = "#7e5a30";
        return { name: "Dune: Pawt Two", tags: ["common"], fur: "#8a6a4e", shade: "#6a4e38", iris: "#2a78f0", stripes: false, legs: ["#1a191d", N], sleeves: true, rimDark: "#6e6a70",
        body: [{ f: N, uv: true, low: true, d: "M-0.5 -0.4H5H10H15H20V11H-0.5Z" }, { s: "#4c4a52", w: 0.45, uv: true, d: "M1.4 1Q2.4 5 1.4 10M3.6 1Q4.6 5 3.6 10M5.8 1Q6.8 5 5.8 10M8 2Q9 5 8 10M10.2 3Q11.2 6 10.2 10" },
            { f: C, s: D, w: 0.35, uv: true, low: true, d: "M1 -1.2Q5 -1.6 9 -1.5L13 -1.4L17 -1.3L21 -1Q23.4 5 23 14.4L20.8 13L19.4 15.2L17 13.4L15.2 14.8L13.6 12.2Q12.6 7.4 8.6 3.6Q5 0.8 1 -1.2Z" },
            { f: "#b88e58", uv: true, low: true, d: "M8 1Q14.6 3.6 16.6 13.2L17 13.4L18.2 14.2Q17 4.6 8 1ZM13 1Q19 3.6 19.8 12.6L20.8 13L21.2 13.2Q20.4 3.6 13 1Z" }, { s: "#f2d8ac", w: 0.4, uv: true, low: true, d: "M6 1.4Q13 3.4 15 12.8" }],
        leg: [{ up: true, uv: true, hind: false, f: N, d: "M-3 -4H12V11H-3Z" }, { up: true, uv: true, hind: true, f: C, d: "M-3 -4H24V14H-3Z" }, { up: true, hind: true, f: C, d: "M2 -5H11V5H2Z" }, { up: true, uv: true, hind: true, s: "#a87e48", w: 0.6, d: "M14.6 2Q16.4 7 16.6 10M18 2Q19.4 6 19.6 10" }, { s: "#4c4a52", w: 0.5, d: "M0 -5V5M2.4 -5V5M4.8 -5V5" }],
        behind: [{ f: "#b88e58", s: D, w: 0.35, d: "M1 12Q-1.8 6 1.4 3.8Q4 2.2 7 2.1Q11.4 2.2 13.8 5Q16 8 15.2 13.4L8 14Z" }],
        top: [{ f: C, s: D, w: 0.35, d: "M0.6 11.4Q-1.4 6.6 1.2 4.4Q3.6 3 6.6 2.9Q10 3 12.4 4.6Q15 7.2 14 12L11.4 11Q12.2 9.4 11.8 7.6Q11 5 6.6 4.7Q2.4 5 1.5 7.6Q1.2 9.4 2 11Z" }, { s: "#a87e48", w: 0.35, d: "M3.4 4Q6.6 3.5 10 4.1M12.6 6.2Q13.8 8 13.2 10.8" },
            { f: C, s: D, w: 0.3, d: "M0.2 10Q2.8 11.8 6.4 12.1Q10.4 11.8 13.4 9.8Q14.2 11.4 12.2 13Q9.4 14.4 6.2 14.3Q2.4 14 0.2 12.4Q-0.6 11 0.2 10Z" }, { s: D, w: 0.3, d: "M1.4 11.6Q5 13.4 11.6 12" },
            { s: "#121014", w: 1.1, d: "M5.2 8.9Q8.6 8.2 10 10.2T11.6 13.2" }, { s: "#6e6a70", w: 0.25, d: "M5.6 8.6Q8.6 8 10 9.9T11.7 12.6" }] }; },
    // round and soft all over: a white suit in three fat rolls, each edge a curve, faint shade in the folds, thick soft
    // cuffs; a blue sailor's kerchief knotted in front; a flat white cap with a band, a red ribbon hanging at its side
    // (b10-marshmallow/w6 for the pillowy edges and the grey-violet shade between them; b10-sailorcap/w4 for the wide flat
    // crown over a narrow band, w1 for how it sits on the brow)
    "halloween-moonlit-in-a-beanie": () => { const W = "#fdfcf8", G = "#b4b0bc", K = "#2a5cb8";
        return { name: "Stay Fluffed", tags: ["uncommon"], fur: "#f6f2ea", shade: "#d2ccc6", stripes: false, legs: ["#e8e4e0", W], fx: {}, moves: [], back: [], head: [], tail: { c: W },
        body: [{ f: W, s: G, w: 0.35, uv: true, low: true, d: "M-0.5 -0.4Q0.6 -3 4 -2.9Q6.8 -2.8 7.4 -0.6Q8.4 -4 11.4 -3.9Q14.2 -3.8 14.8 -0.7Q16.2 -3.6 19 -3Q23.4 -1.6 23 4.6Q23 11.4 19.4 12.8Q16 13.6 14.6 11Q12.8 14.4 10 14Q7.6 13.8 7 11Q5 13.8 2 12.8Q-0.4 11.8 -0.5 9Z" },
            { s: "#dad7e0", w: 0.9, uv: true, low: true, d: "M7.4 -0.5Q5.8 5 7 11M14.8 -0.6Q13.4 5 14.6 11" }, { s: "#e6e2ea", w: 0.8, uv: true, low: true, d: "M2.2 11Q4.6 11.6 6.2 10.4M9 12Q11.6 12.4 13.6 10.8M16.4 11.4Q19.4 11.4 20.6 9" }],
        leg: [{ up: true, uv: true, f: W, d: "M-3 -4H24V12.6H-3Z" }, { f: W, d: "M-3 -6H5.6V6H-3Z" }, { s: "#dad7e0", w: 0.7, d: "M1.4 -5.5Q2.2 0 1.4 5.5M5.4 -5.5Q6.2 0 5.4 5.5" }],
        behind: [{ f: "#d42a34", s: "#6e0e14", w: 0.3, d: "M10.4 1.6Q13.4 2 14.4 4.6L15.6 8L13.9 7.4L13 8.8Q12.6 5 10.2 3Z" }],
        top: [{ f: K, s: "#12306a", w: 0.35, d: "M0.6 9.2Q3 11.4 6.4 12Q10 11.4 12.4 9.2L13.4 11.4Q10.8 13.6 7.6 13.6L8.4 14H4.6L5.4 13.6Q2.2 13.6 -0.4 11.4Z" }, { s: "#ffffff", w: 0.4, d: "M0.8 11.2Q3.4 13 6.4 13.1Q9.6 13 12.2 11.2" }, { f: "#4a80dc", s: "#12306a", w: 0.3, d: oval(6.5, 12.9, 1.3, 0.9) },
            { f: W, s: "#8c88a0", w: 0.35, d: "M0.6 0.3Q-1 -0.5 -0.4 -1.5Q1.4 -3.3 6.2 -3.5Q11.4 -3.7 13.6 -2Q14.4 -0.9 12.8 0L10.4 1.4H2.9Z" }, { s: "#c8c4d0", w: 0.4, d: "M0.4 -0.8Q6.6 0.6 12.8 -1.1" },
            { f: K, s: "#12306a", w: 0.3, d: "M2.9 0.7Q6.6 1.5 10.4 0.7L10.6 2.7Q6.6 3.5 2.7 2.7Z" }, { f: "#d42a34", s: "#6e0e14", w: 0.3, d: oval(10.6, 1.8, 0.9, 0.9) }] }; },
    // a plain black helmet pushed up off the face: a smooth round crown, its skirt flaring out wide beside the cheeks, a
    // raised rim over the brow; a long black cape, open in front; a small grey panel at the chest, three lights (own
    // drawing, no mask: the face is free; b10-cloak/w4 for the cape hanging from the shoulders behind the front edge,
    // b10-cape/w3 for the hem's even curve)
    "nutmeg-scone": () => { const K = "#17181e", R = "#8490a6";
        return { name: "Darth Feeder", tags: ["common"], fur: "#a4a8b0", shade: "#7c818c", stripes: false, rimDark: R, legs: ["#1c1d24", "#26272f"], sleeves: true,
        body: [{ f: "#26272f", uv: true, d: "M-0.5 -0.6H21V10.4H-0.5Z" }, { f: K, uv: true, low: true, d: "M1.6 -1H21Q23.6 6 23.6 13.4Q13.6 16.4 5.4 12.4Q4.4 5 1.6 -1Z" }, { s: "#434a5c", w: 0.6, uv: true, low: true, d: "M3.4 0.6Q9 4 11.4 13.4M4.4 0.4Q14.4 3 18.2 13.6" }, { s: "#6a748a", w: 0.4, uv: true, low: true, d: "M23.6 13.4Q13.6 16.4 5.4 12.4Q4.4 5 1.6 -1H21" }, { night: 1, s: "#a8b4ca", w: 0.7, uv: true, low: true, d: "M23.6 13.4Q13.6 16.4 5.4 12.4Q4.4 5 1.6 -1H21" }],
        leg: [{ up: true, uv: true, hind: false, f: "#26272f", d: "M-3 -4H12V11H-3Z" }, { up: true, uv: true, hind: true, f: K, d: "M-3 -4H25V14H-3Z" }, { up: true, hind: true, f: K, d: "M2 -5H11V5H2Z" }, { hind: false, s: "#4c5366", w: 0.5, d: "M2 -5V5" }],
        behind: [{ f: K, s: R, w: 0.35, d: "M1.4 -1.4L-1.2 5.4L-4 10.4Q-1.6 11.8 1.6 11.2H11.6Q14.8 11.8 17.2 10.4L14.4 5.4L11.8 -1.4Z" }, { night: 1, f: "#2a2d38", s: "#a8b4ca", w: 0.35, d: "M1.4 -1.4L-1.2 5.4L-4 10.4Q-1.6 11.8 1.6 11.2H11.6Q14.8 11.8 17.2 10.4L14.4 5.4L11.8 -1.4Z" }],
        top: [{ f: K, s: R, w: 0.35, d: "M-0.4 3.6C-0.8 -6.4 14 -6.4 13.6 3.6Q12.8 2.6 11.6 2.8Q6.6 1.4 1.6 2.8Q0.4 2.6 -0.4 3.6Z" }, { night: 1, f: "#343845", s: "#a8b4ca", w: 0.35, d: "M-0.4 3.6C-0.8 -6.4 14 -6.4 13.6 3.6Q12.8 2.6 11.6 2.8Q6.6 1.4 1.6 2.8Q0.4 2.6 -0.4 3.6Z" }, { s: "#e8eef8", w: 0.7, d: "M1.8 -0.8Q2.6 -3 5 -3.6" }, { f: "#3c4150", d: "M5.9 -4H7.3L7.6 1.6Q6.6 1.4 5.6 1.6Z" },
            { f: "#3c4150", s: R, w: 0.3, d: "M0.4 2.9Q6.6 0.2 12.8 2.9L12.4 4.3Q6.6 2 0.8 4.3Z" },
            { f: "#343845", s: R, w: 0.3, d: "M0.9 9.2Q3 11.4 6.4 12Q10 11.4 12 9.2L12.8 11Q10.6 13.2 6.6 13.8Q2.4 13.2 0.2 11Z" },
            { f: "#aab2c0", s: "#2a2e38", w: 0.3, d: "M3.4 11.2H9.8V14.3H3.4Z" }, { f: "#ff3a30", d: "M4 12.1H5.2V13.4H4Z" }, { f: "#3ae05a", d: "M6 12.1H7.2V13.4H6Z" }, { f: "#3a9aff", d: "M8 12.1H9.2V13.4H8Z" }] }; },
    // batch eleven: second cats of looks that are built, drawings only
    // gold plates over a dark undersuit: a breastplate, a hip plate, plates on the legs, their joints and the middle left bare, a few
    // coloured wires there; a brow plate, a ring round each eye, a ribbed neck; one shin in silver (b11-gold/w4 w5: bright on the raised
    // edges, dark brown in the grooves; w6: each plate ends short of the joint)
    "peony-bouquet": () => { const G = "#d9a836", E = "#6a420e", L = "#ffeaa0", K = "#4e4034";
        return { name: "C-3PurrO", tags: ["common"], fur: G, shade: "#a87420", stripes: false, iris: "#ffe27a", legs: ["#a87420", G], paw: "#a87420", rimDark: "#b8862c", tail: { ring: E },
        body: [{ f: K, uv: true, d: "M-0.5 -0.8H5H10H15H21V10.6H-0.5Z" },
            { s: "#e04a3a", w: 0.5, uv: true, d: "M8.4 2.4Q10.8 1.2 13.4 3" }, { s: "#e8d24a", w: 0.5, uv: true, d: "M8.4 4.4Q10.8 5.6 13.4 4.4" }, { s: "#5aa0e0", w: 0.5, uv: true, d: "M8.4 6.4Q11 5.2 13.4 6.8" }, { s: "#c8ccd2", w: 0.5, uv: true, d: "M8.4 8.6Q10.8 9.6 13.4 8.4" },
            { f: G, s: E, w: 0.4, uv: true, low: true, d: "M-0.5 -1.1Q4 -1.7 8.6 -1.1Q9.8 5 8.8 11.4Q4 12.2 -0.5 11.4Z" }, { f: G, s: E, w: 0.4, uv: true, low: true, d: "M13 -1.1Q17 -1.7 20.8 -1.1Q22.2 5 20.8 11.4Q17 12.2 13.2 11.4Q12.4 5 13 -1.1Z" },
            { f: "#a87420", uv: true, low: true, d: "M-0.4 8.6Q4 9.6 9 8.6L8.7 11.2Q4 12 -0.4 11.2ZM12.8 8.6Q17 9.6 21.2 8.6L20.7 11.2Q17 12 13.3 11.2Z" },
            { s: L, w: 0.7, uv: true, d: "M0.6 0.4Q4 -0.2 7.8 0.4M14 0.4Q17 -0.2 20 0.4" }, { s: E, w: 0.4, uv: true, d: "M-0.4 8.5Q4 9.5 9 8.5M12.8 8.5Q17 9.5 21.2 8.5M16.8 1.4V8" },
            { f: "#c08c26", s: E, w: 0.35, uv: true, d: oval(4.4, 4.4, 1.7, 2.6) }, { s: L, w: 0.4, uv: true, d: "M3.3 3.4Q3.8 2.4 4.8 2.4" }],
        leg: [{ up: true, uv: true, f: G, d: "M-3 -4H24V10.8H-3Z" }, { f: K, d: "M3.6 -5.5H5.4V5.5H3.6Z" }, { s: E, w: 0.4, d: "M3.5 -5V5M5.5 -5V5M9.6 -5V5" }, { near: true, hind: true, f: "#cdd3db", d: "M5.6 -5.5H9.5V5.5H5.6Z" }],
        behind: [{ f: "#b8862c", s: E, w: 0.35, d: oval(0.3, 7, 1.2, 1.8) + oval(12.7, 7, 1.2, 1.8) }],
        top: [{ f: G, s: E, w: 0.35, d: "M4.4 1.4Q6.5 0.7 8.6 1.4L9.6 4.2Q6.5 3.2 3.4 4.2Z" }, { s: L, w: 0.5, d: "M4.8 2.1Q6.5 1.6 8.2 2.1" }, { s: E, w: 0.35, d: "M6.5 1V3.4" },
            { s: E, w: 1, d: oval(3.9, 6.4, 2.2, 2.1) + oval(9.1, 6.4, 2.2, 2.1) }, { s: L, w: 0.35, d: oval(3.9, 6.4, 2.3, 2.2) + oval(9.1, 6.4, 2.3, 2.2) },
            { f: K, s: E, w: 0.3, d: "M0.9 9.4Q3 11.4 6.4 12Q10 11.4 12 9.4L12.6 11.4Q10.6 13.5 6.6 14.1Q2.4 13.5 0.4 11.4Z" }, { s: G, w: 0.55, d: "M0.8 10.4Q3 12.4 6.5 12.8Q10 12.4 12.2 10.4" }, { s: G, w: 0.4, d: "M0.8 11.6Q3 13.3 6.5 13.8Q10 13.3 12.2 11.6" }] }; },
    // CATS 2-6
    // a black dress to the knees with white cuffs, a white collar in two sharp points; black hair parted in the middle, two slim plaits
    // from behind the ears, clear of the face, narrower downwards, a small tie and a short tuft (b11-dress/w4: the collar lies flat on
    // the dark cloth, its edge the brightest line; b11-plaits/w4: the edge bulges where a strand turns, one fine light at each crossing)
    "halloween-pumpkin-in-a-bell": () => { const N = "#17161c", H = "#17161c", M = "#343845", L = "#4c4a5a", W = "#f6f5f0", S = "#8a8894";
        const plait = "M-1.3 5.2Q-2.5 6.4 -1.7 7.6Q-2.6 8.6 -1.7 9.6Q-2.3 10.5 -1.5 11.4L-0.5 11.4Q0.2 10.5 -0.4 9.6Q0.6 8.6 -0.2 7.6Q0.7 6.4 -0.1 5.2ZM14.3 5.2Q15.5 6.4 14.7 7.6Q15.6 8.6 14.7 9.6Q15.3 10.5 14.5 11.4L13.5 11.4Q12.8 10.5 13.4 9.6Q12.4 8.6 13.2 7.6Q12.3 6.4 13.1 5.2ZM-1.4 12H-0.6L-0.5 13.8L-1 13.4L-1.6 13.8ZM14.4 12H13.6L13.5 13.8L14 13.4L14.6 13.8Z";
        const back = "M-0.7 7Q-1.2 3.4 1.6 2.1Q6.5 0.6 11.4 2.1Q14.2 3.4 13.7 7Z", hair = "M6.5 3.3Q3.2 3.5 1.2 6.6L0 6.2Q0.2 4 1.6 3.2Q3.9 2.1 6.5 2.1Q9.1 2.1 11.4 3.2Q12.8 4 13 6.2L11.8 6.6Q9.8 3.5 6.5 3.3Z";
        return { name: "The Catdams Family", tags: ["uncommon"], fur: "#d9d3cf", shade: "#b4aca8", stripes: false, legs: ["#22212a", "#2c2b36"], paw: "#c9c2be", sleeves: true, rimDark: "#6a6878",
        body: [{ f: N, uv: true, low: true, d: "M-0.5 -0.9H5H10H15H21Q23 6 23.4 14.4Q18 15.6 12 15.2Q6.6 15 3.4 13.6Q0.4 6 -0.5 -0.9Z" }, { f: "#343845", night: 1, uv: true, low: true, d: "M-0.5 -0.9H5H10H15H21Q23 6 23.4 14.4Q18 15.6 12 15.2Q6.6 15 3.4 13.6Q0.4 6 -0.5 -0.9Z" },
            { s: L, w: 0.45, uv: true, low: true, d: "M8 4Q9.4 9 9 14.4M13 4Q14.2 9 14 14.6M17.8 3Q19.4 9 19.4 14.4" }, { s: L, w: 0.6, uv: true, low: true, d: "M3.6 13.2Q6.8 14.4 12 14.6Q18 15 23 13.8" }],
        leg: [{ up: true, uv: true, f: N, d: "M-3 -4H24V14H-3Z" }, { up: true, uv: true, night: 1, f: "#343845", d: "M-3 -4H24V14H-3Z" }, { up: true, hind: false, f: N, d: "M2 -5H11V5H2Z" }, { up: true, hind: false, night: 1, f: "#343845", d: "M2 -5H11V5H2Z" }, { hind: false, f: W, s: S, w: 0.3, d: "M6.6 -5.8H8.8V5.8H6.6Z" }, { hind: true, s: L, w: 0.4, d: "M1 -3.6Q4 -4 8.6 -3.6" }],
        behind: [{ f: H, s: "#2c2b36", w: 0.25, d: back }, { f: M, s: "#5e5c70", w: 0.25, night: 1, d: back }, { f: H, s: "#5e5c70", w: 0.3, d: plait }, { f: M, s: "#7a7890", w: 0.3, night: 1, d: plait }, { s: "#6a687a", w: 0.3, d: "M-1.7 7.6L-0.2 6.5M-1.7 9.6L-0.4 8.5M14.7 7.6L13.2 6.5M14.7 9.6L13.4 8.5" }, { s: W, w: 0.65, d: "M-1.5 11.7H-0.5M13.5 11.7H14.5" }],
        top: [{ f: W, s: S, w: 0.35, d: "M1.2 9.8Q3.4 11.6 6.5 12L4.2 13.9L0.2 11.4ZM11.8 9.8Q9.6 11.6 6.5 12L8.8 13.9L12.8 11.4Z" },
            { f: H, s: "#2c2b36", w: 0.25, d: hair }, { f: M, s: "#5e5c70", w: 0.25, night: 1, d: hair }, { s: "#d9d3cf", w: 0.35, d: "M6.5 2.2V3.3" }, { s: "#6a687a", w: 0.3, d: "M5 2.7Q3 3.2 1.8 4.7M8 2.7Q10 3.2 11.2 4.7" }] }; },
    // a knitted scarf far too long: twice round the neck, one long narrow end along the side with its fringe; broad uneven
    // stripes in five wools; a long brown coat, a soft wide felt hat, its crown round and low behind the ears (b11-scarf/w2: thick ribs across, the edge bulging
    // a little at each fold; w5: the fringe in separate tufts)
    "nutmeg-roll": () => { const C = ["#b5492e", "#d9a03a", "#6f7a3c", "#e6d5ae", "#6b3850"], E = "#4a2a1e";
        const y = x => r2(1 + x * 0.12), along = (n, x, w) => ({ f: C[n], uv: true, d: `M${x} ${y(x)}L${r2(x + w)} ${y(x + w)}V${r2(y(x + w) + 2.5)}L${x} ${r2(y(x) + 2.5)}Z` });
        const crown = "M2.5 4Q1.9 -0.6 4 -1.5Q6.5 -2.4 9 -1.5Q11.1 -0.6 10.5 4Z", brim = "M-2.6 4.5Q1 2.9 6.5 2.8Q12 2.9 15.6 4.5Q16 5.6 14.6 5.6Q11.4 4.3 6.5 4.2Q1.6 4.3 -1.6 5.6Q-3 5.6 -2.6 4.5Z", hem = "M3.4 12.2Q6 13.5 12 13.9Q17 14.3 22.3 13.3";
        return { name: "The Fourth Pawctor", tags: ["common"], fur: "#c49a6c", shade: "#9c754c", stripes: false, legs: ["#573925", "#6e4a34"], paw: "#c49a6c", sleeves: true,
        body: [{ f: "#6e4a34", uv: true, low: true, d: "M-0.5 -0.9H5H10H15H21Q22.6 6 22.4 13.6Q17 14.6 12 14.2Q6 13.8 3.4 12.4Q0.4 6 -0.5 -0.9Z" }, { s: "#4c3020", w: 0.45, uv: true, low: true, d: "M3.4 12.2Q6 13.5 12 13.9Q17 14.3 22.3 13.3M17.6 1Q18.8 7 18.4 13.6" }, { f: "#5c3c2a", s: "#4c3020", w: 0.3, uv: true, d: "M17.4 8.4H20V9.6H17.4Z" },
            along(0, -0.5, 2.4), along(3, 1.9, 1), along(2, 2.9, 1.9), along(1, 4.8, 1.2), along(4, 6, 1.7), along(0, 7.7, 1.3),
            { s: E, w: 0.35, uv: true, d: `M-0.5 ${y(-0.5)}L5 ${y(5)}L9 ${y(9)}V${r2(y(9) + 2.5)}L5 ${r2(y(5) + 2.5)}L-0.5 ${r2(y(-0.5) + 2.5)}` }, { s: C[1], w: 0.5, uv: true, d: `M9.2 ${r2(y(9) + 0.3)}L10.7 ${r2(y(9) + 0.4)}M9.2 ${r2(y(9) + 1.2)}L10.9 ${r2(y(9) + 1.4)}M9.2 ${r2(y(9) + 2.1)}L10.7 ${r2(y(9) + 2.4)}` },
            { night: 1, s: "#b48a62", w: 0.4, uv: true, low: true, d: hem }, { night: 1, s: "#a27a54", w: 0.4, uv: true, d: "M5 -0.7H10H15H20.8" }],
        leg: [{ up: true, uv: true, f: "#6e4a34", d: "M-3 -4H24V13.4H-3Z" }, { up: true, f: "#6e4a34", d: "M2 -5H11V5H2Z" }, { s: "#4c3020", w: 0.5, d: "M7.4 -5V5" }],
        behind: [{ f: "#6a4a30", s: "#33200f", w: 0.4, d: crown }, { night: 1, s: "#b48a62", w: 0.35, d: crown }, { f: "#3c2618", d: "M2.4 1.2Q6.5 2 10.6 1.2V3.4H2.4Z" }, { s: "#4c3020", w: 0.4, d: "M4.8 -0.9Q6.5 0 8.2 -0.9" }],
        top: [{ f: "#7c583a", s: "#33200f", w: 0.4, d: brim }, { night: 1, s: "#b48a62", w: 0.35, d: brim },
            { f: C[0], s: E, w: 0.3, d: "M0.6 8.7Q3 10.7 6.5 11.1Q10 10.7 12.4 8.7L13.2 11Q10.6 12.8 6.5 13.2Q2.4 12.8 -0.2 11Z" }, { f: C[1], d: "M1.6 9.9L3.2 10.7L2.6 12.6L0.9 11.7Z" }, { f: C[3], d: "M4.9 11.2L6.7 11.4V13.2L4.6 13.1Z" }, { f: C[2], d: "M8.4 11.2L10.3 10.5L11 12.3L8.9 13.1Z" },
            { f: C[4], s: E, w: 0.3, d: "M0.6 11.2Q3 12.8 6.5 13.1Q10 12.8 12.4 11.2L12.6 12.2Q10.4 13.6 6.5 13.9Q2.6 13.6 0.4 12.2Z" }, { f: C[1], d: "M3.2 12.6L5 13L4.8 13.8L2.9 13.4ZM8.6 12.9L10.2 12.4L10.5 13.1L8.8 13.7Z" }] }; },
    // a cowboy doll: a cowhide waistcoat with big round-edged patches over a checked shirt, blue jeans, a belt; a red neckerchief
    // with a small knot and two short ends; at the waistcoat's back a thin white pull ring on a short string (b11-cowhide/w4: few large patches, one or two
    // small ones between; b11-neckerchief/w3: the ends fold away from the knot, the cloth doubles at the neck)
    "almond-tart": () => { const T = "M8 2M22 5", K = "#2a2320";
        return { name: "Sheriff Woolly", tags: ["common"], fur: "#d9a874", shade: "#b4824e", stripes: false, legs: ["#2f5080", "#3f679e"], paw: "#7c4c26", sleeves: true,
        body: [{ f: "#f3dfa0", uv: true, d: "M-0.5 -0.9H5H10H13V10.6H-0.5Z" }, { s: "#c4553c", w: 0.35, uv: true, d: "M10.4 0V10.4M12 0V10.4M8.6 2H13M8.6 4.4H13M8.6 6.8H13M8.6 9.2H13" },
            { f: "#3f679e", uv: true, d: "M13 -0.9H17H21V10.6H13Z" }, { s: "#d8b24a", w: 0.35, uv: true, d: "M16.6 1.6Q17.4 5 16.6 9.6" },
            { f: "#6a4222", s: "#3e2410", w: 0.3, uv: true, d: "M12.4 -0.6H14V2.5V5V7.5V10.4H12.4V7.5V5V2.5Z" }, { f: "#e2b040", s: "#7a5210", w: 0.3, uv: true, d: oval(13.2, 5, 1.2, 1.5) },
            { f: "#fbf8f2", s: "#5a4c40", w: 0.4, uv: true, d: "M-0.5 -0.8H5L9.4 -0.6Q10.2 5 8.6 10.4H4L1 9.6Q0.2 5 -0.5 -0.8Z" },
            { f: K, uv: true, d: "M1.8 -0.6Q5.2 -0.8 5.4 0.8Q5 3 3.2 2.6Q1.2 2.2 1.8 -0.6ZM6.6 3.4Q9.4 2.4 9.3 5Q9.2 7 7.4 6.8Q5.4 6 6.6 3.4ZM2 5.2Q4.2 4.6 4.4 6.6Q4.4 9 2.8 8.8Q1 7.6 2 5.2ZM6 8.4Q7.6 8 7.8 9.4L7.6 10.3H5.6Q5.2 9 6 8.4Z" }, { f: K, uv: true, d: oval(7.4, 1, 0.8, 0.6) + oval(5.2, 4.2, 0.5, 0.6) },
            { s: "#8a7a66", w: 0.5, d: "M11 5.4Q11.6 3.8 12.8 3.9" + T }, { s: "#6a5e50", w: 0.85, d: oval(13.9, 3.7, 1.1, 1.1) + T }, { s: "#f8f4ea", w: 0.45, d: oval(13.9, 3.7, 1.1, 1.1) + T }],
        leg: [{ up: true, uv: true, hind: true, f: "#3f679e", d: "M-3 -4H24V11H-3Z" }, { up: true, hind: true, f: "#3f679e", d: "M2 -5H11V5H2Z" }, { up: true, uv: true, hind: false, f: "#f3dfa0", d: "M-3 -4H12V11H-3Z" }, { up: true, hind: false, f: "#f3dfa0", d: "M2 -5H11V5H2Z" }, { up: true, hind: false, s: "#c4553c", w: 0.4, d: "M4 -5V5M6.4 -5V5M8.8 -5V5M2 0H11" }, { hind: true, f: "#7c4c26", d: "M5.4 -5.6H9.6V5.6H5.4Z" }, { hind: true, s: "#4c2c12", w: 0.5, d: "M5.5 -5V5" },
            { hind: false, f: "#f3dfa0", d: "M-1 -5.5H8V5.5H-1Z" }, { hind: false, s: "#c4553c", w: 0.4, d: "M1.4 -5V5M4 -5V5M6.6 -5V5M-1 0H8" }],
        top: [{ f: "#d0302a", s: "#6e1210", w: 0.35, d: "M0.9 9.3Q3 11.2 6.5 11.7Q10 11.2 12.1 9.3L12.7 11.2Q10.6 13.3 6.5 13.8Q2.4 13.3 0.3 11.2Z" }, { s: "#f06a58", w: 0.4, d: "M1.4 10.6Q3.4 12 6.2 12.4" },
            { f: "#d0302a", s: "#6e1210", w: 0.35, d: "M9.6 12.2L13.6 11.4L12.8 13.8ZM9.4 12.6L11.4 13.9L8.2 13.9Z" }, { f: "#a82220", s: "#6e1210", w: 0.3, d: oval(9.3, 12.5, 1.1, 1) }] }; },
    // a black cloak to the belly line that thins out to grey at its foot in three soft waves; a plain white mask pushed up
    // between the ears, its marks my own: three small dots in an arc on the brow, two short slanted strokes on each cheek (b11-mask/w4: the oval, its
    // lower edge shaded)
    "molasses-bun": () => { const N = "#1b1922", D = y => `M-0.5 ${y}Q2.4 ${r2(y + 1)} 5 ${y}Q7.6 ${r2(y - 1)} 10 ${y}Q12.4 ${r2(y + 1)} 15 ${y}Q18 ${r2(y - 1)} 21 ${y}V10.6H-0.5Z`, C = "M-0.5 -0.9H5H10H15H21V10.6H-0.5Z";
        return { name: "Meow-Face", tags: ["common"], fur: "#8f8a9c", shade: "#6c6778", stripes: false, legs: ["#4a4754", "#5c5868"], sleeves: true, rimDark: "#6a6680",
        body: [{ f: N, uv: true, d: C }, { f: "#343845", night: 1, uv: true, d: C }, { f: "#3a3846", uv: true, d: D(6.6) }, { f: "#4c4a5a", uv: true, d: D(8) }, { f: "#626072", uv: true, d: D(9.4) },
            { s: "#5a586a", w: 0.45, uv: true, d: "M6 1Q8.4 3.6 8.6 6.4M11 0.6Q13.2 3.4 13.4 6.4M16 0.6Q18 3.4 18 6.4" }],
        leg: [{ up: true, uv: true, f: N, d: "M-3 -4H24V12.6H-3Z" }, { up: true, uv: true, night: 1, f: "#343845", d: "M-3 -4H24V12.6H-3Z" }, { up: true, f: N, d: "M2 -5H11V5H2Z" }, { up: true, night: 1, f: "#343845", d: "M2 -5H11V5H2Z" }],
        behind: [{ f: N, s: "#5a586a", w: 0.35, d: "M0.4 11Q-1.6 5.6 1.4 2.8Q4 1.2 6.5 1.2Q9 1.2 11.6 2.8Q14.6 5.6 12.6 11L9 13H4Z" }],
        top: [{ f: "#343845", s: "#5a586a", w: 0.35, d: "M0.6 9Q3 11.4 6.5 11.9Q10 11.4 12.4 9L13.4 12Q10.6 13.6 6.5 13.9Q2.4 13.6 -0.4 12Z" }, { s: "#5a586a", w: 0.4, d: "M2 11.6L1.6 13M4.4 12.4L4.2 13.8M8.6 12.4L8.8 13.8M11 11.6L11.4 13" },
            { s: "#8a8698", w: 0.5, d: "M3.2 0.6L0.4 3.6M9.8 0.6L12.6 3.6" }, { f: "#c6c2ba", s: "#5c5850", w: 0.35, d: "M6.5 -6.4Q10.4 -6.2 10.2 -2.4Q9.8 2 6.5 3.4Q3.2 2 2.8 -2.4Q2.6 -6.2 6.5 -6.4Z" }, { f: "#fbfaf6", d: "M6.5 -6.1Q10 -5.9 9.8 -2.6Q9.4 1.2 6.5 2.4Q3.6 1.2 3.2 -2.6Q3 -5.9 6.5 -6.1Z" },
            { s: "#1c1a20", w: 0.8, d: "M4 -2.2Q4.8 -2.7 5.7 -2.2M7.3 -2.2Q8.2 -2.7 9 -2.2" }, { f: "#5f82b8", d: oval(4.9, -4, 0.45, 0.45) + oval(6.5, -4.6, 0.5, 0.5) + oval(8.1, -4, 0.45, 0.45) }, { s: "#5f82b8", w: 0.45, d: "M3.7 -0.7L5 -1.1M4.2 0.3L5.2 -0.2M9.3 -0.7L8 -1.1M8.8 0.3L7.8 -0.2" }, { s: "#1c1a20", w: 0.45, d: "M5.5 0.3Q6.5 0.8 7.5 0.3" }] }; },
    // a raptor onesie: dark stripes down the back that narrow to the flank, a pale belly, a hood with the ears out and a row of felt
    // teeth along its edge; its peak a short snout with two nostrils, the eyes sewn on above it; one dark curved claw on the hind foot (b11-dinosuit/w4: the hood's edge in a
    // soft roll round the face, the belly a separate panel)
    "maple-roll": () => { const G = "#7f9148", D = "#36421e", B = "#ecdcae", E = "#3a4720", R = (x, w, y) => `M${r2(x - w)} -0.6Q${x} -1 ${r2(x + w)} -0.6L${r2(x + w * 0.5)} ${r2(y * 0.5)}L${x} ${y}L${r2(x - w * 0.6)} ${r2(y * 0.5)}Z`;
        return { name: "Clever Purrl", tags: ["common"], fur: G, shade: "#62723a", stripes: false, iris: "#ffcf3a", legs: ["#62723a", G], sleeves: true, paw: "#62723a", tail: { ring: D },
        body: [{ f: G, uv: true, d: "M-0.5 -0.9H5H10H15H21V10.6H-0.5Z" }, { f: B, uv: true, d: "M-0.5 7.6Q5 6.6 10 7.2Q15 6.8 19.6 8.2V10.6H-0.5Z" }, { s: "#c8b27a", w: 0.35, uv: true, d: "M3 7.4V10.2M6.4 7.2V10.2M9.8 7.4V10.2M13.2 7.3V10.2M16.4 7.6V10.2" },
            { f: D, uv: true, d: R(2.6, 0.9, 5.4) + R(5.8, 1, 6.4) + R(9, 1, 5.6) + R(12.2, 1, 6.6) + R(15.4, 1, 5.6) + R(18.4, 0.9, 6.2) }],
        leg: [{ up: true, uv: true, f: G, d: "M-3 -4H24V8.4H-3Z" }, { s: D, w: 0.9, d: "M2 -5L3 1M5 -5L6 1.6" }, { hind: true, near: true, f: "#17190e", d: "M6 -4.4Q5.2 2.6 9.8 5.2Q7.8 1.4 8.6 -3.6Z" }],
        behind: [{ f: "#62723a", s: E, w: 0.35, d: "M0.2 11Q-1.8 6 1.2 3.4Q4 1.2 6.5 1.2Q9 1.2 11.8 3.4Q14.8 6 12.8 11L9 13H4Z" }],
        top: [{ f: G, s: E, w: 0.4, d: "M0.6 11.4Q-1.8 6.6 1 4Q3.4 2.2 6.5 2.1Q9.6 2.2 12 4Q14.8 6.6 12.4 11.4L10.9 10.4Q12.2 8 11.2 6Q9.4 4.2 6.5 4.1Q3.6 4.2 1.8 6Q0.8 8 2.1 10.4Z" },
            { f: "#fffaf0", s: "#8a7448", w: 0.2, d: "M1.9 5.8L3 4.9L2.9 6.6ZM3.5 4.7L4.7 4.3L4.3 6ZM5.8 4.1H7.2L6.5 5.8ZM8.3 4.3L9.5 4.7L8.7 6ZM10 4.9L11.1 5.8L10.1 6.6Z" },
            { f: "#96a85c", s: E, w: 0.35, d: "M4.5 4.5Q4.2 2.6 5.2 1.7Q6.5 1 7.8 1.7Q8.8 2.6 8.5 4.5Q6.5 3.9 4.5 4.5Z" }, { s: D, w: 0.5, d: "M5.9 2.5L5.7 3M7.1 2.5L7.3 3" },
            { f: "#ffcf3a", s: D, w: 0.3, d: "M1.5 3.7Q2.6 1.9 4.5 3.6Q3.4 5.1 1.5 3.7ZM11.5 3.7Q10.4 1.9 8.5 3.6Q9.6 5.1 11.5 3.7Z" }, { s: D, w: 0.5, d: "M3.1 2.9V4.2M9.9 2.9V4.2" },
            { f: B, s: E, w: 0.35, d: "M1 9.6Q3 11.5 6.5 12Q10 11.5 12 9.6L12.6 11.4Q10.6 13.5 6.5 14Q2.4 13.5 0.4 11.4Z" }] }; },
    // batch twelve: second cats of looks that are built, drawings only
    // a smooth white shell, egg-shaped, laid over the back: its middle strip with one red eye, a plate slid out on each side of it, dark
    // struts in the gaps; a small white cap with a seam, dark thin shins (b12-shell/w1: matt white, the shade soft and only at the foot, a
    // thin bright rim; w5: one seam, one long light)
    "almond-biscuit": () => { const T = "M7 2M22 5", W = "#f8f9fa", E = "#77808a", G = "#d3d9df", K = "#262b32";
        return { name: "Are Mew Still There?", tags: ["common"], fur: "#c3c9d0", shade: "#a2a9b2", stripes: false, iris: "#ff6a5a", legs: ["#a2a9b2", "#c3c9d0"], paw: "#3a4048",
        body: [{ f: K, d: "M7.4 0.8Q7.6 -5.6 14.6 -5.8Q21.6 -5.6 21.8 0.8Q21.4 6.6 14.6 6.8Q7.8 6.6 7.4 0.8Z" + T }, { s: "#8a939d", w: 0.6, d: "M8.6 -2.6H20.6M8.2 3.6H21" + T },
            { f: W, s: E, w: 0.4, d: "M9.9 -5.6Q5.2 -4 5.2 0.8Q5.4 5.4 10 6.6Q8.2 0.6 9.9 -5.6Z" + T }, { f: W, s: E, w: 0.4, d: "M19.3 -5.6Q24 -4 24 0.8Q23.8 5.4 19.2 6.6Q21 0.6 19.3 -5.6Z" + T },
            { f: G, d: "M5.7 2.6Q6.4 5.2 9.7 6.2Q9.1 4.8 8.9 3.2Q7 3.4 5.7 2.6ZM23.5 2.6Q22.8 5.2 19.5 6.2Q20.1 4.8 20.3 3.2Q22.2 3.4 23.5 2.6Z" + T },
            { f: W, s: E, w: 0.4, d: "M11.4 -6.2Q14.6 -7.6 17.8 -6.2Q19.2 0.6 17.6 7Q14.6 8 11.6 7Q10 0.6 11.4 -6.2Z" + T }, { f: G, d: "M11 3.8Q14.6 5.4 18.2 3.8Q18 5.6 17.4 6.7Q14.6 7.6 11.8 6.7Q11.2 5.4 11 3.8Z" + T },
            { f: K, s: E, w: 0.35, d: oval(14.6, -0.2, 2.5, 2.5) + T }, { f: "#e8261c", d: oval(14.6, -0.2, 1.75, 1.75) + T }, { f: "#ff9a86", d: oval(14.6, -0.2, 0.8, 0.8) + T },
            { s: G, w: 0.45, d: "M12.4 -5.4Q11.7 -2 12 1.6" + T }],
        leg: [{ hind: false, f: "#3a4048", d: "M2.6 -5H10V5H2.6Z" }, { hind: true, f: "#3a4048", d: "M4.4 -5H10V5H4.4Z" }],
        behind: [{ f: W, s: E, w: 0.35, d: "M2.6 4.8Q2.4 0 6.5 -0.2Q10.6 0 10.4 4.8Z" }],
        top: [{ f: W, s: E, w: 0.35, d: "M2.9 5Q3 0.8 6.5 0.6Q10 0.8 10.1 5Q6.5 4.1 2.9 5Z" }, { s: E, w: 0.35, d: "M6.5 0.7V4.4" }] }; },
    // a statue: stone fur, a stone cloth hung over the back in deep folds and gathered at the hips, two wings folded close along the
    // back, a carved band of curls; cracks, two spots of lichen (b12-wings/w5: the wing one clear outline, its top a round arch, few long
    // feathers, the cloth's folds broad; w2: pale on every raised edge, dark in the grooves)
    "maple-biscuit": () => { const L = "#dcddd6", M = "#b9bbb3", D = "#8b8d85", E = "#565851", C = "#6d7a4e";
        // a wing folded close along the back: one outline, four long feathers, a broad smooth front edge
        const T = "M7 2M22 5", wing = (x, y) => [[8.2, 2.4], [7.2, -2.4, 9.8, -4.8], [12, -6.4, 14.6, -5], [17.6, -3.2, 20, -1.4], [23, 0.6, 26, 1.4], [24.8, 3, 22.4, 3], [22.8, 4.7, 19.4, 4.7], [19.4, 6.1, 15.8, 5.9], [12.8, 6.6, 10.6, 4.8], [8.8, 4, 8.2, 2.4]].map((p, i) => (i ? "Q" : "M") + p.map((v, k) => r2(v + (k % 2 ? y : x))).join(" ")).join("") + "Z";
        return { name: "Weeping Angora", tags: ["uncommon"], fur: "#a7a9a1", shade: "#85877f", stripes: false, iris: "#e6e8e0", nose: "#7a7c74", legs: ["#85877f", "#a7a9a1"], paw: "#94968e", tail: { w: 4.2 },
        body: [{ f: M, uv: true, low: true, d: "M3 -0.9H10H15H20.8Q22 5 21.6 12.6Q19.4 14 17.6 12.8Q15.4 14.4 13.2 12.9Q11 14 9 12.4Q6.6 12.6 5.4 10.4Q3.4 5 3 -0.9Z" },
            { f: "#c9cbc3", uv: true, low: true, d: "M4.4 -0.7Q8 4 12.6 12.8L10.6 13Q6.4 5 3.2 0.6ZM12 -0.7Q15.6 4 18.6 12.9L16.6 12.9Q13.4 5 10.2 -0.7Z" },
            { s: "#8b8d85", w: 0.45, uv: true, low: true, d: "M4.6 -0.6Q8.2 4 12.7 12.8M12.2 -0.6Q15.8 4 18.7 12.9" }, { s: D, w: 0.4, uv: true, low: true, d: "M5.4 10.4Q6.6 12.6 9 12.4Q11 14 13.2 12.9Q15.4 14.4 17.6 12.8Q19.4 14 21.6 12.6" },
            { s: "#4a4c46", w: 0.35, uv: true, d: "M0.6 2.2L1.5 3.8L1 5.2L2.2 7M1.5 3.8L2.4 4.2" }, { f: C, o: 0.8, uv: true, d: oval(14.2, 1.2, 0.9, 0.6) + oval(15.4, 2, 0.5, 0.4) + oval(7.2, 8.4, 0.7, 0.6) },
            { f: D, s: E, w: 0.35, d: wing(-1.7, -1.3) + T }, { f: M, s: E, w: 0.4, d: wing(0, 0) + T }, { s: E, w: 0.4, d: "M22.4 3Q17.6 1.4 14 -1.8M19.4 4.7Q15.6 3 12.8 -0.4M15.8 5.9Q13.2 4.2 11.8 1.4" + T }, { s: L, w: 0.5, d: "M24.6 1.7Q19.4 0.2 15.6 -3M21.4 3.7Q17.2 2.3 14 -0.8M18 5.1Q15 3.8 12.8 1" + T },
            { f: L, s: E, w: 0.35, d: "M8.2 2.4Q7.2 -2.4 9.8 -4.8Q12 -6.4 14.6 -5Q16 -4.2 15.4 -2.8Q12.8 -3.4 11.6 -0.8Q10.8 1.6 11.4 5.2Q8.8 4.4 8.2 2.4Z" + T }],
        leg: [{ hind: true, s: "#4a4c46", w: 0.35, d: "M3 -3L4.6 -1L4 1L5.8 2.6" }, { hind: false, s: "#4a4c46", w: 0.35, d: "M4 -2.6L5.4 -0.6L4.8 1.6" }, { s: E, w: 0.4, d: "M8.4 -4V4" }],
        top: [{ f: M, s: E, w: 0.35, d: "M2.6 4.7Q2.2 3 3.6 2.7Q4 1.4 5.4 1.8Q6.5 0.8 7.6 1.8Q9 1.4 9.4 2.7Q10.8 3 10.4 4.7Q9.2 5.2 8.4 4.4Q7.4 5 6.5 4.2Q5.6 5 4.6 4.4Q3.8 5.2 2.6 4.7Z" }, { s: E, w: 0.3, d: "M3.4 4Q3.2 3.3 3.9 3.3M5 3.6Q5 2.7 5.8 2.9M7.2 3.6Q7.2 2.7 8 2.9M9 4Q9 3.3 9.6 3.4" }, { s: L, w: 0.35, d: "M3.8 2.9Q4.4 2 5.3 2.2M6 2Q6.6 1.4 7.3 2M8.2 2.2Q9 2 9.2 2.9" },
            { s: "#4a4c46", w: 0.3, d: "M10.9 5.2L10.2 6.4L10.9 7.6L10.3 9M10.2 6.4L9.6 6.6" }, { f: C, o: 0.75, d: oval(2.2, 9.4, 0.6, 0.45) }] }; },
    // a red quilted body warmer over a denim jacket and jeans: few thick rows, each bulging between its seams, the jacket's hem and collar
    // showing; white shoes (b12-vest/w6: the light on top of each roll, small creases at the seams)
    "almond-loaf": () => { const V = "#cf3b22", E = "#6e160c", J = "#5f8ec2", N = "#3c5f94", D = "#25406c", X = [-0.5, 3.3, 7.1, 10.9];
        const roll = (x, w) => `M${x} -0.7Q${r2(x + w / 2)} -1.3 ${r2(x + w)} -0.7V2.5V5V7.5V10.2Q${r2(x + w / 2)} 11.1 ${x} 10.2V7.5V5V2.5Z`;
        return { name: "Marty McFluff", tags: ["common"], fur: "#c98d58", shade: "#a06a3a", stripes: false, legs: [D, N], paw: "#f2f0ea", sleeves: true,
        body: [{ f: N, uv: true, d: "M14 -0.9H18H21V10.6H14Z" }, { s: "#d8a048", w: 0.35, uv: true, d: "M18.6 0.6Q19.4 5 18.6 10" }, { f: J, s: D, w: 0.35, uv: true, d: "M14.4 -0.9H17V2.5V5V7.5V10.5H14.4Z" }, { s: "#d8a048", w: 0.3, uv: true, d: "M16.3 0V10" },
            ...X.map(x => ({ f: V, s: E, w: 0.4, uv: true, d: roll(x, 3.8) })), { s: "#dc5238", w: 1, uv: true, d: X.map(x => `M${r2(x + 1.6)} 0.8Q${r2(x + 2)} 2.6 ${r2(x + 1.7)} 4.6`).join("") }, { s: E, w: 0.3, uv: true, d: X.slice(1).map(x => `M${x} 3L${r2(x + 0.8)} 3.5M${x} 6.4L${r2(x - 0.8)} 6.9`).join("") },
            { f: J, s: D, w: 0.35, uv: true, d: "M-0.8 -1H2.4L2.6 2.5L2.8 5L4.6 8.6L1.4 10.2L-0.8 9Z" }, { s: D, w: 0.3, uv: true, d: "M0.8 -0.8L1.2 5L1.8 8.6" }],
        leg: [{ up: true, uv: true, hind: true, f: N, d: "M-3 -4H24V11H-3Z" }, { up: true, hind: true, f: N, d: "M2 -5H11V5H2Z" }, { up: true, hind: false, f: J, d: "M0 -5.5H11V5.5H0Z" }, { hind: false, f: J, d: "M-1 -5.5H8V5.5H-1Z" }, { hind: false, f: "#a8c6e6", s: D, w: 0.3, d: "M6 -5.6H8V5.6H6Z" }, { hind: true, s: "#d8a048", w: 0.35, d: "M6.8 -5V5" }] }; },
    // a very tall friend's long coat: shag in the outline at the belly, the legs, the cheeks and the crown, two browns; one broad strap across
    // with silver clips (b12-shag/w5: long ragged locks at the belly, w3: they hang over the feet, w6: strands in two browns)
    "molasses-loaf": () => { const F = "#8a5832", D = "#5c3819", L = "#b07c4c", E = "#3e2410";
        const locks = (x, y, w, n, h) => Array.from({ length: n }, (_, i) => { const a = r2(x + i * w), k = h * [1, 0.65, 0.9, 0.55][i % 4]; return `L${r2(a + w * 0.75)} ${r2(y + k)}Q${r2(a + w * 0.7)} ${r2(y + k * 0.35)} ${r2(a + w)} ${y}`; }).join("");
        const hang = (y, h) => "M-0.5 -0.8H5H10H15H21L22 6L21.6 9.4" + Array.from({ length: 9 }, (_, i) => { const x = r2(21.6 - i * 2.4), k = h * [1, 0.6, 0.85, 0.5][i % 4]; return `L${r2(x - 0.4)} ${r2(y + k)}Q${r2(x - 1.6)} ${r2(y + k * 0.4)} ${r2(x - 2.4)} ${y}`; }).join("") + "Z";
        const strand = (x, y, h) => `M${x} ${y}Q${r2(x + 0.9)} ${r2(y + h / 2)} ${r2(x + 0.5)} ${r2(y + h)}`;
        return { name: "Chewpurrca", tags: ["common"], fur: F, shade: D, stripes: false, legs: [D, F], paw: "#6e4526", tail: { w: 4.4 },
        body: [{ f: D, uv: true, low: true, d: hang(12, 5.4) }, { f: F, uv: true, low: true, d: hang(10.6, 4.8) },
            { s: D, w: 0.5, uv: true, d: strand(2, 1, 4) + strand(6, 4, 4) + strand(13.4, 1.4, 4) + strand(17, 3.6, 4.4) + strand(19.6, 0.6, 3.6) }, { s: L, w: 0.5, uv: true, d: strand(3.6, 4.6, 3.4) + strand(11.8, 5, 3.4) + strand(15.4, 0.4, 3.4) + strand(18.4, 5, 3.4) },
            { f: "#4a3222", s: "#22140a", w: 0.35, uv: true, d: "M1.4 -0.9H4.4L7.6 2.5L10.2 5L12.6 7.5L14.6 10.4H11.4L9.2 7.5L6.8 5L4.2 2.5Z" },
            { f: "#d5dae0", s: "#4a5058", w: 0.3, uv: true, d: [[3.1, 0.4], [5.4, 2.7], [7.9, 5.1], [10.3, 7.5]].map(([x, y]) => `M${x} ${y}L${r2(x + 2)} ${r2(y - 0.3)}L${r2(x + 3)} ${r2(y + 0.8)}L${r2(x + 1)} ${r2(y + 1.1)}Z`).join("") }],
        leg: [{ up: true, uv: true, f: F, d: "M-3 -4H24V11H-3Z" }, { f: F, d: "M-1 -5.6L1 -6.6L1.4 -5.4L3.6 -6.8L4 -5.4L6.4 -6.6L6.6 -5.2L8.8 -5.8L8.2 -2.6L9.4 -1.4L8 0L9.4 1.6L8 2.8L8.6 5.6L6.4 5L5.8 6.4L4 5L3 6.4L1.4 5L-1 5.6Z" }, { s: D, w: 0.45, d: "M1.6 -3L4 -2.4M4 1L6.8 1.6M1.4 3L3.6 3.4" }],
        behind: [{ f: F, s: D, w: 0.35, d: "M2 2.6Q-0.4 5 -0.4 9L-1 12.4L0.6 11.4L1 14L3 12.6L10 12.6L12 14L12.4 11.4L14 12.4L13.4 9Q13.4 5 11 2.6Z" }],
        top: [{ f: F, s: D, w: 0.35, d: "M6.5 1.2Q4 1.4 2.4 3.4L1 7.2L2.6 6L3 7.4L4.6 5L5.2 6L6.5 3.4L7.8 6L8.4 5L10 7.4L10.4 6L12 7.2L10.6 3.4Q9 1.4 6.5 1.2Z" }, { s: L, w: 0.4, d: "M5.6 2.2Q4 3 3.2 5M7.4 2.2Q9 3 9.8 5" }, { f: F, s: D, w: 0.3, d: "M0.8 9L0.2 11.4L1.6 11L2.2 13.6L3.8 12.2L5 14L6.5 12.6L8 14L9.2 12.2L10.8 13.6L11.4 11L12.8 11.4L12.2 9Q10 11.6 6.5 11.9Q3 11.6 0.8 9Z" }, { s: L, w: 0.4, d: "M2.2 11L2.6 12.4M4.6 11.9L4.9 13M8.4 11.9L8.1 13M10.8 11L10.4 12.4" }] }; },
    // a round black shell on the back, a lit fuse in its cap in front, behind it a wind-up key: two round loops on a short shaft; short
    // orange boots (b12-key/w1: the loops' holes are wide, the shaft has two rings)
    "maple-loaf": () => { const T = "M7 2M22 5", K = "#1c1e27", E = "#5f667a", M = "#c9ced6", R = "#4a505c", B = ell(14.2, 1.6, 7, 6.6);
        return { name: "Bob-Ombrew", tags: ["common"], fur: "#565b6b", shade: "#3f4452", stripes: false, legs: ["#3f4452", "#565b6b"], paw: "#e08a1e", iris: "#ffd86a", rimDark: "#8a92a8",
        body: [{ f: "#8f7a5a", s: "#4a3a24", w: 0.3, d: "M10.2 -5.2Q9.8 -7.6 8 -8L8.3 -9Q11 -8.6 11.4 -5.4Z" + T }, { f: "#ffb52e", s: "#c8501a", w: 0.35, d: "M7.8 -10.8L8.6 -9.4L10.2 -9.6L9.2 -8.4L9.8 -7L8.2 -7.5L7 -6.4L6.9 -8L5.4 -8.6L6.9 -9.2Z" + T }, { f: "#fff2b0", d: ell(7.9, -8.5, 0.8, 0.8) + T },
            { f: M, s: R, w: 0.35, d: "M18.4 -4.2L20 -6.6L21.8 -5.4L20.2 -3Z" + T }, { s: R, w: 1.9, d: ell(19.9, -8.6, 1.7, 1.7) + ell(24, -5.8, 1.7, 1.7) + T }, { s: M, w: 1.2, d: ell(19.9, -8.6, 1.7, 1.7) + ell(24, -5.8, 1.7, 1.7) + T }, { f: M, d: "M20 -7L22.8 -5.2L21.6 -4L19.4 -5.6Z" + T },
            { f: K, s: E, w: 0.45, d: B + T }, { f: "#343845", s: "#9aa2b8", w: 0.45, night: 1, d: B + T },
            { f: M, s: R, w: 0.35, d: "M8.6 -3.8L12.4 -6L13 -4.8L9.4 -2.6Z" + T }, { s: "#dfe5f0", w: 1, d: "M9.4 0.8Q9.8 -1 11.4 -2.2" + T }, { f: "#dfe5f0", d: ell(9.2, 2.8, 0.6, 0.6) + T }, { s: E, w: 0.5, d: "M12 7Q17.6 7.4 19.8 3" + T }],
        leg: [{ f: "#e08a1e", d: "M4.6 -5.5H11V5.5H4.6Z" }, { s: "#7a430c", w: 0.45, d: "M4.6 -5V5" }] }; },
    // a suit of heavy steel: a chest plate and a hip plate with rivets, ribbed joints between them, a round tank on the back with two hoses,
    // round shoulder plates; the helmet pushed up off the face, a slit, a lamp and a round breather on it (b12-steel/w1 w6: a collar with
    // bolts under the helmet, w3: plates overlap, rivets close to the edge, dull steel)
    "molasses-cake": () => { const T = "M7 2M22 5", S = "#8c9280", L = "#bcc2ae", E = "#33382c", D = "#666c5a", K = "#2e312a";
        const dots = q => q.map(([x, y]) => ell(x, y, 0.45, 0.45)).join("");
        return { name: "Pawer Armour", tags: ["common"], fur: "#b98a5c", shade: "#8f6740", stripes: false, legs: [D, S], paw: D, sleeves: true, rimDark: "#a8ae9a", tail: { ring: "#7a5632" },
        body: [{ f: K, uv: true, d: "M-0.5 -0.8H5H10H15H21V10.6H-0.5Z" }, { s: D, w: 0.8, uv: true, d: "M9.4 -0.4Q10 5 9.4 10.2M11 -0.4Q11.6 5 11 10.2M12.6 -0.4Q13.2 5 12.6 10.2" },
            { f: S, s: E, w: 0.4, uv: true, low: true, d: "M-0.5 -1.2Q4 -1.8 8.4 -1.2Q9.8 5 8.4 11.4Q4 12.2 -0.5 11.4Z" }, { f: S, s: E, w: 0.4, uv: true, low: true, d: "M13.4 -1.2Q17 -1.8 21 -1.2Q22.2 5 20.8 11.4Q17 12.2 13.6 11.4Q12.6 5 13.4 -1.2Z" },
            { f: D, uv: true, low: true, d: "M-0.4 8.4Q4 9.4 8.8 8.4L8.3 11.2Q4 12 -0.4 11.2ZM13.2 8.4Q17 9.4 21.3 8.4L20.7 11.2Q17 12 13.7 11.2Z" }, { s: L, w: 0.6, uv: true, d: "M0.6 0.6Q4 0 7.6 0.6M14.4 0.6Q17 0 20 0.6" },
            { f: E, uv: true, d: dots([[7.6, 2.2], [7.9, 4.8], [7.7, 7.2], [14.3, 2.2], [14.1, 4.8], [14.3, 7.2], [20.4, 2.4], [20.6, 5], [20.4, 7.4]]) },
            { s: E, w: 1.1, d: "M9.4 2.3Q6.4 2.1 6.6 5.9M20 2.3Q23 2.9 21.4 6.9" + T }, { s: "#a0522a", w: 0.6, d: "M9.4 2.3Q6.4 2.1 6.6 5.9M20 2.3Q23 2.9 21.4 6.9" + T },
            { f: S, s: E, w: 0.4, d: "M11 -0.7H18.4Q20.4 -0.5 20.4 2.1Q20.4 4.7 18.4 4.9H11Q9 4.7 9 2.1Q9 -0.5 11 -0.7Z" + T }, { f: D, d: "M9.3 3.3H20.1Q19.6 4.5 18.3 4.6H11.1Q9.8 4.5 9.3 3.3Z" + T }, { f: "#d8a52a", s: E, w: 0.3, d: "M12 -0.7H13.6V4.9H12ZM16 -0.7H17.6V4.9H16Z" + T }, { s: L, w: 0.6, d: "M10.4 0.4H11.2M14.3 0.4H15.4M18.2 0.4H19" + T }, { f: L, s: E, w: 0.3, d: "M13.8 -2.1H15.8V-0.7H13.8Z" + T }],
        leg: [{ up: true, uv: true, hind: true, f: S, d: "M-3 -4H24V10.8H-3Z" }, { up: true, hind: false, f: S, s: E, w: 0.4, d: ell(3.4, 0, 4.2, 4) }, { up: true, hind: false, s: L, w: 0.5, d: "M1.4 -2.2Q3.4 -3.2 5.4 -2.2" }, { up: true, hind: false, f: E, d: dots([[1, 1.6], [3.4, 2.6], [5.8, 1.6]]) }, { f: K, d: "M3.4 -5.5H5V5.5H3.4Z" }, { s: E, w: 0.4, d: "M3.3 -5V5M5.1 -5V5M9.4 -5V5" }, { f: E, d: dots([[6.4, -2], [6.4, 2]]) }],
        behind: [{ f: S, s: E, w: 0.4, d: "M3.4 4Q2.6 -1.8 6.5 -2Q10.4 -1.8 9.6 4Z" }, { s: L, w: 0.6, d: "M4.6 0.2Q5 -0.8 6.2 -1.1" }],
        top: [{ f: S, s: E, w: 0.4, d: "M3.3 3.2Q6.5 2 9.7 3.2L9.5 4.8Q6.5 3.8 3.5 4.8Z" }, { f: K, s: E, w: 0.3, d: "M4 1.2Q6.5 0.3 9 1.2L9.1 2.5Q6.5 1.6 3.9 2.5Z" }, { f: "#ffd866", s: E, w: 0.3, d: ell(8.4, -0.3, 0.8, 0.8) }, { f: D, s: E, w: 0.3, d: ell(6.5, 3.6, 1.1, 0.8) },
            { f: S, s: E, w: 0.4, d: "M1.4 10Q3.6 11.8 6.5 12.1Q9.4 11.8 11.6 10L12.3 11.9Q10 13.6 6.5 14Q3 13.6 0.7 11.9Z" }, { s: L, w: 0.4, d: "M1.8 11.2Q4 12.5 6.5 12.8" }, { f: E, d: dots([[1.8, 12], [4.4, 13.1], [8.6, 13.1], [11.2, 12]]) }] }; },
    // batch thirteen: more second cats of looks that are built, drawings only
    // a long worn coat with a ragged hem and one patch; a brown paper bag over the head, the cat's own eyes in its two torn holes, the front torn
    // away at the muzzle, the ears through two slits (b13-bag/w6: flat warm brown, one soft light; w4: a folded side, a few long creases)
    "clove-biscuit": () => { const P = "#c8a072", D = "#9a7448", E = "#5a4026", C = "#6c6f66", K = "#3c3e38", L = "#8a8d82";
        return { name: "Meow-no", tags: ["common"], fur: "#b9a58c", shade: "#93806a", stripes: false, legs: ["#4c4f48", C], paw: "#93806a", sleeves: true,
        body: [{ f: C, s: K, w: 0.4, uv: true, low: true, d: "M-0.6 -1H5H10H16.4Q17.6 5 17.4 11.4L16.2 14.6L15.2 12.8L13.4 15.2L12 13L10 14.8L8.8 12.8L7 14.4L6 12.4L3.8 12.6Q0.6 10 -0.6 8Z" },
            { s: K, w: 0.4, uv: true, low: true, d: "M12.4 0Q14 5 13.4 12.6M7.6 5Q8.4 9 7.8 12.4" }, { s: L, w: 0.5, uv: true, d: "M1.6 0.4H9.4" }, { f: "#4e514a", s: K, w: 0.35, uv: true, d: "M-0.6 -1H2.6L3.6 2.5L2.8 5L1.4 7.5H-0.6Z" },
            { f: "#7d6a52", s: K, w: 0.3, uv: true, d: "M9.4 2.2L12.2 1.8L12.6 5L9.8 5.4Z" }, { s: "#d6c8a8", w: 0.3, uv: true, d: "M9 2.8L10 2.9M10.6 1.5L10.7 2.5M12 3.2L13 3.3M10.8 4.8L10.9 5.8" }, { f: K, uv: true, d: oval(4.6, 3.4, 0.5, 0.5) + oval(4.8, 6.4, 0.5, 0.5) }],
        leg: [{ up: true, hind: false, f: C, d: "M0 -5.5H11V5.5H0Z" }, { hind: false, f: C, d: "M-1 -5.5H7.4L6.6 -3L7.8 -1L6.8 1L7.6 3L6.8 5.5H-1Z" }],
        head: [{ f: P, s: E, w: 0.4, d: "M0.2 11.4L0.5 -1L2 -2.8H11.4L12.8 -1.2L12.9 11L11.6 12L10.6 11L9.9 12.2L8.9 11.2L8.2 9.4L7.4 9.9L6.6 8.7L5.4 8.9L4.6 8.5L3.4 9.2L2.4 9L1.9 11.4L1.2 12Z" }, { f: D, d: "M11.4 -2.8L12.8 -1.2L12.9 11L11.8 11.8L11.2 -1Z" },
            { s: D, w: 0.4, d: "M0.6 -1H11.2M2 1.2L3.8 2.2M10.4 1.6L8.6 3M6.2 -0.6L6.6 2.4" }, { s: "#e2c298", w: 0.5, d: "M1.3 0.2L1.2 4.4M3 -1.9H8.4" },
            { f: "#2a1f16", s: E, w: 0.3, d: "M2.2 5.2L3.6 4.5L5.4 4.9L6 6.4L5.4 8L3.6 8.3L2.3 7.4ZM7.2 5L8.8 4.4L10.6 5L10.9 6.8L10 8.1L8 8.2L7 6.8Z" }],
        top: [{ f: "#b9a58c", s: E, w: 0.35, d: "M1.6 -0.8Q1.4 -4.4 2.4 -5.2Q4 -4.4 5 -1.2ZM8 -1.2Q9 -4.4 10.6 -5.2Q11.6 -4.4 11.2 -0.8Z" }, { f: "#e0aa9c", d: "M2.4 -1.6Q2.2 -3.4 2.7 -4Q3.6 -3.2 4 -1.6ZM9 -1.6Q9.6 -3.2 10.4 -4Q10.8 -3.2 10.5 -1.6Z" }, { s: E, w: 0.4, d: "M1.3 -0.8L5.3 -1.2M7.7 -1.2L11.5 -0.8" }] }; },
    // a riding bird: a coat of short yellow feathers laid in rows, longer loose ones at the chest and the rump, three crest feathers; a leather saddle on a
    // red cloth with its girth, reins to the neck (b13-down/w1: short feathers in rows, w5: loose tips; b13-saddle/w2: saddle, girth, reins)
    "clove-cake": () => { const F = "#f0bc2c", D = "#c48a16", L = "#ffe07a", B = "#7c4a26", K = "#3e2412", R = "#b8322a", T = "M7 2M22 5";
        const row = (x0, x1, y, w, h) => { let d = ""; for (let x = x0; x + w <= x1 + 0.01; x += w) d += `M${r2(x)} ${y}Q${r2(x + w * 0.1)} ${r2(y + h)} ${r2(x + w * 0.62)} ${r2(y + h)}Q${r2(x + w)} ${r2(y + h * 0.7)} ${r2(x + w)} ${y}`; return d; };
        const plume = (x, y, a, b) => `M${x} ${y}Q${r2(x + a * 0.2 - b * 0.35)} ${r2(y + b * 0.6)} ${r2(x + a)} ${r2(y + b)}Q${r2(x + a * 0.75)} ${r2(y + b * 0.35)} ${r2(x + 1.7)} ${r2(y + 0.4)}Z`;
        return { name: "Choco-Bobtail", tags: ["common"], fur: F, shade: D, stripes: false, legs: [D, F], paw: "#d8762a", nose: "#c8602a", tail: { k: "stub", w: 2.4 },
        body: [{ f: D, s: "#8a5e0c", w: 0.35, low: true, d: "M25 8Q28.6 7.6 32.4 9.4Q29.6 11 25.2 10Z" }, { f: F, s: D, w: 0.35, low: true, d: "M25 8Q28.4 4.4 34 5.2Q31.4 8.4 25.2 9.6Z" }, { f: F, s: D, w: 0.35, low: true, d: "M25 8Q26.6 2.4 32.2 0.6Q31.4 5.6 26 9Z" }, { f: L, s: D, w: 0.35, low: true, d: "M25 8Q23.8 2.6 27.6 -1.4Q29.2 3.6 26.4 8.6Z" },
            { s: D, w: 0.5, uv: true, d: row(0.4, 8, 1, 2.4, 1.7) + row(1.4, 8, 4, 2.4, 1.7) + row(0.4, 8, 7, 2.4, 1.7) + row(15.4, 21, 1.6, 2.6, 1.8) + row(14.4, 21, 4.8, 2.6, 1.8) + row(15.4, 21, 7.8, 2.6, 1.6) },
            { f: F, s: D, w: 0.4, uv: true, low: true, d: "M-0.4 5Q1 9 0.6 12.4Q2 11.4 2.4 10Q3.2 12.4 3 14Q4.6 12.4 4.8 10.4Q6 12 6.2 13.2Q7.4 11.6 7 9.4Q4 8 -0.4 5Z" },
            { f: R, s: "#6e1812", w: 0.35, uv: true, d: "M7.6 -0.9H10H15.2V2.5V5L14.8 6.6H8L7.6 5V2.5Z" }, { s: "#f2c85a", w: 0.45, uv: true, d: "M8.4 5.7H14.4" }, { f: B, s: K, w: 0.35, uv: true, d: band(10.6, 1.5) },
            { f: B, s: K, w: 0.4, d: "M10.36 5.16Q10.04 2.76 11.16 2.44Q12.92 3.72 15.64 2.92Q17.72 1.48 18.36 2.44Q18.68 4.04 18.04 5.8Q16.44 7.56 14.04 7.4Q11.16 7.24 10.36 5.16Z" + T }, { s: "#b27a48", w: 0.6, d: "M11.32 4.2Q13.72 5.16 17.08 3.56" + T }, { f: "#d5dae0", s: K, w: 0.3, d: ell(13.6, 10, 1.1, 1.2) + T }, { s: K, w: 0.5, d: "M13.6 7.6V8.8" + T },
            { s: K, w: 0.6, uv: true, d: "M0.4 4.6Q4 1.6 8.4 1.4" }],
        leg: [{ hind: true, up: true, uv: true, s: D, w: 0.45, d: row(14, 21, 5.4, 2.4, 1.6) }, { f: "#d8762a", d: "M5.6 -5.5H10V5.5H5.6Z" }, { s: "#8e4412", w: 0.4, d: "M5.6 -5V5M7.8 -4V4" }],
        behind: [{ f: F, s: D, w: 0.4, d: plume(5.6, 2.2, -4.4, -6) + plume(5.8, 1.8, 0.6, -8) + plume(6.4, 2.2, 5.4, -5.6) }],
        top: [{ f: L, s: D, w: 0.35, d: "M5.4 3.2Q5 1.4 6.4 0.4Q6.6 1.6 7.6 1.2Q8 2.4 7.4 3.2Q6.4 2.6 5.4 3.2Z" }] }; },
    // an armoured machine: a skirt of bronze panels with two rows of three large studs, a grille of slats round the neck, two lamps on the dome and one blue
    // lens held out ahead on a stalk (b13-studs/w6: few studs, each with its own shadow; w2: the brass's broad soft light)
    "clove-loaf": () => { const B = "#b8853a", L = "#e6bf74", D = "#7e5620", E = "#3a2610", K = "#2a2622", S = "#d8a04a";
        const at = [[12.8, 9.4], [17, 9.2], [21.2, 9.7], [12.8, 15.3], [17, 15.2], [21.2, 15.4]]; // round and all one size: no uv
        return { name: "Daleclaw", tags: ["common"], fur: "#a98a5e", shade: "#806440", stripes: false, legs: ["#7e5620", "#b8853a"], paw: "#3a2e20", sleeves: true, iris: "#8fd8ff", rimDark: "#c8a468", tail: { ring: "#6a5030" },
        body: [{ f: B, s: E, w: 0.45, uv: true, low: true, d: "M5 -1H8H13H19.4L20.4 5L21.4 10L22.6 24H17L14.5 22L12 20L6.6 15.8L4.5 11.4L4.4 10L4.6 5Z" },
            { s: E, w: 0.45, uv: true, low: true, d: "M9.6 -0.6L9.4 5V17.4M14 -0.6L14.2 5L14.4 23.4" }, { s: L, w: 0.7, uv: true, d: "M5.8 0.4H19" },
            { f: E, o: 0.5, d: at.map(([x, y]) => ell(x + 0.4, y + 0.5, 1.6, 1.6)).join("") }, { f: S, s: E, w: 0.3, d: at.map(([x, y]) => ell(x, y, 1.5, 1.5)).join("") }, { f: "#fff0c4", d: at.map(([x, y]) => ell(x - 0.45, y - 0.5, 0.45, 0.45)).join("") },
            { f: K, s: E, w: 0.4, uv: true, d: "M-0.8 -1.2H5.2L5 2.5L4.6 5V7.5V10.2H-0.8Z" }, { s: L, w: 0.65, uv: true, d: "M0.6 -0.9V2.5V5V9.8M2.2 -0.9V2.5V5V9.9M3.8 -0.9L3.7 2.5L3.6 5V10" }],
        leg: [{ up: true, uv: true, hind: true, f: B, d: "M-3 -4H24V11H-3Z" }, { up: true, hind: false, f: B, d: "M-1 -5.5H11V5.5H-1Z" }, { f: B, d: "M-2 -5.5H7V5.5H-2Z" }, { f: K, d: "M6.6 -5.5H10V5.5H6.6Z" }],
        behind: [{ f: B, s: E, w: 0.35, d: "M3.2 4.4Q3 -0.6 6.5 -0.8Q10 -0.6 9.8 4.4Z" }],
        top: [{ f: B, s: E, w: 0.35, d: "M3.4 4.2Q3.8 1 6.5 0.9Q9.2 1 9.6 4.2Q6.5 3.2 3.4 4.2Z" }, { s: E, w: 1.5, d: "M6.2 2.2L1.6 -0.1" }, { s: L, w: 0.8, d: "M6.2 2.2L1.8 0" }, { s: "#9fd8f4", w: 0.6, d: "M4 -0.3L3.2 2" }, { f: K, s: E, w: 0.35, d: ell(1, -0.5, 1.7, 1.9) }, { f: "#7cd0ff", d: ell(0.8, -0.5, 1.05, 1.25) }, { f: "#ffffff", d: ell(0.5, -1, 0.35, 0.4) },
            { f: D, s: E, w: 0.3, d: "M3.7 0.6H5.3V-0.8H3.7ZM9 1.2H10.8V-0.4H9Z" }, { f: "#fff2b8", s: E, w: 0.3, d: "M3.6 -0.8V-2.8Q4.5 -4 5.4 -2.8V-0.8ZM8.9 -0.4V-2.4Q9.9 -3.6 10.9 -2.4V-0.4Z" }] }; },
    // a hunter for hire: pale grey cloth under small green plates, a red-brown edge on each, chips of bare metal at the edges; a pack with two nozzles, a
    // short sand-coloured cape over one shoulder; the helmet pushed up (b13-plates/w1: each plate lies over the next at the shoulder)
    "clove-scone": () => { const T = "M7 2M22 5", C = "#c6c8c4", D = "#989b98", G = "#6f9a68", H = "#4a6e48", E = "#2c3a2a", R = "#a84a30", M = "#e2e6e2", Y = "#d8a83a";
        return { name: "Boba Purrfett", tags: ["common"], fur: "#c09468", shade: "#96704a", stripes: false, legs: [D, C], paw: "#7c5a3c", sleeves: true, rimDark: "#b8c0b4",
        body: [{ f: C, uv: true, d: "M-0.6 -0.9H5H10H15H21V10.6H-0.6Z" }, { s: D, w: 0.45, uv: true, d: "M7.2 5L8.4 8.4M12.4 6L12 9.8M16.8 2L18 6" }, { f: "#8a5a34", s: "#4a2e18", w: 0.35, uv: true, d: band(13.2, 1.7) }, { f: Y, s: "#4a2e18", w: 0.3, uv: true, d: "M13.2 5.4H14.9V7.4H13.2Z" },
            { f: G, s: E, w: 0.4, uv: true, d: "M1 2.6L5.6 2.2L6.2 6.8L2.4 8.4L0.6 6.2Z" }, { f: G, s: E, w: 0.4, uv: true, d: "M7.4 3.6L11.4 3.4L11.6 7.2L8 7.8Z" }, { f: G, s: E, w: 0.4, uv: true, d: "M16 1.8L20 2.2L19.6 6.6L16.4 6.2Z" }, { s: R, w: 0.6, uv: true, d: "M1.4 3.4L5 3.1M7.9 4.4L11 4.2M16.6 2.7L19.4 3" },
            { f: M, uv: true, d: "M5.4 6L6.1 6.8L4.6 7.3ZM11.5 6.4L11.6 7.2L10.6 7.3ZM19.7 5.6L19.6 6.6L18.8 6.4Z" },
            { f: "#c8b48a", s: "#7a6844", w: 0.35, uv: true, low: true, d: "M-0.4 -0.9H4.6Q5.4 4 6.4 9.6L5.2 12.6L4.4 11L3 13.4L2 11.4L0.6 12.2Q-0.6 6 -0.4 -0.9Z" }, { s: "#9a865c", w: 0.4, uv: true, low: true, d: "M1.6 0Q2.4 5 2 10.8M3.4 0Q4.4 5 4.6 10.4" },
            { f: H, s: E, w: 0.4, d: "M11.4 3.4V-4Q11.4 -5.6 12.8 -5.6Q14.2 -5.6 14.2 -4V3.4ZM16.8 3.4V-4Q16.8 -5.6 18.2 -5.6Q19.6 -5.6 19.6 -4V3.4Z" + T }, { f: G, s: E, w: 0.4, d: "M13.4 4V-3.4H17.6V4Z" + T }, { f: R, s: E, w: 0.35, d: "M14 -3.4L15.5 -8L17 -3.4Z" + T }, { f: Y, d: "M13.7 -0.6H17.3V0.8H13.7Z" + T }, { f: "#5c625c", s: E, w: 0.35, d: "M11 3.4H14.6L15 5.4H10.6ZM16.4 3.4H20L20.4 5.4H16Z" + T }, { s: "#a8c8a0", w: 0.5, d: "M12.2 -4V2M17.6 -4V2" + T }],
        leg: [{ up: true, uv: true, hind: true, f: C, d: "M-3 -4H24V10.8H-3Z" }, { up: true, hind: false, f: C, d: "M0 -5.5H11V5.5H0Z" }, { up: true, hind: false, f: Y, s: E, w: 0.4, d: "M0.4 -3.6Q3.6 -4.8 6 -2.6L6.2 2.4Q3.4 4.4 0.4 3.2Z" }, { hind: false, f: C, d: "M-1 -5.5H8V5.5H-1Z" }, { f: G, s: E, w: 0.35, d: "M3.4 -3.6H7.6V3.6H3.4Z" }, { s: R, w: 0.5, d: "M4.4 -3V3" }],
        behind: [{ f: G, s: E, w: 0.4, d: "M2.6 4.6Q1.8 -3 6.5 -3.2Q11.2 -3 10.4 4.6Z" }],
        top: [{ f: G, s: E, w: 0.4, d: "M2.8 4.4Q3 -2 6.5 -2.2Q10 -2 10.2 4.4Q8.4 3.6 6.5 3.6Q4.6 3.6 2.8 4.4Z" }, { f: R, d: "M3.4 -0.4Q6.5 -1.4 9.6 -0.4L9.8 1.7L7.5 1.4V3.7H5.5V1.4L3.2 1.7Z" }, { f: "#1e241e", s: E, w: 0.25, d: "M3.9 0.1Q6.5 -0.8 9.1 0.1L9.2 1.1L7 0.8V3.6H6V0.8L3.8 1.1Z" }, { f: M, d: "M8.6 -1.5L9.4 -0.9L8.7 -0.7Z" }, { s: E, w: 0.5, d: "M10.6 2.6V-3.8" }, { f: Y, d: ell(10.6, -4, 0.6, 0.6) }] }; },
    // someone's costume of a green riding dinosaur: a suit with a pale quilted belly and a zip, three soft felt plates, a red saddle with a white rim,
    // orange boots; the hood lies back, the cat's own face is free (b13-saddle/w3: a high front and back, the seat between them, a strap below)
    "clove-tart": () => { const G = "#58b04a", D = "#36782e", L = "#8ed67e", W = "#f6f2e4", R = "#d8362a", E = "#234a1e", O = "#e08030", T = "M7 2M22 5";
        return { name: "Meowshi", tags: ["common"], fur: "#e8a860", shade: "#c07e3c", stripes: false, legs: [D, G], paw: O, sleeves: true, tail: { c: G, w: 4.6 },
        body: [{ f: G, uv: true, d: "M-0.6 -0.9H5H10H15H21V10.6H-0.6Z" }, { f: W, uv: true, d: "M-0.6 6.2Q3 7.6 7 7.4H13Q17 7.4 19 8.6V10.6H-0.6Z" }, { s: "#d2ccb2", w: 0.4, uv: true, d: "M3.4 7.4V10.4M7 7.4V10.4M10.6 7.4V10.4M14.2 7.6V10.4" }, { s: E, w: 0.35, uv: true, d: "M-0.4 6.2Q3 7.6 7 7.4H13Q17 7.4 19 8.6" },
            { f: O, s: "#8a3e12", w: 0.4, d: "M19.6 4.6Q19.4 0 22 -1.4Q24.4 1 24 5.6ZM23.6 5.6Q24.4 2 27 1.6Q28 4.6 26.4 7.6Z" + T }, { s: L, w: 0.6, uv: true, d: "M1 0.4H6.4" },
            { f: W, s: E, w: 0.4, d: "M8 5.4Q7.4 -0.2 9.8 -1.2Q11.4 -1.2 12 0.4Q14 1.6 16 0.4Q17 -1.8 18.8 -1.2Q20.4 0.6 19.6 5.4Q18.6 8 13.8 8.2Q9 8 8 5.4Z" + T }, { f: R, s: "#6e120c", w: 0.35, d: "M9.2 5Q8.8 0.6 10.2 -0.1Q11 0 11.4 1.3Q14 3 16.8 1.3Q17.6 -0.4 18.4 0Q19.2 1.4 18.5 5Q17.4 6.8 13.8 7Q10.2 6.8 9.2 5Z" + T }, { s: "#ff9a8a", w: 0.6, d: "M10.6 3Q13.8 4.8 17.4 3" + T },
            { s: "#6e4a2a", w: 0.8, uv: true, d: "M11.4 5.4V7.5V10.2" }],
        leg: [{ up: true, uv: true, hind: true, f: G, d: "M-3 -4H24V10.8H-3Z" }, { up: true, hind: false, f: G, d: "M0 -5.5H11V5.5H0Z" }, { f: G, d: "M-1 -5.5H7V5.5H-1Z" }, { f: O, d: "M5.6 -5.5H10V5.5H5.6Z" }, { f: "#ffb870", s: "#8a3e12", w: 0.35, d: "M4.8 -5.6H6.6V5.6H4.8Z" }],
        behind: [{ f: D, s: E, w: 0.4, d: "M0.8 11Q-0.6 4.6 3 2.4Q6.5 0.6 10 2.4Q13.6 4.6 12.2 11L10.8 13H2.2Z" }, { f: O, s: "#8a3e12", w: 0.35, d: "M4.8 2.2Q5 -0.8 6.6 -1.2Q8.2 -0.8 8.4 2.2Z" }],
        top: [{ f: G, s: E, w: 0.35, d: "M1.6 10.4Q3.6 12 6.5 12.2Q9.4 12 11.4 10.4L12 12Q9.8 13.8 6.5 14Q3.2 13.8 1 12Z" }, { f: "#e8e4d4", s: E, w: 0.25, d: "M6 12.2H7V14H6Z" }] }; },
    // a princess: a rose satin gown, soft folds fanning from the waist, a pale lace at the foot, puffed sleeves, a blue brooch at the neck, long white
    // gloves, a small gold crown between two ears in sight (b13-gown/w4: satin folds, broad light beside deep fold; w2: bell skirt, puffed sleeves)
    "clove-roll": () => { const P = "#f49ab8", D = "#d4668e", L = "#ffd2e0", E = "#8a2e52", W = "#fff6f8", G = "#f2c038", K = "#8a5a10";
        return { name: "Purrincess Peach", tags: ["common"], fur: "#f4dcae", shade: "#d8b67c", stripes: false, iris: "#5aa8e8", legs: [D, P], paw: W, sleeves: true, tail: { w: 4.6 },
        body: [{ f: W, s: "#c88aa2", w: 0.35, uv: true, low: true, d: "M7.4 13H12H17H22L23.4 24H18H13L8.4 16Z" }, { f: P, s: E, w: 0.4, uv: true, low: true, d: "M6 -1H10H15H20.6Q21.8 5 22.8 14.6" + [0, 1, 2, 3, 4, 5, 6].map(i => `Q${r2(21.7 - i * 2.3)} 18.4 ${r2(20.5 - i * 2.3)} 14.8`).join("") + "Q6.2 8 6 -1Z" },
            { f: D, o: 0.75, uv: true, low: true, d: "M7.6 2Q9 8 9 15.4L11 15.6Q9.8 8 7.6 2ZM8 1.4Q12 7 13.2 15.6L15.4 15.6Q13.4 7 8 1.4ZM8.6 0.9Q15.4 5 17.6 15.6L19.8 15.4Q17 5 8.6 0.9Z" },
            { f: P, uv: true, d: "M-0.6 -0.9H6.6V2.5V5V7.5V10.4H-0.6Z" }, { s: E, w: 0.4, uv: true, d: "M-0.4 -0.6H6.4" }, { s: D, w: 1.1, uv: true, d: "M6.6 -0.7V2.5V5V7.5V9.8" }, { f: W, s: "#d8a4b8", w: 0.3, uv: true, d: "M-0.8 -1H1.2L1.8 2.5L1.4 5L1.8 7.5L1 10H-0.8Z" }, { f: L, s: E, w: 0.4, uv: true, low: true, d: oval(4, 8, 2.9, 3.4) }, { s: D, w: 0.5, uv: true, low: true, d: "M3 5.4Q3.6 6.4 3.4 7.4M5 5.4Q5 6.4 4.6 7.4" }],
        leg: [{ up: true, uv: true, hind: true, f: P, d: "M-3 -4H24V11H-3Z" }, { up: true, hind: false, f: W, d: "M3 -5.5H11V5.5H3Z" }, { hind: false, f: W, d: "M-1 -5.5H10V5.5H-1Z" }, { hind: false, s: "#d8a4b8", w: 0.4, d: "M2.6 -5V5" }],
        top: [{ f: G, s: K, w: 0.35, d: "M4.9 3.2L4.5 0.1L5.7 1.4L6.5 -0.8L7.3 1.4L8.5 0.1L8.1 3.2Q6.5 2.7 4.9 3.2Z" }, { f: "#e0384a", d: ell(6.5, 1.9, 0.5, 0.55) },
            { f: G, s: K, w: 0.3, d: ell(6.5, 13, 1.5, 1.3) }, { f: "#4aa0e0", d: ell(6.5, 13, 0.95, 0.8) }, { f: "#d8f0ff", d: ell(6.2, 12.7, 0.3, 0.3) }] }; },
    // batch fourteen: more second cats of looks that are built, drawings only
    // a sandworm's costume: a sleeve of narrow even rings from the neck to the tail, on the legs too; the hood its round open mouth, small blunt teeth all
    // round the cat's own face, the ears through the rim (b14-rings/w3: rings narrow and even, the light runs along the top across them all)
    "clove-bun": () => { const F = "#d2a568", D = "#9c7240", L = "#f0d29c", E = "#5e4020", R = "#7a3a2c", W = "#f8efd8";
        const ring = (x, y, r, n, a, f) => { let d = ""; for (let i = 0; i < n; i++) d += f(x, y, r, 2 * Math.PI * i / n + a); return d; };
        const at = (x, y, r, a) => `${r2(x + r * Math.cos(a))} ${r2(y + r * Math.sin(a))}`, rings = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19];
        return { name: "Shai-Meowlud", tags: ["common"], fur: "#c9986a", shade: "#a07448", stripes: false, legs: [D, F], paw: "#8a6236", sleeves: true, tail: { c: F, ring: D, w: 4.4 },
        body: [{ f: F, uv: true, d: "M-0.6 -0.9H5H10H15H21V10.6H-0.6Z" }, { f: L, o: 0.75, uv: true, d: "M-0.6 0.4H5H10H15H20.6V2.7H15H10H5H-0.6Z" }, { f: D, o: 0.55, uv: true, d: "M-0.6 8H5H10H15H20.6V10.6H15H10H5H-0.6Z" },
            { s: E, w: 0.55, uv: true, d: rings.map(x => `M${x} -0.8Q${r2(x + 0.9)} 5 ${x} 10.4`).join("") }, { s: L, w: 0.35, uv: true, d: rings.map(x => `M${r2(x + 0.6)} -0.5Q${r2(x + 1.5)} 4 ${r2(x + 1.3)} 6`).join("") }],
        leg: [{ up: true, uv: true, hind: true, f: F, d: "M-3 -4H24V10.8H-3Z" }, { up: true, uv: true, hind: true, s: E, w: 0.5, d: "M13 1Q14 5 13 10M15.6 0.6Q16.8 5 15.8 10.4M18.4 0.8Q19.4 5 18.4 10" }, { up: true, hind: false, f: F, d: "M-1 -5.5H11V5.5H-1Z" }, { f: F, d: "M-2 -5.5H8.4V5.5H-2Z" }, { s: E, w: 0.5, d: "M1 -5V5M3.4 -5V5M5.8 -5V5M8.2 -5V5" }],
        behind: [{ f: F, s: E, w: 0.4, d: ell(6.5, 6.2, 8.3, 8) }, { s: L, w: 0.6, d: "M-0.6 2.6Q1.6 -1.2 6.5 -1.5Q11.4 -1.2 13.6 2.6" }, { f: R, s: E, w: 0.35, d: ell(6.5, 6.3, 7.4, 7.2) }, { f: "#4a1e1a", d: ell(6.5, 6.4, 6.5, 6.4) },
            { f: W, s: "#a08a60", w: 0.2, d: ring(6.5, 6.3, 7.2, 26, 0.12, (x, y, r, a) => `M${at(x, y, r, a - 0.1)}L${at(x, y, r - 1.25, a - 0.05)}L${at(x, y, r - 1.25, a + 0.05)}L${at(x, y, r, a + 0.1)}Z`) }] }; },
    // a glossy green ghost: a suit of thick slime in round bulges, each with its own small light, a heavy lower edge that hangs in drops; stubby arms, a plate
    // heaped with sausages and a bun on its back (b14-slime/w6: one round light high on each bulge, dark where two meet; w2: the edge thick and rounded)
    "clove-latte": () => { const G = "#86cc3e", D = "#4e8c22", L = "#d6f590", E = "#2c5212", B = "#b8542c", K = "#5a2410";
        return { name: "Slimeow", tags: ["common"], fur: G, shade: D, stripes: false, legs: [D, G], paw: G, nose: "#3c6e1a", iris: "#f2d24a", tail: { k: "stub", w: 3.4 },
        body: [{ f: G, s: E, w: 0.4, uv: true, low: true, d: "M3 6H20.6Q21.4 8 21.2 11Q20.8 13.4 19.6 13.2Q18.6 13 18.4 11.8Q17.4 12.6 17 15Q16.2 16.8 15.2 15.2Q14.8 12.8 13.8 12.2Q12.6 12 12.2 13.4Q11.4 14.6 10.6 13.2Q10.2 11.8 9.2 12.2Q8.6 14 7.8 14.8Q6.6 15.2 6.4 13Q6 11.4 4.8 11.4Q3 10 3 6Z" }, { f: G, uv: true, d: "M2.4 3H20.8V8.4H2.4Z" },
            { s: "#69ac30", w: 1.3, uv: true, d: "M7.4 2.6Q8.6 5 7.6 7.4M13.6 2.4Q14.9 5 13.9 7.8" }, { s: D, o: 0.6, w: 0.8, uv: true, low: true, d: "M4 9.4Q6 11.4 8.4 9.6M10.4 10.2Q12.4 11.4 14.4 10M16 10.8Q18 11.8 19.8 10" },
            { f: L, uv: true, d: oval(4.2, 2.4, 1.5, 0.9) + oval(10.4, 2, 1.7, 0.9) + oval(17, 2.3, 1.6, 0.9) + oval(4.6, 7.8, 0.8, 0.6) + oval(10, 8.2, 0.8, 0.5) + oval(16.6, 7.9, 0.9, 0.6) }, { f: "#ffffff", uv: true, d: oval(3.8, 2.2, 0.5, 0.35) + oval(9.8, 1.8, 0.55, 0.35) + oval(16.4, 2.1, 0.5, 0.35) },
            { f: B, s: K, w: 0.35, low: true, d: "M14.4 6.2M10.2 3.8 Q9 2.4 10.2 1.3 Q11.4 0.6 12.6 1.6 L16.4 3.8 Z" }, { f: "#d8a050", s: "#7a4c1a", w: 0.35, low: true, d: "M14.4 6.2M12.8 3.8 Q12 0.4 15 -0.2 Q18.4 0 18.2 3.8 Z" }, { s: "#fbe6b4", w: 0.5, low: true, d: "M14.4 6.2M13.8 1.6 Q14.4 0.6 15.6 0.6" }, { f: B, s: K, w: 0.35, low: true, d: "M14.4 6.2M11.6 4 Q10.8 2.7 12 2.1 L17.6 1.3 Q19.2 1.5 19 2.8 Q18.6 3.8 17.4 3.9 Z" }, { s: "#f0a070", w: 0.45, low: true, d: "M14.4 6.2M12.6 2.8 L17.6 2.1" },
            { f: "#f4f4ee", s: "#6e7470", w: 0.4, low: true, d: "M14.4 6.2M8.4 3.8 H20.4 Q19.4 6.2 16.4 6.4 H12.4 Q9.4 6.2 8.4 3.8 Z" }, { s: "#a8b4b0", w: 0.45, low: true, d: "M14.4 6.2M10.6 5.3 H18.2" }],
        leg: [{ s: D, w: 0.6, hind: false, d: "M4.4 -4Q5.6 0 4.4 4" }, { f: L, hind: false, d: ell(2.4, -1.6, 1.1, 0.6) }],
        head: [{ f: L, d: ell(3.6, 4, 1.5, 0.8) + ell(9.4, 3.7, 1, 0.55) }, { f: "#ffffff", d: ell(3.2, 3.8, 0.5, 0.35) }] }; },
    // the gamekeeper: a very long shaggy coat, its hair in long strands of three browns, a clear hem and a collar, two big pockets; a wild dark mane and beard;
    // a folded pink umbrella slung on the back (b14-coat/w6: strands run down in broad light and dark lanes, the hem is even, the collar paler)
    "clove-swirl": () => { const C = "#7c4e2a", D = "#4c2c14", L = "#b07a44", K = "#2a180c", H = "#3a2a20", P = "#f08ab4", Q = "#a83e70";
        const hair = (x0, x1, y, h, w, s) => { let d = ""; for (let x = x0, i = 0; x <= x1; x += w, i++) d += `M${r2(x)} ${r2(y + (i % 3) * 0.6)}Q${r2(x + s)} ${r2(y + h * 0.5)} ${r2(x + s * 0.4)} ${r2(y + h - (i % 2) * 0.7)}`; return d; };
        const tufts = (n, r0, r1, a0, a1) => { const p = (r, a) => `${r2(6.5 + r * Math.cos(a))} ${r2(7 + r * Math.sin(a))}`, st = (a1 - a0) / n; let d = "M" + p(r0, a0); for (let i = 0; i < n; i++) { const a = a0 + st * i, l = i < n / 2, r = r1 + [0, 1.1, 0.4, 1.5][i % 4], e = l ? a - st * 0.25 : a + st * 1.25; d += l ? `Q${p(r * 0.93, a - st * 0.05)} ${p(r, e)}Q${p(r, a + st * 0.6)} ${p(r0, a + st)}` : `Q${p(r, a + st * 0.4)} ${p(r, e)}Q${p(r * 0.93, a + st * 1.05)} ${p(r0, a + st)}`; } return d + "Z"; };
        return { name: "Hagrrrid", tags: ["common"], fur: "#c49a74", shade: "#9a7450", stripes: false, legs: ["#3a2618", C], paw: "#2e2018", sleeves: true, tail: { c: H, w: 5 },
        body: [{ f: C, s: K, w: 0.4, uv: true, low: true, d: "M-0.6 -1H5H10H15H20.6Q21.8 6 22.4 17L21.4 19L20.2 17.4L19 19.4L17.6 17.6L16.2 19.2L14.8 17.4L13.4 19L12 17.2L10.8 18.4L9.6 16.4L8.2 17L7 14.8L5.4 14.6L4.6 12.6L2.4 12.4Q-0.4 10 -0.6 5Z" },
            { s: D, w: 0.8, uv: true, low: true, d: hair(1.6, 20, 1, 6, 2.6, 0.7) + hair(8, 20.6, 8.4, 6.6, 2.5, 0.8) }, { s: L, w: 0.6, uv: true, low: true, d: hair(2.8, 20, 0.4, 5.4, 2.6, 0.7) + hair(9.2, 20.4, 7.6, 6.4, 2.5, 0.8) },
            { f: D, s: K, w: 0.4, uv: true, low: true, d: "M14.4 8.6H18.8V13Q16.6 14 14.4 13Z" }, { s: L, w: 0.6, uv: true, low: true, d: "M14.2 8.7H19" }, { f: L, s: K, w: 0.35, uv: true, d: "M-0.8 -1.1H2.8L3.8 1.4L3 3.4L3.8 5.6L2.6 7.8L2.8 10.2H-0.8Z" }, { s: C, w: 0.5, uv: true, d: "M0.8 0Q1.8 2 1 4.6M1 5.6Q2 7.6 1.2 9.6M2.4 0.6L2.2 3" },
            { s: "#6a4a2a", w: 0.9, low: true, d: "M10 7.5M20.6 -2.6 Q22.6 -3.8 22.2 -1" }, { f: P, s: Q, w: 0.35, low: true, d: "M10 7.5M9 5 L18.8 -2.8 L21.2 0 L10.4 5.8 Z" }, { s: Q, w: 0.4, low: true, d: "M10 7.5M9.4 5.3 L20.2 -1.6 M9.2 5.1 L19.4 -2.3" }, { s: "#ffd0e2", w: 0.5, low: true, d: "M10 7.5M12 3.2 L17.8 -1.3" }, { s: "#d8d8dc", w: 0.7, low: true, d: "M10 7.5M7.4 6.3 L9.4 5.3" }, { s: D, w: 0.9, low: true, d: "M10 7.5M14.6 0 L16.4 3" }],
        leg: [{ up: true, hind: false, f: C, d: "M-1 -5.5H11V5.5H-1Z" }, { hind: false, f: C, s: K, w: 0.35, d: "M-1 -5.6H7L6.4 -3.6L7.4 -1.8L6.4 0L7.4 1.8L6.4 3.6L7 5.6H-1Z" }, { hind: false, s: L, w: 0.6, d: "M0.4 -3L4.6 -2.6M0.8 0.6L5 0.8M0.6 3.2L4.6 3" }],
        behind: [{ f: H, s: "#7a6250", w: 0.4, d: tufts(12, 7, 8.1, Math.PI * 0.8, Math.PI * 2.2) }, { s: "#6e5442", w: 0.45, d: "M0.6 1.6Q-0.6 4 -0.7 6.6M3.4 -0.5Q1.8 0.2 0.9 1.2M12.4 1.6Q13.6 4 13.7 6.6M9.6 -0.5Q11.2 0.2 12.1 1.2" }],
        top: [{ f: H, s: "#7a6250", w: 0.4, d: "M0.6 8.4L2.4 10.5L4.4 10.9L6.5 11.5L8.6 10.9L10.6 10.5L12.4 8.4L12.8 10.7L11.8 11.3L12 11.94L10.4 11.8L10 13.3L8.4 12.62L7.2 14.11L6 12.75L4.4 13.43L3.6 11.94L1.8 12.34L1.8 11.7L0.2 11.3Z" }, { s: "#6e5442", w: 0.4, d: "M3 11.35L3.6 12.21M6.4 12.07L6.6 13.36M9.8 11.42L9.4 12.5" }] }; },
    // the ice cream seller at the mall: a slim navy sailor's tunic, a square collar with two white lines, white lines at the cuffs, a red neckerchief, a white
    // cap with its brim turned up; a steel scoop with a ball of pink ice in it (b14-sailor/w2: collar flat on the back, three lines at the cuff; brim upright all round)
    "clove-crumble": () => { const N = "#2c4a86", D = "#1a2e5a", W = "#f8f8f4", E = "#141f3e", R = "#d83a34", M = "#c4ccd4", K = "#4a525c", T = "M7 2M22 5";
        return { name: "Scoops Ameow", tags: ["common"], fur: "#d8a878", shade: "#a87848", stripes: false, legs: ["#a87848", "#d8a878"], paw: W, tail: { ring: "#a87848" },
        body: [{ f: N, s: E, w: 0.4, uv: true, d: "M-0.6 -0.9H5H10H15.6L16 2.5V5V7.5L15.6 10.6H-0.6Z" }, { s: W, w: 0.6, uv: true, d: "M14.8 -0.8L15.1 2.5V5V7.5L14.8 10.4" }, { s: D, w: 0.45, uv: true, d: "M10.4 6Q11.4 8 11 10M7.8 7.4L8.4 10" },
            { f: N, s: E, w: 0.4, uv: true, d: "M-0.6 -0.9H8.2L8.6 2.5L8.4 5.4H4.4L1.6 8.6H-0.6Z" }, { s: W, w: 0.5, uv: true, d: "M7.4 -0.8L7.8 2.5L7.6 4.6H4L1 7.8M6.3 -0.8L6.6 2.5L6.5 3.6H3.5L0.6 6.7" },
            { s: K, w: 1.7, d: "M20.4 3.8L16 -2" + T }, { s: M, w: 0.9, d: "M20.4 3.8L16 -2" + T }, { f: R, s: "#6e1812", w: 0.35, d: "M18.2 2L19.8 0.8L22 3.8L20.6 5Z" + T }, { f: "#f6a6c0", s: "#a84a6e", w: 0.35, d: ell(13.8, -4.2, 3.1, 2.9) + T }, { f: "#ffe0ea", d: ell(12.8, -5.4, 0.9, 0.6) + T }, { f: M, s: K, w: 0.4, d: "M10.7 -4Q11.6 -0.6 14.2 -0.8Q16.8 -1.2 17 -4.4Q14 -2.8 10.7 -4Z" + T }, { s: "#ffffff", w: 0.45, d: "M12 -2.4Q13 -1.6 14.4 -1.7" + T }],
        leg: [{ up: true, hind: false, f: N, d: "M-1 -5.5H11V5.5H-1Z" }, { hind: false, f: N, s: E, w: 0.35, d: "M-1 -5.6H4.4V5.6H-1Z" }, { hind: false, s: W, w: 0.5, d: "M1.8 -5V5M3.2 -5V5" }],
        top: [{ f: W, s: "#8a94a4", w: 0.35, d: "M3.6 1.8Q3.8 -1.8 6.5 -1.9Q9.2 -1.8 9.4 1.8Z" }, { f: W, s: "#8a94a4", w: 0.35, d: "M2.7 3.4L2.4 0.5Q6.5 1.8 10.6 0.5L10.3 3.4Q6.5 4.5 2.7 3.4Z" }, { s: "#c8d0dc", w: 0.35, d: "M3 2.8Q6.5 3.9 10 2.8" },
            { f: R, s: "#6e1812", w: 0.35, d: "M5.6 11.8L7.4 11.8L9.2 14.25L6.9 13.64L6.5 12.89L6.1 13.64L3.8 14.25Z" }, { f: R, s: "#6e1812", w: 0.35, d: ell(6.5, 12, 1.2, 0.8) }] }; },
    // the small old master: a hood of soft green felt with two long level ears, a short loose robe of pale sand cloth tied with a cord, a knobbly walking
    // stick (b14-robe/w5: few long folds that start at the shoulder and the cord, broad light between them)
    "clove-cookie": () => { const G = "#8fae5c", D = "#5e7a38", I = "#d8a494", E = "#33451c", C = "#e4d4b0", S = "#a8926a", K = "#5e4c2e", B = "#7a5430";
        return { name: "Master Meowda", tags: ["common"], fur: "#cfc8b4", shade: "#a49c84", stripes: false, legs: [S, C], paw: "#a49c84", sleeves: true,
        body: [{ f: C, s: K, w: 0.4, uv: true, low: true, d: "M-0.6 -1H5H10H17.4Q18.8 5 18.8 12.6Q17.4 14 15.8 13.4Q14 14.6 12 13.6Q10 14.4 8.2 13Q6.4 13.6 4.8 12Q2 12.6 0.8 10.4Q-0.6 7 -0.6 5Z" }, { s: S, w: 0.7, uv: true, low: true, d: "M3 0.6Q5.4 5 5 11M7.4 0Q8.2 3 9.8 5.8M12.6 7.4Q13.6 10 13.4 13M15.4 7.2Q17 10 17 12.8M9 7.4Q9.6 10 9.2 12.6M14.6 0Q15 3 13.6 5.6" }, { s: "#f8eed2", w: 0.8, uv: true, low: true, d: "M4.8 0.4Q6.8 4 6.8 9M14.4 7.6Q15.4 10 15.2 12.4" },
            { s: K, w: 1.5, uv: true, d: "M11.4 -0.8V2.5V5V7.5V10.2" }, { s: "#b89458", w: 0.8, uv: true, d: "M11.4 -0.8V2.5V5V7.5V10.2" }, { s: "#b89458", w: 0.8, uv: true, low: true, d: "M11.4 6.4L12.6 9.6M11.4 6.4L10.8 10" },
            { s: "#3a2412", w: 2.1, low: true, d: "M10 7.5M9.6 6.4 L12 3.2 L13.6 2.6 L16.4 -1 L18.2 -1.8 L20 -4.4" }, { s: B, w: 1.3, low: true, d: "M10 7.5M9.6 6.4 L12 3.2 L13.6 2.6 L16.4 -1 L18.2 -1.8 L20 -4.4" }, { f: B, s: "#3a2412", w: 0.4, low: true, d: "M10 7.5" + ell(12.8, 2.8, 1.2, 1) + ell(17.3, -1.4, 1.2, 1) + ell(20.2, -4.7, 1.5, 1.3) }, { s: "#b08454", w: 0.45, low: true, d: "M10 7.5M10.4 4.8 L11.8 3.1 M14.4 1.2 L16 -0.8 M19.4 -5.2 L20.4 -5.4" }],
        leg: [{ up: true, hind: false, f: C, d: "M-1 -5.5H11V5.5H-1Z" }, { hind: false, f: C, s: K, w: 0.35, d: "M-1 -5.6H5.6L6.4 5.6H-1Z" }, { hind: false, s: S, w: 0.5, d: "M0.6 -2.4L4.8 -1.4M0.8 2.4L5 2.2" }],
        behind: [{ f: G, s: E, w: 0.4, d: "M0.6 12.2Q-1.6 7 1.4 3Q3.8 -0.6 6.5 -0.6Q9.2 -0.6 11.6 3Q14.6 7 12.4 12.2Q9.4 14.2 6.5 14.2Q3.6 14.2 0.6 12.2Z" }, { f: G, s: E, w: 0.4, d: "M1.4 4Q-2.6 1.6 -8 2.4Q-5.4 7.4 0.4 8.4ZM11.6 4Q15.6 1.6 21 2.4Q18.4 7.4 12.6 8.4Z" }, { f: I, d: "M0.4 4.8Q-2.8 3.2 -6 3.4Q-3.8 6.4 -0.2 7.2ZM12.6 4.8Q15.8 3.2 19 3.4Q16.8 6.4 13.2 7.2Z" }],
        head: [{ f: G, s: E, w: 0.35, d: "M1 6.2Q1.4 1.4 6.5 1.2Q11.6 1.4 12 6.2Q10.4 3.6 6.5 3.5Q2.6 3.6 1 6.2Z" }, { s: D, w: 0.4, d: "M4.4 2.4Q6.5 1.9 8.6 2.4" }] }; },
    // the hatter: a tall bottle-green top hat that widens upwards, a wide plum band with a blank card in it, a brim curled at both sides; a big yellow bow tie
    // with dots; a rust velvet coat; a cup of tea on its back (b14-hat/w5: brim curls up at the sides and dips in front; w6: two full lobes, a small tight knot)
    "clove-fudge": () => { const G = "#2f7a52", D = "#1c4c34", L = "#6ab88a", E = "#10281c", V = "#8a3a5e", Y = "#f4c63a", C = "#b05a34", K = "#4a2010", W = "#fbf6e8", U = "#3a68a8";
        return { name: "The Mad Catter", tags: ["common"], fur: "#f0d8b8", shade: "#c8a47c", stripes: false, legs: ["#7e3c20", C], paw: "#c8a47c", sleeves: true, iris: "#58b070",
        body: [{ f: C, s: K, w: 0.4, uv: true, low: true, d: "M-0.6 -1H5H10H15H20Q21 4 21.8 13.6L18.6 14.8L15.4 9.6Q12 10.6 8 10.4H-0.6Z" }, { s: "#7e3c20", w: 0.6, uv: true, low: true, d: "M15.4 9.4Q16.8 6 16.4 1M18.8 13.4Q18.4 8 18.2 4M8 4Q9 7 8.4 10" }, { s: "#dc8c60", w: 0.8, uv: true, d: "M2.6 0.6H8.6M10.4 0.6H15.6" }, { f: V, s: K, w: 0.35, uv: true, d: "M-0.7 -1.1H2.6L4 2.5L3.4 5L4 7.6L2.4 10.3H-0.7Z" }, { f: Y, s: K, w: 0.25, uv: true, d: oval(6, 8, 0.6, 0.6) + oval(9.4, 8.2, 0.6, 0.6) },
            { f: W, s: "#6a7484", w: 0.4, low: true, d: "M14 6.2M8.4 4 H19.6 Q18.4 6.2 15.6 6.4 H12.4 Q9.6 6.2 8.4 4 Z" }, { s: W, w: 1.1, low: true, d: "M14 6.2M17.6 -0.4 Q20.4 -1 20 1 Q19.4 2.6 17 2.6" }, { s: "#6a7484", w: 0.35, low: true, d: "M14 6.2M17.8 -1 Q21.2 -1.6 20.6 1.2 Q19.8 3.2 17 3.2 M17.6 0.2 Q19.6 -0.2 19.3 0.9 Q18.8 2 17.3 2" }, { f: W, s: "#6a7484", w: 0.4, low: true, d: "M14 6.2M10 -2 H18 Q18 2.8 15.8 4.2 H12.2 Q10 2.8 10 -2 Z" }, { f: "#9a5a24", s: "#6a7484", w: 0.35, low: true, d: "M14 6.2" + ell(14, -2, 4, 0.9) }, { s: U, w: 0.7, low: true, d: "M14 6.2M10.6 0.8 Q14 2 17.4 0.8" }],
        leg: [{ up: true, hind: false, f: C, d: "M-1 -5.5H11V5.5H-1Z" }, { hind: false, f: C, s: K, w: 0.35, d: "M-1 -5.6H5.4V5.6H-1Z" }, { hind: false, f: W, s: "#a89878", w: 0.3, d: "M5.2 -5.6L7 -4.4L6.2 -2.4L7.2 -0.4L6.2 1.6L7.2 3.6L5.2 5.6Z" }],
        top: [{ f: G, s: E, w: 0.4, d: "M3.8 2.6L2.6 -7.6Q6.5 -9.4 10.4 -7.6L9.2 2.6Z" }, { f: L, o: 0.7, d: "M4.6 -6.8L5.9 -7.2L6 -1.2L5 -1.1Z" }, { f: D, d: "M8.6 -7.8L10.2 -7.4L9.2 2L8 2Z" }, { f: V, s: E, w: 0.3, d: "M3.5 -0.9Q6.5 0 9.5 -0.9L9.2 2.6H3.8Z" }, { f: W, s: "#8a7a58", w: 0.3, d: "M7.2 -3.2L9.9 -2.6L9 1.2L6.4 0.6Z" }, { f: G, s: E, w: 0.4, d: "M0.6 1.4Q1.8 2.8 4 2.2Q6.5 3 9 2.2Q11.2 2.8 12.4 1.4Q12.2 3.8 9.6 4.2Q6.5 5 3.4 4.2Q0.8 3.8 0.6 1.4Z" },
            { f: Y, s: K, w: 0.35, d: "M6.2 12.1L2 10.34Q0.4 12.1 2 14.28ZM6.8 12.1L11 10.34Q12.6 12.1 11 14.28Z" }, { f: "#c83a3a", d: ell(2.6, 11.51, 0.5, 0.5) + ell(3.1, 13.02, 0.5, 0.5) + ell(4.6, 12.1, 0.45, 0.45) + ell(10.4, 11.51, 0.5, 0.5) + ell(9.9, 13.02, 0.5, 0.5) + ell(8.4, 12.1, 0.45, 0.45) }, { f: "#e0a81e", s: K, w: 0.35, d: ell(6.5, 12.1, 0.9, 1) }] }; },
    // batch fifteen: more second characters of looks that are built, drawings only
    // the grey wizard: a tall grey felt hat, its tip folded over, on a very wide brim that droops at both ends; a long grey cloak with a pale scarf; a long
    // knotted staff whose top closes like a root, standing behind the cloak with its foot near the floor (b15-hat3/w5: the fold and the slump of the felt; b15-hat/w6: the brim's soft wave)
    "nutmeg-bun": () => { const G = "#8d949f", D = "#5c636e", L = "#bcc3cc", E = "#23272e", B = "#8a6238", K = "#33200f", T = "M8 2M22 5";
        return { name: "Catdalf the Grey", tags: ["common"], fur: "#dccdb4", shade: "#b09c7c", stripes: false, legs: [D, G], paw: "#b09c7c", sleeves: true, iris: "#6a9ad0",
        body: [{ s: K, w: 2.1, low: true, d: "M15 7.5M12.6 17L14.6 9L16.4 2.4L19 -4.4" }, { s: K, w: 1.8, low: true, d: "M15 7.5M19 -4.4Q22.2 -5.8 21.6 -8.6Q20.6 -10.8 18.4 -9.8Q17 -8.6 18.6 -7.6M19 -4.4Q16.6 -5.6 16.2 -8" }, { s: B, w: 1.3, low: true, d: "M15 7.5M12.6 17L14.6 9L16.4 2.4L19 -4.4" }, { s: B, w: 1, low: true, d: "M15 7.5M19 -4.4Q22.2 -5.8 21.6 -8.6Q20.6 -10.8 18.4 -9.8Q17 -8.6 18.6 -7.6M19 -4.4Q16.6 -5.6 16.2 -8" },
            { f: G, s: E, w: 0.4, uv: true, low: true, d: "M-0.6 -1H5H10H15H20.4Q21.4 6 22.2 14.4Q20.4 15.6 19 14Q17.4 12.6 16 12.4Q14 12 12 12.4Q9.8 13.4 8 12.8Q6 13.4 4.8 12Q2 12.4 0.6 10.4Q-0.6 7 -0.6 5Z" },
            { s: D, w: 0.9, uv: true, low: true, d: "M6.4 5.6Q7.4 9 7 11.8M11.2 4.4Q12.6 8 12.2 11.4M17.8 5.4Q19.2 9 18.8 13" }, { s: L, w: 0.7, uv: true, low: true, d: "M4.4 0.4H13.4M13 5.4Q14.2 8 13.8 11" },
            { f: "#e4e6e8", s: D, w: 0.35, uv: true, d: "M-0.8 -1.1H2.4L3.4 2.5L2.8 5L3.2 7.6L2.2 10.3H-0.8Z" }, { s: "#a4abb4", w: 0.4, uv: true, d: "M1 -0.6Q1.8 4 1 9.8M2.2 0Q2.6 4 2 8" }],
        leg: [{ up: true, hind: false, f: G, d: "M-1 -5.5H11V5.5H-1Z" }, { hind: false, f: G, d: "M-2 -5.6H6L6.8 5.6H-2Z" }, { hind: false, s: E, w: 0.5, d: "M6 -5.4L6.8 5.4" }],
        top: [{ f: G, s: E, w: 0.45, d: "M2.8 3Q3.6 -1.4 4.6 -4.6Q5.4 -7.8 7.8 -8.8Q11.6 -9.6 14.2 -5.4Q14.6 -4.2 13.8 -4Q12.4 -5.6 10.6 -5.4Q9.2 -5 9.2 -2.8Q9.4 0.4 10.4 3Z" }, { f: D, d: "M9 -5.4Q8 -2 9 2.6H10.2Q9.2 -0.4 9 -2.8Q9 -5 10.6 -5.6Q12.4 -5.8 13.7 -4.2Q13.4 -6 11.6 -6.8Q9.8 -7 9 -5.4Z" }, { s: L, w: 0.6, d: "M4.4 0.8Q5 -3.4 6.2 -6Q6.8 -7.4 8 -7.8" }, { s: D, w: 0.45, d: "M5.2 -3.2Q6.8 -2.8 7.8 -3.6M4.6 -0.8Q6.4 -0.2 8 -0.8" },
            { f: G, s: E, w: 0.45, d: "M-4 4.9Q-1 1.8 2.8 2Q6.5 2.8 10.2 2Q14 1.8 17 4.9Q13.8 4.9 10.6 4.4Q6.5 5.2 2.4 4.4Q-0.8 4.9 -4 4.9Z" }, { s: L, w: 0.5, d: "M-2 3.8Q0.2 2.6 2.8 2.7" }, { s: D, w: 0.8, d: "M2.9 1.7Q6.5 2.6 10.1 1.7" }] }; },
    // the round knight: a breastplate blown up like an onion, the back and the flanks one big ball of ridged steel, the ridges
    // rings round the body; a round ridged helmet with cheek plates, its sight pushed up; a big straight sword in its sheath on a strap (b15-armour/w3: the rolled edge, one broad light high up)
    "nutmeg-biscuit": () => { const M = "#aab2ba", D = "#68717c", L = "#e8eef2", E = "#22282f", K = "#4a3018", T = "M8 2M22 5";
        return { name: "Siegmeower", tags: ["common"], fur: "#d8a468", shade: "#a87440", stripes: false, legs: [D, M], paw: M, sleeves: true, tail: { ring: "#a87440" },
        body: [{ f: M, s: E, w: 0.5, uv: true, low: true, d: "M0.6 1Q0.8 -3.4 3 -3.6Q4.6 -3.6 5 -2.8Q5.4 -5.4 7.2 -5.4Q8.8 -5.4 9 -4.2Q9.4 -5.6 11 -5.4Q12.8 -5 12.9 -3Q13.6 -4 15 -3.2Q17.2 -2 17.4 1Q18.2 5 17 9Q16.4 12 14.8 12Q13.4 12.2 13 11.2Q12.6 14 10.8 14Q9.2 14 9 13Q8.6 14.4 7 14Q5.2 13.8 5 11.6Q4.2 12.6 2.8 11.8Q0.8 10.6 0.6 8Z" },
            { f: D, o: 0.75, uv: true, low: true, d: "M0.8 8.4Q9 11.4 17.2 8.4Q16.4 12 14.8 12Q13.4 12.2 13 11.2Q12.6 14 10.8 14Q9.2 14 9 13Q8.6 14.4 7 14Q5.2 13.8 5 11.6Q4.2 12.6 2.8 11.8Q0.8 10.6 0.8 8.4Z" },
            { s: E, w: 0.5, uv: true, low: true, d: "M5 -2.8Q3.4 4.6 5 11.6M9 -4.2V13M12.9 -3Q14.6 4.6 13 11.2" }, { f: L, uv: true, low: true, d: oval(2.9, -1.2, 0.8, 1.6) + oval(6.8, -2.4, 0.9, 2) + oval(10.8, -2.4, 0.9, 2) + oval(15, -0.8, 0.8, 1.6) }, { s: L, o: 0.8, w: 0.45, uv: true, low: true, d: "M2.4 1.6Q2.2 4 2.4 6.4M6 1Q5.6 4 5.9 7.4M10.1 1V7.4M14.8 1.6Q15.4 4 15 6.4" },
            { f: D, s: E, w: 0.35, uv: true, d: "M15.8 -0.9Q17.2 5 15.8 10.6H17.8Q19.2 5 17.8 -0.9Z" }, { f: D, s: E, w: 0.35, uv: true, d: "M-0.6 -1H1.6Q2.4 5 1.6 10.4H-0.6Z" }, { s: L, w: 0.4, uv: true, d: "M1 -0.4Q1.7 5 1 9.6M17 -0.4Q18.3 5 17 9.8" },
            { s: E, w: 1.9, uv: true, d: "M10.9 -2.8V5V9.6" }, { s: K, w: 1.1, uv: true, d: "M10.9 -2.8V5V9.6" },
            { f: K, s: E, w: 0.45, low: true, d: "M12 7.5M17.2 4.7M18.2 5.38M10.6 1.4L12.4 -0.8L24.8 8.2L25 10.4L22.8 10.2Z" }, { s: "#8a6238", w: 0.5, low: true, d: "M12 7.5M17.2 4.7M18.2 5.38M12.4 0.4L22.6 7.9" }, { f: "#c89a3c", s: E, w: 0.4, low: true, d: "M12 7.5M17.2 4.7M18.2 5.38M22.4 9.9L24 7.6L24.9 8.2L25.1 10.5L22.8 10.3Z" },
            { s: E, w: 1.7, low: true, d: "M12 7.5M17.2 4.7M18.2 5.38M9.4 2.6L13.4 -2.4" }, { s: "#c89a3c", w: 0.9, low: true, d: "M12 7.5M17.2 4.7M18.2 5.38M9.4 2.6L13.4 -2.4" }, { s: E, w: 1.7, low: true, d: "M12 7.5M17.2 4.7M18.2 5.38M11.2 -0.2L8 -2.6" }, { s: "#7a5230", w: 0.9, low: true, d: "M12 7.5M17.2 4.7M18.2 5.38M11.2 -0.2L8 -2.6" }, { f: "#c89a3c", s: E, w: 0.4, low: true, d: "M12 7.5M17.2 4.7M18.2 5.38" + ell(7.4, -3.1, 1.1, 1.1) }],
        leg: [{ up: true, hind: false, f: M, s: E, w: 0.35, d: ell(3, 0, 4.6, 4.8) }, { hind: false, f: M, s: E, w: 0.35, d: "M0.6 -4.6Q4 -6 7.6 -4.6V4.6Q4 6 0.6 4.6Z" }],
        top: [{ f: M, s: E, w: 0.45, d: "M1.6 4.2Q-2 1 0 -2.6Q2 -6 6.5 -6Q11 -6 13 -2.6Q15 1 11.4 4.2Q6.5 2.2 1.6 4.2Z" }, { s: D, w: 0.55, d: "M2.6 -1.2Q3 -4 6.2 -5.8M4.8 -1.8Q4.8 -4 6.4 -5.8M8.2 -1.8Q8.2 -4 6.6 -5.8M10.4 -1.2Q10 -4 6.8 -5.8" }, { s: L, w: 0.7, d: "M1 -1Q1.4 -3.6 3.8 -4.7" },
            { f: M, s: E, w: 0.4, d: "M-0.4 -0.6Q6.5 -3.2 13.4 -0.6Q13.8 2 11.2 4.3Q6.5 2.1 1.8 4.3Q-0.8 2 -0.4 -0.6Z" }, { f: E, d: "M2 0.7Q6.5 -1.1 11 0.7L10.8 1.7Q6.5 0 2.2 1.7Z" }, { s: L, w: 0.4, d: "M0.6 -0.3Q6.5 -2.4 12.4 -0.3" }, { f: E, d: ell(1.2, 1, 0.45, 0.45) + ell(11.8, 1, 0.45, 0.45) },
            { f: M, s: E, w: 0.4, d: "M-0.4 2.4L2.2 4.2Q1.4 7 2.4 10.2L0.6 9.4Q-0.8 6 -0.4 2.4ZM13.4 2.4L10.8 4.2Q11.6 7 10.6 10.2L12.4 9.4Q13.8 6 13.4 2.4Z" }],
        behind: [{ f: D, s: E, w: 0.45, d: ell(6.5, 10.6, 6.2, 3.3) }, { s: L, w: 0.6, d: "M1.2 12Q6.5 15 11.8 12" }] }; },
    // the demigod's hook: a huge fish hook of pale carved bone laid along the back, its bend and point standing over the rump; a skirt of long green leaves
    // in two layers; a string of large teeth round the neck
    "nutmeg-cake": () => { const B = "#f2e8cc", D = "#bba878", E = "#4a3a1c", G = "#5f9438", K = "#2c4a16", T = "M8 2M22 5";
        const leaf = (x, y, h, w) => `M${r2(x - w)} ${y}Q${r2(x - w * 0.7)} ${r2(y + h * 0.6)} ${r2(x + 0.5)} ${r2(y + h)}Q${r2(x + w * 1.3)} ${r2(y + h * 0.5)} ${r2(x + w)} ${y}Z`, lf = (x0, x1, st, y, hs) => { let d = ""; for (let x = x1, i = 0; x >= x0; x -= st, i++) d += leaf(x, y, hs[i % hs.length], 1.15); return d; };
        return { name: "Meowi", tags: ["common"], fur: "#a4683c", shade: "#6e4022", stripes: false, legs: ["#6e4022", "#a4683c"], paw: "#6e4022", tail: { ring: "#6e4022" },
        body: [{ f: B, s: E, w: 0.5, d: "M6.6 3.2L7.4 0.8L16.6 -1.2Q20.8 -2.2 20.6 -4.8Q19.8 -6.6 17.6 -5.8L18.2 -3.6L13.4 -6.6Q16.8 -11.2 21.4 -10.2Q26.6 -8.8 26 -3.2Q24.8 2.4 18.8 3.2L8 4.8Z" + T }, { s: D, w: 0.7, d: "M8.4 3.6L18.6 1.7Q24 0.7 24.6 -3.6Q24.8 -7.4 21.4 -8.9" + T }, { s: E, w: 2, d: "M9.6 0.6L10.4 4.2M12 0.1L12.8 3.8" + T }, { s: "#b07c44", w: 1.3, d: "M9.6 0.6L10.4 4.2M12 0.1L12.8 3.8" + T }, { f: B, s: E, w: 0.45, d: ell(6.9, 2.6, 1.9, 2) + T },
            { f: "#3f6e22", s: K, w: 0.3, uv: true, low: true, d: lf(10, 20, 2, 5.4, [9, 10.4, 8.6]) }, { f: G, s: K, w: 0.3, uv: true, low: true, d: lf(10, 20, 2, 2, [8.4, 9.4, 8]) }, { f: "#7cb44c", s: K, w: 0.3, uv: true, d: lf(10.4, 20.4, 2, -1, [6.4, 7.4]) },
            { s: K, w: 1.9, uv: true, d: "M9.4 -0.9L9.8 2.5V5V7.5L9.5 9.9" }, { s: "#d8b85c", w: 1, uv: true, d: "M9.4 -0.9L9.8 2.5V5V7.5L9.5 9.9" },
            { s: "#3a2412", w: 0.8, uv: true, d: "M1.4 -0.9Q2.2 2.5 1.8 5Q1.6 8 0.8 10.4" }, { f: B, s: E, w: 0.3, uv: true, d: "M1.6 0L5 1.2L1.9 2.2ZM1.9 2.6L5.6 4L1.9 5ZM1.8 5.4L5.4 7L1.6 7.8ZM1.5 8.2L4.4 9.8L1 10.2Z" }],
        leg: [{ up: true, uv: true, hind: true, f: G, s: K, w: 0.3, d: lf(13.4, 20, 2, 4, [8.4, 9.4, 8]) }, { up: true, uv: true, hind: true, f: "#7cb44c", s: K, w: 0.3, d: lf(12.4, 20.4, 2, -1, [7, 8]) }] }; },
    // the hunter of hunters: a cloak of dark layered feathers in three rows, its edge ragged; a long pale beaked mask pushed up on the brow, held by a strap,
    // both eyes free; a short curved blade sheathed on a belt (b15-feathers/w5: each feather a dark blade with a cool sheen along one side, the rows lie over each other)
    "nutmeg-latte": () => { const F = "#3c4250", D = "#1c202a", L = "#8490a8", E = "#0e1016", B = "#e6dcc4", K = "#5a4a30", T = "M8 2M22 5";
        const fe = (x, y, h) => `M${r2(x - 1.5)} ${y}Q${r2(x - 1.2)} ${r2(y + h * 0.7)} ${r2(x + 1.6)} ${r2(y + h)}Q${r2(x + 2)} ${r2(y + h * 0.5)} ${r2(x + 1.5)} ${y}Z`, sh = (x, y, h) => `M${r2(x - 0.7)} ${r2(y + h * 0.2)}Q${r2(x - 0.4)} ${r2(y + h * 0.65)} ${r2(x + 0.9)} ${r2(y + h * 0.88)}`;
        const row = (x0, x1, st, y, hs, f) => { let d = ""; for (let x = x1, i = 0; x >= x0; x -= st, i++) d += f(x, y, hs[i % hs.length]); return d; };
        return { name: "Eileen the Meow", tags: ["common"], fur: "#b8aa98", shade: "#857664", stripes: false, legs: [D, F], paw: "#4a3a2c", sleeves: true, iris: "#d8b04a", tail: { c: F, ring: D },
        body: [{ f: D, uv: true, d: "M-0.6 -1H5H10H15H20.6V9H-0.6Z" }, { f: D, s: L, w: 0.25, uv: true, low: true, d: row(2, 20.4, 2.6, 7, [6, 8.4, 7, 9.2], fe) }, { s: L, o: 0.7, w: 0.35, uv: true, low: true, d: row(2, 20.4, 2.6, 7, [6, 8.4, 7, 9.2], sh) },
            { f: F, s: E, w: 0.35, uv: true, low: true, d: row(1.4, 20, 2.6, 3, [5.4, 6.4, 5.8], fe) }, { s: L, w: 0.35, uv: true, low: true, d: row(1.4, 20, 2.6, 3, [5.4, 6.4, 5.8], sh) },
            { f: "#4c5466", s: E, w: 0.35, uv: true, d: row(0.6, 20.4, 2.6, -1, [5, 5.6], fe) }, { s: L, w: 0.35, uv: true, d: row(0.6, 20.4, 2.6, -1, [5, 5.6], sh) },
            { s: E, w: 1.9, uv: true, d: "M10.4 -0.9V5V9.6" }, { s: "#8a5c34", w: 1.1, uv: true, d: "M10.4 -0.9V5V9.6" },
            { f: "#8a5c34", s: E, w: 0.45, low: true, d: "M13 7.5M17 5.2M18.2 5.5M11.4 5.4L13 3.2Q20 7.6 25.4 5.6Q20.4 11 11.4 5.4Z" }, { s: "#c89a60", w: 0.5, low: true, d: "M13 7.5M17 5.2M18.2 5.5M13.4 4.5Q19.4 7.8 23.4 6.7" }, { f: "#d0d6de", s: E, w: 0.4, low: true, d: "M13 7.5M17 5.2M18.2 5.5M22.6 6.3Q24.2 6.2 25.6 5.5Q24.4 7.2 22.6 8.1Z" },
            { s: E, w: 1.7, low: true, d: "M13 7.5M17 5.2M18.2 5.5M10.6 5.8L13.2 2.4" }, { s: "#d0d6de", w: 0.9, low: true, d: "M13 7.5M17 5.2M18.2 5.5M10.6 5.8L13.2 2.4" }, { s: E, w: 1.7, low: true, d: "M13 7.5M17 5.2M18.2 5.5M11.6 4L8.6 2.2" }, { s: "#b08a58", w: 0.9, low: true, d: "M13 7.5M17 5.2M18.2 5.5M11.6 4L8.6 2.2" }],
        leg: [{ up: true, uv: true, hind: true, f: F, s: E, w: 0.35, d: row(13.4, 20.4, 2.6, 4.6, [6.4, 7.6], fe) }, { up: true, uv: true, hind: true, s: L, w: 0.35, d: row(13.4, 20.4, 2.6, 4.6, [6.4, 7.6], sh) }, { up: true, uv: true, hind: true, f: "#4c5466", s: E, w: 0.35, d: row(12.6, 20.4, 2.6, -1, [6, 7], fe) }, { up: true, hind: false, f: F, d: "M-1 -5.5H11V5.5H-1Z" }, { hind: false, f: F, d: "M-2 -5.6H3L5.6 -3.4L4.4 -1.6L6.8 0L4.4 1.6L5.6 3.4L3 5.6H-2Z" }],
        behind: [{ f: F, s: E, w: 0.4, d: "M0.6 3.4L-2.4 5.2L-0.6 6.2L-3 8.6L-0.6 9L-2.2 11.8L0.8 11.4L1 13.8L6.5 13L12 13.8L12.2 11.4L15.2 11.8L13.6 9L16 8.6L13.6 6.2L15.4 5.2L12.4 3.4Z" }],
        top: [{ f: B, s: K, w: 0.45, d: "M9.98 3.6Q10.66 -0.48 7.94 -1.84Q5.57 -2.69 3.19 -1.33Q-0.89 -1.67 -3.79 1.56Q-4.46 2.75 -3.44 2.58Q-0.72 1.31 2.17 2.75Q3.19 3.77 3.87 3.94Q6.92 4.45 9.98 3.6Z" }, { f: "#c4b48e", d: "M-3.62 2.5Q-0.72 1.22 2.17 2.67Q3.19 3.69 3.87 3.77Q6.92 4.28 9.82 3.43L10.07 1.9Q6.92 3.09 4.04 2.41Q0.12 0.03 -3.62 2.5Z" }, { s: K, w: 0.4, d: "M3.87 0.88Q0.12 -0.65 -3.11 1.73" },
            { f: "#7a4e28", s: "#2c1c0c", w: 0.4, d: "M8.1 -1.7L9.8 -0.7Q10.4 1.6 10 3.7L8 4Q8.9 1 8.1 -1.7Z" }, { s: "#7a4e28", w: 1.2, d: "M10.2 2.6L12 4.8M3.4 3.7L1.2 5" }, { f: "#d8b45c", s: "#2c1c0c", w: 0.25, d: "M8.9 0.6H10.2V2H8.9Z" },
            { f: "#6e4e2c", s: "#2c1c0c", w: 0.35, d: ell(5.6, 0.5, 1.7, 1.6) }, { f: "#20242c", d: ell(5.6, 0.5, 1, 0.95) }, { s: "#a8b8cc", w: 0.4, d: "M5 0.2Q5.3 -0.2 5.8 -0.2" }] }; },
    // the young explorer: a broad brown sash across the shoulder full of plain round badges; a big stuffed pack with a leather base and a blue bedroll on
    // top; a yellow peaked cap (b15-pack/w6: the bag bulges over its leather base, the pocket hangs lower; w5: the roll is wider than the pack)
    "nutmeg-crumble": () => { const Y = "#f2c637", O = "#c8941a", K = "#4a3208", S = "#6e4322", P = "#b4502e", R = "#3c1a0c", U = "#5a88b8", T = "M8 2M22 5";
        const bs = [[3, 0.9], [5.6, 2.6], [8.2, 4.3], [10.8, 6], [13.4, 7.7]], cs = ["#e8e4d4", "#e06a3a", "#7ab05a", "#f2c637", "#62a8d4"];
        return { name: "Purrssell", tags: ["common"], fur: "#8a6a50", shade: "#5c4230", stripes: false, legs: ["#5c4230", "#8a6a50"], paw: "#f0e6d4", tail: { ring: "#5c4230" },
        body: [{ f: P, s: R, w: 0.45, d: "M15.47 5.03Q14.63 -1.19 15.98 -1.69H21.02Q22.86 -1.19 22.19 5.03Z" + T }, { f: "#8a5a2c", s: R, w: 0.4, d: "M15.22 3.52H22.36L22.02 5.7H15.64Z" + T }, { f: "#d07850", s: R, w: 0.35, d: "M16.65 0.66H20.85V3.18Q18.75 3.85 16.65 3.18Z" + T }, { f: U, s: "#1c3450", w: 0.45, d: "M15.3 -1.61Q14.13 -1.69 14.13 -3.04Q14.13 -4.38 15.3 -4.46H22.19Q23.37 -4.38 23.37 -3.04Q23.37 -1.69 22.19 -1.61Z" + T }, { s: "#a8cbe8", w: 0.5, d: "M15.81 -3.71H21.69" + T }, { s: R, w: 0.7, d: "M16.82 -4.46V-1.61M20.68 -4.46V-1.61" + T },
            { f: "#f4e4b0", s: K, w: 0.35, uv: true, d: "M-0.6 -0.9H5H10H15Q16 5 15 10.6H-0.6Z" },
            { f: S, s: "#2a1608", w: 0.4, uv: true, d: "M0.4 -1H4.6L10 2.4L15.4 6L15.2 10.2L10 7.9L5 4.7L0.2 1.4Z" }].concat(bs.map((b, i) => ({ f: cs[i], s: "#2a1608", w: 0.35, uv: true, d: oval(b[0], b[1], 1.3, 1.35) }))),
        leg: [{ up: true, hind: false, f: "#f4e4b0", d: "M-1 -5.5H7V5.5H-1Z" }, { hind: false, f: "#f4e4b0", s: K, w: 0.3, d: "M-1 -5.6H2V5.6H-1Z" }],
        top: [{ f: Y, s: K, w: 0.4, d: "M2 3.6Q1.8 -2.4 6.5 -2.6Q11.2 -2.4 11 3.6Z" }, { s: O, w: 0.5, d: "M4.6 3Q4.6 -0.8 6.3 -2.4M8.4 3Q8.4 -0.8 6.7 -2.4" }, { s: "#fff0a8", w: 0.5, d: "M3 1.6Q3.2 -0.6 4.4 -1.4" }, { f: O, s: K, w: 0.4, d: "M2 3.4Q-2.4 3 -4.6 5.2Q-4.4 6 -3 5.8Q1 5 5.4 4.8Q8.4 4.4 11 4.4V3.2Q6.5 2.6 2 3.4Z" }, { f: O, s: K, w: 0.35, d: ell(6.5, -2.7, 0.9, 0.5) }] }; },
    // batch sixteen: six more second characters of games whose look is built, drawings only
    // the executioner: a tall pyramid of rusty riveted steel on the head, its point up and forward, the face free under it; a dusty pale apron; a very long broad
    // knife lying whole on the floor behind (b16-rust: shallow pits in groups, no even coat)
    "nutmeg-swirl": () => { const M = "#86685a", D = "#553c34", L = "#b8968a", E = "#21161a", R = "#b0602e", A = "#d9d3c4", S = "#9a9382";
        return { name: "Purramid Head", tags: ["common"], fur: "#c4ae94", shade: "#94795e", stripes: false,
        body: [{ f: A, s: "#5c5648", w: 0.4, uv: true, low: true, d: "M-0.6 0.4L4 1.2Q9 2.4 15 1.4Q16.8 7 16 13.4L13.8 14.6L12.4 13.6L10 15.2L7.6 13.8L5 14.4L2.6 12.4L-0.6 11Z" }, { s: S, w: 0.7, uv: true, low: true, d: "M5.6 3.6Q6.4 8 5.8 12.4M9.8 4Q10.4 9 10 13M13.6 3.6Q14.6 8 14 12.4" }, { f: S, o: 0.5, uv: true, low: true, d: oval(8, 9.6, 2.2, 1.6) + oval(12.4, 6.4, 1.3, 1.1) + oval(3, 7.6, 1.4, 1.8) + oval(14, 11.6, 1.4, 1) },
            { f: A, s: "#5c5648", w: 0.4, uv: true, d: "M2.6 -0.5H4.4L4.6 2L2.8 1.8ZM13.8 -0.5H15.6L15.4 2L13.6 2.2Z" },
            { f: "#8d9095", s: E, w: 0.4, low: true, front: true, d: "M18 30M16.6 26.9H30.2L34 29.4L33.8 29.8H16.6Z" }, { f: "#d3d6da", low: true, front: true, d: "M18 30M16.9 28.9H33L33.6 29.4L33.5 29.6H16.9Z" }, { f: R, low: true, front: true, d: "M18 30M18.6 27.2H21.4Q21 28.2 20 28.3Q19 28.2 18.6 27.2ZM23 28.4Q23.4 27.5 25 28Q25.4 28.6 24.4 28.8H23.4ZM27.4 27.2H29.4L30.8 28.2Q28.6 28.3 27.4 27.2Z" },
                { f: "#9a7248", s: E, w: 0.35, low: true, front: true, d: "M18 30M10.4 27.3H16.2V29.7H10.4Z" }, { s: "#4a3420", w: 0.5, low: true, front: true, d: "M18 30M11.4 29.5L12.3 27.5M13 29.5L13.9 27.5M14.6 29.5L15.5 27.5" }, { f: "#6a6c70", s: E, w: 0.35, low: true, front: true, d: "M18 30M15.8 26.1H17V29.9H15.8Z" }],
        top: [{ f: M, s: E, w: 0.5, d: "M-3.6 4.8L-0.8 -10.4L14.8 1L16 4.6Q6 2.8 -3.6 4.8Z" }, { f: D, d: "M-0.8 -10.4L14.8 1L16 4.6Q11 3.6 6.4 3.6Z" }, { f: L, o: 0.8, d: "M-2.9 2.6L-0.9 -8.4L0.2 -6L-1.4 2.4Z" }, { s: E, w: 0.5, d: "M-0.8 -10.4L6.4 3.6" },
            { f: R, d: "M0.6 -6.6Q1.8 -5 1.6 -3.2Q0.4 -3.6 0.6 -6.6ZM0.4 1.2Q2 -0.4 3.4 0.6Q4 2 2.6 2.6Q0.8 2.8 0.4 1.2ZM7.6 -1.4Q9.4 -2.2 10.2 -0.8Q10 0.8 8.6 0.4Z" }, { f: "#3a241e", d: oval(2.2, 1.4, 0.35, 0.3) + oval(1.3, -4.4, 0.3, 0.35) + oval(8.8, -0.7, 0.4, 0.3) + oval(4, -2.2, 0.3, 0.25) + oval(5.4, -4.4, 0.3, 0.3) },
            { f: L, s: E, w: 0.25, d: oval(-2, 3.4, 0.55, 0.5) + oval(5, 2.5, 0.55, 0.5) + oval(8, 2.6, 0.5, 0.45) + oval(13.6, 2.9, 0.5, 0.45) }, { s: E, w: 0.35, d: "M-3.1 2.2Q1.6 1.4 5.6 1.8M5.6 1.8Q10.6 1.4 15.2 2.4" }] }; },
    // the warrior jar: one hard round clay jar with the cat in it, its mouth at the neck, a thick rope under the rim, old cracks filled pale, dark patches from
    // the fire; its flat lid as a cap (b16-jar/w1: the fire's patches, the mended cracks; w4: the rolled lip)
    "nutmeg-loaf": () => { const C = "#c0764a", D = "#8a4c2c", L = "#e6b088", E = "#3e1e10", R = "#dcc08a", K = "#6a4a20", P = "#ecd8b8", T = "M8 2M22 5";
        return { name: "Alexandpurr the Jar", tags: ["common"], fur: "#d9bf98", shade: "#a98a60", stripes: false, legs: [D, C], paw: D, sleeves: true,
        body: [{ f: C, s: E, w: 0.5, d: "M7.6 4.69Q11 2.93 15.4 2.93Q21.6 3.16 24.4 6.53Q26 9.15 25.2 11.77Q23.4 16.07 17 16.68Q11 16.83 7.6 15.14Z" }, { f: D, o: 0.8, d: "M7.6 12.68Q13 14.53 18 13.3Q23 11.91 25.4 8.07Q26 9.92 25.1 11.91Q23.2 15.91 17 16.52Q11 16.68 7.6 14.99Z" }, { f: "#6e4436", o: 0.5, d: "M18.4 3.38Q22.4 4.23 24.2 6.69Q22.8 7.92 21 6.84Q20.2 4.85 18.4 3.38ZM12 11Q14.6 10.07 16 11.45Q15 13.3 12.8 12.84Z" }, { f: L, o: 0.9, d: "M11.8 4.99Q14.6 3.77 16.6 4.08Q14.4 5.15 12.8 7.15Q11 6.39 11.8 4.99Z" },
            { s: E, w: 0.5, d: "M8.6 4.4L10.4 5.6L10 7L12 7.8L11.6 9.2L12.8 10M19.8 3.8L19 5.6L20.4 7L19.4 9.2L20.2 10.4L19.6 11.8M20.4 7L21.8 7.6" },
            { f: R, s: K, w: 0.45, d: "M5.6 4.61Q7.2 3.77 8.6 3.54Q10 9.61 8.6 16.14Q7 15.76 5.6 14.99Q6.8 9.61 5.6 4.61Z" }, { s: K, w: 0.5, d: "M6 6.39L9 5.31M6.3 8.38L9.3 7.3M6.4 10.37L9.4 9.3M6.3 12.38L9.3 11.3M6 14.37L9.1 13.45" }].map(m => Object.assign(m, { low: true, d: "M12 7.5M16.5 7.4M17.4 7.9" + m.d })),
        leg: [{ up: true, uv: true, hind: true, f: C, d: "M12 -1H20.6V9.6H12Z" }],
        top: [{ f: D, s: E, w: 0.45, d: "M1.4 0.6Q1.6 -0.8 6.5 -1.1Q11.4 -0.8 11.6 0.6V1.9Q9.4 3 6.5 3Q3.6 3 1.4 1.9Z" }, { f: C, d: "M1.6 0.5Q1.8 -0.7 6.5 -0.9Q11.2 -0.7 11.4 0.5Q9.4 1.6 6.5 1.6Q3.6 1.6 1.6 0.5Z" }, { f: C, s: E, w: 0.4, d: "M5 0.2Q5.3 -1.2 4.6 -2.4Q6.5 -3.6 8.4 -2.4Q7.7 -1.2 8 0.2Q6.5 0.8 5 0.2Z" }, { s: L, w: 0.5, d: "M2.8 0.3Q3.6 -0.1 4.4 -0.2M5.4 -2.4Q6.5 -2.8 7.4 -2.5" }] }; },
    // the kicker in blue: two round white bun covers beside the ears, each tied with a ribbon; a blue dress with a gold edge, open at the side, a white
    // sash; wide dark wristbands with spikes, white boots (b16-bun: a bun sits low and wide, drawn in where it is tied)
    "nutmeg-tart": () => { const B = "#2c5fc4", D = "#1b3c86", L = "#6f9cf0", E = "#101c40", G = "#f0c040", W = "#f6f3ea", S = "#a9a294";
        const bun = (x, t) => [{ f: W, s: "#57503f", w: 0.4, d: oval(x, 2.6, 2.3, 2.1) }, { s: S, w: 0.35, d: `M${r2(x - 0.9)} 4.2L${r2(x - 0.5)} 3.3M${x} 4.4V3.4M${r2(x + 0.9)} 4.2L${r2(x + 0.5)} 3.3` }, { f: G, s: "#7a5a10", w: 0.3, d: `M${r2(x - 1.3)} 4.3Q${x} 4.9 ${r2(x + 1.3)} 4.3L${r2(x + 1.1)} 5.3Q${x} 5.9 ${r2(x - 1.1)} 5.3Z` }, { f: G, s: "#7a5a10", w: 0.3, d: `M${r2(x + 0.5 * t)} 4.9L${r2(x + 1.2 * t)} 7L${r2(x + 2 * t)} 6.3L${r2(x + 1.4 * t)} 4.5Z` }];
        return { name: "Chun-Mew", tags: ["common"], fur: "#d49a68", shade: "#9c683c", stripes: false, paw: W,
        body: [{ f: B, s: E, w: 0.4, uv: true, low: true, d: "M-0.6 -1H5H10H15H19.6Q21 6 21.6 13.6Q18.6 15.4 15.8 14.4L14.6 6.4L12.6 14.6Q7 15.6 3 12.6Q-0.6 11 -0.6 9Z" }, { s: G, w: 0.9, uv: true, low: true, d: "M21.3 13.3Q18.6 14.8 16.1 13.8L14.7 5.4M14.5 5.4L12.3 13.9Q7 14.9 3.2 12" }, { f: D, o: 0.7, uv: true, low: true, d: "M0 7.6Q6 9.6 13 8.6L12.2 12.8Q7 14 3.4 11.4Q0 10 0 7.6Z" }, { s: L, w: 0.6, uv: true, d: "M5.6 0.6H9M16 0.6H18.4" },
            { f: W, s: "#57503f", w: 0.35, uv: true, d: "M10 -1.1H12.2V10.2H10Z" }, { s: S, w: 0.35, uv: true, d: "M10.8 0V9.6" }, { f: G, s: "#7a5a10", w: 0.3, uv: true, d: "M-0.8 -1.1H2Q2.8 5 2 10.4H-0.8Z" }, { s: G, w: 0.7, uv: true, d: "M2.4 3.4Q5.4 3.8 7.4 1.4L7.6 -0.9" }],
        leg: [{ up: true, hind: false, f: B, s: E, w: 0.35, d: ell(2.4, 0, 4, 4.8) }, { up: true, hind: false, s: G, w: 0.7, d: "M4.8 -3.6Q6.4 0 4.8 3.6" }, { hind: false, f: "#6a5a4a", s: "#2a2018", w: 0.35, d: "M3.4 -5.7H8.4V5.7H3.4Z" }, { hind: false, f: W, d: oval(5.9, -3.4, 0.9, 0.85) + oval(5.9, 0, 0.9, 0.85) + oval(5.9, 3.4, 0.9, 0.85) }, { hind: true, f: W, d: "M4.6 -5.6H9.8V5.6H4.6Z" }, { hind: true, s: "#57503f", w: 0.5, d: "M4.7 -5V5" }],
        behind: [].concat(bun(1.7, -1), bun(11.9, 1)) }; },
    // the taller brother: one long red scarf, tied once at the neck, its two ragged ends blowing back over the body; a round white chest plate with a gold
    // rim, blue below a gold belt, red gloves and boots (b16-scarf/w3: a heavy knit folds over itself in thick rolls)
    "cardamom-bun": () => { const R = "#d8342a", D = "#8e1a18", L = "#f4786a", E = "#3a0a0c", W = "#f6f4ec", S = "#b4b0a6", G = "#e8b43a", B = "#3a66c8", K = "#4a463e", T = "M8 2M22 5";
        return { name: "Pawpyrus", tags: ["common"], fur: "#c9a478", shade: "#94703e", stripes: false, paw: R, tail: { ring: "#94703e" },
        body: [{ f: B, s: "#14264e", w: 0.4, uv: true, low: true, d: "M12.6 -1H16H20.4V9Q17 11 14 10.6H12.6Z" }, { f: G, s: "#6e4e10", w: 0.35, uv: true, d: "M11.6 -1.1H13.8V10.3H11.6Z" },
            { f: W, s: K, w: 0.5, uv: true, low: true, d: "M-0.6 -1.6Q5 -2.6 8.6 -1Q11 3 9.4 8Q7.4 12 3 12Q0.4 11.8 -0.6 10.6Z" }, { f: S, o: 0.75, uv: true, low: true, d: "M0.4 8.2Q5.4 10 9.6 6.6Q8.4 11.4 3 11.6Q0.8 11.4 0.4 8.2Z" }, { s: G, w: 1, uv: true, low: true, d: "M8.2 -0.8Q10.4 3.2 8.9 7.6Q7.2 11.2 3 11.4" }, { s: "#ffffff", w: 0.8, uv: true, d: "M4.6 -0.6Q7 0.4 7.4 3" },
            { f: D, s: E, w: 0.4, low: true, d: "M5 7M4.36 11.33Q9.22 7.39 13.36 8.87Q16.96 10.34 20.02 8.21L23.8 5.59L23.62 7.72L26.14 7.56L24.16 9.36L25.42 10.67L21.28 11.16Q16.6 12.97 12.46 11.49Q8.5 10.51 5.8 13.13Z" }, { s: "#5e0e10", w: 0.5, low: true, d: "M5 7M7.6 10.51Q11.02 9.03 13.9 10.18Q17.32 11.49 21.1 9.52" },
            { f: R, s: E, w: 0.45, low: true, d: "M5 7M3.82 10.67Q7.06 5.75 11.56 6.08Q15.52 6.74 18.76 4.11L23.44 0.83L23.08 2.96L25.96 2.31L24.16 4.28L26.14 5.26L22 6.57Q16.96 9.85 12.28 9.03Q8.32 8.54 5.98 12.31Z" }, { s: L, w: 0.6, low: true, d: "M5 7M6.16 9.2Q9.04 7.06 11.92 7.23Q15.7 7.72 19.3 5.26" }, { s: D, w: 0.5, low: true, d: "M5 7M7.96 9.03Q10.12 7.88 12.46 8.21Q16.6 8.7 21.1 5.75" },
            { f: R, s: E, w: 0.45, uv: true, d: "M-0.9 -1.6Q2 -2 3.8 -1.2Q4.8 4 3.6 10.4Q1.4 11 -0.9 10.4Z" }, { s: D, w: 0.6, uv: true, d: "M1 -1Q2 4.6 1 10M2.6 -0.8Q3.6 4.6 2.5 9.8" }, { s: L, w: 0.5, uv: true, d: "M0.2 0Q0.9 4 0.2 7.6" }],
        leg: [{ up: true, uv: true, hind: true, f: B, d: "M12.8 -1H21V7.6H12.8Z" }, { up: true, hind: false, f: W, s: K, w: 0.4, d: ell(2.2, 0, 4.2, 4.9) }, { up: true, hind: false, s: G, w: 0.8, d: "M4.8 -3.6Q6.5 0 4.8 3.6" }, { f: R, s: E, w: 0.4, d: "M4.6 -5.7H8.8V5.7H4.6Z" }, { f: G, s: "#6e4e10", w: 0.3, d: "M3.4 -5.8H5.4V5.8H3.4Z" }] }; },
    // the young trainer: a red cap with a plain white front, its peak forward; a blue jacket with short sleeves and a white hem, its collar up; a belt with
    // two small balls, red over white
    "cardamom-biscuit": () => { const R = "#d8302a", D = "#8e1616", W = "#f6f3ea", B = "#2f6cc8", K = "#16305e", L = "#7fb0f4", E = "#2a1410", G = "#4a9a50";
        const ball = (x, y) => [{ f: W, s: E, w: 0.45, d: oval(x, y, 1.35, 1.35) }, { f: R, d: `M${r2(x - 1.35)} ${y}Q${r2(x - 1.35)} ${r2(y - 1.35)} ${x} ${r2(y - 1.35)}Q${r2(x + 1.35)} ${r2(y - 1.35)} ${r2(x + 1.35)} ${y}Z` }, { s: E, w: 0.5, d: `M${r2(x - 1.35)} ${y}H${r2(x + 1.35)}` }, { f: W, s: E, w: 0.3, d: oval(x, y, 0.5, 0.5) }];
        return { name: "Ash Catchum", tags: ["common"], fur: "#c08a54", shade: "#885a2e", stripes: false, paw: "#f0e0c4", tail: { ring: "#885a2e" },
        body: [{ f: B, s: K, w: 0.45, uv: true, low: true, d: "M-0.6 -1H5H12.4Q13 5 12.4 10.9Q6 12 -0.6 10.4Z" }, { f: W, s: K, w: 0.3, uv: true, low: true, d: "M10.8 -1H12.6Q13.2 5 12.6 10.9L10.9 11.2Q11.5 5 10.8 -1Z" }, { s: L, w: 0.6, uv: true, d: "M4.6 0.4H9" }, { s: K, w: 0.45, uv: true, d: "M6.2 5.4H9.6V8.6H6.2Z" }, { f: "#3a2a20", s: E, w: 0.35, uv: true, d: "M13.6 -0.5H15.6V10.4H13.6Z" }].concat(ball(20.7, 4.6), ball(22.7, 11),
            [{ f: W, s: K, w: 0.35, uv: true, d: "M-0.8 -1.4H2.2L3.4 2L2.6 5.4L3.2 8L2.4 10.4H-0.8Z" }]),
        leg: [{ up: true, hind: false, f: B, s: K, w: 0.4, d: "M-2 -5.6H5.6V5.6H-2Z" }, { up: true, hind: false, f: W, s: K, w: 0.3, d: "M4.8 -5.6H6.6V5.6H4.8Z" }, { hind: false, f: G, s: "#1e4422", w: 0.35, d: "M6 -5.7H11V5.7H6Z" }],
        top: [{ f: R, s: E, w: 0.45, d: "M0.6 3.8Q0 -3.6 6.5 -4Q13.2 -3.6 12.6 3.8Z" }, { f: D, d: "M10 -3Q12.6 -1.6 12.4 3.7H10.8Q11.2 0 10 -3Z" }, { f: W, s: E, w: 0.35, d: "M1.4 3.6Q1 -2.6 5 -3.8Q8.6 -2.4 8.6 3.6Z" }, { f: R, s: E, w: 0.45, d: "M1 2.8Q-3.6 2.8 -5.6 5.2Q-5.2 6.1 -3.4 5.8Q1.4 4.9 6 4.9Q10 4.6 12.6 4.6L12.7 3Q7 2.2 1 2.8Z" }, { s: "#f88a7a", w: 0.5, d: "M-3.6 4.6Q-1.4 3.6 1.4 3.6" }, { f: D, s: E, w: 0.3, d: oval(6.6, -4.1, 0.9, 0.5) }] }; },
    // the infected: flat shelves of fungus fanning up between the ears and down the nape, orange with a cream edge, each growing out of the fur with a shadow
    // at its root; a torn grey shirt
    "cardamom-cake": () => { const O = "#e08a34", D = "#9a4c18", C = "#f8e6c0", E = "#4a200c", G = "#8b9098", K = "#33363c", L = "#b4b9c0", F = "#b39a78", T = "M8 2M22 5";
        // one shelf, grown out from its root: r how far, a which way, w half how wide (in angles); the cream edge, the orange top, two darker rings, the root in shadow
        const P = (x, y, r, a) => `${r2(x + r * Math.cos(a))} ${r2(y + r * Math.sin(a))}`;
        const fan = (x, y, r, a, w, k) => { let d = `M${P(x, y, r * k * 0.3, a - w * 1.5)}L${P(x, y, r * k * 0.9, a - w)}`; for (let i = 0; i < 3; i++) d += `Q${P(x, y, r * k * (1.2 - 0.04 * i), a - w + 2 * w * (i + 0.5) / 3)} ${P(x, y, r * k * (i === 2 ? 0.9 : 1), a - w + 2 * w * (i + 1) / 3)}`; return d + `L${P(x, y, r * k * 0.3, a + w * 1.5)}Z`; };
        const ring = (x, y, r, a, w) => `M${P(x, y, r, a - w)}Q${P(x, y, r * 1.22, a)} ${P(x, y, r, a + w)}`;
        const shelf = (x, y, r, a, w, t) => [{ f: C, s: E, w: 0.45, d: fan(x, y, r, a, w, 1) + t }, { f: O, d: fan(x, y, r, a, w * 0.95, 0.8) + t }, { s: D, w: 0.5, d: ring(x, y, r * 0.58, a, w * 0.9) + ring(x, y, r * 0.36, a, w) + t }];
        return { name: "Purrdyceps", tags: ["common"], fur: F, shade: "#7c6546", stripes: false, paw: "#8e7654",
        body: [{ f: G, s: K, w: 0.4, uv: true, low: true, d: "M-0.6 -1H5H10H15.4L14 0.8L16 2.6L13.8 4.4L15.6 6.8L13.4 8L14.4 10.4L11.8 10L10.4 12.2L8 10.8L5 12L2.4 10.8L-0.6 10.6Z" }, { s: K, w: 0.5, uv: true, d: "M4.4 2Q5.2 6 4.6 9.4M11.6 1.6L10.8 5M13 5.6L11.4 7" }, { f: F, s: K, w: 0.35, uv: true, d: "M7 3.6L9.2 2.8L10 4.6L8.8 7L7.2 6.2Z" }, { s: L, w: 0.6, uv: true, d: "M5.4 0.2H9.6" }, { s: K, w: 0.7, uv: true, d: "M1.4 -0.9Q2.4 5 1.4 10" }]
            .concat(shelf(10.6, 8.4, 3.4, -0.5, 0.7, ""), shelf(16.6, 5.6, 4, -1.25, 0.66, T), shelf(20.2, 9.6, 2.8, -0.9, 0.75, "")),
        leg: [{ up: true, hind: false, f: G, s: K, w: 0.35, d: "M-2 -5.6H6L4.6 -3L6.8 -0.6L4.8 1.6L6.4 3.6L5 5.6H-2Z" }],
        behind: shelf(11, 5.6, 5.2, 0.05, 0.5, ""),
        top: [].concat(shelf(9.2, 2.6, 8, -0.95, 0.46, ""), shelf(10.4, 4.2, 5, -0.6, 0.6, ""), shelf(8.4, 3.4, 3.2, -1.35, 0.7, "")) }; },
    // the woman with the log: a short thick log on the floor before her, both sawn ends to be seen, the stub of a branch on it; a chunky moss cardigan
    // with a thick rib at hem and cuff; round red rims resting on the forehead
    "cardamom-latte": () => { const B = "#7a5636", D = "#4a3220", C = "#e4c494", K = "#a87c4c", E = "#2c1c10", G = "#6c7a48", S = "#46522c", L = "#90a064", R = "#c8342c";
        return { name: "The Log Kitty", tags: ["common"], fur: "#a08a78", shade: "#76624f", stripes: false, legs: [S, G], sleeves: true,
        body: [{ f: G, s: S, w: 0.4, uv: true, low: true, d: "M-0.6 -0.9H5H10H15H17.6Q18.6 5 17.8 10.6L12 11.6L6 11.8L-0.6 11.2Z" }, { s: S, w: 0.55, uv: true, d: "M4.6 0.4L5.8 2L4.6 3.6L5.8 5.2L4.6 6.8L5.8 8.4M9.2 0.4L10.4 2L9.2 3.6L10.4 5.2L9.2 6.8L10.4 8.4M13.8 0.4L15 2L13.8 3.6L15 5.2L13.8 6.8L15 8.4" }, { s: L, w: 0.5, uv: true, d: "M7.4 0.2V8.6M12 0.2V8.6" },
            { s: S, w: 0.5, uv: true, low: true, d: "M-0.6 9.2L6 9.8L12 9.6L17.9 8.8" }, { s: S, w: 0.4, uv: true, low: true, d: "M2 9.6V11M4 9.8V11.4M6 9.9V11.6M8 9.9V11.6M10 9.8V11.6M12 9.7V11.4M14 9.5V11.2M16 9.2V10.8" },
            { f: B, s: E, w: 0.5, low: true, front: true, d: "M18 30M13.76 25.93H21.69L21.83 24.58L23.46 24.34L23.74 25.87L27.57 25.99Q28.67 27.89 27.57 29.85H13.76Z" }, { f: D, o: 0.7, low: true, front: true, d: "M18 30M13.76 28.75H28.05L27.57 29.79H13.76Z" }, { s: D, w: 0.55, low: true, front: true, d: "M18 30M16.08 26.66H19.23M20.32 26.85H22.92M24.29 26.66H26.75M16.9 27.77H18.27M19.5 27.89H23.33M24.7 27.64H27.44M16.22 28.75H20.6M21.96 28.87H26.07" },
            { f: C, s: E, w: 0.35, low: true, front: true, d: "M18 30M21.83 24.58Q22.65 24.09 23.46 24.34Q22.78 24.95 21.83 24.58Z" }, { f: C, s: E, w: 0.5, low: true, front: true, d: "M18 30" + oval(13.85, 27.9, 1.66, 1.95) }, { s: K, w: 0.45, low: true, front: true, d: "M18 30" + oval(13.85, 27.9, 1.04, 1.26) + oval(13.95, 27.93, 0.43, 0.54) }],
        top: [{ s: R, w: 0.65, d: ell(4.6, 3.5, 1.4, 1.25) }, { s: R, w: 0.65, d: ell(8.6, 3.5, 1.4, 1.25) }, { s: R, w: 0.55, d: "M6 3.3Q6.6 2.9 7.2 3.3" }, { s: R, w: 0.5, d: "M3.2 3.4L2 3.8" }, { s: R, w: 0.5, d: "M10 3.4L11.2 3.8" }] }; },
    // the cat bus: a roof edge along the back, four big lit windows in dark frames, a blank sign between the ears with a round lamp at each end
    "cardamom-loaf": () => { const F = "#b9854a", D = "#7c5228", E = "#3a2412", Y = "#ffe08a", H = "#fff6cc", P = "#efe2c2", T = "M8 2M22 5";
        const win = x => `M${x} 1.5H${r2(x + 3.3)}V5.9H${x}Z`;
        return { name: "The Meowbus", tags: ["common"], fur: F, shade: D, stripes: false,
        body: [{ f: "#a06c36", s: E, w: 0.4, uv: true, low: true, d: "M-0.6 -0.6H5H10H15H20.4V8.6L15 9.2L10 9.4L5 9.2L-0.6 8.8Z" }, { f: E, uv: true, d: "M0.9 0.9H5.6H10.4H15.2H19.9V6.5H15.2H10.4H5.6H0.9Z" }, { f: Y, uv: true, d: win(1.5) + win(6.1) + win(10.7) + win(15.3) }, { f: H, uv: true, d: "M1.5 1.5H3.4L1.5 4.4ZM6.1 1.5H8L6.1 4.4ZM10.7 1.5H12.6L10.7 4.4ZM15.3 1.5H17.2L15.3 4.4Z" },
            { s: P, w: 0.7, uv: true, d: "M-0.6 7.6L5 8L10 8.1L15 8L20.4 7.5" }, { f: D, s: E, w: 0.4, uv: true, d: "M-1 -1.2H2H5H7.5H10H12.5H15H18H21Q21.6 -0.5 21 0.1H18H15H12.5H10H7.5H5H2H-1Z" }, { s: "#a8743c", w: 0.35, uv: true, d: "M0 -0.8H5H10H15H20" }, { f: P, s: E, w: 0.5, uv: true, d: "M2.6 -3.5H5.4H8.2V-1H5.4H2.6Z" }, { s: "#b9a67c", w: 0.35, uv: true, d: "M3.4 -2.8H5.4H7.4V-1.7H5.4H3.4Z" }],
        top: [{ f: Y, s: E, w: 0.45, d: ell(3.1, 3.3, 0.95, 0.95) }, { f: Y, s: E, w: 0.45, d: ell(10.1, 3.3, 0.95, 0.95) }, { f: H, d: ell(2.9, 3, 0.35, 0.35) }, { f: H, d: ell(9.9, 3, 0.35, 0.35) }] }; },
    // the shark hunter: a yellow barrel lying on the back, both flat ends and its hoops to be seen, a rope twice round it, one strap under it; an olive
    // jacket, a plain flat cap
    "cardamom-cookie": () => { const O = "#6e7448", D = "#464b2a", L = "#8f9564", Y = "#f4c41e", A = "#c08c0c", H = "#ffe478", E = "#2e2408", R = "#e8dcc0", K = "#6a5a38", T = "M8 2M22 5";
        return { name: "Captain Squint", tags: ["common"], fur: "#a89888", shade: "#786a5c", stripes: false, legs: [D, O], sleeves: true,
        body: [{ f: O, s: D, w: 0.4, uv: true, low: true, d: "M-0.6 -0.6H5H10H15H17Q17.8 5 17 10.2L12 10.9L6 11.1L-0.6 10.6Z" }, { s: D, w: 0.5, uv: true, d: "M1.8 0L2.2 10.6M12.4 5.6H15.6V8.6H12.4ZM12.4 6.6H15.6" }, { s: L, w: 0.5, uv: true, d: "M3.4 0.2H6.6" },
            { s: K, w: 1.1, uv: true, d: "M10.6 -0.4Q11.2 4.6 10.6 9.8" }, { s: R, w: 0.6, uv: true, d: "M10.6 -0.4Q11.2 4.6 10.6 9.8" },
            { f: "#1a160c", o: 0.4, d: "M11.2 5.4Q17.6 8.6 24 5.4L23.4 6.9Q17.6 9 11.8 6.9Z" + T }, { f: Y, s: E, w: 0.5, d: "M11.8 -1.07Q17.56 -2.54 23.32 -1.07Q24.4 2.43 23.32 5.92Q17.56 7.4 11.8 5.92Z" + T }, { f: A, o: 0.75, d: "M11.8 4.08Q17.56 5.56 23.86 4.08L23.32 5.92Q17.56 7.4 11.8 5.92Z" + T }, { f: H, o: 0.9, d: "M13.42 -0.7Q17.56 -1.62 21.88 -0.7V0.31Q17.56 -0.52 13.42 0.31Z" + T },
            { s: E, w: 0.9, d: "M14.32 -1.62Q13.6 2.43 14.32 6.48M20.98 -1.62Q21.88 2.43 20.98 6.48" + T }, { s: K, w: 1.5, d: "M17.02 -1.9Q16.39 2.43 17.02 6.84M18.64 -1.9Q18.1 2.43 18.64 6.84" + T }, { s: R, w: 0.9, d: "M17.02 -1.9Q16.39 2.43 17.02 6.84M18.64 -1.9Q18.1 2.43 18.64 6.84" + T },
            { f: Y, s: E, w: 0.5, d: oval(11.8, 2.45, 1.55, 3.5) + T }, { s: A, w: 0.5, d: oval(11.8, 2.45, 0.9, 2.5) + T }],
        top: [{ f: D, s: "#23260f", w: 0.4, d: "M2 3.2Q1.4 -0.4 2.6 -1.4Q6.5 -2.6 10.4 -1.4Q11.6 -0.4 11 3.2Q6.5 2 2 3.2Z" }, { f: O, d: "M2.7 -1.1Q6.5 -2.2 10.3 -1.1Q6.5 0.2 2.7 -1.1Z" }, { f: "#2c3018", s: "#1a1c0c", w: 0.3, d: "M1.8 3.2Q5 2 9 2.4Q4.6 3 0.6 5Q-0.8 5.2 -0.6 4.4Q0.2 3.6 1.8 3.2Z" }] }; },
    // the noodle cook: a red noodle bowl as a hat, standing between the ears, a few thick noodles over its rim, two chopsticks; a short red cook's jacket, white collar and cuffs, two rows of buttons
    "cardamom-swirl": () => { const R = "#c8382c", D = "#8a1e18", C = "#f6e2a0", N = "#f2cf72", S = "#a8761c", W = "#f4f2ec", A = "#98a2ae", E = "#3a1410", H = "#e8705c";
        return { name: "Mr. Purring", tags: ["common"], fur: "#c69a6a", shade: "#94693e", stripes: false,
        body: [{ f: R, s: E, w: 0.45, uv: true, low: true, d: "M-0.6 -0.6H5H10H14Q15 4 14.4 9.4L10 10.2L5 10.4L-0.6 10Z" }, { s: D, w: 0.6, uv: true, d: "M-0.4 8.7L5 9.1L10 8.9L14.4 8.2" }, { s: H, w: 0.5, uv: true, d: "M6.6 0H12" },
            { f: W, s: A, w: 0.4, uv: true, d: "M-0.6 -0.7H3.4L2.8 2L1.6 3.4L-0.6 2.4Z" }, { f: W, s: A, w: 0.3, uv: true, d: ell(4.9, 2.4, 0.62, 0.62) }, { f: W, s: A, w: 0.3, uv: true, d: ell(4.9, 4.9, 0.62, 0.62) }, { f: W, s: A, w: 0.3, uv: true, d: ell(4.9, 7.3, 0.62, 0.62) }, { f: W, s: A, w: 0.3, uv: true, d: ell(7.6, 2.4, 0.62, 0.62) }, { f: W, s: A, w: 0.3, uv: true, d: ell(7.6, 4.9, 0.62, 0.62) }, { f: W, s: A, w: 0.3, uv: true, d: ell(7.6, 7.3, 0.62, 0.62) }],
        leg: [{ up: true, uv: true, hind: false, f: R, d: "M-3 -4H24V9H-3Z" }, { up: true, uv: true, hind: false, s: W, w: 1, d: "M-3 9H24" }],
        behind: [{ s: "#5a2c14", w: 0.9, d: "M8.4 -2.4L12.4 -7.8M6.9 -2.6L10.4 -8.6" }, { s: "#b06a34", w: 0.45, d: "M8.4 -2.4L12.4 -7.8M6.9 -2.6L10.4 -8.6" },
            { f: N, s: S, w: 0.45, d: "M-1.06 -3.17Q0.03 -5.57 2.67 -4.97Q4.41 -6.57 6.83 -5.47Q9.45 -6.57 10.98 -4.97Q13.61 -5.37 14.26 -3.17Z" }, { s: S, w: 0.4, d: "M1.13 -3.97Q3.1 -4.97 4.86 -3.77M5.29 -4.77Q7.26 -4.97 8.14 -3.77M9.23 -4.37Q11.21 -4.77 12.52 -3.77" },
            { f: R, s: E, w: 0.5, d: "M-1.71 -3.37H14.92Q14.49 1.43 8.9 2.63L8.79 4.43H4.64L4.53 2.63Q-1.28 1.43 -1.71 -3.37Z" }, { f: D, d: "M-0.62 -0.57Q0.69 1.83 4.64 2.53L4.74 4.23H8.69L8.79 2.53Q12.73 1.83 13.83 -0.57Q9.88 1.03 6.6 1.03Q3.1 1.03 -0.62 -0.57Z" }, { s: C, w: 0.6, d: "M-1.16 -1.57Q6.6 0.03 14.37 -1.57" }, { f: H, s: E, w: 0.35, d: "M-1.93 -3.87H15.14V-2.97H-1.93Z" },
            { s: S, w: 1.35, d: "M1.79 -3.77Q0.91 -1.97 2.01 -0.57Q2.67 0.43 2.01 1.43M4.86 -3.77Q5.73 -2.37 4.86 -1.37M10.98 -3.77Q12.07 -2.37 11.21 -0.97Q10.76 0.03 11.42 0.83" }, { s: N, w: 0.85, d: "M1.79 -3.77Q0.91 -1.97 2.01 -0.57Q2.67 0.43 2.01 1.43M4.86 -3.77Q5.73 -2.37 4.86 -1.37M10.98 -3.77Q12.07 -2.37 11.21 -0.97Q10.76 0.03 11.42 0.83" }] }; },
    // the bowling friend: a tan fishing vest full of flapped pockets over a dark tee, yellow-tinted glasses pushed up on the brow; his bowling bag on the floor
    "cardamom-crumble": () => { const V = "#c9ae78", D = "#8a7040", L = "#e2cd9c", P = "#4a3a5a", K = "#33273f", M = "#8e2434", N = "#5c1420", C = "#f0e2c4", E = "#2a0c12", Y = "#f6c63a", G = "#7a6428";
        return { name: "Walter Sobcat", tags: ["common"], fur: "#b88a5c", shade: "#8a6238", stripes: false,
        body: [{ f: P, uv: true, d: "M-0.6 -0.5H5H10H15.4V9.8H10H5H-0.6Z" }, { f: V, s: D, w: 0.45, uv: true, d: "M3 -0.7H6H10H14H17Q17.6 4 17 9.8H12L8 10L4.4 10Q4.8 6 4 3.6Q3.6 1.6 3 -0.7Z" },
            { f: L, s: D, w: 0.45, uv: true, d: "M6 5.2H10.2V8.9H6ZM11.6 5H16V8.7H11.6ZM8.4 0.8H11.4V3.6H8.4Z" }, { f: V, s: D, w: 0.45, uv: true, d: "M5.8 4.8H10.4V6.3H5.8ZM11.4 4.6H16.2V6.1H11.4ZM8.2 0.5H11.6V1.6H8.2Z" }, { s: "#8d9298", w: 0.5, uv: true, d: "M13.4 1.4H15.4" },
            { s: N, w: 1.1, low: true, front: true, d: "M18 30M18.8 26.26Q18.94 24.05 21.31 24.05Q23.68 24.05 23.83 26.26" }, { f: M, s: E, w: 0.5, low: true, front: true, d: "M18 30M16.28 29.74L16.72 26.84Q17.02 25.85 18.5 25.85H24.12Q25.59 25.85 25.89 26.84L26.33 29.74Z" }, { f: N, low: true, front: true, d: "M18 30M16.43 28.69H26.19L26.33 29.68H16.28Z" }, { s: C, w: 0.6, low: true, front: true, d: "M18 30M16.65 27.18H25.96M18.65 26.03L18.2 29.62M23.98 26.03L24.42 29.62" }, { s: "#d8a830", w: 0.45, low: true, front: true, d: "M18 30M19.39 26.43H23.24" }],
        leg: [{ up: true, uv: true, hind: false, f: P, d: "M-3 -4H24V9H-3Z" }, { up: true, uv: true, hind: false, s: K, w: 0.5, d: "M-3 9H24" }],
        top: [{ f: "#b0f6c63a", s: G, w: 0.4, d: "M2.5 2.2Q4.4 1.1 6.1 2.1Q6.3 4.5 4.4 4.7Q2.5 4.5 2.5 2.2Z" }, { f: "#b0f6c63a", s: G, w: 0.4, d: "M7.1 2.1Q8.8 1.1 10.7 2.2Q10.7 4.5 8.8 4.7Q6.9 4.5 7.1 2.1Z" }, { s: G, w: 0.45, d: "M6.1 2.1Q6.6 1.8 7.1 2.1" }] }; },
    // the salesman with the farm: a mustard short-sleeved shirt, a brown tie, thin square glasses; one big red beet on its side before him, its leaves along the floor
    "cardamom-tart": () => { const M = "#d2a02c", D = "#94690f", L = "#ecc866", T1 = "#5c3420", B = "#9c1f44", K = "#5e0e28", H = "#d8607e", E = "#2e0614", G = "#4e8a34", S = "#24501a", R = "#b8305a", F = "#3a322a";
        return { name: "Dwight Purrute", tags: ["common"], fur: "#9a7c60", shade: "#6e553e", stripes: false,
        body: [{ f: M, s: D, w: 0.4, uv: true, low: true, d: "M-0.6 -0.5H5H10H15H17.4Q18 5 17.4 9.6L12 10.2L6 10.4L-0.6 10Z" }, { s: D, w: 0.45, uv: true, d: "M6.4 3.4H9.4V6.2H6.4ZM13.6 0.4L13.8 9.6" }, { f: L, s: D, w: 0.35, uv: true, d: "M-0.6 -0.6H2.6L4.4 1L3.4 2.4L2.2 1.2L1 2.6L-0.6 1.6Z" }, { f: T1, s: "#2e1608", w: 0.35, uv: true, d: "M1.9 2.6H2.9L3.7 8L2.5 9.5L1.2 8Z" }, { f: T1, s: "#2e1608", w: 0.35, uv: true, d: "M1.3 1.3H3.5L3 2.8H1.8Z" },
            { f: G, s: S, w: 0.45, low: true, front: true, d: "M18 30M20.6 26.9Q23 23.9 26.6 24.3Q28.2 24.7 27.2 25.9Q24.8 27.5 20.6 27.3ZM20.6 27.3Q24.6 26 28.6 26.9Q30 27.7 28.6 28.5Q24.4 29.2 20.6 27.7Z" }, { f: G, s: S, w: 0.45, low: true, front: true, d: "M18 30M20.4 27.7Q23.4 27.8 26 29Q26.6 29.8 25.4 29.8Q22 29.8 20.4 28.2Z" }, { s: R, w: 0.7, low: true, front: true, d: "M18 30M20.4 27.1Q23 25.4 26 25.1M20.4 27.5Q24.4 27.4 27.8 27.7M20.4 27.9Q22.4 28.4 24.4 29.2" },
            { f: B, s: E, w: 0.5, low: true, front: true, d: "M18 30M20.9 27.3Q20.6 29.8 17.8 29.8Q15 29.8 14.3 28.2Q13.2 28.4 11.9 29.3Q12.6 27.7 14 27Q14.6 24.6 17.6 24.5Q20.6 24.6 20.9 27.3Z" }, { s: K, w: 0.45, low: true, front: true, d: "M18 30M15.6 28.5Q17.6 29.3 19.6 28.6M19.3 25.7Q20.1 26.9 19.6 28" }, { f: H, o: 0.8, low: true, front: true, d: "M18 30M15.5 26.6Q16 25.4 17.5 25.3Q16.7 26 16.4 27Q15.7 27.3 15.5 26.6Z" }],
        leg: [{ up: true, uv: true, hind: false, f: M, d: "M-3 -4H24V9H-3Z" }, { up: true, uv: true, hind: false, s: D, w: 0.6, d: "M-3 9H24" }],
        top: [{ s: F, w: 0.35, d: "M2.6 4.8H6.1V8.3H2.6Z" }, { s: F, w: 0.35, d: "M7.1 4.8H10.4V8.3H7.1Z" }, { s: F, w: 0.35, d: "M6.1 6H7.1" }] }; },
    // the cleaning robot: a dented yellow box round the body, rust along its lower edge, a three-cornered crawler track at its side; a sprout in an old boot on the floor
    "cardamom-fudge": () => { const Y = "#dda83a", D = "#9a6a1c", R = "#a4521e", L = "#f6d98a", E = "#35200e", K = "#3a3836", G = "#8a857c", H = "#c9c4b8", S = "#4fa83a", V = "#2c6a1e", B = "#7a4a2c", T = "M8 2M22 5";
        return { name: "Paw-E", tags: ["common"], fur: "#a39684", shade: "#756a5c", stripes: false,
        body: [{ f: Y, s: E, w: 0.6, d: "M9.4 -1.6H25.6V10.2H9.4Z" + T }, { f: L, d: "M9.9 -1.1H25.1V0.3H9.9Z" + T }, { f: R, d: "M9.8 9.8V7.2L11 7.6L11.8 8.8L13.4 9V9.8ZM25.2 -1.2V1.6L24.4 1.2L23.8 0L22.4 -0.4V-1.2Z" + T },
            { s: D, w: 0.55, d: "M9.9 0.6H25.1M15.4 0.6V9.8M11 2.4H13.9V4.6H11ZM17.2 2.4H23.6V7.6H17.2ZM18.6 4.2H22.2M18.6 5.8H22.2" + T },
            { f: "#1a1918", low: true, front: true, d: "M18 30M18.55 24.73L18.62 23.91L17.95 23.79L17.73 24.58ZM20.22 25.54L20.5 24.77L19.89 24.48L19.47 25.18ZM21.94 26.36L22.22 25.59L21.61 25.29L21.19 26ZM23.49 27.35L23.97 26.68L23.45 26.23L22.85 26.8ZM23.55 28.97L24.37 29.08L24.52 28.41L23.73 28.16ZM22.12 29.77L22.41 29.95L23.07 29.95L22.93 29.54ZM20.26 29.75L20.34 29.95L21.02 29.95L21.1 29.75ZM18.36 29.75L18.44 29.95L19.12 29.95L19.2 29.75ZM16.45 29.75L16.53 29.95L17.21 29.95L17.29 29.75ZM14.55 29.75L14.63 29.95L15.31 29.95L15.39 29.75ZM12.74 29.45L12.59 29.95L13.25 29.95L13.54 29.67ZM12.19 27.81L11.41 28.07L11.56 28.73L12.37 28.63ZM13.41 26.57L12.81 26L12.3 26.45L12.78 27.12ZM15.13 25.85L14.71 25.14L14.09 25.44L14.37 26.21ZM16.85 25.03L16.43 24.32L15.81 24.62L16.09 25.39Z" }, { f: K, s: "#1a1918", w: 0.3, low: true, front: true, d: "M18 30M17.25 24.62L17.54 24.51L17.84 24.46L18.16 24.46L18.46 24.51L18.75 24.62L22.95 26.62L23.66 27.23L23.95 28.12L23.74 29.03L23.1 29.7L22.2 29.95L13.8 29.95L12.9 29.7L12.26 29.03L12.05 28.12L12.34 27.23L13.05 26.62Z" }, { f: H, low: true, front: true, d: "M18 30M17.53 25.21L17.71 25.14L17.9 25.1L18.1 25.1L18.29 25.14L18.47 25.21L22.67 27.21L23.12 27.59L23.3 28.15L23.17 28.72L22.77 29.14L22.2 29.3L13.8 29.3L13.23 29.14L12.83 28.72L12.7 28.15L12.88 27.59L13.33 27.21Z" },
            { f: G, s: K, w: 0.45, low: true, front: true, d: "M18 30" + oval(18, 26.25, 0.75, 0.75) + oval(14.1, 28.15, 0.95, 0.95) + oval(21.9, 28.15, 0.95, 0.95) },
            { f: B, s: E, w: 0.5, low: true, front: true, d: "M18 30M24 29.8L24 26.5L28.4 26.5L28.4 27.9Q31.8 27.7 32.4 29.1L32.4 29.8Z" }, { s: "#c89a70", w: 0.45, low: true, front: true, d: "M18 30M27.6 27.4L29 27.2M28 28.3L29.8 28M24.2 29.3L32.3 29.3" }, { s: V, w: 0.8, low: true, front: true, d: "M18 30M26.2 26.6L26.2 25" }, { f: S, s: V, w: 0.35, low: true, front: true, d: "M18 30M26.2 25.3Q23.6 25.8 22.8 24.2Q25.4 23.3 26.2 25.3ZM26.2 25.3Q27 23.3 29.8 24.1Q28.8 26 26.2 25.3Z" }] }; },
    // the slab robot: four upright steel slabs side by side round the whole body, narrow black seams between them, one small blank screen
    "cardamom-scone": () => { const M = "#7f8b94", L = "#c3ced4", D = "#48525a", E = "#12161a", T = "M8 2M22 5";
        return { name: "Tarts", tags: ["common"], fur: "#e0b886", shade: "#b08654", stripes: false,
        body: [{ f: E, d: "M8.9 -1.2H25.1V8.5H8.9Z" + T }, { f: M, s: E, w: 0.5, d: "M9 -2.1H12.6V8.9H9ZM13.1 -2.1H16.7V8.9H13.1ZM17.2 -2.1H20.8V8.9H17.2ZM21.3 -2.1H24.9V8.9H21.3Z" + T }, { f: L, d: "M9.3 -1.8H10V8.6H9.3ZM13.4 -1.8H14.1V8.6H13.4ZM17.5 -1.8H18.2V8.6H17.5ZM21.6 -1.8H22.3V8.6H21.6Z" + T }, { f: D, d: "M10 6.4H12.3V8.6H10ZM14.1 6.4H16.4V8.6H14.1ZM18.2 6.4H20.5V8.6H18.2ZM22.3 6.4H24.6V8.6H22.3Z" + T },
            { f: "#0a1014", s: L, w: 0.35, d: "M14.2 -0.7H16.4V4H14.2Z" + T }, { s: "#9fe0ea", w: 0.45, d: "M14.8 0.5H15.8M14.8 1.7H15.4" + T },
            { f: "#e0b886", d: "M8.6 9.5Q9.4 8.3 12 7.9L12.5 8.3L13.2 7.7Q16 7.4 18.4 7.6L18.9 8.1L19.7 7.7Q22.6 7.9 24.9 9.5Z" + T }] }; },
    // the cousin who is all hair: long straight strands from the crown to the ankles, a brown bowler, round dark glasses pushed up
    "cardamom-roll": () => { const H = "#b9823e", D = "#7c5222", L = "#dcae68", B = "#5a3a22", K = "#2e1c0e";
        return { name: "Cousin Kitt", tags: ["common"], fur: H, shade: "#94652c", stripes: false,
        body: [{ f: H, s: D, w: 0.45, uv: true, low: true, over: true, d: "M-1.6 -0.6H5H10H15H19Q20.2 6 19.8 12L19.2 17.4L18 15.8L17 17.8L15.6 16L14.2 18L12.8 16.2L11.2 18L9.8 16.1L8.2 17.9L6.8 16.2L5.2 17.8L3.8 16L2.4 17.6L1 15.8L-0.4 17.2L-1.6 15.6V6Z" },
            { s: D, w: 0.45, uv: true, low: true, over: true, d: "M0.8 0Q0.2 8 0.9 15.6M3.8 -0.2Q3.4 8 3.8 15.8M6.8 -0.3Q6.6 8 6.8 16M9.8 -0.3Q9.8 8 9.8 16M12.8 -0.3Q13 8 12.8 16M15.6 -0.2Q16.2 8 15.6 15.8M18 0.2Q18.8 8 18.2 15.6" }, { s: L, w: 0.5, uv: true, low: true, over: true, d: "M2.3 -0.2Q1.8 8 2.3 16.4M5.3 -0.3Q5 8 5.3 16.8M8.3 -0.3Q8.2 8 8.3 16.8M11.3 -0.3Q11.4 8 11.3 16.8M14.2 -0.3Q14.7 8 14.2 16.8M16.9 0Q17.6 8 17 16.6" }],
        top: [{ f: H, d: "M1 3Q-0.9 5.6 -1.3 9L-1.7 12.43L-0.6 12.01L0.3 12.68L1.4 12.05L2.6 12.72L3.8 12.09L5 12.72L6.5 12.09L8 12.72L9.2 12.09L10.4 12.72L11.6 12.05L12.7 12.68L13.6 12.01L14.7 12.43L14.3 9Q13.9 5.6 12 3ZM6.5 5Q8 4.6 9.6 4.9Q11.4 5.6 11.2 7.2Q10.4 8.8 8.2 8.9Q7.8 10.3 6.5 10.4Q5.2 10.3 4.8 8.9Q2.6 8.8 1.8 7.2Q1.6 5.6 3.4 4.9Q5 4.6 6.5 5Z" },
            { s: D, w: 0.45, d: "M1 3Q-0.9 5.6 -1.3 9L-1.7 12.43M12 3Q13.9 5.6 14.3 9L14.7 12.43M2 3.2Q0.5 6.4 0.3 12.51M11 3.2Q12.5 6.4 12.7 12.51M2.3 8.6Q2.4 11.25 2.6 12.51M4.7 9.4Q4.8 11.42 5 12.51M8.3 9.4Q8.2 11.42 8 12.51M10.7 8.6Q10.6 11.25 10.4 12.51" }, { s: L, w: 0.45, d: "M1.3 4Q-0.4 7.4 -0.6 11.84M11.7 4Q13.4 7.4 13.6 11.84M6.5 11V12.01M3.6 9.4Q3.7 11.25 3.8 12.01M9.4 9.4Q9.3 11.25 9.2 12.01" },
            { f: B, s: K, w: 0.45, d: "M3.9 2.4Q3.4 -1.8 6.5 -1.9Q9.6 -1.8 9.1 2.4Q6.5 3.1 3.9 2.4Z" }, { s: K, w: 0.9, d: "M3.9 1.7Q6.5 2.4 9.1 1.7" }, { f: B, s: K, w: 0.45, d: "M2.6 2Q3 2.6 6.5 2.8Q10 2.6 10.4 2Q11 3.1 9.9 3.3Q6.5 3.9 3.1 3.3Q2 3.1 2.6 2Z" }, { s: "#8a6444", w: 0.45, d: "M5 -0.2Q5.3 -0.9 6.1 -1.1" }] }; },
    // the wise one: a long crooked stick slung along the back, both ends to be seen, two gourds tied near its far end; three short dabs of paint on the brow
    "cinnamon-biscuit": () => { const W = "#8a5f36", D = "#3e2814", L = "#b98a58", G = "#e0a848", A = "#a8702a", E = "#3e2410", R = "#c43a2c", B = "#2f6fa8";
        return { name: "Rafikitty", tags: ["common"], fur: "#8f8a88", shade: "#67625f", stripes: false,
        body: [{ s: "#5a3a20", w: 1, uv: true, d: "M9.6 0.2Q9.9 4.8 9.5 9.6" }, { s: D, w: 2, uv: true, d: "M0.6 -0.9L3.6 -0.3L6 -1.1L10.4 -0.4L13 -1L17.4 -0.3L20.4 -1.1" }, { s: W, w: 1.2, uv: true, d: "M0.6 -0.9L3.6 -0.3L6 -1.1L10.4 -0.4L13 -1L17.4 -0.3L20.4 -1.1" }, { s: L, w: 0.4, uv: true, d: "M1 -1.2L3.6 -0.6L5.9 -1.4L10.4 -0.7L12.9 -1.3L17.2 -0.6" },
            { s: "#e8d8b0", w: 0.5, uv: true, front: true, d: "M12.2 -1.6L12.5 0.4L11.3 2M13.6 -1.6L13.8 0.4L15.4 2.4" },
            { f: G, s: E, w: 0.5, uv: true, front: true, d: "M10.7 1.6H11.9Q11.9 3 12.7 3.9Q13.8 5.6 12.7 7Q11.2 8.2 9.7 7Q8.7 5.6 9.9 3.9Q10.7 3 10.7 1.6Z" }, { f: A, s: E, w: 0.5, uv: true, front: true, d: "M14.9 2.2H16.1Q16.1 3.5 16.9 4.3Q18.1 5.9 17 7.3Q15.6 8.4 14.1 7.3Q13.1 5.9 14.2 4.3Q14.9 3.5 14.9 2.2Z" }, { f: "#f6d48a", uv: true, front: true, d: oval(10.6, 5.4, 0.5, 0.9) + oval(15, 5.8, 0.45, 0.8) }],
        top: [{ s: R, w: 0.9, d: "M6.5 1.5V3.5" }, { s: B, w: 0.9, d: "M4.7 2.1L4.9 3.8" }, { s: B, w: 0.9, d: "M8.3 2.1L8.1 3.8" }] }; },
    // the map seller: a green suit, a hood with a red pointed tip between the ears, one red balloon on a short slack string over the back; a rolled map on the floor
    "cinnamon-cake": () => { const G = "#3f8a4a", D = "#1f5228", L = "#78b87e", R = "#d8342c", K = "#7c1612", H = "#ff9a8c", P = "#ecd8a4", A = "#9a7838", W = "#f4ecd8", E = "#4a3414", T = "M8 2M22 5";
        return { name: "Kitingle", tags: ["common"], fur: "#c9a688", shade: "#947458", stripes: false, legs: [D, G], sleeves: true,
        body: [{ f: G, s: D, w: 0.4, uv: true, low: true, d: "M-0.6 -0.6H5H10H15H17.4Q18.4 5 17.6 10.4L12 11.2L6 11.4L-0.6 10.8Z" }, { s: L, w: 0.5, uv: true, d: "M2 0.2H7.6" }, { s: E, w: 1.2, uv: true, d: "M12.4 -0.5Q12.9 5 12.4 10M5.6 -0.5Q5.9 5 5.6 10.2M5.8 3.4H12.6" }, { f: "#d8a830", s: E, w: 0.35, uv: true, d: "M8.2 2.5H10V4.3H8.2Z" },
            { s: "#6a5638", w: 0.55, d: "M14.2 5Q12.6 -0.8 15 -2.2Q17.2 -3.2 16.3 -5" + T }, { f: R, s: K, w: 0.5, d: "M16.3 -5.2Q11.9 -7.4 12.1 -11Q12.5 -14.8 16.3 -14.9Q20.1 -14.8 20.5 -11Q20.7 -7.4 16.3 -5.2Z" + T }, { f: R, s: K, w: 0.4, d: "M15.5 -4.3L16.3 -5.4L17.1 -4.3Z" + T }, { f: H, o: 0.85, d: "M13.7 -11.6Q14 -13.5 15.5 -13.7Q14.9 -12.3 14.9 -10.7Q13.9 -10.3 13.7 -11.6Z" + T },
            { f: P, s: E, w: 0.5, low: true, front: true, d: "M18 30M14.6 26.5H26.4V29.7H14.6Z" }, { f: P, s: E, w: 0.5, low: true, front: true, d: "M18 30" + oval(14.6, 28.1, 1.1, 1.6) }, { s: A, w: 0.4, low: true, front: true, d: "M18 30M14.9 28.9Q13.8 28.6 14.1 27.7Q14.6 27 15.1 27.7M16.6 27.4H25.6M16.6 28.7H25.6" }, { s: R, w: 1, low: true, front: true, d: "M18 30M20.8 26.5V29.7" }],
        behind: [{ f: G, s: D, w: 0.5, d: "M6.5 1Q12.9 1.1 13.1 6.8Q12.9 12.3 6.5 12.5Q0.1 12.3 -0.1 6.8Q0.1 1.1 6.5 1Z" }],
        top: [{ f: G, s: D, w: 0.4, d: "M1.2 4.6Q0.2 6.4 0.5 8.4Q1.2 11.4 4.2 12.4Q1.4 12.6 0 9.9Q-1 6.8 1.2 4.6ZM11.8 4.6Q12.8 6.4 12.5 8.4Q11.8 11.4 8.8 12.4Q11.6 12.6 13 9.9Q14 6.8 11.8 4.6Z" }, { f: G, s: D, w: 0.45, d: "M3.5 3.3Q3.6 -1.6 7 -3.4Q10.4 -4.9 13 -3.2Q10.6 -2.6 9.9 -0.6Q9.4 1.2 9.5 3.3Q6.5 2.2 3.5 3.3Z" }, { f: R, s: K, w: 0.45, d: "M10.5 -4.2Q14.6 -4.4 15.6 -0.6Q15.7 0.5 14.8 0.3Q13.4 -2 10.9 -1.9Q11.5 -3 10.5 -4.2Z" }, { s: L, w: 0.45, d: "M4.9 0.6Q5.5 -1.5 7.6 -2.5" }] }; },
    // the shopkeeper: an open-necked island shirt with big leaves, one round leaf with a fold on the brow; a tied money bag on the floor
    "cinnamon-swirl": () => { const B = "#2f93a8", D = "#175666", L = "#f4ead0", P = "#f2c84a", G = "#57a63a", V = "#2a641c", S = "#d6b27a", A = "#8a6430", E = "#3e2a10";
        return { name: "Tom Nap", tags: ["common"], fur: "#a5744a", shade: "#744c2c", stripes: false,
        body: [{ f: B, s: D, w: 0.4, uv: true, low: true, d: "M-0.6 -0.6H5H10H15H17Q17.8 5 17 9.8L12 10.6L6 10.8L-0.6 10.4Z" }, { f: L, uv: true, d: "M5.2 7.4Q4.13 5.97 5.03 4.08Q6.09 2.49 7.97 2.2Q8.77 3.92 8.05 5.69Q6.98 7.49 5.2 7.4ZM9.2 1.7Q10.59 0.73 12.35 1.65Q13.82 2.7 14.03 4.49Q12.38 5.2 10.73 4.45Q9.06 3.39 9.2 1.7Z" }, { f: P, uv: true, d: "M14.6 8.6Q13.34 7.33 13.97 5.34Q14.8 3.62 16.61 3.07Q17.65 4.66 17.18 6.51Q16.38 8.44 14.6 8.6Z" }, { s: D, w: 0.35, uv: true, d: "M5.6 6.65L7.39 3.29M6.23 5.47L5.91 4.44M6.54 4.88L7.57 4.57M9.9 2.1L13.02 3.9M10.99 2.73L11.98 2.47M11.54 3.05L11.8 4.03M14.89 7.8L16.19 4.23M15.35 6.55L14.89 5.57M15.57 5.92L16.55 5.47" },
            { f: L, s: D, w: 0.35, uv: true, d: "M-0.6 -0.7H3.4L3.8 1.2L2.2 2.6L-0.6 1.8Z" },
            { f: S, s: E, w: 0.5, low: true, front: true, d: "M18 30M17.3 26.3Q13.9 27.1 13.9 28.9Q13.9 29.8 15 29.8H22.6Q23.7 29.8 23.7 28.9Q23.7 27.1 20.3 26.3Z" }, { f: S, s: E, w: 0.5, low: true, front: true, d: "M18 30M17.3 25.9L16 24.3Q17.4 24.8 18 24.2Q18.8 24.8 19.6 24.2Q20.4 24.8 21.6 24.4L20.3 25.9Z" }, { s: "#a83a2c", w: 0.8, low: true, front: true, d: "M18 30M17 26.1H20.6" }, { s: A, w: 0.45, low: true, front: true, d: "M18 30M16.4 27.4Q15.3 28 15.3 29M21 27.3Q22.2 28 22.3 29M18.8 27V28.2" }],
        leg: [{ up: true, uv: true, hind: false, f: B, d: "M-3 -4H24V8H-3Z" }, { up: true, uv: true, hind: false, s: D, w: 0.6, d: "M-3 8H24" }],
        top: [{ f: G, s: V, w: 0.45, d: "M6.68 4.42Q4.7 4.48 4.4 2.92Q4.28 1.3 5.9 0.82Q7.58 0.46 8.66 1.42Q9.5 2.56 8.6 3.7L7.82 3.34L7.76 4.24Q7.22 4.48 6.68 4.42Z" }, { s: V, w: 0.5, d: "M7.1 4.6Q6.8 2.92 8 1.48M6.98 3.58L5.42 2.92M7.16 2.74L6.02 1.72" }, { s: "#9ad07a", w: 0.4, d: "M5.06 2.44Q5.24 1.66 6.14 1.3" }] }; },
};
for (const id in recast) {
    const r = recast[id]();
    if (r.tags) // the sets were read from the tags above: it leaves each set whose tags it no longer carries
        sets.forEach(st => { if (!st.tags.every(t => r.tags.includes(t))) st.skins = st.skins.filter(x => x !== id); });
    Object.assign(byId[id], r);
}
// accessories with a reference of their own; gear's plain ones of the same name stay on the skins
const kit = {
    // the basement adventurer's: a trucker cap, its foam front left blank, the back of mesh, the peak bent
    cap: c => ({ top: [{ f: c, d: "M2.9 5Q2.6 -0.7 6.6 -0.9Q10.4 -0.7 10.7 5Z" }, { s: darker(c, 0.35), w: 0.3, d: "M8.5 0.3Q9.3 2 9.2 4.8M7.7 1.5H9.3M7.8 3.1H9.8" }, { f: "#f2ecde", d: "M2.9 5Q2.6 -0.7 6.6 -0.9Q7.9 1.8 7.6 5Z" },
        { f: c, d: ell(6.6, -1, 0.75, 0.4) }, { f: c, s: darker(c, 0.4), w: 0.25, d: "M-1.7 6.3Q-0.6 4 2.8 4L8 4.6Q8.2 5.4 7.6 5.6Q3 4.9 0.2 6.2Q-0.9 6.8 -1.7 6.3Z" }] }),
    // the overgrown elf's: a felt cone with a turned-up band and one feather
    elfhat: c => ({ top: [{ f: c, d: "M2.8 4.4Q4.2 0.2 6.2 -2.6Q7.4 -4.2 9 -4.4Q10 -4.3 9.4 -3.5Q9 -2.8 9.3 -1.4Q9.7 1.6 10.7 4.4Z" }, { f: darker(c, 0.2), d: "M9 -4.4Q10 -4.3 9.4 -3.5Q9 -2.8 9.3 -1.4Q9.7 1.6 10.7 4.4H8.8Q7.6 -1 9 -4.4Z" },
        { f: "#f4efe2", s: "#8a7c64", w: 0.25, d: "M8.7 4Q8.8 0 11.7 -2.8Q12.6 0.8 9.7 4.2ZM9.2 3.9Q10 0.6 11.5 -2" }, { f: "#e8bc48", s: "#8a6420", w: 0.25, d: "M2.1 3.2Q6.6 4.4 11.2 3.2L10.9 5.3Q6.6 6.2 2.4 5.3Z" }] }),
    // the greenhouse pair: big uneven balls of fur on a worn band
    earmuffs: c => ({ top: [{ s: "#3e2c1e", w: 1.2, d: "M1.5 4.6C1.5 -0.8 11.7 -0.8 11.7 4.6" }, { s: "#8a6444", w: 0.7, d: "M1.5 4.6C1.5 -0.8 11.7 -0.8 11.7 4.6" },
        { f: darker(c, 0.25), d: tuft(0.8, 4.9, 2) + tuft(12.2, 4.9, 2) }, { f: mix(c, "#2a2420", 0.06), d: tuft(0.7, 4.55, 1.6) + tuft(12.1, 4.55, 1.6) }, { s: mix(c, "#ffffff", 0.45), w: 0.35, d: "M0.1 4.1Q0.2 3.5 0.8 3.3M1.3 4.7Q1.5 4.2 1.9 4.1M11.3 4.1Q11.4 3.5 12 3.3M12.5 4.7Q12.7 4.2 13.1 4.1" }] }),
    // the outlaw's last hat: a pinched crown, a wide brim rolled up at the sides, a band of rope
    cowboy: c => ({ top: [{ f: darker(c, 0.3), d: "M-1.9 1.5Q-1 3 2.6 3.5Q6.4 4.2 10.4 3.4Q13.6 2.8 14.5 0.9Q15.1 0.6 14.9 1.7Q13.4 5 6.5 5.4Q-0.4 5.3 -2.3 2.6Q-2.5 1.4 -1.9 1.5Z" },
        { f: c, d: "M3.1 3.9Q2.8 0.2 3.7 -1.4Q4.6 -2.4 5.9 -1.6Q7.3 -2.5 8.7 -1.4Q9.9 0.2 9.9 3.9Q6.4 4.6 3.1 3.9Z" }, { f: darker(c, 0.2), d: "M5.9 -1.6Q7.3 -2.5 8.7 -1.4Q9.9 0.2 9.9 3.9L7.9 4.2Q8 0.6 5.9 -1.6Z" },
        { s: darker(c, 0.5), w: 1, d: "M3 3.1Q6.4 3.9 9.9 3" }, { s: "#dcc49a", w: 0.65, d: "M3 3.1Q6.4 3.9 9.9 3" }, { s: lighter(c, 0.25), w: 0.35, d: "M-1.9 1.9Q-0.9 3.4 2.6 4" }] }),
    // the forest spirit's: two beams with many tines, bare bone whatever the colour
    antlers: () => ({ top: [{ s: "#6e5c40", w: 1.35, d: "M5.3 3.4Q4.7 1 3.1 -0.6Q1.3 -2.2 1.5 -5.6M7.5 3.4Q8.1 1 9.7 -0.6Q11.5 -2.2 11.3 -5.6" }, { s: "#6e5c40", w: 1.05, d: "M4.4 0.9L5.5 -1.6M3 -0.7L0.2 -1M1.8 -2.4L3.7 -4.3M1.5 -3.6L-0.6 -5.2M8.4 0.9L7.3 -1.6M9.8 -0.7L12.6 -1M11 -2.4L9.1 -4.3M11.3 -3.6L13.4 -5.2" },
        { s: "#e8dcc0", w: 0.85, d: "M5.3 3.4Q4.7 1 3.1 -0.6Q1.3 -2.2 1.5 -5.6M7.5 3.4Q8.1 1 9.7 -0.6Q11.5 -2.2 11.3 -5.6" }, { s: "#e8dcc0", w: 0.55, d: "M4.4 0.9L5.5 -1.6M3 -0.7L0.2 -1M1.8 -2.4L3.7 -4.3M1.5 -3.6L-0.6 -5.2M8.4 0.9L7.3 -1.6M9.8 -0.7L12.6 -1M11 -2.4L9.1 -4.3M11.3 -3.6L13.4 -5.2" }] }),
    // the night shift's: worn felt on a band, one ear bent over at its steel joint
    bunnyears: c => ({ top: [{ s: darker(c, 0.35), w: 0.8, d: "M1.9 5Q2.4 1.6 6.4 1.6T10.8 5" }, { f: "#e6dac8", s: "#8a7a66", w: 0.3, d: "M3.5 2.8Q2.2 -1 3.2 -4.6Q4 -6.4 4.9 -4.6Q6.2 -1 5.3 2.4Z" }, { f: c, d: "M4 1.8Q3.3 -1 3.8 -3.8Q4.1 -4.6 4.4 -3.8Q5.2 -1 4.7 1.6Z" },
        { f: "#e6dac8", s: "#8a7a66", w: 0.3, d: "M7.3 2.4Q6.9 0.4 7.4 -1.6L9.6 -1.2Q9.8 0.8 9.1 2.8Z" }, { f: "#e6dac8", s: "#8a7a66", w: 0.3, d: "M7.6 -2Q9.8 -4.4 13.6 -2.9Q14.4 -2.4 13.6 -2Q11.6 -0.9 9.4 -0.9Z" }, { f: c, d: "M9.3 -2.2Q11 -3.1 12.9 -2.5Q11.4 -1.7 9.8 -1.6Z" },
        { f: "#b8bcc4", s: "#4a4e56", w: 0.3, d: ell(8.5, -1.5, 0.85, 0.85) }, { s: "#4a4e56", w: 0.35, d: "M8 -1.2L9 -1.8" }] }),
    // the wild king's: cut from card, its seam glued over, one point bent down
    papercrown: c => ({ top: [{ f: mix(c, "#fff0d0", 0.4), s: darker(c, 0.3), w: 0.3, d: "M2.4 4.7L2 -0.6L4 1.7L5.3 -1.9L7 1.5L10.2 1.3L11.3 -0.9L10.7 4.7Q6.5 5.5 2.4 4.7Z" }, { f: mix(c, "#fff0d0", 0.15), d: "M9.9 2.4L10.8 1.6L10.7 4.7L9.7 4.9Z" }, { f: "#f4ead6", s: darker(c, 0.3), w: 0.28, d: "M6.9 1.5L10.2 1.3L8.8 3.6Z" },
        { s: darker(c, 0.15), w: 0.35, d: "M2.7 4Q6.5 4.8 10.4 4" }] }),
    // the village's: a cloth band knotted behind, a steel plate with four rivets, nothing on it
    headband: c => ({ top: [{ f: darker(c, 0.25), d: "M10.8 3.7L14.6 5.2L14 6.4L10.8 5ZM10.8 4.2L13.3 7.4L12.2 8L10.4 5.2Z" }, { f: c, d: "M1.5 3.3Q6.5 1.9 11.5 3.3V5.3Q6.5 3.9 1.5 5.3Z" },
        { f: "#c4c9d1", s: "#4a4e56", w: 0.35, d: "M3.5 2.2Q6.6 1.4 9.6 2.2V4.9Q6.6 4.1 3.5 4.9Z" }, { s: "#eef1f5", w: 0.35, d: "M4.3 2.7Q6.6 2.1 8.8 2.7" }, { f: "#4a4e56", d: ell(4.2, 3.9, 0.27, 0.27) + ell(8.9, 3.9, 0.27, 0.27) + ell(4.2, 2.9, 0.27, 0.27) + ell(8.9, 2.9, 0.27, 0.27) }] }),
    // the endless one: wound twice, bands of uneven width; its long end runs over the back and drags on the floor behind the cat
    scarf: c => ({ body: [{ f: c, s: darker(c, 0.45), w: 0.3, uv: true, d: "M-0.6 4.24L0.71 2.9L2.02 1.82L3.34 0.99L4.65 0.41L5.96 0.08L7.28 0L8.59 0L9.9 0L11.21 0L12.53 0L13.84 0L15.15 0L16.46 0L17.77 0L19.09 0L20.4 0L20.65 1.75L19.34 1.75L18.02 1.75L16.71 1.75L15.4 1.75L14.09 1.75L12.78 1.75L11.46 1.75L10.15 1.75L8.84 1.75L7.53 1.75L6.21 1.83L4.9 2.16L3.59 2.74L2.27 3.57L0.96 4.65L-0.35 5.99Z" }, { f: "#e8c060", uv: true, d: "M2.6 1.6L3.55 1.05L4.5 0.64L4.75 2.03L3.8 2.44L2.85 2.99ZM8.6 0.18L9.55 0.18L10.5 0.18L10.75 1.57L9.8 1.57L8.85 1.57ZM14.6 0.18L15.55 0.18L16.5 0.18L16.75 1.57L15.8 1.57L14.85 1.57Z" }, { f: darker(c, 0.35), uv: true, d: "M5.6 0.32L6.55 0.19L7.5 0.18L7.75 1.57L6.8 1.58L5.85 1.71ZM11.6 0.18L12.55 0.18L13.5 0.18L13.75 1.57L12.8 1.57L11.85 1.57ZM17.6 0.18L18.55 0.18L19.5 0.18L19.75 1.57L18.8 1.57L17.85 1.57Z" }, { s: c, w: 0.4, uv: true, d: "M20.5 0.4H21.9M20.6 1H22M20.7 1.6H22" }],
        top: [{ f: c, s: darker(c, 0.45), w: 0.3, d: "M1.9 9.8Q6.5 12.4 11.1 9.8Q12 11.6 11.5 13Q6.5 15.6 1.4 13Q1 11.4 1.9 9.8Z" }, { f: "#e8c060", d: "M3.6 10.6L5 11L4.8 14.4L3.2 13.9ZM9 10.8L9.7 10.5L10.2 13.8L9.3 14.1Z" }, { f: darker(c, 0.35), d: "M6.4 11.2H8L8.1 14.4H6.5Z" },
            { s: darker(c, 0.45), w: 0.35, d: "M1.5 11.5Q6.5 14.1 11.6 11.5" }] }),
    // the pocket robot's: a big round bell with its ridge and slit on a thin collar
    bell: c => ({ top: [{ s: darker(c, 0.3), w: 1, d: "M2.2 10.3Q6.4 12.2 10.6 10.3" }, { s: c, w: 0.65, d: "M2.2 10.3Q6.4 12.2 10.6 10.3" }, { f: "#f0c23c", s: "#7a5410", w: 0.35, d: ell(6.4, 12.65, 1.7, 1.6) },
        { s: "#7a5410", w: 0.35, d: "M4.75 12.3Q6.4 12.9 8.05 12.3" }, { f: "#4a3410", d: ell(6.4, 13.35, 0.38, 0.33) }, { s: "#4a3410", w: 0.3, d: "M6.4 13.5V14.2" }, { s: "#fff2c0", w: 0.4, d: "M5.3 11.8Q5.7 11.4 6.3 11.4" }] }),
    // the mixtape pair: a thin steel bow, round foam pads, a cable with its plug
    headphones: (c, pad = mix(c, "#2a2420", 0.06)) => ({ top: [{ s: "#3a3e46", w: 0.8, d: "M1.9 6C1.8 -1.5 11.4 -1.5 11.3 6" }, { s: "#c8d0d8", w: 0.4, d: "M1.9 6C1.8 -1.5 11.4 -1.5 11.3 6" }, { f: "#3a3e46", d: "M1.3 3.2H2.7V5H1.3ZM10.5 3.2H11.9V5H10.5Z" },
        { s: "#2a2420", w: 0.4, d: "M11.6 8.4Q13.4 10.4 12.2 12.6" }, { s: "#f2ecde", w: 0.55, d: "M12.2 12.6L11.9 13.5" }, { f: pad, s: darker(c, 0.45), w: 0.35, d: ell(1.7, 6.8, 1.6, 1.8) + ell(11.5, 6.8, 1.6, 1.8) }, { f: darker(c, 0.35), d: ell(1.7, 6.8, 0.7, 0.8) + ell(11.5, 6.8, 0.7, 0.8) }] }),
    // the deep sea crew's: a short knitted cap, its fold turned high, a small bobble
    beanie: c => ({ top: [{ f: lighter(c, 0.15), s: darker(c, 0.4), w: 0.25, d: tuft(6.6, -2, 0.85) }, { f: c, s: darker(c, 0.4), w: 0.3, d: "M2.6 3.4Q2.6 -1.5 6.6 -1.6Q10.5 -1.5 10.5 3.4Z" }, { s: darker(c, 0.22), w: 0.3, d: "M4.3 1.4Q4.4 -0.4 5.5 -1.1M6.6 1V-1.1M8.9 1.4Q8.8 -0.4 7.7 -1.1" },
        { f: lighter(c, 0.1), s: darker(c, 0.4), w: 0.3, d: "M2 2Q6.5 0.6 11.1 2L11 5Q6.5 3.7 2.1 5Z" }, { s: darker(c, 0.25), w: 0.3, d: "M3.3 2.2V4.2M4.6 1.9V3.9M5.9 1.7V3.8M7.2 1.7V3.8M8.5 1.9V3.9M9.8 2.2V4.2" }] }),
    // the straw hat captain's: a round crown, a wide brim coming apart at its edge, a broad band
    straw: c => ({ top: [{ f: "#e6c36c", s: "#8a6a2c", w: 0.3, d: "M-2.7 3.3L-1.6 3L-2 2.4Q1.4 1.5 6.5 1.5T14.9 2.4L14.6 3L15.7 3.4L14.5 3.8L14.8 4.4L13.4 4.6Q10.4 5.5 6.5 5.5Q2 5.5 -0.6 4.7L-1 5.2L-1.7 4.4L-2.7 4.3L-1.7 3.8Z" }, { s: "#b88f3e", w: 0.25, d: "M-0.3 3.6Q2.6 4.7 6.5 4.7T13.3 3.6" },
        { f: "#f0d184", s: "#8a6a2c", w: 0.3, d: "M2.9 3.4Q2.6 -2 6.5 -2.1Q10.4 -2 10.1 3.4Q6.5 4.4 2.9 3.4Z" }, { s: "#b88f3e", w: 0.25, d: "M3.4 0.2Q6.5 1.2 9.6 0.2M4.3 -1.1Q6.5 -0.3 8.7 -1.1" }, { f: c, s: darker(c, 0.4), w: 0.25, d: "M2.85 1.5Q6.5 2.6 10.15 1.5V3.5Q6.5 4.5 2.85 3.5Z" }] }),
    // the May queen's: a thick, uneven ring of big and small flowers, its leaves hanging down at the sides
    flowers: c => ({ top: [{ f: "#4f7f3c", s: "#2f5226", w: 0.25, d: "M1.6 3.4Q-0.6 4.8 -0.3 7.4Q1.8 6.6 2.5 4.2ZM2.6 4Q1.2 5.6 1.9 7.6Q3.5 6.4 3.5 4.3ZM11.4 3.4Q13.6 4.8 13.3 7.4Q11.2 6.6 10.5 4.2Z" }, { f: "#6a9a4a", s: "#2f5226", w: 0.25, d: "M1.4 4.2Q1 0.6 4.4 0.2Q6.6 -1 8.8 0.2Q12 0.6 11.6 4.2Q9.4 2.6 6.5 2.6T1.4 4.2Z" },
        { f: c, s: darker(c, 0.4), w: 0.2, d: posy(2.2, 2.9, 1.6) + posy(10.9, 2.7, 1.5) }, { f: "#fbf6ea", s: "#a89c84", w: 0.2, d: posy(4.6, 1, 1.35) + posy(8.9, 0.8, 1.25) }, { f: lighter(c, 0.35), s: darker(c, 0.3), w: 0.2, d: posy(6.8, 0.7, 1.75) },
        { f: "#e8b53c", d: ell(2.2, 2.9, 0.5, 0.5) + ell(10.9, 2.7, 0.48, 0.48) + ell(4.6, 1, 0.42, 0.42) + ell(8.9, 0.8, 0.4, 0.4) + ell(6.8, 0.7, 0.55, 0.55) }] }),
    // the little chef's: very tall and slumped to one side, its cloth in folds over a plain band
    toque: () => ({ top: [{ f: "#fbf8f2", s: "#8f8778", w: 0.32, d: "M3.3 2.6Q2.6 0.6 2.9 -1.4Q1.5 -2.6 2.9 -3.9Q3.5 -5.5 5.5 -4.9Q7.4 -6.5 9.5 -5.1Q12 -5.6 13 -3.6Q15 -2.3 13.7 -0.6Q12.9 0.8 11.3 0.1Q10.2 1 9.8 2.6Z" }, { f: "#ddd8cf", d: "M9.8 2.6Q10.2 1 11.3 0.1Q12.9 0.8 13.7 -0.6Q14.2 -1.3 14.1 -2Q12.9 -0.6 11.1 -1.2Q9 -0.2 8.2 2.6Z" },
        { s: "#b8b0a2", w: 0.3, d: "M4.6 2.2Q4.1 0 4.5 -2.2M6.3 2.2Q6.2 -0.6 7.2 -3M7.8 2.2Q8.2 -0.4 10.3 -2.2M5.5 -4.9Q6 -4.3 5.9 -3.6M9.5 -5.1Q9.5 -4.5 9.9 -4" }, { f: "#fffdf8", s: "#8f8778", w: 0.32, d: "M2.9 2.2Q6.6 1.1 10.3 2.2L10.2 4.9Q6.6 3.8 3 4.9Z" }] }),
    // the borrowed one: long and thin, its tip bent twice, the worn fur band mended with a patch
    santa: () => ({ top: [{ f: "#c0392b", s: "#5e1610", w: 0.3, d: "M2.8 3.6Q3.6 -0.8 5.6 -3.4Q7 -5.5 8.9 -5.4L11.6 -3.9L13.7 -4.9L14.3 -3.9L11.8 -2.2L9 -3.3Q8.7 -1.2 9.6 0.6Q10.3 2 10.5 3.6Z" }, { f: "#932a1f", d: "M8.9 -5.4L11.6 -3.9L11.8 -2.2L9 -3.3ZM9 -3.3Q8.7 -1.2 9.6 0.6Q10.3 2 10.5 3.6H8.7Q7.4 -0.4 9 -3.3Z" },
        { f: "#f6f1e6", s: "#8f8778", w: 0.28, d: tuft(14.6, -3.9, 1.05) }, { f: "#f6f1e6", s: "#8f8778", w: 0.3, d: "M1.7 3.1Q2.6 2 4 2.5Q5.2 1.6 6.5 2.2Q7.9 1.6 9 2.5Q10.5 2 11.3 3.1Q12 4.3 11 5.3Q9.8 5.8 8.8 5Q7.6 5.5 6.5 4.8Q5.3 5.5 4.2 5Q3.2 5.8 2 5.3Q1 4.3 1.7 3.1Z" },
        { f: "#8f9a86", s: "#3f463a", w: 0.25, d: "M7.4 2.5L9.7 2.8L9.5 4.9L7.3 4.6Z" }, { s: "#3f463a", w: 0.25, d: "M7 3.2H7.8M7 4H7.8M9.2 3.5H10M9.1 4.3H9.9" }] }),
    // the green one's: a wide flat brim, a very tall crown of ribbed cloth, its point just bent
    witch: c => ({ top: [{ f: "#2a2230", s: "#0e0a12", w: 0.3, d: "M-3 3.7Q1.4 2.4 6.5 2.4T16 3.7Q15.4 5.3 6.5 5.5T-3 3.7Z" }, { f: "#3a3142", s: "#0e0a12", w: 0.3, d: "M2.9 3.5Q4.3 -0.4 5.3 -4Q5.9 -6.4 7.6 -6.6Q9.3 -6.6 9.9 -5.6Q8.4 -5.5 8.4 -4Q8.8 -0.4 10.2 3.5Q6.5 4.6 2.9 3.5Z" },
        { s: "#5e5369", w: 0.3, d: "M3.9 1Q6.6 1.9 9.3 1M4.6 -1Q6.7 -0.2 8.8 -1M5.2 -3Q6.8 -2.3 8.4 -3M5.7 -4.8Q6.9 -4.2 8.3 -4.8" }, { f: c, s: darker(c, 0.5), w: 0.25, d: "M3.3 2.2Q6.5 3.2 9.8 2.2L10.2 3.6Q6.5 4.7 2.9 3.6Z" }, { s: "#5e5369", w: 0.3, d: "M-1.9 3.9Q1.6 4.9 6.5 4.9T14.9 3.9" }] }),
    // the tea party's: a crown wider at its top than at its brim, a blank card tucked in the band
    tophat: c => ({ top: [{ f: "#4a3a46", s: "#1a1218", w: 0.3, d: "M0.2 2.5Q1.6 3.7 6.5 3.7T12.9 2.5Q13.9 2.8 13 4Q10.8 5.6 6.5 5.6T0.1 4Q-0.8 2.8 0.2 2.5Z" }, { f: "#5c4957", s: "#1a1218", w: 0.3, d: "M3.5 3.7Q3.4 -0.6 2.1 -4.6Q6.5 -3.7 11 -4.6Q9.7 -0.6 9.6 3.7Q6.5 4.6 3.5 3.7Z" }, { f: "#45353f", d: "M8.5 -4.2Q9.9 -4.3 11 -4.6Q9.7 -0.6 9.6 3.7L7.9 4.1Q7.9 0 8.5 -4.2Z" },
        { f: "#6f5a69", s: "#1a1218", w: 0.3, d: ell(6.55, -4.6, 4.45, 0.85) }, { f: c, s: darker(c, 0.45), w: 0.25, d: "M3.45 1.3Q6.5 2.3 9.6 1.3V3.6Q6.5 4.5 3.5 3.6Z" }, ...stiff(8.6, 2, [{ f: "#f6efdc", s: "#6e624a", w: 0.28, d: "M7.9 -1.4L10.3 -0.7L9.4 2.9L7 2.2Z" }])] }),
    // the high king's: a plain gold band, gold leaves standing up from it for points
    crown: () => ({ top: [{ f: "#c8952a", s: "#6e4a10", w: 0.28, d: blade(4.3, 2.6, -14, 3.6, 1.1) + blade(8.8, 2.6, 14, 3.6, 1.1) }, { f: "#f0c444", s: "#6e4a10", w: 0.28, d: blade(2.9, 2.9, -20, 4.6, 1.3) + blade(10.2, 2.9, 20, 4.6, 1.3) }, { f: "#f0c444", s: "#6e4a10", w: 0.28, d: blade(6.55, 2.4, 0, 6, 1.5) },
        { s: "#8a6218", w: 0.28, d: "M6.55 1.9V-2.4M2.5 1.9L1.7 -0.7M10.6 1.9L11.4 -0.7" }, { f: "#e8b43a", s: "#6e4a10", w: 0.3, d: "M2.3 2.5Q6.5 1.3 10.8 2.5L10.6 4.9Q6.5 3.7 2.5 4.9Z" }, { s: "#fbe694", w: 0.35, d: "M2.9 3Q6.5 2 10.2 3" }] }),
    // the underworld prince's: stiff leaves of gold on two twigs, an ember red one between them here and there
    laurel: c => ({ top: [{ s: "#6e4a10", w: 0.7, d: "M1.6 5.8Q1.7 2.3 5.6 1.8M11.4 5.8Q11.3 2.3 7.4 1.8" }, { f: c, s: darker(c, 0.45), w: 0.25, d: blade(1.6, 5.2, 10, 2.5, 0.85) + blade(11.4, 5.2, -10, 2.5, 0.85) + blade(3.1, 2.5, 66, 2.5, 0.85) + blade(9.9, 2.5, -66, 2.5, 0.85) },
        { f: "#edbf40", s: "#6e4a10", w: 0.25, d: blade(1.6, 5.2, -32, 3.1, 0.95) + blade(11.4, 5.2, 32, 3.1, 0.95) + blade(2.1, 3.7, -2, 3.1, 0.95) + blade(10.9, 3.7, 2, 3.1, 0.95) + blade(3.1, 2.5, 24, 3.1, 0.95) + blade(9.9, 2.5, -24, 3.1, 0.95) + blade(4.5, 1.9, 44, 3.1, 0.95) + blade(8.5, 1.9, -44, 3.1, 0.95) }] }),
    // the island warrior's: one gold band rising to a single point, a red stone set in it
    tiara: c => ({ top: [{ f: "#e8b43a", s: "#6e4a10", w: 0.32, d: "M1.5 3.5Q3.4 2.6 4.8 2L6.5 -1.5L8.2 2Q9.6 2.6 11.5 3.5L11.3 5.6Q8.8 4.5 6.5 4.5T1.7 5.6Z" }, { s: "#fbe694", w: 0.35, d: "M2.1 4Q4 3.2 5.3 2.6L6.5 -0.2L7.7 2.6Q9 3.2 10.9 4" }, { f: c, s: darker(c, 0.5), w: 0.28, d: "M6.5 1.1L7.5 2.5L6.5 3.9L5.5 2.5Z" }] }),
    // the thorn queen's: tall, swept out and in again, bound in leather strips
    horns: c => ({ top: [{ f: "#4a4250", s: "#17121a", w: 0.32, d: "M2.3 4.5Q-0.9 1.8 -0.9 -1.9Q-0.7 -4.8 1.9 -6.6Q1.2 -3.6 2.3 -1.6Q3.5 0.6 5.5 2.6ZM10.7 4.5Q13.9 1.8 13.9 -1.9Q13.7 -4.8 11.1 -6.6Q11.8 -3.6 10.7 -1.6Q9.5 0.6 7.5 2.6Z" }, { f: "#332c38", d: "M2.3 4.5Q-0.9 1.8 -0.9 -1.9Q-0.7 -3.6 0.2 -4.9Q-0.2 -0.8 3.4 3.9ZM10.7 4.5Q9.9 4 9.6 3.9Q13.2 -0.8 12.8 -4.9Q13.7 -3.6 13.9 -1.9Q13.9 1.8 10.7 4.5Z" },
        { s: darker(c, 0.5), w: 0.85, d: "M0.9 3.2L4 1M-0.3 1.2L2.8 -0.9M-0.9 -1.3L1.7 -2.6M12.1 3.2L9 1M13.3 1.2L10.2 -0.9M13.9 -1.3L11.3 -2.6" }, { s: c, w: 0.45, d: "M0.9 3L3.9 0.9M-0.3 1L2.7 -1.1M12.1 3L9.1 0.9M13.3 1L10.3 -1.1" }] }),
    // the small unlucky one's: half a shell with a jagged edge, pulled down over the brow
    eggshell: c => ({ top: [{ f: mix("#fbf6ea", c, 0.1), s: "#7c705a", w: 0.35, d: "M1.1 4.9Q0.4 -3.1 6.5 -3.2Q12.6 -3.1 11.9 4.9L10.7 3.4L9.5 5.6L8.1 3.6L6.6 5.9L5.1 3.6L3.6 5.5L2.3 3.5Z" }, { f: mix("#e2d8c2", c, 0.12), d: "M9.2 -2.5Q12.5 -1 11.9 4.9L10.7 3.4L9.9 4.9Q11 0.8 9.2 -2.5Z" }, { s: "#9a8c70", w: 0.28, d: "M8.1 3.6L7.5 2.2L8.6 1.2L8 0.1M3.6 2.4L4.3 1.4" }, { s: "#ffffff", w: 0.6, d: "M2.9 0.6Q3.3 -1.1 4.8 -1.9" }] }),
    // the delivery witch's: one very large bow set on the crown of the head
    ribbon: c => ({ top: [{ f: c, s: darker(c, 0.5), w: 0.32, d: "M6.2 1Q3.4 -3.3 0.4 -2.7Q-1.5 -2.1 -1.5 0.7Q-1.5 3.7 0.4 4.2Q3.4 4.5 6.2 2.8ZM6.8 1Q9.6 -3.3 12.6 -2.7Q14.5 -2.1 14.5 0.7Q14.5 3.7 12.6 4.2Q9.6 4.5 6.8 2.8Z" },
        { f: darker(c, 0.25), d: "M6 1.9Q3 0.3 0.9 0.7Q2.8 2.3 6 2.5ZM7 1.9Q10 0.3 12.1 0.7Q10.2 2.3 7 2.5Z" }, { f: lighter(c, 0.1), s: darker(c, 0.5), w: 0.3, d: "M5.3 0.7Q6.5 0.1 7.7 0.7Q8.2 1.9 7.7 3.1Q6.5 3.7 5.3 3.1Q4.8 1.9 5.3 0.7Z" }] }),
    // the one under glass: a full rose behind the ear, one petal come loose and falling
    rose: c => ({ top: [{ f: "#4a7a3a", s: "#24381a", w: 0.25, d: "M8.6 1.9Q6.2 1.6 5.6 3.4Q7.8 4.1 9.3 2.9ZM10.6 3.4Q10.4 5.2 12 5.8Q13 4.4 12 3Z" }, { f: darker(c, 0.12), s: darker(c, 0.55), w: 0.28, d: "M12.4 1.6Q14.9 2 16 4.3Q16.2 6.2 14.2 6.1Q12.2 5.2 12.4 1.6Z" }, { f: c, s: darker(c, 0.55), w: 0.3, d: "M8.2 1.2Q7.4 -0.6 9 -1.7Q10 -2.9 11.6 -2.3Q13.4 -2.3 13.7 -0.5Q14.7 1 13.4 2.3Q12.6 3.8 10.9 3.5Q9 3.7 8.5 2.3Q8.1 1.8 8.2 1.2Z" },
        { f: darker(c, 0.25), d: ell(11, 0.2, 1.7, 1.5) }, { s: darker(c, 0.55), w: 0.3, d: "M11 0.6Q11.8 0.4 11.4 -0.3Q10.7 -0.8 10 -0.1Q9.6 1.1 10.8 1.5Q12.5 1.5 12.5 -0.1Q12 -1.6 10.3 -1.3M8.2 1.2Q9.4 2.8 10.9 3.5M13.7 -0.5Q13.7 1.5 12.2 2.2" }] }),
    // the one who cut her hair: a flowering plum twig on a small comb
    blossom: c => ({ top: [{ s: "#3c2618", w: 1, d: "M7.6 4.4Q9.4 2.2 11.4 1.2Q13.4 0 14 -2.8M10.6 1.6Q10.8 -0.8 9.6 -2.6" }, { s: "#7a5236", w: 0.55, d: "M7.6 4.4Q9.4 2.2 11.4 1.2Q13.4 0 14 -2.8M10.6 1.6Q10.8 -0.8 9.6 -2.6" }, { f: c, s: darker(c, 0.5), w: 0.28, d: ell(14.1, -3.2, 0.75, 0.85) + ell(12.3, -1.5, 0.6, 0.65) },
        { f: lighter(c, 0.45), s: darker(c, 0.4), w: 0.25, d: posy(9.5, 2.9, 2.1) + posy(13.1, 1.2, 1.9) + posy(9.5, -2, 1.75) }, { f: "#f2c14e", s: "#8a6218", w: 0.2, d: ell(9.5, 2.9, 0.6, 0.6) + ell(13.1, 1.2, 0.55, 0.55) + ell(9.5, -2, 0.5, 0.5) }] }),
    // the bus stop's: one big leaf laid over the head against the rain, held by a cord
    leafcrown: c => ({ top: [{ s: darker(c, 0.35), w: 0.8, d: "M1.9 5.1Q6.5 3.4 11.1 5.1" }, { s: c, w: 0.45, d: "M1.9 5.1Q6.5 3.4 11.1 5.1" }, { s: "#2c4a20", w: 0.95, d: "M11.4 -0.9Q13.2 -2.6 15.9 -2.5" }, { s: "#7fb25a", w: 0.5, d: "M11.4 -0.9Q13.2 -2.6 15.9 -2.5" },
        { f: "#5f9a45", s: "#2c4a20", w: 0.35, d: "M11.4 -0.9Q13.2 -2.1 14.4 -0.5Q15.3 2.4 12.2 4Q7.6 5.2 2.6 4.1Q-1 4 -3.6 7.4Q-4.2 2.4 -1 -0.7Q3.6 -4.3 9 -3.1Q11.4 -2.6 11.4 -0.9Z" }, { f: "#4c8236", d: "M11.4 -0.9Q4 -0.7 -3.6 7.4Q-1 4 2.6 4.1Q7.6 5.2 12.2 4Q15.3 2.4 14.4 -0.5Q13.2 -2.1 11.4 -0.9Z" }, { s: "#b9d98e", w: 0.35, d: "M11.4 -0.9Q3.6 -0.6 -3 6.4M7.9 -0.5Q6.6 -1.9 5.8 -2.9M4.4 0.6Q3 -0.8 2.2 -1.8M1.3 2.4Q0 1.4 -0.8 0.6M8.6 -0.6Q9.6 1.6 10.6 3.8M5.2 0.3Q6 2.4 6.8 4.1" }] }),
    // the mine digger's: a stub of wax strapped to the head, run down on every side; nobody may take it
    candle: c => ({ top: [{ s: darker(c, 0.5), w: 1.05, d: "M2.2 4.9Q2.6 3.8 4.4 3.5Q6.5 3.1 8.6 3.5Q10.4 3.8 10.8 4.9" }, { s: c, w: 0.65, d: "M2.2 4.9Q2.6 3.8 4.4 3.5Q6.5 3.1 8.6 3.5Q10.4 3.8 10.8 4.9" }, { f: "#f2e6c4", s: "#8a7a52", w: 0.32, d: "M4.3 0Q6.5 -0.9 8.7 0L8.9 2.4Q9.9 2.8 9.6 3.8Q9 4.5 8.2 3.9Q7.5 5.4 6.6 4.2Q5.7 4.9 5.2 3.9Q4 4.6 3.5 3.7Q3.4 2.8 4.2 2.4Z" }, { f: "#fff8e2", s: "#8a7a52", w: 0.28, d: ell(6.5, 0, 2.2, 0.65) },
        { s: "#c8b78c", w: 0.35, d: "M5.3 1V2.8M7.8 1.2V2.5" }, { s: "#3a2a20", w: 0.35, d: "M6.5 0V-1.1" }, { f: "#f08a24", s: "#9a4410", w: 0.25, d: "M6.5 -0.7Q4.9 -1.5 5.4 -3Q6.3 -3.9 6.3 -5.3Q8 -3.9 7.8 -2.1Q7.5 -0.9 6.5 -0.7Z" }, { f: "#ffe48a", d: "M6.5 -0.9Q5.8 -1.5 6.1 -2.3Q6.6 -2.8 6.7 -3.4Q7.4 -2.3 7.1 -1.5Q6.9 -1 6.5 -0.9Z" }] }),
    // the headless rider's: the cut-off top of a pumpkin with its stalk, ragged where the knife went
    pumpkin: () => ({ top: [{ f: "#f6c878", s: "#7a3c0c", w: 0.3, d: "M1.3 3.6L2.5 5.1L3.8 3.9L5.1 5.6L6.6 4.2L8 5.6L9.3 3.9L10.6 5.1L11.8 3.6Q6.5 1 1.3 3.6Z" }, { f: "#e07b28", s: "#7a3c0c", w: 0.35, d: "M1 3.5Q0.3 0.2 3.3 -1Q4.7 -1.8 6.5 -1.3Q8.3 -1.8 9.7 -1Q12.7 0.2 12 3.5L10.7 4.3L9.4 3.1L8 4.8L6.6 3.4L5.1 4.8L3.7 3.1L2.4 4.3Z" },
        { s: "#b0560f", w: 0.4, d: "M4.7 -1.2Q2.8 0.6 3.5 2.8M6.5 -1.2V3M8.3 -1.2Q10.2 0.6 9.6 2.8" }, { s: "#f6a95c", w: 0.45, d: "M2.2 1.6Q2.3 0.4 3.3 -0.2" }, { f: "#6b8a42", s: "#2f4220", w: 0.3, d: "M5.5 -0.9Q5.9 -2.6 5.2 -4L7 -4.7Q7.2 -2.8 7.9 -0.9Q6.6 -0.4 5.5 -0.9Z" }, { s: "#2f4220", w: 0.28, d: "M6.5 -1Q6.6 -2.8 6.1 -4.2" }] }),
    // the hopping gentleman's: a black turned-up rim, a silk crown with its knob, a blank yellow slip stuck to the front
    mandarin: c => ({ top: [{ f: c, s: darker(c, 0.5), w: 0.3, d: "M2.6 3Q3.4 -1.3 6.5 -1.5Q9.6 -1.3 10.4 3Z" }, { s: darker(c, 0.35), w: 0.3, d: "M6.5 -1.4V2.4M6.2 -1.4Q4.2 0 4 2.6M6.8 -1.4Q8.8 0 9 2.6" }, { f: "#e8c25a", s: "#6e4a10", w: 0.28, d: ell(6.5, -2.2, 0.9, 0.85) }, { f: "#2a2430", s: "#0e0a12", w: 0.3, d: "M0.8 1.4Q2.4 2.6 6.5 2.6T12.2 1.4L11.6 4.4Q9.6 5.3 6.5 5.3T1.4 4.4Z" },
        { s: "#5a5064", w: 0.3, d: "M1.4 2.2Q3.4 3.2 6.5 3.2T11.6 2.2" }, { f: "#f2d65c", s: "#8a6a14", w: 0.28, d: "M5.5 1.6H7.5L7.4 5Q6.5 4.7 5.6 5.1Z" }] }),
    // the one that comes hopping down the path: a paper lantern hung from a bent rod
    lantern: c => ({ top: [{ s: darker(c, 0.5), w: 0.85, d: "M2.2 4.9Q2.6 3.8 4.4 3.5Q6.5 3.1 8.6 3.5Q10.4 3.8 10.8 4.9" }, { s: c, w: 0.5, d: "M2.2 4.9Q2.6 3.8 4.4 3.5Q6.5 3.1 8.6 3.5Q10.4 3.8 10.8 4.9" }, { s: "#3c2618", w: 0.85, d: "M7.6 4.2Q7.6 -3.9 12 -4.3Q14.4 -4.3 14.5 -2.2" }, { s: "#9a6a3e", w: 0.45, d: "M7.6 4.2Q7.6 -3.9 12 -4.3Q14.4 -4.3 14.5 -2.2" }, { f: "#e8c25a", s: "#6e4a10", w: 0.28, d: "M6.8 2.6H8.5V4.5H6.8Z" }, { f: "#ffd98a", o: 0.25, d: ell(14.5, 1.2, 3.6, 3.7) }, { f: mix("#ffe2a0", c, 0.18), s: "#7a4a18", w: 0.3, d: "M13.3 -1.5H15.7Q17 -0.2 17 1.2T15.7 3.9H13.3Q12 2.6 12 1.2T13.3 -1.5Z" },
        { s: "#c88a3a", w: 0.28, d: "M12.5 -0.3Q14.5 0.4 16.5 -0.3M12 1.1Q14.5 1.8 17 1.1M12.5 2.5Q14.5 3.2 16.5 2.5" }, { f: "#2a2018", d: "M13.1 -2.2H15.9V-1.2H13.1ZM13.1 3.6H15.9V4.6H13.1Z" }, { s: c, w: 0.5, d: "M14.5 4.6V6.2" }] }),
    // the evening star's: two thin bands of silver crossing over the brow, a cut stone where they meet
    gemcirclet: c => ({ top: [{ s: "#5a6070", w: 0.75, d: "M2.4 5Q3.2 2.5 6.5 2.9Q9.4 3.4 10.3 4.2M10.6 5Q9.8 2.5 6.5 2.9Q3.6 3.4 2.7 4.2" }, { s: "#e4e8f0", w: 0.42, d: "M2.4 5Q3.2 2.5 6.5 2.9Q9.4 3.4 10.3 4.2M10.6 5Q9.8 2.5 6.5 2.9Q3.6 3.4 2.7 4.2" },
        ...stiff(6.5, 2.8, [{ f: "#e4e8f0", s: "#5a6070", w: 0.28, d: ell(6.5, 2.8, 1.45, 1.75) }, { f: c, s: darker(c, 0.5), w: 0.25, d: ell(6.5, 2.8, 0.95, 1.2) }, { s: "#ffffff", w: 0.35, d: "M6 2.4Q6.1 2 6.5 1.9" }])] }),
    // the wild card's: three long tips in two colours, a bell on each, a blank card in the band
    jester: c => ({ top: [{ f: c, s: darker(c, 0.5), w: 0.32, d: "M2.3 4.2Q2.6 0.6 1 -0.4Q-0.8 -0.8 -1.7 1.9Q-3.4 -2.4 0.2 -3Q3.6 -3.2 5 0.6L5.6 4.2Z" }, { f: "#f2ead8", s: "#7c705a", w: 0.32, d: "M10.7 4.2Q10.4 0.6 12 -0.4Q13.8 -0.8 14.7 1.9Q16.4 -2.4 12.8 -3Q9.4 -3.2 8 0.6L7.4 4.2Z" }, { f: darker(c, 0.25), s: darker(c, 0.5), w: 0.32, d: "M3.8 4Q3.6 -1.6 6.9 -5.4Q7 -3.6 7.9 -2.2Q9.4 0.4 9.2 4Z" },
        { f: "#f0c444", s: "#6e4a10", w: 0.28, d: ell(-1.7, 2.3, 0.85, 0.85) + ell(14.7, 2.3, 0.85, 0.85) + ell(6.9, -5.7, 0.85, 0.85) }, { f: "#f2ead8", s: "#7c705a", w: 0.28, d: "M2 3.1Q6.5 1.8 11 3.1V5.2Q6.5 3.9 2 5.2Z" }, { f: "#fdf8ec", s: "#6e624a", w: 0.28, d: "M8 -0.6L10.4 0L9.5 3.7L7.1 3.1Z" }] }),
    // the dragon rider's: a round iron cap with a ridge, two horns of its own unequal making
    viking: () => ({ top: [{ f: "#efe4c8", s: "#6e5c40", w: 0.32, d: "M2.5 3.3Q-0.9 2.9 -1.9 -0.4Q-2.4 -2.9 -0.9 -4.6Q-0.8 -1.6 0.6 -0.5Q1.8 0.5 3.3 0.9ZM10.5 3.3Q13.2 3.2 14.3 0.9Q15 -0.6 14.5 -2.4Q13.3 -0.8 12.2 -0.1Q11.2 0.5 9.7 0.9Z" }, { s: "#b8a67e", w: 0.35, d: "M0.4 2.4L1.3 0.3M-1.2 0.6L0 -0.9M12.6 2.5L12 0.3" },
        { f: "#8f959f", s: "#3a3e46", w: 0.35, d: "M2 4Q1.8 -1.5 6.5 -1.7Q11.2 -1.5 11 4Z" }, { f: "#6c727c", d: "M8.6 -1.3Q11.2 -0.2 11 4H9.2Q9.6 0.6 8.6 -1.3Z" }, { s: "#d4d9e0", w: 0.4, d: "M3.1 1.4Q3.5 -0.1 4.7 -0.7" }, { f: "#a8adb6", s: "#3a3e46", w: 0.3, d: "M5.8 -1.9H7.2L7.4 3.4H5.6Z" }, { f: "#7a5434", s: "#3a2414", w: 0.32, d: "M1.5 3.1Q6.5 1.9 11.5 3.1V5.1Q6.5 3.9 1.5 5.1Z" }, { f: "#c4c9d1", d: ell(2.9, 3.9, 0.35, 0.35) + ell(6.5, 3.4, 0.35, 0.35) + ell(10.1, 3.9, 0.35, 0.35) }] }),
    // the jolly knight's: a round helm of plates laid over each other like an onion, a narrow slit, its point on top
    knighthelm: () => ({ top: [{ f: "#a9afb8", s: "#3a3e46", w: 0.35, d: "M1.3 5.1Q-1.4 1.6 1.4 -1.1Q3.6 -3 5.6 -3.8Q6.4 -4.3 6.5 -5.8Q6.6 -4.3 7.4 -3.8Q9.4 -3 11.6 -1.1Q14.4 1.6 11.7 5.1Q6.5 3.6 1.3 5.1Z" }, { f: "#7b818b", d: "M7.4 -3.8Q9.4 -3 11.6 -1.1Q14.4 1.6 11.7 5.1L9.6 4.6Q12 1 7.4 -3.8Z" }, { s: "#4a4e56", w: 0.35, d: "M6.5 -4Q2.4 -1.2 2.8 4.5M6.5 -4Q4.9 -1 5 1.2M6.5 -4Q8.1 -1 8 1.2M6.5 -4Q10.6 -1.2 10.2 4.5" },
        { f: "#c6cbd3", s: "#3a3e46", w: 0.3, d: "M2.6 1.2Q6.5 0 10.4 1.2L10.3 3.6Q6.5 2.5 2.7 3.6Z" }, { f: "#16181c", d: "M3.4 1.9Q6.5 1 9.6 1.9V2.6Q6.5 1.8 3.4 2.6Z" }, { s: "#e6eaf0", w: 0.45, d: "M1.1 2Q1.1 0.6 2.3 -0.5" }] }),
    // the little prince's: a brass star nodding on a spring
    star: c => ({ top: [{ s: darker(c, 0.5), w: 1, d: "M1.7 4.9C1.9 1.4 11.3 1.4 11.3 4.9" }, { s: c, w: 0.6, d: "M1.7 4.9C1.9 1.4 11.3 1.4 11.3 4.9" }, { s: "#3e424a", w: 0.6, d: "M6.5 2.4L5.4 1.9L7.6 1.3L5.4 0.7L7.6 0.1L6.5 -0.5" }, { s: "#c8ced6", w: 0.3, d: "M6.5 2.4L5.4 1.9L7.6 1.3L5.4 0.7L7.6 0.1L6.5 -0.5" }, { f: "#f0c444", s: "#6e4a10", w: 0.32, d: starP(6.5, -3, 2.9, 0.48) }, { s: "#fff0b0", w: 0.35, d: "M5.4 -3.5L6.3 -3.7L6.6 -4.7" }] }),
    // the ones forever lost on the floor: thick square frames
    glasses: () => ({ top: [{ f: "#dfeaf2", o: 0.16, d: "M2.7 5.1H5.9V8.1H2.7ZM6.6 5.1H9.8V8.1H6.6Z" }, { s: "#171210", w: 0.72, d: "M2.9 5H5.7Q6.1 5 6 5.6L5.8 7.6Q5.7 8.2 5.1 8.2H3.5Q2.9 8.2 2.8 7.6L2.5 5.6Q2.5 5 2.9 5ZM6.8 5H9.6Q10 5 9.9 5.6L9.6 7.6Q9.5 8.2 8.9 8.2H7.3Q6.7 8.2 6.6 7.6L6.4 5.6Q6.4 5 6.8 5ZM2.5 5.5L1.9 5.2M9.9 5.5L10.9 5.1" },
        { s: "#8a6c58", w: 0.28, d: "M3.1 4.85H5.5M7 4.85H9.4" }] }),
    // the red pill's: two small dark lenses without rims on a hair-thin bridge
    shades: () => ({ top: [{ s: "#8a929c", w: 0.35, d: "M5.6 6.3Q6.2 5.8 6.8 6.3M2.8 6.2L1.9 5.7M9.7 6.2L10.9 5.5" }, { f: "#101216", s: "#4a525c", w: 0.22, d: "M2.6 5.9Q4.2 5.3 5.8 5.9Q6 7.5 4.6 7.9Q3 8 2.5 7Q2.4 6.3 2.6 5.9ZM6.6 5.9Q8.2 5.3 9.8 5.9Q10 6.3 9.9 7Q9.4 8 7.8 7.9Q6.4 7.5 6.6 5.9Z" }, { s: "#c8d4de", w: 0.3, d: "M3.3 6.3L4.3 6.1M7.3 6.3L8.3 6.1" }] }),
    // the gentleman thief's: a thick gold rim and a chain of real links
    monocle: () => ({ top: [{ s: "#6e4a10", w: 0.55, d: ell(10.3, 8.5, 0.38, 0.5) + ell(10.9, 9.5, 0.38, 0.5) + ell(11.3, 10.6, 0.38, 0.5) + ell(11.5, 11.7, 0.38, 0.5) }, { s: "#edbf40", w: 0.3, d: ell(10.3, 8.5, 0.38, 0.5) + ell(10.9, 9.5, 0.38, 0.5) + ell(11.3, 10.6, 0.38, 0.5) + ell(11.5, 11.7, 0.38, 0.5) },
        { f: "#dfeaf2", o: 0.16, d: ell(8.1, 6.6, 1.8, 1.7) }, { s: "#6e4a10", w: 1, d: ell(8.1, 6.6, 1.85, 1.75) }, { s: "#edbf40", w: 0.6, d: ell(8.1, 6.6, 1.85, 1.75) }, { s: "#ffffff", w: 0.35, d: "M7.1 6Q7.4 5.5 8 5.4" }] }),
    // the flatmates': two long fangs from under the lip
    fangs: () => ({ top: [{ f: "#fffdf4", s: "#6e624a", w: 0.25, d: "M3.9 9.9Q4.4 10.3 4.9 10.1Q4.9 11.6 4.5 12.5Q3.9 11.4 3.9 9.9ZM7.5 9.9Q7 10.3 6.5 10.1Q6.5 11.6 6.9 12.5Q7.5 11.4 7.5 9.9Z" }] }),
    // the sneaking soldier's: a wide patch of leather with a stitched edge on a thick strap
    eyepatch: () => ({ top: [{ s: "#14100e", w: 0.95, d: "M2.3 4Q6 4.4 11 7.6M9.6 5.3L10.9 5.1" }, { s: "#4a3c34", w: 0.5, d: "M2.3 4Q6 4.4 11 7.6M9.6 5.3L10.9 5.1" }, { f: "#2c2420", s: "#0e0a08", w: 0.35, d: "M6.1 5.3Q8.2 4.2 10.2 5.3Q10.5 7.4 9.1 8.7Q8.1 9.2 7.2 8.7Q5.8 7.4 6.1 5.3Z" }, { s: "#8a7464", w: 0.25, d: "M6.7 5.7Q8.2 4.9 9.7 5.7Q9.8 7.2 8.8 8.1Q8.1 8.5 7.5 8.1Q6.5 7.2 6.7 5.7Z" }] }),
    // the opera ghost's: half a white mask, one eye looking out of it
    masquerade: c => ({ top: [{ s: darker(c, 0.4), w: 0.75, d: "M10.9 5.1L11.3 4.9M6.6 3.6Q4.4 3.2 2.7 3.9" }, { s: c, w: 0.45, d: "M10.9 5.1L11.3 4.9M6.6 3.6Q4.4 3.2 2.7 3.9" }, { f: "#f8f5ee", s: "#6e675c", w: 0.35, d: "M6.1 3.5Q8.9 2.3 11 3.9Q12.1 6.3 11.2 9Q10.2 10.9 8.6 10.1Q7.9 9.6 7.2 8.9Q6.2 8.2 6.5 6.9Q6.5 5.1 6.1 3.5Z" + ell(8.2, 6.6, 1.5, 1.25) },
        { f: "#d8d2c6", d: "M10.6 3.7Q11.9 6.3 11.1 8.9Q10.3 10.6 8.9 10.2Q10.7 8 10.6 3.7Z" }, { s: "#a89f90", w: 0.3, d: "M7.1 4.7Q8.4 3.9 9.8 4.7" }] }),
    // the reef dentist's: one broad glass in a thick frame, a wide strap, the tube at the side
    snorkel: () => ({ top: [{ s: "#8a4a10", w: 1.15, d: "M10.2 10.2Q12.8 10.2 13 7.4V0.6" }, { s: "#f0a030", w: 0.75, d: "M10.2 10.2Q12.8 10.2 13 7.4V0.6" }, { f: "#e0452f", d: "M12.4 1.6V0Q13 -0.5 13.6 0V1.6Z" }, { f: "#2a5a8a", s: "#122c48", w: 0.3, d: "M10.3 4.9L12 4.4V7L10.3 7.9ZM2 4.9L1 4.5V6.6L1.9 7.6Z" },
        { f: "#a8dcee", o: 0.38, d: "M1.9 4.7Q6.2 3.7 10.5 4.7Q11.1 6.6 10.3 8.4Q8.8 9.1 7.4 8.5L6.2 7.7L5 8.5Q3.6 9.1 2.1 8.4Q1.3 6.6 1.9 4.7Z" }, { s: "#122c48", w: 1.15, d: "M1.9 4.7Q6.2 3.7 10.5 4.7Q11.1 6.6 10.3 8.4Q8.8 9.1 7.4 8.5L6.2 7.7L5 8.5Q3.6 9.1 2.1 8.4Q1.3 6.6 1.9 4.7Z" }, { s: "#3f86c4", w: 0.7, d: "M1.9 4.7Q6.2 3.7 10.5 4.7Q11.1 6.6 10.3 8.4Q8.8 9.1 7.4 8.5L6.2 7.7L5 8.5Q3.6 9.1 2.1 8.4Q1.3 6.6 1.9 4.7Z" }, { s: "#ffffff", w: 0.35, d: "M3 5.7Q3.5 5.3 4.4 5.2" }] }),
    // the little detective with the egg-shaped head's: waxed, both tips curled up
    moustache: () => ({ top: [{ f: "#1e1612", s: "#5a463a", w: 0.2, d: "M5.7 9.21Q4.61 8.71 3.67 9.47Q2.5 10.24 2.11 9.21Q1.88 8.37 2.58 8.11Q1.33 7.94 1.18 9.21Q1.33 11 3.2 10.83Q4.84 10.58 5.7 9.81Q6.56 10.58 8.2 10.83Q10.07 11 10.22 9.21Q10.07 7.94 8.82 8.11Q9.52 8.37 9.29 9.21Q8.9 10.24 7.73 9.47Q6.79 8.71 5.7 9.21Z" }] }),
    // the small detective's: a large bow, a steel dial where the knot would be
    bowtie: c => ({ top: [{ f: c, s: darker(c, 0.5), w: 0.32, d: "M5.8 11.3Q3.6 9.5 2 9.9Q1.3 11.8 2 13.9Q3.8 14.2 5.8 12.6ZM7 11.3Q9.2 9.5 10.8 9.9Q11.5 11.8 10.8 13.9Q9 14.2 7 12.6Z" }, { f: darker(c, 0.25), d: "M5.6 11.9Q4 11 2.6 11.3Q3.8 12.3 5.6 12.3ZM7.2 11.9Q8.8 11 10.2 11.3Q9 12.3 7.2 12.3Z" }, ...stiff(6.4, 11.95, [{ f: "#c4c9d1", s: "#3a3e46", w: 0.32, d: ell(6.4, 11.95, 1.25, 1.25) }, { s: "#3a3e46", w: 0.3, d: "M6.4 11.95L7.1 11.3M6.4 11V11.2M5.5 11.95H5.7M6.4 12.7V12.9" }])] }),
    // the rebels': a flat gold disc on a broad ribbon
    medalribbon: c => ({ top: [{ f: c, s: darker(c, 0.5), w: 0.3, d: "M1.9 9.7L3.9 9.5L6.4 11.4L8.9 9.5L10.9 9.7Q10 11.6 7.4 13H5.4Q2.8 11.6 1.9 9.7Z" }, { s: lighter(c, 0.35), w: 0.3, d: "M2.9 9.7Q4 11.3 6.4 12.4Q8.8 11.3 9.9 9.7" }, ...stiff(6.4, 12, [{ f: "#edbf40", s: "#6e4a10", w: 0.35, d: ell(6.4, 12.7, 1.6, 1.55) }, { s: "#8a6218", w: 0.28, d: ell(6.4, 12.7, 1.05, 1) }, { s: "#fff0b0", w: 0.35, d: "M5.3 12.2Q5.6 11.6 6.2 11.5" }])] }),
    // the treasure hunter's: a plain old ring on a leather cord
    chain: c => ({ top: [{ s: "#1e120a", w: 0.8, d: "M2.1 9.9Q3.6 11.7 6.4 12Q9.2 11.7 10.7 9.9" }, { s: mix("#7a5236", c, 0.45), w: 0.45, d: "M2.1 9.9Q3.6 11.7 6.4 12Q9.2 11.7 10.7 9.9" }, ...stiff(6.4, 12, [{ s: "#5e3e0c", w: 1.05, d: ell(6.4, 12.85, 1.15, 1.1) }, { s: "#f0c444", w: 0.58, d: ell(6.4, 12.85, 1.15, 1.1) }, { s: "#fff6d0", w: 0.25, d: "M5.4 12.3Q5.7 11.9 6.2 11.8" }, { s: "#1e120a", w: 0.45, d: "M6 11.5L6.8 12.3" }])] }),
    // the moon guardian's: a bow wider than the cat's face, a round brooch left blank
    bigbow: c => ({ top: [{ f: darker(c, 0.15), s: darker(c, 0.5), w: 0.32, d: "M5.7 12.4L3.2 14.1L4.9 14.2L6.2 13ZM7.1 12.4L9.6 14.1L7.9 14.2L6.6 13Z" }, { f: c, s: darker(c, 0.5), w: 0.35, d: "M6 11.4Q3.4 8.9 0.6 8.9Q-0.6 9.2 -0.5 11Q-0.4 13 0.8 13.2Q3.6 13.5 6 12.6ZM6.8 11.4Q9.4 8.9 12.2 8.9Q13.4 9.2 13.3 11Q13.2 13 12 13.2Q9.2 13.5 6.8 12.6Z" }, { f: darker(c, 0.25), d: "M5.6 11.8Q3 10.7 1 11Q3 12.3 5.6 12.3ZM7.2 11.8Q9.8 10.7 11.8 11Q9.8 12.3 7.2 12.3Z" },
        ...stiff(6.4, 12, [{ f: "#edbf40", s: "#6e4a10", w: 0.32, d: ell(6.4, 12, 1.45, 1.4) }, { f: "#f6d9e2", s: "#a8808c", w: 0.22, d: ell(6.4, 12, 0.85, 0.82) }])] }),
    // the mystery van's: silk folded over itself and tucked, no pin
    ascot: c => ({ top: [{ f: c, s: darker(c, 0.5), w: 0.32, d: "M2 9.8Q6.4 12 10.8 9.8Q11.3 10.8 10.7 11.8Q6.4 13.6 2.1 11.8Q1.5 10.8 2 9.8Z" }, { f: lighter(c, 0.1), s: darker(c, 0.5), w: 0.32, d: "M4.4 11.1Q6.4 10.4 8.5 11.1Q10.1 12.6 9.6 13.8Q6.6 14.35 3.5 13.8Q3 12.6 4.4 11.1Z" }, { f: darker(c, 0.2), d: "M7.4 10.9L8.5 11.1Q10.1 12.6 9.6 13.8L8 13.95Q8.6 12.6 7.4 10.9Z" }, { s: darker(c, 0.4), w: 0.28, d: "M5.3 11.3Q4.5 12.6 4.7 13.8M6.6 11.2Q6.2 12.6 6.5 13.9M3 10.7Q4 11.2 4.7 11.2" }] }),
    // the night shift's: slung round the neck, the two ear tubes on one side, the chest piece hanging on the other
    stethoscope: () => ({ top: [{ s: "#14161a", w: 1, d: "M7.9 11.4Q7.4 12.6 8.1 13.5M9.6 10.9Q10.4 12.3 9.5 13.4" }, { s: "#c4c9d1", w: 0.5, d: "M7.9 11.4Q7.4 12.6 8.1 13.5M9.6 10.9Q10.4 12.3 9.5 13.4" }, { f: "#16181c", s: "#7a828c", w: 0.15, d: ell(8.2, 13.7, 0.5, 0.45) + ell(9.4, 13.6, 0.5, 0.45) }, { s: "#14161a", w: 1, d: "M2 10.2Q6.4 12.7 10.8 10.2M4.6 11.2L5.6 12.2" }, { s: "#4a78a0", w: 0.55, d: "M2 10.2Q6.4 12.7 10.8 10.2M4.6 11.2L5.6 12.2" },
        ...stiff(6.4, 12.4, [{ f: "#d4d9e0", s: "#3a3e46", w: 0.32, d: ell(5.9, 13, 1.3, 1.22) }, { f: "#f4f6f8", s: "#7a808a", w: 0.25, d: ell(5.9, 13, 0.75, 0.68) }])] }),
    // the breakfast at the window's: three rows and a clasp
    pearls: () => ({ top: [[3.3, 10.4], [4.4, 11.12], [5.5, 11.56], [6.6, 11.7], [7.7, 11.56], [8.8, 11.12], [9.9, 10.4], [4.1, 11.8], [5.35, 12.78], [6.6, 13.1], [7.85, 12.78], [9.1, 11.8]]
        .map(([x, y]) => ({ f: "#fbf8f0", s: "#7c705e", w: 0.22, d: `M${x} ${y}${ell(x, y, 0.66, 0.66)}` }))
        .concat(stiff(6.4, 11.6, [{ f: "#e8c25a", s: "#6e4a10", w: 0.28, d: "M5.85 11H7.05V13.8H5.85Z" }, { f: "#fbf8f0", s: "#a08030", w: 0.15, d: ell(6.45, 11.75, 0.38, 0.38) + ell(6.45, 13, 0.38, 0.38) }])) }),
    // the time traveller's: an instant camera, one picture on its way out
    camera: () => ({ top: [{ s: "#14161a", w: 0.75, d: "M2.1 9.9Q2.7 11.1 4.6 11.5M10.7 9.9Q10.1 11.1 8.2 11.5" }, { s: "#5a626c", w: 0.35, d: "M2.1 9.9Q2.7 11.1 4.6 11.5M10.7 9.9Q10.1 11.1 8.2 11.5" }, ...stiff(6.4, 11.2, [{ f: "#fbf8f0", s: "#5a5448", w: 0.28, d: "M5.17 13.16H7.63V14.35H5.17Z" }, { f: "#7c8a78", d: "M5.5 13.49H7.3V14.06H5.5Z" }, { f: "#f0eadc", s: "#3a342c", w: 0.35, d: "M4.35 10.7H8.45L8.78 13.41H4.02Z" }, { f: "#26282e", d: "M4.23 11.52H8.53L8.61 12.18H4.19ZM4.68 13.08H8.12V13.32H4.68Z" },
        { f: "#26282e", s: "#9aa2ac", w: 0.3, d: ell(6.4, 12.01, 0.94, 0.9) }, { f: "#5a86b4", d: ell(6.4, 12.01, 0.45, 0.43) }, { f: "#e0452f", d: ell(7.88, 12.67, 0.25, 0.23) }, { f: "#fff6c8", s: "#3a342c", w: 0.18, d: "M4.68 10.87H5.66V11.36H4.68Z" }])] }),
    // the one that must never be worn for long: a heavy gold locket of eight sides, stones round its face
    locket: c => ({ top: [{ s: "#6e4a10", w: 0.7, d: "M2.1 9.9Q3.8 11.2 6.4 11.5Q9 11.2 10.7 9.9" }, { s: "#edbf40", w: 0.38, d: "M2.1 9.9Q3.8 11.2 6.4 11.5Q9 11.2 10.7 9.9" }, ...stiff(6.4, 11.5, [{ f: "#b88420", s: "#5e3e0c", w: 0.28, d: "M8.2 11.9H9.1V12.5H8.2ZM8.2 12.8H9.1V13.4H8.2Z" }, { f: "#edbf40", s: "#5e3e0c", w: 0.35, d: "M5.5 10.9H7.3L8.5 11.9V13.3L7.3 14.3H5.5L4.3 13.3V11.9Z" },
        { f: c, s: darker(c, 0.6), w: 0.3, d: "M5.9 11.5H6.9L7.7 12.2V13L6.9 13.7H5.9L5.1 13V12.2Z" }, { f: lighter(c, 0.4), d: "M5.9 11.7H6.8L6.2 12.5L5.3 12.3Z" }])] }),
    // the outlaw's: a worn neckerchief, its point in front, knotted behind
    bandana: c => ({ top: [{ f: darker(c, 0.2), s: darker(c, 0.5), w: 0.3, d: "M10.5 9.8L13.2 9.1L12.7 10.5ZM10.6 10.1L13 11.7L11.7 12.2Z" }, { f: c, s: darker(c, 0.5), w: 0.35, d: "M1.8 9.6Q6.4 11.6 11 9.6Q11.4 10.8 10.3 11.9L7.7 13.9L7 13.5L6.3 14.25L5.5 13.7L5 13.9L2.5 11.9Q1.4 10.8 1.8 9.6Z" }, { s: darker(c, 0.35), w: 0.3, d: "M2.6 10.6Q4.4 12 5.6 12.8M10.2 10.6Q8.6 12 7.4 12.7M4 10.7Q5.4 11.7 6.4 12" },
        { f: lighter(c, 0.55), d: ell(4.2, 11.9, 0.26, 0.26) + ell(6.4, 11.1, 0.26, 0.26) + ell(8.5, 11.8, 0.26, 0.26) + ell(6.4, 13.2, 0.26, 0.26) + ell(5.3, 12.2, 0.2, 0.2) + ell(7.5, 12, 0.2, 0.2) }] }),
    // the night watch's on the great ship: a tube of an officer's whistle, its slot and its ring, on a cord
    whistle: () => ({ top: [{ s: "#3a342a", w: 0.75, d: "M2.1 9.9Q4.4 12.3 9 11.7Q10.3 11.2 10.7 9.9" }, { s: "#efe6d0", w: 0.42, d: "M2.1 9.9Q4.4 12.3 9 11.7Q10.3 11.2 10.7 9.9" }, ...stiff(8.9, 11.9, [{ s: "#343a42", w: 0.6, d: ell(9.1, 12.1, 0.5, 0.5) }, { s: "#e4e8ec", w: 0.25, d: ell(9.1, 12.1, 0.5, 0.5) }, { s: "#343a42", w: 1.75, d: "M8.4 12.9L5.9 13.5" }, { s: "#b8c2cc", w: 1.2, d: "M8.4 12.9L5.9 13.5" }, { s: "#f4f7f9", w: 0.3, d: "M8.3 12.6L6 13.15" }, { f: "#1c2026", d: "M6.7 12.85L7.4 12.7L7.35 13.5L6.9 13.6Z" }])] }),
    // the count's: black, lined in the colour picked, one edge turned back, a tall stiff collar lined the same
    cape: c => ({ body: [{ f: c, s: darker(c, 0.45), w: 0.25, uv: true, d: "M0.2 -0.4Q9 -0.9 16.4 -0.3Q18 4 19 9.7Q16.8 10.4 14.6 9.5Q12.2 10.5 10 9.6Q7.6 10.5 5.4 9.6Q3.2 10.3 1.2 9.5Q0.5 4.4 0.2 -0.4Z" },
            { f: "#1e1822", uv: true, d: "M0.2 -0.4Q9 -0.9 16.4 -0.3Q17.6 3.6 18.3 8.2Q16.6 8.9 14.6 8Q12.2 9.1 10 8.1Q7.6 9.1 5.4 8.1Q3.2 8.9 1.2 8Q0.5 4.4 0.2 -0.4Z" },
            { s: "#453a4c", w: 0.35, uv: true, d: "M7.4 0.6Q8 4.6 7.5 8.2M11.6 0.5Q12.3 4.6 12.2 8.2M14.8 0.6Q16 4.4 16.4 7.9" },
            { f: c, s: darker(c, 0.45), w: 0.25, uv: true, d: "M0.2 -0.4L4.6 -0.5Q3.2 3.6 3.6 8.6Q2.4 8.7 1.2 8Q0.5 4.4 0.2 -0.4Z" }],
        behind: [{ f: "#1e1822", s: "#453a4c", w: 0.3, d: "M0.4 11.4Q-2.4 6.4 -1.9 0.6Q1 3.8 3.2 8.8ZM12.6 11.4Q15.4 6.4 14.9 0.6Q12 3.8 9.8 8.8Z" }, { f: c, d: "M0.7 10.6Q-1.3 6.6 -1.2 2.3Q1.2 5 2.6 8.8ZM12.3 10.6Q14.3 6.6 14.2 2.3Q11.8 5 10.4 8.8Z" }],
        top: [{ s: "#1e1822", w: 0.9, d: "M1.7 11Q6.5 13.3 11.3 11" }].concat(stiff(6.5, 12.3, [{ f: "#edbf40", s: "#6e4a10", w: 0.28, d: ell(6.5, 12.5, 0.95, 0.9) }, { f: c, d: ell(6.5, 12.5, 0.45, 0.42) }])) }),
    // the night castle's: arm and finger bones, a claw at the wrist, the edge torn
    batwings: c => ({ back: [{ f: darker(c, 0.5), s: darker(c, 0.7), w: 0.3, d: "M17.6 7.4L22.4 -0.4L29.4 0.2Q28 1.4 28.6 3.4Q26.6 3.4 25.8 5.6Q22.4 5.4 18 8Z" },
        { f: darker(c, 0.15), s: darker(c, 0.65), w: 0.35, d: "M16.8 7.4L19 -0.6L28.2 2.6Q26.7 3.5 27.4 5.3L26.5 5.2L26.7 6.2Q25 6 24.6 8.2L23.4 7.4L23.1 8.4Q20.4 7.2 17.4 8.3Z" },
        { s: darker(c, 0.65), w: 0.75, d: "M17 7.5L19 -0.6L28.2 2.6M19 -0.6L26.7 6.2M19 -0.6L23.9 8" }, { s: lighter(c, 0.3), w: 0.3, d: "M17.3 6.4L19 0.2L27.4 2.5M19.4 0.2L25.9 5.6M19.2 0.6L23.4 7" }, { f: "#efe6d2", s: "#5a4c38", w: 0.25, d: "M18.4 -0.3Q17.8 -1.2 18.3 -2.1Q18.7 -1.3 19.6 -0.9Z" }] }),
    // the sky goddess's guard's: short, a row of long feathers under a row of short ones, a gold clasp at the root
    cupidwings: c => ({ back: [{ f: "#d9d2c4", s: "#6e6658", w: 0.25, d: "M17.19 6.32Q18.75 2.3 20.8 -0.51Q22.4 -2.14 22.8 -1.2Q23.59 -0.45 22.72 1.23Q21.13 3.88 18.01 6.88Z" + "M17.71 6.54Q20.31 3.3 22.98 1.3Q24.92 0.24 25 1.2Q25.49 2.09 24.22 3.38Q21.99 5.37 18.29 7.26Z" }, { f: "#fbf8f0", s: "#6e6658", w: 0.28, d: "M15.92 6.46Q16.21 2.32 17.3 -0.82Q18.34 -2.76 19 -2Q19.97 -1.52 19.66 0.26Q18.93 3.14 16.88 6.74Z" },
        { f: "#fbf8f0", s: "#6e6658", w: 0.28, d: "M16.49 6.51Q17.99 2.82 19.96 0.31Q21.5 -1.12 21.9 -0.2Q22.67 0.56 21.84 2.09Q20.31 4.48 17.31 7.09Z" }, { f: "#fbf8f0", s: "#6e6658", w: 0.28, d: "M16.93 6.72Q19.4 3.9 21.92 2.27Q23.73 1.47 23.8 2.4Q24.25 3.31 23.04 4.41Q20.94 6.07 17.47 7.48Z" }, { f: "#fbf8f0", s: "#6e6658", w: 0.28, d: "M17.08 7.12Q19.91 5.43 22.46 4.72Q24.2 4.52 24 5.3Q24.13 6.16 22.82 6.76Q20.61 7.59 17.32 7.88Z" },
        { f: lighter(c, 0.35), s: darker(c, 0.45), w: 0.28, d: "M15.38 6.89Q15.23 4.26 15.87 2.29Q16.57 1.09 17.2 1.6Q18.07 1.94 17.97 3.07Q17.63 4.88 16.22 7.11Z" }, { f: lighter(c, 0.35), s: darker(c, 0.45), w: 0.28, d: "M15.86 6.83Q16.76 4.4 18.12 2.88Q19.22 2.08 19.6 2.8Q20.26 3.46 19.72 4.44Q18.7 5.93 16.54 7.37Z" }, { f: lighter(c, 0.35), s: darker(c, 0.45), w: 0.28, d: "M16.2 7.05Q17.82 5.28 19.5 4.46Q20.73 4.16 20.8 4.9Q21.13 5.69 20.34 6.34Q18.94 7.27 16.6 7.75Z" }],
        body: stiff(18, 3, [{ f: "#edbf40", s: "#6e4a10", w: 0.3, d: ell(16.6, 7, 1.35, 1.2) }, { f: "#fff0b0", d: ell(16.3, 6.6, 0.5, 0.4) }]) }),
    // the pixie's: four clear wings with their veins, a little dust
    fairywings: c => ({ back: [{ f: lighter(c, 0.55), o: 0.5, d: "M17.8 7.2Q18.4 -0.4 23.2 -1.6Q25.6 -1.2 24.4 2Q22.6 5.6 17.8 7.2ZM17.8 7.4Q22 4.2 25.2 5Q26.4 6.4 24.2 7.8Q20.6 9 17.8 7.4Z" }, { s: darker(c, 0.25), w: 0.3, d: "M17.8 7.2Q18.4 -0.4 23.2 -1.6Q25.6 -1.2 24.4 2Q22.6 5.6 17.8 7.2ZM17.8 7.4Q22 4.2 25.2 5Q26.4 6.4 24.2 7.8Q20.6 9 17.8 7.4ZM18 7Q20.4 2.6 23.6 -0.6M19 5.4Q21.6 3.8 24.2 1.4M18.4 7.3Q22 6.2 25 6.2" },
        { f: lighter(c, 0.7), o: 0.7, d: "M17 7.2Q12.8 3.6 14.2 -1.8Q15.2 -4 17.4 -2.6Q20 1 17.4 7.2Z" }, { s: darker(c, 0.25), w: 0.35, d: "M17 7.2Q12.8 3.6 14.2 -1.8Q15.2 -4 17.4 -2.6Q20 1 17.4 7.2ZM17 6.6Q16 2 15.8 -2.4M16.6 4.4Q15 2.6 14.2 0.4M16.5 3Q17.6 1.4 18 -0.8" },
        { f: "#ffe08a", s: "#8a6420", w: 0.15, d: starP(20.6, -2.8, 0.8, 0.4) + starP(26.4, 2.9, 0.7, 0.4) + starP(12.6, -2.6, 0.65, 0.4) }] }),
    // the little purple dragon's: short and stout, thick bones, the skin between them in the colour picked
    dragonwings: c => ({ back: [{ f: darker(c, 0.3), s: "#33204e", w: 0.3, d: "M18 7.2L21.4 -0.6L27.4 -2Q26.6 0.2 28 2.2Q25 2.8 25 5.2Q21.6 5 18 8Z" },
        { f: c, s: "#33204e", w: 0.35, d: "M16.8 7.4L18 -0.4L25.2 -2.2Q24 0.2 25.8 2.4Q22.9 3 23.7 6.2Q20.2 5.6 17.2 8.3Z" }, { s: "#33204e", w: 1.3, d: "M17 7.5Q16 3 18 -0.4Q21.6 -2.3 25 -2.1M18 -0.4Q22 0.1 25.6 2.4M18 -0.4Q21.4 2.2 23.6 6" }, { s: "#7e57b4", w: 0.75, d: "M17 7.5Q16 3 18 -0.4Q21.6 -2.3 25 -2.1M18 -0.4Q22 0.1 25.6 2.4M18 -0.4Q21.4 2.2 23.6 6" },
        { f: "#f2dca0", s: "#5a4420", w: 0.25, d: "M17.2 -0.3Q16.7 -1.5 17.4 -2.3Q17.8 -1.3 18.6 -0.9Z" }] }),
    // the striking bee's: a long wing and a short one each side, brown veins
    beewings: () => ({ back: [{ f: "#dfe9ee", o: 0.5, d: "M17.6 7.2Q20 0.6 25.6 -0.6Q27.8 -0.2 26.8 2Q24 5.8 17.6 7.2Z" }, { s: "#6a5234", w: 0.3, d: "M17.6 7.2Q20 0.6 25.6 -0.6Q27.8 -0.2 26.8 2Q24 5.8 17.6 7.2Z" },
        { f: "#f2f6f4", o: 0.75, d: "M16.8 7.2Q15.4 0.8 19.4 -2.6Q21.8 -3.6 22.4 -1.2Q22.4 3.4 17.4 7.4ZM17 7.6Q20.4 4 24.6 4.3Q25.8 5.2 24.6 6.5Q21.4 8.4 17 7.6Z" },
        { s: "#6a5234", w: 0.35, d: "M16.8 7.2Q15.4 0.8 19.4 -2.6Q21.8 -3.6 22.4 -1.2Q22.4 3.4 17.4 7.4ZM17 7.6Q20.4 4 24.6 4.3Q25.8 5.2 24.6 6.5Q21.4 8.4 17 7.6ZM17.1 6.8Q17.6 2 20.8 -2.2M17.6 4Q20 2.8 22.2 0.4M18.6 1Q20 0.6 21 1.7M19.4 2.8L19.7 4.6M17.8 7.3Q21 5.8 24.8 5.4M21 6L21.6 7.4" }] }),
    // the long road's: worn canvas, a mat rolled on top, one strap mended
    backpack: c => ({ body: [{ s: "#3a2a1c", w: 0.95, uv: true, d: "M7.6 0.2Q4.4 4.4 5 9.6" }, { s: "#8a6a48", w: 0.55, uv: true, d: "M7.6 0.2Q4.4 4.4 5 9.6" }].concat(stiff(18, 3, [{ f: c, s: darker(c, 0.55), w: 0.35, d: "M14.2 7.4V2.4Q14.2 0.8 15.8 0.8H21Q22.6 0.8 22.6 2.4V7.4Q18.4 8.6 14.2 7.4Z" }, { f: darker(c, 0.2), d: "M20.6 0.9H21Q22.5 0.9 22.5 2.4V7.3L20.6 7.7Z" },
        { f: darker(c, 0.12), s: darker(c, 0.55), w: 0.3, d: "M14.2 3.6V2.4Q14.2 0.8 15.8 0.8H21Q22.6 0.8 22.6 2.4V3.6Q18.4 4.9 14.2 3.6Z" }, { f: lighter(c, 0.12), s: darker(c, 0.55), w: 0.28, d: "M15.8 5.2H20.9V7.5Q18.4 7.9 15.8 7.5Z" },
        { s: "#4a3422", w: 0.6, d: "M16.6 2.6V5.3M20.2 2.6V5.3" }, { f: "#d8c088", s: "#5a4420", w: 0.18, d: "M16.1 4.5H17.1V5.4H16.1ZM19.7 4.5H20.7V5.4H19.7Z" }, { s: lighter(c, 0.6), w: 0.25, d: "M15 1.9L16 2.7M16 1.9L15 2.7" },
        { f: "#8f9a78", s: "#363c2a", w: 0.35, d: "M14.6 -1.3H21.6Q22.9 -1.3 22.9 -0.1Q22.9 1.1 21.6 1.1H14.6Q13.4 1.1 13.4 -0.1Q13.4 -1.3 14.6 -1.3Z" }, { f: "#b4bd9c", s: "#363c2a", w: 0.25, d: ell(14.6, -0.1, 1.15, 1.2) }, { s: "#363c2a", w: 0.25, d: "M14.6 -0.1Q15.2 -0.5 14.7 -0.8Q13.9 -0.8 14 0Q14.2 0.6 14.9 0.5" }, { s: "#4a3422", w: 0.6, d: "M17.2 -1.3V1.1M20.4 -1.3V1.1" }])) }),
    // the rocket pilot's: two polished tanks, a fin over them, round nozzles behind
    jetpack: () => ({ body: [{ s: "#2e1a10", w: 0.95, uv: true, d: "M7 0.2Q4.4 4.4 5 9.6" }, { s: "#8a5230", w: 0.55, uv: true, d: "M7 0.2Q4.4 4.4 5 9.6" }].concat(stiff(18, 3, [{ f: "#a8432c", s: "#3c1810", w: 0.3, d: "M17.6 2.4Q19.6 -1.6 23.2 -2Q22.4 0 22.6 2.4Z" }, { f: "#5a4a38", s: "#2a2018", w: 0.3, d: "M21.6 2.6L24 1.9V4.8L21.6 4.1ZM21.6 5.5L24 4.8V7.7L21.6 7Z" },
        { f: "#ffb040", s: "#8a3a10", w: 0.28, d: ell(24, 3.35, 0.55, 1.3) + ell(24, 6.25, 0.55, 1.3) }, { f: "#fff0a8", d: ell(24.1, 3.35, 0.25, 0.75) + ell(24.1, 6.25, 0.25, 0.75) }, { f: "#b9a27c", s: "#3a2e1e", w: 0.35, d: "M15.4 1.9H21Q22.4 1.9 22.4 3.4Q22.4 4.8 21 4.8H15.4Q12.8 4.5 12.8 3.4Q12.8 2.2 15.4 1.9Z" }, { f: "#d8c49c", s: "#3a2e1e", w: 0.35, d: "M15.4 4.7H21Q22.4 4.7 22.4 6.2Q22.4 7.7 21 7.7H15.4Q12.8 7.4 12.8 6.2Q12.8 5 15.4 4.7Z" },
        { f: "#fff6dc", d: "M15 5.3Q15.2 5.1 15.6 5.1H20.6V5.7H15Q14.6 5.6 15 5.3ZM15.2 2.3H20.6V2.8H15.2Z" }, { f: "#8c744c", d: "M14 6.9Q14.6 7.3 15.4 7.4H21Q21.8 7.4 22.1 6.8Z" }, { s: "#5a3418", w: 0.6, d: "M16.4 2V7.6M20 2V7.6" }])) }),
    // the shark hunter's: one round steel tank, its valve, two bands of harness, the hose to a mouthpiece
    scuba: () => ({ body: [{ s: "#14161a", w: 0.85, uv: true, d: "M7 0.2Q4.4 4.4 5 9.6" }, { s: "#5a626c", w: 0.35, uv: true, d: "M7 0.2Q4.4 4.4 5 9.6" }].concat(stiff(18, 3, [{ s: "#14161a", w: 0.85, d: "M12.6 3.2Q10.8 1.6 11 4.4Q11.4 6.6 13.4 8.2" }, { s: "#4a525c", w: 0.4, d: "M12.6 3.2Q10.8 1.6 11 4.4Q11.4 6.6 13.4 8.2" },
        { f: "#c8a040", s: "#4a3410", w: 0.3, d: "M12.2 3.8H14.4V5.6H12.2Z" }, { f: "#2a2e34", s: "#7a828c", w: 0.25, d: "M12 2.3H13.6V3.8H12Z" }, { f: "#aab4be", s: "#2e343c", w: 0.35, d: "M16 2H21.6Q23.6 2.2 23.6 4.7Q23.6 7.2 21.6 7.4H16Q13.8 7 13.8 4.7Q13.8 2.4 16 2Z" }, { f: "#7c8792", d: "M14.2 5.9Q14.8 7 16 7.2H21.6Q22.9 7.1 23.3 5.9Z" }, { f: "#eef3f6", d: "M15.6 2.8H21.4V3.6H15.4Q14.9 3.2 15.6 2.8Z" },
        { f: "#22262c", s: "#14161a", w: 0.2, d: "M22.2 2.1Q23.7 2.4 23.7 4.7Q23.7 7 22.2 7.3Z" }, { s: "#14161a", w: 0.9, d: "M16.6 2V7.4M20.4 2V7.4" }, { f: "#c8ccd2", d: "M16.1 4.1H17.1V5.2H16.1ZM19.9 4.1H20.9V5.2H19.9Z" }, { f: "#2a2e34", s: "#7a828c", w: 0.25, d: ell(13.6, 8.3, 0.95, 0.8) }])) }),
    // the enchanted one's: a cup with a chip out of its rim, on its saucer
    teacup: c => ({ top: [{ f: "#fbf6ea", s: "#5e5244", w: 0.32, d: ell(-0.7, 13.45, 4.2, 0.75) }, { s: c, w: 0.3, d: "M-4.1 13.4Q-0.7 14.3 2.7 13.4" }, { s: "#5e5244", w: 1.05, d: "M1.8 9.7Q4 9.3 3.6 10.8Q3.2 12 1.4 11.9" }, { s: "#fbf6ea", w: 0.5, d: "M1.8 9.7Q4 9.3 3.6 10.8Q3.2 12 1.4 11.9" },
        { f: "#fbf6ea", s: "#5e5244", w: 0.32, d: "M-3.7 8.6L-2.9 8.7L-2.7 9.3L-2.1 9L-1.8 8.75L2.3 8.6Q2.3 12.4 0.3 13.2H-1.7Q-3.7 12.4 -3.7 8.6Z" }, { f: "#dccfb8", d: "M1 8.9L2.1 8.8Q2.1 12.2 0.2 13H-0.8Q1 11.8 1 8.9Z" },
        { s: c, w: 0.5, d: "M-3.45 10.3Q-0.7 11.1 2 10.3" }, { s: "#d8a838", w: 0.3, d: "M-3.7 8.6L-2.9 8.7M-1.8 8.75L2.3 8.6" }, { f: c, d: ell(-0.7, 11.7, 0.5, 0.45) }] }),
    // the one of blocks: a square stick, a square head that glows
    torch: () => ({ top: [{ f: "#ffd070", o: 0.3, d: "M3.03 7.56L3.67 3.01L7.83 3.59L7.19 8.15Z" }, { f: "#8a6236", s: "#3a2612", w: 0.3, d: "M3.59 13.5L4.53 6.77L5.96 6.97L5.01 13.7Z" }, { f: "#6a4824", d: "M4.43 13.42L5.32 7.08L5.83 7.15L4.94 13.49Z" }, { f: "#b08448", d: "M4.22 11.57L4.39 10.38L5.1 10.48L4.93 11.67ZM4.58 8.99L4.7 8.2L5.41 8.3L5.3 9.09Z" },
        { f: "#f0902c", s: "#6a3408", w: 0.3, d: "M3.93 6.88L4.32 4.11L6.9 4.47L6.51 7.25Z" }, { f: "#ffd84a", d: "M4.33 6.54L4.63 4.46L6.51 4.72L6.21 6.8Z" }, { f: "#fffbe0", d: "M4.86 6L5.02 4.92L6.01 5.05L5.85 6.14Z" }] }),
    // the one in the storm drain: a balloon on a string as straight as a rod
    balloon: c => ({ top: [{ s: "#14100c", w: 0.45, d: "M4.2 12.6L-7.7 1.8" }, { s: "#f0e8d8", w: 0.24, d: "M4.2 12.6L-7.7 1.8" }, { f: c, s: darker(c, 0.5), w: 0.35, d: "M-8.06 1.53Q-10.94 1.35 -11.93 -0.63Q-12.74 -3.06 -10.67 -4.14Q-8.42 -4.86 -7.25 -2.7Q-6.44 -0.72 -7.61 1.35L-7.07 1.98L-7.97 2.52Z" }, { f: darker(c, 0.22), d: "M-8.33 -3.69Q-7.07 -2.7 -7.07 -0.99Q-7.16 0.36 -7.97 1.35Q-9.32 1.35 -10.4 0.81Q-7.7 -0.36 -8.33 -3.69Z" }, { f: "#ffffff", o: 0.7, d: "M-11.57 -1.8Q-11.48 -3.24 -10.31 -3.51Q-9.95 -3.33 -10.31 -2.97Q-10.85 -2.52 -10.94 -1.8Q-11.3 -1.26 -11.57 -1.8Z" }] }),
    // the island warrior's: metal ribs, a gold edge
    fan: c => ({ top: [{ s: "#4e3608", w: 1.1, d: "M1.9 12.6L5.2 12.9" }, { s: "#e0b048", w: 0.65, d: "M1.9 12.6L5.2 12.9" }, { f: c, s: darker(c, 0.55), w: 0.35, d: "M-4.01 13.64Q-4.31 12.82 -4.07 11.97Q-4.13 11.1 -3.66 10.35Q-3.48 9.5 -2.83 8.91Q-2.41 8.13 -1.63 7.75Q-1.02 7.12 -0.15 6.96L1.15 10.53L0.61 10.82L0.17 11.25L-0.14 11.78L-0.29 12.37L-0.27 12.98Z" }, { s: darker(c, 0.3), w: 0.25, d: "M-0.5 12.68L-3.3 12.78M-0.43 12.02L-3.15 11.34M-0.18 11.4L-2.6 10M0.23 10.87L-1.71 8.86M0.77 10.48L-0.54 8.01" }, { s: "#4e3608", w: 0.7, d: "M1.9 12.6L-3.71 13.59M1.9 12.6L-3.77 12M1.9 12.6L-3.38 10.46M1.9 12.6L-2.59 9.09M1.9 12.6L-1.45 7.99M1.9 12.6L-0.05 7.24" }, { s: "#e0b048", w: 0.38, d: "M1.9 12.6L-3.71 13.59M1.9 12.6L-3.77 12M1.9 12.6L-3.38 10.46M1.9 12.6L-2.59 9.09M1.9 12.6L-1.45 7.99M1.9 12.6L-0.05 7.24" }, { f: "#efc650", s: "#6e4a10", w: 0.28, d: "M-4.01 13.64Q-4.31 12.82 -4.07 11.97Q-4.13 11.1 -3.66 10.35Q-3.48 9.5 -2.83 8.91Q-2.41 8.13 -1.63 7.75Q-1.02 7.12 -0.15 6.96L0.12 7.71L-1.16 8.39L-2.2 9.4L-2.92 10.65L-3.27 12.06L-3.22 13.5Z" }, { f: "#efc650", s: "#6e4a10", w: 0.28, d: ell(1.9, 12.6, 0.7, 0.7) }] }),
    // the demon hunter's: slim, its ring alight
    mic: c => ({ top: [{ f: "#3a3646", s: "#14121a", w: 0.3, d: "M3.9 13.5L4.4 8.6H6.1L5.2 13.6Q4.5 13.9 3.9 13.5Z" }, { s: "#8a84a0", w: 0.25, d: "M4.7 12.8L5 9.4" }, { f: lighter(c, 0.3), o: 0.4, d: ell(5.3, 8.5, 1.9, 1) }, { f: lighter(c, 0.45), s: darker(c, 0.3), w: 0.25, d: "M4 7.9H6.6L6.4 9H4.2Z" },
        { f: "#c8c4d4", s: "#4a4656", w: 0.3, d: "M4 7.9Q3.5 5 5.3 4.9Q7.1 5 6.6 7.9Z" }, { s: "#7e7890", w: 0.22, d: "M3.9 6.9H6.7M4.1 6H6.5M4.8 5V7.9M5.8 5V7.9" }] }),
    // the one that rushes or drags: worn sticks, one of them splintered
    drumsticks: () => ({ top: [{ s: "#4a2e16", w: 1.15, d: "M5.2 11.5L-3 13.5" }, { s: "#c8965a", w: 0.7, d: "M5.2 11.5L-3 13.5" }, { f: "#f0d8ac", s: "#4a2e16", w: 0.28, d: ell(-3.5, 13.45, 0.9, 0.75) }, { s: "#4a2e16", w: 1.15, d: "M5.4 13.6L-3.2 9.9" }, { s: "#e4bc84", w: 0.7, d: "M5.4 13.6L-3.2 9.9" }, { f: "#f0d8ac", s: "#4a2e16", w: 0.28, d: ell(-3.7, 9.65, 0.9, 0.75) }, { s: "#7a4e26", w: 0.3, d: "M-1.7 10.3L-1.3 10.8" }] }),
    // the bubble teacher's: a ring on a handle, and a bubble that came out square
    bubblewand: c => ({ top: [{ s: darker(c, 0.5), w: 1.1, d: "M4.3 13.2L5.02 8.05" }, { s: c, w: 0.65, d: "M4.3 13.2L5.02 8.05" }, { f: "#bfe6f4", o: 0.45, d: ell(5.35, 6.3, 1.6, 1.6) }, { s: darker(c, 0.5), w: 1.05, d: ell(5.35, 6.3, 1.7, 1.7) }, { s: c, w: 0.6, d: ell(5.35, 6.3, 1.7, 1.7) },
        { f: "#d4effa", o: 0.6, d: "M5.6 -1.5L8.9 -0.9L8.3 2.4L5 1.8Z" }, { s: "#4a9ac0", w: 0.35, d: "M5.9 -1.5L8.6 -1Q8.9 -0.9 8.9 -0.6L8.4 2.1Q8.3 2.4 8 2.4L5.3 1.9Q5 1.8 5 1.5L5.5 -1.2Q5.6 -1.5 5.9 -1.5Z" }, { s: "#e88ac0", w: 0.3, d: "M5.7 1.4L5.9 0.2" }, { s: "#ffffff", w: 0.45, d: "M8.2 -0.3L8 0.8" }, { f: "#d4effa", s: "#4a9ac0", w: 0.25, d: ell(8.8, 5, 0.7, 0.7) }] }),
    // the special agent's: a thick diner mug, black, one wisp
    coffee: () => ({ top: [{ s: "#5e5244", w: 1.5, d: "M1.3 9.7Q3.9 9.5 3.6 11Q3.3 12.5 1.3 12.3" }, { s: "#f4efe2", w: 0.9, d: "M1.3 9.7Q3.9 9.5 3.6 11Q3.3 12.5 1.3 12.3" }, { f: "#f4efe2", s: "#5e5244", w: 0.35, d: "M-4 8.6H1.6L1.3 13.3Q1.2 14 0.4 14H-2.8Q-3.6 14 -3.7 13.3Z" }, { f: "#d4c9b2", d: "M0.4 8.9H1.4L1.1 13.2Q1 13.8 0.4 13.8H-0.5Q0.3 12.8 0.4 8.9Z" },
        { s: "#3a6a5c", w: 0.35, d: "M-3.7 10.9H1.3M-3.65 11.7H1.25" }, { f: "#f4efe2", s: "#5e5244", w: 0.35, d: ell(-1.2, 8.6, 2.85, 0.8) }, { f: "#1e120c", d: ell(-1.2, 8.65, 2.2, 0.5) }, { s: "#a89c8c", w: 0.35, o: 0.85, d: "M-2.1 7.6Q-3.3 6.5 -2.5 5.4Q-1.8 4.4 -2.7 3.4" }] }),
    // the boy on the red lion boat's: two short tubes, red and blue, gold rings
    spyglass: () => ({ top: [{ f: "#2e5ea8", s: "#14284a", w: 0.32, d: "M3.39 13.48L3.97 9.32L5.65 9.56L5.07 13.72Z" }, { f: "#5f8cd0", d: "M3.72 13.23L4.24 9.56L4.64 9.62L4.12 13.28Z" }, { f: "#c8342c", s: "#4e100c", w: 0.32, d: "M3.57 9.67L4.01 5.09L6.78 5.48L5.95 10.01Z" }, { f: "#ec6a58", d: "M4.08 8.94L4.37 5.75L4.87 5.82L4.47 8.99Z" },
        { f: "#edbf40", s: "#6e4a10", w: 0.28, d: "M3.07 13.94L3.19 13.05L5.37 13.36L5.25 14.25ZM3.31 10.04L3.45 9.05L6.23 9.44L6.09 10.43ZM3.66 5.44L3.8 4.45L7.16 4.93L7.02 5.92Z" }, { f: "#bfe4f2", s: "#3a6a84", w: 0.2, d: "M4.19 4.51Q5.59 3.9 6.77 4.87Z" }] }),
    // the paper cone on its elastic
    partyhat: c => ({ top: [{ s: "#efe8da", w: 0.3, d: "M3.1 4.2Q1.5 7.6 3.9 11.2M9.9 4.2Q11.4 7.6 9 11.2" }, { f: c, s: darker(c, 0.5), w: 0.32, d: "M2.9 4.3L6.9 -6L10.1 4.1Q6.5 5.4 2.9 4.3Z" }, { f: darker(c, 0.2), d: "M7.9 4.6L6.95 -5.5L9.9 4Q9 4.4 7.9 4.6Z" }, { f: lighter(c, 0.6), d: "M3.45 2.9Q6.5 3.9 9.7 2.7L9.2 1.2Q6.5 2.2 4.05 1.3ZM4.85 -0.7Q6.7 0 8.6 -0.8L8.15 -2.2Q6.8 -1.7 5.4 -2.1Z" },
        { f: "#f2c84a", s: "#7a5410", w: 0.25, d: tuft(6.9, -6.2, 1.5) }] }),
    // a glass bowl on its ring, two lights on it
    spacehelmet: () => ({ top: [{ f: "#cfe8f4", o: 0.2, d: ell(6.5, 5.2, 7.5, 7.6) }, { s: "#3e5a6c", w: 0.55, d: ell(6.5, 5.2, 7.5, 7.6) }, { s: "#cfe8f4", w: 0.25, d: ell(6.5, 5.2, 7.3, 7.4) }, { s: "#ffffff", w: 0.75, o: 0.9, d: "M0.9 4.6Q1.4 1.2 4.2 -0.6" }, { s: "#ffffff", w: 0.5, o: 0.8, d: "M12.2 7.2Q11.8 8.8 10.9 9.8" },
        { f: "#e6e9ee", s: "#3a424c", w: 0.32, d: "M1.2 10.9Q6.5 13.1 11.8 10.9L12.3 12.6Q6.5 15.2 0.7 12.6Z" }, { f: "#a8b0ba", d: "M0.9 12.1Q6.5 14.5 12.1 12.1L12.2 12.6Q6.5 15 0.8 12.6Z" }, { f: "#d8452f", s: "#3a424c", w: 0.2, d: ell(3.1, 12.45, 0.5, 0.45) }] }),
    // hair standing up in spikes, no two alike
    powerhair: () => ({ top: [{ f: "#f6cf3c", s: "#6e4a08", w: 0.32, d: "M1.5 5.3L-1.4 2.2L1 1.9L-0.6 -2.6L2.6 -0.8L2.6 -6.6L5.4 -2.7L8.2 -8.4L8.7 -2.8L12.6 -5.2L11.3 -0.9L15 -0.4L12 2.2L11.5 5.1Q10.2 3.5 9.2 3.4L8.1 4.6L7 2.9L5.6 5.2L4.6 3.2Q2.8 3.6 1.5 5.3Z" }, { f: "#d99a1c", d: "M8.1 -7.4L8.5 -2.5L12.2 -4.7L11 -0.7L14.3 -0.2L11.8 2L11.3 4.5Q10 3 9 3Q10.2 1 8.6 -0.4Q7.6 -2 8.1 -7.4Z" }, { s: "#fff3a8", w: 0.4, d: "M0.6 -1.2L2.4 1.4M3.3 -4.6L4.2 -0.4M6.6 -3.6L6.2 0" }], fx: { glow: "#fff0a0" } }),
    // big stars for lenses
    starglasses: c => ({ top: [{ s: darker(c, 0.55), w: 0.9, d: "M5.8 6.2H6.8" }, { f: c, s: darker(c, 0.55), w: 0.3, d: starP(4, 6.6, 2.3, 0.56) + starP(8.5, 6.6, 2.3, 0.56) }, { f: darker(c, 0.55), d: starP(4, 6.65, 1.45, 0.58) + starP(8.5, 6.65, 1.45, 0.58) }, { s: "#ffffff", w: 0.3, d: "M3.5 6.5L4.2 5.9M8 6.5L8.7 5.9" }] }),
    // holly round the neck, its leaves with points, its berries in threes
    wreath: c => ({ top: [{ s: "#24381a", w: 1.1, d: "M2.1 9.9Q6.4 13.4 10.7 9.9" }, { f: "#3f7d3a", s: "#1c3014", w: 0.25, d: "M2.46 10.02Q2.44 10.34 1.59 10.97Q2.21 11.23 1.84 11.84Q2.6 12.01 2.4 12.53Q3.27 12.64 3.54 12.98Q3.53 12.55 4.13 11.9Q3.64 11.63 4.11 11.01Q3.44 10.78 3.75 10.19Q2.7 10.25 2.46 10.02ZM5.42 12.39Q5.69 12.58 5.81 13.63Q6.34 13.22 6.68 13.84Q7.21 13.27 7.56 13.7Q8.1 13 8.52 12.94Q8.14 12.73 7.88 11.89Q7.4 12.18 7.1 11.46Q6.56 11.93 6.21 11.36Q5.74 12.31 5.42 12.39ZM8.86 11.56Q8.53 11.59 7.77 10.86Q7.62 11.52 6.96 11.26Q6.92 12.04 6.37 11.93Q6.41 12.81 6.13 13.14Q6.55 13.05 7.29 13.53Q7.47 13 8.16 13.36Q8.28 12.65 8.92 12.86Q8.67 11.83 8.86 11.56Z" }, { f: "#57994a", s: "#1c3014", w: 0.25, d: "M3.94 11.56Q4.13 11.83 3.88 12.86Q4.52 12.65 4.64 13.36Q5.33 13 5.51 13.53Q6.25 13.05 6.67 13.13Q6.39 12.81 6.43 11.93Q5.88 12.04 5.84 11.26Q5.18 11.52 5.03 10.86Q4.27 11.59 3.94 11.56ZM10.34 10.02Q10.1 10.25 9.05 10.19Q9.36 10.78 8.69 11.01Q9.16 11.63 8.67 11.9Q9.27 12.55 9.26 12.98Q9.53 12.64 10.4 12.53Q10.2 12.01 10.96 11.84Q10.59 11.23 11.21 10.97Q10.36 10.34 10.34 10.02ZM7.38 12.39Q7.07 12.3 6.63 11.34Q6.25 11.89 5.73 11.4Q5.41 12.11 4.94 11.81Q4.65 12.64 4.26 12.83Q4.68 12.91 5.19 13.63Q5.56 13.21 6.07 13.8Q6.44 13.19 6.95 13.61Q7.11 12.57 7.38 12.39Z" }, { f: c, s: darker(c, 0.55), w: 0.22, d: ell(5.7, 12.5, 0.62, 0.6) }, { f: c, s: darker(c, 0.55), w: 0.22, d: ell(7.1, 12.5, 0.62, 0.6) }, { f: c, s: darker(c, 0.55), w: 0.22, d: ell(6.4, 13.5, 0.62, 0.6) }, { f: "#ffffff", d: ell(5.5, 12.3, 0.16, 0.16) + ell(6.9, 12.3, 0.16, 0.16) + ell(6.2, 13.3, 0.16, 0.16) }] }),
    // daisies, each stalk through the next
    daisychain: () => ({ top: [{ s: "#2e4a1e", w: 0.75, d: "M2.3 9.9Q6.4 13.6 10.5 9.9M3.9 11.7L3.3 12.9M8.2 12.1L9.2 13.1" }, { s: "#7aa84e", w: 0.4, d: "M2.3 9.9Q6.4 13.6 10.5 9.9M3.9 11.7L3.3 12.9M8.2 12.1L9.2 13.1" }, { f: "#fffdf4", s: "#8a8070", w: 0.2, d: ell(3.31, 10.20, 0.4, 0.4) + ell(3.08, 10.75, 0.4, 0.4) + ell(2.53, 10.98, 0.4, 0.4) + ell(1.98, 10.75, 0.4, 0.4) + ell(1.75, 10.20, 0.4, 0.4) + ell(1.98, 9.65, 0.4, 0.4) + ell(2.53, 9.42, 0.4, 0.4) + ell(3.08, 9.65, 0.4, 0.4) + ell(5.25, 12.04, 0.4, 0.4) + ell(5.02, 12.59, 0.4, 0.4) + ell(4.47, 12.82, 0.4, 0.4) + ell(3.91, 12.59, 0.4, 0.4) + ell(3.69, 12.04, 0.4, 0.4) + ell(3.91, 11.49, 0.4, 0.4) + ell(4.47, 11.26, 0.4, 0.4) + ell(5.02, 11.49, 0.4, 0.4) + ell(7.18, 12.65, 0.4, 0.4) + ell(6.95, 13.20, 0.4, 0.4) + ell(6.40, 13.43, 0.4, 0.4) + ell(5.85, 13.20, 0.4, 0.4) + ell(5.62, 12.65, 0.4, 0.4) + ell(5.85, 12.10, 0.4, 0.4) + ell(6.40, 11.87, 0.4, 0.4) + ell(6.95, 12.10, 0.4, 0.4) + ell(9.11, 12.04, 0.4, 0.4) + ell(8.89, 12.59, 0.4, 0.4) + ell(8.33, 12.82, 0.4, 0.4) + ell(7.78, 12.59, 0.4, 0.4) + ell(7.55, 12.04, 0.4, 0.4) + ell(7.78, 11.49, 0.4, 0.4) + ell(8.33, 11.26, 0.4, 0.4) + ell(8.89, 11.49, 0.4, 0.4) + ell(11.05, 10.20, 0.4, 0.4) + ell(10.82, 10.75, 0.4, 0.4) + ell(10.27, 10.98, 0.4, 0.4) + ell(9.72, 10.75, 0.4, 0.4) + ell(9.49, 10.20, 0.4, 0.4) + ell(9.72, 9.65, 0.4, 0.4) + ell(10.27, 9.42, 0.4, 0.4) + ell(10.82, 9.65, 0.4, 0.4) }, { f: "#f0bc34", s: "#8a5c10", w: 0.15, d: ell(2.53, 10.20, 0.48, 0.48) + ell(4.47, 12.04, 0.48, 0.48) + ell(6.40, 12.65, 0.48, 0.48) + ell(8.33, 12.04, 0.48, 0.48) + ell(10.27, 10.20, 0.48, 0.48) }] }),
    // a barista's: bib and pocket, a strap round the neck, tied behind
    apron: c => ({ body: [{ f: c, s: darker(c, 0.5), w: 0.3, uv: true, over: true, d: "M0 2.2Q2.6 1.6 4.4 2.4Q6.2 4.8 8.6 5.6L8.2 10.4L0 10.4Z" }, { f: lighter(c, 0.18), s: darker(c, 0.5), w: 0.25, uv: true, over: true, d: "M3.4 6.4L6.8 6.6L6.6 9.2L3.3 9.1Z" }, { s: lighter(c, 0.6), w: 0.3, uv: true, over: true, d: "M0.3 9.9H8" }, { s: darker(c, 0.5), w: 0.55, uv: true, d: "M8 5.6Q9.4 4.2 10.2 2" },
            { f: darker(c, 0.15), s: darker(c, 0.5), w: 0.25, uv: true, d: "M10.2 2L8.8 0.4L8.2 2ZM10.2 2L12.3 0.8L12.2 2.7ZM10.1 2L10.4 4.8L11.4 4.4L10.6 2Z" }],
        top: [{ s: darker(c, 0.5), w: 0.9, d: "M2.2 10Q6.4 13 10.7 10" }, { s: c, w: 0.5, d: "M2.2 10Q6.4 13 10.7 10" }] }),
    // the detective's that talks back: loud, its knot loose, hanging crooked
    tie: c => ({ top: [{ s: darker(c, 0.6), w: 0.9, d: "M2.1 9.9Q4.4 11.6 6.8 11.5Q9.2 11.2 10.7 9.9" }, { s: c, w: 0.5, d: "M2.1 9.9Q4.4 11.6 6.8 11.5Q9.2 11.2 10.7 9.9" }].concat(stiff(6.6, 11.4, [{ f: c, s: darker(c, 0.6), w: 0.32, d: "M5.8 12.2L7.9 11.3L11.3 12.5L11.9 14.25L9.2 14.3Z" }, { s: "#f2c84a", w: 0.6, d: "M7.1 12.8L8.9 11.95M8.7 13.8L10.6 12.55" }, { f: lighter(c, 0.12), s: darker(c, 0.6), w: 0.32, d: "M5.4 10.8L7.6 10.5L7.9 11.8L6.3 12.5L5.4 11.9Z" }])) }),
    // plates on a hinged arm, a light in each joint
    mechwings: () => ({ back: [{ f: "#4a525c", s: "#1e242a", w: 0.3, d: "M18.92 3.2L18.45 2.45L18.64 -1.82L19.88 -3.07L20.25 -1.19L20.35 2.57ZM19.67 3.39L19.6 2.47L21.75 -1.51L23.44 -2.17L22.91 -0.21L21.25 3.42ZM20.19 3.84L20.52 2.94L24.2 0.1L26.05 0.17L24.72 1.78L21.63 4.49ZM20.48 4.57L21.1 3.92L25.37 2.88L26.93 3.65L25.17 4.53L21.47 5.69Z" }, { f: "#a4aeb8", s: "#1e242a", w: 0.32, d: "M18.22 4.59L18.78 3.85L23.08 2.13L24.8 2.65L23.08 3.8L19.39 5.55Z" }, { f: "#b8c2cb", s: "#1e242a", w: 0.32, d: "M17.95 3.88L18.17 2.92L21.59 -0.59L23.47 -0.83L22.31 1.03L19.49 4.3Z" }, { f: "#a4aeb8", s: "#1e242a", w: 0.32, d: "M17.45 3.45L17.26 2.51L18.91 -1.96L20.51 -2.91L20.23 -0.8L19.02 3.23Z" }, { f: "#b8c2cb", s: "#1e242a", w: 0.32, d: "M16.73 3.27L16.15 2.55L15.71 -1.92L16.75 -3.4L17.4 -1.49L18.05 2.41Z" }, { s: "#eef3f6", w: 0.3, d: "M16.88 2.31L16.32 -2.41M18.02 2.61L19.67 -2.15M18.83 3.32L22.37 -0.47M19.2 4.45L23.71 2.54" },
        { s: "#1e242a", w: 1.9, d: "M17.2 7.6L16.2 5.4L17.8 3.8" }, { s: "#6e7882", w: 1.25, d: "M17.2 7.6L16.2 5.4L17.8 3.8" }, { f: "#d8452f", s: "#1e242a", w: 0.3, d: ell(17.9, 3.9, 1.25, 1.25) }, { f: "#7ae4ff", s: "#1e5a70", w: 0.2, d: ell(17.9, 3.9, 0.6, 0.6) + ell(16.2, 5.4, 0.45, 0.45) }] }),
    // feathers at the root, fire at the tips
    phoenixwings: () => ({ back: [{ f: "#f2902c", s: "#8a2c10", w: 0.25, d: "M22.71 -6.22Q22.59 -7.94 23.92 -8.71Q24.55 -9.23 24.74 -10.19Q25.57 -9.47 25.66 -8.65Q25.83 -8.3 26.42 -8.42Q25.93 -7.15 25.24 -6.56Q24.43 -5.79 23.6 -5.58ZM23.8 -3.32Q24.22 -4.99 25.72 -5.32Q26.49 -5.61 26.96 -6.47Q27.53 -5.52 27.36 -4.72Q27.42 -4.34 28.01 -4.26Q27.15 -3.21 26.32 -2.86Q25.3 -2.38 24.45 -2.43ZM23.68 0.1Q24.59 -1.33 26.11 -1.22Q26.93 -1.29 27.63 -1.95Q27.89 -0.93 27.48 -0.23Q27.42 0.14 27.97 0.37Q26.83 1.12 25.93 1.21Q24.82 1.39 24.03 1.1ZM22.7 3.4Q23.96 2.36 25.4 2.83Q26.2 2.97 27.06 2.56Q27.02 3.53 26.43 4.05Q26.27 4.36 26.73 4.7Q25.43 5.07 24.54 4.93Q23.43 4.81 22.75 4.36ZM21.3 5.95Q22.75 5.31 24.06 6.04Q24.81 6.34 25.73 6.17Q25.49 7.02 24.81 7.35Q24.59 7.59 24.96 7.99Q23.62 8.03 22.78 7.72Q21.72 7.36 21.15 6.82Z" }, { f: "#ffd45a", d: "M23.6 -6.8Q23.68 -7.86 24.5 -8.45Q24.9 -8.83 25.08 -9.43Q25.49 -9.06 25.47 -8.56Q25.54 -8.36 25.88 -8.48Q25.49 -7.65 25.05 -7.23Q24.53 -6.68 24.04 -6.48ZM24.78 -3.57Q25.18 -4.54 26.14 -4.86Q26.64 -5.09 27 -5.61Q27.28 -5.13 27.1 -4.66Q27.1 -4.45 27.47 -4.46Q26.84 -3.79 26.29 -3.52Q25.63 -3.17 25.1 -3.13ZM24.59 0.16Q25.27 -0.63 26.27 -0.66Q26.82 -0.74 27.32 -1.13Q27.43 -0.61 27.12 -0.22Q27.06 -0.03 27.41 0.06Q26.61 0.51 26.01 0.61Q25.27 0.77 24.76 0.66ZM23.43 3.67Q24.3 3.14 25.27 3.37Q25.82 3.43 26.41 3.22Q26.37 3.7 25.97 3.97Q25.85 4.12 26.16 4.29Q25.27 4.49 24.67 4.43Q23.91 4.38 23.45 4.16ZM21.82 6.33Q22.78 6.05 23.69 6.46Q24.2 6.63 24.82 6.58Q24.69 7 24.24 7.14Q24.09 7.26 24.36 7.47Q23.45 7.45 22.87 7.27Q22.15 7.05 21.75 6.76Z" }, { f: "#e4562e", s: "#6a160c", w: 0.3, d: "M17.2 4.86Q19.88 4.96 21.92 5.65Q23.18 6.32 22.68 6.8Q22.36 7.49 21.2 7.31Q19.33 6.88 17 5.54Z" }, { f: "#d8442a", s: "#6a160c", w: 0.3, d: "M17.42 3.22Q20.69 2.67 23.35 2.92Q25.06 3.34 24.59 3.98Q24.4 4.79 22.96 4.88Q20.58 4.87 17.38 3.98Z" }, { f: "#e4562e", s: "#6a160c", w: 0.3, d: "M17.71 1.59Q21.21 -0.02 24.27 -0.6Q26.31 -0.7 25.98 0.11Q26.02 1.03 24.43 1.58Q21.75 2.32 17.89 2.41Z" }, { f: "#d8442a", s: "#6a160c", w: 0.3, d: "M17.88 0.22Q21.14 -2.6 24.21 -4.23Q26.35 -5.03 26.24 -4.1Q26.55 -3.19 25.01 -2.09Q22.39 -0.43 18.32 0.98Z" }, { f: "#e4562e", s: "#6a160c", w: 0.3, d: "M17.87 -0.69Q20.28 -4.58 22.85 -7.25Q24.74 -8.78 24.89 -7.83Q25.45 -7.06 24.26 -5.44Q22.14 -2.91 18.53 -0.11Z" }, { s: "#ffc24a", w: 0.35, d: "M18.95 -1.61L23.86 -6.87M19.11 -0.27L25.04 -3.55M18.89 1.5L24.81 0.26M18.42 3.43L23.59 3.81M17.94 5.23L21.92 6.48" },
        { f: "#8e2016", s: "#4a0e08", w: 0.28, d: "M17.35 2.65Q19.13 2.25 20.51 2.54Q21.37 2.97 21.06 3.53Q20.88 4.26 20.11 4.3Q18.85 4.23 17.25 3.35Z" }, { f: "#a42a1a", s: "#4a0e08", w: 0.28, d: "M17.74 0.64Q19.48 -0.36 21.03 -0.53Q22.07 -0.39 21.94 0.27Q21.99 1.06 21.19 1.36Q19.84 1.71 17.86 1.36Z" }, { f: "#8e2016", s: "#4a0e08", w: 0.28, d: "M18.01 -1.21Q19.4 -2.89 20.9 -3.7Q22 -4.02 22.1 -3.34Q22.44 -2.62 21.74 -2Q20.51 -1.11 18.39 -0.59Z" }, { f: "#a42a1a", s: "#4a0e08", w: 0.3, d: "M16.4 7.6Q14.9 2.8 16.8 -0.9Q17.7 -2.5 19.4 -1.9Q20.2 -1.2 19.3 -0.4Q17.7 2.6 18.1 7.4Z" }, { s: "#ffc24a", w: 0.4, d: "M16.9 5.8Q16.2 2.4 17.8 -0.4" }] }),
    // the one that flies: blown out behind, lined gold, a short collar
    herocape: c => ({ body: [{ f: "#edbf40", s: "#6e4a10", w: 0.28, uv: true, d: "M0.2 -0.3Q7 -1.2 12.4 -2Q17 -3.8 21 -4.6Q20.4 -2 21.6 0.6Q17.6 0.8 15.6 3.8Q12.6 3.9 10.6 6Q7.4 5.4 5 7.2Q2.8 6.8 1.4 5.8Q0.6 2.6 0.2 -0.3Z" }, { f: c, s: darker(c, 0.5), w: 0.3, uv: true, d: "M0.2 -0.3Q7 -1.2 12.4 -2Q17 -3.8 21 -4.6Q20 -2.6 20.6 -0.6Q16.8 -0.2 14.8 2.7Q11.8 2.8 9.8 4.9Q7 4.4 4.8 6Q2.8 5.7 1.3 4.8Q0.6 2.2 0.2 -0.3Z" },
            { s: darker(c, 0.35), w: 0.4, uv: true, d: "M3.4 0Q5 2.8 4.6 5.4M7.6 -0.5Q9.8 1.6 9.6 4.3M12.4 -1.4Q14.6 0 14.6 2.2M17.4 -3Q18.6 -1.8 18.8 -0.6" }],
        top: [{ f: c, s: darker(c, 0.5), w: 0.3, d: "M1.8 9.7Q4 11.4 6.2 11.8L5.2 13.4Q2.4 12.8 1 11.2ZM11.2 9.7Q9 11.4 6.8 11.8L7.8 13.4Q10.6 12.8 12 11.2Z" }].concat(stiff(6.5, 12, [{ f: "#edbf40", s: "#6e4a10", w: 0.28, d: "M6.5 11L7.9 12.3L6.5 13.7L5.1 12.3Z" }])) }),
    // the ranger's: rough wool to below the belly, the hood down on the shoulders, a leaf at the throat
    cloak: c => { const w = mix(c, "#5c6258", 0.5); return { body: [{ f: w, s: darker(w, 0.5), w: 0.3, uv: true, d: "M0.2 -0.3Q8 -0.8 15.6 -0.2Q16.6 5 17.4 10.1Q15.4 10.5 13.6 9.9Q11 10.5 8.6 9.9Q5.6 10.5 3.4 9.9Q2 10.3 0.8 9.9Q0.4 5 0.2 -0.3Z" }, { s: darker(w, 0.3), w: 0.4, uv: true, d: "M6.2 0.6Q7 5 6 9.7M10.2 0.5Q11.2 5 11 9.7M13.8 0.5Q15 5 15.4 9.7" }, { s: lighter(w, 0.3), w: 0.3, uv: true, d: "M1 9.2Q9 9.8 17 9.3" },
            { f: darker(w, 0.12), s: darker(w, 0.5), w: 0.3, uv: true, d: "M0.2 1.8Q1.4 -2.4 4.2 -2.2Q7.4 -1.6 7.6 0.4Q6.8 2.8 4.2 3.2Q1.8 3.4 0.2 1.8Z" }, { s: darker(w, 0.45), w: 0.4, uv: true, d: "M1.6 0.6Q3.6 -0.9 6.2 0" }],
        top: [{ f: w, s: darker(w, 0.5), w: 0.3, d: "M1.6 9.5Q6.5 12.6 11.4 9.5Q13 11.4 11 12.8Q6.5 14.7 2.2 12.8Q0.3 11.4 1.6 9.5Z" }, { s: darker(w, 0.35), w: 0.35, d: "M2.2 11.3Q6.5 13.8 11 11.3" }].concat(stiff(6.5, 12.4, [{ f: "#a8c8a0", s: "#2a4426", w: 0.28, d: blade(5.6, 14.1, 30, 3.4, 0.95) }, { s: "#f0f6ea", w: 0.25, d: "M5.8 13.7L7 11.7" }])) }; },
    // the one without wheels: a shaped deck, its two pads alight, on a strap
    hoverboard: () => ({ body: [{ s: "#14161a", w: 0.9, uv: true, d: "M7.6 0.2Q4.4 4.4 5 9.6" }, { s: "#5a626c", w: 0.4, uv: true, d: "M7.6 0.2Q4.4 4.4 5 9.6" }, { f: "#7af0c8", s: "#1e6a50", w: 0.28, low: true, d: "M18 6M18.5 4.4M20.5 4.4" + ell(14.4, 5.8, 1.9, 0.75) + ell(22.6, 5.8, 1.9, 0.75) }, { f: "#e85a9a", s: "#5a1638", w: 0.32, low: true, d: "M18 6M18.5 4.4M20.5 4.4M9.8 2.9Q10.4 2.3 11.4 2.9L13.2 3.9H23.8L25.6 2.9Q26.6 2.3 27.2 2.9Q27 5.2 24.4 5.6H12.6Q10 5.2 9.8 2.9Z" },
            { f: "#3a2a3a", low: true, d: "M18 6M18.5 4.4M20.5 4.4M13.2 3.8H23.8L24.6 3.4L24 4.4H13L12.4 3.4Z" }, { s: "#ffd84a", w: 0.45, low: true, d: "M18 6M18.5 4.4M20.5 4.4M16 5H21" }] }),
    // the mercenary's: a broad blade with its guard, the tip on the floor
    mercblade: () => ({ top: [{ f: "#c2cad2", s: "#2a3038", w: 0.32, d: "M2.8 10.8L-3.6 11.4Q-5.6 12 -6.6 13.9L2.8 13.3Z" }, { f: "#8a949e", d: "M2.8 12.3L-5.4 13.2L-6.3 13.8L2.8 13.2Z" }, { s: "#f2f6f8", w: 0.3, d: "M2.4 11.2L-3.4 11.8" }, { f: "#3a3e46", s: "#14161a", w: 0.28, d: "M2.5 9.9Q3.2 9.6 3.6 10L3.8 13.8Q3.2 14.3 2.6 13.9Z" }, { s: "#14161a", w: 1.5, d: "M3.9 12.1L7 12" }, { s: "#a8321e", w: 0.95, d: "M3.9 12.1L7 12" }, { s: "#14161a", w: 0.3, d: "M4.5 11.7L4.9 12.5M5.4 11.6L5.8 12.5M6.3 11.6L6.7 12.4" }] }),
    // the sea king's: three barbed tines on a long shaft
    trident: () => ({ top: [{ s: "#4e3608", w: 1.25, d: "M4.2 14L6.2 -3.4" }, { s: "#d9a83a", w: 0.75, d: "M4.2 14L6.2 -3.4" }, { s: "#fff0b0", w: 0.22, d: "M4.3 12.4L6 -2.6" }, { s: "#4e3608", w: 1.15, d: "M3.9 -6.4Q3.4 -3.4 6.2 -3Q9.2 -2.8 9.4 -5.8M6.2 -3L6.7 -7.4" }, { s: "#e6bb4c", w: 0.65, d: "M3.9 -6.4Q3.4 -3.4 6.2 -3Q9.2 -2.8 9.4 -5.8M6.2 -3L6.7 -7.4" },
        { f: "#e6bb4c", s: "#4e3608", w: 0.28, d: "M4.3 -8.6L4.9 -6L4 -6.4L2.9 -6.2ZM7 -10L7.8 -7L6.7 -7.4L5.6 -7.2ZM9.9 -8L10.5 -5.4L9.4 -5.8L8.4 -5.6Z" }, { f: "#58c0b8", s: "#1e5a58", w: 0.22, d: ell(6.05, -2, 0.85, 0.85) }] }),
    // a white shell, its dark mouth, three prongs about the light
    portalgun: () => ({ top: [{ f: "#aef0ff", o: 0.45, d: ell(-2.2, 11.5, 1.9, 1.9) }, { s: "#16181c", w: 0.95, d: "M0.2 10.4Q-1.4 8.4 -3.8 9.4M0.2 12.8Q-1.2 14 -3.4 13.5" }, { s: "#4a525c", w: 0.4, d: "M0.2 10.4Q-1.4 8.4 -3.8 9.4M0.2 12.8Q-1.2 14 -3.4 13.5" }, { f: "#2a2e34", s: "#16181c", w: 0.28, d: "M1.2 9.6L-0.8 10.2V13L1.2 13.5Z" }, { f: "#4ac4f4", s: "#1a5a7a", w: 0.22, d: ell(-1.2, 11.6, 0.7, 1.05) }, { s: "#16181c", w: 0.8, d: "M0.6 11.5L-3.9 11.5" },
        { f: "#f2f3f5", s: "#3a424c", w: 0.35, d: "M1 9.3Q3.8 8.3 6.2 9.6Q7.6 10.6 7.2 12.4Q6.6 13.9 4.4 13.9Q2.4 14 1 13.7Q1.9 11.6 1 9.3Z" }, { f: "#c4cad2", d: "M1.5 12.2Q4.4 13 7.2 12.1Q6.6 13.6 4.4 13.7Q2.6 13.8 1.3 13.5Q1.6 12.8 1.5 12.2Z" }, { f: "#16181c", d: "M3.4 9.6Q5.2 9.2 6.2 10.4L5.8 11Q4.6 10.2 3.4 10.5Z" }] }),
    // the time lord's: a ringed grip, prongs closed round a light
    sonic: () => ({ top: [{ f: "#a8f4d8", o: 0.45, d: ell(5.55, 5.2, 1.7, 1.7) }, { f: "#c89a54", s: "#3a2410", w: 0.3, d: "M3.7 13.6L4.5 8.8H6L5.2 13.8Q4.4 14.1 3.7 13.6Z" }, { s: "#2a1c10", w: 0.5, d: "M3.9 12.6L5.3 12.8M4.05 11.6L5.45 11.8M4.2 10.6L5.6 10.8" }, { f: "#dfe4e8", s: "#3a424c", w: 0.28, d: "M4.5 7.6H6.4L6.2 9.1H4.3Z" }, { s: "#3a424c", w: 0.75, d: "M4.7 7.6Q3.7 6 4.9 4.2M6.2 7.6Q7.5 6.2 6.5 4.3" }, { s: "#c8ced4", w: 0.35, d: "M4.7 7.6Q3.7 6 4.9 4.2M6.2 7.6Q7.5 6.2 6.5 4.3" }, { f: "#4ae0a0", s: "#126a48", w: 0.22, d: ell(5.6, 5.5, 0.7, 1) }, { f: "#e8fff4", d: ell(5.45, 5.1, 0.25, 0.35) }] })
};
// a ball of fur: nine soft locks of uneven size
function tuft(x, y, r) {
    const q = v => +v.toFixed(2), at = (a, k) => q(x + k * Math.cos(a)) + " " + q(y + k * Math.sin(a));
    let d = "M" + at(0, r * 0.88);
    for (let i = 0; i < 9; i++)
        d += "Q" + at(i * 0.698 + 0.45, r * (i % 3 === 0 ? 1.5 : 1.28)) + " " + at((i + 1) * 0.698, r * (i % 2 ? 0.84 : 0.92));
    return d + "Z";
}
// a pointed leaf: its foot, the way it points (degrees from upright), its length, half its width
function blade(x, y, a, l, w) {
    const r = a * Math.PI / 180, at = (u, v) => +(x + u * Math.sin(r) + v * Math.cos(r)).toFixed(2) + " " + +(y - u * Math.cos(r) + v * Math.sin(r)).toFixed(2);
    return "M" + at(0, 0) + "Q" + at(l * 0.35, -w * 1.5) + " " + at(l, 0) + "Q" + at(l * 0.35, w * 1.5) + " " + at(0, 0) + "Z";
}
// a flower's five petals, apart
function posy(x, y, r) {
    let d = "";
    for (let i = 0; i < 5; i++)
        d += ell(+(x + r * 0.6 * Math.sin(i * 1.2566)).toFixed(2), +(y - r * 0.6 * Math.cos(i * 1.2566)).toFixed(2), +(r * 0.35).toFixed(2), +(r * 0.35).toFixed(2));
    return d;
}
// a stiff thing's parts: not bent when the head turns, all moved as x, y is (CatMoves.js yawD)
const stiff = (x, y, parts) => parts.map(m => Object.assign({}, m, { d: `M${x} ${y}${m.d}` }));
// [id, name, slot, price, the move it teaches]; the id is its drawing in gear
const accessories = [
    ["beanie", "Beanie", "head", 300], ["beret", "Beret", "head", 300], ["partyhat", "Party hat", "head", 250], ["flowers", "Flower crown", "head", 400],
    ["headphones", "Headphones", "head", 500, "drops a beat"], ["toque", "Chef's hat", "head", 600, "pounds mochi"], ["santa", "Santa hat", "head", 600, "snow flurry"],
    ["witch", "Witch hat", "head", 600], ["crown", "Crown", "head", 1500, "crowns itself"], ["tophat", "Top hat", "head", 900, "takes a bow"], ["cap", "Cap", "head", 200],
    ["straw", "Straw hat", "head", 250], ["cowboy", "Cowboy hat", "head", 450], ["earmuffs", "Earmuffs", "head", 220], ["headband", "Headband", "head", 150],
    ["laurel", "Laurel wreath", "head", 800, "victory lap"], ["tiara", "Tiara", "head", 1200], ["halo", "Halo", "head", 2000], ["horns", "Devil horns", "head", 350],
    ["antlers", "Antlers", "head", 400], ["elfhat", "Elf hat", "head", 350], ["hearthead", "Heart boppers", "head", 300], ["bunnyears", "Bunny ears", "head", 450, "binky"],
    ["eggshell", "Eggshell", "head", 200], ["bonnet", "Bonnet", "head", 300], ["ribbon", "Ribbon", "head", 150], ["rose", "Rose", "head", 250], ["blossom", "Blossom", "head", 200],
    ["leafcrown", "Leaf crown", "head", 350, "leaf fall"], ["candle", "Candle", "head", 300], ["papercrown", "Paper crown", "head", 120], ["pumpkin", "Pumpkin", "head", 500, "boo"],
    ["star", "Star topper", "head", 700, "wish star"], ["mandarin", "Mandarin hat", "head", 400], ["lantern", "Paper lantern", "head", 450], ["gemcirclet", "Circlet", "head", 1100],
    ["pickyhat", "Opinionated hat", "head", 1800, "casts a spell"], ["herocap", "Hero's cap", "head", 650], ["plumbercap", "Plumber's cap", "head", 550, "somersault"],
    ["tricorne", "Captain's tricorne", "head", 900], ["viking", "Raider's helmet", "head", 800, "war dance"], ["knighthelm", "Knight's helm", "head", 1400, "charges"],
    ["spacehelmet", "Bubble helmet", "head", 2400, "floats off"], ["fedora", "Adventurer's fedora", "head", 700], ["deerstalker", "Detective's deerstalker", "head", 750, "spyglass"],
    ["propeller", "Propeller beanie", "head", 600, "floats off"], ["unicorn", "Unicorn horn", "head", 2200, "horn sparkle"], ["jester", "Jester's hat", "head", 500, "juggles beans"],
    ["gradcap", "Graduation cap", "head", 450, "takes a bow"], ["powerhair", "Power-up hair", "head", 3500, "shines"], ["mushroom", "Power mushroom", "head", 650, "binky"],
    ["glasses", "Round glasses", "face", 300], ["shades", "Sunglasses", "face", 400], ["monocle", "Monocle", "face", 500, "sips tea"], ["heartglasses", "Heart glasses", "face", 350, "blows a kiss"],
    ["fangs", "Fangs", "face", 300], ["hoop", "Earring", "face", 250], ["goggles", "Steam goggles", "face", 550], ["visor", "Optic visor", "face", 1200, "scans"],
    ["endoeye", "Endo eye", "face", 1600, "reboot"], ["eyepatch", "Eyepatch", "face", 200], ["cinema", "Cinema specs", "face", 300], ["aviators", "Wingman aviators", "face", 650, "victory lap"],
    ["wizardspecs", "Boy-wizard specs", "face", 900, "casts a spell"], ["starglasses", "Pop-star shades", "face", 500, "drops a beat"], ["moustache", "Little grey moustache", "face", 400],
    ["clownnose", "Clown nose", "face", 150, "juggles beans"], ["shinobi", "Shinobi mask", "face", 850, "vanishes in smoke"], ["turtlemask", "Shell-brother mask", "face", 600, "somersault"],
    ["pixelshades", "Pixel shades", "face", 1300, "glitches out"], ["masquerade", "Masquerade mask", "face", 700], ["snorkel", "Snorkel mask", "face", 450, "blows bubbles"], ["blush", "Rosy cheeks", "face", 150, "happy trill"],
    ["scarf", "Scarf", "neck", 300], ["bowtie", "Bow tie", "neck", 250], ["bandana", "Bandana", "neck", 250], ["bell", "Bell", "neck", 200, "beckons"], ["tie", "Tie", "neck", 300],
    ["chain", "Chain", "neck", 600], ["jewelcollar", "Gem collar", "neck", 1100], ["medalribbon", "Medal", "neck", 900, "victory lap"], ["wreath", "Holly wreath", "neck", 350],
    ["bigbow", "Big bow", "neck", 300], ["knot", "Lucky knot", "neck", 400, "beckons"], ["daisychain", "Daisy chain", "neck", 200, "petal shower"], ["apron", "Apron", "neck", 450, "pulls a shot"],
    ["ascot", "Ascot", "neck", 500], ["lei", "Island lei", "neck", 400, "hot spring"], ["pearls", "String of pearls", "neck", 1500], ["dogtag", "Bunker tag", "neck", 350],
    ["ruff", "Royal ruff", "neck", 800], ["stethoscope", "Stethoscope", "neck", 700], ["camera", "Tourist camera", "neck", 650], ["whistle", "Coach's whistle", "neck", 200],
    ["locket", "Locket", "neck", 750], ["hourglass", "Hourglass pendant", "neck", 1900, "fades through the bar"], ["spikes", "Punk collar", "neck", 450, "drums the bar"], ["boa", "Feather boa", "neck", 550, "spins on the spot"],
    ["cape", "Cape", "back", 700], ["batwings", "Bat wings", "back", 1200, "takes flight"], ["cupidwings", "Cupid wings", "back", 1200, "takes flight"], ["backpack", "Backpack", "back", 400],
    ["jetpack", "Jetpack", "back", 3000, "takes flight"], ["turtleshell", "Half-shell", "back", 900], ["snailshell", "Turbo shell", "back", 700, "victory lap"],
    ["fairywings", "Fairy wings", "back", 1400, "takes flight"], ["dragonwings", "Dragon wings", "back", 3200, "breathes fire"], ["butterflywings", "Butterfly wings", "back", 1300, "takes flight"],
    ["beewings", "Bee wings", "back", 800, "takes flight"], ["mechwings", "Mech wings", "back", 2800, "takes flight"], ["phoenixwings", "Phoenix wings", "back", 4000, "rises from the ashes"],
    ["broom", "Seeker's broom", "back", 1700, "floats off"], ["herocape", "Super cape", "back", 1500, "victory lap"], ["cloak", "Ranger's cloak", "back", 1000, "vanishes in smoke"],
    ["quiver", "Tribute's quiver", "back", 750], ["bladeback", "Hero's blade", "back", 2000, "charges"], ["starshield", "Star-spangled shield", "back", 1800, "charges"],
    ["protonpack", "Spook-catcher pack", "back", 2200, "boo"], ["lute", "Bard's lute", "back", 900, "happy trill"], ["balloons", "Flying-house balloons", "back", 2500, "floats off"],
    ["scuba", "Scuba tank", "back", 600, "blows bubbles"], ["bindle", "Bindle", "back", 180], ["hoverboard", "Hover board", "back", 2600, "spins on the spot"],
    ["wand", "Elder twig", "paw", 2400, "casts a spell"], ["lasersword", "Laser sword", "paw", 3000, "spins on the spot"], ["mercblade", "Mercenary's blade", "paw", 2200, "charges"],
    ["keysword", "Key sword", "paw", 1600, "opens a portal"], ["staff", "Grey pilgrim's staff", "paw", 2000, "casts a spell"], ["hammer", "Thunder hammer", "paw", 2800, "calls lightning"],
    ["trident", "Sea king's trident", "paw", 1500, "blows bubbles"], ["spyglass", "Spyglass", "paw", 500, "spyglass"], ["brush", "Paintbrush", "paw", 350, "paints"],
    ["teacup", "Teacup", "paw", 300, "sips tea"], ["mallet", "Mochi mallet", "paw", 450, "pounds mochi"], ["bubblewand", "Bubble wand", "paw", 250, "blows bubbles"],
    ["drumsticks", "Drumsticks", "paw", 400, "drums the bar"], ["mic", "Microphone", "paw", 600, "drops a beat"], ["torch", "Torch", "paw", 500, "shines"],
    ["umbrella", "Practically perfect umbrella", "paw", 1800, "floats off"], ["balloon", "Balloon", "paw", 200, "floats off"], ["portalgun", "Portal device", "paw", 3200, "opens a portal"],
    ["gauntlet", "Snap gauntlet", "paw", 5000, "vanishes in smoke"], ["glove", "Smooth glove", "paw", 1200, "moonwalk"], ["whip", "Adventurer's whip", "paw", 700],
    ["pickaxe", "Block pickaxe", "paw", 800], ["ring", "Precious ring", "paw", 2500, "fades through the bar"], ["sonic", "Sonic spanner", "paw", 1400, "scans"],
    ["fan", "Paper fan", "paw", 350, "nine-tail fan"], ["snitch", "Golden flutterball", "paw", 1900, "wish star"], ["coffee", "Cup of joe", "paw", 150, "sneaks a sip"]
].map(([id, name, slot, price, move]) => ({ id, name, slot, price, move: move ?? "", coloured: (kit[id] ?? gear[id]).length > 0 }));
const accById = {};
accessories.forEach(x => accById[x.id] = x);
const slots = [{ id: "head", name: "Head" }, { id: "face", name: "Face" }, { id: "neck", name: "Neck" }, { id: "back", name: "Back" }, { id: "paw", name: "Paw" }];
// the paw things held up in front of the chest (drawn standing up from the grip); lying, CafeCat lays them along the floor
const RAISED = { lasersword: 1.3, mic: 1.3, wand: 1.3, sonic: 1.3, torch: 1.2, spyglass: 1.2, bubblewand: 1.15, staff: 1, trident: 1 }; // and drawn this much bigger
const LEAN = { brush: 34, glove: 4, gauntlet: 4 }; // lying, laid flat ahead of the paw: how far (degrees) it leans forward of upright when held
const RISE = { glove: 1.3, gauntlet: 1.5, bubblewand: 1, spyglass: 0.6, torch: 0.5 }; // and how far it is lifted there, so its lower edge is level with the paw
const LAID = { glove: -1.2, gauntlet: -1.9, staff: 7, trident: 7, lasersword: 4 }; // lying, slid back this far along itself through the paw, so a long one does not reach far out ahead
// the colour a thing is first worn in: gold for the halo, green for the hero's cap, red for the rest
const accColour = id => ({ halo: gearColours[2], herocap: gearColours[1], locket: gearColours[1], ascot: gearColours[2], dragonwings: gearColours[2], fan: gearColours[1], cloak: gearColours[1] })[id] ?? gearColours[0];
// a look with its accessories on ({ head: { id, c }, ... }), and the moves they teach; neck first so a hat
// sits over the glasses, and the paw's last so what it holds is in front
function dress(lk, wearing) {
    // a head in profile (a plan's head.eyes 1: a unicorn's, a kirin's, a griffin's) wears nothing over its eyes: glasses,
    // shades and a monocle are drawn for two eyes face on
    const one = lk.plan && lk.plan.head && lk.plan.head.eyes === 1;
    const on = ["back", "neck", "face", "head", "paw"].filter(k => !(one && k === "face")).map(k => wearing && wearing[k]).filter(w => w && accById[w.id]);
    if (!on.length)
        return lk;
    const g = on.map(w => {
        const p = (kit[w.id] ?? gear[w.id])(w.c || accColour(w.id));
        if (accById[w.id].slot === "paw") // drawn round the grip (4.4, 12.6) and held at the front paw (CafeCat), not on the head;
            p.top = p.top.map(m => Object.assign({ paw: true }, RAISED[w.id] ? { lift: RAISED[w.id] } : {}, LAID[w.id] ? { laid: LAID[w.id] } : {}, LEAN[w.id] ? { lean: LEAN[w.id] } : {}, RISE[w.id] ? { rise: RISE[w.id] } : {}, m)); // lift: held up (its size), laid down lying

        return merge(p, { moves: accById[w.id].move ? [accById[w.id].move] : [] });
    }).reduce(merge, {});
    const marks = {};
    for (const k in lk.marks)
        marks[k] = lk.marks[k].concat(k === "top" && g.top ? g.top.map(m => worn(m, lk.fur)) : g[k]); // dressed knowing the fur
    return Object.assign({}, lk, { marks, fx: Object.assign({}, lk.fx, g.fx), moves: lk.moves.concat(g.moves) });
}

// ---- the draw: every tin draws from its own pool, by tier ----
const tins = [{ id: "main", name: "Café tin", c: "#c08550" }, { id: "streak", name: "Streak tin", c: "#4b84b6" }].concat(holidays.map(h => ({ id: h.id, name: h.name + " tin", c: h.c })));
const pools = {}; // the weather pools too: the café tin draws from one while its weather lasts
for (const tn of tins.concat(weathers)) {
    pools[tn.id] = {};
    for (const t of tiers)
        pools[tn.id][t.id] = { skins: [], total: 0 };
}
for (const s of list) { // one pass; secrets belong to no tin
    const p = pools[s.pool]?.[s.tier];
    if (p) {
        p.skins.push(s);
        p.total += s.w;
    }
}
// where a pool's skins come from, for the club's labels: "Café tin", or "Café tin in the rain"
function poolName(id) {
    const w = weathers.find(x => x.id === id);
    return w ? "Café tin " + w.at : (tins.find(t => t.id === id) ?? { name: "" }).name;
}
// the wishlist: up to WISH skins not owned yet, each WISHED times as likely within its tier (the tier odds stay)
const WISH = 3, WISHED = 2;
const weight = (s, wish) => s.w * (wish && wish.includes(s.id) ? WISHED : 1);
function chance(id, wish) {
    const s = byId[id];
    return tierOf[s.tier].p * weight(s, wish) / pools[s.pool][s.tier].skins.reduce((a, x) => a + weight(x, wish), 0);
}
// "1 in 4,812"
function odds(id, wish) {
    if (!pools[byId[id].pool])
        return "no tin"; // a secret
    const pool = byId[id].pool, w = pool.startsWith("wx-") ? WEATHERED : pool === "main" ? 1 - WEATHERED : 1; // weather skins: a café tin in that weather
    return "1 in " + String(Math.round(1 / (chance(id, wish) * w))).replace(/\B(?=(\d{3})+(?!\d))/g, ","); // QML's toLocaleString leaves out the commas
}
// how much likelier a Legendary or better is after `since` tins without one: 0.03 for +3%
function dry(since) {
    return Math.floor((since ?? 0) / DRY) / 100;
}
// one tin of a pool, `since` tins after its last Legendary or better (see dry); wished skins weigh WISHED times
// as much; luck (0.12 for +12%, from the cat's gifts) makes Epic or better that much likelier
function roll(pool, rand, since, wish, luck) {
    rand = rand ?? Math.random;
    const ts = tiers, d = dry(since);
    const p = t => t.p * (t.rank >= 3 ? 1 + (luck ?? 0) : 1) * (t.rank >= 4 ? 1 + d : 1);
    let x = rand() * ts.reduce((a, t) => a + p(t), 0), tier = ts[ts.length - 1];
    for (const t of ts)
        if ((x -= p(t)) < 0) {
            tier = t;
            break;
        }
    const c = sums(pool, tier.id, wish), y = rand() * c.cum[c.cum.length - 1];
    let lo = 0, hi = c.cum.length - 1; // the first skin whose running total passes y
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (y < c.cum[mid])
            hi = mid;
        else
            lo = mid + 1;
    }
    return c.ps[lo].id;
}
// a pool tier's running weight totals for a wish list, kept between rolls: re-adding a tier's 750 weights per tin
// made 10,000 tins take 1.4 s in the shell. Same sums in the same order as a plain reduce, so the same total.
const sumsKept = {};
let sumsN = 0;
function sums(pool, tier, wish) {
    const key = pool + "|" + tier + "|" + (wish ?? []).join(",");
    let c = sumsKept[key];
    if (!c) {
        if (++sumsN > 500) { // wish lists come and go: start over now and then rather than grow for ever
            for (const k in sumsKept)
                delete sumsKept[k];
            sumsN = 1;
        }
        const ps = pools[pool][tier].skins, cum = [];
        let t = 0;
        for (const s of ps)
            cum.push(t += weight(s, wish));
        c = sumsKept[key] = { ps, cum };
    }
    return c;
}
// n tins of a kind, drawn one after another (Wardrobe.openMany; open() is n = 1). st: { owned, shinies, dry, wish },
// left as it was; o: { wx (the weather's pool kind, "" without a reading), wxP, luck, shinyP, dupe, xpOf }.
// Returns { out: [draws], owned, shinies, dry }. The rand calls per tin are always pool (café tin with weather
// only), roll, shiny, so n at once and n single opens are the same draws (dev/tests/tin-test.js).
function drawMany(kind, n, st, o, rand) {
    const owned = Object.assign({}, st.owned), shinies = Object.assign({}, st.shinies), out = [];
    let dry = st.dry;
    for (let i = 0; i < n; i++) {
        const pity = dry >= DRY; // the dry-spell boost was on
        const pool = kind === "main" && o.wx && rand() < o.wxP ? "wx-" + o.wx : kind;
        const wishing = st.wish.filter(w => !owned[w]);
        const id = roll(pool, rand, dry, wishing, o.luck), wished = wishing.includes(id);
        const t = tierOf[byId[id].tier];
        const shiny = rand() < o.shinyP;
        const isNew = shiny ? !shinies[id] : !owned[id];
        const got = isNew ? 0 : t.beans + o.dupe;
        const xp = isNew ? o.xpOf[t.id] : Math.ceil(o.xpOf[t.id] / 2);
        owned[id] = (owned[id] ?? 0) + 1;
        if (shiny)
            shinies[id] = (shinies[id] ?? 0) + 1;
        dry = t.rank >= 4 ? 0 : dry + 1;
        out.push({ id, tier: t.id, kind, pool, isNew, shiny, beans: got, xp, pity: pity && t.rank >= 4, wished });
    }
    return { out, owned, shinies, dry };
}
// the collection's counts for the achievements (Club.owns): skins owned per tier ("t-<tier>"), per tin and weather
// pool ("p-<pool>"), and 1 for a pool owned in full ("pc-<pool>"). One pass: a filter per tier and per pool took
// 27 ms in the shell with each tin opened. Secrets and the Unique skin are in no tin pool and count in neither.
function ownCounts(owned) {
    const s = {};
    for (const t of tiers)
        s["t-" + t.id] = 0;
    for (const id in pools)
        s["p-" + id] = 0;
    for (const k of list)
        if (owned[k.id]) {
            if (("t-" + k.tier) in s)
                s["t-" + k.tier]++;
            if (("p-" + k.pool) in s)
                s["p-" + k.pool]++;
        }
    for (const id in pools)
        s["pc-" + id] = s["p-" + id] === tiers.reduce((x, t) => x + pools[id][t.id].skins.length, 0) ? 1 : 0;
    return s;
}
// A run of draws (tins or trade-ins) summed up as it comes in, so a big Open keeps no list of every draw: the totals
// the haul card and Club.drew read, and one group per skin (a shiny apart) as haul() lists them. Feed it a chunk at a
// time; tally(null, draws) starts one. firstBig: the place in the run (from 1) of the first Epic or better.
const BIG = ["legendary", "mythic", "insanity"];
const CHUNK = 2000; // tins a big Open draws per frame (Wardrobe.openLots); more than this go in chunks
function tally(acc, draws) {
    acc = acc ?? { n: 0, trade: false, fresh: 0, shiny: 0, beans: 0, xp: 0, pity: false, shinyBig: false, firstBig: 0, hol: 0, by: {} };
    for (const r of draws) {
        const k = r.id + (r.shiny ? "*" : ""), g = acc.by[k] ?? (acc.by[k] = { id: r.id, tier: r.tier, shiny: r.shiny, n: 0, isNew: false, beans: 0 });
        g.n++;
        g.isNew = g.isNew || r.isNew;
        g.beans += r.beans;
        if (!acc.n++)
            acc.trade = !!r.trade;
        acc.fresh += r.isNew ? 1 : 0;
        acc.shiny += r.shiny ? 1 : 0;
        acc.beans += r.beans;
        acc.xp += r.xp;
        acc.pity = acc.pity || !!r.pity;
        acc.shinyBig = acc.shinyBig || r.shiny && BIG.includes(r.tier);
        if (!acc.firstBig && (r.tier === "epic" || BIG.includes(r.tier)))
            acc.firstBig = acc.n;
        if (holidays.some(x => x.id === r.kind))
            acc.hol++;
    }
    return acc;
}
// a tally's groups, rarest first, then most copies: { id, tier, shiny, n, isNew, beans }
function rows(acc) {
    return Object.values(acc.by).sort((a, b) => tierOf[b.tier].rank - tierOf[a.tier].rank || b.shiny - a.shiny || b.n - a.n || (a.id < b.id ? -1 : 1));
}
// a haul's summary: one row per skin (shiny apart), as rows()
function haul(draws) {
    return rows(tally(null, draws));
}
// owned and shinies with a tally's skins added: what the draws themselves left, when nothing else came in between
function addTally(owned, shinies, acc) {
    const o = Object.assign({}, owned), sh = Object.assign({}, shinies);
    for (const k in acc.by) {
        const g = acc.by[k];
        o[g.id] = (o[g.id] ?? 0) + g.n;
        if (g.shiny)
            sh[g.id] = (sh[g.id] ?? 0) + g.n;
    }
    return { owned: o, shinies: sh };
}

// ---- a big Open, all at once: the same odds as drawMany without a draw per tin ----
// drawMany's tins are alike but for three things that carry from tin to tin: the dry spell (Legendary or better
// likelier the longer none came), the wishes (a wished skin weighs WISHED times until its first copy) and the
// first copies (new vs duplicate). The tier of a tin depends on the dry spell only through Legendary-or-better, and
// that by one factor for all three, so: the gaps between those are walked (a geometric skip per DRY-tin step, where
// the boost is the same), every other count is split in one go with exact binomial draws (the weather's pool, the
// tiers, the skins, the shinies), and a wished skin's first copy ends its pool tier's split there. 1.6 billion tins
// are about 40 million gaps. openStart/openStep (a slice at a time, for a bar)/openEnd; openFast does all three.
// Returns a tally (as tally() makes, n beyond 2^32 exact) with `dry`, what the kind's dry spell is after.
function binomial(n, p, rand) { // exact: inversion while n·p is small, else BTPE (Kachitvichyanukul & Schmeiser), as numpy
    if (n <= 0 || p <= 0)
        return 0;
    if (p >= 1)
        return n;
    const r = Math.min(p, 1 - p), q = 1 - r;
    let y;
    if (n * r <= 30) {
        const qn = Math.exp(n * Math.log(q)), np = n * r, bound = Math.min(n, np + 10 * Math.sqrt(np * q + 1));
        let px = qn, u = rand();
        y = 0;
        while (u > px) {
            y++;
            if (y > bound) {
                y = 0;
                px = qn;
                u = rand();
            } else {
                u -= px;
                px = (n - y + 1) * r * px / (y * q);
            }
        }
    } else
        y = btpe(n, r, q, rand);
    return p > 0.5 ? n - y : y;
}
function btpe(n, r, q, rand) {
    const fm = n * r + r, m = Math.floor(fm), p1 = Math.floor(2.195 * Math.sqrt(n * r * q) - 4.6 * q) + 0.5;
    const xm = m + 0.5, xl = xm - p1, xr = xm + p1, c = 0.134 + 20.5 / (15.3 + m);
    let a = (fm - xl) / (fm - xl * r);
    const laml = a * (1 + a / 2);
    a = (xr - fm) / (xr * q);
    const lamr = a * (1 + a / 2), p2 = p1 * (1 + 2 * c), p3 = p2 + c / laml, p4 = p3 + c / lamr, nrq = n * r * q;
    const st = (x, x2) => (13680 - (462 - (132 - (99 - 140 / x2) / x2) / x2) / x2) / x / 166320;
    for (;;) {
        const u = rand() * p4;
        let v = rand(), y;
        if (u <= p1)
            return Math.floor(xm - p1 * v + u);
        if (u <= p2) {
            const x = xl + (u - p1) / c;
            v = v * c + 1 - Math.abs(m - x + 0.5) / p1;
            if (v > 1)
                continue;
            y = Math.floor(x);
        } else if (u <= p3) {
            y = Math.floor(xl + Math.log(v) / laml);
            if (y < 0 || v === 0)
                continue;
            v = v * (u - p2) * laml;
        } else {
            y = Math.floor(xr - Math.log(v) / lamr);
            if (y > n || v === 0)
                continue;
            v = v * (u - p3) * lamr;
        }
        const k = Math.abs(y - m);
        if (k <= 20 || k >= nrq / 2 - 1) {
            const s = r / q, aa = s * (n + 1);
            let F = 1;
            if (m < y)
                for (let i = m + 1; i <= y; i++)
                    F *= aa / i - s;
            else if (m > y)
                for (let i = y + 1; i <= m; i++)
                    F /= aa / i - s;
            if (v <= F)
                return y;
            continue;
        }
        const rho = k / nrq * ((k * (k / 3 + 0.625) + 0.16666666666666666) / nrq + 0.5), t = -k * k / (2 * nrq), A = Math.log(v);
        if (A < t - rho)
            return y;
        if (A > t + rho)
            continue;
        const x1 = y + 1, f1 = m + 1, z = n + 1 - m, w = n - y + 1;
        if (A <= xm * Math.log(f1 / x1) + (n - m + 0.5) * Math.log(z / w) + (y - m) * Math.log(w * r / (x1 * q)) + st(f1, f1 * f1) + st(z, z * z) + st(x1, x1 * x1) + st(w, w * w))
            return y;
    }
}
// failures before the first success, each tin p
const geometric = (p, rand) => p >= 1 ? 0 : Math.floor(Math.log(1 - rand()) / Math.log(1 - p));
// n split over weights ws (an array), in one go: a binomial per share of what is left
function split(n, ws, rand) {
    const out = ws.map(() => 0);
    let left = n, wl = ws.reduce((a, x) => a + x, 0);
    for (let i = 0; i < ws.length && left > 0; i++) {
        const k = i === ws.length - 1 ? left : binomial(left, ws[i] / wl, rand);
        out[i] = k;
        left -= k;
        wl -= ws[i];
    }
    return out;
}
function openStart(kind, n, st, o) {
    const w = (t, d) => t.p * (t.rank >= 3 ? 1 + (o.luck ?? 0) : 1) * (t.rank >= 4 ? 1 + d : 1);
    const low = tiers.filter(t => t.rank < 4), lowW = low.reduce((a, t) => a + w(t, 0), 0);
    return { kind, n, st, o, pos: 0, dry: st.dry ?? 0, low: 0, big: 0, pity: false, firstBig: 0,
             bigP: [], w, epicP: w(tierOf.epic, 0) / lowW };
}
// up to `most` more tins of the walk; returns the share done
function openStep(j, rand, most) {
    const end = Math.min(j.n, j.pos + (most ?? Infinity)), big = tiers.filter(t => t.rank >= 4);
    while (j.pos < end) {
        const step = Math.floor(j.dry / DRY), rem = DRY - j.dry % DRY, avail = Math.min(rem, end - j.pos);
        let pb = j.bigP[step]; // by the step's number: a fraction as a key made a string per gap (330 MB in the shell)
        if (pb === undefined) {
            const d = dry(j.dry), all = tiers.reduce((a, t) => a + j.w(t, d), 0);
            pb = j.bigP[step] = big.reduce((a, t) => a + j.w(t, d), 0) / all;
        }
        const g = geometric(pb, rand), lows = Math.min(g, avail);
        if (!j.firstBig && lows > 0) { // the first Epic among these, if one is
            const e = geometric(j.epicP, rand);
            if (e < lows)
                j.firstBig = j.pos + e + 1;
        }
        j.pos += lows;
        j.low += lows;
        j.dry += lows;
        if (g < avail) { // a Legendary or better
            j.pos++;
            j.big++;
            j.pity = j.pity || j.dry >= DRY;
            if (!j.firstBig)
                j.firstBig = j.pos;
            j.dry = 0;
        }
    }
    return j.pos / j.n;
}
function openEnd(j, rand) {
    const o = j.o, owned = Object.assign({}, j.st.owned), shinies = j.st.shinies, wish = j.st.wish ?? [];
    const lowT = tiers.filter(t => t.rank < 4), bigT = tiers.filter(t => t.rank >= 4);
    const byTier = {};
    split(j.low, lowT.map(t => j.w(t, 0)), rand).forEach((k, i) => byTier[lowT[i].id] = k);
    split(j.big, bigT.map(t => j.w(t, 0)), rand).forEach((k, i) => byTier[bigT[i].id] = k);
    const acc = { n: j.n, trade: false, fresh: 0, shiny: 0, beans: 0, xp: 0, pity: j.pity, shinyBig: false, firstBig: j.firstBig,
                  hol: holidays.some(x => x.id === j.kind) ? j.n : 0, by: {}, dry: j.dry };
    for (const t of tiers) {
        const k = byTier[t.id], wx = j.kind === "main" && o.wx ? binomial(k, o.wxP, rand) : 0;
        for (const [pool, kp] of [[j.kind, k - wx], ["wx-" + o.wx, wx]]) {
            if (!kp)
                continue;
            const ps = pools[pool][t.id].skins, counts = ps.map(() => 0);
            let left = kp;
            for (;;) { // the wished ones not owned yet weigh WISHED times, until each one's first copy
                const W = ps.map(s => wish.includes(s.id) && !owned[s.id]), ws = ps.map((s, i) => W[i] ? 0 : s.w);
                const wishW = ps.reduce((a, s, i) => a + (W[i] ? s.w * WISHED : 0), 0);
                const g = wishW ? geometric(wishW / (wishW + ws.reduce((a, x) => a + x, 0)), rand) : Infinity;
                if (g >= left)
                    break;
                split(g, ws, rand).forEach((c, i) => counts[i] += c);
                let y = rand() * wishW, hit = W.lastIndexOf(true); // which wished one, by weight
                for (let i = 0; i < ps.length; i++)
                    if (W[i] && (y -= ps[i].w * WISHED) < 0) {
                        hit = i;
                        break;
                    }
                counts[hit]++;
                owned[ps[hit].id] = 1;
                left -= g + 1;
            }
            const W = ps.map(s => wish.includes(s.id) && !owned[s.id]);
            split(left, ps.map((s, i) => W[i] ? 0 : s.w), rand).forEach((c, i) => counts[i] += c);
            ps.forEach((s, i) => {
                const c = counts[i];
                if (!c)
                    return;
                const sh = binomial(c, o.shinyP, rand), had = j.st.owned[s.id] ?? 0;
                // a first copy ever is new, plain or shiny (which of the c came first: shiny with chance sh / c)
                const firstShiny = !had && rand() * c < sh;
                const plainNew = !had && !firstShiny ? 1 : 0, shinyNew = sh > 0 && !shinies[s.id] ? 1 : 0;
                const dupB = t.beans + o.dupe, xpN = o.xpOf[t.id], xpD = Math.ceil(xpN / 2);
                const grp = (k, n, isNew, shiny) => {
                    if (!n)
                        return;
                    const beans = (n - isNew) * dupB;
                    acc.by[k] = { id: s.id, tier: t.id, shiny, n, isNew: !!isNew, beans };
                    acc.fresh += isNew;
                    acc.beans += beans;
                    acc.xp += isNew * xpN + (n - isNew) * xpD;
                };
                grp(s.id, c - sh, plainNew, false);
                grp(s.id + "*", sh, shinyNew, true);
                acc.shiny += sh;
                acc.shinyBig = acc.shinyBig || sh > 0 && BIG.includes(t.id);
            });
        }
    }
    return acc;
}
function openFast(kind, n, st, o, rand) {
    const j = openStart(kind, n, st, o);
    openStep(j, rand);
    return openEnd(j, rand);
}

// ---- trade-in: TRADE spare copies of one tier for a café-tin skin of the tier above ----
const TRADE = 5;
const ROAST = 10, ROASTED = 1.5; // the roastery takes ROAST plain copies and pays ROASTED times what they'd fetch as duplicates
// the roastery: ROAST plain copies over the one kept go for beans; null with too few plain ones. Shinies are never roasted.
function roastBeans(id) {
    return Math.round(ROAST * tierOf[byId[id].tier].beans * ROASTED);
}
// whether that skin can be roasted, without copying the collection (the phone's club asks it of every skin)
function canRoast(owned, shinies, id) {
    return (owned[id] || 0) - (shinies[id] || 0) > ROAST;
}
function roast(owned, shinies, id) {
    if (!canRoast(owned, shinies, id))
        return null;
    return { owned: Object.assign({}, owned, { [id]: owned[id] - ROAST }), beans: roastBeans(id) };
}
// "Roast all": every roast single roasts allow, at once: each skin keeps a plain copy, shinies never roast. { owned, n, beans }
function roastAll(owned, shinies) {
    const o = Object.assign({}, owned);
    let n = 0, beans = 0;
    for (const id in o) {
        const k = byId[id] ? Math.floor(Math.max(0, o[id] - (shinies[id] || 0) - 1) / ROAST) : 0;
        if (k) {
            o[id] -= k * ROAST;
            n += k;
            beans += k * roastBeans(id);
        }
    }
    return { owned: o, n, beans };
}
// a tier's spare copies: all but one plain copy of each skin; shiny copies never count
function spares(owned, shinies, tier) {
    return list.filter(s => s.tier === tier).map(s => ({ id: s.id, n: Math.max(0, (owned[s.id] || 0) - (shinies[s.id] || 0) - 1) })).filter(x => x.n > 0);
}
// the TRADE copies that go, one at a time from whichever skin has the most spares; [] if too few
function tradeTake(owned, shinies, tier) {
    const sp = spares(owned, shinies, tier), out = [];
    while (out.length < TRADE && sp.length) {
        sp.sort((a, b) => b.n - a.n || (a.id < b.id ? -1 : 1));
        out.push(sp[0].id);
        if (--sp[0].n === 0)
            sp.shift();
    }
    return out.length === TRADE ? out : [];
}
// "Trade in all": how many trade-ins the spares allow now, before any reward joins the tier above
function tradeCount(owned, shinies) {
    return tiers.slice(0, -2).reduce((n, t) => n + Math.floor(spares(owned, shinies, t.id).reduce((a, x) => a + x.n, 0) / TRADE), 0);
}
// every trade-in possible, tier by tier from Common, so a reward that is a spare can trade on in its own tier:
// { owned: after, got: [{ id, isNew }] }; same rules as one trade (tradeTake, tradeFor)
// Done in one pass per tier, not one tradeTake per trade: tradeTake's picks go in rounds (every skin with at least
// L spares, by id, for L from the most down to 1), so every spare goes but the last (total % TRADE) picks, the
// tail of round 1, then round 2, read backwards. A pile of 98,000 trade-ins took minutes the old way.
function tradeRun(owned, shinies, rand) {
    const o = Object.assign({}, owned), got = [];
    for (const t of tiers.slice(0, -2)) {
        const sp = spares(o, shinies, t.id).sort((x, y) => x.id < y.id ? -1 : 1);
        let left = sp.reduce((n, x) => n + x.n, 0) % TRADE;
        const trades = (sp.reduce((n, x) => n + x.n, 0) - left) / TRADE;
        for (const x of sp)
            o[x.id] -= x.n;
        for (let l = 1; left > 0; l++) {
            const round = sp.filter(x => x.n >= l);
            for (let i = round.length - 1; i >= 0 && left > 0; i--, left--)
                o[round[i].id] += 1;
        }
        const up = tiers[tierOf[t.id].rank + 1], all = pools.main[up.id].skins, total = all.reduce((n, s) => n + s.w, 0);
        let fresh = all.filter(s => !o[s.id]);
        for (let k = 0; k < trades; k++) {
            let id;
            if (fresh.length) {
                id = tradeFor(t.id, o, rand);
                fresh = fresh.filter(s => s.id !== id);
            } else { // everything owned: tradeFor's weighted pick over the whole tier, without its scan
                let y = rand() * total, i = 0;
                while (i < all.length - 1 && (y -= all[i].w) >= 0)
                    i++;
                id = all[i].id;
            }
            got.push({ id, isNew: !o[id] });
            o[id] = (o[id] || 0) + 1;
        }
    }
    return { owned: o, got };
}
// "Sell all duplicates": every spare copy (all but one plain copy; shinies and the ids in keep, the equipped
// skin and the wishes, never) for beans: { owned: after, n: copies sold, beans }. The price is the tier's
// duplicate beans (what drawing it again pays), so trading up stays the better deal: 5 Common spares trade for
// an Uncommon, which takes about TIN / 0.26 = 96 beans of café tins to find (~19 a spare), while they sell
// for 5; and a tin's draw sells for about 4 of its TIN beans on average, so buying tins to sell never pays. The
// roastery's 1.5× stays the better price for the patient.
// max: at most that many (the phone's typed amount), the commonest tier first (saleOrder); without it, all of them
function sellAll(owned, shinies, keep, max) {
    const o = Object.assign({}, owned);
    let n = 0, beans = 0;
    for (const id of max === undefined ? Object.keys(o) : saleOrder(Object.keys(o))) {
        const k = keep.includes(id) || !byId[id] ? 0 : Math.min(Math.max(0, o[id] - (shinies[id] || 0) - 1), max === undefined ? Infinity : max - n);
        if (k > 0) {
            o[id] -= k;
            n += k;
            beans += k * tierOf[byId[id].tier].beans;
        }
    }
    return { owned: o, n, beans };
}
// "Sell duplicate shinies": every shiny over the one kept of each skin (the ids in keep, the worn skin and the wishes,
// never) for SHINY_SOLD times what a plain duplicate of its tier sells for. owned counts the shinies among its copies, so
// both go down together and the plain copies stay as they were. id: that skin's alone. { owned, shinies, n, beans }
const SHINY_SOLD = 10;
function shinyBeans(id) {
    return SHINY_SOLD * tierOf[byId[id].tier].beans;
}
// that skin's shinies over the one kept, without copying the collection (the phone's club asks it of every skin)
function spareShinies(owned, shinies, keep, id) {
    return keep.includes(id) || !byId[id] ? 0 : Math.max(0, Math.min(shinies[id] || 0, owned[id] || 0) - 1);
}
// the order a sale of only some goes in: the commonest tier first, then by id, so the same amount always sells the same copies
function saleOrder(ids) {
    return ids.filter(id => byId[id]).sort((a, b) => tierOf[byId[a].tier].rank - tierOf[byId[b].tier].rank || (a < b ? -1 : a > b ? 1 : 0));
}
// max: at most that many, as sellAll's
function sellShinies(owned, shinies, keep, id, max) {
    const o = Object.assign({}, owned), sh = Object.assign({}, shinies);
    let n = 0, beans = 0;
    for (const k of id ? [id] : max === undefined ? Object.keys(sh) : saleOrder(Object.keys(sh))) {
        const x = Math.min(spareShinies(o, sh, keep, k), max === undefined ? Infinity : max - n);
        if (x > 0) {
            o[k] -= x;
            sh[k] -= x;
            n += x;
            beans += x * shinyBeans(k);
        }
    }
    return { owned: o, shinies: sh, n, beans };
}
// what comes back: a café-tin skin of the tier above, by its weight, one not owned yet if any is left
function tradeFor(tier, owned, rand) {
    const up = tiers[tierOf[tier].rank + 1];
    if (!up || up.id === "insanity")
        return null; // Mythic: nothing above that a trade can reach
    const all = pools.main[up.id].skins, fresh = all.filter(s => !owned[s.id]), p = fresh.length ? fresh : all;
    let y = rand() * p.reduce((a, s) => a + s.w, 0);
    for (const s of p)
        if ((y -= s.w) < 0)
            return s.id;
    return p[p.length - 1].id;
}
