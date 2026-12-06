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
// every skin belongs to a tin (its pool) and carries theme tags, which the sets (below) are made of;
// skins outside the main tin get the pool in their id
let POOL = "main", TAGS = [];
function block(pool, tags) {
    POOL = pool;
    TAGS = tags;
}
function add(tier, name, spec, w, tags) {
    const id = list.length === 0 ? "house" : (POOL === "main" ? "" : POOL + "-") + slug(name);
    const theme = POOL === "main" ? Object.keys(themeTags).filter(k => themeTags[k].split("|").includes(name)) : [];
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
add("common", "House caramel", HOUSE, 10, ["coat"]);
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
].forEach(([n, f]) => add("common", n, { fur: f }, 10, [commonTag(n)]));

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
].forEach(([n, s]) => add("epic", n, s, 10, [speciesTag(n)]));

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
    van: c => ({ stripes: false, earC: c, tail: { c }, head: [{ f: c, d: "M1.6 6C1.6 2.4 4 1.2 6.5 1.2C9 1.2 11.4 2.4 11.4 6C9.6 5 8 4.6 6.5 5.4C5 4.6 3.4 5 1.6 6Z" }], body: [{ f: c, d: ell(20, 8.4, 2.4, 1.5) }] }),
    bicolor: () => ({ stripes: false, paw: W, sock: W, body: [{ f: W, d: "M8 15.8C8 13 10 12.4 14 12.6C20 12.8 25 12.4 27 15.8Z" }, { f: W, d: CHEST }], head: [{ f: W, d: MUZZLE }] }),
    mask: c => ({ stripes: false, tail: { ring: c }, head: [{ f: c, d: "M1.4 5.6Q6.5 4.4 11.6 5.6V7.8Q6.5 6.6 1.4 7.8Z" }] }),
    ticked: t => ({ stripes: false, tail: { tip: t }, body: [{ s: t, w: 0.35, o: 0.7, d: "M12 7.4L12.4 8M14.6 6.8L15 7.4M17.2 6.6L17.6 7.2M19.8 7L20.2 7.6M22.4 7.8L22.8 8.4M13.2 9.6L13.6 10.2M16 9.4L16.4 10M18.6 9.6L19 10.2M21.2 10L21.6 10.6M24 10.6L24.4 11.2" }],
        head: [{ s: t, w: 0.45, d: "M5.6 3.4L5.9 4.6M7.4 3.4L7.1 4.6" }] }),
    blaze: () => ({ stripes: false, paw: W, body: [{ f: W, d: CHEST }], head: [{ f: W, d: "M6.5 2.6L7.4 5.6L8 8L6.5 9.4L5 8L5.6 5.6Z" }, { f: W, d: MUZZLE }] })
});
Object.assign(gear, {
    cap: c => ({ top: [{ f: c, d: "M1.6 5C1.6 1.6 11.4 1.4 11.6 4.6L11.8 5.4Z" }, { f: darker(c, 0.25), d: "M-1.2 5.2Q0.4 4.4 2 4.6L2.2 5.6Q0.4 5.6 -1.2 5.2Z" }] }),
    tophat: c => ({ top: [{ f: "#1e1a18", d: "M3.6 3.8L3.8 -2.2H9.2L9.4 3.8Z" }, { f: "#1e1a18", d: "M2 3.8H11V4.8H2Z" }, { f: c, d: "M3.7 2.4H9.3V3.4H3.7Z" }] }),
    monocle: () => ({ top: [{ s: "#d8a830", w: 0.4, d: ell(8.1, 6.6, 1.6, 1.5) }, { f: "#30ffffff", d: ell(8.1, 6.6, 1.45, 1.35) }, { s: "#d8a830", w: 0.25, d: "M9.6 7.2Q10.6 9.6 9.2 11.4" }] }),
    tie: c => ({ top: [{ f: c, d: "M5.8 10.8H7.2L7 11.6L7.6 13.6L6.5 14.6L5.4 13.6L6 11.6Z" }, { s: darker(c, 0.3), w: 0.25, d: "M6 12.4L7.2 12M5.8 13.4L7.4 12.8" }] }),
    straw: c => ({ top: [{ f: "#e8c878", d: ell(6.5, 3.8, 6.4, 1.2) }, { f: "#e8c878", d: "M3.6 3.6C3.6 0.6 9.4 0.6 9.4 3.6Z" }, { f: c, d: "M3.6 2.6H9.4V3.4H3.6Z" }] }),
    cowboy: c => ({ top: [{ f: c, d: "M0 3.4Q6.5 6 13 3.4Q12.6 4.8 6.5 5.4Q0.4 4.8 0 3.4Z" }, { f: c, d: "M3.4 4.2C3 0 4.6 -1.2 6.5 0.2C8.4 -1.2 10 0 9.6 4.2Z" }, { f: darker(c, 0.3), d: "M3.4 3.2H9.6V4H3.4Z" }] }),
    earmuffs: c => ({ top: [{ s: "#5a4a3a", w: 0.6, d: "M2 4.6C2 -0.2 11 -0.2 11 4.6" }, { f: c, d: ell(2, 5, 1.5, 1.5) + ell(11, 5, 1.5, 1.5) }] }),
    apron: c => ({ body: [{ f: c, d: "M5.8 15.8C5.8 12.6 6.8 10.4 9.4 10.2L11.6 15.8Z" }, { s: darker(c, 0.3), w: 0.4, d: "M9.4 10.2L12.4 8.4" }] }),
    headband: c => ({ top: [{ f: c, d: "M1.6 4.2Q6.5 2.6 11.4 4.2V5.2Q6.5 3.6 1.6 5.2Z" }] }),
    // the streak tin's: metal c, stone g
    circlet: (c, g) => ({ top: [{ s: c, w: 0.5, d: "M1.8 4.4Q6.5 2.8 11.2 4.4" }, { f: g, s: c, w: 0.2, d: ell(6.5, 3.4, 0.6, 0.6) }] }),
    gemcollar: (c, g) => ({ top: [{ s: c, w: 0.7, d: COLLAR }, { f: g, s: c, w: 0.2, d: "M6.4 11.4L7.2 12.4L6.4 13.4L5.6 12.4Z" }] }),
    laurel: c => ({ top: [{ s: c, w: 0.35, d: "M1.6 5Q3 2.4 6 2.2M11.4 5Q10 2.4 7 2.2" }, { f: c, d: ell(2.2, 3.8, 0.7, 0.4) + ell(3.4, 2.8, 0.7, 0.4) + ell(4.8, 2.3, 0.7, 0.4) + ell(10.8, 3.8, 0.7, 0.4) + ell(9.6, 2.8, 0.7, 0.4) + ell(8.2, 2.3, 0.7, 0.4) }] }),
    medal: (c, g) => ({ top: [{ s: g, w: 0.8, d: "M4.6 10.6L6.4 12.6L8.2 10.6" }, { f: c, s: darker(c, 0.3), w: 0.25, d: ell(6.4, 13.2, 1.1, 1.1) }] }),
    earring: (c, g) => ({ top: [{ s: c, w: 0.3, d: ell(10.8, 5.6, 0.5, 0.5) }, { f: g, d: ell(10.9, 6.6, 0.45, 0.6) }] }),
    tiara: (c, g) => ({ top: [{ f: c, d: "M2.6 4L3.4 2.6L5 3.2L6.5 1.2L8 3.2L9.6 2.6L10.4 4Z" }, { f: g ?? "#d64560", d: ell(6.5, 2.8, 0.5, 0.5) + ell(4.2, 3.4, 0.3, 0.3) + ell(8.8, 3.4, 0.3, 0.3) }] }),
    halo: c => ({ top: [{ s: c, w: 0.7, d: ell(6.5, -1, 3.2, 0.9) }], fx: { glow: lighter(c, 0.4) } }),
    chain: c => ({ top: [{ s: c, w: 0.5, d: "M2.4 10.8Q6.4 13.4 10.4 10.8" }, { s: c, w: 0.3, d: "M3.4 11.6L3.8 12.2M5 12.2L5.4 12.7M7.4 12.7L7.8 12.2M9 12.2L9.4 11.6" }] }),
    // the holidays'
    horns: c => ({ top: [{ f: c, d: "M3 3.6Q1.6 1.6 2.6 -1.2Q3.6 1 5 2.6ZM10 3.6Q11.4 1.6 10.4 -1.2Q9.4 1 8 2.6Z" }] }),
    batwings: c => ({ back: [{ f: c, d: "M16 7.2C15.4 4.8 16 2.4 18 1.2L18.6 3.2L20 2.2L20.6 4.2L22.4 3.8L21.4 6L18.6 7.6Z" }] }),
    cape: c => ({ body: [{ f: c, d: "M9.6 6.6Q12 5.6 14.6 6.4L16 12L10 11Z" }, { f: darker(c, 0.3), d: "M9.4 6.4L14.8 6.2L14.6 7.2L9.6 7.4Z" }] }),
    fangs: () => ({ top: [{ f: W, d: "M3 10.6L3.4 11.8L3.8 10.6ZM5 10.6L5.4 11.8L5.8 10.6Z" }] }),
    antlers: c => ({ top: [{ s: c, w: 0.6, d: "M3.2 3.4L2.2 0.6L0.8 -0.6M2.2 0.6L3 -1.4M9.8 3.4L10.8 0.6L12.2 -0.6M10.8 0.6L10 -1.4" }] }),
    elfhat: c => ({ top: [{ f: c, d: "M1.6 4.6Q4 -0.6 9 -1.6Q12.6 -2 12.8 0.4Q10.8 -0.4 9.6 0.8Q11.6 2.4 11.4 4.6Z" }, { f: darker(c, 0.25), d: "M1.4 4H11.6V5.2H1.4Z" }, { f: "#f2c14e", d: ell(12.8, 0.6, 0.7, 0.7) }] }),
    wreath: c => ({ top: [{ s: "#3a7a3a", w: 1, d: COLLAR }, { f: c, d: ell(4, 11.6, 0.4, 0.4) + ell(6.4, 12.1, 0.45, 0.45) + ell(8.8, 11.6, 0.4, 0.4) }] }),
    jumper: c => ({ stripes: false, body: [{ f: c, d: "M5.6 15.8C5.4 10 7 7 10 6.6Q17 5.6 24 7.6Q25.6 11 25 15.8Z" }, { s: W, w: 0.4, d: "M8 12L10 11L12 12L14 11L16 12L18 11L20 12L22 11L24 12" }] }),
    hearthead: c => ({ top: [{ s: "#2a2420", w: 0.4, d: "M2 4.6C2 1 11 1 11 4.6M4.4 2.2L3.6 -0.4M8.6 2.2L9.4 -0.4" }, { f: c, d: hp(3.6, -0.6, 0.5) + hp(9.4, -0.6, 0.5) }] }),
    cupidwings: c => ({ back: [{ f: c, d: FEATHER }] }),
    rose: c => ({ top: [{ f: "#4a7a3a", d: "M8.6 4.4Q10 3 11.4 3.6Q10.4 4.8 8.6 4.4Z" }, { f: c, d: ell(9.6, 3.4, 1.2, 1.1) }, { s: darker(c, 0.35), w: 0.3, d: "M9 3.2Q9.6 2.6 10.2 3.4Q9.6 4 9.2 3.6" }] }),
    heartglasses: c => ({ top: [{ f: c, o: 0.85, d: hp(4.3, 6.5, 0.75) + hp(8.1, 6.5, 0.75) }, { s: c, w: 0.35, d: "M5.6 6.2Q6.2 5.8 6.8 6.2" }] }),
    ribbon: c => ({ top: [{ f: c, d: "M8.6 3L6.8 1.6V4.4ZM8.6 3L10.4 1.6V4.4Z" }, { f: darker(c, 0.3), d: ell(8.6, 3, 0.55, 0.55) }] }),
    bigbow: c => ({ top: [{ f: c, d: "M6.4 11.8L3.4 10.2V13.4ZM6.4 11.8L9.4 10.2V13.4Z" }, { f: darker(c, 0.3), d: ell(6.4, 11.8, 0.8, 0.8) }] }),
    bunnyears: c => ({ top: [{ f: W, d: "M3.6 3.8C2.6 1 2.8 -2.2 4 -2.3C5.2 -2.4 5.6 0.6 5.2 3.4ZM7.6 3.4C7.6 0.4 8.6 -2.4 9.8 -2.2C10.8 -2 10.4 1 9.2 3.8Z" },
        { f: c, d: "M3.9 3C3.4 1 3.5 -1.4 4.1 -1.5C4.7 -1.5 4.9 0.8 4.8 2.8ZM8.1 2.8C8.2 0.8 8.7 -1.5 9.3 -1.4C9.8 -1.3 9.6 1 9 3Z" }, { s: "#2a2420", w: 0.35, d: "M2.6 4.4Q6.5 2 10.4 4.4" }] }),
    eggshell: c => ({ top: [{ f: "#fbf6ea", s: "#d8ccb8", w: 0.25, d: "M2 4.4L2.6 1.6Q6.5 -1.6 10.4 1.6L11 4.4L9.6 3.4L8.2 4.6L6.6 3.4L5 4.6L3.4 3.4Z" }, { f: c, d: ell(6.5, 1.4, 0.6, 0.5) + ell(9, 2.4, 0.4, 0.35) }] }),
    bonnet: c => ({ top: [{ f: c, d: "M1 6.6C0.6 1.6 4 0.8 7 1C10.4 1.2 12.6 3 12.2 6.2Q11 3.8 6.6 3.6Q2.4 3.6 1 6.6Z" }, { s: W, w: 0.5, d: "M1.4 6.6Q3.6 9.6 5 11.2" }, { f: "#f4b0c4", d: ell(10.6, 2.6, 0.7, 0.7) }] }),
    confetti: c => ({ body: [{ f: c, d: ell(12, 8, 0.4, 0.3) + ell(19, 10, 0.4, 0.3) + ell(25, 13, 0.4, 0.3) }, { f: "#4b84b6", d: ell(15, 7, 0.4, 0.3) + ell(22, 9, 0.4, 0.3) + ell(14, 13, 0.35, 0.3) },
        { f: "#f2c14e", d: ell(17, 12, 0.4, 0.3) + ell(13, 10.6, 0.35, 0.3) + ell(23.6, 11.4, 0.4, 0.3) }] }),
    lantern: c => ({ top: [{ s: "#d8a830", w: 0.3, d: "M11 3.6V5" }, { f: c, d: ell(11, 6.2, 1, 1.2) }, { f: "#d8a830", d: "M10.4 4.9H11.6V5.3H10.4ZM10.4 7.1H11.6V7.5H10.4Z" }] }),
    mandarin: c => ({ top: [{ f: c, d: "M2 4.8C2 1.4 11 1.4 11 4.8Z" }, { f: darker(c, 0.4), d: "M0.4 2.4H3.6V3H0.4ZM9.4 2.4H12.6V3H9.4Z" }] }),
    knot: c => ({ top: [{ s: c, w: 0.6, d: COLLAR }, { f: c, d: "M6.4 11.6L7.4 12.6L6.4 13.6L5.4 12.6Z" }, { s: c, w: 0.3, d: "M6 13.6L5.6 15M6.8 13.6L7.2 15" }] }),
    blossom: c => ({ top: [{ f: c, d: ell(9.6, 2.4, 0.6, 0.6) + ell(10.4, 3, 0.6, 0.6) + ell(10.1, 3.9, 0.6, 0.6) + ell(9.1, 3.9, 0.6, 0.6) + ell(8.8, 3, 0.6, 0.6) }, { f: "#f2c14e", d: ell(9.6, 3.2, 0.35, 0.35) }] }),
    daisychain: () => ({ top: [{ s: "#6a9a4a", w: 0.4, d: COLLAR }, { f: W, d: ell(3.6, 11.4, 0.6, 0.6) + ell(6.4, 12.1, 0.6, 0.6) + ell(9.2, 11.4, 0.6, 0.6) }, { f: "#f2c14e", d: ell(3.6, 11.4, 0.25, 0.25) + ell(6.4, 12.1, 0.25, 0.25) + ell(9.2, 11.4, 0.25, 0.25) }] }),
    leafcrown: c => ({ top: [{ s: "#5a8a3a", w: 0.5, d: "M1.8 4.6Q6.5 2 11.2 4.6" }, { f: c, d: ell(2.6, 3.8, 0.8, 0.45) + ell(4.4, 3, 0.8, 0.45) + ell(6.5, 2.6, 0.8, 0.45) + ell(8.6, 3, 0.8, 0.45) + ell(10.4, 3.8, 0.8, 0.45) }] }),
    candle: c => ({ top: [{ f: c, d: "M6 3.4V0.4H7V3.4Z" }, { f: "#f8c040", d: "M6.5 0.2Q7.2 -0.8 6.5 -2Q5.8 -0.8 6.5 0.2Z" }] }),
    papercrown: c => ({ top: [{ f: c, d: "M2.6 4.2L2.4 1.4L4.4 2.8L6.5 0.8L8.6 2.8L10.6 1.4L10.4 4.2Z" }] }),
    pumpkin: () => ({ top: [{ f: "#e07b28", d: ell(6.5, 2.6, 3, 1.8) }, { s: "#b85d18", w: 0.4, d: "M5.4 1.2Q4.8 2.6 5.4 4M7.6 1.2Q8.2 2.6 7.6 4" }, { s: "#5d7a3a", w: 0.8, d: "M6.5 0.8L7 -0.4" }] }),
    star: c => ({ top: [{ f: c, s: darker(c, 0.3), w: 0.2, d: starP(6.5, 0.6, 2.4, 0.45) }] })
});
// a charm on a ribbon at the collar: the holiday tins' commons wear one
const charms = {
    pumpkin: [{ f: "#e07b28", d: ell(6.4, 12.4, 0.9, 0.7) }, { s: "#5d7a3a", w: 0.3, d: "M6.4 11.7V11.2" }],
    star: [{ f: "#f2c14e", d: starP(6.4, 12.4, 1, 0.45) }],
    heart: [{ f: "#d64560", d: hp(6.4, 12.3, 0.4) }],
    egg: [{ f: "#a8d8e8", d: ell(6.4, 12.4, 0.6, 0.8) }, { s: "#e88aa4", w: 0.25, d: "M5.9 12.4L6.4 12L6.9 12.4" }],
    coin: [{ f: "#e8b830", d: ell(6.4, 12.4, 0.8, 0.8) }, { f: "#b8282a", d: "M6.1 12.1H6.7V12.7H6.1Z" }],
    flower: [{ f: W, d: ell(6.4, 11.8, 0.4, 0.4) + ell(6.9, 12.3, 0.4, 0.4) + ell(6.4, 12.8, 0.4, 0.4) + ell(5.9, 12.3, 0.4, 0.4) }, { f: "#f2c14e", d: ell(6.4, 12.3, 0.25, 0.25) }]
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
Object.assign(sp, {
    squirrel: (f, w) => ({ fur: f, inner: w, ear: "tuft", earIn: w, stripes: false, tail: { k: "curl", w: 4.4, c: f }, body: [{ f: w, d: CHEST }], head: [{ f: w, d: MUZZLE }], moves: ["stuffs its cheeks"] }),
    skunk: (f, s) => ({ fur: f, ear: "round", earIn: "#e8a8a8", stripes: false, tail: { w: 4.2, c: f, tip: s }, body: [{ f: s, d: "M10 6.8Q18 5 27 8.8L26.6 9.8Q18 6.6 10.4 8Z" }], head: [{ f: s, d: "M6.5 2.4L7.2 5.8L6.5 7.4L5.8 5.8Z" }], moves: ["vanishes in smoke"] }),
    badger: (f, w) => ({ fur: f, ear: "small", earIn: w, stripes: false, eye: W, legs: ["#2a2420", "#2a2420"], paw: "#2a2420", tail: { k: "stub", c: f, w: 1.4 },
        head: [{ f: w, d: ell(6.5, 7.4, 5.4, 4.8) }, { f: "#2a2420", d: "M2.6 5.2Q4 4.6 5.4 5.6L4.8 9.4Q3.6 9.6 2.6 8.4ZM7.6 5.6Q9 4.6 10.4 5.2L10.4 8.4Q9.4 9.6 8.2 9.4Z" }], moves: ["scratches its back"] }),
    fennec: (f, w) => ({ fur: f, inner: w, ear: "fennec", earIn: "#f0c0b0", stripes: false, tail: { w: 3.8, tip: "#2a2018" }, body: [{ f: w, d: CHEST }], head: [{ f: w, d: MUZZLE }], moves: ["mouse dive"] }),
    cheetah: (f, s) => merge({ fur: f, inner: W, head: [{ s: s, w: 0.5, d: "M3.6 7.6Q3 9.2 3.4 11M8.8 7.6Q9.6 9.2 9.2 11" }], moves: ["charges"] }, pat.spots(s)),
    jaguar: (f, s) => merge({ fur: f, inner: W, ear: "round", earIn: lighter(f, 0.4), moves: ["roar"] }, pat.rosettes(s)),
    corgi: (f, w) => ({ fur: f, inner: w, ear: "fox", earIn: w, stripes: false, tail: { k: "stub", c: f, w: 1.6 }, legs: [f, f], paw: w, body: [{ f: w, d: CHEST }], head: [{ f: w, d: MUZZLE + "M6.5 3L7.2 6L6.5 8L5.8 6Z" }], moves: ["play bow"] }),
    husky: (f, w) => ({ fur: f, inner: w, ear: "fox", earIn: w, eye: "#5aa0d8", stripes: false, tail: { k: "curl", c: f, tip: w }, body: [{ f: w, d: CHEST }], head: [{ f: w, d: MUZZLE + ell(4.3, 5.2, 0.9, 0.5) + ell(8.1, 5.2, 0.9, 0.5) }], moves: ["howl"] }),
    koala: (f, m) => ({ fur: f, inner: W, ear: "big", earC: f, earIn: m, stripes: false, nose: "#2a2420", tail: { k: "none" }, head: [{ f: lighter(f, 0.4), d: MUZZLE }, { f: "#2a2420", d: ell(4.2, 9.2, 1.1, 1.4) }], moves: ["scratches its back"] }),
    hedgehog: (f, s) => ({ fur: f, inner: lighter(f, 0.5), ear: "small", stripes: false, tail: { k: "none" },
        body: [{ s: s, w: 0.5, d: "M11 6.4L10 4.6M13 5.8L12.4 3.8M15 5.6L14.8 3.4M17 5.6L17.2 3.4M19 5.8L19.6 3.8M21 6.2L22 4.4M23 7L24.4 5.4M25 8.2L26.6 7" }],
        behind: [{ s: s, w: 0.5, d: "M8 2L8.6 -0.4M10 2.6L11.4 0.6M11.4 4L13.2 2.6" }], head: [{ f: lighter(f, 0.55), d: MUZZLE }], moves: ["scratches its back"] }),
    fawn: f => ({ fur: f, inner: W, ear: "fox", earIn: "#f0c8b8", stripes: false, tail: { k: "stub", c: W, w: 1.2 },
        body: [{ f: W, d: ell(13, 8, 0.5, 0.45) + ell(15.6, 7.4, 0.5, 0.45) + ell(18, 8, 0.5, 0.45) + ell(20.6, 7.6, 0.5, 0.45) + ell(14.6, 10, 0.45, 0.4) + ell(19.4, 10.2, 0.45, 0.4) + ell(23, 9, 0.5, 0.45) }], head: [{ f: lighter(f, 0.5), d: MUZZLE }], moves: ["binky"] }),
    seal: (f, s) => ({ fur: f, inner: lighter(f, 0.3), ear: "small", earC: f, earIn: f, stripes: false, legs: [f, f], tail: { k: "stub", c: f, w: 1.4 },
        body: s ? [{ f: s, d: ell(13, 8, 0.6, 0.5) + ell(17, 7.2, 0.7, 0.5) + ell(16, 10.6, 0.6, 0.5) + ell(21, 9, 0.7, 0.6) + ell(23, 12, 0.6, 0.5) }] : [], head: [{ f: lighter(f, 0.25), d: MUZZLE }], moves: ["blows bubbles"] })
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
[["Red squirrel", sp.squirrel("#b8582a", "#f2e6d4")], ["Grey squirrel", sp.squirrel("#8a8682", "#ece8e2")], ["Black squirrel", sp.squirrel("#2a2624", "#4a4440")],
 ["Skunk", sp.skunk("#222024", W)], ["Cream skunk", sp.skunk("#e8d8b8", "#fbf6ee")], ["Badger", sp.badger("#8a8682", W)], ["Honey badger", merge(sp.badger("#2a2420", "#d8d0c4"), { body: [{ f: "#d8d0c4", d: "M9 6.8Q18 5 27 9V10Q18 7.6 9 8.2Z" }] })],
 ["Fennec fox", sp.fennec("#e8c890", W)], ["Pale fennec", sp.fennec("#f2e6cc", W)], ["Cheetah", sp.cheetah("#e0b060", "#2a2018")], ["King cheetah", merge(sp.cheetah("#e0b060", "#2a2018"), { body: [{ s: "#2a2018", w: 1, d: "M12 6.4Q18 5.6 24 7.4" }] })],
 ["Jaguar", sp.jaguar("#d89a48", "#2a1a10")], ["Black jaguar", merge(sp.jaguar("#2a2422", "#141012"), { eye: "#e8c860" })],
 ["Pembroke corgi", sp.corgi("#d8843a", W)], ["Tricolour corgi", merge(sp.corgi("#2a2420", W), { head: [{ f: "#c87a3a", d: ell(3, 7.2, 1.2, 0.9) + ell(10, 7.2, 1.2, 0.9) }] })], ["Sable corgi", sp.corgi("#8a5a34", "#f2e6d4")],
 ["Grey husky", sp.husky("#6a6a70", W)], ["Red husky", sp.husky("#b8643a", W)], ["White husky", sp.husky("#f2efe8", W)],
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
[["Griffin", { fur: "#c8a060", shade: "#8a6a3a", inner: "#f2e6cc", iris: "#f2c14e", stripes: false, ear: "tuft", tail: { tip: "#5a3a20" },
    back: [{ f: "#e8dcc0", d: FEATHER }, { s: "#a89878", w: 0.3, d: "M16.6 7.2L18.6 2M17.6 7.6L20.6 3.4M18.6 7.8L22.4 5.2" }], head: [{ f: "#f2ece0", d: "M1 9.6C1 5.6 4 3.6 8 4.4C6 5.6 5.4 7.6 6 9.8Z" }], nose: "#d8a030", fx: { spark: "feather" }, moves: ["takes flight", "roar"] }],
 ["Sphinx", { fur: "#e8c8b0", shade: "#c8a088", inner: "#f0c0b0", ear: "big", stripes: false, iris: "#4a9ad0", behind: [{ f: "#2e4a7a", d: ell(6.5, 8, 6.4, 5.6) }, { s: "#e8b830", w: 0.6, d: "M1.4 9.4H11.6M1.2 11.4H11.8" }],
    top: [{ f: "#e8b830", d: "M1.6 4.8Q6.5 1.6 11.4 4.8V5.6H1.6Z" }, { f: "#2e4a7a", d: "M3.4 3.6H4.2V5.6H3.4ZM6.1 2.8H6.9V5.6H6.1ZM8.8 3.6H9.6V5.6H8.8Z" }], fx: { glow: "#f2d27a", spark: "sparkle" }, moves: ["shines", "casts a spell"] }],
 ["Crystal", { fur: "#cfe8f4", shade: "#9ac8e0", inner: "#f0faff", eye: "#3a6a8a", stripes: false, body: [{ s: "#ffffff", w: 0.3, d: "M11 7L14 11L18 6.6L21 11.6L24 8M14 11L16 15M21 11.6L20 15.4" }],
    head: [{ s: "#ffffff", w: 0.25, d: "M3 3.6L5 6M10 3.6L8 6M6.5 2.6V4.4" }], fx: { alpha: 0.82, glow: "#bfefff", spark: "sparkle" }, moves: ["shines"] }],
 ["Eclipse", { fur: "#141018", shade: "#2a2430", inner: "#3a2a20", eye: "#f2c14e", nose: "#f2c14e", stripes: false, top: [{ s: "#f2c14e", w: 0.7, d: ell(6.5, -1, 3.2, 0.9) }], fx: { glow: "#f2c14e", spark: "star" }, moves: ["opens a portal", "shines"] }, 1],
 ["Leviathan", { fur: "#2a5a6a", shade: "#1a3a48", inner: "#7ad0c0", ear: "gills", earC: "#3aa08a", stripes: false, tail: { w: 3.6, tip: "#3aa08a" },
    body: [{ f: "#3aa08a", d: "M12 6.4L13.6 3.8L15 6.2L16.6 3.4L18 6.2L19.6 3.8L21 6.6Z" }, { s: "#4a8a9a", w: 0.35, d: "M13 9Q14 8 15 9Q16 8 17 9Q18 8 19 9Q20 8 21 9Q22 8 23 9M14 11.4Q15 10.4 16 11.4Q17 10.4 18 11.4Q19 10.4 20 11.4Q21 10.4 22 11.4" }],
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
[["Ember spirit", "#e0502a", "ember", "#ff9a40", ["breathes fire"]], ["Tide spirit", "#3a8ab0", "bubble", "#80d0f0", ["blows bubbles"]], ["Gale spirit", "#d8e4ec", "leaf", "#e8f4ff", ["floats off"]],
 ["Thunder spirit", "#4a5068", "bolt", "#f2d040", ["calls lightning"]], ["Frost spirit", "#e0f0fa", "snow", "#d0e8ff", ["snow flurry"]], ["Bloom spirit", "#f0b0c8", "petal", "#ffd0e0", ["petal shower"]],
 ["Sun spirit", "#f2c040", "sparkle", "#ffe080", ["shines"]], ["Moon spirit", "#c8ccdc", "star", "#e8ecff", ["wish star"]], ["Star spirit", "#2a2a5a", "star", "#a0b8ff", ["wish star", "floats off"]]
].forEach(([n, c, s, g, m]) => add("legendary", n, { fur: c, stripes: false, body: [{ f: lighter(c, 0.4), o: 0.6, d: ell(14, 8, 2, 1) + ell(20, 7.6, 2.4, 1.1) }], head: [{ f: g, d: SIGIL }],
    tail: { tip: lighter(c, 0.5) }, fx: { alpha: 0.88, float: s === "leaf" || n === "Star spirit", glow: g, spark: s }, moves: m }, 10, ["spirit"]));
add("legendary", "Stone guardian", { fur: "#8a8480", ear: "fox", stripes: false, body: [{ s: "#80e0f0", w: 0.4, d: "M13 8L14 10L13 12M17 7.6H19M18 7.6V10.4M22 8.4L23.4 10L22 11.6" }], head: [{ f: "#80e0f0", d: SIGIL }], eye: "#80e0f0",
    fx: { glow: "#80e0f0" }, moves: ["roar"] }, 10, ["spirit"]);
[["Hourglass", { fur: "#e8d8b0", shade: "#b8a070", stripes: false, body: [{ f: "#60ffffff", s: "#a07818", w: 0.35, d: "M15 6.4H21L18.6 9.6L21 12.8H15L17.4 9.6Z" }, { f: "#d8a040", d: "M16 12.6H20L18 10.6Z" }], fx: { glow: "#f2d27a", spark: "sparkle" }, moves: ["opens a portal"] }],
 ["Diamond", { fur: "#f4fbff", shade: "#c8e4f4", inner: "#ffffff", eye: "#4a7a9a", stripes: false, body: [{ s: "#a8d8f0", w: 0.3, d: "M11 7L14 11L18 6.6L21 11.6L24 8M14 11L16 15M21 11.6L20 15.4" }], fx: { alpha: 0.8, glow: "#ffffff", spark: "sparkle" }, moves: ["shines"] }],
 ["Aurora", { fur: "#2a4a5a", stripes: false, body: [{ f: "#80f0d0", o: 0.5, d: "M11 8Q16 5 20 8Q24 11 27 9V11Q23 13 19 10Q15 7 11 10Z" }], fx: { hue: true, glow: "#80f0d0", spark: "sparkle" }, moves: ["wish star"] }],
 ["Everflame", { fur: "#c83a1a", shade: "#8a2010", inner: "#f8c040", iris: "#f8c040", stripes: false, tail: { w: 3, tip: "#f8c040" }, back: [{ f: "#f08a2a", d: FEATHER }], fx: { spark: "ember", glow: "#ff8a30" }, moves: ["rises from the ashes", "breathes fire"] }],
 ["Constellation", { fur: "#141a3a", shade: "#0a0e24", inner: "#3a4a8a", eye: "#e8ecff", stripes: false, body: [{ s: "#a0b8ff", w: 0.2, d: "M12 8L15.4 7L18 9.6L21 8L23.6 11.4" }, { f: "#ffffff", d: ell(12, 8, 0.35, 0.35) + ell(15.4, 7, 0.3, 0.3) + ell(18, 9.6, 0.4, 0.4) + ell(21, 8, 0.3, 0.3) + ell(23.6, 11.4, 0.35, 0.35) }],
    fx: { glow: "#a0b8ff", spark: "star", float: true }, moves: ["wish star", "floats off"] }, 1]
].forEach(([n, s, w]) => add("mythic", n, s, w, ["eternal"]));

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
        roles: [["witch", "witch"], ["horns", "imp"], ["batwings", "bat"], ["cape", "vampire"], ["fangs", "ghoul"]],
        legends: [["Jack-o'-lantern", merge({ fur: "#e07b28" }, merge(gear.pumpkin(), { fx: { glow: "#ff9a40", spark: "ember" }, moves: ["leaf fall", "boo"] }))],
            ["Mummy", { fur: "#e8e0cc", stripes: false, eye: "#7ad04a", body: [{ s: "#c8bca4", w: 0.6, d: "M11 6.6L16 10M14 6L20 11M18 6.2L24 11M22 7.4L26 10.4" }], head: [{ s: "#c8bca4", w: 0.5, d: "M1.6 4.6L11.4 3.6M1.4 8.4L11.6 7.6M2 10.6L10.8 9.8" }], fx: { spark: "dust" }, moves: ["boo"] }],
            ["Frankencat", { fur: "#7a9a5a", stripes: false, top: [{ f: "#2a2420", d: "M1.8 4.2V2H11.2V4.2Z" }, { f: "#9a9590", d: "M-0.4 7.4H1.4V8.6H-0.4ZM11.6 7.4H13.4V8.6H11.6Z" }], head: [{ s: "#2a2420", w: 0.3, d: "M3 5.2H6M3.6 4.8V5.6M4.6 4.8V5.6M5.6 4.8V5.6" }], fx: { spark: "bolt" }, moves: ["calls lightning", "reboot"] }],
            ["Count Purrcula", merge({ fur: "#2a2228", iris: "#d64541" }, merge(gear.cape("#8a1a2a"), merge(gear.fangs(), { fx: { glow: "#8a1a2a" }, moves: ["vanishes in smoke", "takes flight"] })))],
            ["Skeleton", { fur: "#1e1c20", stripes: false, body: [{ s: "#ece6da", w: 0.7, d: "M12 7V14M15.5 6.6V14M19 6.8V14M22.5 7.4V13.6M11 10.4H24" }], head: [{ f: "#ece6da", d: ell(4.3, 6.6, 1.6, 1.5) + ell(8.1, 6.6, 1.6, 1.5) }], eye: "#1e1c20", moves: ["boo"] }],
            ["Hex witch", merge({ fur: "#3a2a4a" }, merge(gear.witch("#7ad04a"), { fx: { glow: "#7ad04a", spark: "star" }, moves: ["casts a spell"] }))]],
        mythics: [["Banshee", { fur: "#dfe4ee", shade: "#b8c0d0", stripes: false, eye: "#3a3a5a", behind: [{ f: "#c8ccd8", d: "M8 2Q13 1 13.6 6Q14 11 12 14Q12 9 10 6Z" }], fx: { alpha: 0.55, float: true, glow: "#a0b0ff", spark: "dust" }, moves: ["boo", "fades through the bar"] }],
            ["Will-o'-wisp", { fur: "#2a3a3a", stripes: false, eye: "#7ad0ff", fx: { alpha: 0.8, float: true, glow: "#7ad0ff", spark: "foxfire" }, moves: ["foxfire", "floats off"] }]] },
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
        roles: [["hearthead", "sweetheart"], ["cupidwings", "cupid"], ["rose", "romantic"], ["heartglasses", "lovebird"], ["ribbon", "valentine"]],
        legends: [["Cupid", merge({ fur: "#f6efe4" }, merge(gear.cupidwings(W), merge(gear.hearthead("#d64560"), { fx: { float: true, spark: "heart" }, moves: ["floats off", "takes flight"] })))],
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
            ["Disco ball", { fur: "#c8ccd4", shade: "#8a9098", stripes: false, body: [{ s: "#ffffff", w: 0.3, d: "M10 8H26M10 10.4H26M10 12.8H26M13 6.6V15M16 6.2V15M19 6.2V15M22 6.8V15" }], fx: { spark: "sparkle" }, moves: ["drops a beat"] }],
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
            ["Kite flyer", merge({ fur: "#c08550" }, merge(gear.headband("#b8282a"), { body: [{ s: "#f2efe8", w: 0.25, d: "M10 8Q8 4 9 0" }], moves: ["wish star"] }))],
            ["Dumpling chef", merge({ fur: "#f2efe8" }, merge(gear.toque(), merge(gear.apron("#b8282a"), { fx: { spark: "steam" }, moves: ["pounds mochi"] })))],
            ["Plum poet", merge({ fur: "#7f8a99" }, merge(gear.mandarin("#2a2628"), merge(gear.blossom("#e8b8c8"), { fx: { spark: "petal" }, moves: ["paints"] })))],
            ["Drum master", merge({ fur: "#a07448" }, merge(gear.headband("#b8282a"), { body: [{ f: "#b8282a", d: ell(18, 10, 2.6, 2) }, { s: "#e8b830", w: 0.4, d: "M15.4 10H20.6" }], fx: { spark: "note" }, moves: ["drops a beat"] }))]],
        mythics: [["Golden dragon", { fur: "#e8b830", shade: "#b8861c", inner: "#fff2b0", iris: "#b8282a", tail: { ring: "#b8861c" },
                back: [{ f: "#d8a020", d: WING }, { s: "#8a6010", w: 0.4, d: "M16.6 7L19.6 1.6M17.4 7.4L21.2 3.2M18.4 7.6L22.4 4.9" }], body: [{ f: "#b8282a", d: "M12 6.4L13 4.8L14 6.2L15 4.6L16 6L17 4.6L18 6.2L19 5L20 6.6Z" }],
                top: [{ f: "#f2efe8", d: "M3.4 3.6L2.4 0.2L4.6 2.8ZM9.2 2.8L11 -0.4L10.8 3.2Z" }], fx: { glow: "#ffd060" }, moves: ["breathes fire", "takes flight"] }],
            ["Koi spirit", { fur: "#f2efe8", ear: "gills", earC: "#e8802a", stripes: false, tail: { c: "#e8802a", w: 3.4 }, body: [{ f: "#e8802a", d: ell(14, 8, 2, 1.4) + ell(21, 10, 2.4, 1.6) }], head: [{ f: "#e8802a", d: ell(7, 3.6, 2, 1.4) }],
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
            ["Pixie", merge({ fur: "#c8e0b0", stripes: false, ear: "fox" }, merge(gear.cupidwings("#e0f8d0"), { fx: { float: true, glow: "#e0ffd0", spark: "sparkle" }, moves: ["takes flight", "casts a spell"] }))]] },
    { id: "birthday", name: "Birthday", c: "#e88aa4", at: null, from: -3, to: 3, charm: "heart", spark: "star", move: "wish star",
        pal: [["Frosting", "#f8e8f0", "#e88aa4"], ["Sprinkles", "#f2efe8", "#4b84b6"], ["Buttercream", "#f2e0b0", "#e88aa4"], ["Chocolate cake", "#5a3424", "#f2efe8"], ["Balloon", "#d64545", "#f2efe8"], ["Lemon drizzle", "#f2d870", "#f2efe8"],
            ["Red velvet", "#9a2a30", "#f2efe8"], ["Funfetti", "#f6f0e4", "#b070ff"], ["Candle glow", "#e8c070", "#e8602a"]],
        roles: [["partyhat", "partygoer"], ["candle", "wishmaker"], ["bigbow", "gift"], ["confetti", "funster"], ["papercrown", "royal"]],
        legends: [["Birthday cake", merge({ fur: "#f8e8f0", stripes: false }, merge(gear.candle("#4b84b6"), { body: [{ f: "#e88aa4", d: "M10 9.6H26V11H10Z" }, { f: "#5a3424", d: "M10 12.4H26V13.6H10Z" }], moves: ["wish star"] }))],
            ["Piñata", { fur: "#e88aa4", stripes: false, body: [{ s: "#f2c14e", w: 0.8, d: "M10 8H26" }, { s: "#4b84b6", w: 0.8, d: "M10 10.4H26" }, { s: "#6a9a4a", w: 0.8, d: "M10 12.8H26" }], moves: ["juggles a pebble"] }],
            ["Balloon artist", merge({ fur: "#7f8a99" }, { behind: [{ s: "#f2efe8", w: 0.2, d: "M10 4L12 -0.6" }], top: [{ f: "#d64545", d: ell(12.2, -1, 1.2, 1.4) }], moves: ["floats off"] })],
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
        add("epic", cap1(r) + " " + n, merge(mk(), merge(gearOf(g, a), { fx: { spark: h.spark }, moves: [h.move] })));
    }
    block(h.id, [h.id, "legend"]);
    h.legends.forEach(([n, s]) => add("legendary", n, s));
    h.mythics.forEach(([n, s]) => add("mythic", n, s));
});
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

// ---- sets: small groups of skins by tin, tag and tier; each brings a little trick the cat can do ----
// reward: { m: a move of CatMoves.extra } or { t: rise | rain | toss | orbit | pop, p: a prop }
const sets = [];
function set(pool, name, tags, reward, tier) {
    const id = pool + "-" + slug(name);
    const skins = list.filter(s => s.pool === pool && tags.every(t => s.tags.includes(t)) && (!tier || s.tier === tier)).map(s => s.id);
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
set("main", "Mythics", [], { m: "rainbow sneeze" }, "mythic");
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
    const shade = s.shade ?? (dk ? lighter(fur, 0.14) : darker(fur, 0.3));
    const inner = s.inner ?? (dk ? mix(fur, "#c89890", 0.5) : L > 0.82 ? "#f2c6c0" : lighter(fur, 0.48));
    const dark = s.dark ?? "#3a271a";
    const e = ears[s.ear ?? "cat"];
    const t = s.tail ?? {};
    const lk = {
        id: s.id, name: s.name, tier: s.tier, pool: s.pool, shiny: false,
        fur, shade, inner, dark,
        eye: s.eye ?? (dk ? "#e8c860" : dark),
        nose: s.nose ?? (dk ? "#6a5450" : dark),
        iris: s.iris ?? "#d9a63a",
        paw: s.paw ?? inner,
        sock: s.sock ?? "transparent",
        legs: s.legs ?? [shade, fur],
        ear: { L: e.L, Li: e.Li, R: e.R ?? mx(e.L), Ri: e.Ri ?? mx(e.Li), x: e.x ?? "M0 0", c: s.earC ?? fur, inC: s.earIn ?? inner },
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
    if (!shiny)
        return lk;
    const turn = 140 + hash(s.id) % 80, k = c => shine(c, turn);
    const marks = m => m.map(o => Object.assign({}, o, o.f ? { f: k(o.f) } : {}, o.s ? { s: k(o.s) } : {}));
    return Object.assign(lk, {
        shiny: true, fur: k(fur), shade: k(shade), inner: k(inner), paw: k(lk.paw), sock: k(lk.sock), legs: lk.legs.map(k),
        ear: Object.assign(lk.ear, { c: k(lk.ear.c), inC: k(lk.ear.inC) }),
        tail: Object.assign(lk.tail, { c: k(lk.tail.c), tip: k(lk.tail.tip), ring: k(lk.tail.ring) }),
        marks: { back: marks(lk.marks.back), body: marks(lk.marks.body), behind: marks(lk.marks.behind), head: marks(lk.marks.head), top: marks(lk.marks.top) },
        fx: Object.assign(lk.fx, { spark: lk.fx.spark || "sparkle", glow: lk.fx.glow && k(lk.fx.glow) })
    });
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

// ---- secrets: twelve skins no tin drops; each turns up the first time its club stat (Club.qml) reaches n ----
block("secret", ["secret"]);
const secretPool = { id: "secret", name: "Secret", c: "#6a5a8a" };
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
    ["Lucky", "pity", 1, "Forty tins and nothing to show.", merge({ fur: "#f6efe4", inner: "#f8c8c0", stripes: false, head: [{ f: "#e8a040", d: ell(4.2, 3.6, 1.2, 1) }],
        body: [{ f: "#2a2420", d: ell(20, 9, 2, 1.6) }] }, merge(gear.bell("#c0392b"), { fx: { spark: "sparkle" } }))],
    ["Dawn", "early", 1, "Before the first customer.", { fur: "#f0b890", shade: "#d88a70", inner: "#f8d8c8", fx: { glow: "#ffd0a0", spark: "petal" } }],
    ["Owl", "night", 1, "A tin while the city sleeps.", { fur: "#8a6a4a", shade: "#5a4430", inner: "#c8a880",
        head: [{ s: "#e8d8b0", w: 0.5, d: ell(4.3, 6.6, 1.6, 1.5) + ell(8.1, 6.6, 1.6, 1.5) }], fx: { spark: "star" } }],
    ["Roasted bean", "earned", 5000, "Five thousand beans through the till.", { fur: "#4a2e1c", shade: "#2e1c10", inner: "#7a5038", eye: "#e8c860", stripes: false,
        body: [{ s: "#2e1c10", w: 0.8, d: "M11 8Q16 11 14 13Q19 9 25 11" }], fx: { glow: "#d8a030", spark: "sparkle" } }],
    ["Dandy", "accs", 15, "Something for every slot, and then some.", merge({ fur: "#b8a8d0" }, merge(gear.beret("#8a4a8a"), gear.glasses()))],
    ["Archivist", "count", 500, "Five hundred on the shelves.", merge({ fur: "#c8b088", shade: "#a08860" }, merge(gear.glasses(), { fx: { spark: "note" } }))]
].map(([name, key, n, riddle, spec]) => {
    add("legendary", name, spec);
    return { id: list[list.length - 1].id, key, n, riddle };
});
const secretOf = {};
secrets.forEach(x => secretOf[x.id] = x);
block("main", []);

// ---- accessories: worn on top of any skin, one each on the head, face and neck; bought once with beans,
// every colour in gearColours included ----
const accessories = [
    ["beanie", "Beanie", "head", 300], ["beret", "Beret", "head", 300], ["partyhat", "Party hat", "head", 250], ["flowers", "Flower crown", "head", 400],
    ["headphones", "Headphones", "head", 500], ["toque", "Chef's hat", "head", 600], ["santa", "Santa hat", "head", 600], ["witch", "Witch hat", "head", 600],
    ["crown", "Crown", "head", 1500], ["glasses", "Round glasses", "face", 300], ["shades", "Sunglasses", "face", 400],
    ["scarf", "Scarf", "neck", 300], ["bowtie", "Bow tie", "neck", 250], ["bandana", "Bandana", "neck", 250], ["bell", "Bell", "neck", 200]
].map(([id, name, slot, price]) => ({ id, name, slot, price, coloured: gear[id].length > 0 }));
const accById = {};
accessories.forEach(x => accById[x.id] = x);
const slots = [{ id: "head", name: "Head" }, { id: "face", name: "Face" }, { id: "neck", name: "Neck" }];
// a look with its accessories on ({ head: { id, c }, ... }); neck first, so a hat sits over the glasses
function dress(lk, wearing) {
    const on = ["neck", "face", "head"].map(k => wearing && wearing[k]).filter(w => w && accById[w.id]);
    if (!on.length)
        return lk;
    const g = on.map(w => gear[w.id](w.c || gearColours[0])).reduce(merge, {});
    return Object.assign({}, lk, { marks: Object.assign({}, lk.marks, { body: lk.marks.body.concat(g.body), top: lk.marks.top.concat(g.top) }) });
}

// ---- the draw: every tin draws from its own pool, by tier ----
const tins = [{ id: "main", name: "Café tin", c: "#c08550" }, { id: "streak", name: "Streak tin", c: "#4b84b6" }].concat(holidays.map(h => ({ id: h.id, name: h.name + " tin", c: h.c })));
const pools = {};
for (const tn of tins) {
    pools[tn.id] = {};
    for (const t of tiers) {
        const p = list.filter(s => s.pool === tn.id && s.tier === t.id);
        pools[tn.id][t.id] = { skins: p, total: p.reduce((a, s) => a + s.w, 0) };
    }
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
    return "1 in " + String(Math.round(1 / chance(id, wish))).replace(/\B(?=(\d{3})+(?!\d))/g, ","); // QML's toLocaleString leaves out the commas
}
// one tin of a pool: the 40th since the last Epic or better is one; wished skins weigh WISHED times as much
function roll(pool, rand, since, wish) {
    rand = rand ?? Math.random;
    const ts = (since ?? 0) >= PITY - 1 ? tiers.filter(t => t.rank >= 3) : tiers;
    let x = rand() * ts.reduce((a, t) => a + t.p, 0), tier = ts[ts.length - 1];
    for (const t of ts)
        if ((x -= t.p) < 0) {
            tier = t;
            break;
        }
    const p = pools[pool][tier.id].skins;
    let y = rand() * p.reduce((a, s) => a + weight(s, wish), 0);
    for (const s of p)
        if ((y -= weight(s, wish)) < 0)
            return s.id;
    return p[p.length - 1].id;
}

// ---- trade-in: TRADE spare copies of one tier for a café-tin skin of the tier above ----
const TRADE = 5;
const ROAST = 10; // plain copies the roastery turns into one shiny
// the roastery: ROAST plain copies over the one kept become one shiny copy; null with too few plain ones
function roast(owned, shinies, id) {
    if ((owned[id] || 0) - (shinies[id] || 0) <= ROAST)
        return null;
    return { owned: Object.assign({}, owned, { [id]: owned[id] - ROAST + 1 }), shinies: Object.assign({}, shinies, { [id]: (shinies[id] || 0) + 1 }) };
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
// what comes back: a café-tin skin of the tier above, by its weight, one not owned yet if any is left
function tradeFor(tier, owned, rand) {
    const up = tiers[tierOf[tier].rank + 1];
    if (!up)
        return null; // Mythic: nothing above
    const all = pools.main[up.id].skins, fresh = all.filter(s => !owned[s.id]), p = fresh.length ? fresh : all;
    let y = rand() * p.reduce((a, s) => a + s.w, 0);
    for (const s of p)
        if ((y -= s.w) < 0)
            return s.id;
    return p[p.length - 1].id;
}
