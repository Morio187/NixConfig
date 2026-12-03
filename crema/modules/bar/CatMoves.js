.pragma library

// The café cat's moves: each is a list of steps for the rig in Cat.qml. A step sets rig parts, moves
// them over d ms (at most 280, the motion ceiling), then holds for h ms; e picks the curve (out, in,
// over, lin). Numbers are the cat's own pixels (30 × 16, facing left); the island's rim is y 11, the
// screen's top edge y 1. After the last step the cat settles back into `rest`.

const rest = {
    bx: 0, by: 0, rot: 0, face: 1,                 // the whole cat: shift, tilt, turned round (-1)
    sx: 1, sy: 1,                                  // the body, from the haunch
    hx: 0, hy: 0, hr: 0,                           // the head, from where it rests on its paws
    earL: 0, earR: 0,                              // degrees; flat is earL < 0, earR > 0
    eyes: "shut", look: 0, lookY: 0,               // see eyeLayers; look -1 left .. 1 right
    mouth: 0, tongue: 0,
    paw: 70, pawO: 0, pawX: 0, pawY: 0, reach: 8,  // the raised front paw, hung from the shoulder
    fa: 0, fb: 0, feet: 0, feetO: 1,               // the front paws under the chin
    tailUp: 0, tail: 0, flick: 0,                  // raised tail and its swing; the curled tip's lift
    p1: "", p1x: 0, p1y: 0, p1r: 0, p1s: 1, p1o: 0, // two props, see propLayers
    p2: "", p2x: 0, p2y: 0, p2r: 0, p2s: 1, p2o: 0
};

function R(n, steps) {
    let r = [];
    for (let i = 0; i < n; i++)
        r = r.concat(steps);
    return r;
}
// a prop appears at x, y (scale s) and fades in where it is
function put(p, kind, x, y, s, r) {
    const o = { d: 0 };
    o[p] = kind; o[p + "x"] = x; o[p + "y"] = y; o[p + "s"] = s ?? 1; o[p + "r"] = r ?? 0; o[p + "o"] = 0;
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
    { n: "ear twitch", s: [{ d: 70, earL: -38 }, { d: 70, earL: 0, h: 500 }, { d: 70, earL: -38 }, { d: 120, earL: 0 }] },
    { n: "the other ear", s: R(3, [{ d: 70, earR: 38 }, { d: 120, earR: 0, h: 250 }]) },
    { n: "tail flick", s: R(2, [{ d: 120, flick: 18 }, { d: 200, flick: 0, h: 450 }]) },
    { n: "tail thump", s: R(3, [{ d: 120, flick: 22 }, { d: 70, flick: -4 }, { d: 120, flick: 0, h: 250 }]) },
    { n: "dream run", s: [{ d: 70, earL: -15 }].concat(R(6, [{ d: 70, fa: -1.2, fb: 0 }, { d: 70, fa: 0, fb: -1.2 }]), [{ d: 120, fa: 0, fb: 0, earL: 0 }]) },
    { n: "nose twitch", s: R(4, [{ d: 70, hx: -0.9, hy: -0.4, hr: -4 }, { d: 70, hx: 0, hy: 0, hr: 0, h: 120 }]) },
    { n: "snore bubble", s: [put("p1", "bubble", 1.4, 12.6, 0.2), { d: 280, p1o: 1, p1s: 0.6, sy: 1.04, h: 200 }, { d: 280, p1s: 0.4, sy: 1, h: 200 },
        { d: 280, p1s: 0.9, sy: 1.04, h: 200 }, { d: 280, p1s: 0.6, sy: 1, h: 200 }, { d: 280, p1s: 1.3, sy: 1.04, h: 300 },
        { d: 70, p1s: 1.8, p1o: 0, sy: 1 }, { eyes: "winkL", d: 0, h: 700 }, { eyes: "shut", d: 0, h: 200 }] },
    { n: "Zzz", s: [put("p1", "z", 1, 9, 0.6), { d: 280, p1o: 1, p1x: -1, p1y: 7.5 }, { d: 280, p1x: -3, p1y: 6, p1s: 0.8 },
        put("p2", "z", 1, 9, 0.8), gone("p1", -5, 4), { d: 280, p2o: 1, p2x: -1, p2y: 7 }, { d: 280, p2x: -4, p2y: 5, p2s: 1 }, gone("p2", -7, 3)] },
    { n: "deep sigh", s: [{ d: 280, sy: 1.08, sx: 0.98, h: 250 }, { d: 280, sy: 0.95, sx: 1.01 }, { d: 280, sy: 1, h: 400 }] },
    { n: "curls up tighter", s: [{ d: 280, sx: 0.93, hy: 0.4, hx: 1, flick: 10, h: 2500 }] },
    { n: "shivers", when: c => c.cold, s: [{ d: 120, earL: -20, earR: 20, sx: 0.95 }].concat(R(8, [{ d: 70, rot: 1 }, { d: 70, rot: -1 }]), [{ d: 120, rot: 0, h: 800 }]) },
    { n: "sleep talk", s: [{ d: 120, mouth: 0.4 }, { d: 70, mouth: 0 }, { d: 120, mouth: 0.5, h: 70 }, { d: 120, mouth: 0, earL: -15 }, { d: 120, earL: 0, h: 300 }] },
    { n: "rolls its head over", s: [{ d: 280, hr: -14, hy: 0.6, h: 2000 }] },
    { n: "paw over its eyes", s: [{ d: 0, paw: 100, pawX: 4.5, pawY: -1, reach: 5.5 }, { d: 200, pawO: 1, h: 2800 }] },
    { n: "dream chirp", s: [{ d: 70, earR: 20 }].concat(R(4, [{ d: 70, mouth: 0.3 }, { d: 70, mouth: 0 }]), [{ d: 120, earR: 0 }]) },

    // ---- awake and watching ----
    { n: "one eye open", s: [{ eyes: "winkL", d: 0, h: 900 }, { d: 200, look: -1, h: 700 }, { d: 200, look: 0, h: 400 }] },
    { n: "slow blink", s: [{ eyes: "half", d: 0, h: 900 }, { eyes: "shut", d: 0, h: 700 }, { eyes: "half", d: 0, h: 800 }, { eyes: "shut", d: 0, h: 500 }, { eyes: "half", d: 0, h: 300 }].concat(heart("p1")) },
    { n: "blinks awake", s: [{ eyes: "open", d: 0, h: 900 }].concat(blink, [{ h: 700 }], blink, [{ eyes: "half", d: 0, h: 600 }]) },
    { n: "looks left", s: [{ eyes: "open", d: 0, h: 300 }, { d: 200, look: -1, hr: -4, hx: -0.5, h: 1300 }, { d: 200, look: 0, hr: 0, hx: 0, h: 400 }] },
    { n: "checks the clock", s: [{ eyes: "open", d: 0, h: 200 }, { d: 280, look: 1, hr: 5, hy: -1, earR: 10, h: 1200 }].concat(blink, [{ h: 600 }]) },
    { n: "looks up", s: [{ eyes: "wide", d: 120, earL: 8, earR: -8 }, { d: 280, hy: -2, lookY: -1, h: 1600 }] },
    { n: "double take", s: [{ eyes: "open", d: 120, look: -1, hr: -3, h: 400 }, { d: 120, look: 0, hr: 0, h: 250 }, { eyes: "wide", d: 70, look: -1, hr: -6, hy: -1, earL: 10, earR: -10, h: 1200 }] },
    { n: "watches a fly", s: [put("p1", "fly", -14, 3, 0.8), { eyes: "open", d: 0 }].concat(flight("p1", [[-6, 6, -1, 0], [-2, 3, -0.6, -1], [-10, 4, -1, -1], [-4, 8, -1, 0], [-12, 7, -1, 0], [-7, 2, -1, -1]], 1), [gone("p1", -22, 1), { eyes: "half", d: 0, h: 400 }]) },
    { n: "startled by nothing", s: [{ d: 70, eyes: "wide", by: -2, earL: -30, earR: 30, sx: 1.08, sy: 1.1 }, { d: 200, by: 0, h: 900 }, { d: 200, sx: 1, sy: 1, earL: 0, earR: 0, eyes: "open", h: 600 }, { eyes: "half", d: 0, h: 500 }] },
    { n: "squints", s: [{ eyes: "squint", d: 200, earL: -8, earR: 8, h: 1800 }, { eyes: "half", d: 0, h: 600 }] },
    { n: "head tilt", s: [{ eyes: "open", d: 200, hr: 14, earL: 10, earR: -15, h: 300 }, put("p1", "q", 0, 7, 0.8), { d: 200, p1o: 1, p1y: 6, h: 1100 }, { d: 200, p1o: 0, hr: 0, h: 300 }] },
    { n: "ear radar", s: [{ d: 120, earL: -25 }, { d: 120, earR: 25, h: 300 }, { d: 120, earL: 15 }, { d: 120, earR: -15, h: 300 }, { d: 120, earL: -20, earR: 20, h: 400 }, { eyes: "winkL", d: 0, h: 500 }] },
    { n: "stares into the void", s: [{ eyes: "wide", d: 120, hy: -1, h: 3500 }].concat(blink, [{ eyes: "wide", d: 0, h: 1200 }]) },
    { n: "sniffs the air", s: [{ eyes: "half", d: 200, hy: -1.5, hr: 4 }].concat(R(5, [{ d: 70, hx: -0.5 }, { d: 70, hx: 0 }]), [{ h: 300 }]) },
    { n: "sees nothing, sleeps on", s: [{ eyes: "open", d: 0, h: 500 }, { d: 200, look: -1, h: 500 }, { d: 200, look: 1, h: 500 }, { d: 200, look: 0, eyes: "half", h: 700 }] },

    // ---- grooming ----
    { n: "yawn", s: [{ d: 280, hy: -1.5, hr: -8, earL: -15, earR: 15, mouth: 1, h: 700 }, { d: 200, mouth: 0, hr: 0, hy: 0, earL: 0, earR: 0 }, { d: 70, mouth: 0.3 }, { d: 70, mouth: 0 }] },
    { n: "big yawn", s: [{ d: 280, hy: -2, hr: -10, earL: -25, earR: 25, mouth: 1.2, tongue: 1, sy: 1.05, h: 900 }, { d: 200, mouth: 0, tongue: 0, hr: 0, hy: 0, sy: 1, earL: 0, earR: 0 }, { d: 70, tongue: 1, mouth: 0.3 }, { d: 120, tongue: 0, mouth: 0 }] },
    { n: "blep", s: [{ eyes: "open", d: 0, h: 300 }, { d: 120, tongue: 1, h: 3500 }, { d: 120, tongue: 0 }] },
    { n: "licks its nose", s: [{ eyes: "half", d: 0 }].concat(R(2, [{ d: 70, mouth: 0.35, tongue: 1 }, { d: 120, mouth: 0, tongue: 0, h: 150 }])) },
    { n: "licks a paw", s: [{ d: 0, paw: 125, pawX: 2.5, pawY: 2, reach: 5.5 }, { d: 200, pawO: 1, hy: -1.5, eyes: "half" }].concat(R(4, [{ d: 120, mouth: 0.3, tongue: 1, hr: -5 }, { d: 120, mouth: 0, tongue: 0, hr: 0 }])) },
    { n: "washes its face", s: [{ d: 0, paw: 125, pawX: 2.5, pawY: 2, reach: 5.5 }, { d: 200, pawO: 1, hy: -1.5, eyes: "shut" }].concat(R(3, [{ d: 200, paw: 160, pawY: -1, hr: -8 }, { d: 200, paw: 120, pawY: 2, hr: 4 }])) },
    { n: "washes behind an ear", s: [{ d: 0, paw: 150, pawX: 3, pawY: 0, reach: 6 }, { d: 200, pawO: 1, hy: -1, hr: -10, eyes: "squint" }].concat(R(4, [{ d: 120, paw: 175, earL: -25 }, { d: 120, paw: 150, earL: 0 }])) },
    { n: "grooms its back", s: [{ d: 280, hx: 6, hy: -1, hr: 35, eyes: "half" }].concat(R(4, [{ d: 120, hr: 28, mouth: 0.3, tongue: 1 }, { d: 120, hr: 38, mouth: 0, tongue: 0 }]), [{ d: 280, hx: 0, hy: 0, hr: 0 }]) },
    { n: "scratches an ear", s: [{ d: 200, hr: -18, earL: -25, eyes: "squint" }].concat(R(8, [{ d: 70, hy: -0.5, rot: -1 }, { d: 70, hy: 0, rot: 0 }])) },
    { n: "head shake", s: R(3, [{ d: 70, hr: -12, earL: -20, earR: -10 }, { d: 70, hr: 12, earL: 10, earR: 20 }]).concat([{ d: 120, hr: 0, earL: 0, earR: 0, h: 300 }]) },
    { n: "sneeze", s: [{ d: 280, hy: -1.5, hr: -10, eyes: "squint", mouth: 0.3, h: 250 }, put("p1", "spray", 0, 12, 0.6), { d: 70, hy: 0.5, hx: -1.5, hr: 6, mouth: 0.6, p1o: 1, p1x: -2, p1s: 1 }, gone("p1", -5, 12, 200), { d: 200, hx: 0, hy: 0, hr: 0, mouth: 0, eyes: "open", h: 500 }].concat(blink) },
    { n: "hiccups", s: R(3, [{ d: 70, by: -1.5, sy: 1.05, eyes: "wide" }, { d: 120, by: 0, sy: 1, eyes: "open", h: 900 }]) },
    { n: "shakes itself off", s: [{ eyes: "squint", d: 0 }].concat(R(6, [{ d: 70, rot: -3, sx: 1.03, earL: -20 }, { d: 70, rot: 3, sx: 0.97, earR: 20 }]), [{ d: 120, rot: 0, sx: 1, earL: 0, earR: 0, eyes: "open", h: 400 }]) },

    // ---- stretches and poses ----
    { n: "stretch", s: [{ eyes: "open", d: 280, sx: 1.18, sy: 0.8, hy: -2, hx: -3, feet: -7, h: 1100 }, { d: 280, sx: 1, sy: 1, hy: 0, hx: 0, feet: 0, h: 500 }] },
    { n: "arches its back", s: [{ eyes: "open", d: 280, sy: 1.25, sx: 0.92, hy: 0.6, earL: -10, earR: 10, flick: 15, h: 1200 }] },
    { n: "loaf", s: [{ d: 280, feetO: 0, sx: 0.94, sy: 1.06, hy: -0.5, eyes: "half", h: 3500 }] },
    { n: "flops on its side", s: [{ d: 280, rot: -6, sy: 0.88, sx: 1.06, hr: -28, hy: 1, earL: -20, h: 2500 }] },
    { n: "circles, settles", s: [{ eyes: "open", d: 0 }].concat(R(2, [{ d: 200, face: -1 }, { d: 200, face: 1 }]), [{ d: 280, sy: 0.94, eyes: "half", h: 300 }, { d: 200, sy: 1 }]) },
    { n: "makes biscuits", s: [{ eyes: "happy", d: 0 }].concat(R(8, [{ d: 120, fa: -1.3, fb: 0 }, { d: 120, fa: 0, fb: -1.3 }])) },
    { n: "reaches a paw out", s: [{ d: 0, paw: 70, reach: 8 }, { d: 200, pawO: 1, paw: 80, eyes: "half" }, { d: 280, paw: 88, pawX: -1, h: 700 }, { d: 200, paw: 75, pawX: 0 }] },
    { n: "downward cat", s: [{ eyes: "open", d: 280, sy: 1.2, sx: 1.05, hy: 1, hx: -2, feet: -4, earL: -10, h: 1000 }] },
    { n: "sprawls", s: [{ d: 280, sx: 1.25, sy: 0.86, feet: -5, hx: -3, hy: 0.8, hr: -6, eyes: "happy", h: 3000 }] },
    { n: "sits up", s: [{ eyes: "open", d: 280, sy: 1.18, sx: 0.86, hy: -3, hx: 2, feet: 2, h: 2500 }] },
    { n: "sunbathes", when: c => c.day && c.weather === "clear", s: [put("p1", "sparkle", 20, 5, 0.6), { d: 280, p1o: 1, eyes: "happy", sx: 1.1, sy: 0.9, h: 300 }, { d: 280, p1s: 0.9, p1x: 22, h: 600 }, { d: 280, p1o: 0, h: 1800 }] },
    { n: "melts", s: [{ d: 280, sy: 0.8, sx: 1.15, hy: 1.5, hr: -8, h: 400 }, { d: 280, sy: 0.68, sx: 1.25, hy: 2.5, eyes: "happy", h: 2500 }] },
    { n: "tucks its tail in", s: [{ d: 280, flick: 25, sx: 0.96, h: 2500 }] },

    // ---- the tail ----
    { n: "question-mark tail", s: [{ d: 280, tailUp: 1, tail: -10, eyes: "open", h: 600 }, { d: 200, tail: 8, h: 1200 }] },
    { n: "tick-tock tail", s: [{ d: 280, tailUp: 1, tail: -22, eyes: "half", h: 720 }].concat(R(3, [{ d: 280, tail: 22, h: 720 }, { d: 280, tail: -22, h: 720 }])) },
    { n: "happy tail", s: [{ d: 280, tailUp: 1, eyes: "happy" }].concat(R(10, [{ d: 70, tail: 3 }, { d: 70, tail: -3 }])) },
    { n: "tail lash", s: [{ d: 200, tailUp: 1, eyes: "squint", earL: -15 }].concat(R(3, [{ d: 120, tail: -30 }, { d: 120, tail: 25 }])) },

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
    { n: "meow", s: [{ eyes: "open", d: 120, hy: -1, hr: -6, mouth: 0.8 }, { d: 200, mouth: 0.2 }, { d: 120, mouth: 0.6 }, { d: 200, mouth: 0, hr: 0, hy: 0, h: 500 }] },
    { n: "silent meow", s: [{ eyes: "open", d: 0, h: 400 }, { d: 120, mouth: 0.5, h: 700 }, { d: 120, mouth: 0, h: 500 }] },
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
    { n: "night eyes", when: c => c.hour >= 20 || c.hour < 6, s: [{ eyes: "slit", d: 0, h: 700 }, { d: 200, look: -1, h: 900 }, { d: 200, look: 1, h: 900 }, { d: 200, look: 0, h: 500 }] },
    { n: "morning stretch", when: c => c.hour >= 6 && c.hour < 11, s: [{ eyes: "half", d: 280, sx: 1.18, sy: 0.8, hy: -2, hx: -3, feet: -7, mouth: 1, earL: -15, earR: 15, h: 900 }, { d: 200, mouth: 0, earL: 0, earR: 0 }, { d: 280, sx: 1, sy: 1, hy: 0, hx: 0, feet: 0, h: 300 }] },
    { n: "siesta", when: c => c.hour >= 13 && c.hour < 17, s: [put("p1", "z", 1, 9, 0.5), { d: 280, p1o: 1, p1x: -1, p1y: 7.5, sy: 1.04 }, { d: 280, p1x: -3, p1y: 6, p1s: 0.7, sy: 1 }, put("p2", "z", 1, 9, 0.7), gone("p1", -5, 4),
        { d: 280, p2o: 1, p2x: -1, p2y: 7, sy: 1.04 }, { d: 280, p2x: -4, p2y: 5, p2s: 0.9, sy: 1 }, put("p1", "z", 1, 9, 0.9), gone("p2", -7, 3), { d: 280, p1o: 1, p1x: -1, p1y: 7, sy: 1.04 }, { d: 280, p1x: -5, p1y: 4.5, p1s: 1.1, sy: 1 }, gone("p1", -8, 2.5)] },
    { n: "dreams of fish", s: [put("p1", "fish", -18, 5, 0.9), { d: 280, p1o: 0.7, p1x: -12, p1y: 6, e: "lin" }, { d: 120, mouth: 0.3, p1x: -10 }, { d: 120, mouth: 0 }, { d: 120, mouth: 0.3, p1x: -8 }, { d: 120, mouth: 0 },
        { d: 280, p1x: -6, p1y: 5, flick: 18, e: "lin" }, { d: 200, flick: 0 }, { d: 280, p1x: -14, p1o: 0, e: "lin" }] },
    { n: "midnight zoomies", when: c => c.hour >= 23 || c.hour < 4, s: [{ eyes: "slit", earL: -20, earR: 20, tailUp: 1, d: 120 }].concat(R(3, [{ d: 200, bx: -35, e: "in" }, { d: 120, face: -1 }, { d: 200, bx: 0 }, { d: 120, face: 1 }]), [{ d: 120, earL: 0, earR: 0, tailUp: 0, eyes: "wide", h: 1200 }]) },
    { n: "judges you", s: [{ eyes: "half", d: 0, h: 500 }, { d: 280, look: 1, hr: 6, h: 3000 }, { eyes: "shut", d: 0, h: 500 }, { eyes: "half", d: 0, h: 800 }] }
];

// the cat's reactions; not in the random draw
const special = {
    stretch: moves.find(m => m.n === "stretch"),
    bat: { n: "bats at a ticket", s: [{ d: 120, hy: -1.5, eyes: "open" }, { d: 0, paw: 70, reach: 8, pawO: 1 }, { d: 120, paw: 0 }, { d: 70, paw: 45 }, { d: 70, paw: -8 }, { d: 120, paw: 70 }, { d: 0, pawO: 0, h: 700 }] },
    boop: { n: "boop", s: [{ d: 70, eyes: "wide", hy: -0.6, earL: 10, earR: -10, h: 350 }, { eyes: "shut", d: 0, h: 110 }, { eyes: "happy", d: 120, hy: 0, earL: 0, earR: 0 }].concat(heart("p1"), [{ h: 300 }]) },
    swat: { n: "had enough", s: [{ d: 120, eyes: "squint", earL: -35, earR: 35, flick: 20 }, { d: 0, paw: 70, reach: 8, pawO: 1 }, { d: 70, paw: 115 }, { d: 120, paw: 70 }, { d: 0, pawO: 0, h: 700 }, { d: 200, earL: 0, earR: 0, flick: 0, eyes: "half", h: 900 }] }
};

// ---- drawing ----

function ell(cx, cy, rx, ry) {
    return `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
}
const none = "M0 0";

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
    case "open": out.pupil = dots(0.9, 1); break;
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
    bean: [{ f: "#4a2c1a", d: ell(0, 0, 1.6, 2.1) }, { s: "#c9935e", w: 0.5, d: "M0 -1.6Q-0.6 0 0 1.6" }],
    z: [{ s: cream, w: 1.5, d: "M-1.2 -1.2H1.2L-1.2 1.2H1.2" }, { s: ink, w: 0.6, d: "M-1.2 -1.2H1.2L-1.2 1.2H1.2" }],
    bang: [{ f: "#d64541", s: cream, w: 0.3, d: "M-0.55 -2.4H0.55L0.3 0.8H-0.3Z" + ell(0, 1.8, 0.5, 0.5) }],
    q: [{ s: cream, w: 1.4, d: "M-1 -1.2Q-1 -2.4 0 -2.4Q1.1 -2.4 1.1 -1.3Q1.1 -0.5 0 0V0.8" }, { s: ink, w: 0.6, d: "M-1 -1.2Q-1 -2.4 0 -2.4Q1.1 -2.4 1.1 -1.3Q1.1 -0.5 0 0V0.8" }, { f: ink, d: ell(0, 1.9, 0.45, 0.45) }],
    bubble: [{ f: "#55dcebf5", s: "#cfe3f0", w: 0.4, d: ell(0, 0, 1.5, 1.5) }, { f: "#ffffff", d: ell(-0.5, -0.5, 0.35, 0.35) }],
    fly: [{ f: "#bbffffff", d: ell(-0.5, -0.8, 0.6, 0.4) + ell(0.5, -0.8, 0.6, 0.4) }, { f: ink, d: ell(0, 0, 0.7, 0.5) }],
    butterfly: [{ f: "#e8a33d", s: "#7a3f1a", w: 0.3, d: "M0 0C-1 -2.6 -3 -2 -2.4 -0.4C-3 1 -1 1.8 0 0.2C1 1.8 3 1 2.4 -0.4C3 -2 1 -2.6 0 0Z" }, { s: ink, w: 0.5, d: "M0 -1V1.2" }],
    yarn: [{ f: "#c85a54", d: ell(0, 0, 1.9, 1.9) }, { s: "#8e3a35", w: 0.35, d: "M-1.6 -0.6Q0 0.4 1.6 -0.8M-1.2 1Q0 -0.2 1.4 0.9M-0.2 -1.9Q0.6 0 -0.4 1.9" }],
    mouse: [{ f: "#9a9a9f", d: "M-2 0.8Q-2 -1.2 0.2 -1.2Q1.8 -1.2 2.4 0.8Z" }, { f: "#d9a0a0", d: ell(0.6, -1.2, 0.6, 0.6) }, { s: "#9a9a9f", w: 0.35, d: "M-2 0.6Q-3.2 0.4 -3.6 -0.6" }],
    fish: [{ f: "#7f9bb3", d: "M-2.4 0Q-0.6 -1.6 1.4 -0.2L2.6 -1.2V1.2L1.4 0.2Q-0.6 1.6 -2.4 0Z" }, { f: ink, d: ell(-1.4, -0.2, 0.25, 0.25) }],
    sparkle: [{ f: "#f2c14e", d: "M0 -2L0.5 -0.5L2 0L0.5 0.5L0 2L-0.5 0.5L-2 0L-0.5 -0.5Z" }],
    note: [{ s: cream, w: 1.3, d: "M0.6 -2.4V1.2M0.6 -2.4Q1.8 -1.8 1.6 -0.8" }, { s: ink, w: 0.5, d: "M0.6 -2.4V1.2M0.6 -2.4Q1.8 -1.8 1.6 -0.8" }, { f: ink, d: ell(-0.2, 1.3, 0.9, 0.65) }],
    drop: [{ f: "#6aa6d8", d: "M0 -2Q1.4 0 1.4 0.8A1.4 1.4 0 0 1 -1.4 0.8Q-1.4 0 0 -2Z" }],
    spray: [{ f: "#bbdcebf5", d: ell(-1, -0.6, 0.35, 0.35) + ell(-1.6, 0.4, 0.3, 0.3) + ell(-0.6, 0.6, 0.25, 0.25) }],
    snow: [{ s: "#7fa6c8", w: 0.9, d: "M0 -1.8V1.8M-1.56 -0.9L1.56 0.9M-1.56 0.9L1.56 -0.9" }, { s: "#ffffff", w: 0.45, d: "M0 -1.8V1.8M-1.56 -0.9L1.56 0.9M-1.56 0.9L1.56 -0.9" }],
    leaf: [{ f: "#d9782d", d: "M-1.8 1.4Q-1.8 -1.6 1.8 -1.4Q1.8 1.6 -1.8 1.4Z" }, { s: "#9c4f1a", w: 0.3, d: "M-1.8 1.4L1 -0.8" }],
    laser: [{ f: "#55ff3b30", d: ell(0, 0, 1.5, 1.5) }, { f: "#ff3b30", d: ell(0, 0, 0.7, 0.7) }],
    cup: [{ f: "#f1e4cf", s: "#8a6a4a", w: 0.3, d: "M-1.6 -1.4H1.6L1.2 1.4H-1.2Z" }, { s: "#f1e4cf", w: 0.5, d: "M1.5 -0.8Q2.6 -0.6 1.35 0.6" }, { s: "#6b4226", w: 0.5, d: "M-1.4 -1.1H1.4" }],
    steam: [{ s: "#ccffffff", w: 0.45, d: "M-0.6 1.6Q-1.2 0.6 -0.4 -0.2Q0.4 -1 -0.2 -2M0.8 1.6Q0.2 0.6 1 -0.2Q1.8 -1 1.2 -2" }],
    feather: [{ f: "#e9e3d6", d: "M-2.2 1.6Q-1.6 -1.6 2.2 -1.8Q0.8 1.2 -2.2 1.6Z" }, { s: "#a89f8c", w: 0.3, d: "M-2.6 2L1.2 -1" }],
    wand: [{ s: "#8a6a4a", w: 0.35, d: "M0 0V6" }, { f: "#d64541", d: "M0 6Q-1.6 7.4 -0.4 9.4Q0 8 0 6Q0 8 0.4 9.4Q1.6 7.4 0 6Z" }],
    box: [{ f: "#b98a55", d: "M-9 -3H9V3H-9Z" }, { s: "#9c7244", w: 0.8, d: "M-9 -3L-11 -4.6M9 -3L11 -4.6" }, { s: "#9c7244", w: 0.3, d: "M-6 -0.6H6" }],
    shades: [{ f: "#16110d", d: "M-2.6 -0.8H2.6V-0.2L2.2 0.9H0.6L0.2 -0.2H-0.2L-0.6 0.9H-2.2L-2.6 -0.2Z" }, { s: "#88ffffff", w: 0.3, d: "M-2 -0.4L-1.5 0.4M1.6 -0.4L2.1 0.4" }],
    hat: [{ f: "#c0392b", d: "M-2.6 1.2Q-0.8 -3 2.8 -2.2Q0.6 -1.2 2.6 1.2Z" }, { f: "#f4f1ea", d: "M-3 0.8H3V2H-3Z" + ell(3, -2.2, 0.8, 0.8) }],
    pumpkin: [{ f: "#e07b28", d: ell(0, 0, 3, 2.4) }, { s: "#b85d18", w: 0.4, d: "M-1 -2.2Q-1.8 0 -1 2.2M1 -2.2Q1.8 0 1 2.2" }, { s: "#5d7a3a", w: 0.8, d: "M0 -2.2L0.4 -3.2" }]
};
function propLayers(kind) {
    const l = props[kind] ?? [];
    return [0, 1, 2].map(i => Object.assign({ f: "transparent", s: "transparent", w: 0, d: none }, l[i]));
}

// self-check: every move uses known rig parts and props, and no step moves for longer than the ceiling
function check() {
    const bad = [];
    const all = moves.concat(Object.values(special));
    for (const m of all)
        for (const s of m.s)
            for (const k in s) {
                if (k === "d" || k === "h" || k === "e")
                    continue;
                if (!(k in rest))
                    bad.push(m.n + ": " + k);
                else if ((k === "p1" || k === "p2") && s[k] && !props[s[k]])
                    bad.push(m.n + ": prop " + s[k]);
                if ((s.d ?? 200) > 280)
                    bad.push(m.n + ": " + s.d + " ms");
            }
    if (moves.length !== 100)
        bad.push(moves.length + " moves, not 100");
    return bad;
}
