.pragma library

// The bean tins, drawn as SVG text for TinIcon.qml and the reveal: pressed metal lit from the upper left, one
// dark line of its own hue round every part, paper or enamel for the motif. Each kind has its own silhouette, so
// it reads without its colour. No clip paths, filters or text: QtSvg does not draw them all.
// A tin comes in three parts on one 120 × 140 board, so the lid can come off: back (the open mouth), body, lid.

const W = 120, H = 140;
const GOLD = "#d9a441", CREAM = "#f6ead2";

function rgb(h) {
    return [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
}
// a towards b by t
function mix(a, b, t) {
    const x = rgb(a), y = rgb(b);
    return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}
const lit = (c, t) => mix(c, "#fff6e4", t); // towards warm light
const deep = (c, t) => mix(c, "#1c0d12", t); // towards warm shadow
const line = c => deep(c, 0.62);

const n2 = v => Math.round(v * 100) / 100;
function grad(id, stops, x1, y1, x2, y2) {
    return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("")}</linearGradient>`;
}
function radial(id, stops, cx, cy, r) {
    return `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}" fx="${cx}" fy="${cy}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("")}</radialGradient>`;
}
// round metal, across x0..x1: a dark edge, the hot streak a quarter in, the turn into shade, a little bounce light
function metal(id, c, x0, x1, k) {
    k = k ?? 1;
    return grad(id, [[0, deep(c, 0.42 * k)], [0.09, deep(c, 0.12 * k)], [0.2, lit(c, 0.34 * k)], [0.27, lit(c, 0.62 * k)], [0.34, lit(c, 0.26 * k)], [0.52, c], [0.78, deep(c, 0.26 * k)], [0.93, deep(c, 0.5 * k)], [1, deep(c, 0.3 * k)]], x0, 0, x1, 0);
}
const P = (d, fill, stroke, w, more) => `<path d="${d}" fill="${fill ?? "none"}"${stroke ? ` stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"` : ""}${more ? " " + more : ""}/>`;
const C = (x, y, r, fill, stroke, w, more) => `<circle cx="${n2(x)}" cy="${n2(y)}" r="${r}" fill="${fill ?? "none"}"${stroke ? ` stroke="${stroke}" stroke-width="${w}"` : ""}${more ? " " + more : ""}/>`;
const E = (x, y, rx, ry, fill, stroke, w, more) => `<ellipse cx="${n2(x)}" cy="${n2(y)}" rx="${rx}" ry="${ry}" fill="${fill ?? "none"}"${stroke ? ` stroke="${stroke}" stroke-width="${w}"` : ""}${more ? " " + more : ""}/>`;
const G = (tf, inner) => `<g transform="${tf}">${inner}</g>`;

// a band round a can centred on x 60: its upper and lower edge follow the front of an ellipse rx × ry
function band(y1, y2, rx, ry) {
    return `M${60 - rx} ${y1}A${rx} ${ry} 0 0 0 ${60 + rx} ${y1}L${60 + rx} ${y2}A${rx} ${ry} 0 0 1 ${60 - rx} ${y2}Z`;
}
function hoop(y, rx, ry) { // the front half of a ring
    return `M${60 - rx} ${y}A${rx} ${ry} 0 0 0 ${60 + rx} ${y}`;
}
// a point on the can's front: a -1..1 of the way round, y from the rim's level
function on(a, y, rx, ry) {
    const t = a * Math.PI / 2;
    return [60 + rx * Math.sin(t), y + ry * Math.cos(t), Math.cos(t)];
}
// a small motif wrapped onto the can: squeezed towards the sides
function wrap(a, y, rx, ry, k, inner) {
    const [x, yy, c] = on(a, y, rx, ry);
    return G(`translate(${n2(x)} ${n2(yy)}) rotate(${n2(-a * 9)}) scale(${n2(k * Math.max(0.3, c))} ${k})`, inner);
}

// ---- the straight can most of them share ----
const RX = 45, RY = 9;
function mouth(c, y, rx, ry) { // the open rim from above, dark inside, lit far wall
    return `<defs>${grad("in", [[0, deep(c, 0.8)], [0.6, deep(c, 0.62)], [1, deep(c, 0.4)]], 60 - rx, 0, 60 + rx, 0)}</defs>`
        + E(60, y, rx + 1.6, ry + 1.4, null, lit(c, 0.55), 1.8) + E(60, y, rx, ry, "url(#in)", line(c), 2.2)
        + P(`M${60 - rx + 3} ${y}A${rx - 3} ${ry - 2} 0 0 1 ${60 + rx - 3} ${y}`, null, lit(c, 0.42), 2, 'opacity="0.85"'); // the lit lip reads on espresso
}
function can(c, y1, y2, trim, rx, ry) { // the wall, its two pressed beads and the foot
    const t = trim ?? c;
    rx = rx ?? RX; ry = ry ?? RY;
    return `<defs>${metal("wall", c, 60 - rx, 60 + rx)}${metal("trim", t, 60 - rx, 60 + rx)}</defs>`
        + P(band(y1, y2, rx, ry), "url(#wall)", line(c), 2.4)
        + P(band(y2 - 6, y2, rx, ry), "url(#trim)", line(t), 1.4)
        + P(hoop(y1 + 1.5, rx - 1, ry), null, lit(t, 0.45), 1.6, 'opacity="0.8"');
}
// a pail: the wall flares from r1 at the mouth to r2 at the foot
const flare = (y, y1, y2, r1, r2) => r1 + (r2 - r1) * (y - y1) / (y2 - y1);
function pail(c, y1, y2, r1, r2, trim) {
    const r = y => n2(flare(y, y1, y2, r1, r2)), wall = (a, b) => `M${n2(60 - r(a))} ${a}A${r(a)} ${RY} 0 0 0 ${n2(60 + r(a))} ${a}L${n2(60 + r(b))} ${b}A${r(b)} ${RY} 0 0 1 ${n2(60 - r(b))} ${b}Z`;
    return `<defs>${metal("wall", c, 60 - r2, 60 + r2)}${metal("trim", trim, 60 - r2, 60 + r2)}</defs>`
        + P(wall(y1, y2), "url(#wall)", line(c), 2.4) + P(wall(y2 - 7, y2), "url(#trim)", line(trim), 1.4) + P(wall(y1, y1 + 5), "url(#trim)", line(trim), 1.4);
}
// the café's own canister: a round belly between a narrow shoulder and foot, so it is not a can; rim at y 42, rx 36
const BELLY = "M24 42A36 8 0 0 0 96 42C110 58 112 104 100 126A40 9 0 0 1 20 126C8 104 10 58 24 42Z";
function bellied(c, paper, ink) {
    return `<defs>${metal("bw", c, 10, 110)}${metal("bf", GOLD, 18, 102)}${radial("ov", [[0, lit(paper, 0.6)], [0.6, paper], [1, deep(paper, 0.16)]], 52, 78, 34)}</defs>`
        + P(BELLY, "url(#bw)", line(c), 2.4)
        + P("M19.300 118A41 9 0 0 0 100.700 118C100.600 121 100.400 123.500 100 126A40 9 0 0 1 20 126C19.600 123.500 19.400 121 19.300 118Z", "url(#bf)", line(GOLD), 1.4)
        + P(hoop(44.5, 35, 8), null, lit(GOLD, 0.2), 2.2) + P(hoop(47, 37.6, 8.4), null, line(GOLD), 1)
        + E(60, 84, 29, 23, "url(#ov)", ink, 1.8) + E(60, 84, 25.5, 19.5, null, ink, 1)
        + P("M21 60C15 76 15 98 21 112", null, "#ffffff", 4.5, 'opacity="0.4"') + P("M101 64C104 78 104 96 100 108", null, "#ffffff", 1.6, 'opacity="0.28"');
}
// its slip lid and a finial for a knob: a turned wooden one for the café, a weather's own for its pool
function belliedLid(c, finial) {
    return cap(c, 32, 13, 40, 8.5) + P("M55 31C56 27 54 25 54 22H66C66 25 64 27 65 31Z", deep(c, 0.45), line(c), 1.8) + finial;
}
function cap(c, y, h, rx, ry) { // a slip lid: skirt, top, and a pressed step
    rx = rx ?? 49; ry = ry ?? 10;
    return `<defs>${metal("skirt", c, 60 - rx, 60 + rx)}${grad("top", [[0, lit(c, 0.55)], [0.45, lit(c, 0.16)], [1, deep(c, 0.22)]], 60 - rx * 0.6, y - ry, 60 + rx * 0.6, y + ry)}</defs>`
        + P(`M${60 - rx} ${y}V${y + h}A${rx} ${ry} 0 0 0 ${60 + rx} ${y + h}V${y}Z`, "url(#skirt)", line(c), 2.4)
        + P(hoop(y + h - 2.6, rx - 1, ry), null, deep(c, 0.45), 1.2, 'opacity="0.7"')
        + E(60, y, rx, ry, "url(#top)", line(c), 2.2)
        + E(60, y - 0.6, rx * 0.8, ry * 0.76, null, deep(c, 0.32), 1.5) + P(`M${60 - rx * 0.8} ${y + 0.6}A${rx * 0.8} ${ry * 0.76} 0 0 0 ${60 + rx * 0.8} ${y + 0.6}`, null, lit(c, 0.6), 1.2, 'opacity="0.8"');
}
// the gloss over a finished wall: a soft streak on the lit side, a thin one by the far edge
function gloss(y1, y2, a) {
    return P(`M${60 - RX * 0.74} ${y1 + RY * 0.67 + 3}L${60 - RX * 0.74} ${y2 + RY * 0.67 - 9}`, null, "#ffffff", 4.5, `opacity="${a ?? 0.38}"`)
        + P(`M${60 + RX * 0.9} ${y1 + RY * 0.43 + 4}L${60 + RX * 0.9} ${y2 + RY * 0.43 - 10}`, null, "#ffffff", 1.6, `opacity="${(a ?? 0.38) * 0.7}"`);
}
function label(paper, y1, y2, edge) { // a paper wrap with a printed hairline inside its edges
    return `<defs>${grad("paper", [[0, deep(paper, 0.34)], [0.14, deep(paper, 0.06)], [0.27, lit(paper, 0.7)], [0.55, paper], [0.86, deep(paper, 0.2)], [1, deep(paper, 0.38)]], 60 - RX, 0, 60 + RX, 0)}</defs>`
        + P(band(y1, y2, RX, RY), "url(#paper)", line(edge), 1.4) + P(hoop(y1 + 3.6, RX - 0.8, RY) + hoop(y2 - 3.6, RX - 0.8, RY), null, edge, 1.3);
}

// ---- motifs ----
const bean = (c, r) => `<g transform="rotate(${r ?? 24})">` + E(0, 0, 10, 14, c, line(c), 2) + P("M1.5 -13C-5 -6 6 4 -1.5 13", null, line(c), 2.4) + P("M-6.5 -6C-7.5 -1 -7 3 -5.5 6", null, lit(c, 0.5), 2) + "</g>";
const leaf = (c, r) => `<g transform="rotate(${r})">` + P("M0 0C7 -4 9 -12 0 -21C-9 -12 -7 -4 0 0Z", c, line(c), 1.5) + P("M0 -2V-16", null, lit(c, 0.35), 1.2) + "</g>";
function star(r, r2, n, rot) {
    let d = "";
    for (let i = 0; i < n * 2; i++) {
        const a = (rot ?? 0) - Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r2 : r;
        d += (i ? "L" : "M") + n2(q * Math.cos(a)) + " " + n2(q * Math.sin(a));
    }
    return d + "Z";
}
function daisy(c, eye, r, n) {
    let s = "";
    n = n ?? 8;
    for (let i = 0; i < n; i++)
        s += `<g transform="rotate(${n2(i * 360 / n)})">` + E(0, -r * 0.62, r * 0.27, r * 0.42, c, line(c), 0.9) + "</g>";
    return s + C(0, 0, n2(r * 0.32), eye, line(eye), 0.9);
}
const flame = "M0 13C-9 13 -12 5 -8 -2C-6 -5 -5 -7 -5 -11C-1 -9 1 -6 1 -3C3 -5 3 -9 1 -16C8 -11 12 -3 11 4C10 10 6 13 0 13Z";
const heart = "M0 12C-14 2 -13 -9 -6 -9.5C-3 -9.8 -1 -8 0 -5.5C1 -8 3 -9.8 6 -9.5C13 -9 14 2 0 12Z";
function bow(c) { // a tied satin bow, its knot at 0,0
    return P("M-2 2C-8 8 -10 12 -15 14L-8 15L-6 19C-3 13 0 8 1 2Z", deep(c, 0.18), line(c), 1.5) + P("M2 2C8 8 10 12 15 14L8 15L6 19C3 13 0 8 -1 2Z", deep(c, 0.3), line(c), 1.5)
        + P("M0 0C-5 -12 -20 -13 -20 -4C-20 4 -7 5 0 0Z", lit(c, 0.15), line(c), 1.7) + P("M0 0C5 -12 20 -13 20 -4C20 4 7 5 0 0Z", c, line(c), 1.7)
        + P("M-4 -1C-9 -5 -14 -6 -16 -4M4 -1C9 -5 14 -6 16 -4", null, deep(c, 0.4), 1.4) + P("M-15 -7.5C-12 -8.5 -9 -7 -7 -5", null, lit(c, 0.75), 1.4)
        + E(0, 0, 4.4, 4.8, lit(c, 0.1), line(c), 1.7);
}

// ---- the ten ----
const tins = {
    // the café's own: a copper canister with a round belly, an oval cream label with a bean between two leaves, a gold foot, a turned wooden knob
    main: {
        c: "#c0794a",
        body: c => bellied(c, CREAM, "#8a4b2a")
            + G("translate(60 86)", G("translate(-9 7)", leaf("#6f8f4a", -64)) + G("translate(9 7)", leaf("#5f8044", 64)) + G("scale(1.25)", bean("#7a4526", 24))),
        lid: c => belliedLid(c, `<defs>${radial("knob", [[0, "#c78d5c"], [0.55, "#8a5230"], [1, "#4a2816"]], 56, 15, 14)}</defs>`
            + E(60, 17, 11, 8.5, "url(#knob)", "#33190d", 2) + P("M53 14C54 11.500 57 10.600 60 10.800", null, "#f3cfa4", 1.9)),
        rim: 42, rx: 36, ry: 8
    },
    // days in a row: a speckled blue enamel pail, flared to its foot, navy lips, a wire bail over it; a flame in a white dial and seven day pips
    streak: {
        c: "#3f7cb4",
        body: c => {
            const r = y => flare(y, 44, 126, 37, 48);
            let s = P("M23 58C16 -22 104 -22 97 58", null, "#1b2c48", 4.6) + P("M23 58C16 -22 104 -22 97 58", null, "#b8c8d6", 2.2) + P("M24 36C24 12 40 1 60 0", null, "#f4f9fc", 1.2, 'opacity="0.8"')
                + pail(c, 44, 126, 37, 48, "#22395c") + E(21.500, 58, 3.6, 4.4, "#5a6f86", "#1b2c48", 1.4) + E(98.500, 58, 3.6, 4.4, "#5a6f86", "#1b2c48", 1.4);
            for (const [a, y, k] of [[-0.82, 56, 1.1], [-0.7, 104, 1.5], [-0.5, 54, 1.3], [-0.55, 113, 1], [-0.2, 112, 1.4], [0.1, 53, 1.2], [0.3, 110, 1.1], [0.52, 57, 1.5], [0.7, 64, 1.1], [0.78, 96, 1.4], [0.6, 114, 1.2], [-0.86, 80, 1.2], [0.86, 80, 1]])
                s += wrap(a, y, r(y) - 2, RY, k, C(0, 0, 1, "#e8f1f8"));
            s += `<defs>${radial("dial", [[0, "#ffffff"], [0.7, "#f3ead9"], [1, "#d9ccb6"]], 52, 76, 34)}${grad("fire", [[0, "#ffd65a"], [0.45, "#f58a2a"], [1, "#d1402a"]], 60, 104, 60, 66)}</defs>`
                + E(60, 86, 24, 24.5, "url(#dial)", line(c), 2.2) + E(60, 86, 20.5, 21, null, "#22395c", 1.3);
            s += G("translate(60 85) scale(1.12)", P(flame, "url(#fire)", "#7a2216", 1.8) + P("M0 11C-4 11 -5.500 7 -3 3.500C-1.500 1.500 0 0 0 -2.500C4 1 6 5 4.500 8.500C3.600 10.200 2 11 0 11Z", "#ffe9a0"));
            for (let i = 0; i < 7; i++)
                s += wrap((i - 3) * 0.19, 114, r(114), RY, 1, C(0, 0, 2.7, i < 5 ? "#ffcf5a" : "#cfe0ee", "#1b2c48", 1.2));
            return s + P("M24 58L18 112", null, "#ffffff", 4.5, 'opacity="0.38"') + P("M93 60L99 108", null, "#ffffff", 1.6, 'opacity="0.26"');
        },
        lid: c => cap(c, 34, 10, 40, 8.4) + P(hoop(44, 39.6, 8.4), null, "#22395c", 3.4) + E(60, 30, 6.4, 3.6, "#22395c", "#13213a", 1.4) + E(60, 27.600, 4.4, 2.6, "#5a7ea4", "#13213a", 1.2),
        rim: 44, rx: 37, ry: 8
    },
    // a pumpkin tin: pressed ribs, a carved grin lit from inside, the cut top with its stalk for a lid
    halloween: {
        c: "#e07b28",
        body: c => {
            const rib = (x0, x1, b, col) => P(`M${x0} 52C${x0 - b} 70 ${x0 - b} 112 ${x0 + (x1 > 60 ? 0 : 6)} 130Q${(x0 + x1) / 2} 139 ${x1 - (x0 < 60 ? 0 : 6)} 130C${x1 + b} 112 ${x1 + b} 70 ${x1} 52Q${(x0 + x1) / 2} 58 ${x0} 52Z`, col, line(c), 2);
            return `<defs>${grad("r1", [[0, deep(c, 0.34)], [0.5, lit(c, 0.2)], [1, deep(c, 0.16)]], 4, 0, 40, 0)}${grad("r2", [[0, deep(c, 0.14)], [0.4, lit(c, 0.48)], [1, deep(c, 0.1)]], 22, 0, 56, 0)}${grad("r3", [[0, deep(c, 0.12)], [0.35, lit(c, 0.26)], [1, deep(c, 0.18)]], 40, 0, 80, 0)}${grad("r4", [[0, deep(c, 0.18)], [0.4, c], [1, deep(c, 0.34)]], 64, 0, 100, 0)}${grad("r5", [[0, deep(c, 0.3)], [0.6, deep(c, 0.36)], [1, deep(c, 0.52)]], 80, 0, 116, 0)}${radial("lit", [[0, "#fff2a6"], [0.55, "#ffc63a"], [1, "#f0801e"]], 60, 96, 38)}</defs>`
                + rib(22, 44, 15, "url(#r1)") + rib(76, 98, 15, "url(#r5)") + rib(33, 56, 9, "url(#r2)") + rib(64, 87, 9, "url(#r4)") + rib(46, 74, 4, "url(#r3)")
                + P("M22 52A38 8 0 0 0 98 52", null, lit(c, 0.5), 1.8, 'opacity="0.75"')
                + P("M30 87L41 69L51 86Q40 90 30 87ZM90 87L79 69L69 86Q80 90 90 87ZM55 95L60 86L65 95Q60 97 55 95Z", "url(#lit)", "#4a1c0c", 2.4)
                + P("M24 99Q31 104 39 104L42 110L48 105Q60 107.500 72 105L78 110L81 104Q89 104 96 99Q93 116 79 121L75 114L69 123Q60 124.500 51 123L45 114L41 121Q27 116 24 99Z", "url(#lit)", "#4a1c0c", 2.4)
                + P("M14 76C11 88 12 100 15 110", null, "#ffffff", 3, 'opacity="0.35"');
        },
        lid: c => `<defs>${metal("sk", c, 18, 102)}${grad("stk", [[0, "#5d6b32"], [0.35, "#a5b263"], [1, "#3f4a22"]], 50, 0, 72, 0)}</defs>`
            + P("M20 48C22 34 42 28 60 28C78 28 98 34 100 48L93 58L85 53L77 61L68 55L60 63L52 55L43 61L35 53L27 58Z", "url(#sk)", line(c), 2.4)
            + P("M60 29C48 30 40 38 37 50M60 29C54 33 52 42 52 53M60 29C66 33 68 42 68 53M60 29C72 30 80 38 83 50", null, deep(c, 0.42), 1.7)
            + P("M27 45C30 38 36 34.500 42 33", null, lit(c, 0.7), 2.4)
            + P("M49 33C54 28 53 20 47 13L58 8C61 16 65 24 73 32C66 36 56 36 49 33Z", "url(#stk)", "#262e12", 2.2) + P("M56 31C57 24 55 17 52 13", null, "#d3dc98", 1.4),
        rim: 51, rx: 38, ry: 8
    },
    // a shortbread drum: red enamel, a snowed-in wood on a night-blue band, gold beads and a tied bow
    christmas: {
        c: "#c0392b",
        body: c => {
            const fir = (h, col) => P(`M0 0H-1.800V-4H-9L-4 -${h * 0.42}H-7L-2.500 -${h * 0.74}H-4.500L0 -${h}L4.500 -${h * 0.74}H2.500L7 -${h * 0.42}H4L9 -4H1.800V0Z`, col, "#0d2a20", 1.5) + P(`M-4.500 -${h * 0.74}L0 -${h}L4.500 -${h * 0.74}Q0 -${h * 0.66} -4.500 -${h * 0.74}ZM-7 -${h * 0.42}L-4.400 -${h * 0.56}Q0 -${h * 0.44} 4.400 -${h * 0.56}L7 -${h * 0.42}Q0 -${h * 0.34} -7 -${h * 0.42}Z`, "#f7fbff");
            let s = can(c, 48, 126, GOLD) + `<defs>${grad("sky", [[0, "#101c38"], [0.27, "#4a6d9e"], [0.6, "#27436f"], [1, "#0f1a33"]], 15, 0, 105, 0)}${grad("snow", [[0, "#a9bcd2"], [0.27, "#ffffff"], [0.6, "#e9f1f8"], [1, "#9db1c8"]], 15, 0, 105, 0)}</defs>`
                + P(band(60, 113, RX, RY), "url(#sky)", line(c), 1.6) + P(hoop(60, RX, RY) + hoop(113, RX, RY), null, GOLD, 2.4);
            for (const [a, y] of [[-0.66, 64], [-0.34, 70], [-0.12, 62], [0.12, 74], [0.34, 63], [0.62, 72], [0.8, 65]])
                s += wrap(a, y, RX, RY, 1, C(0, 0, 1.5, "#f7fbff"));
            s += P("M15 101Q24 95 36 101T62 104T88 98T105 100L105 112A45 9 0 0 1 15 112Z", "url(#snow)", "#4b678c", 1.2);
            return s + wrap(-0.55, 101, RX, RY, 1.05, fir(26, "#2c6e4c")) + wrap(0.5, 100, RX, RY, 1.15, fir(28, "#266042")) + wrap(0, 104, RX, RY, 1.3, fir(34, "#358558")) + gloss(51, 126, 0.36);
        },
        // a high domed lid over a short skirt, gold beads at its foot, a sprig of holly and three berries on the crown
        lid: c => {
            const holly = r => G(`rotate(${r})`, P("M0 0L3 -3.600L5.600 -2.400L8 -5.800L10.200 -3.800L13 -6.200L17 -0.400L13.200 3.400L10.600 2L8.200 4.800L5.600 2.200L3 3.600Z", "#2f7a4c", "#0d2a20", 1.4) + P("M1.400 0L15.600 -0.800", null, "#8cc79a", 1.1));
            return `<defs>${metal("csk", c, 11, 109)}${radial("dome", [[0, lit(c, 0.6)], [0.35, lit(c, 0.12)], [0.75, c], [1, deep(c, 0.32)]], 44, 20, 64)}</defs>`
                + P("M11 40V51A49 10 0 0 0 109 51V40Z", "url(#csk)", line(c), 2.4)
                + P("M11 40C11 22 33 12 60 12C87 12 109 22 109 40A49 10 0 0 1 11 40Z", "url(#dome)", line(c), 2.4)
                + P(hoop(40, 49, 10), null, GOLD, 3) + P(hoop(49.5, 48.6, 10), null, GOLD, 2.4)
                + P("M24 30C28 22 36 17 46 15", null, "#ffffff", 3.4, 'opacity="0.55"')
                + G("translate(60 20)", holly(-158) + holly(-22) + C(-3.400, 1.800, 3.300, "#d2324a", "#5a0f1c", 1.4) + C(3.400, 1.800, 3.300, "#c0283e", "#5a0f1c", 1.4) + C(0, -2.200, 3.300, "#e0384e", "#5a0f1c", 1.4) + C(-1, -3.300, 1, "#ffd9dc"));
        },
        rim: 48, rx: RX, ry: RY
    },
    // a heart-shaped chocolate tin with a lace edge, a gold seam and a key's lock for a clasp
    valentine: {
        c: "#d4405f",
        // its point sits in a gold cup on a flared foot, so it stands instead of balancing on the tip
        body: c => `<defs>${radial("hb", [[0, lit(c, 0.42)], [0.45, c], [1, deep(c, 0.42)]], 40, 66, 74)}${metal("hf", GOLD, 36, 84)}${metal("hc", GOLD, 45, 75)}</defs>`
            + P("M53 122C52 128 44 131 38 134Q60 141 82 134C76 131 68 128 67 122Z", "url(#hf)", line(GOLD), 2) + P("M44 133.500Q60 137.500 76 133.500", null, lit(GOLD, 0.55), 1.2)
            + P("M11 62C14 85 36 107 60 126C84 107 106 85 109 62A49 9 0 0 1 11 62Z", "url(#hb)", line(c), 2.4)
            + P("M19 73C26 90 42 104 60 118C78 104 94 90 101 73", null, "#fff3ee", 5.4, 'stroke-dasharray="0.1 7.6"') + P("M22 73C29 88 44 101 60 113.500C76 101 91 88 98 73", null, "#fff3ee", 1.6)
            + P("M45 113C48 122 53 126 60 126C67 126 72 122 75 113C67 117 53 117 45 113Z", "url(#hc)", line(GOLD), 1.8) + P("M48 116.500Q60 120 72 116.500", null, lit(GOLD, 0.6), 1.2)
            + G("translate(60 95) scale(0.95)", P(heart, "#fff3ee", line(c), 1.8) + G("scale(0.62) translate(0 0.500)", P(heart, lit(c, 0.05))))
            + P("M20 78C24 87 31 96 38 103", null, "#ffffff", 3.2, 'opacity="0.42"'),
        lid: c => `<defs>${radial("ht", [[0, lit(c, 0.66)], [0.3, lit(c, 0.2)], [0.65, c], [1, deep(c, 0.36)]], 34, 30, 62)}${metal("seam", GOLD, 9, 111)}</defs>`
            + P("M9 62C4 36 14 14 36 14C48 14 56 21 60 31C64 21 72 14 84 14C106 14 116 36 111 62A51 9.500 0 0 1 9 62Z", "url(#ht)", line(c), 2.4)
            + P("M60 31C61 42 60 58 60 70", null, deep(c, 0.34), 1.8) + P("M20 34C22 25 29 21 36 21", null, "#ffffff", 4, 'opacity="0.6"') + P("M78 24C81 21.500 86 21 90 22.500", null, "#ffffff", 2.4, 'opacity="0.45"')
            + P("M9 59C10 62 9 64 9.500 67A51 9.500 0 0 0 110.500 67C111 64 110 62 111 59A51 9.500 0 0 1 9 59Z", "url(#seam)", line(GOLD), 1.8)
            + P("M52 64H68V74C68 81 52 81 52 74Z", lit(GOLD, 0.3), line(GOLD), 1.8) + C(60, 70.5, 2.3, line(GOLD)) + P("M60 71V76", null, line(GOLD), 2.2),
        rim: 62, rx: 49, ry: 9
    },
    // a painted egg that opens at the middle, standing in a gold foot
    easter: {
        c: "#8fbfdc",
        body: c => {
            let s = `<defs>${metal("eb", c, 14, 106, 0.8)}${metal("foot", GOLD, 34, 86)}</defs>`
                + P("M42 122C40 128 36 131 34 134Q60 141 86 134C84 131 80 128 78 122Z", "url(#foot)", line(GOLD), 2)
                + P("M15 74C16 104 36 128 60 128C84 128 104 104 105 74A45 9 0 0 1 15 74Z", "url(#eb)", line(c), 2.4)
                + P("M19 93A45 9 0 0 0 101 93L97 104A41 9 0 0 1 23 104Z", "#f7d774", line("#e0b84a"), 1.4);
            for (let i = -3; i <= 3; i++)
                s += wrap(i * 0.25, 91, 43, 9, 1, C(0, 7, 3.2, i % 2 ? "#e8788e" : "#ffffff", "#8a5a30", 1.1));
            s += P("M29 112Q34 121 40 114Q46 125 53 117Q60 127 67 117Q74 125 80 114Q86 121 91 112", null, "#ffffff", 2.8);
            return s + P("M21 86C22 98 28 108 34 114", null, "#ffffff", 3.4, 'opacity="0.42"');
        },
        lid: c => {
            let s = `<defs>${radial("el", [[0, lit(c, 0.78)], [0.35, lit(c, 0.22)], [0.7, c], [1, deep(c, 0.34)]], 42, 34, 62)}${metal("es", GOLD, 13, 107)}</defs>`
                + P("M13 72C15 38 36 8 60 8C84 8 105 38 107 72A47 9.500 0 0 1 13 72Z", "url(#el)", line(c), 2.4)
                + P("M25.500 36Q32 45 39 38Q46 49 53 41Q60 51 67 41Q74 49 81 38Q88 45 94.500 36", null, "#ffffff", 3)
                + P("M36 21Q48 29 60 28Q72 29 84 21", null, "#f7d774", 4.6);
            s += G("translate(60 60) scale(1.050)", daisy("#ffffff", "#f3b63a", 13)) + G("translate(32 58) rotate(10) scale(0.85 0.92)", daisy("#f8c3cf", "#f3b63a", 11)) + G("translate(88 58) rotate(-10) scale(0.85 0.92)", daisy("#f8c3cf", "#f3b63a", 11));
            return s + P("M29 33C34 24 40 18 47 15", null, "#ffffff", 3.6, 'opacity="0.7"') + P("M13 69V75A47 9.500 0 0 0 107 75V69A47 9.500 0 0 1 13 69Z", "url(#es)", line(GOLD), 1.8);
        },
        rim: 74, rx: 45, ry: 9
    },
    // midnight blue and gold: a clock at five to twelve, stars round it, a wired cork on the lid
    newyear: {
        c: "#2c3563",
        body: c => {
            let s = can(c, 34, 126, GOLD, 34, 7) + P(hoop(42, 34, 7), null, GOLD, 2.4);
            for (const [a, y, r] of [[-0.74, 52, 0.42], [-0.6, 118, 0.5], [0.66, 50, 0.55], [0.8, 112, 0.42], [-0.86, 88, 0.3], [0.86, 84, 0.3], [-0.3, 52, 0.3], [0.3, 120, 0.34]])
                s += wrap(a, y, 34, 7, r, P(star(11, 3.4, 4), "#ffe08a"));
            s += `<defs>${radial("cl", [[0, "#fffdf4"], [0.7, "#f6ead2"], [1, "#dcc79c"]], 53, 80, 34)}${grad("ring", [[0, "#fff0bd"], [0.4, GOLD], [1, "#7a5418"]], 40, 64, 82, 116)}</defs>`
                + C(60, 86, 26, "url(#ring)", line(GOLD), 2.2) + C(60, 86, 21.500, "url(#cl)", line(GOLD), 1.5);
            for (let i = 0; i < 12; i++) {
                const a = i * Math.PI / 6, q = i % 3 ? 17.200 : 14.800;
                s += P(`M${n2(60 + q * Math.sin(a))} ${n2(86 - q * Math.cos(a))}L${n2(60 + 19.200 * Math.sin(a))} ${n2(86 - 19.200 * Math.cos(a))}`, null, "#3a2b1e", i % 3 ? 1.5 : 2.8);
            }
            return s + P("M60 86L59.300 75", null, "#241a3a", 4) + P("M60 86L52 72", null, "#241a3a", 2.8) + C(60, 86, 3, "#c0392b", "#3a1016", 1.2)
                + P("M43 78C45 72.500 48.500 69 53 67.500", null, "#ffffff", 2.2, 'opacity="0.8"') + P("M35 44L35 116", null, "#ffffff", 4, 'opacity="0.3"') + P("M90.500 46L90.500 114", null, "#ffffff", 1.4, 'opacity="0.22"');
        },
        // a tall slim canister like a bottle's case, the wired cork standing on its shallow lid
        lid: c => cap(c, 26, 10, 37, 7.4) + P(hoop(36, 36.6, 7.4), null, GOLD, 3)
            + G("translate(0 -8)", `<defs>${grad("cork", [[0, "#8a5a30"], [0.3, "#f0cc94"], [0.6, "#d3a468"], [1, "#80522c"]], 46, 0, 74, 0)}</defs>`
            + P("M52 34C52 26 49 22 48 17C46 6 74 6 72 17C71 22 68 26 68 34Q60 37 52 34Z", "url(#cork)", "#4a2c14", 2)
            + C(55, 13.5, 1.1, "#80522c") + C(63, 16.5, 1.2, "#80522c") + C(66, 11.5, 0.9, "#80522c") + C(58, 21, 0.9, "#80522c")
            + P("M50 25Q60 29 70 25M49 18L52 26M71 18L68 26M60 9V27.500M49 18Q54 11 60 9Q66 11 71 18", null, "#6b5020", 3) + P("M50 25Q60 29 70 25M49 18L52 26M71 18L68 26M60 9V27.500M49 18Q54 11 60 9Q66 11 71 18", null, "#ffe08a", 1.4)),
        rim: 34, rx: 34, ry: 7
    },
    // a paper lantern in red tin: bowed ribs, gold collars, a cash coin, tassels from the lid
    lunar: {
        c: "#c8282c",
        body: c => `<defs>${metal("lb", c, 10, 110)}${metal("col", GOLD, 30, 90)}${grad("coin", [[0, "#fff0bd"], [0.45, GOLD], [1, "#8a5c1a"]], 44, 72, 78, 108)}</defs>`
            + P("M34 122V130A26 6 0 0 0 86 130V122Z", "url(#col)", line(GOLD), 2)
            + P("M29 48C2 66 2 106 31 124A29 6 0 0 0 89 124C118 106 118 66 91 48A31 7 0 0 1 29 48Z", "url(#lb)", line(c), 2.4)
            + P("M37 51.500C17 70 17 106 38 128M47 54C36 72 36 108 48 129.500M73 54C84 72 84 108 72 129.500M83 51.500C103 70 103 106 82 128", null, deep(c, 0.5), 1.8)
            + P("M38.600 52.500C19 71 19 105 39.600 128M48.600 54.600C38 72 38 108 49.600 129.500", null, lit(c, 0.5), 1.2, 'opacity="0.8"')
            + C(60, 90, 19, "url(#coin)", line(GOLD), 2.2) + C(60, 90, 15.4, null, "#8a5c1a", 1.4) + P("M54.500 84.500H65.500V95.500H54.500Z", deep(c, 0.45), line(GOLD), 1.8)
            + P("M60 77.500V80.500M60 99.500V102.500M47.500 90H50.500M69.500 90H72.500", null, "#8a5c1a", 2.6) + P("M46 82C48 78 51 75.500 55 74.300", null, "#ffffff", 2, 'opacity="0.8"')
            + P("M18 76C15 86 17 99 23 108", null, "#ffffff", 3.2, 'opacity="0.36"'),
        lid: c => {
            const tassel = (x, s) => G(`translate(${x} 53)`, P("M0 -6V4", null, "#7a1a1a", 2) + C(0, 5.5, 3.2, lit(c, 0.12), line(c), 1.4) + P("M-3.200 9H3.200L4.600 26Q0 28.500 -4.600 26Z", GOLD, line(GOLD), 1.5) + P("M-1.400 11L-2 25M1.400 11L2 25", null, deep(GOLD, 0.42), 1));
            return P("M50 27C46 6 74 6 70 27", null, line(GOLD), 6) + P("M50 27C46 6 74 6 70 27", null, GOLD, 3) + P("M50.600 20C51.600 14 56 11.800 60 11.800", null, "#fff0bd", 1.4)
                + tassel(22) + tassel(98) + `<defs>${metal("lc", GOLD, 24, 96)}${metal("lr", c, 40, 80)}</defs>`
                + P("M42 25V33H78V25A18 4 0 0 0 42 25Z", "url(#lr)", line(c), 2) + P("M18 40C28 40 36 36 41 31Q60 37 79 31C84 36 92 40 102 40L98 49A38 8 0 0 1 22 49Z", "url(#lc)", line(GOLD), 2.2)
                + P("M29 46Q60 58 91 46", null, deep(GOLD, 0.4), 1.5) + P("M30 41.500C36 40.500 40 38 43 35.500", null, "#fff6da", 1.8);
        },
        rim: 48, rx: 31, ry: 7
    },
    // meadow green: the maypole with its two rings under a low sun, a wreath of field flowers round the lid
    midsummer: {
        c: "#5f9448",
        body: c => {
            let s = can(c, 44, 126, "#e8c95a") + label("#fdf0c4", 58, 114, "#5a8240") + `<defs>${radial("sun", [[0, "#fff7c8"], [0.5, "#ffd45a"], [1, "#f0a63a"]], 55, 80, 20)}${grad("mead", [[0, "#2e5a2c"], [0.27, "#8fc05c"], [0.6, "#5f9a44"], [1, "#2c5528"]], 15, 0, 105, 0)}</defs>`;
            // the longest day: a big sun, long and short rays, standing over the meadow with field flowers in the grass
            for (let i = 0; i < 12; i++) {
                const a = i * Math.PI / 6 + Math.PI / 12, q = i % 2 ? 22 : 26;
                const d = `M${n2(60 + 17.500 * Math.sin(a))} ${n2(85 - 17.500 * Math.cos(a))}L${n2(60 + q * Math.sin(a))} ${n2(85 - q * Math.cos(a))}`;
                s += P(d, null, "#a8661c", 5) + P(d, null, "#f6b23a", 2.8);
            }
            s += C(60, 85, 15, "url(#sun)", "#a8661c", 1.8) + P("M51 78C53 74 56.500 72 60.500 71.600", null, "#ffffff", 2.2, 'opacity="0.75"')
                + P("M15.500 102Q34 98 60 104Q86 98 104.500 102L104.500 111A45 9 0 0 1 15.500 111Z", "url(#mead)", "#23431f", 1.6);
            for (const [x, y, k] of [[30, 106, 0], [46, 109, 1], [74, 109, 2], [90, 106, 0]])
                s += G(`translate(${x} ${y})`, daisy(["#ffffff", "#ee5f80", "#5b86de"][k], "#f3b63a", 4.2, 7));
            return s + gloss(47, 126, 0.36);
        },
        lid: c => {
            let s = cap(c, 34, 13);
            const leafy = [], fl = [];
            for (let i = 0; i < 18; i++) {
                const a = i * Math.PI / 9, x = 60 + 38 * Math.cos(a), y = 29 + 8.5 * Math.sin(a);
                leafy.push([y, G(`translate(${n2(x)} ${n2(y)}) scale(0.62)`, leaf(i % 2 ? "#4f8a3c" : "#7fb552", i * 47 % 360))]);
            }
            const kinds = [["#ffffff", "#f3b63a"], ["#5b86de", "#23335e"], ["#ffffff", "#f3b63a"], ["#ee5f80", "#ffe08a"], ["#ffd45a", "#a8661c"]];
            for (let i = 0; i < 10; i++) {
                const a = i * Math.PI / 5 + 0.3, y = 28 + 8.5 * Math.sin(a);
                fl.push([y + 1, G(`translate(${n2(60 + 38 * Math.cos(a))} ${n2(y)}) scale(1 0.86)`, daisy(kinds[i % 5][0], kinds[i % 5][1], 6.6 + 1.6 * Math.sin(a), 7))]);
            }
            return s + leafy.sort((p, q) => p[0] - q[0]).map(x => x[1]).join("") + fl.sort((p, q) => p[0] - q[0]).map(x => x[1]).join("");
        },
        rim: 44, rx: RX, ry: RY
    },
    // a birthday cake: sponge and cream below, pink icing running down the sides, one lit candle to lift it by
    birthday: {
        c: "#ef8fae",
        body: c => {
            let s = can("#f3d9b0", 50, 126, "#8fd0d8") + `<defs>${metal("cream", "#fff6ea", 15, 105, 0.7)}${metal("jam", "#c23a56", 15, 105)}</defs>`
                + P(band(92, 101, RX, RY), "url(#cream)", line("#d9b98a"), 1.4) + P(band(95, 98, RX, RY), "url(#jam)");
            const dots = [["#e8577a", -0.7, 79], ["#4ba3b8", -0.42, 84], ["#f3b63a", -0.05, 82], ["#7a62c0", 0.3, 85], ["#e8577a", 0.62, 80], ["#4ba3b8", -0.6, 106], ["#f3b63a", -0.25, 109], ["#e8577a", 0.12, 107], ["#4ba3b8", 0.46, 109], ["#7a62c0", 0.74, 105]];
            for (const [col, a, y] of dots)
                s += wrap(a, y, RX, RY, 1, G(`rotate(${n2(y * 37 % 180)})`, P("M-2.600 0H2.600", null, line(col), 4.4) + P("M-2.600 0H2.600", null, col, 2.8)));
            return s + gloss(66, 126, 0.4);
        },
        lid: c => `<defs>${metal("ice", c, 10, 110, 0.85)}${grad("it", [[0, lit(c, 0.7)], [0.5, lit(c, 0.25)], [1, deep(c, 0.12)]], 30, 26, 90, 48)}${grad("wax", [[0, "#7fb9c4"], [0.35, "#ffffff"], [1, "#8fc4ce"]], 55, 0, 65, 0)}${radial("fl", [[0, "#fffbe0"], [0.5, "#ffd45a"], [1, "#f0801e"]], 60, 10, 8)}</defs>`
            + P("M11 40V58C11 65 20 67 21 60C22 56 27 57 28 62C28 72 39 76 40 66C41 61 47 62 48 67C48 82 62 84 63 70C64 64 69 64 70 68C71 78 82 78 83 66C84 60 89 59 90 63C91 70 101 69 102 60C103 57 109 58 109 52V40Z", "url(#ice)", line(c), 2.4)
            + E(60, 40, 49, 10.5, "url(#it)", line(c), 2.2)
            + [[24, 41], [38, 46.5], [82, 46.5], [96, 41], [80, 33.5], [40, 33.5]].map(([x, y]) => C(x, y - 2, 4.6, "#d2324a", "#5a0f1c", 1.6) + C(x - 1.5, y - 3.6, 1.2, "#ffd9dc")).join("")
            + P("M55 19V41Q60 43.500 65 41V19Q60 21.500 55 19Z", "url(#wax)", "#2f6a76", 1.8) + P("M55 27L65 22.500M55 34L65 29.500M55 40.500L65 36.500", null, "#e8577a", 2.6) + E(60, 19, 5, 1.8, "#ffffff", "#2f6a76", 1.4)
            + P("M60 19V14", null, "#3a2b1e", 1.8) + P("M60 16C54 15 54.500 8 60 1.500C65.500 8 66 15 60 16Z", "url(#fl)", "#b0501a", 1.6) + P("M15.500 47V55", null, "#ffffff", 2.6, 'opacity="0.6"'),
        rim: 50, rx: RX, ry: RY
    }
};
// ---- the weather pools' tins: each a thing of its own weather, its upper part the lid
const WOOD = "#8a5a34", STONE = "#b9ab94", SNOW = "#f6fafc", GLASS = "#cfe4ec";
const drift = (d, c) => P(d, c, line(c), 1.8);
const cloud = (c, k) => G(`scale(${k})`, P("M-12 5C-17.500 5 -17.500 -3 -11.500 -3C-11.500 -10 -2.500 -11.500 0 -5.500C2 -11 11.500 -10 10.500 -3C16.500 -3.500 17.500 5 12 5Z", c, line(c), 1.6));
function sun(r, rays) {
    let d = "";
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; d += `M${n2(Math.cos(a) * (r + 2.4))} ${n2(Math.sin(a) * (r + 2.4))}L${n2(Math.cos(a) * (r + 2.4 + rays))} ${n2(Math.sin(a) * (r + 2.4 + rays))}`; }
    return P(d, null, line(GOLD), 4) + P(d, null, GOLD, 2.2) + C(0, 0, r, "#f6c445", line(GOLD), 1.6);
}
const WXTIN = {
    // a sundial: a round plate with hour lines and a raised fin that throws a shadow, on a short turned stone pedestal
    clear: {
        c: "#d9a032", rim: 62, rx: 27, ry: 6, foot: 66,
        body: () => `<defs>${metal("wall", STONE, 26, 94)}</defs>`
            + P(band(122, 131, 40, 7), "url(#wall)", line(STONE), 2.4) + P("M34 62C34 78 46 80 46 94C46 106 34 108 32 122A28 6 0 0 0 88 122C86 108 74 106 74 94C74 80 86 78 86 62A26 6 0 0 1 34 62Z", "url(#wall)", line(STONE), 2.4)
            + P(band(91, 97, 16, 3.5), "url(#wall)", line(STONE), 1.8) + P("M40 116C41 110 47 108 50 103", null, lit(STONE, 0.6), 1.8, 'opacity="0.8"'),
        lid: c => `<defs>${metal("skirt", c, 6, 114)}${grad("top", [[0, lit(c, 0.6)], [0.5, lit(c, 0.2)], [1, deep(c, 0.2)]], 20, 34, 100, 62)}</defs>`
            + P("M6 48V55A54 15 0 0 0 114 55V48Z", "url(#skirt)", line(c), 2.4) + E(60, 48, 54, 15, "url(#top)", line(c), 2.4) + E(60, 48, 46, 12, null, line(c), 1.3)
            + P([-80, -58, -36, -14, 14, 36, 58, 80].map(a => { const r = (a + 90) * Math.PI / 180; return `M${n2(60 + 36 * Math.cos(r))} ${n2(48 + 9.2 * Math.sin(r))}L${n2(60 + 44 * Math.cos(r))} ${n2(48 + 11.3 * Math.sin(r))}`; }).join(""), null, line(c), 2)
            + P("M42 51L84 43L98 50Z", deep(c, 0.42), null, 0, 'opacity="0.7"')
            + P("M40 51L80 10L84 44Z", lit(c, 0.3), line(c), 2.4) + P("M54 46L75 24L77 41Z", deep(c, 0.3), line(c), 1.6) + P("M43 47L78 12", null, lit(c, 0.8), 1.4)
    },
    // a weather house: two doorways under a steep roof, the sun come out of the left one, the cloud waiting in the right
    partly: {
        c: "#6f9cc4", rim: 64, rx: 34, ry: 2.5, foot: 68,
        body: () => { const w = "#efe2c6"; return `<defs>${metal("wall", w, 22, 98, 0.6)}${metal("trim", WOOD, 12, 108)}</defs>`
            + P("M24 62H96V126H24Z", "url(#wall)", line(WOOD), 2.4) + P("M24 82H96M24 102H96", null, deep(w, 0.25), 1.2)
            + [42, 78].map(x => P(`M${x - 13} 126V88A13 13 0 0 1 ${x + 13} 88V126Z`, "#4a3222", line(WOOD), 2.4)).join("")
            + G("translate(42 104) scale(0.95)", sun(6, 3.4)) + P("M42 114V125", null, line(GOLD), 2.6) + G("translate(78 106) scale(0.72)", cloud("#dfe8f0", 1)) + P("M78 110V125", null, "#8a98a6", 2.6)
            + P("M12 124H108V134H12Z", "url(#trim)", line(WOOD), 2.4) + P("M15 127H105", null, lit(WOOD, 0.45), 1.3); },
        lid: c => `<defs>${grad("roof", [[0, lit(c, 0.45)], [0.5, c], [1, deep(c, 0.3)]], 20, 20, 104, 70)}</defs>`
            + P("M80 20H92V46H80Z", "#a8553e", "#3c1710", 2.2) + P("M77 15H95V21H77Z", "#c0694e", "#3c1710", 2)
            + P("M60 8L113 62L105 71L60 27L15 71L7 62Z", "url(#roof)", line(c), 2.6) + P("M60 27L98 64H22Z", "#e6d5b2", line(WOOD), 2.2) + P("M60 11.500L110 62", null, deep(c, 0.3), 1.2) + P("M58 13L11 61", null, lit(c, 0.75), 1.5)
            + C(60, 49, 6.5, "#4a3222", line(WOOD), 2)
    },
    // a cloud for a balloon, a wicker basket on three ropes under it
    cloudy: {
        c: "#8f9cab", rim: 96, rx: 25, ry: 5, foot: 100,
        body: () => { const w = "#c08a4a"; let s = `<defs>${metal("wall", w, 35, 85)}</defs>` + P("M35 96A25 5 0 0 0 85 96L80 130A20 5 0 0 1 40 130Z", "url(#wall)", line(w), 2.4);
            for (let y = 106; y < 130; y += 7) s += P(`M${n2(36.5 + (y - 100) * 0.14)} ${y}A24 5 0 0 0 ${n2(83.5 - (y - 100) * 0.14)} ${y}`, null, deep(w, 0.4), 1.5);
            return s + P("M45 101L47 133M53 102L54 134M60 102V135M67 102L66 134M75 101L73 133", null, deep(w, 0.4), 1.5) + P(hoop(97, 25, 5), null, line(w), 5.4) + P(hoop(97, 25, 5), null, lit(w, 0.35), 2.8); },
        lid: () => { const w = "#e9eef3"; return P("M32 60L36 96M88 60L84 96M60 62V100", null, line(WOOD), 3.4) + P("M32 60L36 96M88 60L84 96M60 62V100", null, "#d8b98a", 1.6)
            + `<defs>${grad("puff", [[0, "#ffffff"], [0.55, w], [1, "#a9b6c4"]], 40, 8, 70, 72)}</defs>`
            + P("M24 68A20 20 0 0 1 20 29A25 25 0 0 1 62 15A22 22 0 0 1 97 29A20 20 0 0 1 96 68Z", "url(#puff)", "#4b5865", 2.6)
            + P("M30 60A12 12 0 0 0 50 60M56 61A12 12 0 0 0 78 60M44 27A14 14 0 0 1 60 28", null, "#8e9dac", 2) + P("M17 34A13 13 0 0 1 24 31.500M42 14A18 18 0 0 1 55 15", null, "#ffffff", 2.4); }
    },
    // a lighthouse, its banded tower rising out of a fog bank, its lamp room the lid
    fog: {
        c: "#b9b5a6", rim: 47, rx: 15, ry: 3.5, foot: 52,
        body: () => { const w = "#f2ede0", r = "#b8452f", at = y => 15 + (y - 47) * 0.1; const ring = (y1, y2, c) => P(`M${n2(60 - at(y1))} ${y1}A${n2(at(y1))} 3.500 0 0 0 ${n2(60 + at(y1))} ${y1}L${n2(60 + at(y2))} ${y2}A${n2(at(y2))} 3.500 0 0 1 ${n2(60 - at(y2))} ${y2}Z`, `url(#${c === r ? "red" : "wall"})`, line(r), 2);
            return `<defs>${metal("wall", w, 38, 82)}${metal("red", r, 38, 82)}</defs>` + ring(47, 65, w) + ring(65, 83, r) + ring(83, 101, w) + ring(101, 128, r)
            + P("M57 72h6v7h-6Z", "#3a1a12") + P("M56 90h7v8h-7Z", "#4a4438")
            + drift("M10 134C2 130 5 117 17 118C18 107 34 105 40 113C47 104 62 106 66 114C73 106 88 107 91 116C103 112 114 122 110 134Z", "#dfe1de") + P("M18 127Q28 122 38 127T58 127M66 124Q76 119 86 124T102 125", null, "#a7aaa6", 2.2); },
        lid: () => { const i = "#3f4a52"; return `<defs>${grad("dome", [[0, lit("#b8452f", 0.45)], [0.5, "#b8452f"], [1, deep("#b8452f", 0.35)]], 46, 8, 76, 26)}${radial("lamp", [[0, "#fff8d8"], [0.5, "#ffe08a"], [1, "#e0a53a"]], 60, 32, 14)}</defs>`
            + P("M49 22H71V43H49Z", "url(#lamp)", i, 2.4) + P("M56 22V43M64 22V43", null, i, 1.6)
            + P("M45 23Q47 8 60 7Q73 8 75 23Z", "url(#dome)", line("#b8452f"), 2.4) + C(60, 5.5, 3, GOLD, line(GOLD), 1.5)
            + P("M40 43H80V49H40Z", "#5a6770", i, 2.2) + P("M41 43V34H79V43M50.500 34V43M69.500 34V43", null, i, 1.8); }
    },
    // a watering can, drops falling from its rose
    drizzle: {
        c: "#5f93a8", rim: 56, rx: 27, ry: 6, foot: 60,
        body: c => G("translate(-6 0)", `<defs>${metal("wall", c, 34, 98)}${metal("rose", "#d1a04a", 2, 26)}</defs>`
            + P("M92 64C118 58 122 104 95 112", null, line(c), 9) + P("M92 64C118 58 122 104 95 112", null, lit(c, 0.2), 4.6)
            + P("M40 120L23 64", null, line(c), 15) + P("M40 120L23 64", null, c, 10.4) + P("M34 112L22 66", null, lit(c, 0.6), 1.8)
            + P("M39 56A27 6 0 0 0 93 56L98 128A32 7 0 0 1 34 128Z", "url(#wall)", line(c), 2.4) + P("M36.500 92A30 6.500 0 0 0 95.500 92M37.500 78A29 6.500 0 0 0 94.500 78", null, deep(c, 0.35), 1.6)
            + P("M11 65L30 55L25 45Q14 49 10 59Z", "url(#rose)", line("#d1a04a"), 2.2)
            + [[11, 79], [14, 94], [9, 109]].map(([x, y]) => G(`translate(${x + 3} ${y}) scale(0.6)`, raindrop("#8fc8e0"))).join("")),
        lid: c => G("translate(-6 0)", P("M50 50C50 22 82 22 82 50", null, line(c), 8.4) + P("M50 50C50 22 82 22 82 50", null, lit(c, 0.25), 4.4)
            + `<defs>${metal("skirt", c, 37, 95)}</defs>` + P("M37 51V57A29 6.500 0 0 0 95 57V51Z", "url(#skirt)", line(c), 2.2) + E(66, 51, 29, 6.5, lit(c, 0.25), line(c), 2.2) + E(66, 51, 22, 4.4, null, deep(c, 0.35), 1.4))
    },
    // a rubber boot in a puddle, a cork stopper in its shaft
    rain: {
        c: "#e0b02e", rim: 26, rx: 23, ry: 5, foot: 30,
        body: c => `<defs>${metal("wall", c, 34, 86)}${grad("toe", [[0, lit(c, 0.55)], [0.45, c], [1, deep(c, 0.3)]], 12, 84, 30, 126)}</defs>`
            + E(57, 131, 54, 6, "#6fa6cc", "#274e6c", 1.8) + P("M8 132Q14 129 22 131M92 133Q99 133 103 130", null, "#d6ecf8", 1.6)
            + P("M37 26A23 5 0 0 0 83 26V92Q83 100 85 118H4Q2 96 21 91Q37 87 37 72Z", "url(#wall)", line(c), 2.6) + P("M6 116Q5 98 22 93Q33 90 37 82Q44 100 31 116Z", "url(#toe)")
            + P("M2 117H87V129H67V125H44V129H2Z", "#4a3a2c", "#1d130c", 2.2) + P("M37 27V39A23 5 0 0 0 83 39V27", lit(c, 0.3), line(c), 2) + P("M12 104Q14 97 22 96", null, "#fff8dc", 2.6) + P("M44 48V78", null, "#fff8dc", 2.4, 'opacity="0.8"')
            + P("M56 62Q68 66 81 62M56 72Q68 76 81 72", null, deep(c, 0.3), 1.6),
        lid: () => { const k = "#c99a62"; return `<defs>${metal("skirt", k, 38, 82)}</defs>` + P("M40 14L42 30A18 4 0 0 0 78 30L80 14Z", "url(#skirt)", line(k), 2.2) + E(60, 14, 20, 5, lit(k, 0.3), line(k), 2.2) + P("M50 13h3M58 15.500h4M67 12.500h3M47 22h2M56 26h3M70 21h3", null, deep(k, 0.4), 1.8); }
    },
    // a snow globe's glass over a low wide base: a small house in deep snow under it, flakes in the air
    snow: {
        c: "#4f6f96", rim: 104, rx: 40, ry: 8, foot: 108,
        body: c => `<defs>${metal("wall", c, 8, 112)}</defs>` + P("M20 104A40 8 0 0 0 100 104L112 122V130A52 8 0 0 1 8 130V122Z", "url(#wall)", line(c), 2.6) + P("M9 122A52 8 0 0 0 111 122", null, lit(c, 0.55), 1.8)
            + E(60, 104, 40, 8, SNOW, "#5f7488", 2) + P("M46 74H76V103H46Z", "#a8553e", "#3c1710", 2.2) + P("M41 77L61 56L81 77Z", SNOW, "#5f7488", 2.4) + P("M66 58V49H73V66", "#8a4230", "#3c1710", 2) + P("M52 82H60V90H52Z", "#ffd76a", "#3c1710", 1.6) + P("M65 84H72V103H65Z", "#5a3420", "#3c1710", 1.6)
            + drift("M21 104Q32 94 46 99Q60 104 74 98Q90 93 99 104Q80 113 60 112Q38 112 21 104Z", SNOW),
        lid: () => `<defs>${radial("ball", [[0, "#ffffff", 0.05], [0.7, "#dcebf4", 0.14], [0.92, "#b4cddd", 0.42], [1, "#8fb0c6", 0.6]], 60, 58, 50)}</defs>`
            + P("M24 103A50 50 0 1 1 96 103A40 8 0 0 1 24 103Z", "url(#ball)", "#4a667c", 2.6) + P("M20 50Q24 28 42 19", null, "#ffffff", 4.6, 'opacity="0.9"') + P("M17 62V60", null, "#ffffff", 4, 'opacity="0.9"')
            + [[38, 40], [54, 28], [76, 33], [88, 52], [30, 66], [90, 76], [64, 44], [37, 84], [84, 90]].map(([x, y], i) => C(x, y, i % 3 ? 2.1 : 2.9, "#ffffff", "#7f9bb0", 0.9)).join("")
    },
    // a storm glass: a slim drop of glass on a small wooden foot, feathered crystals standing in its water
    storm: {
        c: "#3b3658", rim: 112, rx: 21, ry: 5, foot: 117,
        body: () => `<defs>${metal("wall", WOOD, 26, 94)}</defs>` + P("M39 112A21 5 0 0 0 81 112L84 120A34 7 0 0 1 94 126V130A34 7 0 0 1 26 130V126A34 7 0 0 1 36 120Z", "url(#wall)", line(WOOD), 2.6) + P("M27 126A33 7 0 0 0 93 126", null, lit(WOOD, 0.5), 1.6),
        lid: () => { const d = "M60 4C61 26 92 56 92 82C92 100 82 112 60 115C38 112 28 100 28 82C28 56 59 26 60 4Z"; const fern = (x, y, h, r) => G(`translate(${x} ${y}) rotate(${r})`, P(`M0 0V${-h}` + [0.25, 0.42, 0.58, 0.74, 0.88].map(k => `M0 ${n2(-h * k)}l${n2(-h * (1 - k) * 0.5 - 2)} ${-4}M0 ${n2(-h * k)}l${n2(h * (1 - k) * 0.5 + 2)} ${-4}`).join(""), null, "#ffffff", 2.2));
            return `<defs>${grad("glass", [[0, "#eef6fa", 0.95], [0.4, GLASS, 0.9], [1, "#8fb2c4", 0.95]], 34, 30, 90, 110)}${grad("water", [[0, "#9cc0d6"], [1, "#4f7f9e"]], 60, 66, 60, 114)}</defs>`
                + P(d, "url(#glass)") + P("M31.500 70Q46 74 60 70T88.500 70C93 84 93 98 80 108Q60 119 40 108C27 98 27 84 31.500 70Z", "url(#water)")
                + P("M36 104Q46 96 60 100Q76 95 84 104Q72 114 60 114Q46 113 36 104Z", "#eaf3f8") + fern(47, 102, 25, -12) + fern(60, 102, 36, 3) + fern(74, 102, 22, 16)
                + P(d, null, "#3f5b6c", 2.8) + P("M36 84C36 66 48 52 54 38", null, "#ffffff", 3.4, 'opacity="0.9"'); }
    }
};
const raindrop = c => P("M0 -6.500C3 -2 4.600 1 4.600 3.200A4.600 4.600 0 0 1 -4.600 3.200C-4.600 1 -3 -2 0 -6.500Z", c, line(c), 1.3);
for (const k in WXTIN)
    tins["wx-" + k] = WXTIN[k];
const of = id => tins[id] ?? tins.main;

function doc(inner, w, h) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${inner}</svg>`;
}
// part: "back" the open mouth, "body", "lid", or "" for the closed tin
function tin(id, part) {
    const t = of(id);
    const back = () => mouth(t.c, t.rim, t.rx, t.ry);
    // the lid's ids are its own: two parts in one document must not share a gradient's name
    const lid = () => t.lid(t.c).replace(/id="(\w+)"/g, 'id="l_$1"').replace(/url\(#(\w+)\)/g, "url(#l_$1)");
    return doc(part === "back" ? back() : part === "body" ? t.body(t.c) : part === "lid" ? lid() : t.body(t.c) + lid(), W, H);
}
// how far down each lid reaches, so it can come to rest on the floor the tin stands on (y 135)
const foot = { halloween: 63, valentine: 78, easter: 82, lunar: 77, midsummer: 58, birthday: 81, christmas: 62 };
const drop = id => 135 - (foot[id] ?? of(id).foot ?? 56);
const rimOf = id => { const t = of(id); return { y: t.rim, rx: t.rx, ry: t.ry }; };

// ---- the tiers' seals (100 × 100): each its own shape, metal and mark; worth more, cut richer ----
function face(id, c, cx, cy, r) { // enamel or metal lit from the upper left
    return radial(id, [[0, lit(c, 0.62)], [0.4, lit(c, 0.14)], [0.72, c], [1, deep(c, 0.38)]], cx ?? 36, cy ?? 32, r ?? 62);
}
const edge = (id, c) => grad(id, [[0, lit(c, 0.72)], [0.35, c], [0.62, lit(c, 0.3)], [1, deep(c, 0.48)]], 14, 10, 86, 92);
function poly(n, r, rot, cx, cy) {
    let d = "";
    for (let i = 0; i < n; i++) {
        const a = (rot ?? 0) - Math.PI / 2 + i * 2 * Math.PI / n;
        d += (i ? "L" : "M") + n2((cx ?? 50) + r * Math.cos(a)) + " " + n2((cy ?? 50) + r * Math.sin(a));
    }
    return d + "Z";
}
function scallop(n, r, k) { // a crimped edge of n round teeth
    let d = "";
    for (let i = 0; i <= n; i++) {
        const a = i * 2 * Math.PI / n;
        d += i ? `A${k} ${k} 0 0 1 ${n2(50 + r * Math.cos(a))} ${n2(50 + r * Math.sin(a))}` : `M${50 + r} 50`;
    }
    return d + "Z";
}
const shine = (d, w, o) => P(d, null, "#ffffff", w, `opacity="${o ?? 0.6}"`);
const SILVER = "#c3cad2", TEAL = "#3a9e96";
const crown = c => P("M-13 8L-16 -8L-7 -1L0 -12L7 -1L16 -8L13 8Z", lit(c, 0.35), line(c), 2) + P("M-12.500 4H12.500", null, line(c), 1.4) + C(-16, -9, 2.3, lit(c, 0.6), line(c), 1.4) + C(16, -9, 2.3, lit(c, 0.6), line(c), 1.4) + C(0, -13, 2.6, "#d8344a", line(c), 1.4);
const seals = {
    // a plain stamped token
    common: c => `<defs>${edge("e", c)}${face("f", c)}</defs>` + C(50, 50, 40, "url(#e)", line(c), 3) + C(50, 50, 31, "url(#f)", deep(c, 0.45), 2) + G("translate(50 50) scale(1.2)", bean(lit(c, 0.12), 28)) + shine("M24 40C27 31 33 25 41 22", 3, 0.5),
    // a crimped green cap with a sprig
    uncommon: c => `<defs>${edge("e", c)}${face("f", c)}</defs>` + P(scallop(14, 40, 9.6), "url(#e)", line(c), 3) + C(50, 50, 31, "url(#f)", deep(c, 0.45), 2)
        + P("M50 72C50 62 50 54 50 44", null, line(c), 4) + G("translate(50 46) scale(1.15)", leaf("#d8ecb0", 0)) + G("translate(50 60) scale(1.15)", leaf("#c3df94", -58)) + G("translate(50 60) scale(1.15)", leaf("#a9cc78", 58)) + shine("M25 41C28 32 34 26 42 23", 3, 0.5),
    // a silver hexagon, blue enamel, one drop off the spout
    rare: c => `<defs>${edge("e", SILVER)}${face("f", c)}${grad("d", [[0, "#ffffff"], [1, "#a9d2f2"]], 40, 30, 60, 74)}</defs>` + P(poly(6, 45), "url(#e)", line(c), 3) + P(poly(6, 34), "url(#f)", line(c), 2)
        + P("M50 26C58 40 66 47 66 57A16 16 0 0 1 34 57C34 47 42 40 50 26Z", "url(#d)", line(c), 2.4) + P("M41 57C41 62 44 66 49 67", null, c, 3) + shine("M20 35L48 18.500", 2.6, 0.75),
    // a cut stone standing on its point in four gold claws
    epic: c => `<defs>${edge("e", GOLD)}</defs>` + P("M50 3L64 19L81 19L81 36L97 50L81 64L81 81L64 81L50 97L36 81L19 81L19 64L3 50L19 36L19 19L36 19Z", "url(#e)", line(c), 3)
        + P("M50 14L86 50L50 86L14 50Z", deep(c, 0.3), line(c), 2.4) + P("M50 14L62 38L50 30L38 38Z", lit(c, 0.7)) + P("M14 50L38 38L30 50L38 62Z", lit(c, 0.38)) + P("M50 14L14 50L38 38Z", lit(c, 0.5)) + P("M50 14L86 50L62 38Z", lit(c, 0.12)) + P("M14 50L50 86L38 62Z", c) + P("M86 50L50 86L62 62Z", deep(c, 0.42))
        + P("M38 38H62V62H38Z", lit(c, 0.26)) + P("M38 38H62L38 62Z", lit(c, 0.52)) + P("M50 14L38 38M50 14L62 38M14 50L38 38M14 50L38 62M86 50L62 38M86 50L62 62M50 86L38 62M50 86L62 62M38 38H62V62H38Z", null, deep(c, 0.5), 1.5) + shine("M42 43L50 43M42 43L42 50", 2.6, 0.9),
    // a gold sun of sixteen rays, crowned
    legendary: c => `<defs>${edge("e", c)}${face("f", c)}${grad("r", [[0, lit(c, 0.6)], [1, deep(c, 0.3)]], 20, 10, 80, 90)}</defs>` + G("translate(50 50)", P(star(48, 35, 16, Math.PI / 16), deep(c, 0.3), line(c), 2.6) + P(star(48, 30, 8), "url(#r)", line(c), 2.2))
        + C(50, 50, 31, "url(#e)", line(c), 2.6) + C(50, 50, 25, "url(#f)", deep(c, 0.5), 1.8) + G("translate(50 54) scale(1.1)", crown(c)) + shine("M25 44C27 35 33 29 40 26.500", 2.6, 0.85),
    // a red crest between gold wings, a flame in it
    mythic: c => {
        const wing = P("M34 34C24 20 12 16 2 18C5 24 8 27 12 29C7 30 4 32 3 35C8 40 13 42 17 42C13 44 11 47 11 50C18 54 27 54 35 50Z", "url(#e)", line(GOLD), 2.4) + P("M12 29C19 30 26 33 31 38M17 42C23 41 28 42 33 44", null, line(GOLD), 1.6);
        return `<defs>${edge("e", GOLD)}${face("f", c, 38, 26, 66)}${grad("fire", [[0, "#ffd65a"], [0.5, "#f7a03a"], [1, "#fff0b8"]], 50, 74, 50, 32)}</defs>` + wing + G("translate(100 0) scale(-1 1)", wing)
            + P("M50 6L78 16C80 48 74 76 50 95C26 76 20 48 22 16Z", "url(#e)", line(c), 3) + P("M50 15L70 22.500C71 47 66 69 50 84C34 69 29 47 30 22.500Z", "url(#f)", line(c), 2)
            + G("translate(50 53) scale(1.3)", P(flame, "url(#fire)", line(c), 1.8) + P("M0 11C-4 11 -5.500 7 -3 3.500C-1.500 1.500 0 0 0 -2.500C4 1 6 5 4.500 8.500C3.600 10.200 2 11 0 11Z", c)) + shine("M35 27C35 36 35 44 37 52", 2.8, 0.55);
    },
    // off the scale: two burst plates printed out of register, a dizzy eye in the middle
    insanity: c => {
        const jag = "M52 2L59 21L78 8L75 28L97 26L82 43L99 58L77 60L84 82L65 73L57 98L46 77L25 91L28 70L4 71L20 54L2 38L24 35L19 13L39 24Z";
        let sp = "M50 50";
        for (let i = 1; i <= 34; i++) { const a = i * 0.42, r = i * 0.66; sp += `L${n2(50 + r * Math.cos(a))} ${n2(50 + r * Math.sin(a))}`; }
        return `<defs>${face("f", c)}${edge("e", "#ffe14d")}</defs>` + G("translate(-3 3)", P(jag, "#27d3e0", line(c), 2)) + G("translate(2 -1.500)", P(jag, "url(#f)", line(c), 3)) + C(50, 50, 28, "url(#e)", line(c), 2.8) + C(50, 50, 23.5, "#fffdf2", line(c), 1.6) + P(sp, null, line(c), 4.2) + P(sp, null, c, 1.8) + shine("M29 42C31 35 36 30 42 28", 2.2, 0.9);
    },
    // one of one: a brass key-plate with teal enamel and its keyhole
    unique: c => `<defs>${edge("e", GOLD)}${face("f", c)}</defs>` + P("M30 6H70A24 24 0 0 0 94 30V70A24 24 0 0 0 70 94H30A24 24 0 0 0 6 70V30A24 24 0 0 0 30 6Z", "url(#e)", line(c), 3) + P("M35 17H65A24 24 0 0 0 83 35V65A24 24 0 0 0 65 83H35A24 24 0 0 0 17 65V35A24 24 0 0 0 35 17Z", "url(#f)", line(c), 2)
        + P("M50 28A12 12 0 0 1 56 50.500L61 72H39L44 50.500A12 12 0 0 1 50 28Z", "#143b38", lit(GOLD, 0.4), 3) + shine("M22 38C28 36 34 30 37 22.500", 2.8, 0.6)
};
const seal = (tier, c) => doc((seals[tier] ?? seals.common)(c), 100, 100);

// what flies off when one is won (40 × 40): the tier's own bit
const sparks = {
    common: c => G("translate(20 20)", bean("#8a5230", 24)), uncommon: c => G("translate(20 33) scale(1.3)", leaf(c, 0)),
    rare: c => P("M20 4C26 15 32 20 32 27A12 11 0 0 1 8 27C8 20 14 15 20 4Z", lit(c, 0.25), line(c), 2.4) + shine("M14 26C14 30 16 32 19 33", 2.4, 0.8),
    epic: c => P("M20 3L35 20L20 37L5 20Z", c, line(c), 2.4) + P("M20 3L20 20L5 20Z", lit(c, 0.6)) + P("M20 37L20 20L35 20Z", deep(c, 0.3)),
    legendary: c => G("translate(20 21)", P(star(18, 8, 5), lit(c, 0.25), line(c), 2.4) + shine("M-7 -3L-2 -5L0 -10", 2, 0.8)),
    mythic: c => G("translate(20 21) scale(1.1)", P(flame, c, line(c), 2) + P("M0 11C-4 11 -5.500 7 -3 3.500C-1.500 1.500 0 0 0 -2.500C4 1 6 5 4.500 8.500C3.600 10.200 2 11 0 11Z", "#ffd65a")),
    insanity: c => P("M24 2L8 22H18L13 38L33 15H22Z", c, line(c), 2.4) + P("M22 8L13.500 19.500", null, "#ffe14d", 2.4), unique: c => G("translate(20 20)", P(star(18, 5.5, 4), lit(c, 0.3), line(c), 2.2))
};
const spark = (tier, c) => doc((sparks[tier] ?? sparks.common)(c), 40, 40);

// ---- achievement medals (60 × 80), five grades by what they pay; not earned yet, the empty die of the same one ----
const BLANK = "#8d7f70";
const cup = (c, ink) => P("M-11 -8H8V-1C8 6 4 10 -1.500 10C-7 10 -11 6 -11 -1Z", c, ink, 2) + P("M8 -5.500C14 -6 14 3 7 3", null, ink, 2.4) + P("M-6 -12C-8 -15 -4 -16 -6 -19M1 -12C-1 -15 3 -16 1 -19", null, ink, 1.8);
const wreath = (c, r, n) => [-1, 1].map(s => { let o = ""; for (let i = 0; i < n; i++) { const a = Math.PI / 2 + s * (0.3 + i * 2.35 / n); o += G(`translate(${n2(30 + r * Math.cos(a))} ${n2(52 + r * Math.sin(a))}) rotate(${n2(a * 180 / Math.PI + (s > 0 ? 160 : 20))}) scale(0.44)`, leaf(c, 0)); } return o; }).join("");
const grades = [
    { m: "#b8774a", r: "#8a4b2a", d: m => C(30, 53, 20, "url(#e)", line(m), 2.2) + C(30, 53, 15, "url(#f)", deep(m, 0.4), 1.4) + G("translate(31.500 56) scale(0.78)", cup(lit(m, 0.5), line(m))) },
    { m: "#b6bec8", r: "#3f6f9c", d: m => G("translate(30 53) scale(0.52) translate(-50 -50)", P(scallop(12, 40, 11), "url(#e2)", line(m), 4)) + C(30, 53, 15.5, "url(#f)", deep(m, 0.4), 1.4) + G("translate(30 53) scale(0.8)", bean("#8391a1", 24)) },
    { m: "#dba63c", r: "#5f8a48", d: m => P(poly(8, 23, Math.PI / 8, 30, 53), "url(#e)", line(m), 2.2) + C(30, 53, 16, "url(#f)", deep(m, 0.4), 1.4) + G("translate(30 54)", P(star(12, 5.2, 5), lit(m, 0.6), line(m), 1.8)) },
    { m: "#dba63c", r: "#a8323e", d: m => wreath("#7fae5a", 21.5, 6) + C(30, 52, 16.5, "url(#e)", line(m), 2.2) + C(30, 52, 12.5, "#a8323e", line(m), 1.4) + G("translate(30 53)", P(star(10, 4.4, 5), lit(m, 0.6), line(m), 1.6)) },
    { m: "#e2ae42", r: "#6a3f9a", d: m => G("translate(30 52)", P(star(26, 17, 12), "url(#e2)", line(m), 2.2)) + C(30, 52, 15.5, "#6a3f9a", line(m), 1.8) + G("translate(30 54.500) scale(0.68)", crown(m)) }
];
const gradeOf = xp => xp >= 400 ? 4 : xp >= 200 ? 3 : xp >= 100 ? 2 : xp >= 50 ? 1 : 0;
function medal(grade, got) {
    const g = grades[grade], hang = "M17 3H43L38 32H22Z";
    if (!got) { // pressed out of plain card: the outline and the bead line only
        const o = [C(30, 53, 20, BLANK, BLANK, 2, 'fill-opacity="0.16"'), G("translate(30 53) scale(0.52) translate(-50 -50)", P(scallop(12, 40, 11), BLANK, BLANK, 4, 'fill-opacity="0.16"')), P(poly(8, 23, Math.PI / 8, 30, 53), BLANK, BLANK, 2, 'fill-opacity="0.16"'), C(30, 52, 21.5, BLANK, BLANK, 2, 'fill-opacity="0.16"') + C(30, 52, 16.5, null, BLANK, 1.4), G("translate(30 52)", P(star(26, 17, 12), BLANK, BLANK, 2, 'fill-opacity="0.16"'))][grade];
        return doc(P(hang, BLANK, BLANK, 2, 'fill-opacity="0.12"') + o + P("M25 52V48.500A5 5 0 0 1 35 48.500V52M23 52H37V62H23Z", null, BLANK, 2.4), 60, 80);
    }
    const r = g.r;
    return doc(`<defs>${grad("rib", [[0, deep(r, 0.12)], [0.3, lit(r, 0.3)], [0.6, r], [1, deep(r, 0.36)]], 17, 0, 43, 0)}${grad("e", [[0, lit(g.m, 0.75)], [0.4, g.m], [0.65, lit(g.m, 0.3)], [1, deep(g.m, 0.5)]], 12, 34, 48, 74)}${edge("e2", g.m)}${radial("f", [[0, lit(g.m, 0.6)], [0.5, lit(g.m, 0.08)], [1, deep(g.m, 0.34)]], 24, 45, 28)}</defs>`
        + P(hang, "url(#rib)", line(r), 2) + P("M24 4L27 31M36 4L33 31", null, lit(r, 0.72), 2.4) + P("M16 3H44", null, line(g.m), 5) + P("M16 3H44", null, lit(g.m, 0.3), 2.4) + C(30, 32, 4, null, line(g.m), 3.6) + C(30, 32, 4, null, lit(g.m, 0.3), 1.6) + g.d(g.m) + shine("M17.500 47C19 43 22 40 26 39", 2, 0.75), 60, 80);
}

// ---- the loyalty card's enamel pins (80 × 80); not earned yet, the dashed outline of where one goes ----
const pins = {
    // a round pin: a full cup under the pour
    poured: { s: C(40, 40, 36), d: `<defs>${edge("e", GOLD).replace(/14|86/g, m => m === "14" ? "10" : "70")}${face("f", "#8f4a2a", 30, 24, 52)}${grad("cp", [[0, "#ffffff"], [0.6, "#f6ead2"], [1, "#c9b48e"]], 20, 38, 56, 66)}</defs>` + C(40, 40, 36.5, "url(#e)", line(GOLD), 2.4) + C(40, 40, 31, "url(#f)", line("#8f4a2a"), 1.8)
        + P("M41.500 10C42 20 38.500 26 39.300 36", null, line("#8f4a2a"), 5) + P("M41.500 10.500C42 20 38.500 26 39.300 36", null, "#d99a4e", 2.4) + P("M56 41C67 40 66 55 53 53", null, line("#8f4a2a"), 6) + P("M56 41C67 40 66 55 53 53", null, "#f6ead2", 3) + P("M20 36H58C58 52 51 60 39 60C27 60 20 52 20 36Z", "url(#cp)", line("#8f4a2a"), 2.2) + E(39, 36.5, 19, 4.6, "#5a2c14", line("#8f4a2a"), 2) + E(39, 36.5, 7, 1.7, "#e8b45a") + P("M23 63.500Q39 69 55 63.500", null, "#f6ead2", 3) + shine("M25 42C26 48 28 52 31 55", 2.4, 0.9) },
    // a week on one page: seven days ticked, the last a heart
    regular: { s: P("M12 14H68A6 6 0 0 1 74 20V68A6 6 0 0 1 68 74H12A6 6 0 0 1 6 68V20A6 6 0 0 1 12 14Z"), d: `<defs>${edge("e", GOLD).replace(/14|86/g, m => m === "14" ? "6" : "74")}${grad("pg", [[0, "#ffffff"], [0.6, "#f8eed8"], [1, "#dccba6"]], 12, 24, 68, 70)}${grad("hd", [[0, "#e06a5c"], [0.4, "#c0392b"], [1, "#7d1f1a"]], 12, 16, 68, 30)}</defs>` + P("M12 10H68A7 7 0 0 1 75 17V69A7 7 0 0 1 68 76H12A7 7 0 0 1 5 69V17A7 7 0 0 1 12 10Z", "url(#e)", line(GOLD), 2.4) + P("M11 30H69V67A3 3 0 0 1 66 70H14A3 3 0 0 1 11 67Z", "url(#pg)", line(GOLD), 1.8) + P("M14 16H66A3 3 0 0 1 69 19V31H11V19A3 3 0 0 1 14 16Z", "url(#hd)", line("#c0392b"), 1.8)
        + [24, 56].map(x => P(`M${x} 6V21`, null, line(GOLD), 7) + P(`M${x} 6V21`, null, lit(GOLD, 0.45), 3.6)).join("") + [[20, 41], [33.500, 41], [47, 41], [60, 41], [20, 57], [33.500, 57]].map(([x, y]) => P(`M${x - 4.5} ${y}L${x - 1} ${y + 4}L${x + 5} ${y - 4.5}`, null, "#5a8a4a", 3.4)).join("") + G("translate(53.500 57) scale(0.92)", P(heart, "#d4405f", line("#d4405f"), 2)) + shine("M15 21H31", 2.4, 0.5) },
    // a pocket watch run backwards
    rollback: { s: C(40, 44, 32) + P("M34 4H46V12H34Z"), d: `<defs>${edge("e", GOLD).replace(/14|86/g, m => m === "14" ? "10" : "70")}${radial("wf", [[0, "#ffffff"], [0.65, "#f8eed8"], [1, "#d8c69e"]], 32, 34, 40)}</defs>` + C(40, 8, 5.5, null, line(GOLD), 5.4) + C(40, 8, 5.5, null, lit(GOLD, 0.35), 2.4) + P("M35 12H45V19H35Z", GOLD, line(GOLD), 2) + C(40, 46, 31, "url(#e)", line(GOLD), 2.4) + C(40, 46, 25.5, "#2f6f78", line("#2f6f78"), 1.8) + C(40, 46, 15.5, "url(#wf)", line("#2f6f78"), 1.6)
        + P("M40 25.500A20.500 20.500 0 1 1 20.500 40", null, "#ffe08a", 4) + P("M14.500 43L20 32.500L27.500 41.500Z", "#ffe08a", line("#2f6f78"), 1.4) + P("M40 46V36.500M40 46L33.500 42", null, "#241a3a", 3.2) + C(40, 46, 2.4, "#c0392b") + shine("M17 34C20 27 25 22 31 19.500", 2.4, 0.75) }
};
function pin(id, got) {
    const p = pins[id] ?? pins.poured;
    return doc(got ? p.d : `<g fill-opacity="0.12" stroke="${BLANK}" stroke-width="2.4" stroke-dasharray="5 4.500">${p.s.replace(/fill="none"/g, `fill="${BLANK}"`)}</g>`, 80, 80);
}

// ---- the cat's gift (100 × 100), in its colour; `flat` is the shape in one tone, for one not found ----
function parcel(c, ribbon, flat, part) {
    const b = flat ? c : "url(#bx)", l = flat ? c : "url(#ld)", rb = flat ? deep(c, 0.14) : "url(#rb)", ink = flat ? null : line(c), rk = flat ? null : line(ribbon), r = ribbon;
    const defs = flat ? "" : `<defs>${grad("bx", [[0, lit(c, 0.26)], [0.42, c], [1, deep(c, 0.32)]], 8, 40, 92, 96)}${grad("ld", [[0, lit(c, 0.5)], [0.45, lit(c, 0.1)], [1, deep(c, 0.2)]], 4, 26, 96, 50)}${grad("rb", [[0, deep(r, 0.08)], [0.35, lit(r, 0.5)], [1, deep(r, 0.2)]], 41, 0, 59, 0)}</defs>`;
    const box = P("M9 44H91V91A5 5 0 0 1 86 96H14A5 5 0 0 1 9 91Z", b, ink, 3.4) + P("M42 46H58V95H42Z", rb, rk, 2) + (flat ? "" : P("M10.500 51H89.500", null, line(c), 5, 'opacity="0.22"') + shine("M17 60V84", 4, 0.3));
    const loop = P("M50 27C38 4 14 2 12 13C10 25 34 30 50 27Z", rb, rk, 3), lid = P("M7 26H93A3 3 0 0 1 96 29V44A3 3 0 0 1 93 47H7A3 3 0 0 1 4 44V29A3 3 0 0 1 7 26Z", l, ink, 3.4) + P("M42 26H58V47H42Z", rb, rk, 2) + (flat ? "" : shine("M10 31.500H36", 2.6, 0.55))
        + loop + G("translate(100 0) scale(-1 1)", loop) + (flat ? "" : P("M42 23C34 15 25 11 20 13.500M58 23C66 15 75 11 80 13.500", null, rk, 2.4)) + P("M44 18H56A3 3 0 0 1 59 21V29A3 3 0 0 1 56 32H44A3 3 0 0 1 41 29V21A3 3 0 0 1 44 18Z", rb, rk, 2.6);
    return doc(defs + (part === "lid" ? lid : part === "box" ? box : box + lid), 100, 100);
}
// what Image.source takes
const url = svg => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
