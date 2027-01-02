.pragma library
// The drawings of what stands in the café (CafeBack.qml, Street.qml), each an SVG in the pixels it is shown at; the
// light falls from the upper left. Drawn.qml shows one. A drawing: { w, h, s: its SVG }, made for a level where the
// piece grows with one. dim: how far the night has taken the room's light, for what is drawn over the room's shade.

const n = v => +v.toFixed(2);
const P = (d, f, s, w, o) => `<path d="${d}" fill="${f ?? "none"}"${s ? ` stroke="${s}" stroke-width="${w ?? 1}" stroke-linecap="round" stroke-linejoin="round"` : ""}${o !== undefined ? ` opacity="${o}"` : ""}/>`;
const R = (x, y, w, h, r, f, s, sw) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${sw ?? 1}"` : ""}/>`;
const E = (x, y, a, b, f, s, sw) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${a}" ry="${b}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${sw ?? 1}"` : ""}/>`;
const at = (x, y, s, r) => `<g transform="translate(${n(x)} ${n(y)})${r ? ` rotate(${r})` : ""}">${s}</g>`;
const L = (id, cs, v) => `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}">${cs.map((c, i) => `<stop offset="${n(i / (cs.length - 1))}" stop-color="${c}"/>`).join("")}</linearGradient>`;
const range = c => Array.from({ length: c }, (_, i) => i);
function h(i) { // a steady 0..1
    const x = Math.sin(i * 91.7) * 43758.5453;
    return x - Math.floor(x);
}

const WOOD = "#9a6433", WOOD2 = "#7a4a24", DARK = "#2a2523";
// the shelf's plank, its upper face at y, on two iron brackets
function plank(y) {
    const arm = x => P(`M${x} ${y + 8}H${x + 14}V${y + 10.5}C${x + 8} ${y + 12} ${x + 4} ${y + 16} ${x + 3} ${y + 24}H${x}Z`, DARK);
    return arm(24) + arm(230) + R(0, y, 268, 8, 1.5, WOOD) + P(`M2 ${y + 1}H266`, null, "#c08a54", 1) + P(`M0 ${y + 7}H268`, null, WOOD2, 2)
        + P(`M12 ${y + 3.6}H70M96 ${y + 4.4}H168M190 ${y + 3.4}H250`, null, WOOD2, 0.6, 0.6);
}

// the eight mugs: what is on the body, which is 22 wide and 20 high from (0, 0)
const mugs = [
    { c: "#7d5334", d: "#4e301a", p: P("M3 9h3v3h-3zM9 12h3v3h-3zM15 9h3v3h-3zM6 15h3v3h-3zM15 15h3v3h-3z", "#98683f") + P("M0.5 2Q11 0.5 21.5 2V6H18V9H15V6H12V8H9V6H6V10H3V7H0.5Z", "#6aa23c") + P("M3 3h3v2h-3zM12 3h3v2h-3z", "#86bd52") }, // a block of grass
    { c: "#f2efe8", d: "#3a3230", p: P("M0.5 2Q11 0.5 21.5 2V9.5H0.5Z", "#d23a32") + P("M2 10H20", null, "#2a2425", 2.6) + E(11, 10, 3.4, 3.4, "#f2efe8", "#2a2425", 1.4) }, // the ball with the belt
    { c: "#2b2d3a", d: "#12131b", p: R(4, 15.4, 4, 4, 0, "#f0c030") + R(8, 15.4, 4, 4, 0, "#f0c030") + R(4, 11.4, 4, 4, 0, "#f0c030") + R(8, 11.4, 4, 4, 0, "#f0c030") + R(12, 15.4, 4, 4, 0, "#38b6d8") + P("M4 11.4H12V19.4M8 11.4V19.4M4 15.4H12", null, "#a87c14", 0.6) + R(9.5, 4, 4, 4, 0, "#c05ad0") + R(13.5, 4, 4, 4, 0, "#c05ad0") + R(5.5, 4, 4, 4, 0, "#c05ad0") + R(9.5, 7.2, 4, 3.2, 0, "#c05ad0") }, // blocks that fall
    { c: "#3c6390", d: "#1c2f48", p: P("M5 12Q8 9.5 10 13Q8 16 5 12Z", "#2c4b70") + P("M5.4 12.3Q7.5 15 9.7 13.4", null, "#7fa0c4", 0.9) + P("M14 16L17 15L18 18L15.5 19.3Z", "#22262c") + P("M17 4L20 3.5L19.5 7L18 6.4Z", "#22262c") }, // enamel, dented and chipped
    { c: "#a86f3c", d: "#54331a", p: P("M6 2V19M11 2V19.5M16 2V19", null, "#6e4422", 1) + P("M2.2 5.6Q11 7 19.8 5.6M2.8 15.2Q11 16.6 19.2 15.2", null, "#565b61", 2.8) + P("M1.5 5Q11 6.3 20.5 5", null, "#a2a8ae", 0.8) }, // a small cask
    { c: "#c9ccd0", d: "#5c6168", p: P("M1 2.5H6V6L4.5 7.5H1ZM16 2.5H21V7.5H17.5L16 6ZM1.5 14H4.5L6 15.5V19H2ZM16 15.5L17.5 14H20.5L20 19H16Z", "#8c9198") + E(11, 10.8, 4.2, 4.2, "#eef0f2", "#8c9198", 1) + E(11, 10.8, 2.3, 2.3, "#f08ab4") }, // the cube that keeps company
    { c: "#f2c832", d: "#8a6a10", p: P("M2 13.5L4.8 9L7.9 14L11 9L14.1 14L17.2 9L20 13.5", null, "#33241a", 2.6) }, // one thick zigzag
    { c: "#3f8a4c", d: "#1c4526", p: P("M2.5 13.7Q11 15.2 19.5 13.7", null, "#8a5a2c", 3) + R(8, 11.7, 6, 5.6, 1, "#f0c040", "#8a6418", 0.9) + R(9.9, 13.4, 2.2, 2.2, 0.3, "#8a5a2c") } // the green tunic's belt
];
function mug(i) {
    const m = mugs[i];
    return P("M21 5.5C28.5 4.5 28.5 15 20.5 15", null, m.d, 4.2) + P("M21 5.5C28.5 4.5 28.5 15 20.5 15", null, m.c, 2.4)
        + P("M0.5 2L1.5 18Q2 20 4 20H18Q20 20 20.5 18L21.5 2Z", m.c) + m.p
        + P("M0.5 2L1.5 18Q2 20 4 20H18Q20 20 20.5 18L21.5 2Z", null, m.d, 1.1) + E(11, 2, 10.5, 1.7, m.d) + P("M3.2 5L3.9 16", null, "#ffffff", 1.7, 0.35);
}

const art = {
    // mugs: four on the plank, four on hooks under it
    mugs: () => ({ w: 268, h: 82, s: plank(30) + range(4).map(i => at(28 + i * 60, 10, mug([1, 4, 0, 6][i]))).join("")
        + range(4).map(i => at(50 + i * 56, 0, P("M0 38V42Q0 46 3.5 46T7 43", null, "#3a332e", 1.6) + at(-21, 56, mug([2, 5, 3, 7][i]), -38))).join("") }),
    // books: gaps, one pushed half out of the row, two fallen on the plank, and dust that lies in lines
    books: () => {
        const tones = ["#6e2a24", "#a5713f", "#26304a", "#8a5a30", "#3d4a34", "#c2b190", "#4a2c3e", "#7d3a2a"];
        const book = (x, w, t, i, y) => at(x, (y ?? 50) - t, R(0, 0, w, t, 1.2, tones[i % 8], "#1e1410", 0.8) + R(1, 1, 1.8, t - 2, 0.8, "#ffffff22")
            + [0.14, 0.3, 0.72, 0.86].map(k => P(`M0.8 ${n(t * k)}H${w - 0.8}`, null, i % 3 ? "#d8b46a" : "#00000066", 1, 0.8)).join("")
            + (i % 2 ? R(1.6, t * 0.36, w - 3.2, t * 0.2, 0.5, "#e6d8b4") : ""));
        const row = [[10, 9, 40, 0], [19.5, 11, 36, 1], [31, 8, 43, 2], [39.5, 12, 38, 3], [78, 10, 41, 4], [88.5, 9, 35, 5], [98, 12, 44, 6], [149, 9, 39, 7], [158.5, 11, 42, 2], [170, 8, 34, 1]];
        return { w: 268, h: 82, s: plank(50) + row.map(b => book(...b)).join("")
            + at(118, 50, at(0, 0, book(0, 10, 40, 11, 0), -17)) // leaning over the gap
            + R(56, 46, 4, 4, 0, "#00000033") + at(57, 54, book(0, 13, 44, 8, 0)) // the one pushed out, nearer to us: lower, its shadow beside it
            + P("M70.5 13L74 16V50H70.5Z", "#00000055")
            + at(192, 50, P("M0 0V-9H46Q48 -4.5 46 0Z", "#26304a", "#1e1410", 0.8) + P("M2 -1.6V-7.4H44.5Q45.5 -4.5 44.5 -1.6Z", "#e8dcc0") + P("M2 -3.5H44.8M2 -5.5H44.8", null, "#b8a684", 0.5) + P("M0 -9H46M0 0H46", null, "#26304a", 1.8)) // fallen flat
            + at(197, 41, P("M0 0L36 -13L39 -5L4 0Z", "#8a3a2a", "#1e1410", 0.8) + P("M3 -0.2L37.5 -6.5L38.3 -5.3L6 0Z", "#e8dcc0"))
            + P("M14 51.5H30M35 51.5H39M44 51.5H60M76 51.5H80M85 51.5H101M106 51.5H110M115 51.5H119", null, "#efe3c8", 1.6, 0.9) }; // long, short, long
    },
    // hanging: three pots, thin stems out of the soil with a leaf, a bud or a flower on top
    hanging: () => {
        const leaf = P("M0 0C-1 -5 3 -10 9 -11C10 -5 6 0 0 0Z", "#6fae3e", "#3a6420", 0.8) + P("M1 -1L7 -8.5", null, "#a6d468", 0.8);
        const bud = P("M0 0C-4.5 -2 -3.5 -8 0 -10.5C3.5 -8 4.5 -2 0 0Z", "#f4f0ea", "#8f9a80", 0.8) + P("M-2.6 -1.5C-2 -4 -1 -4.5 0 -3C1 -4.5 2 -4 2.6 -1.5Q0 1 -2.6 -1.5Z", "#6fae3e");
        const flower = at(0, -4, range(5).map(i => `<g transform="rotate(${i * 72})">${E(0, -4.4, 2.7, 3.6, "#fbf8f2", "#a8a298", 0.7)}</g>`).join("") + E(0, 0, 2.5, 2.5, "#f2c23c", "#a87c1c", 0.7));
        const stem = (x, y, top, lean) => P(`M${x} ${y}Q${n(x + lean * 0.2)} ${n((y + top) / 2)} ${x + lean} ${top}`, null, "#3a6420", 2.6) + P(`M${x} ${y}Q${n(x + lean * 0.2)} ${n((y + top) / 2)} ${x + lean} ${top}`, null, "#86b94e", 1.4);
        const pot = (x, c, c2, tops) => at(x, 0, E(19, 29, 14, 2.6, "#4a3020") + tops.map(t => stem(t[0], 29, t[1], t[2]) + at(t[0] + t[2], t[1], t[3])).join("")
            + P("M5 33L8 50H30L33 33Z", c, c2, 1) + R(3, 29, 32, 5.5, 1.2, c, c2, 1) + P("M9 36L11 47", null, "#ffffff", 2, 0.3));
        return { w: 268, h: 82, s: plank(50) + pot(18, "#b5653a", "#6e3618", [[12, 17, -3, leaf], [19, 11, 1, bud], [26, 19, 3, flower]])
            + pot(114, "#e4dac8", "#8d806a", [[12, 14, -4, flower], [20, 20, 0, leaf], [27, 13, 3, flower]])
            + pot(210, "#4f6a8a", "#283a50", [[13, 20, -3, bud], [20, 13, 0, flower], [26, 17, 2, leaf]]) };
    },

    // ---- outside, in the window ----
    // cart: a cabbage seller's barrow: a tray on two big spoked wheels, a patched roof on thin posts, two handles
    cart: () => {
        const wheel = (x, c, d) => E(x, 70, 15, 15, "none", d, 4.4) + E(x, 70, 15, 15, "none", c, 2.6) + range(8).map(i => { const a = i * Math.PI / 4 + 0.2; return P(`M${x} 70L${n(x + 14 * Math.cos(a))} ${n(70 + 14 * Math.sin(a))}`, null, d, 1.8); }).join("") + E(x, 70, 3.2, 3.2, c, d, 1);
        const cabbage = (x, y, r) => at(x, y, E(0, 0, r, r * 0.92, "#8cbf5a", "#3f6b2a", 1) + P(`M${-r} 1Q${-r * 1.15} ${-r * 0.9} ${-r * 0.1} ${-r * 0.9}Q${-r * 0.7} 0 ${-r * 0.2} ${r * 0.9}Q${-r * 0.9} ${r * 0.8} ${-r} 1Z`, "#6ea544", "#3f6b2a", 0.8)
            + P(`M${r * 0.15} ${r * 0.85}Q${r * 0.3} 0 ${r * 0.1} ${-r * 0.8}M${r * 0.28} 0L${r * 0.75} ${-r * 0.4}M${r * 0.26} ${r * 0.4}L${r * 0.8} ${r * 0.2}`, null, "#d6ecae", 0.9));
        return { w: 104, h: 88, s: wheel(62, "#6f4a2a", "#3c2412") + P("M24 20V50M88 20V50", null, "#5a3a20", 2.6) + P("M84 20V46M30 20V46", null, "#3c2412", 1.6)
            + P("M58 18V27", null, "#4a4038", 1) + P("M53 27H63Q64 35 58 35.5Q52 35 53 27Z", "#b87440", "#5e3416", 0.9) + P("M52 27H64", null, "#dca06a", 1.3)
            + P("M14 20Q16 9 30 6L84 5Q96 9 99 20Q92 23.5 85 20Q77 23.5 70 20Q62 23.5 55 20Q47 23.5 40 20Q33 23.5 26 20Q20 23.5 14 20Z", "#a79a62", "#4c4426", 1.2)
            + P("M26 20Q27 11 34 6M55 20Q55 12 56 5.5M85 20Q84 11 78 5.5", null, "#7c7142", 1)
            + P("M36 9L48 8L50 16L38 17Z", "#8a5a44", "#4c3024", 0.8) + P("M66 12L74 10.5L75.5 17L67 18Z", "#6d8a86", "#36504c", 0.8) + P("M36.5 11.5H34.5M37.3 14.8H35.3M48.8 11H50.8M66.3 14.5H64.5M75 13H77", null, "#efe3c0", 0.8)
            + cabbage(31, 44, 7.5) + cabbage(81, 44, 7.5) + cabbage(44, 42.5, 8) + cabbage(68, 42.5, 8) + cabbage(56, 43, 8.2)
            + P("M18 50H94L90 62H24Z", "#8f6236", "#3c2412", 1.3) + P("M20 54H92.5M22.5 58H91M40 50L41 62M58 50V62M76 50L75 62", null, "#5e3c1e", 1) + P("M18 50H94", null, "#c08a54", 1.6)
            + P("M22 58L3 54", null, "#3c2412", 4) + P("M22 58L3 54", null, "#9a6a3a", 2.2) + P("M28 62V84", null, "#3c2412", 3.6) + P("M28 62V83", null, "#7c5230", 1.8) + wheel(52, "#8f6236", "#3c2412") };
    },
    // board: a green slate on an easel, the same line over and over, one for each level; the chalk on its ledge
    board: lvl => ({ w: 48, h: 56, s: P("M15 4L6 54M33 4L42 54M24 2V50", null, "#4a2e16", 4) + P("M15 4L6 54M33 4L42 54M24 2V50", null, "#a8743e", 2.2)
        + R(3, 8, 42, 32, 1.5, "#a8743e", "#4a2e16", 1) + R(6, 11, 36, 26, 0.5, "#2f5a48", "#1a362b", 1) + P("M8 35Q20 30 40 33.5", null, "#ffffff", 3, 0.07)
        + range(lvl).map(i => P(`M9 ${15.5 + i * 5.5}q1 -2.6 2 0t2 0t2 0m2 0q1 -2.6 2 0t2 0m2 0q1 -2.6 2 0t2 0t2 0t2 0m2 0q1 -2.6 2 0t2 0`, null, "#eef0e6", 1.15)).join("")
        + R(2, 40, 44, 3.4, 1, "#8a5a2c", "#4a2e16", 0.9) + R(12, 37.8, 7, 2.2, 1, "#f6f4ec") + R(29, 37, 7.5, 3, 0.5, "#3a3634") }),
    // tram: a stop in the rain: a rusty leaning pole, a round plate, a small board with a line for each level; a red
    // umbrella somebody left on it
    tram: lvl => ({ w: 52, h: 98, s: at(8, 0, P("M4 97Q5 91.5 13 91Q22 91 24 97Z", "#8b8a84", "#45443f", 1) + `<g transform="rotate(-4 14 94)">` + P("M14 94V14", null, "#3d2418", 4.4) + P("M14 94V14", null, "#8f5636", 2.6) + P("M13.3 88V80M14.6 70V58M13.4 48V42", null, "#c98556", 1)
        + E(14, 15, 13, 13, "#f0ebdd", "#4a2a1c", 1.4) + P("M1.8 18.5A13 13 0 0 0 26.2 18.5Z", "#c8402f") + P("M8 11.5H20M10.5 14.7H17.5", null, "#3c5a7c", 1.5) + E(14, 15, 13, 13, "none", "#4a2a1c", 1.4) + P("M6 24.5L8 22M22 7L20 9", null, "#7a3a22", 1.6)
        + R(4, 34, 21, 12 + lvl * 3.6, 1, "#8d8a7c", "#3a382f", 1) + R(6, 36, 17, 8 + lvl * 3.6, 0.5, "#efe9d6") + range(lvl).map(i => P(`M8 ${39 + i * 3.6}H11M13 ${39 + i * 3.6}H${[20.5, 18, 21][i % 3]}`, null, "#4c4a42", 1.1)).join("") + "</g>"
        + `<g transform="translate(-7 1) rotate(5 30 90)">` + P("M33.5 34C33.5 29.5 39 29.5 39 34", null, "#5a3418", 2.4) + P("M33.5 34V42M33.5 84V93", null, "#3a2a22", 1.8) + P("M33.5 42C30 50 27.5 62 28.5 76L31 74L33.5 85L36 74L38.5 76C39.5 62 37 50 33.5 42Z", "#c9302c", "#651412", 1) + P("M33.5 44V80M31.5 50Q30 62 31 72", null, "#8e1c1a", 0.9) + P("M35.3 50Q37 60 36.6 70", null, "#f08a7c", 1.1) + P("M29 66Q33.5 69 38.2 66", null, "#651412", 1.8) + "</g>") }),
    // bike: a low bike with high bars, a milk crate before them, somebody small deep in the hood of a blanket
    bike: () => {
        const wheel = x => E(x, 46, 13.5, 13.5, "none", "#1c1a1c", 3.6) + E(x, 46, 11.4, 11.4, "none", "#b9bec4", 1.3) + range(10).map(i => { const a = i * Math.PI / 5; return P(`M${x} 46L${n(x + 11 * Math.cos(a))} ${n(46 + 11 * Math.sin(a))}`, null, "#8e949b", 0.6); }).join("") + E(x, 46, 2, 2, "#8e949b", "#2c2c30", 0.7);
        return { w: 98, h: 62, s: wheel(17) + wheel(73) + P("M17 46H40L31 29Z M40 46L63 28L31 29", null, "#5e1410", 4.4) + P("M17 46H40L31 29Z M40 46L63 28L31 29", null, "#cf3a2c", 2.6)
            + P("M62 22L73 46M31 30L28.5 21", null, "#3c4046", 3.8) + P("M62 22L73 46M31 30L28.5 21", null, "#c3c8ce", 2) + P("M20 20.5Q24 18 37 20Q36 23.5 29 23Q22 23.5 20 20.5Z", "#26242a", "#0e0d10", 0.9)
            + P("M63 25L60 12L55 9", null, "#3c4046", 3.4) + P("M63 25L60 12L55 9", null, "#c3c8ce", 1.7) + P("M56.5 9.6L51 7.6", null, "#1c1a1c", 3.4)
            + E(40, 46, 5, 5, "#8e949b", "#2c2c30", 1) + P("M40 46L44.5 54M42 54.5H48", null, "#2c2c30", 1.9)
            + P("M64 19H92L91 35H65Z", "#26303e") + P("M64 19H92L91 35H65ZM64.5 27H91.5M71 19.5V35M78 19V35M85 19.5V35", null, "#33445c", 3.2) + P("M64 19H92L91 35H65ZM64.5 27H91.5M71 19.5V35M78 19V35M85 19.5V35", null, "#8aa4c4", 1.7)
            + P("M66 25C65.5 15 68 2 79.5 2C90 2 91.5 15 91 25Z", "#e9e4d8", "#6f6a60", 1.1) + P("M73.5 20C72 12 74.5 6.5 80 6.5C85.5 6.5 87.5 12 86 20Q80 23 73.5 20Z", "#2a2226", "#8f897c", 1)
            + P("M70.5 9Q67.8 16 68.6 24M73 4.8Q69.5 11 71.3 24M88.4 10Q90 17 88.8 24", null, "#aaa496", 1.1) + E(77.4, 13, 1.2, 1.4, "#cfe3ea") + E(82.4, 13, 1.2, 1.4, "#cfe3ea") };
    },
    // awning: a stretch of dark red canvas with a gold hem, deeper with each level
    awning: lvl => { const d = 14 + 3 * lvl; return { w: 52, h: d + 13, s: L("a", ["#6a1216", "#a32226", "#8c1a1e"], 1) + `<rect width="52" height="${d}" fill="url(#a)"/>` + P(`M26 0V${d}M0.4 0V${d}`, null, "#5a0e12", 1) + P(`M8 ${n(d * 0.3)}V${d - 2}M34 ${n(d * 0.2)}V${d - 3}`, null, "#c8484a", 1, 0.5)
        + P(`M0 ${d}H52V${d + 4}Q45.5 ${d + 15} 39 ${d + 5}Q32.5 ${d + 15} 26 ${d + 4}Q19.5 ${d + 15} 13 ${d + 5}Q6.5 ${d + 15} 0 ${d + 4}Z`, "#8c1a1e") + P(`M0 ${d + 4}Q6.5 ${d + 15} 13 ${d + 5}Q19.5 ${d + 15} 26 ${d + 4}Q32.5 ${d + 15} 39 ${d + 5}Q45.5 ${d + 15} 52 ${d + 4}`, null, "#e0b450", 1.8) + P(`M0 ${d}H52`, null, "#e0b450", 1.5) }; },
    // the small lamp under it, on a bent arm
    awninglamp: () => ({ w: 26, h: 24, s: P("M13 0V5", null, "#8a6a2c", 1.8) + P("M6 14Q6 6 13 5Q20 6 20 14Z", "#3f6a4c", "#1c3424", 1) + P("M8.5 12Q9 8 12 7", null, "#9cc4a4", 1.2) + P("M9 14H17Q16.5 20 13 20T9 14Z", "#ffe9ac", "#c79b48", 0.8) }),
    // sign: a cat asleep and a cup, each one bent glass tube
    sign: () => {
        const tube = (d, c, w) => P(d, null, c, w * 2.6, 0.22) + P(d, null, c, w) + P(d, null, "#fff6ea", w * 0.4, 0.9);
        return { w: 84, h: 34, s: R(1.2, 1.2, 81.6, 31.6, 6, "#1b1417", "#4b3a36", 1.6)
            + tube("M44 26.5H16C9 26.5 7 21 9.5 16.5L9.2 9.5L13.5 12.5H18.5L22.8 9.5L23.2 15C31 9 46 10.5 48.5 19C50.5 26 42 27.5 37.5 23.5", "#ff8a3c", 1.9)
            + tube("M12.8 18Q14 19.3 15.2 18M17.8 18Q19 19.3 20.2 18", "#ff8a3c", 1)
            + tube("M59 15H72.5Q72.5 26.5 65.7 26.5T59 15M72.5 17Q77.5 16.5 76.5 20T71 22.5", "#58d8d0", 1.7) + tube("M63 11.5Q61.5 9.5 63 7.5M68 11.5Q66.5 9.5 68 7.5", "#f47ab0", 1.4) };
    },

    // ---- inside ----
    // music: an old gramophone, a flower for its horn, somebody's paws in the dust on its box; a sleeve for each level
    music: lvl => ({ w: 108 + 8 * lvl, h: 66, s: range(lvl).map(i => `<g transform="rotate(8 ${74 + i * 8} 65)">` + R(74 + i * 8, 33, 30, 31, 1, ["#3e6a78", "#b5573a", "#d0a548", "#5d4a78", "#54764a"][i % 5], "#241814", 0.9) + E(89 + i * 8, 48.5, 7, 7, "#2a2024", "#e6d6b4", 1) + E(89 + i * 8, 48.5, 2, 2, "#e6d6b4") + "</g>").join("")
        + P("M74 52L82 50V43", null, "#33261c", 3) + P("M74 52L82 50V43", null, "#c9b48a", 1.4) + R(79.5, 37, 5, 7, 2, "#6a3a1e", "#2e1608", 0.8)
        + P("M4 62H76L73 58H7Z", "#6e3c1e", "#2e1608", 1) + R(8, 44, 64, 15, 1.5, "#9a5a2e", "#2e1608", 1) + P("M10 46H70", null, "#d09a62", 1.2) + R(13, 48, 54, 8, 1, "#87491f", "#5a2e12", 0.8)
        + [[20, 53], [27, 51], [35, 53.4], [42, 51.2]].map(q => E(q[0], q[1], 1.6, 1.3, "#dcb98a") + [-1.7, 0, 1.7].map(d => E(q[0] + d, q[1] - 1.9, 0.6, 0.7, "#dcb98a")).join("")).join("")
        + E(36, 42, 27, 4.5, "#2e6a48", "#173a26", 1) + E(36, 40.6, 24, 3.8, "#17141a", "#000000", 0.6) + P("M17 40.5Q36 45 55 40.5M21 39Q36 36.3 51 39", null, "#57535e", 0.6) + E(36, 40.5, 7, 1.4, "#c9582c") + E(36, 40.4, 1, 0.5, "#f0e6d0")
        + P("M66 43V33Q66 26 58 27L48 30", null, "#3a3024", 4) + P("M66 43V33Q66 26 58 27L48 30", null, "#c79b48", 2.2) + E(47, 35, 3.2, 3.6, "#d8dade", "#3a3c42", 0.9) + P("M47 38.5V40.5", null, "#3a3c42", 1.2)
        + P("M62 30C56 26 50 22 42 22C34 28 22 26 15 20C10 16 6 10 9 5C13 1 18 4 22 2C28 -1 33 2 38 3C44 1 48 6 47 11C50 15 56 20 66 25Z", "#c8452e", "#5c160c", 1.2)
        + P("M9 5C13 1 18 4 22 2C28 -1 33 2 38 3C44 1 48 6 47 11C48 17 45 21 42 22C36 27 27 24 23 24C18 23 15 21 15 20C10 16 6 10 9 5Z", "#e8a03c", "#5c160c", 1.2) + E(30, 13.5, 7, 6, "#5c160c") + P("M24 11L12 7M26 8.5L21 3M31 7.5L32 2.5M36 9.5L44 6.5M36.5 15L45 16M31 19.5L33 24M25.5 17.5L18 20.5", null, "#a65a1c", 1.1) + P("M12 10Q11 7 14 5.5", null, "#ffe0a0", 1.5) }),
    // bench: a park bench of pale slats, a cushion for each level; an open box of chocolates on it, a small case under it
    bench: lvl => { const w = 24 + 64 * lvl, slats = (y, t) => R(2, y, w - 4, t, 1.5, "#d6c9ac", "#5f5340", 1) + P(`M5 ${y + 1.5}H${w - 5}`, null, "#f2ead4", 1);
        const leg = x => P(`M${x} 2V62M${x - 1} 38H${x + 9}V62`, null, "#3a3a3c", 3.6) + P(`M${x} 2V62`, null, "#6a6c70", 1);
        return { w, h: 64, s: [10, w - 18].concat(lvl > 2 ? [w / 2] : []).map(leg).join("") + slats(3, 7) + slats(13, 7)
            + range(lvl).map(i => P(`M${14 + i * 64} 34Q${12 + i * 64} 26 ${20 + i * 64} 26H${68 + i * 64}Q${76 + i * 64} 26 ${74 + i * 64} 34Z`, ["#7a93a6", "#b9694e"][i % 2], "#3a2c28", 1) + P(`M${19 + i * 64} 28.5H${64 + i * 64}`, null, "#ffffff", 1.2, 0.3)).join("")
            + slats(33, 4.5) + slats(39, 4.5)
            + at(w - 40, 21, P("M1 5L-1 -4L24 -7L25 5Z", "#efe6e0", "#8a7c78", 0.9) + P("M2.5 3.5L1 -2.5L22.5 -5", null, "#d8b46a", 0.9) + P("M0 5H26L24 12H2Z", "#f6f0ea", "#8a7c78", 0.9) + [4.5, 9.5, 14.5, 19.5].map((x, i) => E(x + 0.5, 5.5, 2.3, 2, i % 2 ? "#8a4a26" : "#4a2412", "#2a1206", 0.6)).join("") + P("M11 12L13 8.5L15 12Z", "#c9304a"))
            + at(20, 46, R(0, 3, 26, 14, 1.8, "#7c5434", "#33200e", 1) + P("M9 3V0.5H17V3", null, "#33200e", 1.6) + P("M5 3V17M21 3V17", null, "#c9a46a", 1.8) + P("M1 8.5H25", null, "#33200e", 0.7)) }; },
    // price: a few wishing beans in a glass, glowing green; fuller in five steps
    price: lvl => { const c = Math.ceil(lvl / 4), spots = [[8, 24], [14, 25], [11, 20.5], [16.5, 20.5], [7, 19.5], [12, 16], [17, 16], [8, 14.5], [14, 11.5], [9.5, 10.5]];
        return { w: 24, h: 30, s: `<radialGradient id="g"><stop offset="0" stop-color="#a8ff6a" stop-opacity="0.8"/><stop offset="1" stop-color="#a8ff6a" stop-opacity="0"/></radialGradient><ellipse cx="12" cy="20" rx="12" ry="${6 + c}" fill="url(#g)"/>`
            + P("M4 5L5.5 27Q6 29 8 29H16Q18 29 18.5 27L20 5Z", "#e8f4ea", null, 0, 0.3)
            + spots.slice(0, c * 2).map((q, i) => at(q[0], q[1], P("M-3 0.5C-3 -2.2 -0.5 -2.6 0.5 -1.6C2 -2.8 4 -0.5 2.6 1.3C1 3 -2.6 3 -3 0.5Z", i % 3 ? "#7ede4a" : "#b4f47a", "#2c6a1a", 0.8), h(i) * 160)).join("")
            + P("M4 5L5.5 27Q6 29 8 29H16Q18 29 18.5 27L20 5", null, "#8fa39a", 1.1) + E(12, 5, 8, 1.6, "none", "#dbe8e0", 1.1) + P("M6.5 9L7.5 24", null, "#ffffff", 1.3, 0.7) }; },
    // tips: the adventure fund: a big jar with a picture of the falls pasted on, fuller with each level, a hammer by it
    tips: lvl => { const top = n(41 - 27 * Math.min(1, lvl / 10));
        return { w: 58, h: 46, s: P("M6 13Q6 9 10 8V6H32V8Q36 9 36 13V41Q36 45 32 45H10Q6 45 6 41Z", "#cfe6ea", null, 0, 0.35)
            + P(`M7 ${top}Q14 ${top - 2.5} 21 ${top}T35 ${top}V41Q35 44 32 44H10Q7 44 7 41Z`, "#b98a3a") + range(Math.ceil((44 - top) / 3.6)).map(r => range(5).map(i => { const y = 42.5 - r * 3.6; return y > top - 1 ? E(10 + i * 5.6 + (r % 2) * 1.6, y, 2.9, 1.5, ["#e6bd5c", "#d8d4c8", "#c98a4a"][(r * 2 + i) % 3], "#6e4c16", 0.6) : ""; }).join("")).join("")
            + `<g transform="rotate(-5 21 29)">` + R(12.5, 20, 17, 18, 0.5, "#f4ecd8", "#8a7c60", 0.8) + R(14, 21.5, 14, 12.5, 0, "#9cc8dc") + P("M14 34V26.5L18 24.5H24L28 26.5V34Z", "#7c8a4a") + P("M19.5 24.8H22.8L23.3 34H19Z", "#ffffff") + P("M20.5 26V33M22 26V33", null, "#a8cfe0", 0.6) + "</g>"
            + P("M6 13Q6 9 10 8V6H32V8Q36 9 36 13V41Q36 45 32 45H10Q6 45 6 41Z", null, "#7f9aa0", 1.2) + R(9, 2.5, 24, 4.5, 1.5, "#c9ccd0", "#5c6168", 1) + R(16, 3.8, 10, 1.6, 0.8, "#3a3c42") + P("M9 14V38", null, "#ffffff", 1.6, 0.7)
            + P("M50 45L47.5 20", null, "#4a2a12", 4.2) + P("M50 45L47.5 20", null, "#c08a50", 2.4) + P("M39.5 17Q40 14.5 43 15L45 14H51V21H45L43 20Q41 20 39.5 17Z", "#7d848c", "#2c3036", 1) + R(51, 13.5, 5, 8, 1, "#a4abb2", "#2c3036", 1) }; },
    // dream: a clasp jar with something asleep in it that gives a little light, each another colour
    dream: i => { const c = ["#8fd0ff", "#ffd27a", "#f4a0d0", "#a8f0b0", "#c8a8ff"][i % 5];
        return { w: 16, h: 38, s: `<radialGradient id="g"><stop offset="0" stop-color="${c}"/><stop offset="0.45" stop-color="${c}" stop-opacity="0.45"/><stop offset="1" stop-color="${c}" stop-opacity="0.06"/></radialGradient>` + `<path d="M2 11Q2 8.5 4 8H12Q14 8.5 14 11V34Q14 36.5 11.5 36.5H4.5Q2 36.5 2 34Z" fill="url(#g)"/>`
            + P(["M5 27Q4.5 20 8.5 17Q7 21 10 22.5Q12.5 25 9.5 28.5", "M4.5 23Q7 18 8.5 23T12 22M5.5 28.5Q8 25 10.5 28.5", "M8 30C3.5 27 5 20 8 21.5C11 20 12.5 27 8 30"][i % 3], null, "#ffffff", 1.3, 0.85) + E(5.5, 15.5, 0.7, 0.7, "#ffffff") + E(11, 18, 0.6, 0.6, "#ffffff") + E(10, 13.5, 0.5, 0.5, "#ffffff")
            + P("M2 11Q2 8.5 4 8H12Q14 8.5 14 11V34Q14 36.5 11.5 36.5H4.5Q2 36.5 2 34Z", null, "#8c9a9c", 1) + P("M4.2 12V31", null, "#ffffff", 1, 0.7) + R(2, 5.8, 12, 2.2, 0.8, "#d8763c") + P("M2.5 5.6Q2.5 2.5 5 2.5H11Q13.5 2.5 13.5 5.6Z", "#dbe6e8", "#8c9a9c", 0.9) + P("M13.5 4H15.3V12L13.5 9.5", null, "#5c6168", 1) }; },
    // table: a red checked cloth, a candle in a straw bottle, one plate of spaghetti for two
    table: () => ({ w: 94, h: 78, s: P("M47 30V68", null, "#1a1614", 6) + P("M47 30V68", null, "#4a423c", 2) + P("M26 73Q28 67 47 67T68 73Z", "#2a2523", "#120e0c", 1)
        + P("M3 20H91L87.5 37Q82 41 76 37.5Q70 41.5 63 37.5Q56 41.5 50 37.5Q43 41.5 37 37.5Q30 41.5 24 37.5Q18 41 6.5 37Z", "#f4ece0", "#5c1a16", 1.2)
        + range(8).map(i => P(`M${8 + i * 10.4} 20.6H${13.2 + i * 10.4}L${n(13.2 + i * 10.4 + (i - 4) * -0.4)} ${37.5}H${n(8 + i * 10.4 + (i - 4) * -0.4)}Z`, "#cf3a34", null, 0, 0.62)).join("") + P("M4.3 23.5H89.7L89 27.5H5ZM5.8 31.5H88.2L87.5 35.5H6.5Z", "#cf3a34", null, 0, 0.62)
        + P("M3 20H91", null, "#5c1a16", 1.6)
        + P("M63 2.5Q66 5.5 63 7.5Q60 5.5 63 2.5Z", "#ffc04a", "#e07a1c", 0.7) + P("M61.7 7.5H64.4V12H61.7Z", "#f6eedc", "#a89a7c", 0.6) + P("M60.8 11H65.3V5.8", null, null) + P("M61 11.5H65L65.5 14C68.5 15 69.5 16.5 69.5 19.5H56.5C56.5 16.5 57.5 15 60.5 14Z", "#2f5238", "#14281a", 0.8) + P("M57 15.8Q63 14.2 69 15.8L69.8 20H56.2Z", "#d8b878", "#6e5224", 0.9) + P("M59.5 16V19.8M62 15.6V20M64.5 15.6V20M67 16V19.8", null, "#9a7838", 0.7) + P("M64.3 9.5Q65.6 11 64.8 13.5", null, "#f6eedc", 1.2)
        + P("M20 17H48Q46 20.3 40 20.3H28Q22 20.3 20 17Z", "#f8f5ee", "#8d8578", 0.9) + P("M24 17Q25 11.5 34 11Q43 11.5 44 17Z", "#eec25c", "#8a5c14", 0.9) + P("M26 16.5Q27 12.5 32 13.5T38 16M30 16.5Q33 11.8 38 13.5T42 16.5M34 12Q39 11.5 41 14.5", null, "#b07c20", 0.8) + P("M29 12.7Q34 8.6 39.5 12.7Q37 14.7 34 13.8T29 12.7Z", "#c43a26", "#6a1408", 0.7) + E(31.7, 10.8, 2, 1.9, "#7c4224", "#3a1a0a", 0.7) + E(36.3, 10.4, 2, 1.9, "#7c4224", "#3a1a0a", 0.7) }),
    // pastry: the glass case: three storeys of iced choux in pale colours, one more tower a level; pink boxes, blue bows
    pastry: lvl => {
        const puff = (x, y, a, b, c, d) => E(x, y, a, b, "#d39a52", "#7a4c1c", 0.9) + P(`M${x - a * 0.96} ${y}Q${x - a} ${y - b} ${x} ${y - b}T${x + a * 0.96} ${y}Q${x + a * 0.7} ${y + b * 0.5} ${x + a * 0.45} ${y}T${x} ${y + b * 0.2}T${x - a * 0.5} ${y}Q${x - a * 0.7} ${y + b * 0.6} ${x - a * 0.96} ${y}Z`, c, d, 0.8);
        const tower = x => at(x, 0, P("M-11 46.5Q0 50 11 46.5L9 49.5H-9Z", "#fbf6ec", "#a99a7c", 0.7) + puff(0, 40, 9.5, 7, "#b9a0cf", "#6a5084") + P("M-5.5 33.5Q-3 35.5 0 34T5.5 33.5", null, "#fff8ea", 2.4) + puff(0, 28, 7, 5.5, "#f0a8b8", "#9a4e62") + P("M-4 23Q-2 24.6 0 23.4T4 23", null, "#fff8ea", 2) + puff(0, 18.7, 4.8, 4.2, "#a9d4b8", "#4e7c60") + E(0, 13.8, 1.7, 1.5, "#4a5fa8", "#26346a", 0.6));
        const box = (x, y, w, t) => R(x, y, w, t, 1, "#f2b0bd", "#9a4e62", 1) + R(x, y, w, 3.6, 1, "#f8c8d0", "#9a4e62", 0.8) + P(`M${x + w / 2} ${y}V${y + t}`, null, "#4a6cb0", 2.4) + P(`M${x + w / 2} ${y}C${x + w / 2 - 8} ${y - 7} ${x + w / 2 - 9} ${y + 1} ${x + w / 2} ${y}C${x + w / 2 + 8} ${y - 7} ${x + w / 2 + 9} ${y + 1} ${x + w / 2} ${y}Z`, "#6a8cd0", "#26346a", 0.9);
        return { w: 158, h: 112, s: R(1, 53, 156, 58, 3, "#7a4a24", "#3c2210", 1.4) + R(8, 62, 66, 42, 1.5, "#8a5830", "#3c2210", 1) + R(84, 62, 66, 42, 1.5, "#33200f", "#3c2210", 1) + P("M10 64H72M4 55.5H154", null, "#c08a54", 1.2) + E(68, 83, 2, 2, "#d8b566", "#6e4f1e", 0.8)
            + box(90, 86, 26, 17) + box(118, 88, 26, 15) + box(104, 71, 26, 15.5)
            + P("M4 52V10Q4 3 12 3H146Q154 3 154 10V52Z", "#e8f0ee", null, 0, 0.4) + P("M7 50H151", null, "#fff8ea", 2.4) + range(Math.min(5, lvl)).map(i => tower(20 + i * 29.5)).join("")
            + P("M4 52V10Q4 3 12 3H146Q154 3 154 10V52", null, "#8d8578", 2.2) + P("M3 52H155", null, "#c79b48", 2.6) + P("M14 8L8 28M22 8L10 46", null, "#ffffff", 2, 0.55) }; },
    // roaster: a small black engine that came in at midnight: boiler, brass bands, bell, chimney, the fire behind its door
    roaster: () => ({ w: 154, h: 132, s: P("M36 112L26 131M118 112L128 131", null, "#15110f", 7) + P("M18 131H140", null, "#15110f", 3)
        + P("M104 32V12L98 5H124L118 12V32Z", "#2b2a2e", "#0d0c0e", 1.4) + P("M97 5H125", null, "#c79b48", 3.2) + P("M107 14V30", null, "#6a6a72", 1.6)
        + P("M66 32Q66 20 76 20T86 32Z", "#c79b48", "#5e4216", 1.2) + P("M70 27Q71 23 75 22.5", null, "#fbe6ae", 1.6)
        + P("M40 33V14M58 33V14M38 14H60", null, "#4e3612", 3.6) + P("M40 33V14M58 33V14M38 14H60", null, "#d8b054", 1.8) + P("M49 13V16M44 27Q45 18 49 16.5Q53 18 54 27L56 29.5H42Z", "#e2bb5c", "#5e4216", 1.1) + E(49, 31, 1.7, 1.7, "#8a6420", "#4e3612", 0.6) + P("M46.5 26Q47 20.5 49 19", null, "#fff0c0", 1.3)
        + L("b", ["#5a5a62", "#2e2d32", "#1a191c", "#111012"], 1) + `<path d="M36 32H138Q146 32 146 40V104Q146 112 138 112H36Z" fill="url(#b)" stroke="#0d0c0e" stroke-width="1.4"/>` + P("M70 40H140", null, "#8d8d98", 1.6, 0.6)
        + [84, 112, 138].map(x => P(`M${x} 32V112`, null, "#5e4216", 4.6) + P(`M${x} 32.5V111.5`, null, "#d8b054", 2.8)).join("") + [76, 92, 104, 120, 130].map(x => E(x, 106, 1, 1, "#8d8d98") + E(x, 37, 1, 1, "#8d8d98")).join("")
        + E(40, 72, 34, 40, "#232226", "#0d0c0e", 1.6) + E(40, 72, 31, 37, "none", "#4c4b53", 1) + range(14).map(i => E(40 + 31 * Math.cos(i * Math.PI / 7), 72 + 37 * Math.sin(i * Math.PI / 7), 1.1, 1.1, "#8d8d98")).join("")
        + `<radialGradient id="f"><stop offset="0" stop-color="#fff2b0"/><stop offset="0.5" stop-color="#ffab3c"/><stop offset="1" stop-color="#b8340e"/></radialGradient>` + E(40, 74, 20, 20, "#3a393f", "#0d0c0e", 1.4) + `<circle cx="40" cy="74" r="15" fill="url(#f)"/>` + P("M29 84Q27 76 32 70Q33 75 36 75Q34 67 41 61Q40 69 45 71Q47 68 46.5 65Q53 73 51 84Q46 89 40 89T29 84Z", "#ff7a1e", "#c8400c", 0.8) + P("M35 86Q34 79 40 74Q45 79 45 86Q40 89 35 86Z", "#ffe27a")
        + P("M25.5 69H54.5M25 75.5H55M26.5 82H53.5M34 60V88M46 60V88", null, "#1a191c", 1.8) + E(40, 74, 15.5, 15.5, "none", "#0d0c0e", 1.6) + P("M60 70V78", null, "#d8b054", 3)
        + E(40, 46, 7, 7, "#f4efe2", "#c79b48", 2) + P("M40 46L43.5 42.5", null, "#b8340e", 1.3) }),
    // broom: one that walks by itself, a pail of coffee in each hand
    broom: i => ({ w: 48, h: 82, s: `<g transform="rotate(${[3, -3, 2][i % 3]} 24 78)">` + P("M24 50V3", null, "#4a2a12", 4.4) + P("M24 50V3", null, "#b98246", 2.6)
        + P("M23 30Q10 30 8 46M25 30Q38 30 40 46", null, "#4a2a12", 3.6) + P("M23 30Q10 30 8 46M25 30Q38 30 40 46", null, "#b98246", 1.9)
        + [8, 40].map(x => P(`M${x - 6} 53Q${x} 41 ${x + 6} 53`, null, "#3a3c42", 1.2) + P(`M${x - 6.5} 53H${x + 6.5}L${x + 5} 66H${x - 5}Z`, "#8f6236", "#33200e", 1) + P(`M${x - 6} 56.5H${x + 6}M${x - 5.3} 62.5H${x + 5.3}`, null, "#8c9198", 1.5) + E(x, 53, 6.3, 1.7, "#3a1e10", "#33200e", 0.9)).join("")
        + P("M19.5 44H28.5L29.5 53H18.5Z", "#b98246", "#4a2a12", 1) + P("M18.5 46.5H29.5M18.3 50H29.7", null, "#a8342a", 1.6)
        + P("M18.5 53H29.5C31.5 60 34 66 36.5 73L33 79.5L30 74L27.5 72L25 70L21 73L18.5 81L12 78C14 70 17 61 18.5 53Z", "#e0b85c", "#6e4c16", 1.1) + P("M21 55Q20 64 16 77M24 55V69M27 55Q28.5 65 32.5 77M22.5 56Q22 64 19.5 74M29 57Q31 65 34.5 73", null, "#a87c2c", 0.9) + "</g>" }),
    // hat: the tall blue one its owner left on a hook
    hat: () => ({ w: 36, h: 44, s: P("M18 1V6Q18 9 21 9", null, "#2a2523", 2.2) + P("M3 37C9 31 12 20 17 6Q19 4 21 6.5C23 20 27 31 33 37Q18 44 3 37Z", "#2f58b0", "#142a5c", 1.3) + P("M9 35C14 29 16 20 18.5 9", null, "#6d94e0", 1.5)
        + P("M21.5 28L22.5 30.5L25 30.7L23 32.3L23.7 34.8L21.5 33.4L19.3 34.8L20 32.3L18 30.7L20.5 30.5Z", "#f6efc8") + P("M15 23.5A3.6 3.6 0 1 0 19 27A3 3 0 0 1 15 23.5Z", "#f6efc8") + E(20, 17, 0.9, 0.9, "#f6efc8") + E(12, 34.5, 0.9, 0.9, "#f6efc8") + E(27, 36, 0.8, 0.8, "#f6efc8") }),
    // training: a white headband with a blue flower on its hook, two cloths, an open tin of wax
    training: () => ({ w: 62, h: 50, s: P("M20 1V5Q20 8 23 8", null, "#2a2523", 2.2)
        + P("M19 9L10 34L15 37L21 14M22 9L27 40L32.5 38L25 12", "#f4f1e8", "#8a857a", 1) + P("M6 13Q20 3 36 13L34.5 20.5Q20 11 7.5 20.5Z", "#fbf9f2", "#8a857a", 1.1) + P("M11 14.5Q20 9 31 14.5", null, "#d4cfc2", 1)
        + at(21, 13.8, range(5).map(i => `<g transform="rotate(${i * 72})">${P("M0 0C-3.2 -1.5 -3 -5 0 -5.2C3 -5 3.2 -1.5 0 0Z", "#3f74c8", "#1e3c78", 0.6)}</g>`).join("") + E(0, 0, 1.2, 1.2, "#f2e6a8"))
        + R(36, 41.5, 24, 3, 0.5, "#9a6433", "#4a2a12", 0.9) + P("M39 41V36H56Q58.5 38.5 56 41Z", "#d86a3a", "#6e2c10", 0.9) + P("M39 38.5H56.5", null, "#6e2c10", 0.7) + P("M40 36V31.5H55Q57.5 33.7 55 36Z", "#e8c45c", "#7a5c14", 0.9) + P("M40 33.7H55.5", null, "#7a5c14", 0.7)
        + R(42, 24.5, 12, 7, 1, "#5f8a6a", "#1f3c28", 0.9) + E(48, 24.5, 6, 1.7, "#f2dfa0", "#1f3c28", 0.9) + P("M44.5 27V30", null, "#b4d4bc", 1.2) }),
    // card: a golden ticket, a hole punched for every second level
    card: lvl => ({ w: 44, h: 28, s: `<g transform="rotate(-6 22 14)">` + `<linearGradient id="o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset="0.35" stop-color="#e8b838"/><stop offset="0.6" stop-color="#fbe088"/><stop offset="1" stop-color="#b8801c"/></linearGradient>`
        + `<path d="M3 5H34L41 12V24H3V21.5Q5.5 20.5 5.5 18.5T3 15.5V13.5Q5.5 12.5 5.5 10.5T3 7.5Z" fill="url(#o)" stroke="#6e4c0c" stroke-width="1"/>` + P("M34 5V12H41Z", "#fdf2c0", "#6e4c0c", 0.8) + P("M8 8H31V11M8 8V21H38V15", null, "#a8741c", 0.8) + P("M12 22L20 6M25 22L29 13", null, "#fffbe0", 1.3, 0.6)
        + range(Math.floor(lvl / 2)).map(i => E(11.5 + (i % 5) * 5.5, 12.5 + Math.floor(i / 5) * 5, 1.4, 1.4, "#2a1c0c")).join("") + "</g>" }),
    // queue: two brass posts with a red cord between them, a dark runner before them with a pair of soles for each level
    queue: lvl => ({ w: 128, h: 80, s: P("M12 18Q64 46 116 18", null, "#4c0c10", 6) + P("M12 18Q64 46 116 18", null, "#b0262c", 3.8) + P("M14 18Q64 44 114 18", null, "#e4686a", 1)
        + [12, 116].map(x => E(x, 58, 9, 2.6, "#8a6420", "#3e2c0a", 1) + P(`M${x} 57V14`, null, "#3e2c0a", 5) + P(`M${x} 57V14`, null, "#d8b054", 3.2) + P(`M${x - 0.8} 54V17`, null, "#fff0c0", 1) + E(x, 12, 4, 4, "#d8b054", "#3e2c0a", 1) + E(x - 1.2, 10.8, 1.2, 1.2, "#fff0c0")).join("")
        + P("M8 64H120L124 79H4Z", "#33242a", "#170f12", 1) + P("M10.5 66H117.5M7 77H121", null, "#a8823c", 1)
        + range(lvl).map(i => at(22 + i * 21, 71.4, [-3.4, 3.4].map(d => E(d, -2, 2.4, 2.9, "#f6ecd0") + E(d, 3.4, 1.8, 1.6, "#f6ecd0")).join(""))).join("") }),

    // ---- on the bar ----
    // doser: a white kitchen grinder that runs on scraps: a clear lid, a lever that locks it, a banana peel sticking out
    doser: () => ({ w: 74, h: 62, s: P("M15 20H51L48 7Q47 4 44 4H22Q19 4 18 7Z", "#dfe9ee", null, 0, 0.5) + P("M22 20Q24 13 33 12.5T44 20Z", "#6a4226") + P("M26 17L29 14.5M33 16.5L37 14.5M38 18L41 16.5", null, "#3c2212", 1.6)
        + P("M39 14C41 5 47 1 54 3C50 5.5 48 8.5 47.5 12C52 9 59 9.5 63 14C57 13.5 52 15 48 18.5Z", "#f4d23a", "#6e5410", 1.1) + P("M43 12.5Q45.5 6.5 51 4.5M46.5 15Q52 11.5 58 12", null, "#fbeb9a", 1.1) + P("M53.5 2.5L55.5 3.8", null, "#3c2a10", 1.8)
        + P("M15 20H51L48 7Q47 4 44 4H22Q19 4 18 7Z", null, "#8c9aa2", 1.2) + P("M21 17L23 8", null, "#ffffff", 1.7, 0.9)
        + P("M12 26H54L51 57Q50.5 60.5 47 60.5H19Q15.5 60.5 15 57Z", "#f1f0ea", "#6a6a66", 1.3) + P("M18 30L20 56", null, "#ffffff", 3) + P("M47.5 30L45.5 57", null, "#c9c8c0", 3.5) + R(10.5, 19.5, 45, 7, 2, "#2c2e34", "#101114", 1) + P("M13 21.5H53", null, "#6c707a", 1)
        + P("M56 23H63V36", null, "#101114", 4.4) + P("M56 23H63V36", null, "#8c9198", 2.4) + R(60, 34, 6, 10, 2, "#c8342c", "#5c120e", 1) + R(24, 40, 18, 9, 1.5, "#2c2e34", "#101114", 0.9) + E(29, 44.5, 1.7, 1.7, "#7ede4a") + E(33.5, 44.5, 1.7, 1.7, "#ffd24a") + E(38, 44.5, 1.7, 1.7, "#e8503c") }),
    // gauge: the wasteland's own counter: a yellow case round the machine's dial (its glass is 84 wide, in the middle)
    gauge: () => ({ w: 116, h: 104, s: P("M8 6H108Q112 6 112 10V96Q112 100 108 100H8Q4 100 4 96V10Q4 6 8 6Z", "#e8bc2c", "#5c460c", 1.6) + P("M7 11H109", null, "#fbe282", 2) + P("M7 95H109", null, "#a8821a", 2.4)
        + P("M4 30L9 27L8 33L12 36L4 42ZM112 66L106 70L108 75L112 76ZM92 100L95 96L101 97L103 100Z", "#6b6a62") + P("M14 90L24 93M100 20L106 29M98 23L103 31", null, "#8a6a14", 1)
        + [[11, 13], [105, 13], [11, 91], [105, 91]].map(q => E(q[0], q[1], 3, 3, "#8c9198", "#33353a", 0.9) + P(`M${q[0] - 1.7} ${q[1] - 1}L${q[0] + 1.7} ${q[1] + 1}`, null, "#33353a", 0.9)).join("")
        + E(58, 52, 45, 45, "#1e1f22", "#08090a", 1.2) }),
    // glass: what the years did to the dial's glass, over the needle
    glass: () => ({ w: 84, h: 84, s: P("M18 58L31 47M21 60L29 53.5M55 22L63 33M58 21.5L62 27", null, "#ffffff", 1, 0.55) + P("M66 60L60 55L61.5 50L56 47M60 55L55.5 57.5", null, "#6c6a60", 0.8, 0.7) }),
    // frother: a clumsy helper arm on the machine's corner, its three fingers on the steam knob
    frother: () => { const seg = (x, y, a, b, w) => P(`M${x} ${y}L${a} ${b}`, null, "#2c3036", w + 2.4) + P(`M${x} ${y}L${a} ${b}`, null, "#9aa2aa", w) + P(`M${x} ${y}L${a} ${b}`, null, "#d4dadf", w * 0.25);
        const joint = (x, y, a) => E(x, y, a, a, "#6f777f", "#2c3036", 1.3) + E(x, y, a * 0.42, a * 0.42, "#e0a030", "#5e4010", 0.8);
        return { w: 76, h: 128, s: P("M48 110H72V124H48Z", "#4b5158", "#1e2125", 1.3) + P("M52 114H68", null, "#8c949c", 1.4) + P("M58 104Q74 90 70 62T56 20", null, "#1e2125", 2.4)
            + seg(60, 108, 66, 54, 8) + seg(66, 54, 34, 18, 7) + seg(34, 18, 18, 60, 5.5) + P("M61 78L50 42", null, "#2c3036", 4) + P("M61 78L50 42", null, "#c8553a", 2.2)
            + joint(60, 108, 7.5) + joint(66, 54, 7) + joint(34, 18, 6) + R(11, 58, 14, 9, 2, "#6f777f", "#2c3036", 1.2)
            + P("M13 66L6 77L10 88M23 66L29 77L25 88M18 67V80", null, "#2c3036", 5) + P("M13 66L6 77L10 88M23 66L29 77L25 88M18 67V80", null, "#aab2b9", 2.8) + E(6, 77, 1.5, 1.5, "#2c3036") + E(29, 77, 1.5, 1.5, "#2c3036")
            + P("M10 88L11.5 90.5M25 88L23.5 90.5M18 80V83", null, "#3a3634", 4) }; },
    // machine: the second one has grown into a castle: a boiler of odd plates, two crooked chimneys, a balcony, a turret
    machine: () => ({ w: 136, h: 104, s: P("M30 44L27 22L31 10L40 9L39 20L43 42Z", "#5f6468", "#24272a", 1.3) + P("M27 12L44 8", null, "#24272a", 4.2) + P("M27 12L44 8", null, "#8a5a3a", 2.2) + P("M28.5 26L39.5 24", null, "#a9785a", 1.8)
        + P("M88 40L93 20L88 8L97 6L103 19L100 42Z", "#7a5a44", "#2c1c12", 1.3) + P("M85 9L100 4.5", null, "#24272a", 4.2) + P("M85 9L100 4.5", null, "#8c9198", 2.2) + P("M92 24L102 24", null, "#b98a62", 1.8)
        + P("M52 40V26H74V40Z", "#c9b48a", "#3a2c1a", 1.2) + P("M48 27L63 11L78 27Z", "#a8483a", "#45140e", 1.3) + P("M55 22.5H71M59 18H67", null, "#d67a62", 1) + P("M59 39V33Q63 28.5 67 33V39Z", "#ffd27a", "#3a2c1a", 1) + P("M63 11V5", null, "#24272a", 1.3)
        + P("M10 102Q2 92 6 74Q6 48 30 42Q62 32 98 40Q128 44 129 72Q134 92 126 102Z", "#8c8378", "#2c2620", 1.5)
        + P("M10 72Q12 50 32 44L40 66L34 84L8 84Z", "#a8765a", "#45281a", 1.1) + P("M40 66L32 44Q52 37 70 38L72 62Z", "#6f7d80", "#2a3234", 1.1) + P("M72 62L70 38Q96 37 106 44L102 68Z", "#b5a078", "#4c3e22", 1.1) + P("M102 68L106 44Q126 50 127.5 74L124 84L98 82Z", "#7c6a5e", "#33261e", 1.1)
        + P("M8 84L34 84L40 102H10Q6 96 7 84Z", "#5f6c6e", "#262e30", 1.1) + P("M98 82L124 84L130 86Q131 96 126 102H94Z", "#9a5a42", "#40200f", 1.1)
        + [[14, 72], [17, 62], [24, 53], [31, 49], [36, 66], [31, 79], [44, 62], [42, 48], [54, 42], [66, 42], [68, 58], [76, 43], [88, 41.5], [100, 46], [98, 64], [77, 59], [110, 52], [119, 61], [121, 78], [103, 78], [14, 90], [30, 90], [34, 98], [102, 90], [122, 92], [100, 98]].map(q => E(q[0], q[1], 1.1, 1.1, "#e4dccb", "#3a322a", 0.5)).join("")
        + E(67, 78, 17, 15, "#3a3432", "#1a1614", 1.4) + E(67, 78, 12.5, 11, "#ffb04a", "#1a1614", 1.2) + P("M59 84Q58 77 62 73Q63 77 65 77Q64 70 69 67Q69 73 72 75Q77 79 74 85Q67 89 59 84Z", "#ff7a24") + P("M64 86Q63 80 67 77Q71 81 70 86Z", "#ffe27a") + P("M67 67V89M55 78H79", null, "#1a1614", 1.6)
        + P("M86 72H116V75H86Z", "#6e4a2a", "#2c1a0c", 1) + P("M88 72V63M94 72V63M100 72V63M106 72V63M112 72V63M86.5 63H114", null, "#2c1a0c", 2.4) + P("M88 72V63M94 72V63M100 72V63M106 72V63M112 72V63M86.5 63H114", null, "#c08a54", 1.1) + P("M90 75L93 81M112 75L109 81", null, "#2c1a0c", 1.6) })
};
const src = (id, lvl, dim) => {
    const a = art[id](lvl || 0), k = dim || 0;
    const s = k ? a.s.replace(/#[0-9a-f]{6}/g, c => "#" + [7 * 2.55, 3 * 2.55, 2 * 2.55].map((to, i) => { const v = parseInt(c.slice(1 + i * 2, 3 + i * 2), 16); return Math.round(v + (to - v) * k).toString(16).padStart(2, "0"); }).join("")) : a.s;
    return "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${a.w} ${a.h}" width="${a.w}" height="${a.h}">${s}</svg>`);
};
