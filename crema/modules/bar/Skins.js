.pragma library

// The café cat's wardrobe: 300 looks won from tins (Wardrobe.qml, WardrobePage.qml). A look is a set of
// colours, ears, a tail and marks laid on the rig CafeCat.qml draws, plus effects and the moves of its own
// that join the cat's random draw (CatMoves.js `extra`). The further a look is from the house cat, the rarer:
// recolours are common, patterns uncommon, gear rare, other animals epic, animals with tricks legendary,
// and the mythics carry wings, nine tails or glitches. A few weigh far less than the rest of their tier.

const tiers = [
    { id: "common", name: "Common", p: 0.52, c: "#9c8a78", beans: 1 },
    { id: "uncommon", name: "Uncommon", p: 0.26, c: "#6b9a4b", beans: 2 },
    { id: "rare", name: "Rare", p: 0.13, c: "#4b84b6", beans: 5 },
    { id: "epic", name: "Epic", p: 0.065, c: "#9159b8", beans: 15 },
    { id: "legendary", name: "Legendary", p: 0.02, c: "#d49a2a", beans: 40 },
    { id: "mythic", name: "Mythic", p: 0.005, c: "#d64541", beans: 100 }
];
const tierOf = {};
tiers.forEach((t, i) => { t.rank = i; tierOf[t.id] = t; });
const PITY = 40;     // the 40th tin since the last Epic or better is one
const TIN = 25;      // beans a tin costs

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
function mix(a, b, t) {
    const x = rgb(a), y = rgb(b);
    return hex(x.map((v, i) => v + (y[i] - v) * t));
}
const darker = (c, t) => mix(c, "#24160c", t);
const lighter = (c, t) => mix(c, "#fff6ec", t);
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
const STRIPES = "M15.5 6.4Q16.2 8.2 15.4 9.6M19.4 6.6Q19.9 8.4 19 9.8";
const CHEST = "M5.6 15.8C5.4 13 6.6 10.8 9.2 10.6C10.2 12.6 10.2 14.6 9.8 15.8Z";
const MUZZLE = ell(4, 9.6, 3, 2.3);

// ears: outer and inner of each, and an extra stroke (tufts); left in the head's pixels, the right mirrored or drawn
const ears = {
    cat: { L: "M2.6 5.2L2.4 0.6L6 3.4Z", Li: "M3.2 4.2L3.1 2L4.9 3.4Z", R: "M7.4 3.2L10.4 0.8L10.6 5Z", Ri: "M8.4 3.2L9.8 2.1L9.9 4Z" },
    fox: { L: "M2.4 5.4L1.4 -1.2L6.2 3.2Z", Li: "M3 4.4L2.3 0.6L5 3.2Z" },
    tuft: { L: "M2.4 5.4L1.6 -0.8L6.2 3.2Z", Li: "M3 4.4L2.4 0.8L5 3.2Z", x: "M1.6 -0.8L1.4 -2.2M11.4 -0.8L11.6 -2.2" },
    round: { L: ell(3.2, 3.2, 1.9, 1.9), Li: ell(3.3, 3.3, 1, 1), R: ell(9.8, 3, 1.9, 1.9), Ri: ell(9.7, 3.1, 1, 1) },
    big: { L: ell(2.4, 2.6, 2.6, 2.6), Li: ell(2.5, 2.7, 1.7, 1.7), R: ell(10.6, 2.4, 2.6, 2.6), Ri: ell(10.5, 2.5, 1.7, 1.7) },
    small: { L: ell(2.6, 4, 1.2, 1.1), Li: ell(2.6, 4.1, 0.6, 0.5), R: ell(10.4, 3.8, 1.2, 1.1), Ri: ell(10.4, 3.9, 0.6, 0.5) },
    long: { L: "M2.6 4.6C1.2 1.6 1.2 -2 2.8 -2.2C4.4 -2.4 5.2 0.6 4.8 3.8Z", Li: "M3 3.6C2.4 1.2 2.4 -1.2 3.1 -1.3C3.8 -1.4 4.2 1 4 3.2Z" },
    lop: { L: "M3 3.6C1 3.6 -0.4 6.4 0 9.4C0.6 10.4 1.8 9.6 2 8.4C2.2 6.6 3 5 4 4.2Z", Li: "M2.6 4.8C1.4 5.6 0.8 7.4 1 8.8C1.4 7.2 2 5.8 3 5Z" },
    gills: { L: "M2.4 6C0.6 5.4 -0.6 4.4 -0.8 3.2C0.6 3.6 1.6 4.4 2.6 5.2ZM2.6 4.8C1.4 3.4 0.8 2 1 0.8C2.2 1.8 2.8 3 3.2 4.2ZM3.4 4C3 2.4 3 1 3.6 -0.2C4.4 1 4.4 2.6 4.2 3.8Z", Li: "M0 0" }
};
for (const k in ears)
    if (!ears[k].R)
        Object.assign(ears[k], { R: mx(ears[k].L), Ri: mx(ears[k].Li) });

// ---- the parts of a pattern or a piece of gear: lists of marks { f, s, w, d, o } by where they sit ----
// back: behind the body, swung by the rig's wing; body: on the body; behind: behind the head;
// head: on the face, under the nose and eyes; top: over the eyes (glasses, hats)
const pat = {
    tabby: st => ({ stripes: false, tail: { ring: st }, body: [{ s: st, w: 1.1, d: "M12.6 6.7Q13.3 8.6 12.5 10.2M15.6 6.3Q16.3 8.3 15.5 10M18.7 6.4Q19.3 8.4 18.5 10.2M21.8 7.2Q22.3 9 21.5 10.6" }],
        head: [{ s: st, w: 0.6, d: "M5.2 3.4L5.7 4.8M6.5 3L6.5 4.6M7.8 3.4L7.3 4.8M1.8 7.6L3 7.8M11.2 7.6L10 7.8" }] }),
    tuxedo: () => ({ stripes: false, paw: W, sock: W, body: [{ f: W, d: CHEST }], head: [{ f: W, d: MUZZLE }, { f: W, d: "M6.5 11.8L5.6 5.6Q6.5 4.6 7.4 5.6Z" }] }),
    socks: () => ({ paw: W, sock: W, tail: { tip: W } }),
    point: p => ({ stripes: false, earC: p, legs: [p, p], paw: p, tail: { c: p }, head: [{ f: p, o: 0.85, d: ell(4.6, 9, 3.3, 2.8) }] }),
    calico: (a, b) => ({ stripes: false, tail: { c: a, tip: b },
        body: [{ f: a, d: "M12 6.2C15 5.8 18.6 6 19.6 8.4C18.4 10.6 14 10.8 12.6 9.2Z" }, { f: b, d: "M21 8.4C23.6 8.2 26.4 9.6 27 12C25.4 13.6 22 13.2 21 11.2Z" }],
        head: [{ f: a, d: "M6.4 2.8C9 2.4 11.6 4 11.4 7.4C10 8 8.4 7 7.6 5.2Z" }, { f: b, d: ell(3, 4.8, 1.3, 1.1) }] }),
    tortie: p => ({ stripes: false, tail: { ring: p },
        body: [{ f: p, d: "M11 7C12.6 6.2 14.6 6.6 14.4 8.4C13 9.4 11.4 8.8 11 7ZM17.6 6.4C19.6 6.2 21 7.4 20.4 8.8C19 9.4 17.4 8.4 17.6 6.4ZM22.4 9.6C24.2 9.4 26 10.6 25.6 12.4C24 13 22.4 11.6 22.4 9.6ZM15 11.6C16.6 11 18.6 11.6 18.4 13.4C16.8 14 15.2 13.2 15 11.6Z" }],
        head: [{ f: p, d: "M6.5 2.8C4 2.8 1.8 4.6 1.6 7.4C2.6 8.2 4.4 7.6 5.4 6.4C6.2 5.4 6.6 4 6.5 2.8Z" }] }),
    spots: s => ({ stripes: false, tail: { ring: s },
        body: [{ f: s, d: ell(11.8, 8, 0.7, 0.6) + ell(14.4, 7.2, 0.8, 0.6) + ell(13.6, 10, 0.7, 0.6) + ell(17, 7.4, 0.8, 0.7) + ell(16.6, 10.4, 0.7, 0.6) + ell(19.8, 8.4, 0.8, 0.7) + ell(19.4, 11.6, 0.7, 0.6) + ell(22.6, 9.8, 0.7, 0.6) + ell(22, 13, 0.6, 0.5) + ell(25, 11.8, 0.6, 0.5) }],
        head: [{ f: s, d: ell(5.4, 4, 0.4, 0.4) + ell(7.6, 4, 0.4, 0.4) + ell(6.5, 3.4, 0.35, 0.35) + ell(10.6, 7.6, 0.35, 0.35) }] }),
    rosettes: s => ({ stripes: false, tail: { ring: s, w: 3.8 },
        body: [{ s: s, w: 0.5, d: ell(12.4, 8.2, 1, 0.9) + ell(16, 7.4, 1.1, 0.9) + ell(15.2, 11, 1, 0.9) + ell(19.6, 8.6, 1.1, 1) + ell(18.8, 12.4, 1, 0.9) + ell(23, 10.4, 1, 0.9) }, { f: s, d: ell(13.8, 10.2, 0.4, 0.4) + ell(21.4, 12.6, 0.4, 0.4) + ell(24.8, 13, 0.4, 0.4) }],
        head: [{ f: s, d: ell(5.4, 4, 0.4, 0.4) + ell(7.6, 4, 0.4, 0.4) + ell(10.4, 6.4, 0.35, 0.35) }] }),
    tiger: s => ({ stripes: false, tail: { ring: s }, body: [{ s: s, w: 1.1, d: "M11.4 6.6L12.6 10.4M14.2 6.2L15.2 10.2M17.2 6.2L17.8 10M20.2 6.8L20.6 10.6M23.2 8L23.2 11.4" }],
        head: [{ f: W, d: MUZZLE }, { s: s, w: 0.6, d: "M5.4 3.4L6 5M7.6 3.2L7.2 5M10.4 5.8L9.2 6.4M10.6 8L9.4 8.2" }] })
};
const gear = {
    beanie: c => ({ top: [{ f: c, d: "M1.6 5.4C1.4 1.2 11.6 1.2 11.4 5.4Z" }, { f: darker(c, 0.25), d: "M1.4 4.6H11.6V5.8H1.4Z" }, { f: W, d: ell(6.5, 1.4, 1.1, 1.1) }] }),
    scarf: c => ({ body: [{ f: c, d: "M9.2 6.8Q11.6 6 13.8 6.9L12.9 15.8H10.2Z" }, { s: darker(c, 0.3), w: 0.6, d: "M9.6 9.6L13.3 10.4M10 12.6L13 13.4" }] }),
    glasses: () => ({ top: [{ s: "#3a271a", w: 0.45, d: ell(4.3, 6.6, 1.55, 1.45) + ell(8.1, 6.6, 1.55, 1.45) + "M5.85 6.5Q6.2 6.2 6.55 6.5" }, { f: "#30ffffff", d: ell(4.3, 6.6, 1.4, 1.3) + ell(8.1, 6.6, 1.4, 1.3) }] }),
    bowtie: c => ({ top: [{ f: c, d: "M3.8 10.8L6.2 11.9L3.8 13ZM8.6 10.8L6.2 11.9L8.6 13Z" }, { f: darker(c, 0.3), d: ell(6.2, 11.9, 0.6, 0.6) }] }),
    flowers: c => ({ top: [{ s: "#6a9a4a", w: 0.6, d: "M2.2 4.8Q6.5 1.6 10.8 4.8" }, { f: c, d: ell(2.8, 4.2, 0.85, 0.85) + ell(6.5, 2.9, 0.85, 0.85) + ell(10.2, 4.2, 0.85, 0.85) },
        { f: W, d: ell(4.6, 3.3, 0.8, 0.8) + ell(8.4, 3.3, 0.8, 0.8) }, { f: "#f2c14e", d: ell(2.8, 4.2, 0.3, 0.3) + ell(6.5, 2.9, 0.3, 0.3) + ell(10.2, 4.2, 0.3, 0.3) + ell(4.6, 3.3, 0.3, 0.3) + ell(8.4, 3.3, 0.3, 0.3) }] }),
    partyhat: c => ({ top: [{ f: c, d: "M4.6 3.6L7.2 -1.4L10 3.4Z" }, { s: W, w: 0.5, d: "M5.6 1.8L8.9 1.2M6.4 0.2L8.1 0" }, { f: "#f2c14e", d: ell(7.2, -1.4, 0.7, 0.7) }] }),
    beret: c => ({ top: [{ f: c, d: ell(7.2, 3, 4.2, 1.5) }, { f: c, d: "M7.2 1.6L7.6 0.6L8 1.6Z" }] }),
    headphones: c => ({ top: [{ s: "#2a2420", w: 0.9, d: "M1.8 6.4C1.6 0.4 11.4 0.4 11.2 6.4" }, { f: c, d: ell(1.8, 7.2, 1.1, 1.7) + ell(11.2, 7.2, 1.1, 1.7) }] }),
    bandana: c => ({ top: [{ f: c, d: "M2.4 10.6Q6.4 12 10.4 10.6L6.6 14.2Z" }, { f: W, d: ell(5, 11.8, 0.3, 0.3) + ell(7.6, 11.7, 0.3, 0.3) + ell(6.4, 13, 0.3, 0.3) }] }),
    bell: c => ({ top: [{ s: c, w: 0.8, d: "M2.4 10.8Q6.4 12.6 10.4 10.8" }, { f: "#e8b830", s: "#a07818", w: 0.25, d: ell(6.4, 12.4, 0.85, 0.85) }] }),
    shades: () => ({ top: [{ f: "#16110d", d: "M2.4 5.6H10.6V6.2L10 7.8H7.6L7 6.4H6L5.4 7.8H3L2.4 6.2Z" }, { s: "#88ffffff", w: 0.3, d: "M3.4 6.2L4 7.2M7.8 6.2L8.4 7.2" }] }),
    toque: () => ({ top: [{ f: "#fbf8f2", s: "#d8d0c4", w: 0.3, d: "M3.6 3.8V1.6C2.2 1.4 2.2 -0.6 3.8 -0.6C4.2 -2 8.8 -2 9.2 -0.6C10.8 -0.6 10.8 1.4 9.4 1.6V3.8Z" }, { s: "#d8d0c4", w: 0.3, d: "M3.6 2.4H9.4" }] }),
    crown: () => ({ top: [{ f: "#e8b830", s: "#a07818", w: 0.25, d: "M3.6 3.8L3.2 0.6L5 2L6.6 -0.4L8.2 2L10 0.6L9.6 3.8Z" }, { f: "#d64541", d: ell(6.6, 2.6, 0.45, 0.45) }] }),
    santa: () => ({ top: [{ f: "#c0392b", d: "M2 4.6Q3.6 -1.2 9 0.2Q11.6 1 12 3.6Q10 2 8.6 2.6Q11 3.4 11 4.6Z" }, { f: W, d: "M1.6 4H11.4V5.4H1.6Z" + ell(12, 3.8, 0.9, 0.9) }] }),
    witch: c => ({ top: [{ f: "#2a2230", d: HAT }, { f: c, d: "M4 3.4H9.4V4.2H4Z" }] })
};
function merge(a, b) {
    const o = Object.assign({}, a, b);
    for (const k of ["body", "head", "top", "back", "behind"])
        o[k] = (a[k] ?? []).concat(b[k] ?? []);
    o.tail = Object.assign({}, a.tail, b.tail);
    o.fx = Object.assign({}, a.fx, b.fx);
    o.moves = (a.moves ?? []).concat(b.moves ?? []);
    return o;
}

// ---- the 300 ----
const list = [];
const byId = {};
function slug(s) {
    return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
function add(tier, name, spec, w) {
    const id = list.length === 0 ? "house" : slug(name);
    const s = Object.assign({ id, name, tier, w: w ?? 10 }, spec);
    list.push(s);
    byId[id] = s;
}
const HOUSE = { fur: "#c08550", shade: "#94603a", inner: "#e8b48c" };

// common: the house cat in other coats, named for the café's drinks and bakes, and for real coats
add("common", "House caramel", HOUSE);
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
].forEach(([n, f]) => add("common", n, { fur: f }));

// uncommon: real coat patterns
[["Brown", "#a07448", "#5a3a20"], ["Ginger", "#d9822b", "#9a4e14"], ["Silver", "#b8b8b8", "#5a5a5e"], ["Cream", "#e8d0a8", "#c09868"], ["Blue", "#8890a0", "#555c6a"],
 ["Cinnamon", "#b06a3a", "#6e3a1a"], ["Golden", "#d8a850", "#8a6020"], ["Smoke", "#7a7470", "#3a3634"], ["Caramel", "#c08550", "#7a4a26"], ["Honey", "#d89a48", "#8a5418"]
].forEach(([n, f, s]) => add("uncommon", n + " tabby", merge({ fur: f }, pat.tabby(s))));
[["Black", "#222024"], ["Grey", "#6a6a70"], ["Chocolate", "#4e3020"], ["Blue", "#707888"], ["Ginger", "#c87430"],
 ["Cream", "#d8b888"], ["Caramel", "#a8703e"], ["Smoke", "#4a4648"], ["Cinnamon", "#8a4a24"], ["Lilac", "#9a8c90"]
].forEach(([n, f]) => add("uncommon", n + " tuxedo", merge({ fur: f }, pat.tuxedo())));
[["Black", "#222024"], ["Grey", "#6a6a70"], ["Ginger", "#d9822b"], ["Brown", "#7a5034"], ["Caramel", "#c08550"],
 ["Blue", "#7f8a99"], ["Cream", "#e0c49c"], ["Mocha", "#6a3e28"], ["Chocolate", "#5a3220"], ["Silver", "#bcbcbc"]
].forEach(([n, f]) => add("uncommon", n + " with socks", merge({ fur: f }, pat.socks())));
[["Seal", "#ead8bc", "#4a3022"], ["Chocolate", "#f0e2cc", "#7a5038"], ["Blue", "#eae6e0", "#6a7080"], ["Lilac", "#f2ece6", "#a09098"], ["Flame", "#f2e2cc", "#d07a3a"],
 ["Cream", "#f4eadc", "#d8b48c"], ["Lynx", "#e8dcc8", "#7a6450"], ["Tortie", "#eedcc4", "#8a4a30"], ["Cinnamon", "#f0dcc4", "#a0603a"], ["Fawn", "#f2e6da", "#c0a090"]
].forEach(([n, f, p]) => add("uncommon", n + " point", merge({ fur: f, iris: "#5aa0d8", shade: mix(f, p, 0.3) }, pat.point(p))));
[["Classic", "#f2ece2", "#d9822b", "#2a2420"], ["Dilute", "#f2ece2", "#e0b888", "#8a90a0"], ["Cinnamon", "#f2ece2", "#b06a3a", "#4e3020"], ["Caramel", "#f4eee4", "#c08550", "#5a3a20"],
 ["Chocolate", "#f0e8dc", "#7a4a2a", "#2a1810"], ["Smoke", "#eeeae6", "#c87430", "#5a5654"], ["Lilac", "#f2eeea", "#d8b0a0", "#9a8c90"], ["Fawn", "#f4eee6", "#d8a878", "#a08070"],
 ["Peach", "#f6eee6", "#f0a878", "#6a4a3a"], ["Mocha", "#f0e8de", "#a06a40", "#3e2c22"]
].forEach(([n, f, a, b]) => add("uncommon", n + " calico", merge({ fur: f, shade: "#d8ccbc" }, pat.calico(a, b))));
[["Classic", "#2a2018", "#c8682a"], ["Dilute", "#7a8090", "#e0b888"], ["Chocolate", "#4e3020", "#c8783a"], ["Cinnamon", "#7a3e20", "#e09858"], ["Smoke", "#3a3638", "#b86a3a"],
 ["Lilac", "#9a8c90", "#e8c4a8"], ["Caramel", "#8a5a34", "#e8a860"], ["Fawn", "#a89080", "#f0c898"], ["Blue-cream", "#6a7080", "#e8d0a8"], ["Torbie", "#3a2a20", "#d8803a"]
].forEach(([n, f, p]) => add("uncommon", n + " tortie", merge({ fur: f }, pat.tortie(p))));
[["Bengal", "#d8a050", "#4a2a14"], ["Snow bengal", "#ece6dc", "#7a7068"], ["Silver bengal", "#c0c0c4", "#2a2a2e"], ["Charcoal bengal", "#6a6460", "#1e1a18"], ["Golden spotted", "#e0b860", "#7a5020"],
 ["Bronze spotted", "#b07840", "#3a2010"], ["Ocicat", "#c8a070", "#5a3a20"], ["Marble", "#d0b080", "#6a4a2a"], ["Savannah", "#d8b878", "#2a2018"], ["Sand spotted", "#e0cca8", "#9a7a50"]
].forEach(([n, f, s]) => add("uncommon", n, merge({ fur: f }, pat.spots(s))));

// rare: the house cat dressed up
const bases = [["Caramel", HOUSE], ["Ginger", { fur: "#d9822b" }], ["Coal", { fur: "#2a2420" }], ["Snow", { fur: "#f2efe8" }], ["Blue", { fur: "#7f8a99" }]];
const gearColours = ["#c0392b", "#3a7a5a", "#d8a030", "#2e4a7a", "#8a4a8a"];
[["in a beanie", "beanie"], ["in a scarf", "scarf"], ["in round glasses", "glasses"], ["in a bow tie", "bowtie"], ["in a flower crown", "flowers"], ["in a party hat", "partyhat"],
 ["in a beret", "beret"], ["in headphones", "headphones"], ["in a bandana", "bandana"], ["with a bell", "bell"], ["in sunglasses", "shades"], ["in a chef's hat", "toque"]
].forEach(([n, g], gi) => bases.forEach(([b, coat], bi) => add("rare", b + " " + n, merge(coat, gear[g](gearColours[(bi + gi) % 5])))));

// epic: other animals of the same shape, each with a trick of its own
const sp = {
    fox: (f, w, l) => ({ fur: f, inner: w, ear: "fox", earIn: w, stripes: false, legs: [l, l], paw: l, tail: { w: 4.2, tip: w }, body: [{ f: w, d: CHEST }], head: [{ f: w, d: MUZZLE }], moves: ["mouse dive"] }),
    redpanda: (f, l) => ({ fur: f, inner: W, ear: "round", earC: W, earIn: f, stripes: false, legs: [l, l], paw: l, tail: { w: 4, ring: lighter(f, 0.35) },
        head: [{ f: W, d: MUZZLE + ell(4.2, 4.6, 0.9, 0.55) + ell(8.6, 4.6, 0.9, 0.55) }, { s: darker(f, 0.25), w: 0.7, d: "M3.8 7.6L3.4 10.4M8.6 7.6L9 10" }], moves: ["rears up"] }),
    raccoon: (f, m) => ({ fur: f, inner: W, ear: "round", earC: f, earIn: W, stripes: false, legs: [m, m], paw: m, tail: { w: 3.6, ring: m },
        head: [{ f: W, d: MUZZLE }, { f: m, d: "M1.6 7.6C2 5.4 5 5.6 6.5 6.6C8 5.6 11 5.4 11.4 7.6C11 8.4 8 8.2 6.5 7.6C5 8.2 2 8.4 1.6 7.6Z" }], eye: W, moves: ["washes a snack"] }),
    lynx: (f, s) => merge({ fur: f, ear: "tuft", tail: { k: "bob", tip: "#2a2018" }, head: [{ f: lighter(f, 0.5), d: "M1.8 9.6L0.6 11.6L2.8 10.8ZM11.2 9.6L12.4 11.6L10.2 10.8Z" }], moves: ["ear tufts twitch", "mouse dive"] }, pat.spots(s)),
    tiger: (f, s) => merge({ fur: f, inner: W, moves: ["roar"] }, pat.tiger(s)),
    leopard: (f, s) => merge({ fur: f, inner: W, moves: ["hugs its tail"] }, pat.rosettes(s)),
    lion: f => ({ fur: f, stripes: false, tail: { w: 2.2, tip: "#5a3a20" }, head: [{ f: lighter(f, 0.5), d: MUZZLE }], moves: ["roar"] }),
    shiba: (f, w) => ({ fur: f, inner: w, ear: "fox", earIn: w, stripes: false, tail: { k: "curl" }, body: [{ f: w, d: CHEST }], head: [{ f: w, d: MUZZLE + ell(4.4, 5, 0.6, 0.4) + ell(8.4, 5, 0.6, 0.4) }], moves: ["play bow"] }),
    wolf: (f, w, d) => ({ fur: f, inner: w, ear: "fox", earIn: w, stripes: false, tail: { w: 4, tip: d }, body: [{ f: d, o: 0.6, d: "M13 6.2C17 5.6 22 6.2 25.6 8.8C22 9.4 16 9.2 13 6.2Z" }, { f: w, d: CHEST }], head: [{ f: w, d: MUZZLE }], moves: ["howl"] }),
    bunny: (f, ear) => ({ fur: f, inner: f === W ? "#f2c6c0" : lighter(f, 0.6), ear: ear ?? "long", earIn: "#f0c0b8", stripes: false, tail: { k: "stub", c: W }, head: [{ f: lighter(f, 0.6), d: MUZZLE }], moves: ["binky"] }),
    mouse: f => ({ fur: f, ear: "big", earIn: "#e8a8a8", stripes: false, tail: { k: "cat", w: 1.1, c: "#e0a0a0" }, paw: "#e8b0b0", moves: ["nibbles cheese"] }),
    hamster: (f, w) => ({ fur: f, inner: w, ear: "small", earIn: "#e8a8a8", stripes: false, tail: { k: "stub", c: f, w: 1.2 }, body: [{ f: w, d: CHEST }], head: [{ f: w, d: MUZZLE }], moves: ["stuffs its cheeks"] }),
    otter: (f, l) => ({ fur: f, inner: l, ear: "small", stripes: false, tail: { w: 3.4 }, head: [{ f: l, d: MUZZLE + ell(6.5, 9.4, 3.6, 2) }], moves: ["juggles a pebble"] }),
    bear: (f, m) => ({ fur: f, inner: m, ear: "round", earIn: m, stripes: false, tail: { k: "stub", c: f, w: 1.4 }, head: [{ f: m, d: MUZZLE }], moves: ["scratches its back"] }),
    panda: (f, b) => ({ fur: f, shade: mix(f, b, 0.15), inner: f, ear: "round", earC: b, earIn: b, stripes: false, legs: [b, b], paw: b, eye: W, tail: { k: "stub", c: f, w: 1.4 },
        body: [{ f: b, d: "M8 6.6C10 6 12.4 6.2 13.4 6.6L12.6 15.8H8.4Z" }], head: [{ f: b, d: ell(4.3, 6.9, 1.5, 1.8) + ell(8.3, 6.9, 1.5, 1.8) }], moves: ["munches bamboo"] }),
    ferret: (f, m, l) => ({ fur: f, inner: l, ear: "small", stripes: false, legs: [m, m], paw: m, tail: { w: 1.8, c: m },
        head: [{ f: l, d: MUZZLE }, { f: m, o: 0.8, d: "M2 7.4C2.6 5.8 5 5.8 6.5 6.8C8 5.8 10.4 5.8 11 7.4C10 8.4 8 8 6.5 7.6C5 8 3 8.4 2 7.4Z" }], moves: ["war dance"] }),
    axolotl: (f, g, s) => ({ fur: f, inner: lighter(f, 0.4), ear: "gills", earC: g, stripes: false, tail: { w: 3.6, c: lighter(f, 0.2) }, paw: lighter(f, 0.3),
        body: s ? [{ f: s, d: ell(13, 8, 0.6, 0.5) + ell(17, 7.2, 0.7, 0.6) + ell(16, 10.6, 0.6, 0.5) + ell(21, 9, 0.7, 0.6) + ell(23, 12, 0.6, 0.5) }] : [],
        head: [{ s: darker(f, 0.5), w: 0.4, d: "M2.4 10Q3.8 11.2 5.6 10.4" }], moves: ["blows bubbles"] }),
    capybara: f => ({ fur: f, inner: darker(f, 0.15), nose: "#2a1a10", ear: "small", stripes: false, tail: { k: "none" }, head: [{ f: darker(f, 0.12), d: ell(3.6, 9.2, 2.8, 2.2) }], moves: ["hot spring"] })
};
[["Red fox", sp.fox("#d0702a", W, "#2a2018")], ["Arctic fox", sp.fox("#f2f0ec", "#ffffff", "#d8d4cc")], ["Silver fox", sp.fox("#3a3838", "#e8e4e0", "#1a1818")],
 ["Red panda", sp.redpanda("#b84a1e", "#2a1610")], ["Styan's red panda", sp.redpanda("#9a3416", "#1e100a")],
 ["Raccoon", sp.raccoon("#8a8580", "#2a2624")], ["Blonde raccoon", sp.raccoon("#d8ccb8", "#8a7a68")],
 ["Eurasian lynx", sp.lynx("#c8a070", "#7a5a3a")], ["Canada lynx", sp.lynx("#b8aa98", "#6a5e50")], ["Iberian lynx", sp.lynx("#c89060", "#4a2e18")],
 ["Bengal tiger", sp.tiger("#e0802a", "#2a1810")], ["White tiger", sp.tiger("#f0ece4", "#3a3438")], ["Golden tiger", sp.tiger("#e8b860", "#b06a2a")],
 ["Snow leopard", sp.leopard("#d8d4cc", "#5a5654")], ["Smoky snow leopard", sp.leopard("#b8b2aa", "#3a3634")],
 ["Lion cub", sp.lion("#d0a060")], ["White lion cub", sp.lion("#f0e6d4")],
 ["Red shiba", sp.shiba("#d8843a", W)], ["Black and tan shiba", merge(sp.shiba("#2a2420", W), { eye: "#e8c860" })], ["Cream shiba", sp.shiba("#ecdcc0", "#fbf6ee")],
 ["Grey wolf", sp.wolf("#8a8580", "#d8d2c8", "#4a4642")], ["Arctic wolf", sp.wolf("#ece8e2", "#ffffff", "#c0b8b0")], ["Black wolf", sp.wolf("#2e2c2c", "#5a5654", "#1a1818")],
 ["Brown bunny", sp.bunny("#9a7050")], ["Snow bunny", sp.bunny(W)], ["Lop bunny", sp.bunny("#c8a888", "lop")],
 ["Field mouse", sp.mouse("#9a7a5a")], ["White mouse", sp.mouse("#f2eee8")],
 ["Golden hamster", sp.hamster("#d89a50", W)], ["Dwarf hamster", merge(sp.hamster("#a09a94", W), { body: [{ s: "#4a4642", w: 1, d: "M12 6.4Q19 5.4 26 9" }] })], ["Cream hamster", sp.hamster("#ecd8b8", W)],
 ["River otter", sp.otter("#6a4a32", "#c8a888")], ["Sea otter", sp.otter("#5a4030", "#d8c4a8")],
 ["Brown bear cub", sp.bear("#7a5030", "#b08860")], ["Black bear cub", sp.bear("#2a2422", "#b8a088")], ["Polar bear cub", sp.bear("#f4f0e4", "#e8e0d0")],
 ["Giant panda", sp.panda("#f4f2ee", "#2a2828")], ["Qinling panda", sp.panda("#ece2d6", "#6a4a3a")],
 ["Sable ferret", sp.ferret("#7a5a3a", "#3a2a1e", "#ecdcc4")], ["Albino ferret", merge(sp.ferret("#f4ecdc", "#e8dcc8", "#fbf6ee"), { eye: "#d86a7a" })],
 ["Pink axolotl", sp.axolotl("#f2a8b8", "#d8607a")], ["Golden axolotl", sp.axolotl("#f0cc70", "#e08840")], ["Wild axolotl", sp.axolotl("#5a6a4a", "#3a4a30", "#2a3420")],
 ["Capybara", sp.capybara("#9a7050")], ["Golden capybara", sp.capybara("#b8884e")]
].forEach(([n, s]) => add("epic", n, s));

// legendary: animals and cats with tricks, effects and moves of their own
const legend = [
    ["Barista", merge(HOUSE, { body: [{ f: "#3a5a3a", d: "M6.2 15.8C6 12.6 7.4 9.6 10.6 9.2L12 15.8Z" }, { s: "#2a4028", w: 0.4, d: "M10.6 9.2L13.4 7" }], moves: ["pulls a shot"] })],
    ["Astronaut", merge({ fur: "#f2efe8" }, { top: [{ f: "#30cfe8f8", s: "#cfe8f8", w: 0.6, d: ell(6.5, 6.8, 6.2, 6) }, { s: "#ffffff", w: 0.5, d: "M2.6 4Q3.6 2 5.6 1.4" }], fx: { float: true }, moves: ["floats off"] })],
    ["Wizard", merge({ fur: "#7f8a99" }, { top: [{ f: "#2e3a7a", d: HAT }, { f: "#f2c14e", d: ell(7.8, 2, 0.4, 0.4) + ell(5.8, 2.8, 0.3, 0.3) + ell(8, 0.2, 0.3, 0.3) }], fx: { spark: "star" }, moves: ["casts a spell"] })],
    ["Pirate", merge({ fur: "#d9822b" }, { top: [{ f: "#1e1a18", d: ell(8.1, 6.6, 1.5, 1.4) }, { s: "#1e1a18", w: 0.4, d: "M1.8 4.6L11.4 7.6" }, { f: "#2a2220", d: "M0.6 4Q6.5 -0.6 12.4 4Q6.5 2.6 0.6 4Z" }, { f: "#f4ece0", d: ell(6.5, 2.2, 0.6, 0.5) }], moves: ["spyglass"] })],
    ["Knight", merge({ fur: "#9a9590" }, { top: [{ f: "#b8bcc4", s: "#6a6e78", w: 0.3, d: "M1.6 6.6C1.4 1.8 11.6 1.8 11.4 6.6Z" }, { s: "#3a3e48", w: 0.5, d: "M2.4 5.8H10.6" }, { f: "#c0392b", d: "M6.5 2.4C6 0 8 -1.6 10.4 -1.2C8.6 -0.6 7.6 0.6 7.4 2.4Z" }], moves: ["charges"] })],
    ["Ninja", merge({ fur: "#2a2420" }, { top: [{ f: "#c0392b", d: "M1.8 4.2Q6.5 2.6 11.2 4.2V5.4Q6.5 3.8 1.8 5.4Z" }, { s: "#c0392b", w: 0.6, d: "M11.2 4.6Q12.8 4.4 13.6 3M11.2 5Q13 5.4 13.8 4.6" }, { f: "#1a1614", d: "M1.4 8.4Q6.5 7.6 10.8 8.4L10 11.6Q6.5 12.4 2.2 11.4Z" }], moves: ["vanishes in smoke"] })],
    ["Witch's cat", merge({ fur: "#1e1c22" }, merge(gear.witch("#8a4a8a"), { fx: { spark: "star" }, moves: ["casts a spell"] }))],
    ["Detective", merge({ fur: "#a07448" }, { top: [{ f: "#8a7050", d: "M1.6 5C1.6 1.2 11.4 1.2 11.4 5Z" }, { f: "#6a5038", d: "M0.4 5H12.6L12 5.8H1Z" }, { s: "#5a4430", w: 0.3, d: "M3 2.6L10 4.4M3.6 4.2L9 2" }], moves: ["spyglass"] })],
    ["Painter", merge({ fur: "#efd9b4" }, merge(gear.beret("#c0392b"), { body: [{ f: "#4b84b6", d: ell(14, 9, 0.8, 0.6) }, { f: "#f2c14e", d: ell(20, 11, 0.7, 0.5) }], moves: ["paints"] }))],
    ["DJ", merge({ fur: "#4a3426" }, merge(gear.headphones("#d64541"), { fx: { spark: "note" }, moves: ["drops a beat"] }))],
    ["Moon rabbit", merge(sp.bunny(W), { fx: { glow: "#fff2c0" }, moves: ["pounds mochi"] })],
    ["Sakura red panda", merge(sp.redpanda("#b84a1e", "#2a1610"), merge(gear.flowers("#f0a0b8"), { fx: { spark: "petal" }, moves: ["petal shower"] }))],
    ["Aurora lynx", merge(sp.lynx("#b8aa98", "#4a6a7a"), { fx: { glow: "#80f0d0", spark: "sparkle" } })],
    ["Storm wolf", merge(sp.wolf("#4a5058", "#9aa4b0", "#2a2e34"), { body: [{ f: "#f2c14e", d: "M16 6.6L14.6 9.4H16L15 12L17.6 8.6H16.2L17.4 6.6Z" }], moves: ["calls lightning"] })],
    ["Firefly", merge({ fur: "#2a2420" }, { fx: { spark: "firefly", glow: "#d8f070" }, moves: ["shines"] })],
    ["Frost fox", merge(sp.fox("#f2f0ec", "#ffffff", "#c8d8e8"), { fx: { spark: "snow", glow: "#d0e8ff" }, moves: ["snow flurry"] })],
    ["Ember tiger", merge(sp.tiger("#c84a1a", "#2a1008"), { fx: { spark: "ember", glow: "#ff9a40" } })],
    ["Lucky cat", merge({ fur: "#f6f2ea" }, merge(pat.calico("#e09040", "#2a2420"), merge(gear.bell("#c0392b"), { moves: ["beckons"] }))), 1],
    ["Kelp otter", merge(sp.otter("#5a4030", "#d8c4a8"), { body: [{ s: "#4a7a3a", w: 0.9, d: "M12 15.6Q11 12 13 9.6Q15 7.4 14 4.6" }], fx: { spark: "bubble" }, moves: ["blows bubbles"] })],
    ["Cloud cat", merge({ fur: "#fbfaf8", shade: "#e2e4ec" }, { body: [{ f: "#ffffff", d: ell(12, 7.4, 2, 1.4) + ell(17, 6.6, 2.4, 1.6) + ell(22, 7.8, 2, 1.4) }], fx: { float: true, alpha: 0.92 }, moves: ["floats off"] })],
    ["Pumpkin cat", merge({ fur: "#d9822b" }, { top: [{ f: "#e07b28", d: ell(6.5, 2.6, 3, 1.8) }, { s: "#b85d18", w: 0.4, d: "M5.4 1.2Q4.8 2.6 5.4 4M7.6 1.2Q8.2 2.6 7.6 4" }, { s: "#5d7a3a", w: 0.8, d: "M6.5 0.8L7 -0.4" }], fx: { spark: "leaf" }, moves: ["leaf fall"] })],
    ["Santa paws", merge(HOUSE, merge(gear.santa(), { fx: { spark: "snow" }, moves: ["snow flurry"] }))],
    ["Temple cat", merge({ fur: "#cdb08a", ear: "fox" }, { top: [{ s: "#e8b830", w: 0.9, d: "M2.4 10.8Q6.4 12.6 10.4 10.8" }, { f: "#4b84b6", d: ell(6.4, 12.2, 0.6, 0.6) }, { f: "#e8b830", d: ell(10.8, 5.4, 0.4, 0.4) }], fx: { glow: "#f2d27a" }, moves: ["shines"] })],
    ["Royal lion", merge(sp.lion("#d8a858"), merge(gear.crown(), { behind: [{ f: "#8a5a20", d: ell(6.5, 7.4, 6.6, 6.2) }], tail: { tip: "#8a5a20", w: 2.4 } })), 1],
    ["Tea-time cat", merge({ fur: "#7f8a99" }, merge(gear.bowtie("#8a4a8a"), { top: [{ s: "#e8b830", w: 0.4, d: ell(8.1, 6.6, 1.5, 1.4) + "M9.6 6.8Q10.4 9.4 9.8 11.6" }], moves: ["sips tea"] }))]
];
legend.forEach(([n, s, w]) => add("legendary", n, s, w));

// mythic
const WING = "M16 7.2C15 4.6 16.6 2 20 1.2C19.6 2.4 20.2 3 21.4 3C21 3.8 21.4 4.6 22.6 4.8C21.4 5.8 20 6.8 18.6 7.6Z";
const FEATHER = "M16 7.4C14.6 4.6 15.6 2 18.4 1C18.4 2 19.2 2.6 20.2 2.4C20 3.4 20.8 4 21.8 3.8C21.4 5 22.4 5.8 23.4 5.8C21.6 7 19.6 7.8 17.4 8Z";
const mythic = [
    ["Dragon", { fur: "#4a8a5a", shade: "#2e5e3a", inner: "#c8d890", iris: "#f2c14e", tail: { ring: "#2e5e3a" },
        back: [{ f: "#3a7048", d: WING }, { s: "#24442c", w: 0.4, d: "M16.6 7L19.6 1.6M17.4 7.4L21.2 3.2M18.4 7.6L22.4 4.9" }],
        body: [{ f: "#2e5e3a", d: "M12 6.4L13 4.8L14 6.2L15 4.6L16 6L17 4.6L18 6.2L19 5L20 6.6Z" }],
        top: [{ f: "#e8dcc0", d: "M3.4 3.6L2.4 0.2L4.6 2.8ZM9.2 2.8L11 -0.4L10.8 3.2Z" }], moves: ["breathes fire", "takes flight"] }],
    ["Kitsune", { fur: "#f6efe4", inner: "#ffffff", ear: "fox", earIn: "#e85a6a", stripes: false, tail: { w: 3, tip: "#e8603a", n: 9 },
        head: [{ s: "#d63a3a", w: 0.6, d: "M2.8 5.6L1.6 4.8M9.8 5.4L11.2 4.6" }, { f: "#d63a3a", d: ell(6.5, 4, 0.5, 0.7) }], fx: { spark: "foxfire" }, moves: ["foxfire", "nine-tail fan"] }],
    ["Ghost", { fur: "#eef0f4", shade: "#c8ccd8", inner: "#ffffff", eye: "#3a3a5a", stripes: false, fx: { alpha: 0.6, float: true }, moves: ["boo", "fades through the bar", "floats off"] }],
    ["Robot", { fur: "#a8b0b8", shade: "#78808a", inner: "#d0d8e0", eye: "#40e0f0", nose: "#40e0f0", stripes: false,
        body: [{ s: "#78808a", w: 0.4, d: "M12 7V15M20 7.4V15" }, { f: "#5a626c", d: ell(13, 8.4, 0.35, 0.35) + ell(19, 8.6, 0.35, 0.35) + ell(13, 13.6, 0.35, 0.35) + ell(19, 13.6, 0.35, 0.35) }],
        top: [{ s: "#5a626c", w: 0.5, d: "M6.5 3V0.2" }, { f: "#ff5a4a", d: ell(6.5, 0, 0.7, 0.7) }], moves: ["reboot", "scans"] }],
    ["Galaxy", { fur: "#2a2a5a", shade: "#1a1a3a", inner: "#5a4a9a", eye: "#f0e8ff", nose: "#c8b8ff", stripes: false,
        body: [{ f: "#ffffff", d: ell(12, 8, 0.3, 0.3) + ell(15.4, 7, 0.25, 0.25) + ell(18, 9.6, 0.35, 0.35) + ell(21, 8, 0.25, 0.25) + ell(23.6, 11.4, 0.3, 0.3) + ell(14, 12, 0.25, 0.25) }, { f: "#806ac8", o: 0.5, d: ell(18, 9, 4, 1.6) }],
        head: [{ f: "#ffffff", d: ell(5.6, 4, 0.25, 0.25) + ell(9.6, 5.6, 0.3, 0.3) }], fx: { spark: "star" }, moves: ["wish star"] }],
    ["Phoenix", { fur: "#e0502a", shade: "#b02a1a", inner: "#f8c040", iris: "#f8c040", stripes: false, tail: { w: 3, tip: "#f8c040" },
        back: [{ f: "#f08a2a", d: FEATHER }, { f: "#f8c040", o: 0.8, d: "M16.6 7.4C15.8 5.4 16.4 3.4 18 2.6C18.4 4 19.4 4.8 20.8 4.8C19.8 6.2 18.6 7.2 17.4 7.6Z" }],
        top: [{ f: "#f8c040", d: "M6 3.2C5.4 1.4 6.4 0 7.6 -0.6C7.2 0.8 7.8 2 8.4 3Z" }], fx: { spark: "ember", glow: "#ffb040" }, moves: ["rises from the ashes", "takes flight", "breathes fire"] }],
    ["Unicorn", { fur: "#f6f2fa", shade: "#d8d0e8", inner: "#f8d8e8", stripes: false, tail: { c: "#c8a0e0", ring: "#f0a0c0" },
        behind: [{ s: "#f0a0c0", w: 1, d: "M9.4 2.4C11.6 3 12.6 5.4 12 8" }, { s: "#a0c8f0", w: 1, d: "M10.6 2C12.8 2.8 13.6 5.4 13 7.6" }],
        top: [{ f: "#e8c860", d: "M5.6 3.2L7.4 -2.2L8 3.4Z" }, { s: "#c09838", w: 0.3, d: "M6 1.8L7.8 1.4M6.5 0.4L7.7 0.1M6.9 -1L7.5 -1.2" }], fx: { spark: "sparkle" }, moves: ["horn sparkle", "rainbow sneeze"] }],
    ["Rainbow", { fur: "#e06a8a", stripes: false, fx: { hue: true, spark: "sparkle" }, moves: ["rainbow sneeze"] }],
    ["Golden", { fur: "#e8b830", shade: "#b8861c", inner: "#f8e090", iris: "#fff2b0", fx: { glow: "#ffe9a0", spark: "sparkle" }, moves: ["shines"] }, 1],
    ["Void", { fur: "#0c0a14", shade: "#1c1830", inner: "#2a2040", eye: "#b070ff", nose: "#b070ff", iris: "#b070ff", stripes: false, fx: { glitch: true, glow: "#5a2aa0" }, moves: ["glitches out", "opens a portal"] }, 0.1]
];
mythic.forEach(([n, s, w]) => add("mythic", n, s, w));

// ---- a look, fully resolved for CafeCat.qml ----
function look(id) {
    const s = byId[id] ?? byId.house;
    const fur = s.fur, L = lum(fur), dk = L < 0.2;
    const shade = s.shade ?? (dk ? lighter(fur, 0.14) : darker(fur, 0.3));
    const inner = s.inner ?? (dk ? mix(fur, "#c89890", 0.5) : L > 0.82 ? "#f2c6c0" : lighter(fur, 0.48));
    const dark = s.dark ?? "#3a271a";
    const e = ears[s.ear ?? "cat"];
    const t = s.tail ?? {};
    return {
        id: s.id, name: s.name, tier: s.tier,
        fur, shade, inner, dark,
        eye: s.eye ?? (dk ? "#e8c860" : dark),
        nose: s.nose ?? (dk ? "#6a5450" : dark),
        iris: s.iris ?? "#d9a63a",
        paw: s.paw ?? inner,
        sock: s.sock ?? "transparent",
        legs: s.legs ?? [shade, fur],
        ear: { L: e.L, Li: e.Li, R: e.R, Ri: e.Ri, x: e.x ?? "M0 0", c: s.earC ?? fur, inC: s.earIn ?? inner },
        tail: { k: t.k ?? "cat", w: t.w ?? 2.6, c: t.c ?? shade, tip: t.tip ?? "", ring: t.ring ?? "", n: t.n ?? 1 },
        marks: {
            back: s.back ?? [],
            body: (s.stripes === false ? [] : [{ s: shade, w: 1.2, d: STRIPES }]).concat(s.body ?? []),
            behind: s.behind ?? [],
            head: s.head ?? [],
            top: s.top ?? []
        },
        fx: Object.assign({ alpha: 1, float: false, hue: false, glow: "", spark: "", glitch: false }, s.fx),
        moves: s.moves ?? []
    };
}
// the same look as a flat shape in one colour, for skins not yet won
function shadow(lk, c) {
    const flat = m => m.map(x => Object.assign({}, x, { f: x.f ? c : undefined, s: x.s ? c : undefined }));
    return Object.assign({}, lk, {
        fur: c, shade: c, inner: c, dark: c, eye: c, nose: c, iris: c, paw: c, sock: lk.sock === "transparent" ? lk.sock : c, legs: [c, c],
        ear: Object.assign({}, lk.ear, { c, inC: c }),
        tail: Object.assign({}, lk.tail, { c, tip: lk.tail.tip ? c : "", ring: "" }),
        marks: { back: flat(lk.marks.back), body: flat(lk.marks.body), behind: flat(lk.marks.behind), head: flat(lk.marks.head), top: flat(lk.marks.top) },
        fx: { alpha: 1, float: false, hue: false, glow: "", spark: "", glitch: false }
    });
}

// ---- the draw ----
const pools = {};
for (const t of tiers) {
    const p = list.filter(s => s.tier === t.id);
    pools[t.id] = { skins: p, total: p.reduce((a, s) => a + s.w, 0) };
}
function chance(id) {
    const s = byId[id];
    return tierOf[s.tier].p * s.w / pools[s.tier].total;
}
// "1 in 4,812"
function odds(id) {
    return "1 in " + String(Math.round(1 / chance(id))).replace(/\B(?=(\d{3})+(?!\d))/g, ","); // QML's toLocaleString leaves out the commas
}
// one tin: the 40th since the last Epic or better is one
function roll(rand, since) {
    rand = rand ?? Math.random;
    const ts = (since ?? 0) >= PITY - 1 ? tiers.filter(t => t.rank >= 3) : tiers;
    let x = rand() * ts.reduce((a, t) => a + t.p, 0), tier = ts[ts.length - 1];
    for (const t of ts)
        if ((x -= t.p) < 0) {
            tier = t;
            break;
        }
    const pool = pools[tier.id];
    let y = rand() * pool.total;
    for (const s of pool.skins)
        if ((y -= s.w) < 0)
            return s.id;
    return pool.skins[pool.skins.length - 1].id;
}
