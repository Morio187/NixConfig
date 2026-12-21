.pragma library

// The café cat's moves: each is a list of steps for the rig in Cat.qml. A step sets rig parts, moves
// them over d ms (at most 280, the motion ceiling), then holds for h ms; e picks the curve (out, in,
// over, lin). Numbers are the cat's own pixels (30 × 16, facing left); the island's rim is y 11, the
// screen's top edge y 1. After the last step the cat settles back into `rest`.

const rest = {
    bx: 0, by: 0, rot: 0, face: 1,                 // the whole cat: shift, tilt (written for face 1; a step with rotAbs: true gives it as is), turned round (-1)
    sx: 1, sy: 1,                                  // the body, from the haunch
    hx: 0, hy: 0, hr: 0,                           // the head, from where it rests on its paws
    earL: 0, earR: 0,                              // degrees; flat is earL < 0, earR > 0
    eyes: "shut", look: 0, lookY: 0,               // see eyeLayers; look -1 left .. 1 right
    mouth: 0, tongue: 0,
    paw: 70, pawO: 0, pawX: 0, pawY: 0, reach: 8,  // the raised front paw, hung from the shoulder
    fa: 0, fb: 0, feet: 0, feetO: 1,               // the front paws under the chin
    tailUp: 0, tail: 0, flick: 0,                  // raised tail and its swing; the curled tip's lift
    sit: 0, scratch: 0,                            // sat on its folded hind legs; that hind leg up behind the ear
    stand: 0, stride: 0, gallop: false,            // up on four legs, their swing in degrees; front and back pairs together
    gait: 0, gaitLen: 7,                           // procedural legs (CafeCat): on for a walk, swung by the distance covered, gaitLen a step
    free: false,                                   // hanging off the rim, below it, where the clipper would cut it
    poke: "", pokeR: 0,                            // a thing on the bar it is touching (see spots in Bar.qml), and how far that tilts
    p1: "", p1x: 0, p1y: 0, p1r: 0, p1s: 1, p1o: 0, p1f: 1, // two props, see propLayers; f -1 flips one
    p2: "", p2x: 0, p2y: 0, p2r: 0, p2s: 1, p2o: 0, p2f: 1,
    wing: 0                                        // wings, for the skins that have them (Skins.js); up is negative
};

function R(n, steps) {
    let r = [];
    for (let i = 0; i < n; i++)
        r = r.concat(steps);
    return r;
}
// a prop appears at x, y (scale s, flipped by f -1) and fades in where it is
function put(p, kind, x, y, s, r, f) {
    const o = { d: 0 };
    o[p] = kind; o[p + "x"] = x; o[p + "y"] = y; o[p + "s"] = s ?? 1; o[p + "r"] = r ?? 0; o[p + "o"] = 0; o[p + "f"] = f ?? 1;
    return o;
}
// a prop drifts away to x, y and fades out
function gone(p, x, y, d) {
    const o = { d: d ?? 280 };
    o[p + "x"] = x; o[p + "y"] = y; o[p + "o"] = 0;
    return o;
}
// a heart rises off the cat's head
function heart(p) {
    const a = put(p, "heart", 5, 9, 0.5);
    const b = { d: 280 }; b[p + "o"] = 1; b[p + "x"] = 2; b[p + "y"] = 6; b[p + "s"] = 0.9;
    return [a, b, gone(p, -1, 3)];
}
const blink = [{ eyes: "shut", d: 0, h: 110 }, { eyes: "open", d: 0 }];
const wiggle = R(4, [{ d: 70, sx: 1.05, bx: 0.6 }, { d: 70, sx: 1, bx: 0 }]);
const walk = x => [{ d: 280, bx: x, sy: 0.96, e: "lin" }, { d: 70, sy: 1 }];

// flutter a flying prop along points, flapping (its scale) as it goes
function flight(p, pts, s) {
    return pts.map((q, i) => {
        const o = { d: 280, e: "lin" };
        o[p + "x"] = q[0]; o[p + "y"] = q[1]; o[p + "s"] = i % 2 ? s : s * 0.7; o[p + "o"] = 1;
        if (q[2] !== undefined) o.look = q[2];
        if (q[3] !== undefined) o.lookY = q[3];
        return o;
    });
}

const moves = [
    // ---- asleep ----
    { n: "snore bubble", s: [put("p1", "bubble", 1.4, 12.6, 0.2), { d: 280, p1o: 1, p1s: 0.6, sy: 1.04, h: 200 }, { d: 280, p1s: 0.4, sy: 1, h: 200 },
        { d: 280, p1s: 0.9, sy: 1.04, h: 200 }, { d: 280, p1s: 0.6, sy: 1, h: 200 }, { d: 280, p1s: 1.3, sy: 1.04, h: 300 },
        { d: 70, p1s: 1.8, p1o: 0, sy: 1 }, { eyes: "winkL", d: 0, h: 700 }, { eyes: "shut", d: 0, h: 200 }] },
    { n: "Zzz", s: [put("p1", "z", 1, 9, 0.6), { d: 280, p1o: 1, p1x: -1, p1y: 7.5 }, { d: 280, p1x: -3, p1y: 6, p1s: 0.8 },
        put("p2", "z", 1, 9, 0.8), gone("p1", -5, 4), { d: 280, p2o: 1, p2x: -1, p2y: 7 }, { d: 280, p2x: -4, p2y: 5, p2s: 1 }, gone("p2", -7, 3)] },
    { n: "deep sigh", s: [{ d: 650, sy: 1.08, sx: 0.98, h: 250 }, { d: 550, sy: 0.95, sx: 1.01 }, { d: 280, sy: 1, h: 400 }] },
    { n: "shivers", when: c => c.cold, s: [{ d: 120, earL: -20, earR: 20, sx: 0.95 }].concat(R(8, [{ d: 70, rot: 1 }, { d: 70, rot: -1 }]), [{ d: 120, rot: 0, h: 800 }]) },
    { n: "paw over its eyes", s: [{ d: 0, paw: 100, pawX: 4.5, pawY: -1, reach: 5.5 }, { d: 200, pawO: 1, h: 2800 }] },
    // ---- awake and watching ----
    { n: "slow blink", s: [{ eyes: "half", d: 0, h: 900 }, { eyes: "shut", d: 0, h: 700 }, { eyes: "half", d: 0, h: 800 }, { eyes: "shut", d: 0, h: 500 }, { eyes: "half", d: 0, h: 300 }].concat(heart("p1")) },
    { n: "watches a fly", s: [put("p1", "fly", -14, 3, 0.8), { eyes: "open", d: 0 }].concat(flight("p1", [[-6, 6, -1, 0], [-2, 3, -0.6, -1], [-10, 4, -1, -1], [-4, 8, -1, 0], [-12, 7, -1, 0], [-7, 2, -1, -1]], 1), [gone("p1", -22, 1), { eyes: "half", d: 0, h: 400 }]) },
    { n: "startled by nothing", s: [{ d: 70, eyes: "wide", by: -2, earL: -30, earR: 30, sx: 1.08, sy: 1.1 }, { d: 200, by: 0, h: 900 }, { d: 200, sx: 1, sy: 1, earL: 0, earR: 0, eyes: "open", h: 600 }, { eyes: "half", d: 0, h: 500 }] },
    { n: "head tilt", s: [{ eyes: "open", d: 200, hr: 14, earL: 10, earR: -15, h: 300 }, put("p1", "q", 0, 7, 0.8), { d: 200, p1o: 1, p1y: 6, h: 1100 }, { d: 200, p1o: 0, hr: 0, h: 300 }] },
    // ---- grooming ----
    { n: "big yawn", s: [{ d: 450, hy: -1, hr: -5, earL: -12, earR: 12, mouth: 0.45, sy: 1.03, eyes: "squint" }, { d: 420, hy: -2.2, hr: -14, earL: -25, earR: 25, mouth: 1.6, tongue: 1, sy: 1.05, h: 650 }, { d: 200, mouth: 0, tongue: 0, hr: 0, hy: 0, sy: 1, earL: 0, earR: 0 }, { d: 70, tongue: 1, mouth: 0.3 }, { d: 120, tongue: 0, mouth: 0 }] },
    { n: "licks a paw", s: [{ d: 0, paw: 112, pawX: 3.2, pawY: 5.2, reach: 5 }, { d: 200, pawO: 1, hy: -1.2, hr: 4, eyes: "shut" }].concat(R(4, [{ d: 120, mouth: 0.35, tongue: 1, hr: 7, hy: -0.6 }, { d: 140, mouth: 0, tongue: 0, hr: 3, hy: -1.2 }])) }, // the tongue comes down to the paw held under its chin, the head dipping with each lick
    { n: "washes its face", s: [{ d: 0, paw: 125, pawX: 2.5, pawY: 2, reach: 5.5 }, { d: 200, pawO: 1, hy: -1.5, eyes: "shut" }].concat(R(3, [{ d: 200, paw: 160, pawY: -1, hr: -8 }, { d: 200, paw: 120, pawY: 2, hr: 4 }])) },
    { n: "washes behind an ear", s: [{ d: 0, paw: 150, pawX: 3, pawY: 0, reach: 6 }, { d: 200, pawO: 1, hy: -1, hr: -10, eyes: "squint" }].concat(R(4, [{ d: 120, paw: 175, earL: -25 }, { d: 120, paw: 150, earL: 0 }])) },
    { n: "scratches an ear", s: [{ d: 160, eyes: "open", sy: 0.96 }, { d: 450, sit: 1, sy: 1, hy: -0.8 }, { d: 280, scratch: 1, hr: 14, earR: 25, eyes: "squint" }]
        .concat(R(8, [{ d: 70, scratch: 0.8 }, { d: 70, scratch: 1 }]), [{ d: 260, scratch: 0, hr: 0, earR: 0, eyes: "open", h: 200 }, { d: 450, sit: 0, hy: 0 }]) },
    { n: "sneeze", s: [{ d: 280, hy: -1.5, hr: -10, eyes: "squint", mouth: 0.3, h: 250 }, put("p1", "spray", 0, 12, 0.6), { d: 70, hy: 0.5, hx: -1.5, hr: 6, mouth: 0.6, p1o: 1, p1x: -2, p1s: 1 }, gone("p1", -5, 12, 200), { d: 200, hx: 0, hy: 0, hr: 0, mouth: 0, eyes: "open", h: 500 }].concat(blink) },
    { n: "hiccups", s: R(3, [{ d: 70, by: -1.5, sy: 1.05, eyes: "wide" }, { d: 120, by: 0, sy: 1, eyes: "open", h: 900 }]) },
    { n: "shakes itself off", s: [{ eyes: "squint", d: 0 }].concat(R(6, [{ d: 70, rot: -3, sx: 1.03, earL: -20 }, { d: 70, rot: 3, sx: 0.97, earR: 20 }]), [{ d: 120, rot: 0, sx: 1, earL: 0, earR: 0, eyes: "open", h: 400 }]) },

    // ---- stretches and poses ----
    { n: "stretch", s: [{ eyes: "squint", d: 120, sx: 0.97, sy: 1.03 }, { eyes: "open", d: 750, sx: 1.18, sy: 0.8, hy: -2, hx: -3, feet: -7, h: 500 }, { d: 280, sx: 1.21, feet: -7.6, eyes: "squint", h: 250 }, { d: 600, sx: 1, sy: 1, hy: 0, hx: 0, feet: 0, eyes: "open", h: 400 }] },
    { n: "arches its back", s: [{ eyes: "open", d: 550, sy: 1.25, sx: 0.92, hy: 0.6, earL: -10, earR: 10, flick: 15, h: 1200 }] },
    { n: "loaf", s: [{ d: 450, feetO: 0, sx: 0.94, sy: 1.06, hy: -0.5, eyes: "half", h: 3500 }] },
    { n: "flops on its side", s: [{ d: 160, sy: 1.04, hy: -0.5 }, { d: 420, e: "in", rot: -6, sy: 0.88, sx: 1.06, hr: -28, hy: 1, earL: -20, h: 2500 }] },
    { n: "circles, settles", s: [{ eyes: "open", d: 0 }].concat(R(2, [{ d: 200, face: -1 }, { d: 200, face: 1 }]), [{ d: 280, sy: 0.94, eyes: "half", h: 300 }, { d: 200, sy: 1 }]) },
    { n: "reaches a paw out", s: [{ d: 0, paw: 70, reach: 8 }, { d: 200, pawO: 1, paw: 80, eyes: "half" }, { d: 280, paw: 88, pawX: -1, h: 700 }, { d: 200, paw: 75, pawX: 0 }] },
    { n: "downward cat", s: [{ eyes: "open", d: 600, sy: 1.2, sx: 1.05, hy: 1, hx: -2, feet: -4, earL: -10, h: 1000 }] },
    { n: "sprawls", s: [{ d: 600, sx: 1.25, sy: 0.86, feet: -5, hx: -3, hy: 0.8, hr: -6, eyes: "happy", h: 3000 }] },
    { n: "sits up", s: [{ eyes: "open", d: 160, sy: 0.96, hy: 0.5 }, { d: 520, sit: 1, sy: 1, hy: -0.8, h: 2500 }, { d: 450, sit: 0, hy: 0 }] },
    { n: "sunbathes", when: c => c.day && c.weather === "clear", s: [put("p1", "sparkle", 20, 5, 0.6), { d: 280, p1o: 1, eyes: "happy", sx: 1.1, sy: 0.9, h: 300 }, { d: 280, p1s: 0.9, p1x: 22, h: 600 }, { d: 280, p1o: 0, h: 1800 }] },
    { n: "melts", s: [{ d: 280, sy: 0.8, sx: 1.15, hy: 1.5, hr: -8, h: 400 }, { d: 280, sy: 0.68, sx: 1.25, hy: 2.5, eyes: "happy", h: 2500 }] },
    // ---- play ----
    { n: "bats at the clock", s: [{ d: 200, face: -1, eyes: "open" }, { d: 0, paw: 70, reach: 8 }, { d: 120, pawO: 1, paw: 95 }, { d: 70, paw: 60 }, { d: 70, paw: 95 }, { d: 120, paw: 70, h: 300 }, { d: 120, pawO: 0 }, { d: 200, face: 1 }] },
    { n: "rubs the clock", s: [{ d: 200, face: -1, eyes: "happy" }].concat(R(2, [{ d: 120, hx: -1.5, hr: -10 }, { d: 200, hx: 0, hr: 0, h: 200 }]), [{ d: 200, face: 1 }]) },
    { n: "knocks a bean off", s: [put("p1", "bean", -4, 9.6, 1, 90), { d: 200, p1o: 1, eyes: "open", look: -1, h: 500 }, { eyes: "half", d: 0, h: 500 }, { d: 0, paw: 70, reach: 8 }, { d: 120, pawO: 1, paw: 86 },
        { d: 200, p1x: -9, p1r: -110, paw: 70 }, { d: 280, p1x: -13, p1y: 30, p1r: -300, p1o: 0, e: "in", pawO: 0, eyes: "happy", look: 0, h: 800 }] },
    { n: "pushes the coffee off", s: [put("p1", "cup", -5, 9.6), { d: 200, p1o: 1, eyes: "open", h: 700 }, { d: 0, eyes: "half", look: -1, h: 600 }, { d: 0, paw: 70, reach: 8 }, { d: 200, pawO: 1, paw: 78, h: 400 },
        { d: 280, paw: 82, p1x: -6, h: 300 }, { d: 280, paw: 86, p1x: -7.5, p1r: -15, h: 200 }, { d: 280, p1x: -10, p1y: 30, p1r: -120, p1o: 0, e: "in", paw: 70 }, { d: 120, pawO: 0, eyes: "happy", look: 0, h: 1000 }] },
    { n: "chases its tail", s: [{ eyes: "wide", d: 0 }].concat(R(3, [{ d: 120, face: -1, bx: -1 }, { d: 120, face: 1, bx: 0 }]), [{ eyes: "dizzy", d: 0, h: 1000 }]) },
    { n: "pounces on a fly", s: [put("p1", "fly", -9, 7, 0.8), { d: 200, p1o: 1, eyes: "slit", look: -1, earL: 8, earR: -8 }].concat(wiggle, [{ d: 200, bx: -9, by: -2, sx: 1.15, sy: 0.9, p1x: -14, p1y: 3 }, { d: 120, by: 0, sx: 1, sy: 1 }, gone("p1", -25, 1), { eyes: "open", d: 0, h: 800 }], walk(-4), walk(0)) },
    { n: "chases the red dot", s: [put("p1", "laser", -6, 10.4), { d: 120, p1o: 1, eyes: "slit", look: -1 }, { d: 200, p1x: -16, h: 200 }, { d: 200, bx: -8, h: 150 }, { d: 120, p1x: -4 }, { d: 200, bx: -2, h: 200 },
        { d: 120, p1x: -20 }, { d: 280, bx: -12, by: -1.5 }, { d: 120, by: 0, p1x: 18, p1y: 8 }, { d: 200, face: -1, eyes: "wide", h: 500 }, { d: 70, p1o: 0 }, { d: 200, face: 1, eyes: "open" }].concat(walk(-6), walk(0)) },
    { n: "plays with yarn", s: [put("p1", "yarn", -30, 9.2), { d: 280, p1o: 1, p1x: -15, p1r: 360, e: "lin" }, { d: 280, p1x: -5, p1r: 600, eyes: "wide", look: -1 }, { d: 0, paw: 70, reach: 8 }, { d: 120, pawO: 1, paw: 88 },
        { d: 280, p1x: -22, p1r: 200, paw: 70, eyes: "happy" }, { d: 280, p1x: -35, p1r: -100, p1o: 0, pawO: 0, h: 600 }] },
    { n: "a mouse runs by", s: [put("p1", "mouse", -40, 9.8), { d: 280, p1o: 1, p1x: -22, e: "lin" }, { d: 280, p1x: -8, e: "lin" }, { d: 70, eyes: "wide", earL: 10, earR: -10, look: -1, h: 300 },
        { d: 280, p1x: -45, p1o: 0, e: "in" }, { d: 200, bx: -6, by: -1.5 }, { d: 120, by: 0, eyes: "open", h: 900 }].concat(walk(0)) },
    { n: "a butterfly lands on it", s: [put("p1", "butterfly", -14, 4, 0.8), { eyes: "open", d: 0 }].concat(flight("p1", [[-8, 3, -1, -1], [-2, 5, -1, -1], [4, 3, 0, -1], [7.5, 5.6, 0, -1]], 0.8), [{ d: 120, p1s: 0.55, eyes: "wide", h: 1500 }], flight("p1", [[0, 2, -1, -1], [-8, 4, -1, 0]], 0.8), [gone("p1", -16, 2), { eyes: "open", d: 0, h: 400 }]) },
    { n: "the wand toy", s: [put("p1", "wand", -3, 1, 1, 30), { d: 200, p1o: 1, eyes: "wide", look: -1, lookY: -1 }, { d: 280, p1r: -25 }, { d: 280, p1r: 20 }, { d: 0, paw: 70, reach: 8 },
        { d: 120, pawO: 1, paw: 110, p1r: -10 }, { d: 120, paw: 70, p1r: 35 }, { d: 280, p1r: -15 }, { d: 120, paw: 115, p1r: 30 }, { d: 120, paw: 70 }, { d: 280, p1y: -9, p1o: 0, pawO: 0, eyes: "open", lookY: 0 }] },
    { n: "pops a bubble", s: [put("p1", "bubble", -20, 5, 1.3), { d: 280, p1o: 1, p1x: -12, p1y: 6, e: "lin" }, { d: 280, p1x: -5, p1y: 8, eyes: "wide", look: -1, e: "lin" }, { d: 0, paw: 70, reach: 8 }, { d: 120, pawO: 1, paw: 92 },
        { d: 70, p1s: 2, p1o: 0, eyes: "squint" }, { d: 120, paw: 70, pawO: 0 }].concat(R(2, [{ d: 70, hr: -10 }, { d: 70, hr: 10 }]), [{ d: 120, hr: 0, eyes: "open", h: 500 }]) },
    { n: "zoomies", s: [{ eyes: "wide", earL: -20, earR: 20, tailUp: 1, d: 120 }, { d: 200, bx: -30, e: "in" }, { d: 120, face: -1 }, { d: 200, bx: 0 }, { d: 120, face: 1 }, { d: 200, bx: -20 }, { d: 120, face: -1 }, { d: 200, bx: 0 }, { d: 120, face: 1, earL: 0, earR: 0, tailUp: 0, eyes: "open" }]
        .concat(R(3, [{ d: 120, mouth: 0.3, tongue: 1, sy: 1.04 }, { d: 120, mouth: 0.2, sy: 1 }])) },
    { n: "wiggles, then doesn't", s: [{ eyes: "slit", d: 120, look: -1, earL: 8, earR: -8 }].concat(wiggle, wiggle, [{ eyes: "half", look: 0, earL: 0, earR: 0, d: 200, h: 400 }, { d: 0, paw: 125, pawX: 2.5, pawY: 2, reach: 5.5 }, { d: 200, pawO: 1, hy: -1.5 }],
        R(2, [{ d: 120, mouth: 0.3, tongue: 1 }, { d: 120, mouth: 0, tongue: 0 }])) },
    { n: "brings a gift", s: [{ eyes: "open", d: 0 }].concat(walk(-14), walk(-28), walk(-40), [put("p1", "feather", -37, 13.4, 0.8, 30), { d: 120, p1o: 1 }, { d: 200, face: -1, p1x: -14 }],
        [{ d: 280, bx: -26, p1x: 0, sy: 0.96, e: "lin" }, { d: 280, bx: -12, p1x: 14, e: "lin" }, { d: 280, bx: 0, p1x: 26, sy: 1, e: "lin" }, { d: 200, p1y: 10.4, p1r: 80, eyes: "happy", h: 1500 }, { d: 200, face: 1 }, { d: 280, p1o: 0, h: 300 }]) },
    { n: "plays with its own tail", s: [{ eyes: "wide", look: -0.3, lookY: 1, d: 0 }, { d: 0, paw: 70, reach: 8 }].concat(R(3, [{ d: 120, flick: 20 }, { d: 70, pawO: 1, paw: -25 }, { d: 120, flick: 0, paw: 15, h: 200 }]), [{ d: 120, pawO: 0, eyes: "happy" }]) },
    { n: "catches a snowflake", when: c => c.weather === "snow" || c.month === 11 || c.month <= 1, s: [put("p1", "snow", -3, 1, 0.7), { eyes: "open", d: 0 }].concat(flight("p1", [[-1, 4, -0.5, -1], [-3, 7, -0.6, -0.4], [0, 10, -0.3, 0], [2.4, 12, 0, 0.6]], 0.7),
        [{ d: 70, eyes: "squint", h: 400 }, { d: 280, hy: -1.5, hr: -10, mouth: 0.3 }, { d: 70, hy: 0.5, hx: -1.5, hr: 6, mouth: 0.6, p1o: 0 }, { d: 200, hx: 0, hy: 0, hr: 0, mouth: 0, eyes: "open", h: 500 }]) },
    { n: "a leaf lands on it", when: c => c.month === 9 || c.month === 10, s: [put("p1", "leaf", 22, 1, 0.8, 20), { d: 280, p1o: 1, p1x: 19, p1y: 3, p1r: -20, e: "lin" }, { d: 280, p1x: 22, p1y: 5, p1r: 20, e: "lin" }, { d: 280, p1x: 18, p1y: 6.6, p1r: -10, e: "lin", h: 1200 },
        { d: 70, earR: 20 }, { d: 70, earR: 0, eyes: "winkL", h: 500 }].concat(R(4, [{ d: 70, rot: -3 }, { d: 70, rot: 3 }]), [{ d: 120, rot: 0 }, gone("p1", 24, 30), { eyes: "shut", d: 0 }]) },
    { n: "a raindrop", when: c => c.weather === "rain", s: [put("p1", "drop", 8, 1, 0.6), { d: 280, p1o: 1, p1y: 5.5, e: "in" }, { d: 70, p1s: 1.4, p1o: 0, earL: -30, earR: 30, eyes: "squint" }]
        .concat(R(3, [{ d: 70, hr: -12 }, { d: 70, hr: 12 }]), [{ d: 120, hr: 0, h: 600 }]) },
    { n: "smells the coffee", when: c => c.hour >= 6 && c.hour < 12, s: [put("p1", "cup", -5, 9.6), put("p2", "steam", -5, 5.8, 0.8), { d: 280, p1o: 1, p2o: 0.8, eyes: "half" }, { d: 280, p2y: 5, h: 200 }]
        .concat(R(4, [{ d: 70, hx: -0.5, p2y: 4.4 }, { d: 70, hx: 0, p2y: 5 }]), [{ eyes: "happy", d: 0, earL: 8, earR: -8, h: 1500 }, { d: 280, p1o: 0, p2o: 0 }]) },

    // ---- moods ----
    { n: "hisses at a shadow", s: [{ eyes: "squint", d: 120, earL: -40, earR: 40, sx: 1.1, sy: 1.12, mouth: 1, hy: -1, tailUp: 1, tail: -5, h: 700 }, { d: 200, sx: 1, sy: 1, mouth: 0, earL: 0, earR: 0, tailUp: 0, eyes: "open", h: 400 }] },
    { n: "surprised", s: [put("p1", "bang", 0, 8, 0.7), { d: 70, eyes: "wide", earL: 12, earR: -12, by: -1, p1o: 1, p1y: 6.5 }, { d: 120, by: 0, h: 900 }, { d: 200, p1o: 0, h: 300 }] },
    { n: "dizzy", s: [{ eyes: "dizzy", d: 0 }, put("p1", "sparkle", 0, 5, 0.5)].concat(R(2, [{ d: 200, rot: 4, p1o: 1, p1x: 10, p1y: 3 }, { d: 200, rot: -4, p1x: 2, p1y: 6 }]), [gone("p1", -2, 4), { d: 200, rot: 0, h: 600 }]) },
    { n: "purrs", s: [{ eyes: "happy", d: 0 }].concat(R(14, [{ d: 70, sy: 1.02 }, { d: 70, sy: 0.99 }])) },
    { n: "chatters at a fly", s: [put("p1", "fly", -10, 5, 0.8), { d: 200, p1o: 1, eyes: "wide", look: -1, lookY: -1, earL: 10, earR: -10 }].concat(R(8, [{ d: 70, mouth: 0.35 }, { d: 70, mouth: 0 }]), flight("p1", [[-14, 3], [-20, 6]], 0.8), [gone("p1", -26, 2)]) },
    { n: "cool cat", s: [put("p1", "shades", 7.2, 2, 1.1), { eyes: "open", d: 0, h: 300 }, { d: 280, p1o: 1, p1y: 10.1, h: 3000 }, { d: 280, p1y: 2, p1o: 0 }] },
    { n: "santa hat", when: c => c.month === 11, s: [put("p1", "hat", 7.5, 2, 1), { d: 280, p1o: 1, p1y: 5, eyes: "happy", h: 4000 }, { d: 280, p1y: 1, p1o: 0 }] },
    { n: "pumpkin peekaboo", when: c => c.month === 9, s: [put("p1", "pumpkin", 7, 12.5, 1.15), { d: 280, p1o: 1, h: 800 }, { d: 120, hy: -2.5, eyes: "wide", mouth: 0.6, earL: 10, earR: -10, h: 700 }, { d: 200, hy: 0, mouth: 0, h: 600 }, { d: 280, p1o: 0 }] },
    { n: "peekaboo", s: [{ d: 280, by: 9, e: "in", h: 900 }, { d: 120, by: 6, eyes: "open", h: 700 }, { d: 120, by: 9, h: 500 }, { d: 200, by: 0, eyes: "wide", earL: 10, earR: -10, h: 600 }] },
    { n: "if it fits, it sits", s: [put("p1", "box", 17, 12.5), { d: 280, p1o: 1, eyes: "open", h: 300 }, { d: 280, sy: 0.82, sx: 0.9, by: 1.5, eyes: "happy", h: 3000 }, { d: 280, sy: 1, sx: 1, by: 0, p1o: 0 }] },
    { n: "slips off the edge", s: [{ d: 280, rot: -14, bx: -4, by: 2, eyes: "wide", e: "in" }].concat(R(4, [{ d: 70, fa: -1.4, fb: 0 }, { d: 70, fa: 0, fb: -1.4 }]), [{ d: 280, rot: 0, bx: 0, by: 0, fa: 0, fb: 0, eyes: "open", h: 600 }, { d: 0, paw: 125, pawX: 2.5, pawY: 2, reach: 5.5 }, { d: 200, pawO: 1, hy: -1.5, eyes: "half" }],
        R(2, [{ d: 120, mouth: 0.3, tongue: 1 }, { d: 120, mouth: 0, tongue: 0 }])) },
    { n: "bobs to the music", when: c => c.music, s: [{ eyes: "happy", d: 0 }, put("p1", "note", 0, 8, 0.6), put("p2", "note", 0, 8, 0.7, 10)].concat(R(2, [{ d: 200, hr: -6, hy: -0.5, p1o: 1, p1x: -3, p1y: 5 }, { d: 200, hr: 6, hy: 0, p1x: -5, p1y: 3, p1o: 0 }]),
        R(2, [{ d: 200, hr: -6, hy: -0.5, p2o: 1, p2x: -3, p2y: 5 }, { d: 200, hr: 6, hy: 0, p2x: -6, p2y: 3, p2o: 0 }]), R(2, [{ d: 200, hr: -6, hy: -0.5 }, { d: 200, hr: 6, hy: 0 }])) },
    { n: "morning stretch", when: c => c.hour >= 6 && c.hour < 11, s: [{ eyes: "half", d: 280, sx: 1.18, sy: 0.8, hy: -2, hx: -3, feet: -7, mouth: 1, earL: -15, earR: 15, h: 900 }, { d: 200, mouth: 0, earL: 0, earR: 0 }, { d: 280, sx: 1, sy: 1, hy: 0, hx: 0, feet: 0, h: 300 }] },
    { n: "siesta", when: c => c.hour >= 13 && c.hour < 17, s: [put("p1", "z", 1, 9, 0.5), { d: 280, p1o: 1, p1x: -1, p1y: 7.5, sy: 1.04 }, { d: 280, p1x: -3, p1y: 6, p1s: 0.7, sy: 1 }, put("p2", "z", 1, 9, 0.7), gone("p1", -5, 4),
        { d: 280, p2o: 1, p2x: -1, p2y: 7, sy: 1.04 }, { d: 280, p2x: -4, p2y: 5, p2s: 0.9, sy: 1 }, put("p1", "z", 1, 9, 0.9), gone("p2", -7, 3), { d: 280, p1o: 1, p1x: -1, p1y: 7, sy: 1.04 }, { d: 280, p1x: -5, p1y: 4.5, p1s: 1.1, sy: 1 }, gone("p1", -8, 2.5)] },
    { n: "dreams of fish", s: [put("p1", "fish", -18, 5, 0.9), { d: 280, p1o: 0.7, p1x: -12, p1y: 6, e: "lin" }, { d: 120, mouth: 0.3, p1x: -10 }, { d: 120, mouth: 0 }, { d: 120, mouth: 0.3, p1x: -8 }, { d: 120, mouth: 0 },
        { d: 280, p1x: -6, p1y: 5, flick: 18, e: "lin" }, { d: 200, flick: 0 }, { d: 280, p1x: -14, p1o: 0, e: "lin" }] },
    { n: "midnight zoomies", when: c => c.hour >= 23 || c.hour < 4, s: [{ eyes: "slit", earL: -20, earR: 20, tailUp: 1, d: 120 }].concat(R(3, [{ d: 200, bx: -35, e: "in" }, { d: 120, face: -1 }, { d: 200, bx: 0 }, { d: 120, face: 1 }]), [{ d: 120, earL: 0, earR: 0, tailUp: 0, eyes: "wide", h: 1200 }]) },
];

// the cat's reactions; not in the random draw
const special = {
    stretch: moves.find(m => m.n === "stretch"),
    bat: { n: "bats at a ticket", s: [{ d: 120, hy: -1.5, eyes: "open" }, { d: 0, paw: 70, reach: 8, pawO: 1 }, { d: 120, paw: 0 }, { d: 70, paw: 45 }, { d: 70, paw: -8 }, { d: 120, paw: 70 }, { d: 0, pawO: 0, h: 700 }] },
    boop: { n: "boop", s: [{ d: 70, eyes: "wide", hy: -0.6, earL: 10, earR: -10, h: 350 }, { eyes: "shut", d: 0, h: 110 }, { eyes: "happy", d: 120, hy: 0, earL: 0, earR: 0 }].concat(heart("p1"), [{ h: 300 }]) },
    // a visitor came along the rim: it looks over, ears up, and says hello twice (the visitor tips; Bar.qml)
    greet: { n: "says hello to a visitor", s: [{ d: 200, eyes: "wide", look: -1, hy: -1, earL: 10, earR: -10 }, { d: 120, mouth: 0.4 }, { d: 120, mouth: 0 }, { d: 120, mouth: 0.4 }, { d: 120, mouth: 0 },
        { d: 200, eyes: "happy", hy: 0, earL: 0, earR: 0, h: 600 }] },
    swat: { n: "had enough", s: [{ d: 120, eyes: "squint", earL: -35, earR: 35, flick: 20 }, { d: 0, paw: 70, reach: 8, pawO: 1 }, { d: 70, paw: 115 }, { d: 120, paw: 70 }, { d: 0, pawO: 0, h: 700 }, { d: 200, earL: 0, earR: 0, flick: 0, eyes: "half", h: 900 }] }
};

// ---- out along the island: it stands up and walks; r is the room it has to the island's far end ----

// pace: [ms a step, px a step, the legs' swing, bob]. A step swings a 6.5 px leg from -swing to +swing, so its foot
// travels 13·sin(swing) px: the step length matches it and the feet stay put. The run is a gallop: the body
// stretches and gathers, which carries it further than the legs alone.
// A real cat walks about 1.4 body lengths a second, trots 2.5 and gallops 5; with legs this short that means a
// slower cadence and longer swings than before (each step's length still equals the foot's travel, so no sliding).
const paces = { sneak: [220, 4, 18, 0.2], walk: [160, 7, 33, 0.5], trot: [120, 9.5, 47, 0.8], run: [90, 14, 45, 1.5] };
const mouthX = f => f > 0 ? 5.5 : 24.5;
// stands, turns the way it goes and walks from one bx to another; a carried prop p rides in its mouth
function go(from, to, pace, p) {
    const [d, len, sw, bob] = paces[pace ?? "walk"], g = pace === "run";
    const n = Math.max(1, Math.round(Math.abs(to - from) / len));
    const f = to < from ? 1 : -1;
    // a crouch before it gets up, then it gathers speed over the first two steps and slows over the last two;
    // the head rides against the body's bob and the tail swings with the steps
    // getting up: a crouch, the front up first (the chest lifts, rump still down), then the rump
    const s = [{ d: 120, sy: 0.96, by: 0.3, hy: 0.3 }, { d: 180, face: f, stand: 0.55, rot: 5 * f, rotAbs: true, hy: -1, by: -0.6, tailUp: 1 },
        { d: 160, stand: 1, rot: 0, by: -1.5, gallop: g, gait: g ? 0 : 1, gaitLen: len }];
    const ramp = i => i === 1 || i === n ? 1.35 : i === 2 || i === n - 1 ? 1.15 : 1;
    for (let i = 1; i <= n; i++) {
        const o = { d: Math.round(d * (n > 3 ? ramp(i) : 1)), e: "lin", bx: from + (to - from) * i / n, by: -1.5 - (i % 2 ? bob : 0),
            hy: -1 + (i % 2 ? bob * 0.45 : -bob * 0.2), tail: (i % 2 ? 1 : -1) * (g ? 3 : 7) };
        if (g) // stretched out in the air, gathered on landing (the gallop keeps its keyed swing)
            Object.assign(o, { stride: i % 2 ? sw : -sw * 0.6, sx: i % 2 ? 1.08 : 0.95, rot: (i % 2 ? 3 : -2) * f, rotAbs: true }); // nose up stretched out, down gathered
        s.push(o);
    }
    s.push({ d: 160, stride: 0, gait: 0, by: -1.5, sx: 1, rot: 0, hy: -1, tail: 0 });
    if (p)
        for (const o of s) {
            o[p + "x"] = (o.bx ?? (o === s[0] || o === s[1] || o === s[2] ? from : to)) + mouthX(f);
            o[p + "y"] = 12.5 + o.by;
        }
    if (g)
        s.push({ d: 0, gallop: false }); // legs at rest by now, so the switch back to the trot pairs is unseen
    return s;
}
// a prop kept dx ahead of the cat as it walks, at height y (or y(i))
function lead(steps, p, dx, y) {
    return steps.map((s, i) => {
        const o = Object.assign({}, s);
        if (s.bx !== undefined) {
            o[p + "x"] = s.bx + dx; o[p + "y"] = typeof y === "function" ? y(i) : y; o[p + "o"] = 1;
        }
        return o;
    });
}
const lie = { d: 200, stand: 0, stride: 0, by: 0, hy: 0, tailUp: 0 };
const circle = [{ d: 200, face: -1 }, { d: 200, face: 1 }, { d: 200, face: -1 }, { d: 200, face: 1 }];
const wig = x => R(4, [{ d: 70, sx: 1.05, bx: x + 0.6 }, { d: 70, sx: 1, bx: x }]);
const pounce = x => [{ d: 200, bx: x, by: -2, sx: 1.15, sy: 0.9, stand: 1, stride: 40 }, { d: 120, by: 0, sx: 1, sy: 1, stride: 0, stand: 0, hy: 0 }];
const lick = [{ d: 0, paw: 125, pawX: 2.5, pawY: 2, reach: 5.5 }, { d: 200, pawO: 1, hy: -1.5, eyes: "half" }].concat(R(3, [{ d: 120, mouth: 0.3, tongue: 1 }, { d: 120, mouth: 0, tongue: 0 }]));
const sneeze = (p, x) => [{ d: 280, hy: -1.5, hr: -10, eyes: "squint", mouth: 0.3, h: 250 }, put(p, "spray", x, 12, 0.6),
    Object.assign({ d: 70, hy: 0.5, hx: -1.5, hr: 6, mouth: 0.6 }, { [p + "o"]: 1, [p + "x"]: x - 2, [p + "s"]: 1 }), gone(p, x - 5, 12, 200),
    { d: 200, hx: 0, hy: -1, hr: 0, mouth: 0, eyes: "open", h: 500 }].concat(blink);
// a spot a fraction f of the way to the far end
const of = (r, f) => -Math.round(r * f);
// crouched low, for stalking
const low = steps => steps.map(s => s.by !== undefined ? Object.assign(s, { by: s.by + 1, sy: 0.9 }) : s);
// lying on the rim, a paw hung down over the island's face, onto the icons there; and drawn back up
const hang = [lie, { d: 200, hy: 1.5, lookY: 1, eyes: "open", earL: 10, earR: -10, h: 300 }, { d: 0, paw: 0, pawX: 0, pawY: 1, reach: 3 }, { d: 200, pawO: 1, reach: 14 }];
const unhang = [{ d: 200, reach: 3, paw: 0 }, { d: 0, pawO: 0, reach: 8, pawY: 0 }];
// where to stand for the hung paw (4 + half its width from the cat's front) to land on x
const pawOn = (x, f) => Math.round(f < 0 ? x - 24.4 : x - 5.6);

const big = [
    { n: "patrols the island", s: r => [{ d: 0, eyes: "open" }].concat(go(0, of(r, 0.5)), [{ d: 200, look: -1, h: 500 }, { d: 200, look: 0, h: 300 }], go(of(r, 0.5), -r),
        [{ d: 200, hr: -6, look: -1, h: 600 }, { d: 200, hr: 0, look: 0 }], go(-r, 0)) },
    { n: "chases a mouse to the far end", s: r => [put("p1", "mouse", -8, 9.8, 1, 0, -1), { d: 120, p1o: 1, eyes: "wide", earL: 10, earR: -10, look: -1, h: 300 }]
        .concat(lead(go(0, -r + 6, "run"), "p1", -14, 9.8), [gone("p1", -r - 14, 9.8, 120), put("p2", "q", -r + 8, 6, 0.8), { d: 200, p2o: 1, p2y: 5, eyes: "open", look: -1, h: 900 }, { d: 200, p2o: 0, look: 0, hr: -8, h: 500 }]) },
    { n: "catches a mouse, brings it home", s: r => {
        const x = of(r, 0.6);
        return [put("p1", "mouse", x - 8, 9.8, 1, 0, -1), { d: 280, p1o: 1, eyes: "slit", look: -1, earL: 8, earR: -8 }].concat(low(go(0, x, "sneak")), wig(x), pounce(x - 8),
            [{ d: 200, hy: 0.5, p1x: x - 4.5, p1y: 11, h: 300 }], go(x - 8, 0, "walk", "p1"),
            [{ d: 200, face: 1, stand: 0, by: 0, hy: 0, p1x: -3, p1y: 9.8, eyes: "happy" }], heart("p2"), [{ h: 600 }, { d: 280, p1x: -20, e: "lin" }, { d: 280, p1x: -40, p1o: 0, e: "lin", eyes: "wide", look: -1, h: 700 }]);
    } },
    { n: "stretch walk", s: r => {
        const a = of(r, 0.35), b = of(r, 0.7);
        return [{ d: 0, eyes: "half" }].concat(go(0, a), [{ d: 280, rot: -6, sx: 1.15, hy: 1, hx: -2, mouth: 1, earL: -15, earR: 15, h: 700 }, { d: 200, rot: 0, sx: 1, hy: -1, hx: 0, mouth: 0, earL: 0, earR: 0 }],
            go(a, b), [{ d: 280, rot: 5, sx: 1.1, tail: -15, eyes: "happy", h: 700 }, { d: 200, rot: 0, sx: 1, tail: 0 }], go(b, 0));
    } },
    { n: "zoomies down the island", s: r => [{ d: 120, eyes: "wide", earL: -20, earR: 20 }].concat(go(0, -r, "run"), [{ d: 70, sx: 0.9, h: 70 }], go(-r, 0, "run"), go(0, of(r, 0.5), "run"), go(of(r, 0.5), 0, "run"),
        [{ d: 120, eyes: "open", earL: 0, earR: 0 }], R(3, [{ d: 120, mouth: 0.3, tongue: 1, sy: 1.04 }, { d: 120, mouth: 0.2, sy: 1 }])) },
    { n: "red dot across the bar", s: r => {
        const x = of(r, 0.8);
        return [put("p1", "laser", -8, 10.4), { d: 120, p1o: 1, eyes: "slit", look: -1 }, { d: 200, p1x: -30, h: 200 }].concat(lead(go(0, x, "run"), "p1", -12, 10.4),
            [{ d: 120, p1x: x - 4 }], pounce(x - 6), [{ d: 70, p1x: 18, p1y: 8 }, { d: 200, eyes: "wide", look: 1, h: 500 }, { d: 70, p1o: 0 }, { d: 200, eyes: "open", look: 0, h: 200 }]);
    } },
    { n: "follows a butterfly", s: r => {
        const x = of(r, 0.75);
        return [put("p1", "butterfly", -10, 3, 0.8), { d: 200, p1o: 1, eyes: "wide", lookY: -1, look: -1 }].concat(lead(go(0, x), "p1", -6, i => i % 2 ? 3 : 5.5).map((s, i) => s.p1x !== undefined ? Object.assign(s, { p1s: i % 2 ? 0.8 : 0.55 }) : s),
            [{ d: 200, hy: -1.5, hr: -8, h: 300 }], flight("p1", [[x - 8, 2, -1, -1], [x - 16, 4, -1, -1], [x - 26, 2, -1, -1]], 0.8), [gone("p1", x - 36, 1), { d: 200, hr: 0, hy: -1, eyes: "open", lookY: 0, h: 500 }]);
    } },
    { n: "rolls the yarn off the end", s: r => [put("p1", "yarn", -6, 9.2), { d: 200, p1o: 1, eyes: "wide", look: -1 }, { d: 0, paw: 70, reach: 8 }, { d: 120, pawO: 1, paw: 88 }, { d: 280, p1x: -30, p1r: -400, paw: 70, e: "lin" }, { d: 120, pawO: 0 }]
        .concat(lead(go(0, -r + 4, "trot"), "p1", -12, 9.2).map((s, i) => s.p1x !== undefined ? Object.assign(s, { p1r: -400 - i * 200 }) : s),
            [{ d: 280, p1x: -r - 12, p1r: -400 - r * 8, e: "lin" }, { d: 280, p1y: 30, p1o: 0, e: "in" }, { d: 200, bx: -r, rot: -8, lookY: 1, look: -1, eyes: "wide", h: 900 }, { d: 200, rot: 0, lookY: 0, eyes: "open" }, { d: 120, mouth: 0.4, h: 600 }]) },
    { n: "noses a bean to the edge", s: r => [put("p1", "bean", -2, 9.6, 1, 90), { d: 200, p1o: 1, eyes: "open", look: -1, lookY: 1, h: 400 }]
        .concat(lead(go(0, -r + 2, "walk"), "p1", 0, 9.6).map(s => s.bx !== undefined ? Object.assign(s, { hy: 0.5 }) : s),
            [{ d: 200, hx: -2, p1x: -r - 12, h: 200 }, { d: 280, p1y: 30, p1o: 0, p1r: -200, e: "in", hx: 0 }, { d: 200, rot: -6, eyes: "wide", h: 700 }, { d: 200, rot: 0, eyes: "happy", h: 900 }]) },
    { n: "knocks the cup off the far end", s: r => {
        const x = -r + 2;
        return [put("p1", "cup", x - 5, 9.6), { d: 280, p1o: 1, eyes: "open", h: 300 }, { d: 200, look: -1, h: 500 }].concat(go(0, x),
            [lie, { d: 0, eyes: "half", look: 1, h: 900 }, { d: 0, paw: 70, reach: 8 }, { d: 200, pawO: 1, paw: 78, look: -1, h: 300 }, { d: 280, paw: 82, p1x: x - 6, look: 1, h: 400 },
                { d: 280, paw: 86, p1x: x - 7.5, p1r: -15, h: 200 }, { d: 280, p1x: x - 10, p1y: 30, p1r: -120, p1o: 0, e: "in", paw: 70 }, { d: 120, pawO: 0, eyes: "happy", look: 0, h: 1200 }]);
    } },
    { n: "sneaks up on a fly", s: r => {
        const x = of(r, 0.55);
        return [put("p1", "fly", x - 6, 5, 0.8), { d: 200, p1o: 1, eyes: "slit", look: -1, earL: 8, earR: -8 }].concat(low(go(0, x + 8, "sneak")), flight("p1", [[x - 4, 6, -1, 0], [x - 7, 4, -1, -1]], 1),
            wig(x + 8), pounce(x - 6), flight("p1", [[x - 14, 2, -1, -1], [x - 20, 3, -1, -1]], 1), [gone("p1", x - 30, 1), { d: 200, eyes: "open", look: 0, h: 400 }, { d: 200, face: -1, h: 300 }, { d: 200, face: 1 }]);
    } },
    { n: "the big leap", s: r => {
        const a = of(r, 0.25), b = of(r, 0.8), f = b < a ? 1 : -1; // f: its facing, a positive turn times f lifts the nose
        return [{ d: 0, eyes: "open" }].concat(go(0, a), [{ d: 200, sy: 0.85, by: -0.5, eyes: "slit", look: -1 }], wig(a),
            // it springs, rises nose up slowing, falls nose down speeding up, lands on its front paws and gives
            [{ d: 90, sy: 1.06, sx: 0.96, by: -1, rot: 4 * f, rotAbs: true }, { d: 240, bx: (a + b) / 2, by: -4.6, rot: 7 * f, rotAbs: true, stride: 40, sx: 1.15, sy: 0.92, e: "out" },
                { d: 240, bx: b, by: -1.2, rot: -6 * f, rotAbs: true, stride: -30, sx: 1.05, sy: 0.96, e: "in" },
                put("p2", "dust", b + 15, 14, 0.6), { d: 110, by: -0.6, rot: -2 * f, rotAbs: true, stride: 0, sx: 1.1, sy: 0.86, p2o: 1, p2s: 1.2, p2y: 13, eyes: "squint" },
                { d: 260, by: -1.5, rot: 0, sx: 1, sy: 1, eyes: "happy", e: "over" }, gone("p2", b + 15, 11, 280), { d: 200, tail: -10, h: 900 }]);
    } },
    { n: "whack-a-mole", s: r => {
        const s = [{ d: 280, by: 13, e: "in", eyes: "open" }];
        for (const f of [0.3, 0.7, 0.15, 0.9, 0.5])
            s.push({ d: 0, bx: of(r, f), h: 400 }, { d: 120, by: 6.5, look: f > 0.5 ? 1 : -1, h: 600 }, { d: 120, by: 13, h: 200 });
        return s.concat([{ d: 0, bx: 0, h: 600 }, { d: 200, by: 0, eyes: "wide", earL: 10, earR: -10, h: 700 }]);
    } },
    { n: "naps at the far end", s: r => {
        const x = of(r, 0.95);
        return [{ d: 0, eyes: "half" }].concat(go(0, x), circle, [lie, { d: 280, sy: 0.94, eyes: "shut", h: 400 }, { d: 200, sy: 1 }, put("p1", "z", x + 1, 9, 0.6), { d: 280, p1o: 1, p1x: x - 1, p1y: 7.5 }, { d: 280, p1x: x - 3, p1y: 6, p1s: 0.8 },
            put("p2", "z", x + 1, 9, 0.8), gone("p1", x - 5, 4), { d: 280, p2o: 1, p2x: x - 1, p2y: 7 }, { d: 280, p2x: x - 4, p2y: 5, p2s: 1, h: 2000 }, gone("p2", x - 7, 3), { d: 70, earL: -30, h: 300 }, { d: 120, earL: 0, eyes: "open", h: 400 }]);
    } },
    { n: "chases its tail, walks it off", s: r => {
        const x = of(r, 0.4);
        return [{ d: 120, eyes: "wide", stand: 1, by: -1.5, hy: -1, tailUp: 1 }].concat(R(4, [{ d: 120, face: -1, bx: -3 }, { d: 120, face: 1, bx: 0 }]), [{ d: 0, eyes: "dizzy" }],
            go(0, x).map((s, i) => Object.assign(s, { rot: i % 2 ? 4 : -4 })), [{ d: 200, rot: 0, h: 300 }, lie, { d: 200, h: 900 }, { d: 0, eyes: "open" }]);
    } },
    { n: "a spider on a thread", s: r => {
        const x = of(r, 0.5);
        return [put("p1", "spider", x - 2, -4), { d: 280, p1o: 1, p1y: 2, h: 400 }, { d: 0, eyes: "open", lookY: -1, look: -1, h: 300 }].concat(go(0, x + 4),
            [{ d: 280, p1y: 4, h: 300 }, lie, { d: 200, hy: -1.5, lookY: -1, eyes: "wide", h: 400 }, { d: 0, paw: 100, reach: 8 }, { d: 120, pawO: 1, paw: 130 }, { d: 120, paw: 95, p1y: 0 },
                { d: 120, paw: 130 }, { d: 200, paw: 100, p1y: -6, p1o: 0, pawO: 0 }, { d: 200, hy: 0, lookY: 0, eyes: "open", h: 500 }]);
    } },
    { n: "catches a fish", s: r => {
        const x = of(r, 0.6);
        return [put("p1", "fish", x - 4, -2, 0.9, 0), { d: 280, p1o: 1, p1y: 9.6, p1r: 200, e: "in" }, { d: 70, p1r: 180, eyes: "wide", earL: 10, earR: -10, look: -1 }, { d: 120, p1y: 8.6 }, { d: 120, p1y: 9.6, h: 200 }]
            .concat(go(0, x, "trot"), [{ d: 200, hy: 0, p1x: x + 3.5, p1y: 11, p1r: 0 }], go(x, 0, "walk", "p1"), [{ d: 200, face: 1, stand: 0, by: 0, hy: 0, p1x: 2, p1y: 12, eyes: "happy" }],
                [].concat(...[0.75, 0.55, 0.4, 0.25].map(k => [{ d: 120, mouth: 0.5, p1s: k }, { d: 120, mouth: 0 }])), [{ d: 120, p1o: 0 }, { d: 200, tongue: 1, mouth: 0.3 }, { d: 120, tongue: 0, mouth: 0, h: 600 }]);
    } },
    { n: "races the mouse", s: r => [put("p1", "mouse", -10, 9.8, 1, 0, -1), { d: 120, p1o: 1, eyes: "wide", earL: -15, earR: 15, look: -1, h: 200 }].concat(lead(go(0, -r + 4, "run"), "p1", -8, 9.8),
        [put("p2", "dust", -r + 22, 14, 0.5), { d: 120, bx: -r, rot: 4, sx: 0.9, p2o: 1, p2s: 1, p1x: -r - 6, p1f: 1 }, { d: 200, rot: 0, sx: 1, h: 200 }, gone("p2", -r + 26, 12, 200),
            { d: 280, p1x: of(r, 0.5), e: "lin", eyes: "open" }, { d: 280, p1x: 4, p1o: 0, e: "lin" }, { d: 200, face: -1, h: 500 }, { d: 120, mouth: 0.5 }, { d: 120, mouth: 0, h: 300 }]) },
    { n: "box slide", s: r => {
        const a = of(r, 0.3), b = of(r, 0.9), sl = [];
        for (let i = 1; i <= 5; i++) {
            const x = Math.round(a + (b - a) * (1 - Math.pow(1 - i / 5, 2)));
            sl.push({ d: 280, e: "lin", bx: x, p1x: x + 17 });
        }
        return [put("p1", "box", a + 17, 12.5), { d: 280, p1o: 1, eyes: "wide", look: -1, h: 300 }].concat(go(0, a + 14, "run"),
            [{ d: 200, bx: a + 7, by: -2, stride: 40 }, { d: 200, bx: a, by: 1.5, stand: 0, stride: 0, sy: 0.82, sx: 0.9, hy: 0, tailUp: 0, eyes: "happy" }], sl,
            [{ d: 200, h: 1500 }, { d: 200, stand: 1, by: -1.5, sy: 1, sx: 1, hy: -1, eyes: "open" }, { d: 280, p1o: 0 }]);
    } },
    { n: "brings a feather home", s: r => {
        const x = of(r, 0.85);
        return [put("p1", "feather", x - 6, 0, 0.8, 30), { d: 280, p1o: 1, p1y: 4, p1x: x - 3, p1r: -20, e: "lin" }, { d: 280, p1y: 7, p1x: x - 7, p1r: 30, e: "lin" }, { d: 280, p1y: 9.4, p1x: x - 4, p1r: 80, e: "lin" },
            { d: 0, eyes: "wide", look: -1 }].concat(go(0, x, "trot"), [{ d: 200, hy: 0.5, p1x: x + 3.5, p1y: 11, p1r: 20 }], go(x, 0, "walk", "p1"),
                [{ d: 200, face: 1, stand: 0, by: 0, hy: 0, p1x: -3, p1y: 10.4, p1r: 80, eyes: "happy", tailUp: 1, tail: -10, h: 1500 }, { d: 280, p1o: 0, tailUp: 0 }]);
    } },
    { n: "skids on the glass", s: r => {
        const x = of(r, 0.5), y = of(r, 0.8);
        return [{ d: 120, eyes: "wide", earL: -15, earR: 15 }].concat(go(0, x, "run"),
            [put("p1", "dust", x + 26, 14, 0.5), { d: 200, bx: x + (y - x) * 0.55, rot: 4, sx: 0.92, stride: 0, p1o: 1, p1x: x + (y - x) * 0.55 + 26 }, { d: 200, bx: x + (y - x) * 0.85, rot: 5, p1x: x + (y - x) * 0.85 + 26, p1s: 0.8 },
                { d: 280, bx: y, rot: 2, p1o: 0 }, { d: 200, rot: 0, sx: 1, earL: 0, earR: 0, h: 300 }, lie], lick);
    } },
    // over the island's rounded end nose first, front paws paddling the air, tail windmilling, then hauled back by
    // the hind claws; by stays at 0.5 or less, so the clipper never cuts the head that hangs past the end
    { n: "nearly slips off the end", s: r => [{ d: 0, eyes: "open" }].concat(go(0, -r + 2),
        [{ d: 200, by: -1, hy: 0.5, lookY: 1, look: -1, h: 400 }, { d: 280, bx: -r - 9, rot: -16, by: 0, hy: 1.5, eyes: "wide", earL: -25, earR: 25, tail: 30, e: "in" },
            { d: 120, rot: -24, by: 0.5, h: 160 }], R(4, [{ d: 70, stride: 40, tail: -35, rot: -21 }, { d: 70, stride: -40, tail: 35, rot: -25 }]),
        [put("p1", "claw", -r + 18, 13.5, 0.8), { d: 280, bx: -r - 3, rot: -6, by: -1, stride: 0, tail: 0, p1o: 1, e: "over" }, { d: 200, bx: -r + 4, rot: 0, by: -1.5, hy: -1, lookY: 0, look: 0 },
            { d: 0, eyes: "dizzy", h: 700 }, { d: 120, eyes: "open", earL: 0, earR: 0 }, lie, gone("p1", -r + 18, 13.5), { d: 200, look: 1, eyes: "half", h: 600 }], lick) },
    // off the island's front edge: it slips, catches the rim, hangs over the icons kicking, tries a chin-up, slips
    // back, then claws its way up. Turned 90° the gallop pairs split: front legs reach up to the rim, hind ones dangle
    { n: "hangs off the front edge", s: r => {
        const x = of(r, 0.45);
        return [{ d: 0, eyes: "open" }].concat(go(0, x),
            [{ d: 200, hy: 1, lookY: 1, h: 400 }, { d: 120, rot: 25, eyes: "wide", earL: -25, earR: 25, e: "in" }, { d: 0, free: true, gallop: true },
                { d: 200, rot: 90, bx: x - 10, by: 9, stride: 80, tailUp: 1, tail: 90, hy: 0, lookY: -1, e: "in" }, { d: 120, by: 8, h: 200 }],
            R(4, [{ d: 120, stride: 70, tail: 70, sx: 1.04 }, { d: 120, stride: 90, tail: 110, sx: 1 }]),
            [{ d: 280, by: 4.5, stride: 100, eyes: "squint", h: 120 }, { d: 200, by: 8.5, stride: 80, eyes: "wide", tail: 120, h: 300 }, { d: 120, by: 8, tail: 90 }],
            R(3, [{ d: 120, stride: 70, sx: 1.04 }, { d: 120, stride: 90, sx: 1 }]),
            [{ d: 280, by: 4, stride: 100, eyes: "squint" }, { d: 200, rot: 40, bx: x - 4, by: 0.5, stride: 40, tail: 30 }, { d: 200, rot: 0, bx: x, by: -1.5, stride: 0, tail: 0 },
                { d: 0, free: false, gallop: false }, { d: 0, eyes: "dizzy", h: 600 }, { d: 120, eyes: "open", earL: 0, earR: 0 }, lie, { d: 200, look: 1, eyes: "half", h: 500 }], lick, go(x, 0));
    } },
    // trotting along, its hind legs go over the front edge: it scrabbles, claws marking the rim, and hauls itself up
    { n: "hind legs slip off the rim", s: r => {
        const x = of(r, 0.4);
        return [{ d: 0, eyes: "open" }].concat(go(0, x, "trot"),
            [{ d: 0, free: true }, { d: 120, rot: 38, by: 6, bx: x - 3, eyes: "wide", earL: -30, earR: 30, tail: 60, e: "in" }, put("p1", "claw", x + 7, 12, 0.8)],
            R(5, [{ d: 70, stride: 45, tail: 30, rot: 36, p1o: 1 }, { d: 70, stride: -35, tail: 80, rot: 40 }]),
            [{ d: 280, rot: 0, by: -1.5, bx: x, stride: 0, tail: 0, e: "over" }, { d: 0, free: false }, gone("p1", x + 7, 12, 200),
                { d: 200, look: -1, hr: -6, h: 400 }, { d: 200, look: 1, hr: 6, h: 400 }, { d: 200, look: 0, hr: 0, eyes: "half", earL: 0, earR: 0 }, lie], lick, go(x, 0));
    } },
    { n: "bunny hops", s: r => {
        const s = [{ d: 120, stand: 1, by: -1, hy: -1, eyes: "happy", tailUp: 1, face: 1 }], n = 6, x = of(r, 0.6);
        const hop = i => [{ d: 200, bx: Math.round(x * i / n), by: -2, stride: 30, sy: 1.05 }, { d: 120, by: -0.5, stride: -15, sy: 0.92 }];
        for (let i = 1; i <= n; i++) s.push(...hop(i));
        s.push({ d: 200, face: -1 });
        for (let i = n - 1; i >= 0; i--) s.push(...hop(i));
        s.push({ d: 120, stride: 0, sy: 1 });
        return s;
    } },
    { n: "cucumber!", s: r => {
        const x = of(r, 0.45);
        return [{ d: 0, eyes: "half" }].concat(go(0, x), [lie, { d: 200, look: -1, h: 600 }, put("p1", "cucumber", x + 34, 12), { d: 280, p1o: 1, h: 900 }, { d: 200, look: 1, hr: 6, eyes: "open", h: 300 },
            put("p2", "bang", x + 3, 6, 0.8), { d: 70, eyes: "wide", by: -2, stand: 1, sx: 1.1, sy: 1.15, earL: -35, earR: 35, tailUp: 1, p2o: 1, p2y: 4.5, hr: 0, hy: -1 }, { d: 120, by: -1.5, sx: 1, sy: 1, h: 120 }, { d: 120, p2o: 0 }],
            go(x, -r, "run"), [{ d: 280, by: 9, e: "in", stand: 0, h: 900 }, { d: 200, by: 7, look: 1, h: 1200 }, { d: 200, by: 9, h: 400 }, { d: 280, p1o: 0, h: 300 }, { d: 200, by: 7, h: 600 }, { d: 200, by: 0, earL: 0, earR: 0 }]);
    } },
    { n: "a bird lands", s: r => {
        const x = of(r, 0.6);
        return [put("p1", "bird", x - 40, -2, 0.9, 0, -1)].concat(flight("p1", [[x - 28, 2], [x - 16, 6], [x - 10, 9.4]], 0.9),
            [{ d: 120, p1s: 0.9, eyes: "open", look: -1, earL: 10, earR: -10 }, { d: 120, p1y: 8.6 }, { d: 120, p1y: 9.4, h: 300 }, { d: 120, p1f: 1, h: 300 }, { d: 120, p1f: -1, h: 300 }],
            low(go(0, x + 12, "sneak")).map(s => Object.assign(s, { eyes: "slit" })), wig(x + 12), [{ d: 70, p1f: 1 }],
            pounce(x - 2).map((s, i) => i ? s : Object.assign(s, { p1x: x - 22, p1y: 3 })), flight("p1", [[x - 34, 2], [x - 50, 0]], 0.9),
            [gone("p1", x - 60, -3), { d: 200, eyes: "open", look: -1, lookY: -1, h: 700 }, { d: 120, mouth: 0.4 }, { d: 120, mouth: 0 }, { d: 120, mouth: 0.4 }, { d: 120, mouth: 0, lookY: 0, h: 500 }]);
    } },
    { n: "rolls a snowball", when: c => c.weather === "snow" || c.month === 11 || c.month <= 1, s: r => {
        const g = go(0, of(r, 0.7)), n = g.filter(o => o.bx !== undefined).length;
        let k = 0;
        for (const o of g)
            if (o.bx !== undefined) {
                const sc = 0.5 + 1.1 * ++k / n;
                Object.assign(o, { p1s: sc, p1x: o.bx + 2 - 1.8 * sc, p1y: 11 - 1.8 * sc, p1r: -k * 70, p1o: 1, hy: 0.5 });
            }
        return [put("p1", "snowball", 0.2, 10.1, 0.5), { d: 200, p1o: 1, eyes: "open", look: -1, h: 300 }].concat(g, [lie, { d: 200, eyes: "happy", tailUp: 1, tail: -10, h: 1500 }, { d: 200, tail: 8, h: 800 }]);
    } },
    { n: "chases a leaf", when: c => c.month === 9 || c.month === 10, s: r => {
        const x = of(r, 0.75);
        return [put("p1", "leaf", 10, 1, 0.8, 20), { d: 280, p1o: 1, p1x: 2, p1y: 5, p1r: -20, e: "lin" }, { d: 280, p1x: -8, p1y: 9.4, p1r: 30, e: "lin", eyes: "wide", look: -1 }]
            .concat(lead(go(0, x, "trot"), "p1", -14, i => i % 2 ? 9.4 : 8), [{ d: 120, p1x: x - 12, p1y: 9.6, p1r: 90 }], wig(x), pounce(x - 10),
                [{ d: 280, p1x: x - 24, p1y: 3, p1r: 250, e: "lin" }, gone("p1", x - 36, -2), { d: 200, eyes: "open", lookY: -1, look: -1, h: 600 }, { d: 200, lookY: 0, look: 0 }]);
    } },
    { n: "dances", when: c => c.music, s: r => {
        const s = [{ d: 120, stand: 1, by: -1.5, hy: -1, eyes: "happy", tailUp: 1 }, put("p1", "note", 4, 7, 0.7), put("p2", "note", 20, 7, 0.6, 10)];
        for (let i = 0; i < 4; i++)
            s.push({ d: 200, bx: -6, rot: -4, stride: 20, tail: -20, hr: -6, p1o: 1, p1y: 4, p1x: 2 }, { d: 200, bx: -3, rot: 0, stride: 0, by: -2, p1o: 0, p2y: 7, p2x: 20 },
                { d: 200, bx: -10, rot: 4, stride: -20, tail: 20, hr: 6, p2o: 1, p2y: 4, p2x: 22 }, { d: 200, bx: -6, rot: 0, stride: 0, by: -1.5, p2o: 0, p1y: 7, p1x: 4 });
        return s.concat(circle, [{ d: 200, bx: 0, hr: 0 }]);
    } },
    // a mug on the island: it sniffs the steam, rears up to look in, leans too far and goes in head first, hind legs
    // kicking on the rim; it climbs out with foam on its head and shakes it off. The mug is drawn over the cat, so
    // what is inside it is hidden; tilted 22° on the bar (k 1.75) its ear tips reach past the screen's top edge.
    { n: "falls into the coffee", s: r => {
        const m = of(r, 0.5), x = m + 5; // the mug's middle, and where the cat stops: its nose at the mug's wall
        return [put("p1", "mug", m, 9.6, 1, 0, -1), put("p2", "steam", m, 3, 0.8), { d: 280, p1o: 1, p2o: 0.8, eyes: "open", look: -1, h: 400 }].concat(go(0, x),
            [{ d: 200, hy: -1.5, eyes: "half", h: 200 }], R(3, [{ d: 70, hx: -0.6, p2y: 2.4 }, { d: 70, hx: 0, p2y: 3 }]),
            [{ d: 200, rot: 12, by: -2.5, eyes: "open", lookY: 1, look: -1, h: 400 }, { d: 280, bx: m + 1, rot: -10, by: -3, e: "in" },
                { d: 120, bx: m - 5.7, rot: -22, by: -3.5, eyes: "wide", earL: -25, earR: 25, tail: 30, p2o: 0, p1r: 8 },
                put("p2", "spray", m, 4, 0.8), { d: 120, p2o: 1, p2y: 0, p2s: 1.6, p1r: -5 }, gone("p2", m + 3, -1, 200)],
            R(4, [{ d: 70, stride: 40, tail: -30, p1r: 3 }, { d: 70, stride: -40, tail: 30, p1r: -3 }]),
            [{ d: 120, stride: 0, tail: 0, p1r: 0, h: 500 },
                put("p2", "foam", x + 7.5, 3.8, 0.9), { d: 280, bx: x, rot: 0, by: -1.5, hy: -1, eyes: "squint", earL: -15, earR: 15, p2o: 1, e: "over", h: 600 }],
            R(3, [{ d: 70, hr: -14, p2x: x + 6.5, p2r: -14 }, { d: 70, hr: 14, p2x: x + 8.5, p2r: 14 }]),
            [gone("p2", x + 24, 0, 200), { d: 120, hr: 0, eyes: "open", earL: 0, earR: 0, h: 300 }], R(2, [{ d: 120, mouth: 0.3, tongue: 1 }, { d: 120, mouth: 0, tongue: 0, eyes: "happy" }]),
            [{ d: 280, p1o: 0, h: 600 }]);
    } },

    // ---- with the bar's own things: at holds each one's middle in the cat's x (null when it is hidden); the
    // thing named by poke tilts by pokeR, so the real icon swings, tips or buzzes under the paw ----
    { n: "bats the price tag", when: c => c.at.tag != null, s: (r, at) => {
        const x = pawOn(at.tag + 8, 1); // its free end, away from the hole it swings on
        return [{ d: 0, eyes: "open" }].concat(go(0, x), hang, [{ d: 0, poke: "tag", flick: 15 }],
            R(3, [{ d: 70, paw: -25, pokeR: 16, hy: 2 }, { d: 120, paw: 12, pokeR: -6, hy: 1.5 }]), unhang,
            [{ d: 200, pokeR: 10, look: 0.6 }, { d: 200, pokeR: -7, look: -0.5 }, { d: 200, pokeR: 4, look: 0.3 }, { d: 280, pokeR: 0, look: 0, flick: 0, h: 300 },
                { d: 120, poke: "", eyes: "happy", lookY: 0, earL: 0, earR: 0, h: 500 }], lick);
    } },
    // the glass pushed to the table's edge, one slow shove at a time, eyes on you
    { n: "pushes the coffee level over", when: c => c.at.batt != null, s: (r, at) => {
        const x = pawOn(at.batt, -1);
        return [{ d: 0, eyes: "open" }].concat(go(0, x), [{ d: 200, face: -1 }], hang,
            [{ d: 0, poke: "batt" }, { d: 280, paw: -12, pokeR: -7, lookY: 0, look: 0, h: 500 }, { d: 280, paw: -20, pokeR: -13, h: 600 }, { d: 280, paw: -26, pokeR: -19, tail: 15, h: 700 }],
            unhang, [{ d: 280, pokeR: 6, eyes: "wide", earL: -20, earR: 20, e: "over" }, { d: 200, pokeR: -3 }, { d: 200, pokeR: 0, h: 400 },
                { d: 120, poke: "", look: -1, eyes: "half", earL: 0, earR: 0, tail: 0, h: 900 }], blink);
    } },
    { n: "taps along to the music", when: c => c.music && c.at.music != null, s: (r, at) => {
        const x = pawOn(at.music, 1);
        return [{ d: 0, eyes: "open" }].concat(go(0, x), hang, [{ d: 0, poke: "music" }, put("p1", "note", x + 2, 8, 0.7)],
            R(3, [{ d: 200, paw: -18, pokeR: -12, hr: -8, tail: 25, eyes: "happy" }, { d: 200, paw: 8, pokeR: 8, hr: 8, tail: -25 }]),
            [{ d: 280, p1o: 1, p1y: 1, p1x: x - 2, paw: -18, pokeR: -12, hr: -8 }, gone("p1", x - 6, -4, 280)],
            R(2, [{ d: 200, paw: 8, pokeR: 8, hr: 8, tail: 25 }, { d: 200, paw: -18, pokeR: -12, hr: -8, tail: -25 }]),
            unhang, [{ d: 200, pokeR: 0, hr: 0, tail: 0, h: 200 }, { d: 0, poke: "", h: 300 }], lick);
    } },
    // it meows down into the speaker; the speaker buzzes back
    { n: "meows at the speaker", when: c => c.at.vol != null, s: (r, at) => {
        const x = pawOn(at.vol, 1);
        return [{ d: 0, eyes: "open" }].concat(go(0, x), [lie, { d: 200, hy: 1.5, lookY: 1, earL: 10, earR: -10, h: 300 }, { d: 200, mouth: 0.7, eyes: "shut", h: 400 }, { d: 120, mouth: 0, eyes: "open", h: 300 },
            { d: 0, poke: "vol" }], R(5, [{ d: 70, pokeR: 13 }, { d: 70, pokeR: -13 }]),
            [put("p1", "bang", x - 3, 4, 0.9), { d: 70, pokeR: 0, by: -4.5, hy: -1.5, lookY: 0, eyes: "wide", earL: -30, earR: 30, p1o: 1, flick: 25 }, { d: 200, by: 0, h: 400 }, gone("p1", x - 5, 2, 200)],
            [{ d: 200, eyes: "squint", hy: 1.5, lookY: 1, h: 300 }, { d: 0, paw: 0, pawX: 0, pawY: 1, reach: 3, pawO: 1 }, { d: 120, reach: 14 }, { d: 70, paw: -30, pokeR: -14 }, { d: 120, paw: 0, pokeR: 6 }],
            unhang, [{ d: 200, pokeR: 0, earL: 0, earR: 0, flick: 0, h: 200 }, { d: 0, poke: "", eyes: "half", lookY: 0, h: 600 }], blink);
    } },
    // the busy machine's gauge is warm: it curls up on the rim above it, heat shimmering up round it
    { n: "naps on the warm gauge", when: c => c.at.gauge != null, s: (r, at) => {
        const x = Math.round(at.gauge - 15);
        // the room above the rim is 10 px: the heat and the z go beside it, not over it; the gauge rocks with its purr
        return [{ d: 0, eyes: "open" }].concat(go(0, x), [lie, { d: 200, hy: 1, lookY: 1, h: 300 }, put("p1", "steam", x + 33, 9, 1.1), { d: 280, p1o: 0.8, p1y: 6, eyes: "half", lookY: 0 },
            { d: 280, eyes: "happy", hy: 0.5, tail: -20, h: 400 }, put("p2", "z", x - 2, 7, 1), { d: 280, eyes: "shut", p2o: 1, p2y: 5, p2x: x - 4, poke: "gauge" }],
            R(3, [{ d: 280, sy: 1.05, pokeR: 4, p1y: 5, p1s: 1.2 }, { d: 280, sy: 1, pokeR: -2, p1y: 6, p1s: 1.1, h: 400 }]),
            [gone("p2", x - 8, 3, 280), { d: 280, p1o: 0, pokeR: 0, eyes: "half", h: 500 }, { d: 200, poke: "", tail: 0, hy: 0, eyes: "open" }]);
    } },
    // the battery's own mug: it leans in to look and goes in head first. Bar.qml draws a copy of the mug over the
    // cat while poke is "dunk", so the head is under the coffee and only the back half shows, hind legs kicking
    { n: "dunks into the coffee", when: c => c.at.mug != null, s: (r, at) => {
        const m = at.mug, x = Math.round(m - 4), rim = 24;
        return [{ d: 0, eyes: "open" }].concat(go(0, x), [{ d: 200, hy: 1.5, lookY: 1, look: -1, h: 300 }], R(3, [{ d: 70, hx: -0.6 }, { d: 70, hx: 0 }]),
            [{ d: 200, rot: -18, by: -1, eyes: "half", h: 400 }, { d: 0, free: true, gallop: true, poke: "dunk" },
                { d: 200, rot: -88, bx: m - 9.5, by: rim - 18.5, stride: -10, sx: 1.1, sy: 0.8, hy: 0, hx: 0, eyes: "wide", earL: -25, earR: 25, tail: 0, e: "in" },
                put("p2", "spray", m, rim - 1, 0.8), { d: 120, p2o: 1, p2y: rim - 6, p2s: 1.6 }, gone("p2", m + 3, rim - 8, 200)],
            R(5, [{ d: 70, stride: 25, tail: -40 }, { d: 70, stride: -45, tail: 40 }]), // head down, so stride 0 sticks the hind legs out sideways; stretched thin, they clear the body
            [{ d: 120, stride: -10, tail: 0, h: 600 }, put("p2", "foam", x + 7.5, 3.8, 0.9),
                { d: 280, rot: 0, bx: x, by: -1.5, stride: 0, sx: 1, sy: 1, eyes: "squint", earL: -15, earR: 15, p2o: 1, e: "over" }, { d: 0, free: false, gallop: false, poke: "", h: 500 }],
            R(3, [{ d: 70, hr: -14, p2x: x + 6.5, p2r: -14 }, { d: 70, hr: 14, p2x: x + 8.5, p2r: 14 }]),
            [gone("p2", x + 24, 0, 200), { d: 120, hr: 0, eyes: "open", earL: 0, earR: 0, h: 300 }], lick, go(x, 0));
    } },
    // a paw dipped in the battery's coffee and licked clean: bitter
    { n: "dips a paw in the coffee", when: c => c.at.mug != null, s: (r, at) => {
        const x = pawOn(at.mug, 1), dip = 16;
        return [{ d: 0, eyes: "open" }].concat(go(0, x), hang, [{ d: 280, reach: dip, h: 300 }], R(2, [{ d: 200, reach: dip - 3 }, { d: 200, reach: dip }]), unhang,
            [put("p1", "drip", x + 5.6, 14, 0.5), { d: 120, p1o: 1 }, gone("p1", x + 5.6, 26, 280), { d: 0, paw: 125, pawX: 2.5, pawY: 2, reach: 5.5 }, { d: 200, pawO: 1, hy: -1.5, lookY: 0, eyes: "half" }],
            R(3, [{ d: 120, mouth: 0.3, tongue: 1 }, { d: 120, mouth: 0.15, tongue: 0.4 }]),
            [{ d: 120, tongue: 0, mouth: 0 }, { d: 120, eyes: "squint", earL: -25, earR: 25, mouth: 0.5, hr: -8, h: 500 }, { d: 200, mouth: 0, hr: 0 }],
            R(3, [{ d: 70, paw: 100, pawX: 4 }, { d: 70, paw: 150, pawX: 1 }]), [{ d: 200, pawO: 0, hy: 0, eyes: "open", earL: 0, earR: 0, h: 300 }], blink);
    } },
    // hooks the tag's free end, lifts it high and lets go: it swings itself out
    { n: "lifts the tag and lets it drop", when: c => c.at.tag != null, s: (r, at) => {
        const x = pawOn(at.tag + 8, 1);
        return [{ d: 0, eyes: "open" }].concat(go(0, x), hang, [{ d: 0, poke: "tag" }, { d: 280, paw: -5, reach: 12.5, pokeR: -14, h: 200 }, { d: 280, paw: -10, reach: 11, pokeR: -30, eyes: "wide", h: 500 }],
            [{ d: 70, paw: 10, reach: 14, eyes: "open" }, { d: 200, pokeR: 22, e: "in" }, { d: 200, pokeR: -16, look: 0.6, reach: 3 }, { d: 0, pawO: 0, reach: 8, pawY: 0 },
                { d: 200, pokeR: 11, look: -0.5 }, { d: 200, pokeR: -7, look: 0.4 }, { d: 200, pokeR: 4, look: -0.2 }, { d: 280, pokeR: 0, look: 0, h: 200 },
                { d: 0, poke: "" }, { d: 120, eyes: "happy", lookY: 0, earL: 0, earR: 0, h: 500 }], blink);
    } },
    // taps the gauge's glass like someone checking a stuck needle, puzzles, then taps harder
    { n: "taps the gauge glass", when: c => c.at.gauge != null, s: (r, at) => {
        const x = pawOn(at.gauge, 1);
        return [{ d: 0, eyes: "open" }].concat(go(0, x), hang, [{ d: 0, poke: "gauge" }],
            R(2, [{ d: 70, reach: 16, pokeR: 4 }, { d: 120, reach: 13, pokeR: -2, h: 200 }]),
            [{ d: 120, pokeR: 0, hr: 14, earL: 10, earR: -20, h: 300 }, put("p1", "q", x + 2, 6, 0.8), { d: 200, p1o: 1, p1y: 4.5, h: 500 }, { d: 200, p1o: 0, hr: 0, earL: 0, earR: 0, eyes: "slit" }],
            R(3, [{ d: 70, reach: 17, pokeR: 12, hy: 2 }, { d: 70, reach: 13, pokeR: -10, hy: 1.5 }]),
            [{ d: 120, pokeR: 6 }, { d: 120, pokeR: -3 }, { d: 200, pokeR: 0 }], unhang, [{ d: 0, poke: "" }, { d: 120, eyes: "happy", lookY: 0, h: 500 }], blink);
    } },
    // with music on, an ear laid on the speaker, which hums against it
    { n: "listens at the speaker", when: c => c.music && c.at.vol != null, s: (r, at) => {
        const x = pawOn(at.vol, 1), hum = R(4, [{ d: 120, pokeR: 4, sy: 1.02, tail: 15 }, { d: 120, pokeR: -4, sy: 1, tail: -15 }]);
        return [{ d: 0, eyes: "open" }].concat(go(0, x), [lie, { d: 280, hy: 2, hr: -22, lookY: 1, earL: 20, h: 300 }, { d: 0, poke: "vol", eyes: "happy" }, put("p1", "note", x + 3, 9, 0.6)],
            hum, [{ d: 280, p1o: 1, p1y: 4, p1x: x + 1 }, gone("p1", x - 2, 0, 280)], hum,
            [{ d: 200, pokeR: 0, hy: 0, hr: 0, earL: 0, tail: 0, eyes: "half", lookY: 0 }, { d: 0, poke: "", h: 500 }], blink);
    } },
    // a note rises off the playing music; it watches it climb and leaps for it
    { n: "catches a note", when: c => c.music && c.at.music != null, s: (r, at) => {
        const n = at.music, x = Math.round(n - 5.6);
        return [{ d: 0, eyes: "open" }].concat(go(0, x), [lie, { d: 0, poke: "music" }, put("p1", "note", n, 24, 0.8), { d: 200, pokeR: -10, p1o: 1, p1y: 20, lookY: 1 }, { d: 200, pokeR: 6 },
            { d: 200, pokeR: 0, h: 100 }, { d: 0, poke: "" }, { d: 280, p1y: 15, p1x: n + 2, eyes: "wide", lookY: 0.5, e: "lin" },
            { d: 280, p1y: 10, p1x: n - 1, lookY: 0, earL: 10, earR: -10, e: "lin" }, { d: 280, p1y: 6, p1x: n + 1, lookY: -1, eyes: "slit", e: "lin" }],
            wig(x), [{ d: 0, paw: 180, pawX: 0, pawY: 0, reach: 3 }, { d: 200, by: -3, stand: 1, stride: 30, sy: 1.1, pawO: 1, reach: 8, p1y: 3, e: "out" },
                put("p2", "sparkle", n, 3, 0.4), { d: 120, p1o: 0, p2o: 1, p2s: 0.9, eyes: "happy" }, { d: 200, by: 0, stand: 0, stride: 0, sy: 1, reach: 3, p2o: 0 }, { d: 0, pawO: 0, reach: 8 }],
            heart("p1"), [{ d: 0, lookY: 0, earL: 0, earR: 0, h: 300 }], go(x, 0));
    } },
    { n: "zoomies into the clock", s: r => {
        const x = of(r, 0.6);
        return [{ d: 120, eyes: "wide", earL: -20, earR: 20 }].concat(go(0, x, "run"), go(x, 2, "run"),
            [put("p1", "bang", 30, 5, 0.8), { d: 70, bx: 0, rot: -6, sx: 0.9, p1o: 1, p1y: 3.5, eyes: "dizzy" }, { d: 200, rot: 0, sx: 1, h: 200 }, { d: 200, p1o: 0 }, put("p2", "sparkle", 24, 4, 0.5)],
            R(2, [{ d: 200, rot: 4, p2o: 1, p2x: 28, p2y: 2 }, { d: 200, rot: -4, p2x: 20, p2y: 5 }]), [gone("p2", 22, 3), { d: 200, rot: 0, h: 500 }, lie, { d: 200, face: 1, eyes: "open", h: 300 }]);
    } },
    { n: "pounces on the clock from afar", s: r => {
        const x = of(r, 0.5);
        return [{ d: 0, eyes: "open" }].concat(go(0, x), [{ d: 200, face: -1, eyes: "slit", look: -1, earL: 8, earR: -8, sy: 0.9, by: -1 }], wig(x), go(x, -8, "run"),
            [{ d: 200, bx: 2, by: -2, stride: 40, sx: 1.1 }, { d: 120, by: 0, stride: 0, sx: 1, stand: 0, hy: 0, sy: 1 }, { d: 0, paw: 70, reach: 8 }, { d: 120, pawO: 1, paw: 95, eyes: "wide" },
                { d: 70, paw: 60 }, { d: 70, paw: 95 }, { d: 70, paw: 60 }, { d: 120, paw: 70, h: 300 }, { d: 120, pawO: 0, eyes: "happy", h: 600 }]);
    } },
    { n: "sleepwalks to the edge", s: r => {
        const x = -r + 4;
        return [{ d: 0, eyes: "shut" }, put("p1", "z", 4, 8, 0.6)].concat(go(0, x, "sneak").map((s, i) => s.bx !== undefined ? Object.assign(s, { p1x: s.bx + 1, p1y: 6 + i % 2, p1o: 0.8, hy: 0.5 }) : s),
            [{ d: 200, p1o: 0 }, { d: 120, bx: x - 6, rot: -10, eyes: "wide", earL: -25, earR: 25 }, { d: 200, bx: x + 2, rot: 0 }, { d: 200, look: -1, h: 300 }, { d: 200, look: 1, h: 300 }, { d: 200, look: 0, eyes: "open", earL: 0, earR: 0, h: 400 }]);
    } },
    { n: "trips over its own feet", s: r => {
        const x = of(r, 0.45);
        return [{ d: 0, eyes: "open" }].concat(go(0, x, "trot"), [{ d: 120, bx: x - 6, rot: -14, by: 1, stride: 35, eyes: "wide", earL: -20, earR: 20 }, put("p1", "dust", x + 1, 14, 0.5),
            { d: 200, rot: 0, by: 0, stand: 0, stride: 0, hy: 0, p1o: 1, p1s: 1.1, p1y: 13 }, gone("p1", x - 2, 12, 200), { d: 200, look: 1, earL: 0, earR: 0, h: 500 }, { d: 200, look: -1, h: 500 }, { d: 200, look: 0 }], lick);
    } },
    { n: "a mouse runs between its legs", s: r => {
        const x = of(r, 0.4);
        return [{ d: 0, eyes: "open" }].concat(go(0, x), [put("p1", "mouse", x - 40, 13, 0.9), { d: 200, p1o: 1, p1x: x - 15, e: "lin" }, { d: 280, p1x: x + 15, eyes: "wide", lookY: 1, look: -0.5, e: "lin", by: -2.5, stride: 20 },
            { d: 280, p1x: x + 45, e: "lin", p1o: 0, face: -1, look: -1 }, { d: 200, lookY: 0, by: -1.5, stride: 0, h: 600 }, { d: 200, face: 1, h: 200 }, { d: 200, face: -1, h: 400 }, { d: 120, eyes: "half", h: 400 }]);
    } },
    { n: "sharpens its claws", s: r => {
        const x = of(r, 0.35);
        return [{ d: 0, eyes: "open" }].concat(go(0, x), [{ d: 200, rot: -5, sx: 1.1, hx: -2, eyes: "squint", tail: -10 }, put("p1", "claw", x + 6, 14.5, 0.8)], R(6, [{ d: 70, stride: 30 }, { d: 70, stride: -20 }]),
            [{ d: 200, stride: 0, p1o: 1 }], R(4, [{ d: 70, stride: 30 }, { d: 70, stride: -20 }]), [{ d: 200, stride: 0, rot: 0, sx: 1, hx: 0, eyes: "happy", look: -1, lookY: 1, h: 1200 }, { d: 280, p1o: 0, lookY: 0, h: 200 }]);
    } },
    { n: "a hairball", s: r => {
        const x = of(r, 0.3);
        return [{ d: 0, eyes: "open" }].concat(go(0, x), [{ d: 200, eyes: "squint", hy: 0.5, hr: -6 }], R(3, [{ d: 120, sy: 1.12, sx: 0.95, mouth: 0.6, hx: -1 }, { d: 200, sy: 0.95, sx: 1.03, mouth: 0.2, hx: 0 }]),
            [put("p1", "hairball", x + 1, 10.5, 0.5), { d: 120, mouth: 1, hx: -1.5, sy: 1, sx: 1, p1o: 1, p1x: x - 3, p1s: 1 }, { d: 200, mouth: 0, hx: 0, hy: -1, hr: 0, eyes: "open", look: -1, lookY: 1, h: 900 },
                { d: 200, eyes: "happy", lookY: 0, look: 0, h: 600 }], go(x, 0), [gone("p1", x - 3, 10.5)]);
    } },
    { n: "spooked by a ghost", when: c => c.month === 9, s: r => {
        const x = of(r, 0.5), n = 8;
        const s = [{ d: 0, eyes: "open" }].concat(go(0, x), [put("p1", "ghost", x - 22, 6, 1.2), { d: 280, p1o: 0.85, p1y: 5, h: 200 },
            { d: 120, eyes: "wide", sx: 1.1, sy: 1.15, earL: -35, earR: 35, tail: -5, mouth: 1, rot: 3, h: 300 }, { d: 200, mouth: 0.3 }]);
        for (let i = 1; i <= n; i++)
            s.push({ d: 200, e: "lin", bx: Math.round(x * (1 - i / n)), stride: i % 2 ? -14 : 14, by: i % 2 ? -2 : -1.5, p1x: x - 22 - x * i / n * 0.4, p1y: i % 2 ? 4.5 : 5.5 });
        return s.concat([{ d: 200, stride: 0, rot: 0, mouth: 0, p1o: 0 }, { d: 200, sx: 1, sy: 1, earL: 0, earR: 0, eyes: "open", h: 500 }]);
    } },
    { n: "follows the sunbeam", when: c => c.day && c.weather === "clear", s: r => {
        const a = of(r, 0.3), b = of(r, 0.6);
        return [put("p1", "sun", a + 15, 12, 2.5), { d: 280, p1o: 1, eyes: "half", h: 400 }].concat(go(0, a), [lie, { d: 280, sx: 1.1, sy: 0.9, eyes: "happy", h: 2000 },
            { d: 280, p1x: a + 15 + (b - a) / 3, e: "lin" }, { d: 280, p1x: a + 15 + (b - a) * 2 / 3, e: "lin" }, { d: 280, p1x: b + 15, e: "lin", sx: 1, sy: 1, eyes: "half", h: 300 }, { d: 120, look: -1, h: 500 }],
            go(a, b), [lie, { d: 280, sx: 1.12, sy: 0.88, eyes: "happy", h: 2500 }, { d: 280, p1o: 0 }]);
    } },
    { n: "chases bubbles", s: r => {
        let s = [{ d: 0, eyes: "wide", look: -1, lookY: -1 }], from = 0;
        for (const f of [0.25, 0.5, 0.75]) {
            const x = of(r, f);
            s = s.concat([put("p1", "bubble", from - 16, 6, 1.2), { d: 200, p1o: 1 }], lead(go(from, x, "trot"), "p1", -6, i => i % 2 ? 5 : 6.5),
                [{ d: 200, by: -2, hy: -1.5, p1x: x - 2, p1y: 4 }, { d: 70, p1s: 2.2, p1o: 0 }, { d: 120, by: -1.5, hy: -1, eyes: "squint", h: 250 }, { d: 0, eyes: "wide" }]);
            from = x;
        }
        return s.concat([{ d: 200, eyes: "happy", lookY: 0, h: 700 }]);
    } },
    { n: "the fly that won't leave", s: r => {
        const x = of(r, 0.45), y = -r + 6;
        return [put("p1", "fly", -6, 5, 0.8), { d: 200, p1o: 1, eyes: "open", look: -1 }].concat(flight("p1", [[2, 3, 0, -1], [-4, 6, -1, 0], [4, 4, 0, -1]], 1),
            [{ d: 0, paw: 100, reach: 8 }, { d: 120, pawO: 1, paw: 130, eyes: "squint" }, { d: 120, paw: 100, pawO: 0, p1x: 12, p1y: 2 }], lead(go(0, x), "p1", 8, i => i % 2 ? 3 : 5),
            [{ d: 200, eyes: "squint", earL: -20, earR: 20 }], R(2, [{ d: 120, hr: -12, p1x: x + 2, p1y: 3 }, { d: 120, hr: 12, p1x: x + 12, p1y: 5 }]), [{ d: 120, hr: 0 }],
            lead(go(x, y, "run"), "p1", 10, i => i % 2 ? 3 : 5), [lie, { d: 280, p1x: y + 6, p1y: 5.2, p1s: 0.7, h: 300 }, { d: 280, sy: 1.08, eyes: "half", h: 250 }, { d: 280, sy: 0.96, h: 1500 },
                gone("p1", y - 20, 1), { d: 200, sy: 1, eyes: "open", earL: 0, earR: 0, h: 300 }]);
    } },
    { n: "shakes off the rain", when: c => c.weather === "rain", s: r => {
        const x = of(r, 0.4);
        return [{ d: 0, eyes: "open" }].concat(go(0, x), [put("p1", "drop", x + 12, -2, 0.7), { d: 280, p1o: 1, p1y: 6, e: "in" }, { d: 70, p1s: 1.6, p1o: 0, earL: -30, earR: 30, eyes: "squint" },
            put("p2", "spray", x + 8, 8, 0.8)], R(6, [{ d: 70, rot: -4, sx: 1.04, p2o: 1, p2x: x + 4 }, { d: 70, rot: 4, sx: 0.96, p2x: x + 26 }]),
            [{ d: 120, rot: 0, sx: 1, p2o: 0, earL: 0, earR: 0, eyes: "open", h: 300 }], go(x, 0, "trot"));
    } },
    { n: "stalks something only it can see", s: r => {
        const x = of(r, 0.6), g = low(go(0, x, "sneak"));
        g.forEach((s, i) => { if (i % 4 === 3) s.h = 700; });
        return [{ d: 200, eyes: "slit", look: -1, earL: 8, earR: -8 }].concat(g, R(2, [{ d: 120, tail: -25 }, { d: 120, tail: 20 }]), wig(x), pounce(x - 14),
            [{ d: 200, eyes: "open", look: -1, lookY: 1, h: 600 }, { d: 200, look: 1, lookY: 0, h: 500 }, { d: 120, eyes: "half", look: 0, earL: 0, earR: 0 }]);
    } },
    { n: "asks for dinner", when: c => c.hour >= 17 && c.hour < 21, s: r => {
        const x = of(r, 0.5);
        return [{ d: 0, eyes: "open" }].concat(go(0, x), [{ d: 200, hy: 0.5, lookY: 1, look: -1, h: 500 }, { d: 200, hy: -1, lookY: 0, h: 200 }, { d: 120, mouth: 0.6, hr: -6 }, { d: 200, mouth: 0, hr: 0, h: 200 }],
            go(x, 0), [{ d: 200, face: 1, stand: 0, by: 0, hy: -1, hr: -6 }, put("p1", "bubble", 0, 8, 0.6), put("p2", "fish", 0, 8, 0.3),
                { d: 280, p1o: 0.9, p1s: 2.4, p1x: -6, p1y: 5.5, p2o: 1, p2s: 0.9, p2x: -6, p2y: 5.5 }, { d: 120, mouth: 0.8 }, { d: 200, mouth: 0.2 }, { d: 120, mouth: 0.6 }, { d: 200, mouth: 0, h: 1500 }, { d: 280, p1o: 0, p2o: 0, hr: 0 }]);
    } },
    { n: "rolls along the rim", s: r => {
        const s = [{ d: 200, eyes: "happy", rot: -6, sy: 0.88, hr: -20 }];
        let x = 0, f = 1;
        for (let i = 0; i < Math.min(8, Math.floor(r / 16)); i++) {
            x -= 8; f = -f;
            s.push({ d: 120, bx: x + 4, sy: 0.6, sx: 1.1, earL: -25, earR: 25, tailUp: 1, tail: 20 }, { d: 120, bx: x, face: f, sy: 0.88, sx: 1, tailUp: 0 });
        }
        return s.concat([{ d: 200, rot: 0, sy: 1, hr: 0, eyes: "open", earL: 0, earR: 0, h: 900 }]);
    } },
    { n: "plays with a toy mouse", s: r => {
        const a = of(r, 0.35), b = of(r, 0.7);
        return [put("p1", "mouse", -5, 9.8, 0.9), { d: 200, p1o: 1, eyes: "wide", look: -1 }, { d: 0, paw: 70, reach: 8 }, { d: 120, pawO: 1, paw: 95 },
            { d: 200, paw: 70, p1x: (a - 4) / 2, p1y: 2, p1r: -200 }, { d: 200, p1x: a - 8, p1y: 9.8, p1r: -360, e: "in", pawO: 0 }]
            .concat(go(0, a, "run"), [{ d: 120, hy: 0, hr: -10 }, { d: 200, hr: 20, hy: -1.5, p1x: a - 6, p1y: 1, p1r: -540 }, { d: 200, p1x: (a + b) / 2, p1y: 0, p1r: -700, e: "lin" },
                { d: 200, p1x: b - 8, p1y: 9.8, p1r: -720, e: "in", hr: 0 }], go(a, b, "run"), pounce(b - 6), [{ d: 200, p1y: 12, eyes: "happy", h: 700 }, { d: 120, hy: -1, mouth: 0.3 }]);
    } },
    { n: "naps in a box at the far end", s: r => {
        const x = -r + 6;
        return [put("p1", "box", x + 17, 12.5), { d: 280, p1o: 1, eyes: "open", look: -1, h: 300 }].concat(go(0, x + 20),
            [{ d: 200, bx: x + 8, by: -2, stride: 40 }, { d: 200, bx: x, by: 1.5, stand: 0, stride: 0, sy: 0.82, sx: 0.9, hy: 0, tailUp: 0, eyes: "half", h: 400 }, { d: 0, eyes: "shut" },
                put("p2", "z", x + 2, 8, 0.6), { d: 280, p2o: 1, p2x: x, p2y: 6 }, { d: 280, p2x: x - 2, p2y: 4.5, p2s: 0.8, h: 200 }, gone("p2", x - 4, 3), { d: 280, sy: 0.86, h: 1500 }, { d: 280, sy: 0.82, h: 1500 },
                { d: 120, eyes: "open", h: 300 }, { d: 200, sy: 1, sx: 1, stand: 1, by: -1.5 }, { d: 280, p1o: 0 }]);
    } },
    { n: "fetches the bean", s: r => {
        const x = of(r, 0.8);
        return [put("p1", "bean", -4, 9.6, 1, 90), { d: 200, p1o: 1, eyes: "open", look: -1, h: 300 }, { d: 0, paw: 70, reach: 8 }, { d: 120, pawO: 1, paw: 95 },
            { d: 200, paw: 70, pawO: 0, p1x: x * 0.4, p1y: 3, p1r: -200, e: "lin" }, { d: 280, p1x: x * 0.75, p1y: 3, p1r: -400, e: "lin" }, { d: 280, p1x: x - 4, p1y: 9.6, p1r: -450, e: "in" }]
            .concat(go(0, x, "trot"), [{ d: 200, hy: 0.5, p1x: x + 3.5, p1y: 11, p1r: 0 }], go(x, 0, "trot", "p1"),
                [{ d: 200, face: 1, stand: 0, by: 0, hy: 0, p1x: -4, p1y: 9.6, p1r: 90, look: 1, h: 1200 }, { d: 120, mouth: 0.5 }, { d: 200, mouth: 0, h: 400 }, { d: 280, p1o: 0 }]);
    } },
    { n: "tries a new spot", s: r => {
        const a = of(r, 0.3), b = of(r, 0.7);
        return [{ d: 0, eyes: "half" }].concat(go(0, a), circle, [lie, { d: 280, sy: 0.94, h: 600 }], R(3, [{ d: 120, rot: -3, eyes: "squint" }, { d: 120, rot: 3 }]),
            [{ d: 200, rot: 0, sy: 1, eyes: "open", h: 300 }], go(a, b), circle, [lie, { d: 280, sy: 0.94, h: 500 }, { d: 120, hr: -10, earL: -20, h: 300 }, { d: 120, hr: 0, earL: 0, eyes: "squint", h: 400 },
                { d: 0, eyes: "open" }], go(b, 0), circle, [lie, { d: 280, sy: 1.08, sx: 0.98, h: 250 }, { d: 280, sy: 1, sx: 1, eyes: "happy", h: 900 }]);
    } },
    { n: "chases a dust bunny", s: r => {
        const x = of(r, 0.7);
        return [put("p1", "fluff", -8, 9.8), { d: 280, p1o: 1, eyes: "open", look: -1, h: 300 }, { d: 280, p1x: -20, p1r: -180, e: "lin" }]
            .concat(lead(go(0, x, "trot"), "p1", -12, i => i % 2 ? 9 : 9.8).map((s, i) => s.p1x !== undefined ? Object.assign(s, { p1r: -180 - i * 90 }) : s),
                [{ d: 200, p1x: x - 6 }, { d: 200, hy: 0.5, hx: -1, lookY: 1 }, { d: 70, hx: -1.5 }, { d: 70, hx: -1 }, { d: 280, hy: -1.5, hx: 0, hr: -10, eyes: "squint", mouth: 0.3, lookY: 0, h: 250 },
                    { d: 70, hy: 0.5, hx: -1.5, hr: 6, mouth: 0.6, p1x: x - 24, p1y: 3, p1r: 200 }, gone("p1", x - 30, -2, 200), { d: 200, hx: 0, hy: -1, hr: 0, mouth: 0, eyes: "open", h: 500 }], blink);
    } },
    { n: "chased by the mouse", s: r => [put("p1", "mouse", 40, 9.8, 1, 0, -1), { d: 280, p1o: 1, p1x: 34 }, { d: 200, eyes: "open", look: 1, h: 300 },
        { d: 70, eyes: "wide", earL: -30, earR: 30, by: -2, stand: 1, sx: 1.05, sy: 1.1 }, { d: 120, by: -1.5, sx: 1, sy: 1 }]
        .concat(lead(go(0, -r + 4, "run"), "p1", 38, 9.8), [{ d: 200, face: -1, earL: 0, earR: 0, eyes: "slit", sx: 1.1, sy: 1.12, h: 300 }, { d: 120, p1f: 1, h: 200 }, { d: 120, sx: 1, sy: 1 }],
            lead(go(-r + 4, 0, "run"), "p1", 40, 9.8), [gone("p1", 60, 9.8, 200)]) }
];

// ---- the moves of the skins (Skins.js): a worn skin's own join the random draw ----
// A head's thing held to its mouth sits about (2.6, 13.8); the screen's top edge is y 1, so nothing rises above y 2.

// a prop rises from x, y and fades as it goes
function up(p, kind, x, y, s) {
    s = s ?? 1;
    return [put(p, kind, x, y, s * 0.6), { d: 200, [p + "o"]: 1, [p + "y"]: y - 3, [p + "s"]: s }, gone(p, x + 0.6, Math.max(2, y - 7))];
}
// a prop drifts down past x, swaying
function fall(p, kind, x, s) {
    return [put(p, kind, x, 2, s ?? 0.8, 30), { d: 280, e: "lin", [p + "o"]: 1, [p + "y"]: 6, [p + "x"]: x - 2, [p + "r"]: -20 },
        { d: 280, e: "lin", [p + "y"]: 10, [p + "x"]: x + 1, [p + "r"]: 25 }, gone(p, x - 1, 14)];
}
// two step lists at once, b starting off steps after a
function both(a, b, off) {
    const out = [], dd = x => x.d ?? (Object.keys(x).length ? 200 : 0);
    for (let i = 0; i < Math.max(a.length, b.length + off); i++) {
        const x = a[i] ?? {}, y = b[i - off] ?? {};
        out.push(Object.assign({}, x, y, { d: Math.max(dd(x), dd(y)), h: Math.max(x.h ?? 0, y.h ?? 0) }));
    }
    return out;
}
// chewing what is held at the mouth, which shrinks as it goes
function chew(p, n, s) {
    const out = [];
    for (let i = 0; i < n; i++)
        out.push({ d: 70, mouth: 0.45, [p + "s"]: s * (1 - i / (n + 2)) }, { d: 70, mouth: 0.05 });
    return out;
}
const seed = x => [put("p1", "bean", x, 15, 0.5), { d: 120, p1o: 1 }, { d: 200, p1x: 3, p1y: 13.8, p1s: 0.3, mouth: 0.4 }, { d: 70, p1o: 0, mouth: 0 }];
const drip = [put("p2", "drip", -1, 9, 0.5), { d: 120, p2o: 1 }, { d: 280, p2y: 13.4, e: "in" }, { d: 0, p2o: 0 }];
const flap = steps => steps.map((s, i) => Object.assign({ wing: i % 2 ? 22 : -14 }, s));
const sink = by => [{ d: 280, by: by / 3, e: "lin" }, { d: 280, by: 2 * by / 3, e: "lin" }, { d: 280, by, e: "lin" }];

const extra = {};
[
    // the animals
    { n: "binky", s: [{ d: 0, eyes: "happy" }].concat(R(2, [{ d: 120, stand: 1, by: -3, rot: -12, sx: 1.05, earL: 12, earR: -12, e: "out" }, { d: 120, by: -1, rot: 8, e: "in" }, { d: 120, stand: 0, by: 0, rot: 0, sx: 1 }]), [{ earL: 0, earR: 0, h: 300 }], blink) },
    { n: "play bow", s: [{ d: 200, eyes: "wide", earL: 10, earR: -10, stand: 1, by: -1.5, tailUp: 1 }, { d: 200, rot: -14, hy: 1.5, hx: -1 }]
        .concat(R(4, [{ d: 120, tail: 28 }, { d: 120, tail: -12 }]), [{ d: 200, rot: 0, hy: 0, hx: 0, tail: 0, eyes: "happy", h: 300 }]) },
    { n: "rears up", s: [{ d: 200, eyes: "open", earL: 10, earR: -10, stand: 1, by: -1.5, tailUp: 1 }, { d: 280, rot: 26, hr: -18, e: "over" }, { d: 0, paw: 105, reach: 6, pawX: -2.5, pawY: 0.5, pawO: 1 }]
        .concat(R(2, [{ d: 200, paw: 135, eyes: "wide" }, { d: 200, paw: 100, eyes: "open" }]), [{ d: 0, pawO: 0 }, { d: 280, rot: 0, hr: 0 }, { d: 200, stand: 0, by: 0, tailUp: 0, earL: 0, earR: 0, eyes: "happy", h: 400 }]) },
    { n: "washes a snack", s: [{ d: 200, eyes: "open", lookY: 1, hy: 0.5 }, put("p1", "fish", 3, 15, 0.6), { d: 200, p1o: 1 }]
        .concat(R(4, [{ d: 120, fa: -1.2, fb: 0, p1x: 2.4, p1r: -10 }, { d: 120, fa: 0, fb: -1.2, p1x: 3.6, p1r: 10 }]),
            [{ d: 200, p1x: 2.6, p1y: 13.8, p1r: 0, fa: 0, fb: 0, lookY: 0, hy: 0, eyes: "happy" }], chew("p1", 4, 0.6), [gone("p1", 2, 13.8, 200), { h: 300 }]) },
    { n: "ear tufts twitch", s: [{ d: 120, eyes: "open", look: -1 }].concat(R(2, [{ d: 70, earL: 14 }, { d: 70, earL: 0, h: 120 }]), [{ d: 200, look: 1 }],
        R(2, [{ d: 70, earR: -14 }, { d: 70, earR: 0, h: 120 }]), [{ d: 200, look: 0, h: 300 }], blink) },
    { n: "roar", s: [{ d: 200, eyes: "open", hy: -1 }, { d: 120, hy: -2, hr: -10, mouth: 1, eyes: "squint", earL: -25, earR: 25 }, put("p1", "roar", 0, 11, 0.6),
        { d: 200, p1o: 1, p1x: -3, p1s: 1.1, h: 500 }, gone("p1", -6, 11, 200), { d: 200, mouth: 0, hr: 0, hy: 0, earL: 0, earR: 0, eyes: "happy", h: 400 }] },
    { n: "hugs its tail", s: [{ d: 200, eyes: "half", hy: 0.8, hr: 6 }, { d: 280, flick: 10, feet: 1.5 }, { d: 200, eyes: "shut", h: 400 }].concat(heart("p1"), [{ h: 600 }, { d: 200, flick: 0, feet: 0, hy: 0, hr: 0 }]) },
    { n: "howl", s: [{ d: 200, eyes: "open", hy: -1 }, { d: 280, hr: 26, hy: -2, hx: 0.5, eyes: "shut", earL: -15, earR: 15 }, { d: 200, mouth: 0.7 }, put("p1", "note", 2, 7, 0.6),
        { d: 280, p1o: 1, p1x: 0, p1y: 4, p1s: 0.8, mouth: 0.9 }, { d: 280, p1x: -2, p1y: 3, h: 400 }, gone("p1", -4, 2), { d: 200, mouth: 0 },
        { d: 280, hr: 0, hy: 0, hx: 0, earL: 0, earR: 0, eyes: "happy", h: 400 }] },
    { n: "nibbles cheese", s: [{ d: 120, eyes: "open", lookY: 1 }, put("p1", "cheese", 2.4, 14, 0.8), { d: 200, p1o: 1, h: 200 }, { d: 0, eyes: "happy" }]
        .concat(chew("p1", 6, 0.8), [gone("p1", 2.4, 14, 200), { d: 200, lookY: 0, tongue: 0.6, mouth: 0.3 }, { d: 200, tongue: 0, mouth: 0, h: 300 }]) },
    { n: "stuffs its cheeks", s: [{ d: 120, eyes: "wide", lookY: 1 }].concat(seed(-3), seed(-1), seed(-5), [{ d: 200, hx: -0.5, sx: 1.04, lookY: 0, eyes: "happy", h: 500 }, { d: 200, hx: 0, sx: 1 }]) },
    { n: "juggles a pebble", s: [{ d: 120, eyes: "open", hy: -0.5 }, put("p1", "pebble", 5, 13.6, 0.9), { d: 120, p1o: 1 }]
        .concat(R(4, [{ d: 200, p1y: 6, p1r: 180, fa: -1.5, lookY: -1, e: "out" }, { d: 200, p1y: 13.6, p1r: 360, fa: 0, lookY: 0.5, e: "in" }]), [{ d: 200, p1o: 0, hy: 0, lookY: 0, eyes: "happy", h: 400 }]) },
    { n: "scratches its back", s: [{ d: 200, eyes: "happy", mouth: 0.25 }].concat(R(5, [{ d: 120, rot: 4, bx: 0.6, hr: -3 }, { d: 120, rot: -3, bx: -0.4, hr: 3 }]),
        [{ d: 200, rot: 0, bx: 0, hr: 0, mouth: 0 }], up("p1", "fluff", 20, 8, 0.8), [{ h: 300 }]) },
    { n: "munches bamboo", s: [{ d: 120, eyes: "open" }, put("p1", "bamboo", 2, 13.8, 0.9, -20), { d: 200, p1o: 1, eyes: "happy" }].concat(chew("p1", 7, 0.9), [gone("p1", 1, 13.8, 200), { h: 300 }]) },
    { n: "war dance", s: [{ d: 120, eyes: "wide", mouth: 0.6, earL: 12, earR: -12, stand: 1, by: -1.5, sy: 1.08 }]
        .concat(R(3, [{ d: 120, by: -3, bx: -3, rot: -6, e: "out" }, { d: 120, by: -1.5, bx: -5, rot: 0, e: "in" }, { d: 120, by: -3, bx: -2, rot: 6, e: "out" }, { d: 120, by: -1.5, bx: 0, rot: 0, e: "in" }]),
            [{ d: 200, stand: 0, by: 0, sy: 1, mouth: 0, earL: 0, earR: 0, eyes: "happy", h: 300 }]) },
    { n: "blows bubbles", s: [{ d: 200, eyes: "open", mouth: 0.3, hy: -0.5 }].concat(both(up("p1", "bubble", 1, 12, 0.8), up("p2", "bubble", 0, 11, 0.6), 1), up("p1", "bubble", 1.5, 12, 1),
        [{ d: 200, mouth: 0, hy: 0, eyes: "happy", h: 400 }]) },
    { n: "hot spring", s: [{ d: 280, eyes: "shut", by: 1.5, sy: 0.92, earL: -10, earR: 10 }, put("p2", "yuzu", 7.5, 4.6, 0.7), { d: 200, p2o: 1 }]
        .concat(up("p1", "steam", 18, 10), up("p1", "steam", 10, 11), up("p1", "steam", 22, 10), [{ h: 400 }, { d: 200, p2o: 0 }, { d: 280, by: 0, sy: 1, earL: 0, earR: 0 }]) },
    { n: "mouse dive", s: r => {
        const x = of(r, 0.35);
        return [{ d: 0, eyes: "open" }].concat(low(go(0, x, "sneak")), [
            { d: 200, earL: 12, earR: -12, hy: 1, lookY: 1, eyes: "wide", h: 600 }, // it hears one under the snow
            { d: 200, sy: 0.85, h: 200 },
            { d: 200, by: -3, bx: x - 5, rot: 25, sx: 1.1, sy: 1, stride: 30, e: "out" },
            { d: 200, by: 2, bx: x - 9, rot: -55, stride: 0, e: "in" },
            { d: 120, by: 6, h: 500 }, // nose first, in up to its haunches
            { d: 200, by: -1.5, rot: 0, hy: -1, lookY: 0, earL: 0, earR: 0, eyes: "happy" },
            put("p1", "mouse", x - 9 + 3.5, 11, 0.8, 0, -1), { d: 120, p1o: 1, h: 400 }
        ], go(x - 9, 0, "trot", "p1"), [gone("p1", 26.5, 11, 200)]);
    } },

    // the characters
    { n: "pulls a shot", s: [{ d: 200, eyes: "open", lookY: 1 }, put("p1", "cup", -1, 14.6, 0.9), { d: 200, p1o: 1 }].concat(drip, drip,
        [put("p2", "steam", -1, 12, 0.6), { d: 280, p2o: 1, p2y: 10, eyes: "happy" }, gone("p2", -0.6, 7), { d: 200, p1x: 2.6, p1y: 13.8, lookY: 0 },
            { d: 200, mouth: 0.3, tongue: 0.6, h: 300 }, { d: 200, mouth: 0, tongue: 0 }, gone("p1", 0, 14.6, 200)]) },
    { n: "floats off", s: [{ d: 200, eyes: "open", earL: 8, earR: -8 }, { d: 280, by: -1.2, rot: 3, e: "lin" }, { d: 280, by: -2.4, rot: -3, e: "lin" },
        { d: 280, by: -3, rot: 2, eyes: "happy", look: -1, h: 300 }, { d: 280, by: -2.6, rot: -2, look: 1, h: 300 }, { d: 280, by: -3, rot: 0, look: 0 },
        { d: 280, by: -1.6, e: "lin" }, { d: 280, by: 0, earL: 0, earR: 0 }] },
    { n: "casts a spell", s: [{ d: 200, eyes: "slit", earL: 10, earR: -10 }, { d: 0, paw: 150, reach: 7, pawO: 1 }, { d: 200, paw: 175 }, put("p1", "star", 2, 5, 0.4),
        { d: 200, paw: 120, p1o: 1, p1s: 1, p1r: 72, p1x: -2, e: "over" }, put("p2", "sparkle", -4, 8, 0.4), { d: 200, p2o: 1, p2s: 0.9, p1r: 144, h: 200 },
        { d: 280, p1o: 0, p2o: 0, p1s: 1.4, p2s: 1.3 }, { d: 200, paw: 70 }, { d: 0, pawO: 0, eyes: "happy", earL: 0, earR: 0, h: 400 }] },
    { n: "spyglass", s: [{ d: 200, eyes: "winkR" }, put("p1", "spyglass", 4.2, 10.1, 0.9), { d: 200, p1o: 1 },
        { d: 280, look: -1, hr: -4, h: 500 }, { d: 280, hr: 4, p1y: 9.6, h: 500 }, { d: 280, hr: 0, p1y: 10.1, h: 300 }, gone("p1", 4.2, 12, 200), { d: 0, eyes: "open", look: 0, h: 300 }].concat(blink) },
    { n: "charges", s: r => [{ d: 200, eyes: "squint", earL: -20, earR: 20, sx: 0.9, h: 400 }, { d: 120, sx: 1 }].concat(go(0, -r + 6, "run"),
        [{ d: 120, rot: 18, by: -3, hr: -10 }, put("p1", "bang", -r + 3, 4, 0.9), { d: 200, p1o: 1, h: 300 }, { d: 200, rot: 0, by: -1.5, hr: 0, p1o: 0, eyes: "happy", earL: 0, earR: 0, h: 400 }]) },
    { n: "vanishes in smoke", s: [{ d: 200, eyes: "squint" }, put("p1", "dust", 15, 11, 2), { d: 120, p1o: 1, p1s: 3.6 }, { d: 0, by: 16 }, { d: 280, p1o: 0, p1s: 4.4, h: 900 },
        put("p1", "dust", 15, 11, 2), { d: 120, p1o: 1, p1s: 3.6 }, { d: 0, by: 0, eyes: "happy" }, gone("p1", 15, 9, 280), { h: 300 }] },
    { n: "paints", s: [{ d: 200, eyes: "open", lookY: 1 }, { d: 0, paw: 70, reach: 8, pawO: 1 }].concat(
        R(3, [{ d: 120, paw: 40 }, { d: 120, paw: 80 }]), [put("p1", "paint", -3, 14, 0.8), { d: 200, p1o: 1, paw: 70, eyes: "happy", h: 400 }, { d: 0, pawO: 0 },
            { d: 280, lookY: 0, hr: -6, h: 500 }, gone("p1", -3, 14, 280), { d: 200, hr: 0 }]) },
    { n: "drops a beat", s: [{ d: 200, eyes: "half", earL: -8, earR: 8 }].concat(both(R(6, [{ d: 120, hy: 1, hr: -6 }, { d: 120, hy: -0.5, hr: 4 }]),
        up("p1", "note", 0, 8, 0.7).concat(up("p1", "note", -2, 9, 0.6), up("p1", "note", 1, 8, 0.7)), 1), [{ d: 200, hy: 0, hr: 0, earL: 0, earR: 0, eyes: "happy", h: 300 }]) },
    { n: "beckons", s: [{ d: 200, eyes: "happy", hr: -6 }, { d: 0, paw: 165, reach: 6, pawO: 1 }].concat(R(4, [{ d: 200, paw: 130 }, { d: 200, paw: 168 }]),
        [{ d: 200, paw: 70 }, { d: 0, pawO: 0 }, { d: 200, hr: 0, h: 300 }]) },
    { n: "calls lightning", s: [{ d: 200, eyes: "open", lookY: -1, earL: 10, earR: -10, h: 300 }, put("p1", "bolt", -5, 6, 1.2), { d: 70, p1o: 1, eyes: "wide", earL: -30, earR: 30, flick: 25, h: 200 },
        { d: 120, p1o: 0 }, { d: 70, p1o: 1, h: 120 }, { d: 200, p1o: 0, h: 300 }, { d: 200, lookY: 0, earL: 0, earR: 0, flick: 0, eyes: "happy", h: 400 }] },
    { n: "sips tea", s: [{ d: 200, eyes: "open" }, put("p1", "cup", 2.6, 14, 0.9), { d: 200, p1o: 1 }, put("p2", "steam", 2.6, 11, 0.5), { d: 280, p2o: 1, p2y: 9, hr: -8, eyes: "happy" },
        gone("p2", 3, 6), { d: 200, mouth: 0.3, tongue: 0.5, h: 400 }, { d: 200, mouth: 0, tongue: 0, hr: 0, h: 300 }, gone("p1", 2.6, 15, 200)] },
    { n: "pounds mochi", s: [{ d: 200, eyes: "open", lookY: 1 }, put("p1", "mochi", -2, 14.6, 0.9), { d: 200, p1o: 1 }, { d: 0, paw: 150, reach: 7, pawO: 1 }]
        .concat(R(4, [{ d: 200, paw: 165, p1s: 0.9 }, { d: 120, paw: 60, p1s: 1.15, e: "in" }]), [{ d: 200, paw: 70 }, { d: 0, pawO: 0, eyes: "happy" }, gone("p1", -2, 14.6, 200)]) },
    { n: "petal shower", s: [{ d: 200, eyes: "open", lookY: -1 }].concat(both(fall("p1", "petal", 6), fall("p2", "petal", 16, 0.7), 1), fall("p1", "petal", 10), [{ d: 200, lookY: 0, eyes: "happy", h: 400 }]) },
    { n: "leaf fall", s: [{ d: 200, eyes: "open", lookY: -1 }].concat(both(fall("p1", "leaf", 8), fall("p2", "leaf", 20, 0.7), 2), [{ d: 200, lookY: 0.5, h: 200 }, { d: 0, paw: 70, pawO: 1 }, { d: 120, paw: 30 }, { d: 120, paw: 70 }, { d: 0, pawO: 0, lookY: 0, eyes: "happy", h: 300 }]) },
    { n: "snow flurry", s: [{ d: 200, eyes: "wide", lookY: -1 }].concat(both(fall("p1", "snow", 4, 0.6), fall("p2", "snow", 14, 0.5), 1), both(fall("p1", "snow", 22, 0.6), fall("p2", "snow", 9, 0.5), 2), sneeze("p1", 0)) },
    { n: "shines", s: [{ d: 200, eyes: "happy", hy: -0.5 }].concat(both(up("p1", "sparkle", 4, 7, 0.7), up("p2", "sparkle", 20, 8, 0.6), 1), up("p1", "sparkle", 12, 6, 0.8), [{ d: 200, hy: 0, h: 300 }]) },

    // the mythics
    { n: "breathes fire", s: [{ d: 200, hy: -1, mouth: 0.2, eyes: "squint", earL: -12, earR: 12 }, { d: 120, hr: -6, mouth: 1 }, put("p1", "flame", 1, 13, 0.5), { d: 200, p1o: 1, p1x: -3, p1s: 1.3 }]
        .concat(R(3, [{ d: 120, p1s: 1.1, p1x: -2.6 }, { d: 120, p1s: 1.4, p1x: -3.2 }]), [gone("p1", -7, 12, 200), put("p2", "dust", 0, 11, 0.6), { d: 280, p2o: 0.8, p2y: 8, p2s: 1, mouth: 0, hr: 0, hy: 0 },
            gone("p2", -1, 4), { d: 200, earL: 0, earR: 0, eyes: "happy", h: 300 }]) },
    { n: "takes flight", s: r => {
        const x = of(r, 0.5), n = 10, s = [{ d: 200, eyes: "open", stand: 1, by: -1.5, tailUp: 1, wing: -10 }, { d: 120, sy: 0.9, wing: 25 }];
        for (let i = 1; i <= n; i++)
            s.push({ d: 140, e: "lin", bx: x * i / n, by: -1.5 - 1.5 * Math.sin(Math.PI * i / n), sy: 1, stride: 0 });
        s.push({ d: 200, face: -1, h: 200 });
        for (let i = n - 1; i >= 0; i--)
            s.push({ d: 140, e: "lin", bx: x * i / n, by: -1.5 - 1.5 * Math.sin(Math.PI * i / n) });
        return flap(s).concat([{ d: 200, wing: 0, face: 1, stand: 0, by: 0, tailUp: 0, eyes: "happy", h: 300 }]);
    } },
    { n: "foxfire", s: [{ d: 200, eyes: "slit", earL: 8, earR: -8 }, put("p1", "foxfire", 2, 8, 0.5), put("p2", "foxfire", 24, 8, 0.5)].concat(
        flight("p1", [[-2, 9, -1], [2, 5], [14, 3, 0], [26, 5], [28, 10, 1], [14, 8, 0]], 0.9).map((o, i) => Object.assign(o, { p2o: 1, p2x: [28, 24, 14, 2, -2, 10][i], p2y: [9, 5, 3, 5, 9, 8][i], p2s: 0.8 })),
        [{ d: 280, p1o: 0, p2o: 0, eyes: "happy", earL: 0, earR: 0, h: 300 }]) },
    { n: "nine-tail fan", s: [{ d: 200, eyes: "slit", tailUp: 1 }].concat(R(3, [{ d: 280, tail: 18 }, { d: 280, tail: -18 }]), [{ d: 200, tail: 0 }], up("p1", "sparkle", 26, 6, 0.8), [{ d: 200, eyes: "happy", tailUp: 0, h: 300 }]) },
    { n: "boo", s: [{ d: 280, by: -2, eyes: "shut", earL: -10, earR: 10 }, { d: 70, eyes: "wide", mouth: 0.9, hy: -1, earL: 12, earR: -12 }, put("p1", "bang", -1, 5, 0.8), { d: 120, p1o: 1, h: 600 },
        { d: 200, p1o: 0, mouth: 0, hy: 0, eyes: "happy" }, { d: 280, by: 0, earL: 0, earR: 0, h: 300 }] },
    { n: "fades through the bar", s: [{ d: 200, eyes: "half" }].concat(sink(16), [{ h: 900 }], sink(16).reverse().map((o, i) => Object.assign({}, o, { by: [10.7, 5.3, 0][i] })), [{ d: 0, eyes: "happy", h: 400 }]) },
    { n: "reboot", s: [{ d: 200, eyes: "shut", hy: 1.5, hr: 14, earL: -20, earR: 20, h: 600 }, put("p1", "gear", 7, 5, 0.6), { d: 200, p1o: 1, p1r: 120 }, { d: 280, p1r: 300, e: "lin" },
        { d: 280, p1r: 480, e: "lin" }, { d: 70, eyes: "dizzy" }, gone("p1", 7, 3, 200), { d: 70, hy: -1, hr: 0, earL: 10, earR: -10, eyes: "wide", h: 400 }, { d: 200, hy: 0, earL: 0, earR: 0, eyes: "open" }].concat(blink) },
    { n: "scans", s: [{ d: 120, eyes: "wide" }, put("p1", "laser", 2, 15, 0.8), { d: 200, p1o: 1, look: -1, lookY: 1 }, { d: 280, p1x: -14, e: "lin" }, { d: 280, p1x: 30, look: 1, e: "lin" },
        { d: 280, p1x: 12, look: 0, e: "lin" }, { d: 200, p1o: 0, lookY: 0, eyes: "open", h: 300 }].concat(blink) },
    { n: "wish star", s: [{ d: 200, eyes: "open", lookY: -1, look: -1 }, put("p1", "star", -16, 2, 0.6), { d: 120, p1o: 1 }, { d: 280, p1x: 0, p1y: 4, p1r: 144, look: 0, e: "lin" },
        { d: 280, p1x: 16, p1y: 5, p1r: 288, look: 1, e: "lin" }, gone("p1", 30, 7, 280), { d: 200, eyes: "shut", lookY: 0, look: 0, h: 600 }].concat(heart("p1"), [{ eyes: "happy", h: 300 }]) },
    { n: "rises from the ashes", s: [{ d: 280, eyes: "shut", sy: 0.8, by: 1.5, hy: 1, wing: 15 }].concat(up("p1", "ember", 10, 12, 0.8), up("p2", "ember", 20, 12, 0.7),
        [{ d: 200, sy: 0.75 }, { d: 200, sy: 1.12, by: -2, wing: -14, eyes: "wide", earL: 10, earR: -10, e: "over" }, put("p1", "flame", 15, 4, 0.8, 90), { d: 120, p1o: 1 },
            { d: 200, wing: 20, h: 200 }, gone("p1", 15, 2, 200), { d: 280, sy: 1, by: 0, hy: 0, wing: 0, earL: 0, earR: 0, eyes: "happy", h: 300 }]) },
    { n: "horn sparkle", s: [{ d: 200, eyes: "half", hy: -0.5 }, put("p1", "sparkle", 8.4, 2.4, 0.3), { d: 200, p1o: 1, p1s: 1, p1r: 45, e: "over" }, { d: 200, p1s: 0.6, p1r: 90 },
        { d: 200, p1s: 1.1, p1r: 135, h: 200 }, { d: 200, p1o: 0, p1s: 0.4 }, { d: 200, hy: 0, eyes: "happy", h: 300 }] },
    { n: "rainbow sneeze", s: [{ d: 280, hy: -1.5, hr: -10, eyes: "squint", mouth: 0.3, h: 250 }, put("p1", "rainbow", -2, 11, 0.3), { d: 70, hy: 0.5, hx: -1.5, hr: 6, mouth: 0.6, p1o: 1, p1x: -4, p1s: 1 },
        { d: 280, p1x: -6, p1y: 9, p1s: 1.2, h: 400 }, gone("p1", -8, 8), { d: 200, hx: 0, hy: 0, hr: 0, mouth: 0, eyes: "happy", h: 400 }] },
    { n: "glitches out", s: [{ d: 0, eyes: "wide" }].concat(R(5, [{ d: 0, bx: 1.5, h: 60 }, { d: 0, bx: -1, face: -1, h: 50, eyes: "dizzy" }, { d: 0, bx: 0.5, face: 1, h: 70, sy: 1.1 }, { d: 0, bx: 0, sy: 1, h: 90, eyes: "slit" }]),
        [{ d: 0, eyes: "open", h: 400 }], blink) },
    { n: "opens a portal", s: r => {
        const x = of(r, 0.6);
        return [{ d: 200, eyes: "slit", earL: -10, earR: 10 }, put("p1", "portal", 15, 15.4, 0.4), { d: 280, p1o: 1, p1s: 1.6, e: "over", h: 200 }].concat(sink(16),
            [{ d: 200, p1o: 0, p1s: 0.4 }, put("p2", "portal", x + 15, 15.4, 0.4), { d: 280, p2o: 1, p2s: 1.6, e: "over" }, { d: 0, bx: x }],
            sink(16).reverse().map((o, i) => Object.assign({}, o, { by: [10.7, 5.3, 0][i] })), [{ d: 200, p2o: 0, p2s: 0.4, eyes: "open", earL: 0, earR: 0, h: 400 }]);
    } }

].forEach(m => extra[m.n] = m);

// ---- the café club (Club.qml): moves the cat learns by level, moods, and the sets' small rewards ----
[
    // levels
    { n: "high five", s: [{ d: 200, eyes: "open", hy: -0.5 }, { d: 0, paw: 170, reach: 6, pawX: 1, pawO: 1 }, { d: 200, paw: 185, eyes: "happy", h: 400 }, put("p1", "sparkle", 0, 3, 0.3),
        { d: 120, p1o: 1, p1s: 0.8, p1r: 45 }, { d: 200, p1o: 0, p1s: 1.1, p1r: 90 }, { d: 200, paw: 120, reach: 8 }, { d: 0, pawO: 0, hy: 0, h: 300 }] },
    { n: "waves its tail", s: [{ d: 200, eyes: "happy", tailUp: 1 }].concat(R(4, [{ d: 200, tail: 30, flick: 6 }, { d: 200, tail: -20, flick: -4 }]), [{ d: 200, tail: 0, flick: 0, tailUp: 0, h: 300 }]) },
    { n: "somersault", s: [{ d: 200, eyes: "wide", stand: 1, by: -1.5, sy: 0.9 }, 
        // curled (sx 0.62), every 60° lifted as if it turned about its middle, so its back never sinks under the rim
        { d: 60, rot: -60, by: -8.1, sx: 0.62, sy: 1, eyes: "shut", e: "lin" }, { d: 60, rot: -120, by: -16.1, e: "lin" },
        { d: 60, rot: -180, by: -16, e: "lin" }, { d: 60, rot: -240, by: -16.1, e: "lin" }, { d: 60, rot: -300, by: -8.1, e: "lin" },
        { d: 60, rot: -360, by: -1.5, sx: 1, e: "lin" }, { d: 0, rot: 0 }, { d: 120, sy: 0.9, by: 0, stand: 0 }, { d: 120, sy: 1, eyes: "happy", h: 400 }] },
    { n: "balances a bean", s: [{ d: 200, eyes: "open", hy: -1, hr: -12, lookY: -1 }, put("p1", "bean", 1, 3, 0.5), { d: 200, p1o: 1, h: 200 }]
        .concat(R(3, [{ d: 200, hx: -0.6, p1x: 0.2, p1r: -20 }, { d: 200, hx: 0.6, p1x: 1.8, p1r: 20 }]), [{ d: 200, hx: 0, p1x: 1, p1r: 0, eyes: "happy", h: 400 }, gone("p1", 1, 2, 200), { d: 200, hy: 0, hr: 0, lookY: 0 }]) },
    { n: "juggles beans", s: [{ d: 200, eyes: "open", lookY: -1, stand: 1, by: -1.5 }, put("p1", "bean", 2, 12, 0.5), put("p2", "bean", 6, 12, 0.5)]
        .concat(R(3, [{ d: 200, p1o: 1, p2o: 1, p1x: 4, p1y: 3, p2x: 4, p2y: 12, fa: -1.4, fb: 0 }, { d: 200, p1x: 6, p1y: 12, p2x: 2, p2y: 12, fa: 0 },
            { d: 200, p2x: 4, p2y: 3, p1x: 4, p1y: 12, fb: -1.4 }, { d: 200, p2x: 2, p2y: 12, p1x: 6, p1y: 12, fb: 0 }]),
            [{ d: 200, p1o: 0, p2o: 0, lookY: 0, stand: 0, by: 0, eyes: "happy", h: 400 }]) },
    { n: "moonwalk", s: [{ d: 200, eyes: "slit", stand: 1, by: -1.5, face: 1 }].concat(R(4, [{ d: 200, bx: 0, stride: 18, e: "lin" }, { d: 200, stride: -18, e: "lin" }]).map((o, i) => Object.assign(o, { bx: 2 - 1.2 * i })),
        [{ d: 200, stride: 0, h: 200 }, { d: 280, bx: 0, stand: 0, by: 0, eyes: "happy", h: 300 }]) },
    { n: "spins on the spot", s: [{ d: 120, eyes: "happy", stand: 1, by: -1.5 }].concat(R(3, [{ d: 120, face: -1, sx: 0.9 }, { d: 120, face: 1, sx: 1 }]), [{ d: 70, eyes: "dizzy", h: 400 }, { d: 200, stand: 0, by: 0, eyes: "open" }], blink) },
    { n: "takes a bow", s: [{ d: 200, eyes: "open", stand: 1, by: -1.5 }, { d: 280, rot: -16, hy: 1.5, hx: -1, eyes: "shut", h: 500 }, { d: 200, rot: 0, hy: 0, hx: 0, eyes: "happy" }].concat(heart("p1"), [{ d: 200, stand: 0, by: 0, h: 300 }]) },
    { n: "sneaks a sip", s: [{ d: 120, eyes: "open", look: -1, lookY: 1 }, put("p1", "cup", 2, 14.6, 0.8), { d: 200, p1o: 1, h: 200 }, { d: 200, hy: 1, eyes: "half" }]
        .concat(R(3, [{ d: 120, mouth: 0.3, tongue: 1 }, { d: 120, mouth: 0, tongue: 0 }]), [{ d: 200, hy: 0, look: 1, eyes: "wide" }, gone("p1", 2, 14.6, 200), { d: 200, look: 0, eyes: "happy", h: 300 }]) },
    { n: "drums the bar", s: [{ d: 200, eyes: "slit", hy: 0.5 }].concat(R(6, [{ d: 70, fa: -1.4, fb: 0 }, { d: 70, fa: 0, fb: -1.4 }]).map((o, i) => i === 5 ? Object.assign(o, put("p1", "note", 4, 9, 0.5), { p1o: 1, d: 70 }) : o),
        [{ d: 280, p1x: 2, p1y: 4, p1o: 0, fa: 0, fb: 0, hy: 0, eyes: "happy", h: 300 }]) },
    { n: "walks the tightrope", s: [{ d: 200, eyes: "wide", stand: 1, by: -1.5, tailUp: 1 }].concat(R(3, [{ d: 280, rot: 7, tail: -26, bx: -1 }, { d: 280, rot: -7, tail: 26, bx: -2 }]),
        [{ d: 200, rot: 0, tail: 0, bx: 0, eyes: "happy" }, { d: 200, stand: 0, by: 0, tailUp: 0, h: 300 }]) },
    { n: "blows a kiss", s: [{ d: 0, paw: 125, pawX: 2.5, pawY: 2, reach: 5.5 }, { d: 200, pawO: 1, eyes: "shut", mouth: 0.2, h: 300 }, { d: 120, paw: 160, reach: 9, mouth: 0 }, { d: 0, pawO: 0, eyes: "winkL" }]
        .concat(heart("p1"), [{ d: 0, eyes: "happy", h: 300 }]) },
    { n: "pulls a bean from its ear", s: [{ d: 200, eyes: "open", hr: 10 }, { d: 0, paw: 150, reach: 7, pawX: 3, pawY: -3 }, { d: 200, pawO: 1, h: 300 }, put("p1", "bean", 6, 3, 0.3),
        { d: 200, p1o: 1, p1s: 0.6, p1x: 2, p1y: 6, paw: 100, eyes: "wide" }, { d: 0, pawO: 0, hr: 0 }].concat(up("p2", "sparkle", 2, 6, 0.6), [gone("p1", 2, 4, 200), { eyes: "happy", h: 400 }]) },
    { n: "victory lap", s: r => {
        const x = of(r, 0.35);
        return go(0, x, "trot").concat([{ d: 200, eyes: "happy", h: 200 }], up("p1", "star", x + 6, 8, 0.7), go(x, 0, "trot"), [lie, { eyes: "happy", h: 300 }]);
    } },
    { n: "grand finale", s: [{ d: 200, eyes: "wide", stand: 1, by: -1.5, tailUp: 1 }].concat(both(fall("p1", "confetti", 6, 1), fall("p2", "confetti", 22, 1), 1),
        [{ d: 280, rot: -16, hy: 1.5, hx: -1, eyes: "shut", h: 400 }, { d: 200, rot: 0, hy: 0, hx: 0, eyes: "happy" }], up("p1", "star", 15, 8, 0.8), [lie, { h: 300 }]) },
    { n: "crowns itself", s: [{ d: 200, eyes: "open", lookY: -1 }, put("p1", "crown", 6, 2, 0.6), { d: 200, p1o: 1 }, { d: 280, p1y: 3.6, p1x: 6.4, e: "in" },
        { d: 120, hy: 0.6, lookY: 0, eyes: "slit", h: 200 }, { d: 120, hy: 0, p1y: 3, h: 1200 }, gone("p1", 6.4, 2, 280), { d: 200, eyes: "happy", h: 300 }] },
    // moods
    { n: "sulks", s: [{ d: 200, eyes: "half", earL: -18, earR: 18 }, { d: 200, face: -1, hy: 0.8, h: 900 }].concat(R(3, [{ d: 120, flick: 8 }, { d: 120, flick: 0, h: 300 }]), [{ d: 200, face: 1, h: 400 }, { d: 200, hy: 0, earL: 0, earR: 0, eyes: "shut" }]) },
    { n: "turns its back", s: [{ d: 200, eyes: "half", look: 1 }, { d: 200, face: -1, h: 1800 }, { d: 200, face: 1, eyes: "squint", h: 500 }, { d: 200, eyes: "shut" }] },
    { n: "kneads", s: [{ d: 200, eyes: "half", hy: 0.5 }].concat(R(6, [{ d: 200, fa: -1.4, fb: 0, sy: 1.02 }, { d: 200, fa: 0, fb: -1.4, sy: 1 }]), [{ d: 200, fa: 0, fb: 0, hy: 0, eyes: "happy", h: 400 }]) },
    { n: "happy trill", s: [{ d: 120, eyes: "happy", hy: -1, earL: 8, earR: -8, tailUp: 1, mouth: 0.4 }, put("p1", "note", 3, 8, 0.5), { d: 200, p1o: 1, p1y: 5, mouth: 0 }, gone("p1", 1, 3),
        { d: 200, hy: 0, earL: 0, earR: 0, tailUp: 0, h: 300 }] }
].forEach(m => extra[m.n] = m);
// what the day brings, drawn now and then while their `when` holds (CafeCat.qml); not in the 64
const moments = [
    { n: "flat out in the heat", when: c => c.hot, s: [{ d: 280, sy: 0.72, sx: 1.22, hy: 2.2, hr: -6, feet: -4, eyes: "half", earL: -15, earR: 15, h: 300 }, { d: 120, mouth: 0.4, tongue: 1 }]
        .concat(R(6, [{ d: 200, sy: 0.75 }, { d: 200, sy: 0.71 }]), [{ d: 120, mouth: 0, tongue: 0, h: 1500 }]) },
    { n: "hides under the rug", when: c => c.weather === "storm", s: [put("p1", "rug", 14, 13, 1), { d: 200, eyes: "wide", earL: -30, earR: 30 }, { d: 280, sy: 0.8, by: 1.5, p1o: 1, h: 600 },
        put("p2", "bolt", 26, 4, 0.8), { d: 70, p2o: 1 }].concat(R(6, [{ d: 70, p1r: 1.5 }, { d: 70, p1r: -1.5 }]), [{ d: 120, p1r: 0, p2o: 0, h: 2500 }, { d: 280, p1o: 0 }, { d: 200, sy: 1, by: 0, eyes: "open", h: 400 }], blink) },
    { n: "worries about the battery", when: c => c.flat && c.at.batt != null, s: (r, at) => {
        const x = Math.round(at.batt - 14);
        return [{ d: 0, eyes: "open" }].concat(go(0, x), [{ d: 280, sy: 1.12, sx: 0.9, hy: -1, eyes: "wide", lookY: 1, earL: -25, earR: 25 }, put("p1", "drop", x + 2, 3, 0.5), { d: 200, p1o: 1, p1y: 4.5 }],
            R(3, [{ d: 200, hr: -6 }, { d: 200, hr: 6 }]), [{ d: 200, hr: 0, h: 1500 }, gone("p1", x + 2, 9), { d: 200, sy: 1, sx: 1, hy: 0, lookY: 0, earL: 0, earR: 0 }]);
    } },
    { n: "full-moon zoomies", when: c => c.moon && (c.hour >= 21 || c.hour < 5), s: [{ eyes: "wide", earL: -20, earR: 20, tailUp: 1, d: 120 }]
        .concat(R(4, [{ d: 200, bx: -35, e: "in" }, { d: 120, face: -1 }, { d: 200, bx: 0 }, { d: 120, face: 1 }]),
            [{ d: 200, stand: 1, rot: 18, by: -3, lookY: -1, earL: 0, earR: 0 }, put("p1", "sparkle", 2, 3, 0.6), { d: 200, p1o: 1, h: 1200 }, { d: 200, p1o: 0, stand: 0, rot: 0, by: 0, lookY: 0, tailUp: 0, eyes: "open", h: 400 }]) }
];
// a full moon tonight: within a day of the cycle's middle, counted from the new moon of 6 Jan 2000, 18:14 UTC
function fullMoon(d) {
    const age = ((d.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % 29.530589;
    return Math.abs(age - 14.765) < 1;
}
// learnt at these cat levels (the tins come every five)
const level = [[2, "high five"], [3, "waves its tail"], [4, "somersault"], [6, "balances a bean"], [7, "juggles beans"], [8, "moonwalk"], [9, "spins on the spot"],
    [11, "takes a bow"], [12, "sneaks a sip"], [13, "drums the bar"], [14, "walks the tightrope"], [16, "blows a kiss"], [18, "pulls a bean from its ear"],
    [20, "victory lap"], [25, "grand finale"], [30, "crowns itself"]].map(([lv, n]) => ({ lv, n }));
// drawn more often by mood: left alone it sulks, spoilt it trills
const mood = { low: ["sulks", "turns its back", "deep sigh"], high: ["kneads", "happy trill", "purrs"] };
// a set's small reward: its prop rises off the cat, rains down, is tossed, circles it, or pops over its head
function reward(r) {
    const p = r.p;
    switch (r.t) {
    case "rise": return [{ d: 200, eyes: "happy", lookY: -1 }].concat(both(up("p1", p, 6, 9, 0.8), up("p2", p, 20, 10, 0.7), 1), [{ d: 200, lookY: 0, h: 300 }]);
    case "rain": return [{ d: 200, eyes: "wide", lookY: -1 }].concat(both(fall("p1", p, 8), fall("p2", p, 22), 2), [{ d: 200, eyes: "happy", lookY: 0, h: 300 }]);
    case "toss": return [{ d: 200, eyes: "open", lookY: 1 }, put("p1", p, 2, 14, 0.8), { d: 120, p1o: 1, fa: -1.4 }, { d: 200, p1x: 5, p1y: 5, p1r: 180, lookY: -1, fa: 0, e: "out" },
        { d: 200, p1x: 8, p1y: 3, p1r: 300, e: "lin" }, { d: 200, p1x: 4, p1y: 9, p1r: 420, lookY: 0, e: "in" }, { d: 120, p1x: 2.6, p1y: 13.8, p1r: 360, mouth: 0.3, eyes: "happy" },
        gone("p1", 2.6, 13.8, 200), { d: 200, mouth: 0, h: 300 }];
    case "orbit": return [{ d: 200, eyes: "open" }, put("p1", p, -2, 8, 0.7)].concat(
        flight("p1", [[0, 3, -1, -1], [8, 2, 0, -1], [18, 2, 1, -1], [28, 5, 1, 0], [26, 13, 1, 1], [15, 15, 0, 1], [2, 13, -1, 1], [-2, 7, -1, 0]], 0.8),
        [gone("p1", 2, 3), { d: 200, look: 0, lookY: 0, eyes: "happy", h: 300 }]);
    default: return [{ d: 120, eyes: "wide", hy: -0.5 }, put("p1", p, 5, 6, 0.2), { d: 200, p1o: 1, p1y: 3.4, p1s: 1.2, e: "over", h: 500 }, { d: 120, p1s: 1.6, p1o: 0 }, { d: 200, hy: 0, eyes: "happy", h: 300 }];
    }
}

// ---- drawing ----

function ell(cx, cy, rx, ry) {
    return `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
}
// the tongue, out by t (0..1), its tip curled up towards the nose by k (0..1) as it laps
function tongueD(t, k) {
    const L = 0.5 + 1.7 * t, y = 10.4 + L, c = k * t;
    return `M5.9 10.4C6 ${y - 0.6} 5.6 ${y} ${4.9 - c} ${y - 0.8 * c}C${4.2 - 1.2 * c} ${y - 0.2 - 1.4 * c} 3.9 ${y - L / 2} 4 10.4Z`;
}
const none = "M0 0";
// a wide-open mouth shows its two upper fangs
function fangsD(m) {
    if (m < 0.9)
        return none;
    const y = 10.2 + 0.5 * m - 1.05 * m + 0.15;
    return `M4.3 ${y}L4.55 ${y + 0.75}L4.8 ${y}ZM5.2 ${y}L5.45 ${y + 0.75}L5.7 ${y}Z`;
}

// the eyes, in the head's own pixels: { line (stroked), iris, pupil, shine } as SVG paths
function eyeLayers(state, look, lookY) {
    const dx = look * 0.6, dy = lookY * 0.5;
    const L = 4.3, Rx = 8.1, y = 6.6;
    const dots = (rx, ry) => ell(L + dx, y + dy, rx, ry) + ell(Rx + dx, y + dy, rx, ry);
    const shutL = "M3.4 6.6Q4.3 7.5 5.2 6.6", shutR = "M7.2 6.6Q8.1 7.5 9 6.6";
    const out = { line: none, iris: none, pupil: none, shine: none };
    switch (state) {
    case "shut": out.line = shutL + shutR; break;
    case "happy": out.line = "M3.4 7.1Q4.3 6 5.2 7.1M7.2 7.1Q8.1 6 9 7.1"; break;
    case "open": out.pupil = dots(0.9, 1.05); out.shine = ell(L - 0.3 + dx, 6.2 + dy, 0.27, 0.27) + ell(Rx - 0.3 + dx, 6.2 + dy, 0.27, 0.27); break;
    case "wide":
        out.pupil = dots(1.15, 1.3);
        out.shine = ell(L - 0.35 + dx, 6.1 + dy, 0.35, 0.35) + ell(Rx - 0.35 + dx, 6.1 + dy, 0.35, 0.35);
        break;
    case "half": out.line = "M3.3 6.2H5.3M7.1 6.2H9.1"; out.pupil = ell(L + dx, 6.8, 0.8, 0.55) + ell(Rx + dx, 6.8, 0.8, 0.55); break;
    case "squint": out.line = "M3.4 5.9L5 6.6L3.4 7.3M9 5.9L7.4 6.6L9 7.3"; break;
    case "dizzy": out.line = "M3.6 5.9L5 7.3M5 5.9L3.6 7.3M7.4 5.9L8.8 7.3M8.8 5.9L7.4 7.3"; break;
    case "winkL": out.line = shutL; out.pupil = ell(Rx + dx, y + dy, 0.9, 1); break;
    case "winkR": out.line = shutR; out.pupil = ell(L + dx, y + dy, 0.9, 1); break;
    case "slit":
        out.iris = ell(L, y, 1, 1.05) + ell(Rx, y, 1, 1.05);
        out.pupil = ell(L + dx * 0.5, y, 0.28, 0.85) + ell(Rx + dx * 0.5, y, 0.28, 0.85);
        break;
    }
    return out;
}

// the props, centred on their own origin: up to three layers of { f: fill, s: stroke, w: width, d: path }
const ink = "#3a271a", cream = "#f4ead8";
const props = {
    heart: [{ f: "#d64541", d: "M0 2L-1.9 0A1.1 1.1 0 1 1 0 -1.4A1.1 1.1 0 1 1 1.9 0Z" }],
    // Miro's treat: a green heart on a stick
    lollipop: [{ s: "#f4ead8", w: 0.45, d: "M0 1.6V5.4" }, { f: "#5fae5a", s: "#3f8a44", w: 0.25, d: "M0 2L-1.9 0A1.1 1.1 0 1 1 0 -1.4A1.1 1.1 0 1 1 1.9 0Z" },
        { s: "#c8f0b8", w: 0.3, d: "M-1.3 -0.6Q-1.2 -1.3 -0.6 -1.4" }],
    bean: [{ f: "#4a2c1a", d: ell(0, 0, 1.6, 2.1) }, { s: "#c9935e", w: 0.5, d: "M0 -1.6Q-0.6 0 0 1.6" }],
    z: [{ s: cream, w: 1.5, d: "M-1.2 -1.2H1.2L-1.2 1.2H1.2" }, { s: ink, w: 0.6, d: "M-1.2 -1.2H1.2L-1.2 1.2H1.2" }],
    bang: [{ f: "#d64541", s: cream, w: 0.3, d: "M-0.55 -2.4H0.55L0.3 0.8H-0.3Z" + ell(0, 1.8, 0.5, 0.5) }],
    q: [{ s: cream, w: 1.4, d: "M-1 -1.2Q-1 -2.4 0 -2.4Q1.1 -2.4 1.1 -1.3Q1.1 -0.5 0 0V0.8" }, { s: ink, w: 0.6, d: "M-1 -1.2Q-1 -2.4 0 -2.4Q1.1 -2.4 1.1 -1.3Q1.1 -0.5 0 0V0.8" }, { f: ink, d: ell(0, 1.9, 0.45, 0.45) }],
    bubble: [{ f: "#55dcebf5", s: "#cfe3f0", w: 0.4, d: ell(0, 0, 1.5, 1.5) }, { f: "#ffffff", d: ell(-0.5, -0.5, 0.35, 0.35) }],
    fly: [{ f: "#bbffffff", d: ell(-0.5, -0.8, 0.6, 0.4) + ell(0.5, -0.8, 0.6, 0.4) }, { f: ink, d: ell(0, 0, 0.7, 0.5) }],
    butterfly: [{ f: "#e8a33d", s: "#7a3f1a", w: 0.3, d: "M0 0C-1 -2.6 -3 -2 -2.4 -0.4C-3 1 -1 1.8 0 0.2C1 1.8 3 1 2.4 -0.4C3 -2 1 -2.6 0 0Z" }, { s: ink, w: 0.5, d: "M0 -1V1.2" }],
    yarn: [{ f: "#c85a54", d: ell(0, 0, 1.9, 1.9) }, { s: "#8e3a35", w: 0.35, d: "M-1.6 -0.6Q0 0.4 1.6 -0.8M-1.2 1Q0 -0.2 1.4 0.9M-0.2 -1.9Q0.6 0 -0.4 1.9" }],
    // a mouse: a body with a pointed snout, a round ear, a tapering tail (all one grey), the ear's pink and its nose, a bead of an eye
    mouse: [{ f: "#9a9a9f", d: "M-2.1 0.8Q-2.3 -1.3 0.1 -1.35Q1.7 -1.35 2.6 0.5Q2.7 0.8 2.3 0.8Z" + ell(0.5, -1.3, 0.65, 0.65) + "M-2 0.45Q-3.3 0.25 -3.75 -0.75Q-3.1 0.7 -2 0.8Z" },
        { f: "#d9a0a0", d: ell(0.5, -1.3, 0.36, 0.36) + ell(2.55, 0.45, 0.22, 0.2) }, { f: ink, d: ell(1.55, -0.3, 0.22, 0.24) }],
    fish: [{ f: "#7f9bb3", d: "M-2.4 0Q-0.6 -1.6 1.4 -0.2L2.6 -1.2V1.2L1.4 0.2Q-0.6 1.6 -2.4 0Z" }, { f: ink, d: ell(-1.4, -0.2, 0.25, 0.25) }],
    sparkle: [{ f: "#f2c14e", d: "M0 -2L0.5 -0.5L2 0L0.5 0.5L0 2L-0.5 0.5L-2 0L-0.5 -0.5Z" }],
    note: [{ s: cream, w: 1.3, d: "M0.6 -2.4V1.2M0.6 -2.4Q1.8 -1.8 1.6 -0.8" }, { s: ink, w: 0.5, d: "M0.6 -2.4V1.2M0.6 -2.4Q1.8 -1.8 1.6 -0.8" }, { f: ink, d: ell(-0.2, 1.3, 0.9, 0.65) }],
    drop: [{ f: "#6aa6d8", d: "M0 -2Q1.4 0 1.4 0.8A1.4 1.4 0 0 1 -1.4 0.8Q-1.4 0 0 -2Z" }],
    drip: [{ f: "#6b4226", d: "M0 -2Q1.4 0 1.4 0.8A1.4 1.4 0 0 1 -1.4 0.8Q-1.4 0 0 -2Z" }],
    spray: [{ f: "#bbdcebf5", d: ell(-1, -0.6, 0.35, 0.35) + ell(-1.6, 0.4, 0.3, 0.3) + ell(-0.6, 0.6, 0.25, 0.25) }],
    snow: [{ s: "#7fa6c8", w: 0.9, d: "M0 -1.8V1.8M-1.56 -0.9L1.56 0.9M-1.56 0.9L1.56 -0.9" }, { s: "#ffffff", w: 0.45, d: "M0 -1.8V1.8M-1.56 -0.9L1.56 0.9M-1.56 0.9L1.56 -0.9" }],
    leaf: [{ f: "#d9782d", d: "M-1.8 1.4Q-1.8 -1.6 1.8 -1.4Q1.8 1.6 -1.8 1.4Z" }, { s: "#9c4f1a", w: 0.3, d: "M-1.8 1.4L1 -0.8" }],
    laser: [{ f: "#55ff3b30", d: ell(0, 0, 1.5, 1.5) }, { f: "#ff3b30", d: ell(0, 0, 0.7, 0.7) }],
    mug: [{ f: "#f1e4cf", s: "#8a6a4a", w: 0.5, d: "M-5 -5H5L4.3 4.3Q4.1 5.4 3 5.4H-3Q-4.1 5.4 -4.3 4.3Z" }, { s: "#f1e4cf", w: 1.2, d: "M4.9 -2.8Q8 -2.8 7.6 0.2Q7.2 2.8 4.4 2.6" }, { s: "#6b4226", w: 1, d: "M-4.5 -4.4H4.5" }],
    foam: [{ f: "#f4ead8", d: ell(-1.4, 0.3, 1.6, 1.1) + ell(0.4, -0.4, 1.9, 1.4) + ell(1.9, 0.4, 1.1, 0.8) }, { f: "#e2cfae", d: ell(0.6, 0.6, 1.6, 0.5) }],
    cup: [{ f: "#f1e4cf", s: "#8a6a4a", w: 0.3, d: "M-1.6 -1.4H1.6L1.2 1.4H-1.2Z" }, { s: "#f1e4cf", w: 0.5, d: "M1.5 -0.8Q2.6 -0.6 1.35 0.6" }, { s: "#6b4226", w: 0.5, d: "M-1.4 -1.1H1.4" }],
    steam: [{ s: "#ccffffff", w: 0.45, d: "M-0.6 1.6Q-1.2 0.6 -0.4 -0.2Q0.4 -1 -0.2 -2M0.8 1.6Q0.2 0.6 1 -0.2Q1.8 -1 1.2 -2" }],
    feather: [{ f: "#e9e3d6", d: "M-2.2 1.6Q-1.6 -1.6 2.2 -1.8Q0.8 1.2 -2.2 1.6Z" }, { s: "#a89f8c", w: 0.3, d: "M-2.6 2L1.2 -1" }],
    wand: [{ s: "#8a6a4a", w: 0.35, d: "M0 0V6" }, { f: "#d64541", d: "M0 6Q-1.6 7.4 -0.4 9.4Q0 8 0 6Q0 8 0.4 9.4Q1.6 7.4 0 6Z" }],
    rug: [{ f: "#a84a3a", s: "#7a3024", w: 0.4, d: "M-15 2.6Q-15 -10 0 -10.5Q15 -10 15 2.6Z" }, { s: "#e8c58a", w: 0.6, d: "M-12.5 -4Q0 -8 12.5 -4M-14.2 -0.5Q0 -4 14.2 -0.5" }, { s: "#e8c58a", w: 0.4, d: "M-13 2.6V4M-10 2.6V4M-7 2.6V4M-4 2.6V4M-1 2.6V4M2 2.6V4M5 2.6V4M8 2.6V4M11 2.6V4M14 2.6V4" }],
    box: [{ f: "#b98a55", d: "M-9 -3H9V3H-9Z" }, { s: "#9c7244", w: 0.8, d: "M-9 -3L-11 -4.6M9 -3L11 -4.6" }, { s: "#9c7244", w: 0.3, d: "M-6 -0.6H6" }],
    shades: [{ f: "#16110d", d: "M-2.6 -0.8H2.6V-0.2L2.2 0.9H0.6L0.2 -0.2H-0.2L-0.6 0.9H-2.2L-2.6 -0.2Z" }, { s: "#88ffffff", w: 0.3, d: "M-2 -0.4L-1.5 0.4M1.6 -0.4L2.1 0.4" }],
    hat: [{ f: "#c0392b", d: "M-2.6 1.2Q-0.8 -3 2.8 -2.2Q0.6 -1.2 2.6 1.2Z" }, { f: "#f4f1ea", d: "M-3 0.8H3V2H-3Z" + ell(3, -2.2, 0.8, 0.8) }],
    pumpkin: [{ f: "#e07b28", d: ell(0, 0, 3, 2.4) }, { s: "#b85d18", w: 0.4, d: "M-1 -2.2Q-1.8 0 -1 2.2M1 -2.2Q1.8 0 1 2.2" }, { s: "#5d7a3a", w: 0.8, d: "M0 -2.2L0.4 -3.2" }],
    cucumber: [{ f: "#5d8a3a", d: "M-4.6 0.4Q-4.6 -1.4 -2 -1.4H2.6Q4.6 -1.4 4.6 0.2Q4.6 1.4 2.6 1.4H-2.6Q-4.6 1.4 -4.6 0.4Z" }, { s: "#8bb35e", w: 0.35, d: "M-3 -0.4H-1M0 -0.6H2M-1.6 0.6H0.6M1.6 0.4H3.4" }],
    bird: [{ f: "#8a6448", d: "M-1.6 -0.4Q-1.4 -2 0.2 -1.8Q1.6 -1.6 2 0Q3.4 -0.4 3.8 -1.2Q3.8 0.6 2 1.2Q0 2 -1 1Q-1.8 0.4 -1.6 -0.4Z" + ell(-1.4, -1.6, 1, 1) }, { f: "#e0a030", d: "M-2.3 -1.8L-3.4 -1.4L-2.3 -1.1Z" }, { f: ink, d: ell(-1.6, -1.8, 0.25, 0.25) }],
    spider: [{ s: "#aaf4ead8", w: 0.25, d: "M0 -12V-1" }, { s: ink, w: 0.3, d: "M-0.8 -0.4L-1.8 -1.2M-0.8 0L-2 0M-0.8 0.4L-1.8 1.4M0.8 -0.4L1.8 -1.2M0.8 0L2 0M0.8 0.4L1.8 1.4" }, { f: ink, d: ell(0, 0, 1, 1.1) }],
    sun: [{ f: "#40f2c14e", d: ell(0, 0, 6, 2.2) }, { f: "#55f7d77a", d: ell(0, 0, 3.6, 1.2) }],
    snowball: [{ f: "#f4f7fa", s: "#b8c8d8", w: 0.3, d: ell(0, 0, 1.8, 1.8) }, { f: "#ffffff", d: ell(-0.6, -0.7, 0.5, 0.4) }, { s: "#d4e0ea", w: 0.3, d: "M-1 0.6Q0 1.2 1 0.4" }],
    hairball: [{ f: "#94603a", d: ell(0, 0, 1.4, 1) }, { s: "#c08550", w: 0.3, d: "M-1 0Q-0.4 -0.8 0.2 0Q0.8 0.8 1.2 -0.2" }],
    claw: [{ s: "#bb8a6a4a", w: 0.35, d: "M-2 -0.6L1.6 -0.9M-2.2 0.1L1.8 -0.1M-2 0.8L1.6 0.7" }],
    dust: [{ f: "#99d8cbb8", d: ell(-1.4, 0.2, 1.2, 0.8) + ell(0.2, -0.3, 1.3, 1) + ell(1.6, 0.3, 1, 0.7) }],
    fluff: [{ f: "#c8bfb3", d: ell(0, 0, 1.6, 1.3) }, { s: "#a89f93", w: 0.3, d: "M-1.8 -0.4L-1.2 -0.2M1.2 -0.8L1.9 -1.1M0.4 1.1L0.6 1.8M-0.9 1L-1.5 1.6" }],
    ghost: [{ f: "#eef4ead8", d: "M-3 3V-0.6Q-3 -3.6 0 -3.6Q3 -3.6 3 -0.6V3L2 2.2L1 3L0 2.2L-1 3L-2 2.2Z" }, { f: ink, d: ell(-1.1, -0.8, 0.45, 0.6) + ell(1.1, -0.8, 0.45, 0.6) }],
    // the skins' own
    cheese: [{ f: "#f2c14e", s: "#c8962a", w: 0.3, d: "M-2 1.2H2V-0.4L-2 -1.4Z" }, { f: "#c8962a", d: ell(-0.6, 0.2, 0.35, 0.35) + ell(1, 0.5, 0.3, 0.3) }],
    bamboo: [{ s: "#7aa04a", w: 1, d: "M-3 0.6L3 -0.6" }, { s: "#5a7a34", w: 0.3, d: "M-1 -0.4L-0.8 0.6M1.4 -0.8L1.6 0.2" }, { f: "#8ab85a", d: "M1 -0.4Q2 -2.4 3.6 -2.2Q2.6 -0.8 1 -0.4Z" }],
    pebble: [{ f: "#9a958c", d: ell(0, 0, 1, 0.8) }, { f: "#c4beb4", d: ell(-0.3, -0.3, 0.4, 0.25) }],
    yuzu: [{ f: "#f2c84a", d: ell(0, 0, 1.8, 1.6) }, { f: "#5a8a3a", d: "M0 -1.6Q0.8 -2.6 1.8 -2.2Q1 -1.4 0 -1.6Z" }, { f: "#fff2b0", d: ell(-0.6, -0.6, 0.4, 0.3) }],
    flame: [{ f: "#e8602a", d: "M2 0C1 -1.8 -1.6 -2 -4 -0.6C-2.6 -0.2 -2.6 0.2 -4 0.6C-1.6 2 1 1.8 2 0Z" }, { f: "#f8c040", d: "M1.6 0C0.8 -1 -0.8 -1 -2.2 -0.3C-1.4 0 -1.4 0 -2.2 0.3C-0.8 1 0.8 1 1.6 0Z" }],
    foxfire: [{ f: "#557ad0ff", d: ell(0, 0.4, 1.6, 1.6) }, { f: "#7ad0ff", d: "M0 -2.2Q1.4 -0.2 1 0.8Q0.6 1.6 0 1.6Q-0.6 1.6 -1 0.8Q-1.4 -0.2 0 -2.2Z" }, { f: "#e8f8ff", d: ell(0, 0.6, 0.45, 0.6) }],
    bolt: [{ f: "#f2d040", s: "#b89020", w: 0.3, d: "M0.6 -3L-1.4 0.4H0L-0.8 3L1.6 -0.6H0.2Z" }],
    star: [{ f: "#f2c14e", s: "#c8962a", w: 0.2, d: star(2, 0.85) }],
    petal: [{ f: "#f4b0c4", d: "M-1.2 0Q0 -1.4 1.2 0Q0 1.4 -1.2 0Z" }, { s: "#e08aa4", w: 0.2, d: "M-0.8 0H0.6" }],
    ember: [{ f: "#55ff8a30", d: ell(0, 0, 1.2, 1.2) }, { f: "#ffb040", d: ell(0, 0, 0.5, 0.5) }],
    firefly: [{ f: "#55d8f070", d: ell(0, 0, 1.4, 1.4) }, { f: "#f0ffa0", d: ell(0, 0, 0.5, 0.5) }],
    rainbow: [{ s: "#e85a5a", w: 0.6, d: "M-4 1.5A4 4 0 0 1 4 1.5" }, { s: "#f2c14e", w: 0.6, d: "M-3.4 1.5A3.4 3.4 0 0 1 3.4 1.5" }, { s: "#5aa0d8", w: 0.6, d: "M-2.8 1.5A2.8 2.8 0 0 1 2.8 1.5" }],
    spyglass: [{ f: "#c89a3a", s: "#7a5a20", w: 0.25, d: "M0 -0.6H-3V-0.9H-5.5V0.9H-3V0.6H0Z" }, { s: "#7a5a20", w: 0.3, d: "M-3 -0.9V0.9" }],
    gear: [{ f: "#8a929c", d: cog(1.9, 1.4, 8) }, { f: "#d0d6dc", d: ell(0, 0, 0.6, 0.6) }],
    portal: [{ f: "#552a0a40", d: ell(0, 0, 5, 1.4) }, { s: "#b070ff", w: 0.6, d: ell(0, 0, 5, 1.4) }, { f: "#1a0a2a", d: ell(0, 0, 3.6, 0.9) }],
    roar: [{ s: cream, w: 0.9, d: "M0 -2Q-1.4 0 0 2M-1.6 -3Q-3.4 0 -1.6 3" }, { s: ink, w: 0.4, d: "M0 -2Q-1.4 0 0 2M-1.6 -3Q-3.4 0 -1.6 3" }],
    mochi: [{ f: "#fbf6ee", s: "#e0d4c4", w: 0.25, d: ell(0, 0, 2.2, 1.3) }, { f: "#ffffff", d: ell(-0.6, -0.4, 0.6, 0.3) }],
    paint: [{ f: "#4b84b6", d: ell(-1, 0, 0.7, 0.5) }, { f: "#d64541", d: ell(0.6, -0.6, 0.6, 0.45) }, { f: "#f2c14e", d: ell(0.8, 0.7, 0.6, 0.45) }],
    // the sets' and the levels' own
    candy: [{ f: "#d64541", d: "M-2.6 -1L-1.2 0L-2.6 1ZM2.6 -1L1.2 0L2.6 1Z" }, { f: "#f4ead8", s: "#d64541", w: 0.3, d: ell(0, 0, 1.3, 1.1) }, { s: "#d64541", w: 0.35, d: "M-0.8 -0.6Q0 0.4 0.8 -0.6" }],
    croissant: [{ f: "#d9a050", s: "#9c6a2a", w: 0.3, d: "M-3 0.8Q-2.4 -2 0 -2Q2.4 -2 3 0.8Q1.6 0 0 0.2Q-1.6 0 -3 0.8Z" }, { s: "#9c6a2a", w: 0.3, d: "M-1.4 -1.6L-1 0.1M0 -2L0 0.2M1.4 -1.6L1 0.1" }],
    macaron: [{ f: "#f4b0c4", d: ell(0, -0.7, 1.8, 0.8) + ell(0, 0.7, 1.8, 0.8) }, { f: "#fbf6ee", d: "M-1.8 -0.25H1.8V0.25H-1.8Z" }],
    apple: [{ f: "#c0392b", d: "M0 -1.2Q1.8 -2 2 0Q2 2 0 1.8Q-2 2 -2 0Q-1.8 -2 0 -1.2Z" }, { s: "#6b4226", w: 0.35, d: "M0 -1.2L0.3 -2.2" }, { f: "#5d8a3a", d: "M0.3 -1.8Q1.2 -2.6 1.8 -2Q1 -1.4 0.3 -1.8Z" }],
    coin: [{ f: "#e0b040", s: "#a87a20", w: 0.35, d: ell(0, 0, 1.6, 1.6) }, { s: "#a87a20", w: 0.3, d: ell(0, 0, 1, 1) }, { f: "#fff2b0", d: ell(-0.5, -0.6, 0.3, 0.2) }],
    gem: [{ f: "#5ab0e0", s: "#2a6a9a", w: 0.25, d: "M-1.8 -0.6L-1 -1.6H1L1.8 -0.6L0 1.8Z" }, { s: "#2a6a9a", w: 0.2, d: "M-1.8 -0.6H1.8M-0.6 -1.6L-0.8 -0.6L0 1.8L0.8 -0.6L0.6 -1.6" }, { f: "#e8f8ff", d: "M-1 -1.3L-0.5 -1.3L-0.8 -0.8Z" }],
    confetti: [{ f: "#d64541", d: "M-2 -1.6L-1.2 -1.8L-1.1 -1.3L-1.9 -1.1Z" + "M1.2 0.8L2 0.6L2.1 1.1L1.3 1.3Z" }, { f: "#5aa0d8", d: "M0.6 -1.8L1.4 -1.4L1.2 -1L0.4 -1.4Z" + "M-1.6 1L-1 1.6L-1.4 1.9L-2 1.3Z" }, { f: "#f2c14e", d: "M-0.4 -0.3L0.4 -0.4L0.4 0.2L-0.4 0.3Z" }],
    envelope: [{ f: "#fbf6ee", s: "#b89c80", w: 0.3, d: "M-2.2 -1.4H2.2V1.4H-2.2Z" }, { s: "#b89c80", w: 0.3, d: "M-2.2 -1.4L0 0.4L2.2 -1.4" }, { f: "#d64541", d: "M0 0.9L-0.6 0.3A0.35 0.35 0 1 1 0 -0.1A0.35 0.35 0 1 1 0.6 0.3Z" }],
    gift: [{ f: "#c0392b", d: "M-2 -0.6H2V2H-2Z" }, { f: "#f2c14e", d: "M-0.35 -1.4H0.35V2H-0.35ZM-2.2 -1.4H2.2V-0.4H-2.2Z" }, { s: "#f2c14e", w: 0.4, d: "M0 -1.4Q-1.6 -3 -1.4 -1.4M0 -1.4Q1.6 -3 1.4 -1.4" }],
    egg: [{ f: "#f4d8e8", d: "M0 -2.2Q1.7 -2.2 1.7 0.4A1.7 1.7 0 0 1 -1.7 0.4Q-1.7 -2.2 0 -2.2Z" }, { s: "#7ab0d8", w: 0.4, d: "M-1.6 0Q-0.8 -0.7 0 0Q0.8 0.7 1.6 0" }, { f: "#f2c14e", d: ell(-0.6, -1.1, 0.3, 0.3) + ell(0.7, 1.1, 0.3, 0.3) }],
    lantern: [{ s: "#7a3a20", w: 0.35, d: "M0 -2.6V-1.8M0 1.8V2.8" }, { f: "#d64541", d: ell(0, 0, 2, 1.7) }, { s: "#f2c14e", w: 0.35, d: "M-1.6 -1.1H1.6M-1.6 1.1H1.6M0 -1.7V1.7" }],
    balloon: [{ s: "#8a6a4a", w: 0.25, d: "M0 1.8Q-0.6 3 0.2 4.2" }, { f: "#d64541", d: "M0 -2.4Q1.8 -2.4 1.8 -0.4Q1.8 1.2 0 1.8Q-1.8 1.2 -1.8 -0.4Q-1.8 -2.4 0 -2.4Z" }, { f: "#ffffff88", d: ell(-0.7, -1.1, 0.35, 0.5) }],
    crown: [{ f: "#e0b040", s: "#a87a20", w: 0.25, d: "M-2 1H2V0.2L2.4 -1.6L1 -0.4L0 -2L-1 -0.4L-2.4 -1.6L-2 0.2Z" }, { f: "#d64541", d: ell(0, 0.4, 0.35, 0.35) }, { f: "#5ab0e0", d: ell(-1.2, 0.5, 0.25, 0.25) + ell(1.2, 0.5, 0.25, 0.25) }],
    // the visitors on the bar's rim (Visitor.qml), feet on y 1.2, facing left like the bird
    snail: [{ f: "#d8c0a0", d: "M-3.6 1.2Q-3.6 -0.4 -2.4 -0.4L2.6 0.2Q3.4 1.2 2.6 1.2Z" }, { f: "#b0703a", d: ell(0.6, -0.8, 2, 1.8) },
        { s: ink, w: 0.3, d: "M0.6 -0.8Q0.6 -0.2 1.2 -0.6Q1.6 -1.4 0.6 -1.8Q-0.6 -1.8 -0.8 -0.6M-3 -0.4L-3.4 -2M-2.6 -0.4L-2.6 -2.2" }],
    frog: [{ f: "#6aa84f", d: "M-3 1.2Q-3.4 -0.6 -1.6 -1.4Q0.6 -2 2.4 -0.6Q3.4 0.6 2.6 1.2Z" }, { f: cream, d: ell(-1.8, -1.6, 0.7, 0.7) + ell(-0.4, -1.9, 0.7, 0.7) },
        { f: ink, d: ell(-2, -1.6, 0.3, 0.35) + ell(-0.6, -1.9, 0.3, 0.35) }],
    hedgehog: [{ f: "#7a5a3a", d: "M-1.6 1Q-1.8 -1.2 -0.8 -1.6L-0.4 -2.6L0.2 -1.9L0.8 -2.8L1.2 -1.8L2 -2.4L2.2 -1.2L3.2 -1.2L2.8 -0.2L3.6 0.4L2.8 1Z" },
        { f: "#e8c8a0", d: "M-3.4 0.6Q-2.6 -1.4 -0.8 -1Q-0.2 0.2 -0.6 1.2L-2.6 1.2Z" }, { f: ink, d: ell(-3.4, 0.5, 0.35, 0.3) + ell(-1.8, -0.4, 0.25, 0.25) }],
    ladybird: [{ f: "#d03a2a", d: ell(0.4, -0.4, 2.4, 1.6) }, { f: ink, d: ell(-2.2, 0.2, 1, 0.9) + ell(-0.4, -0.8, 0.45, 0.45) + ell(1.2, -0.8, 0.45, 0.45) + ell(0.6, 0.4, 0.45, 0.45) },
        { s: ink, w: 0.25, d: "M-2.8 -0.4L-3.6 -1.4M-2.4 -0.6L-2.8 -1.8" }],
    duck: [{ f: "#f0d050", d: "M-1.2 -0.6Q-2.6 -0.6 -2.6 -1.8Q-2.4 -3.2 -1 -3Q0 -2.8 -0.2 -1.4Q1.6 -1.6 3 -2.2Q3.2 0.4 1.6 1.2L-0.8 1.2Q-2 0.6 -1.2 -0.6Z" },
        { f: "#e08a30", d: "M-2.5 -2.2L-3.6 -1.9L-2.5 -1.5Z" }, { f: ink, d: ell(-1.6, -2.2, 0.25, 0.25) }],
    bee: [{ f: "#bbffffff", d: ell(-0.2, -2, 0.9, 0.7) + ell(1, -2.2, 0.8, 0.6) }, { f: "#f0c030", d: ell(0.4, -0.2, 2.2, 1.4) },
        { f: ink, d: "M0 -1.5H0.8V1.1H0ZM1.4 -1.3H2.1V0.9H1.4ZM2.6 -0.4L3.4 -0.1L2.6 0.2Z" + ell(-1.2, -0.4, 0.25, 0.25) }],
    squirrel: [{ f: "#b8642a", d: "M1.4 1Q3.8 0.8 3.6 -1.6Q3.4 -3.6 1.6 -3.2Q2.8 -2 2 -0.8Z" + ell(-0.6, -0.1, 1.6, 1.3) + ell(-2.2, -1.4, 1, 0.9) },
        { f: "#f0d0a8", d: ell(-1.2, 0.2, 0.7, 0.9) }, { f: ink, d: ell(-2.6, -1.6, 0.22, 0.22) + "M-2 -2.2L-1.8 -3L-1.4 -2.1Z" }],
    owl: [{ f: "#8a6448", d: "M-2.2 1.2Q-2.8 -1 -2 -2.4L-1.6 -3.4L-0.8 -2.6Q0 -2.8 0.8 -2.6L1.6 -3.4L2 -2.4Q2.8 -1 2.2 1.2Z" },
        { f: cream, d: ell(-0.9, -1.6, 0.8, 0.8) + ell(0.9, -1.6, 0.8, 0.8) }, { f: ink, d: ell(-0.9, -1.6, 0.35, 0.35) + ell(0.9, -1.6, 0.35, 0.35) + "M-0.3 -1L0 -0.4L0.3 -1Z" }],
    rabbit: [{ f: "#e8e0d8", d: ell(0.6, 0, 2.2, 1.2) + ell(-1.8, -1.2, 1.1, 1) + "M-1.8 -2L-1.6 -4.2Q-1 -4.4 -1 -2ZM-1.2 -2L-0.4 -3.9Q0.2 -3.8 -0.4 -1.8Z" + ell(2.9, -0.4, 0.6, 0.6) },
        { f: "#e8a0a8", d: "M-1.6 -2.2L-1.5 -3.8L-1.2 -2.2Z" }, { f: ink, d: ell(-2.2, -1.4, 0.25, 0.25) }],
    spook: [{ f: "#eef4ead8", d: "M-2.4 1.2V-1.6Q-2.4 -4 0 -4Q2.4 -4 2.4 -1.6V1.2L1.6 0.6L0.8 1.2L0 0.6L-0.8 1.2L-1.6 0.6Z" },
        { f: ink, d: ell(-0.9, -2, 0.4, 0.5) + ell(0.9, -2, 0.4, 0.5) }],
    robot: [{ f: "#9aa4ae", d: "M-1.8 1.2V-1H1.8V1.2ZM-1.4 -1.4V-3.2H1.4V-1.4Z" }, { f: "#3a8ad8", d: "M-1.2 -2.8H0.4V-1.8H-1.2Z" + ell(0, -4.3, 0.35, 0.35) },
        { s: ink, w: 0.25, d: "M0 -3.2V-4M-2.2 0.4H2.2" }],
    slime: [{ f: "#5ab8e0", d: "M-2.6 1.2Q-3 -0.4 -1.4 -1.6Q-0.4 -3 0 -3.2Q0.4 -3 1.4 -1.6Q3 -0.4 2.6 1.2Z" }, { f: "#aaffffff", d: ell(-1, -1.2, 0.5, 0.3) },
        { f: ink, d: ell(-0.7, -0.4, 0.28, 0.4) + ell(0.7, -0.4, 0.28, 0.4) }]
};
// a star of five points, radius r out and k in; a cog of n teeth
function star(r, k) {
    let d = "";
    for (let i = 0; i < 10; i++) {
        const a = Math.PI * i / 5 - Math.PI / 2, q = i % 2 ? k : r;
        d += (i ? "L" : "M") + (q * Math.cos(a)).toFixed(2) + " " + (q * Math.sin(a)).toFixed(2);
    }
    return d + "Z";
}
function cog(r, k, n) {
    let d = "";
    for (let i = 0; i < n * 4; i++) {
        const a = 2 * Math.PI * i / (n * 4), q = (i % 4) < 2 ? r : k;
        d += (i ? "L" : "M") + (q * Math.cos(a)).toFixed(2) + " " + (q * Math.sin(a)).toFixed(2);
    }
    return d + "Z";
}
function propLayers(kind) {
    const l = props[kind] ?? [];
    return [0, 1, 2].map(i => Object.assign({ f: "transparent", s: "transparent", w: 0, d: none }, l[i]));
}

// ---- the walk on the windows (WindowWalk.qml). Places are { x: bx, y: by lying there }; home is 0, 0 ----

// steps shifted down by y, for a walk on a window top
const atY = (steps, y) => steps.map(s => s.by !== undefined ? Object.assign({}, s, { by: s.by + y }) : s);
// a crouch, an arc through the air in straight bits of at most 200 ms, a landing in a puff of dust
function leap(x0, y0, x1, y1) {
    const dist = Math.hypot(x1 - x0, y1 - y0), h = 14 + Math.max(0, y0 - y1) * 0.6;
    const n = Math.max(2, Math.ceil(Math.min(900, 240 + dist * 1.6) / 200)), d = Math.round(Math.min(900, 240 + dist * 1.6) / n);
    const s = [{ d: 200, stand: 1, tailUp: 1, stride: 0, sx: 1, sy: 0.85, by: y0 - 0.5, rot: 0 }];
    if (Math.abs(x1 - x0) > 2)
        s[0].face = x1 < x0 ? 1 : -1;
    for (let i = 1; i <= n; i++) {
        const t = i / n;
        s.push({ d, e: "lin", bx: x0 + (x1 - x0) * t, by: y0 - 1.5 + (y1 - y0) * t - 4 * h * t * (1 - t),
            rot: t <= 0.5 ? 4 : -4, stride: t <= 0.5 ? 40 : -30, sx: 1.2, sy: 0.9 });
    }
    return s.concat([put("p2", "dust", x1 + 15, y1 + 14, 0.6), { d: 120, by: y1 - 1.5, rot: 0, stride: 0, sx: 1, sy: 1, p2o: 1, p2s: 1.2, p2y: y1 + 13 },
        gone("p2", x1 + 15, y1 + 11, 280)]);
}
// a chain of up to four window tops, each a short leap from the last: { x, y } landed on, then walked to
function route(segs) {
    const path = [], used = [];
    let cur = { x: 0, y: 0 };
    for (let k = 0; k < 4; k++) {
        let best = null;
        segs.forEach((g, i) => {
            if (used.includes(i))
                return;
            const x = Math.max(g.a, Math.min(g.b, cur.x)), dx = Math.abs(x - cur.x), dy = g.y - cur.y;
            if (dx <= 160 && dy >= -200 && dy <= 400 && Math.abs(dy) + dx > 4 && (!best || dx + Math.abs(dy) < best.cost))
                best = { i, x, cost: dx + Math.abs(dy) };
        });
        if (!best)
            break;
        const g = segs[best.i];
        used.push(best.i);
        // on to the end with more room, at most 400 px
        const end = best.x - g.a > g.b - best.x ? Math.max(g.a, best.x - 400) : Math.min(g.b, best.x + 400);
        path.push({ land: { x: best.x, y: g.y }, end: { x: end, y: g.y } });
        cur = path[path.length - 1].end;
    }
    return path;
}
// out along the route and back: a look round halfway along each top, a sit at the last peering down, then home at a run
function roam(segs) {
    const path = route(segs);
    if (!path.length)
        return [];
    let s = [{ d: 0, free: true, eyes: "open" }, { d: 200, stand: 1, tailUp: 1, hy: -1, by: -1.5, lookY: 1, h: 500 }, { d: 200, lookY: 0 }];
    let cur = { x: 0, y: 0 };
    for (const p of path) {
        const mid = (p.land.x + p.end.x) / 2;
        s = s.concat(leap(cur.x, cur.y, p.land.x, p.land.y), atY(go(p.land.x, mid, "walk"), p.land.y),
            [{ d: 200, look: p.end.x > p.land.x ? 1 : -1, lookY: 0.6, h: 500 }, { d: 200, look: 0, lookY: 0 }],
            atY(go(mid, p.end.x, "walk"), p.land.y));
        cur = p.end;
    }
    s = s.concat([{ d: 200, stand: 0, stride: 0, tailUp: 0, by: cur.y, hy: 1.5, lookY: 1, h: 1200 }, { d: 200, lookY: 0, hy: 0, h: 300 }], blink);
    for (let i = path.length - 1; i >= 0; i--) {
        const back = i ? path[i - 1].end : { x: 0, y: 0 };
        s = s.concat(atY(go(path[i].end.x, path[i].land.x, "run"), path[i].land.y), leap(path[i].land.x, path[i].land.y, back.x, back.y));
    }
    return s;
}
// cut short (the windows moved): straight home from wherever it stands
function roamHome(bx, by) {
    return [{ d: 120, eyes: "open", stand: 1, stride: 0, rot: 0, sx: 1, sy: 1, lookY: 0, hy: -1, p1o: 0, p2o: 0 }].concat(leap(bx, by + 1.5, 0, 0));
}
// over to the screen beside and back (WindowWalk.qml): at a run along the bar off this screen's end (bx off), in over
// there from its end (bx edge; over: true takes the walk to that screen), round its window tops as roam goes, and home
// the same way
function leave(off, edge) {
    return go(0, edge, "run").concat([{ d: 0, over: false, bx: off }], go(off, 0, "run"));
}
function visit(segs, off, edge) {
    const there = roam(segs);
    if (!there.length)
        return [];
    return [{ d: 0, free: true, eyes: "open" }].concat(go(0, off, "run"), [{ d: 0, over: true, bx: edge }], go(edge, 0, "run"), there,
        leave(off, edge));
}

// self-check: every move uses known rig parts and props, and no step moves for longer than the ceiling
// moves that need the bar under the cat: its ends, front edge and rim to slip, hang or knock things off, the clock
// beside it, the rim to duck behind. The cat's place (on its rug, CatPlace.qml) never draws these.
const barOnly = ["bats at the clock", "rubs the clock", "knocks a bean off", "pushes the coffee off", "slips off the edge", "peekaboo",
    "rolls the yarn off the end", "noses a bean to the edge", "knocks the cup off the far end", "nearly slips off the end",
    "hangs off the front edge", "hind legs slip off the rim", "sleepwalks to the edge", "zoomies into the clock",
    "pounces on the clock from afar", "whack-a-mole", "cucumber!", "fades through the bar",
    // these reach for the bar's own things (the cup, the speaker, the gauges) by where they stand on it
    "taps along to the music", "meows at the speaker", "naps on the warm gauge", "dunks into the coffee", "dips a paw in the coffee",
    "taps the gauge glass", "listens at the speaker", "catches a note"];

function check() {
    const bad = [];
    const ex = Object.values(extra);
    const all = moves.concat(Object.values(special), ex.filter(m => typeof m.s !== "function")), sized = [];
    for (const m of big.concat(ex.filter(m => typeof m.s === "function")))
        for (const r of [400, 80])
            sized.push({ n: m.n + " @" + r, s: m.s(r, { tag: of(r, 0.3), batt: 15, vol: of(r, 0.45), gauge: of(r, 0.6), music: of(r, 0.8), mug: -14 }), r });
    for (const m of all.concat(sized))
        for (const s of m.s)
            for (const k in s) {
                if (k === "d" || k === "h" || k === "e" || k === "rotAbs")
                    continue;
                if (!(k in rest))
                    bad.push(m.n + ": " + k);
                else if ((k === "p1" || k === "p2") && s[k] && !props[s[k]])
                    bad.push(m.n + ": prop " + s[k]);
                else if (typeof s[k] === "number" && !isFinite(s[k]))
                    bad.push(m.n + ": " + k + " NaN");
                if ((s.d ?? 200) > 910) // the cat's ceiling (CafeCat.longest)
                    bad.push(m.n + ": " + s.d + " ms");
                if (k === "bx" && m.r && (s.bx < -m.r - 16 || s.bx > 4))
                    bad.push(m.n + ": bx " + s.bx);
            }
    // a tilted body turns about the foot of its box (CafeCat: origin 15, 16), so a roll or a flop must lift it: no step
    // tilted 45° or more may let the box's lowest corner pass the rim by more than 0.5
    const dips = ["hangs off the front edge", "dunks into the coffee", "mouse dive"]; // over the edge or into something, on purpose
    for (const m of all.concat(sized).filter(m => !dips.includes(m.n.split(" @")[0]))) {
        let rot = 0, sx = 1, sy = 1, by = 0, stand = 0;
        for (const s of m.s) {
            rot = s.rot ?? rot; sx = s.sx ?? sx; sy = s.sy ?? sy; by = s.by ?? by; stand = s.stand ?? stand;
            if (Math.abs(rot) < 45 || Math.abs(rot) % 360 === 0)
                continue;
            const t = rot * Math.PI / 180;
            let low = -1e9;
            for (const x of [-15 * sx, 15 * sx])
                for (const y of [-16 * sy, 0])
                    low = Math.max(low, x * Math.sin(t) + y * Math.cos(t));
            if (low + by - 0.8 * stand > 0.5)
                bad.push(m.n + ": rot " + rot + " sinks " + (low + by - 0.8 * stand).toFixed(1) + " under the rim");
        }
    }
    for (const l of level)
        if (!extra[l.n])
            bad.push("level " + l.lv + ": " + l.n);
    for (const n of mood.low.concat(mood.high))
        if (!extra[n] && !moves.some(m => m.n === n))
            bad.push("mood: " + n);
    for (const t of ["rise", "rain", "toss", "orbit", "pop"])
        for (const s of reward({ t, p: "heart" }))
            for (const k in s)
                if (!(k in rest) && k !== "d" && k !== "h" && k !== "e" || (s.d ?? 200) > 910 || (/^p[12]y$/.test(k) && s[k] < 2))
                    bad.push("reward " + t + ": " + k + " " + s[k]);
    if (moves.length !== 64)
        bad.push(moves.length + " moves, not 64");
    // a move that needs the bar's spots and isn't barOnly lands at NaN off the bar (the cat's place, the phone);
    // moments guard themselves in their own `when`
    for (const m of moves.concat(big, Object.values(extra)))
        if (m && typeof m.s === "function" && !barOnly.includes(m.n) && m.s(60, {}).some(st => Object.values(st).some(v => typeof v === "number" && !isFinite(v))))
            bad.push("needs the bar, not in barOnly: " + m.n);
    for (const n of barOnly)
        if (!extra[n] && !moves.some(m => m.n === n) && !big.some(m => m.n === n))
            bad.push("barOnly: " + n);
    if (big.length !== 63)
        bad.push(big.length + " big moves, not 63");
    return bad;
}
