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
    pawUp: 0,                                      // sitting, that paw held up clear of the chest (raisedJ)
    pads: 0,                                       // that paw turned open, its pads to you (a high five)
    fa: 0, fb: 0, feet: 0, feetO: 1,               // the front paws under the chin
    tailUp: 0, tail: 0, flick: 0,                  // raised tail and its swing; the curled tip's lift
    ring: 0, side: 0,                              // lying curled into a ring, nose to tail; flopped on its side, belly and legs to you
    bow: 0, arch: 0, crouch: 0,                    // the spine: chest down and rump up (-1 the other way), humped up (-1 hollow), sunk on bent legs
    sit: 0, scratch: 0,                            // sat on its folded hind legs; that hind leg up behind the ear
    stand: 0, stride: 0, gallop: false,            // up on four legs, their swing in degrees; front and back pairs together
    gait: 0, gaitLen: 7,                           // procedural legs (CafeCat): on for a walk, swung by the distance covered, gaitLen a step
    free: false,                                   // hanging off the rim, below it, where the clipper would cut it
    poke: "", pokeR: 0,                            // a thing on the bar it is touching (see spots in Bar.qml), and how far that tilts
    p1: "", p1x: 0, p1y: 0, p1r: 0, p1s: 1, p1o: 0, p1f: 1, // two props, see propLayers; f -1 flips one
    p2: "", p2x: 0, p2y: 0, p2r: 0, p2s: 1, p2o: 0, p2f: 1,
    wing: 0                                        // wings, for the skins that have them (Skins.js); up is negative
};

// the live cat asleep at rest: curled into a ring, nose to tail, over `rest` (CafeCat.settle; still pictures keep `rest`)
const asleep = { ring: 1, feetO: 0, hx: 2.2, hy: 1.8, hr: 16, earL: -10, earR: 10 };
// and it uncurls before a move, but for the ones it does lying where it is (`lies`)
const wake = { d: 280, ring: 0, feetO: 1, hx: 0, hy: 0, hr: 0, earL: 0, earR: 0 };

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
// a pounce on its feet: it gathers low with the rump up, springs off the hind legs stretched out nose first, lands front
// paws first on the catch and stays pinned over it, low, the hind legs coming in after. Ends on its feet, crouched
const pounce = x => [{ d: 160, stand: 1, crouch: 1, bow: 0.35, by: -1.5, hy: 1.2, hx: -1, sx: 0.96, tailUp: 0.2 },
    { d: 200, bx: x, by: -3.4, crouch: 0, bow: -0.2, sx: 1.15, sy: 0.95, hy: -0.4, hx: -1.5, stride: 40, gallop: true, rot: 6, tailUp: 0.55, e: "out" },
    { d: 120, by: -1.5, rot: -4, bow: 0.5, crouch: 0.7, stride: 0, sx: 1, sy: 1, hy: 1.4, hx: -1.2, e: "in" },
    { d: 160, rot: 0, bow: 0.2, crouch: 0.6, hy: 1.6, tailUp: 0.35 }, { d: 0, gallop: false }];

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
    { lies: true, n: "snore bubble", s: [put("p1", "bubble", 1.4, 12.6, 0.2), { d: 280, p1o: 1, p1s: 0.6, sy: 1.04, h: 200 }, { d: 280, p1s: 0.4, sy: 1, h: 200 },
        { d: 280, p1s: 0.9, sy: 1.04, h: 200 }, { d: 280, p1s: 0.6, sy: 1, h: 200 }, { d: 280, p1s: 1.3, sy: 1.04, h: 300 },
        { d: 70, p1s: 1.8, p1o: 0, sy: 1 }, { eyes: "winkL", d: 0, h: 700 }, { eyes: "shut", d: 0, h: 200 }] },
    { lies: true, n: "Zzz", s: [put("p1", "z", 1, 9, 0.6), { d: 280, p1o: 1, p1x: -1, p1y: 7.5 }, { d: 280, p1x: -3, p1y: 6, p1s: 0.8 },
        put("p2", "z", 1, 9, 0.8), gone("p1", -5, 4), { d: 280, p2o: 1, p2x: -1, p2y: 7 }, { d: 280, p2x: -4, p2y: 5, p2s: 1 }, gone("p2", -7, 3)] },
    { lies: true, n: "deep sigh", s: [{ d: 650, sy: 1.08, sx: 0.98, h: 250 }, { d: 550, sy: 0.95, sx: 1.01 }, { d: 280, sy: 1, h: 400 }] },
    { lies: true, n: "shivers", when: c => c.cold, s: [{ d: 120, earL: -20, earR: 20, sx: 0.95 }].concat(R(8, [{ d: 70, rot: 1 }, { d: 70, rot: -1 }]), [{ d: 120, rot: 0, h: 800 }]) },
    { n: "paw over its eyes", s: [{ d: 0, paw: 100, pawX: 4.5, pawY: -1, reach: 5.5 }, { d: 200, pawO: 1, h: 2800 }] },
    // ---- awake and watching ----
    { n: "slow blink", s: [{ eyes: "half", d: 0, h: 900 }, { eyes: "shut", d: 0, h: 700 }, { eyes: "half", d: 0, h: 800 }, { eyes: "shut", d: 0, h: 500 }, { eyes: "half", d: 0, h: 300 }].concat(heart("p1")) },
    { n: "watches a fly", s: [put("p1", "fly", -14, 3, 0.8), { eyes: "open", d: 0 }].concat(flight("p1", [[-6, 6, -1, 0], [-2, 3, -0.6, -1], [-10, 4, -1, -1], [-4, 8, -1, 0], [-12, 7, -1, 0], [-7, 2, -1, -1]], 1), [gone("p1", -22, 1), { eyes: "half", d: 0, h: 400 }]) },
    { n: "startled by nothing", s: [{ d: 70, eyes: "wide", by: -2, earL: -30, earR: 30, sx: 1.08, sy: 1.1 }, { d: 200, by: 0, h: 900 }, { d: 200, sx: 1, sy: 1, earL: 0, earR: 0, eyes: "open", h: 600 }, { eyes: "half", d: 0, h: 500 }] },
    { n: "head tilt", s: [{ eyes: "open", d: 200, hr: 14, earL: 10, earR: -15, h: 300 }, put("p1", "q", 0, 7, 0.8), { d: 200, p1o: 1, p1y: 6, h: 1100 }, { d: 200, p1o: 0, hr: 0, h: 300 }] },
    // ---- grooming ----
    { n: "big yawn", s: [{ d: 450, hy: -1, hr: -5, earL: -12, earR: 12, mouth: 0.45, sy: 1.03, eyes: "squint" }, { d: 420, hy: -2.2, hr: -14, earL: -25, earR: 25, mouth: 1.6, tongue: 1, sy: 1.05, h: 650 }, { d: 200, mouth: 0, tongue: 0, hr: 0, hy: 0, sy: 1, earL: 0, earR: 0 }, { d: 70, tongue: 1, mouth: 0.3 }, { d: 120, tongue: 0, mouth: 0 }] },
    { n: "licks a paw", s: [{ d: 0, paw: 112, pawX: 3.2, pawY: 5.2, reach: 5 }, { d: 200, pawO: 1, hy: -1.2, hr: 4, eyes: "shut" }].concat(R(4, [{ d: 120, mouth: 0.35, tongue: 1, hr: 7, hy: -0.6 }, { d: 140, mouth: 0, tongue: 0, hr: 3, hy: -1.2 }])) }, // the tongue comes down to the paw held under its chin, the head dipping with each lick
    { n: "washes its face", s: [{ d: 450, sit: 1, eyes: "half", hy: -0.8 }, { d: 0, paw: 120, pawX: 5, pawY: 0.4, reach: 5 }, { d: 200, pawO: 1, eyes: "shut", hy: 0, hr: 5 }]
        .concat(R(3, [{ d: 140, mouth: 0.3, tongue: 1, hr: 8 }, { d: 140, mouth: 0, tongue: 0, hr: 4 }]), R(3, [{ d: 220, paw: 165, pawX: 3.5, pawY: -2, hr: -8 }, { d: 240, paw: 125, pawX: 4, pawY: 0, hr: 4 }]), [{ d: 200, pawO: 0, hr: 0, eyes: "open", h: 200 }, { d: 450, sit: 0, hy: 0 }]) }, // it wets the paw, then draws it down over the eye,
    { n: "washes behind an ear", s: [{ d: 0, paw: 150, pawX: 3, pawY: 0, reach: 6 }, { d: 200, pawO: 1, hy: -1, hr: -10, eyes: "squint" }].concat(R(4, [{ d: 120, paw: 175, earL: -25 }, { d: 120, paw: 150, earL: 0 }])) },
    { n: "scratches an ear", s: [{ d: 160, eyes: "open", sy: 0.96 }, { d: 450, sit: 1, sy: 1, hy: -0.8 }, { d: 280, scratch: 1, hr: 14, earR: 25, eyes: "squint" }]
        .concat(R(8, [{ d: 70, scratch: 0.8 }, { d: 70, scratch: 1 }]), [{ d: 260, scratch: 0, hr: 0, earR: 0, eyes: "open", h: 200 }, { d: 450, sit: 0, hy: 0 }]) },
    { n: "sneeze", s: [{ d: 280, hy: -1.5, hr: -10, eyes: "squint", mouth: 0.3, h: 250 }, put("p1", "spray", 0, 12, 0.6), { d: 70, hy: 0.5, hx: -1.5, hr: 6, mouth: 0.6, p1o: 1, p1x: -2, p1s: 1 }, gone("p1", -5, 12, 200), { d: 200, hx: 0, hy: 0, hr: 0, mouth: 0, eyes: "open", h: 500 }].concat(blink) },
    { n: "hiccups", s: R(3, [{ d: 70, by: -1.5, sy: 1.05, eyes: "wide" }, { d: 120, by: 0, sy: 1, eyes: "open", h: 900 }]) },
    { n: "shakes itself off", s: [{ eyes: "squint", d: 0 }].concat(R(6, [{ d: 70, rot: -3, sx: 1.03, earL: -20 }, { d: 70, rot: 3, sx: 0.97, earR: 20 }]), [{ d: 120, rot: 0, sx: 1, earL: 0, earR: 0, eyes: "open", h: 400 }]) },

    // ---- stretches and poses ----
    { n: "stretch", s: [{ d: 240, eyes: "open", stand: 1, by: -1.5, hy: -1, tailUp: 0.5 }, { d: 600, bow: 1, sx: 1.1, feet: -6, hx: -2, hy: -0.5, tailUp: 1, h: 500 }, { d: 280, sx: 1.13, feet: -6.6, eyes: "squint", h: 250 },
        { d: 450, bow: 0, sx: 0.96, arch: 0.7, feet: 0, hx: 0, hy: 0.5, h: 250 }, { d: 350, arch: 0, sx: 1, hy: -1, eyes: "open", h: 400 }] },
    { n: "arches its back", s: [{ eyes: "open", d: 550, stand: 1, by: -1.5, arch: 1, sx: 0.94, hy: 0.6, tailUp: 1, earL: -10, earR: 10, flick: 15, h: 1200 }] },
    { n: "loaf", s: [{ d: 450, feetO: 0, sx: 0.94, sy: 1.06, hy: -0.5, eyes: "half", h: 3500 }] },
    { n: "flops on its side", s: [{ d: 160, sy: 1.04, hy: -0.5 }, { d: 420, e: "in", side: 1, sy: 1, hr: -12, hx: -1.2, hy: 1.6, earL: -20, eyes: "half", h: 2500 }, { d: 380, side: 0, hr: 0, hx: 0, hy: 0, earL: 0 }] },
    { n: "circles, settles", s: [{ eyes: "open", d: 0 }].concat(R(2, [{ d: 200, face: -1 }, { d: 200, face: 1 }]), [{ d: 280, sy: 0.94, eyes: "half", h: 300 }, { d: 200, sy: 1 }, // and curls up, nose to tail
        { d: 600, e: "in", ring: 1, feetO: 0, earL: -10, earR: 10, eyes: "shut", h: 300 }]) }, // then lays its head down and sleeps on (CafeCat.settle)
    { n: "reaches a paw out", s: [{ d: 0, paw: 70, pawX: 0.6, pawY: 4, reach: 1.6 }, { d: 200, pawO: 1, paw: 80, eyes: "half", hy: -1.5, lookY: 1 }, { d: 280, paw: 92, h: 700 }, { d: 200, paw: 75, hy: 0, lookY: 0 }] }, // the paw out no further than its leg, low under the chin: the head lifts clear of it
    { n: "downward cat", s: [{ eyes: "open", d: 600, stand: 1, by: -1.5, bow: 1, sx: 1.04, hy: 0.4, hx: -1, feet: -4, tailUp: 1, earL: -10, h: 1000 }] },
    { n: "sprawls", s: [{ d: 600, sx: 1.25, sy: 0.86, feet: -5, hx: -3, hy: 0.8, hr: -6, eyes: "happy", h: 3000 }] },
    { n: "sits up", s: [{ eyes: "open", d: 160, sy: 0.96, hy: 0.5 }, { d: 520, sit: 1, sy: 1, hy: -0.8, h: 2500 }, { d: 450, sit: 0, hy: 0 }] },
    { n: "sunbathes", when: c => c.day && c.weather === "clear", s: [put("p1", "sparkle", 20, 5, 0.6), { d: 280, p1o: 1, eyes: "happy", sx: 1.1, sy: 0.9, h: 300 }, { d: 280, p1s: 0.9, p1x: 22, h: 600 }, { d: 280, p1o: 0, h: 1800 }] },
    { n: "melts", s: [{ d: 280, sy: 0.8, sx: 1.15, hy: 1.5, hr: -8, h: 400 }, { d: 280, sy: 0.68, sx: 1.25, hy: 2.5, eyes: "happy", h: 2500 }] },
    // ---- play ----
    { n: "bats at the clock", s: [{ d: 200, face: -1, eyes: "open" }, { d: 0, paw: 70, pawX: 0.6, pawY: 4, reach: 1.6 }, { d: 200, bx: 4, hy: -1.5 }, { d: 120, pawO: 1, paw: 95 }, { d: 70, paw: 60 }, { d: 70, paw: 95 }, { d: 120, paw: 70, h: 300 }, { d: 120, pawO: 0 }, { d: 200, bx: 0, hy: 0 }, { d: 200, face: 1 }] }, // it creeps back to it
    { n: "rubs the clock", s: [{ d: 200, face: -1, eyes: "happy" }].concat(R(2, [{ d: 120, hx: -1.5, hr: -10 }, { d: 200, hx: 0, hr: 0, h: 200 }]), [{ d: 200, face: 1 }]) },
    { n: "knocks a bean off", s: [put("p1", "bean", 3, 14.6, 1, 90), { d: 200, p1o: 1, eyes: "open", look: -1, lookY: 1, hy: -2, h: 500 }, { eyes: "half", d: 0, h: 500 }, { d: 0, paw: 70, pawX: 0.6, pawY: 4, reach: 1.6 }, { d: 120, pawO: 1, paw: 86 },
        { d: 200, p1x: -2, p1r: -110, paw: 70 }, { d: 280, p1x: -6, p1y: 30, p1r: -300, p1o: 0, e: "in", pawO: 0, eyes: "happy", look: 0, lookY: 0, hy: 0, h: 800 }] }, // a bean under its nose: the paw no further out than its leg
    { n: "pushes the coffee off", s: [put("p1", "cup", 3, 14.6), { d: 200, p1o: 1, eyes: "open", h: 700 }, { d: 0, eyes: "half", look: -1, lookY: 1, hy: -2, h: 600 }, { d: 0, paw: 70, pawX: 0.6, pawY: 4, reach: 1.6 }, { d: 200, pawO: 1, paw: 78, h: 400 },
        { d: 280, paw: 82, p1x: 2, h: 300 }, { d: 280, paw: 86, p1x: 0.5, p1r: -15, h: 200 }, { d: 280, p1x: -3, p1y: 30, p1r: -120, p1o: 0, e: "in", paw: 70 }, { d: 120, pawO: 0, eyes: "happy", look: 0, lookY: 0, hy: 0, h: 1000 }] },
    { n: "chases its tail", s: [{ eyes: "wide", d: 0 }].concat(R(3, [{ d: 120, face: -1, bx: -1 }, { d: 120, face: 1, bx: 0 }]), [{ eyes: "dizzy", d: 0, h: 1000 }]) },
    { n: "pounces on a fly", s: [put("p1", "fly", -9, 7, 0.8), { d: 200, p1o: 1, eyes: "slit", look: -1, earL: 8, earR: -8 }, { d: 240, stand: 1, by: -1.5, crouch: 1, hy: 1.4, hx: -1, tailUp: 0.15 }]
        .concat(R(3, [{ d: 80, bow: 0.3, bx: 0.5 }, { d: 80, bow: 0.12, bx: 0 }]), pounce(-9).map((s, i) => i === 1 ? Object.assign({}, s, { p1x: -14, p1y: 3 }) : s), [gone("p1", -25, 1), { eyes: "open", d: 200, crouch: 0, bow: 0, hy: -1, hx: 0, h: 800 },
            { d: 200, face: -1 }, { d: 0, gait: 1, gaitLen: 7 }, { d: 200, bx: -4.5, e: "lin", tail: 7 }, { d: 200, bx: 0, e: "lin", tail: -7 }, { d: 160, gait: 0, tail: 0 }]) }, // and walks back
    { n: "chases the red dot", s: [put("p1", "laser", -6, 10.4), { d: 120, p1o: 1, eyes: "slit", look: -1 }, { d: 200, p1x: -16, h: 200 }, { d: 200, bx: -8, h: 150 }, { d: 120, p1x: -4 }, { d: 200, bx: -2, h: 200 },
        { d: 120, p1x: -20 }, { d: 280, bx: -12, by: -1.5 }, { d: 120, by: 0, p1x: 18, p1y: 8 }, { d: 200, face: -1, eyes: "wide", h: 500 }, { d: 70, p1o: 0 }, { d: 200, face: 1, eyes: "open" }].concat(walk(-6), walk(0)) },
    { n: "plays with yarn", s: [put("p1", "yarn", -27, 14.1), { d: 280, p1o: 1, p1x: -12, p1r: 360, e: "lin" }, { d: 280, p1x: 3, p1r: 600, eyes: "wide", look: -1, lookY: 1, hy: -2 }, { d: 0, paw: 70, pawX: 0.6, pawY: 4, reach: 1.6 }, { d: 120, pawO: 1, paw: 88 },
        { d: 280, p1x: -14, p1r: 200, paw: 70, eyes: "happy" }, { d: 280, p1x: -27, p1r: -100, p1o: 0, pawO: 0, lookY: 0, hy: 0, h: 600 }] },
    { n: "a mouse runs by", s: [put("p1", "mouse", -40, 9.8), { d: 280, p1o: 1, p1x: -22, e: "lin" }, { d: 280, p1x: -8, e: "lin" }, { d: 70, eyes: "wide", earL: 10, earR: -10, look: -1, h: 300 },
        { d: 280, p1x: -45, p1o: 0, e: "in" }, { d: 200, bx: -6, by: -1.5 }, { d: 120, by: 0, eyes: "open", h: 900 }].concat(walk(0)) },
    { n: "a butterfly lands on it", s: [put("p1", "butterfly", -14, 4, 0.8), { eyes: "open", d: 0 }].concat(flight("p1", [[-8, 3, -1, -1], [-2, 5, -1, -1], [4, 3, 0, -1], [7.5, 5.6, 0, -1]], 0.8), [{ d: 120, p1s: 0.55, eyes: "wide", h: 1500 }], flight("p1", [[0, 2, -1, -1], [-8, 4, -1, 0]], 0.8), [gone("p1", -16, 2), { eyes: "open", d: 0, h: 400 }]) },
    { n: "the wand toy", s: [put("p1", "wand", -0.4, 7.9, 1, -40), { d: 200, p1o: 1, eyes: "wide", look: -1, lookY: 1, hy: -2 }, { d: 280, p1r: -48 }, { d: 280, p1r: -32 }, { d: 0, paw: 70, pawX: 0.6, pawY: 4, reach: 1.6 },
        { d: 120, pawO: 1, paw: 110, p1r: -44 }, { d: 120, paw: 70, p1r: -30 }, { d: 280, p1r: -42 }, { d: 120, paw: 115, p1r: -34 }, { d: 120, paw: 70 }, { d: 280, p1y: -6, p1o: 0, pawO: 0, eyes: "open", lookY: 0, hy: 0 }] }, // the toy comes in slanting from in front of its face, the stick clear of the eyes, the feather down at its paw
    { n: "pops a bubble", s: [put("p1", "bubble", -17, 9, 1.3), { d: 280, p1o: 1, p1x: -7, p1y: 11, e: "lin" }, { d: 280, p1x: 3, p1y: 13.8, eyes: "wide", look: -1, lookY: 1, hy: -2, e: "lin" }, { d: 0, paw: 70, pawX: 0.6, pawY: 4, reach: 1.6 }, { d: 120, pawO: 1, paw: 92 },
        { d: 70, p1s: 2, p1o: 0, eyes: "squint" }, { d: 120, paw: 70, pawO: 0, lookY: 0, hy: 0 }].concat(R(2, [{ d: 70, hr: -10 }, { d: 70, hr: 10 }]), [{ d: 120, hr: 0, eyes: "open", h: 500 }]) },
    { n: "zoomies", s: [{ eyes: "wide", earL: -20, earR: 20, tailUp: 1, d: 120 }, { d: 200, bx: -30, e: "in" }, { d: 120, face: -1 }, { d: 200, bx: 0 }, { d: 120, face: 1 }, { d: 200, bx: -20 }, { d: 120, face: -1 }, { d: 200, bx: 0 }, { d: 120, face: 1, earL: 0, earR: 0, tailUp: 0, eyes: "open" }]
        .concat(R(3, [{ d: 120, mouth: 0.3, tongue: 1, sy: 1.04 }, { d: 120, mouth: 0.2, sy: 1 }])) },
    { n: "wiggles, then doesn't", s: [{ eyes: "slit", d: 120, look: -1, earL: 8, earR: -8 }].concat(wiggle, wiggle, [{ eyes: "half", look: 0, earL: 0, earR: 0, d: 200, h: 400 }, { d: 0, paw: 125, pawX: 2.5, pawY: 2, reach: 5.5 }, { d: 200, pawO: 1, hy: -1.5 }],
        R(2, [{ d: 120, mouth: 0.3, tongue: 1 }, { d: 120, mouth: 0, tongue: 0 }])) },
    { n: "brings a gift", s: [{ eyes: "open", d: 0 }].concat(walk(-14), walk(-28), walk(-40), [put("p1", "feather", -37, 13.4, 0.8, 30), { d: 120, p1o: 1 }, { d: 200, face: -1, p1x: -14 }],
        [{ d: 280, bx: -26, p1x: 0, sy: 0.96, e: "lin" }, { d: 280, bx: -12, p1x: 14, e: "lin" }, { d: 280, bx: 0, p1x: 26, sy: 1, e: "lin" }, { d: 200, p1y: 10.4, p1r: 80, eyes: "happy", h: 1500 }, { d: 200, face: 1 }, { d: 280, p1o: 0, h: 300 }]) },
    { n: "plays with its own tail", s: [{ eyes: "wide", look: -0.3, lookY: 1, d: 0 }, { d: 0, paw: 70, pawX: 0.6, pawY: 3, reach: 1.6 }].concat(R(3, [{ d: 120, flick: 20 }, { d: 70, pawO: 1, paw: 0 }, { d: 120, flick: 0, paw: 40, h: 200 }]), [{ d: 120, pawO: 0, eyes: "happy" }]) }, // its tail lies round in front along the floor: a low paw
    { n: "catches a snowflake", when: c => c.weather === "snow" || c.month === 11 || c.month <= 1, s: [put("p1", "snow", -3, 1, 0.7), { eyes: "open", d: 0 }].concat(flight("p1", [[-1, 4, -0.5, -1], [-3, 7, -0.6, -0.4], [0, 10, -0.3, 0], [2.4, 12, 0, 0.6]], 0.7),
        [{ d: 70, eyes: "squint", h: 400 }, { d: 280, hy: -1.5, hr: -10, mouth: 0.3 }, { d: 70, hy: 0.5, hx: -1.5, hr: 6, mouth: 0.6, p1o: 0 }, { d: 200, hx: 0, hy: 0, hr: 0, mouth: 0, eyes: "open", h: 500 }]) },
    { n: "a leaf lands on it", when: c => c.month === 9 || c.month === 10, s: [put("p1", "leaf", 22, 1, 0.8, 20), { d: 280, p1o: 1, p1x: 19, p1y: 3, p1r: -20, e: "lin" }, { d: 280, p1x: 22, p1y: 5, p1r: 20, e: "lin" }, { d: 280, p1x: 18, p1y: 6.6, p1r: -10, e: "lin", h: 1200 },
        { d: 70, earR: 20 }, { d: 70, earR: 0, eyes: "winkL", h: 500 }].concat(R(4, [{ d: 70, rot: -3 }, { d: 70, rot: 3 }]), [{ d: 120, rot: 0 }, gone("p1", 24, 30), { eyes: "shut", d: 0 }]) },
    { n: "a raindrop", when: c => c.weather === "rain", s: [put("p1", "drop", 8, 1, 0.6), { d: 280, p1o: 1, p1y: 5.5, e: "in" }, { d: 70, p1s: 1.4, p1o: 0, earL: -30, earR: 30, eyes: "squint" }]
        .concat(R(3, [{ d: 70, hr: -12 }, { d: 70, hr: 12 }]), [{ d: 120, hr: 0, h: 600 }]) },
    { n: "smells the coffee", when: c => c.hour >= 6 && c.hour < 12, s: [put("p1", "cup", -5, 9.6), put("p2", "steam", -5, 5.8, 0.8), { d: 280, p1o: 1, p2o: 0.8, eyes: "half" }, { d: 280, p2y: 5, h: 200 }]
        .concat(R(4, [{ d: 70, hx: -0.5, p2y: 4.4 }, { d: 70, hx: 0, p2y: 5 }]), [{ eyes: "happy", d: 0, earL: 8, earR: -8, h: 1500 }, { d: 280, p1o: 0, p2o: 0 }]) },

    // ---- moods ----
    { n: "hisses at a shadow", s: [{ eyes: "squint", d: 120, earL: -40, earR: 40, stand: 1, by: -1.5, arch: 1, mouth: 1, hy: -0.5, tailUp: 1, tail: -5, h: 700 }, { d: 200, arch: 0, mouth: 0, earL: 0, earR: 0, tailUp: 0, eyes: "open", h: 400 }] },
    { n: "surprised", s: [put("p1", "bang", 0, 8, 0.7), { d: 70, eyes: "wide", earL: 12, earR: -12, by: -1, p1o: 1, p1y: 6.5 }, { d: 120, by: 0, h: 900 }, { d: 200, p1o: 0, h: 300 }] },
    { n: "dizzy", s: [{ eyes: "dizzy", d: 0 }, put("p1", "sparkle", 0, 5, 0.5)].concat(R(2, [{ d: 200, rot: 4, p1o: 1, p1x: 10, p1y: 3 }, { d: 200, rot: -4, p1x: 2, p1y: 6 }]), [gone("p1", -2, 4), { d: 200, rot: 0, h: 600 }]) },
    { n: "purrs", s: [{ eyes: "happy", d: 0 }].concat(R(14, [{ d: 70, sy: 1.02 }, { d: 70, sy: 0.99 }])) },
    { n: "chatters at a fly", s: [put("p1", "fly", -10, 5, 0.8), { d: 200, p1o: 1, eyes: "wide", look: -1, lookY: -1, earL: 10, earR: -10 }].concat(R(8, [{ d: 70, mouth: 0.35 }, { d: 70, mouth: 0 }]), flight("p1", [[-14, 3], [-20, 6]], 0.8), [gone("p1", -26, 2)]) },
    { n: "cool cat", s: [put("p1", "shades", 7.2, 2, 1.1), { eyes: "open", d: 0, h: 300 }, { d: 280, p1o: 1, p1y: 10.1, h: 3000 }, { d: 280, p1y: 2, p1o: 0 }] },
    { n: "santa hat", when: c => c.month === 11, s: [put("p1", "hat", 7.5, 2, 1), { d: 280, p1o: 1, p1y: 5, eyes: "happy", h: 4000 }, { d: 280, p1y: 1, p1o: 0 }] },
    { n: "pumpkin peekaboo", when: c => c.month === 9, s: [put("p1", "pumpkin", 7, 12.5, 1.15), { d: 280, p1o: 1, h: 800 }, { d: 120, hy: -2.5, eyes: "wide", mouth: 0.6, earL: 10, earR: -10, h: 700 }, { d: 200, hy: 0, mouth: 0, h: 600 }, { d: 280, p1o: 0 }] },
    { n: "peekaboo", s: [{ d: 280, by: 9, e: "in", h: 900 }, { d: 120, by: 6, eyes: "open", h: 700 }, { d: 120, by: 9, h: 500 }, { d: 200, by: 0, eyes: "wide", earL: 10, earR: -10, h: 600 }] },
    { n: "if it fits, it sits", s: [put("p1", "box", 15, 12.5), { d: 280, p1o: 1, eyes: "open", h: 300 }, { d: 450, sit: 1, by: 1.2, hy: -0.4, tailUp: 0.9, tail: -8, eyes: "happy", h: 3000 }, { d: 280, sit: 0, by: 0, hy: 0, tailUp: 0, tail: 0, p1o: 0 }] },
    { n: "slips off the edge", s: [{ d: 280, rot: -14, bx: -4, by: 2, eyes: "wide", e: "in" }].concat(R(4, [{ d: 70, fa: -1.4, fb: 0 }, { d: 70, fa: 0, fb: -1.4 }]), [{ d: 280, rot: 0, bx: 0, by: 0, fa: 0, fb: 0, eyes: "open", h: 600 }, { d: 0, paw: 125, pawX: 2.5, pawY: 2, reach: 5.5 }, { d: 200, pawO: 1, hy: -1.5, eyes: "half" }],
        R(2, [{ d: 120, mouth: 0.3, tongue: 1 }, { d: 120, mouth: 0, tongue: 0 }])) },
    { n: "bobs to the music", when: c => c.music, s: [{ eyes: "happy", d: 0 }, put("p1", "note", 0, 8, 0.6), put("p2", "note", 0, 8, 0.7, 10)].concat(R(2, [{ d: 200, hr: -6, hy: -0.5, p1o: 1, p1x: -3, p1y: 5 }, { d: 200, hr: 6, hy: 0, p1x: -5, p1y: 3, p1o: 0 }]),
        R(2, [{ d: 200, hr: -6, hy: -0.5, p2o: 1, p2x: -3, p2y: 5 }, { d: 200, hr: 6, hy: 0, p2x: -6, p2y: 3, p2o: 0 }]), R(2, [{ d: 200, hr: -6, hy: -0.5 }, { d: 200, hr: 6, hy: 0 }])) },
    { n: "morning stretch", when: c => c.hour >= 6 && c.hour < 11, s: [{ eyes: "half", d: 280, stand: 1, by: -1.5, bow: 1, sx: 1.1, hy: -0.8, hx: -2, feet: -6, tailUp: 1, mouth: 1, earL: -15, earR: 15, h: 900 }, { d: 200, mouth: 0, earL: 0, earR: 0 }, { d: 280, bow: 0, sx: 1, hy: -1, hx: 0, feet: 0, h: 300 }] },
    { n: "siesta", when: c => c.hour >= 13 && c.hour < 17, s: [put("p1", "z", 1, 9, 0.5), { d: 280, p1o: 1, p1x: -1, p1y: 7.5, sy: 1.04 }, { d: 280, p1x: -3, p1y: 6, p1s: 0.7, sy: 1 }, put("p2", "z", 1, 9, 0.7), gone("p1", -5, 4),
        { d: 280, p2o: 1, p2x: -1, p2y: 7, sy: 1.04 }, { d: 280, p2x: -4, p2y: 5, p2s: 0.9, sy: 1 }, put("p1", "z", 1, 9, 0.9), gone("p2", -7, 3), { d: 280, p1o: 1, p1x: -1, p1y: 7, sy: 1.04 }, { d: 280, p1x: -5, p1y: 4.5, p1s: 1.1, sy: 1 }, gone("p1", -8, 2.5)] },
    { n: "dreams of fish", s: [put("p1", "fish", -18, 5, 0.9), { d: 280, p1o: 0.7, p1x: -12, p1y: 6, e: "lin" }, { d: 120, mouth: 0.3, p1x: -10 }, { d: 120, mouth: 0 }, { d: 120, mouth: 0.3, p1x: -8 }, { d: 120, mouth: 0 },
        { d: 280, p1x: -6, p1y: 5, flick: 18, e: "lin" }, { d: 200, flick: 0 }, { d: 280, p1x: -14, p1o: 0, e: "lin" }] },
    { n: "midnight zoomies", when: c => c.hour >= 23 || c.hour < 4, s: [{ eyes: "slit", earL: -20, earR: 20, tailUp: 1, d: 120 }].concat(R(3, [{ d: 200, bx: -35, e: "in" }, { d: 120, face: -1 }, { d: 200, bx: 0 }, { d: 120, face: 1 }]), [{ d: 120, earL: 0, earR: 0, tailUp: 0, eyes: "wide", h: 1200 }]) },
];

// the cat's reactions; not in the random draw
const special = {
    stretch: moves.find(m => m.n === "stretch"),
    bat: { n: "bats at a ticket", s: [{ d: 120, hy: -1.5, eyes: "open" }, { d: 0, paw: 70, pawX: 0.6, pawY: 3, reach: 1.6, pawO: 1 }, { d: 120, paw: 0 }, { d: 70, paw: 45 }, { d: 70, paw: -8 }, { d: 120, paw: 70 }, { d: 0, pawO: 0, h: 700 }] },
    boop: { n: "boop", s: [{ d: 70, eyes: "wide", hy: -0.6, earL: 10, earR: -10, h: 350 }, { eyes: "shut", d: 0, h: 110 }, { eyes: "happy", d: 120, hy: 0, earL: 0, earR: 0 }].concat(heart("p1"), [{ h: 300 }]) },
    // a visitor came along the rim: it looks over, ears up, and says hello twice (the visitor tips; Bar.qml)
    greet: { n: "says hello to a visitor", s: [{ d: 200, eyes: "wide", look: -1, hy: -1, earL: 10, earR: -10 }, { d: 120, mouth: 0.4 }, { d: 120, mouth: 0 }, { d: 120, mouth: 0.4 }, { d: 120, mouth: 0 },
        { d: 200, eyes: "happy", hy: 0, earL: 0, earR: 0, h: 600 }] },
    // the charger went in: it looks up at it, then purrs with a heart and curls up again
    plug: { n: "feels the charger", s: [{ d: 200, eyes: "wide", hy: -1, earL: 10, earR: -10, h: 450 }, { d: 200, eyes: "happy", hy: 0, earL: 0, earR: 0 }]
        .concat(heart("p1"), R(8, [{ d: 70, sy: 1.02 }, { d: 70, sy: 0.99 }]), [{ d: 120, sy: 1, h: 500 }]) },
    // had enough: the head comes up and the paw flicks up off the floor to under the chin, bent, pads out; the face stays clear
    swat: { n: "had enough", s: [{ d: 120, eyes: "squint", earL: -35, earR: 35, flick: 20, hy: -1.5 }, { d: 0, paw: 40, pawX: 3.9, pawY: 1.5, reach: 3, pawUp: 1, pawO: 1 }, { d: 70, paw: 90, pads: 1, h: 220 }, { d: 120, paw: 40, pads: 0, h: 120 }, { d: 0, pawO: 0, h: 700 }, { d: 200, earL: 0, earR: 0, flick: 0, eyes: "half", h: 900 }] }
};
// while the battery charges it mostly stays curled: three draws in four are only the moves it does lying
const calm = moves.filter(m => m.lies);
const calms = c => c.charging && Math.random() < 0.75;

// ---- out along the island: it stands up and walks; r is the room it has to the island's far end ----

// pace: [ms a step, px a step, the legs' swing, bob]. A step swings a 6.5 px leg from -swing to +swing, so its foot
// travels 13·sin(swing) px: the step length matches it and the feet stay put. The run is a gallop: the body
// stretches and gathers, which carries it further than the legs alone.
// A real cat walks about 1.4 body lengths a second, trots 2.5 and gallops 5; with legs this short that means a
// slower cadence and longer swings than before (each step's length still equals the foot's travel, so no sliding).
const paces = { sneak: [220, 4, 18, 0.2], walk: [160, 7, 33, 0.25], trot: [120, 9.5, 47, 0.5], run: [90, 14, 45, 1.5] };
const mouthX = f => f > 0 ? 5.5 : 24.5;
// stands, turns the way it goes and walks from one bx to another; a carried prop p rides in its mouth
function go(from, to, pace, p) {
    const [d, len, sw, bob] = paces[pace ?? "walk"], g = pace === "run";
    const n = Math.max(1, Math.round(Math.abs(to - from) / len));
    const f = to < from ? 1 : -1;
    // a crouch before it gets up, then it gathers speed over the first two steps and slows over the last two;
    // the head rides against the body's bob and the tail swings with the steps
    // getting up: a crouch, the front up first (the chest lifts, rump still down), then the rump
    const s = [{ d: 120, sy: 0.96, by: 0.3, hy: 0.3, crouch: 0, arch: 0 }, { d: 200, face: f, stand: 0.5, bow: -0.45, sy: 1, hy: -1, by: -0.75, tailUp: 1 },
        { d: 200, stand: 1, bow: 0, rot: 0, by: -1.5, gallop: g, gait: g ? 0 : 1, gaitLen: len }];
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
            o[p + "y"] = 10.2 + o.by;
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
const lie = { d: 200, stand: 0, crouch: 0, stride: 0, by: 0, hy: 0, tailUp: 0 };
const circle = [{ d: 200, face: -1 }, { d: 200, face: 1 }, { d: 200, face: -1 }, { d: 200, face: 1 }];
const wig = x => R(4, [{ d: 70, sx: 1.05, bx: x + 0.6 }, { d: 70, sx: 1, bx: x }]);
const lick = [{ d: 0, paw: 125, pawX: 2.5, pawY: 2, reach: 5.5 }, { d: 200, pawO: 1, hy: -1.5, eyes: "half" }].concat(R(3, [{ d: 120, mouth: 0.3, tongue: 1 }, { d: 120, mouth: 0, tongue: 0 }]));
const sneeze = (p, x) => [{ d: 280, hy: -1.5, hr: -10, eyes: "squint", mouth: 0.3, h: 250 }, put(p, "spray", x, 12, 0.6),
    Object.assign({ d: 70, hy: 0.5, hx: -1.5, hr: 6, mouth: 0.6 }, { [p + "o"]: 1, [p + "x"]: x - 2, [p + "s"]: 1 }), gone(p, x - 5, 12, 200),
    { d: 200, hx: 0, hy: -1, hr: 0, mouth: 0, eyes: "open", h: 500 }].concat(blink);
// a spot a fraction f of the way to the far end
const of = (r, f) => -Math.round(r * f);
// crouched low for stalking, the head and the tail held level with the back
const low = steps => steps.map(s => s.by !== undefined ? Object.assign(s, { crouch: 1, hx: -1, hy: (s.hy ?? 0) + 2, tailUp: 0.15 }) : s);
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
        return [{ d: 0, eyes: "half" }].concat(go(0, a), [{ d: 280, bow: 0.9, sx: 1.1, feet: -6, hy: -0.5, hx: -2, mouth: 1, earL: -15, earR: 15, h: 700 }, { d: 200, bow: 0, sx: 1, feet: 0, hy: -1, hx: 0, mouth: 0, earL: 0, earR: 0 }],
            go(a, b), [{ d: 280, arch: -0.5, sx: 1.1, tail: -15, eyes: "happy", h: 700 }, { d: 200, arch: 0, sx: 1, tail: 0 }], go(b, 0));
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
    { n: "rolls the yarn off the end", s: r => [put("p1", "yarn", 3, 14.1), { d: 200, p1o: 1, eyes: "wide", look: -1, lookY: 1, hy: -2 }, { d: 0, paw: 70, pawX: 0.6, pawY: 4, reach: 1.6 }, { d: 120, pawO: 1, paw: 88 }, { d: 280, p1x: -30, p1r: -400, paw: 70, e: "lin" }, { d: 120, pawO: 0, lookY: 0, hy: 0 }]
        .concat(lead(go(0, -r + 4, "trot"), "p1", -12, 14.1).map((s, i) => s.p1x !== undefined ? Object.assign(s, { p1r: -400 - i * 200 }) : s),
            [{ d: 280, p1x: -r - 12, p1r: -400 - r * 8, e: "lin" }, { d: 280, p1y: 30, p1o: 0, e: "in" }, { d: 200, bx: -r, rot: -8, lookY: 1, look: -1, eyes: "wide", h: 900 }, { d: 200, rot: 0, lookY: 0, eyes: "open" }, { d: 120, mouth: 0.4, h: 600 }]) },
    { n: "noses a bean to the edge", s: r => [put("p1", "bean", -2, 9.6, 1, 90), { d: 200, p1o: 1, eyes: "open", look: -1, lookY: 1, h: 400 }]
        .concat(lead(go(0, -r + 2, "walk"), "p1", 0, 9.6).map(s => s.bx !== undefined ? Object.assign(s, { hy: 0.5 }) : s),
            [{ d: 200, hx: -2, p1x: -r - 12, h: 200 }, { d: 280, p1y: 30, p1o: 0, p1r: -200, e: "in", hx: 0 }, { d: 200, rot: -6, eyes: "wide", h: 700 }, { d: 200, rot: 0, eyes: "happy", h: 900 }]) },
    { n: "knocks the cup off the far end", s: r => {
        const x = -r + 2;
        return [put("p1", "cup", x + 3, 14.6), { d: 280, p1o: 1, eyes: "open", h: 300 }, { d: 200, look: -1, h: 500 }].concat(go(0, x),
            [lie, { d: 0, eyes: "half", look: 1, h: 900 }, { d: 0, paw: 70, pawX: 0.6, pawY: 4, reach: 1.6 }, { d: 200, pawO: 1, paw: 78, look: -1, lookY: 1, hy: -2, h: 300 }, { d: 280, paw: 82, p1x: x + 2, look: 1, h: 400 },
                { d: 280, paw: 86, p1x: x + 0.5, p1r: -15, h: 200 }, { d: 280, p1x: x - 3, p1y: 30, p1r: -120, p1o: 0, e: "in", paw: 70 }, { d: 120, pawO: 0, eyes: "happy", look: 0, lookY: 0, hy: 0, h: 1200 }]);
    } },
    { n: "sneaks up on a fly", s: r => {
        const x = of(r, 0.55);
        return [put("p1", "fly", x - 6, 5, 0.8), { d: 200, p1o: 1, eyes: "slit", look: -1, earL: 8, earR: -8 }].concat(low(go(0, x + 8, "sneak")), flight("p1", [[x - 4, 6, -1, 0], [x - 7, 4, -1, -1]], 1),
            wig(x + 8), pounce(x - 6), flight("p1", [[x - 14, 2, -1, -1], [x - 20, 3, -1, -1]], 1), [gone("p1", x - 30, 1), { d: 200, eyes: "open", look: 0, h: 400 }, { d: 200, face: -1, h: 300 }, { d: 200, face: 1 }]);
    } },
    { n: "the big leap", s: r => {
        const a = of(r, 0.25), b = of(r, 0.8), f = b < a ? 1 : -1; // f: its facing, a positive turn times f lifts the nose
        return [{ d: 0, eyes: "open" }].concat(go(0, a), [{ d: 200, crouch: 1, eyes: "slit", look: -1 }], wig(a),
            // it springs, rises nose up slowing, falls nose down speeding up, lands on its front paws and gives
            [{ d: 90, gallop: true, crouch: 0, sx: 0.96, by: -1, rot: 4 * f, rotAbs: true }, { d: 240, bx: (a + b) / 2, by: -4.6, rot: 7 * f, rotAbs: true, stride: 40, sx: 1.15, sy: 0.92, e: "out" },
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
            [{ d: 280, p1y: 4, h: 300 }, lie, { d: 200, hy: -1.5, lookY: -1, eyes: "wide", h: 400 }, { d: 280, p1x: x + 7.2, p1y: 14.2, p1r: -40, hy: -2, lookY: 1, h: 200 }, { d: 0, paw: 100, pawX: 0.6, pawY: 4, reach: 1.6 }, { d: 120, pawO: 1, paw: 110 }, { d: 120, paw: 80, p1x: x + 6, p1y: 10, p1r: -20 },
                { d: 120, paw: 110 }, { d: 200, paw: 100, p1y: -6, p1r: 0, p1o: 0, pawO: 0 }, { d: 200, hy: 0, lookY: 0, eyes: "open", h: 500 }]); // it swings in on its thread from in front of its face, down to the paw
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
            sl.push({ d: 280, e: "lin", bx: x, p1x: x + 15 });
        }
        return [put("p1", "box", a + 15, 12.5), { d: 280, p1o: 1, eyes: "wide", look: -1, h: 300 }].concat(go(0, a + 14, "run"),
            [{ d: 200, bx: a + 7, by: -2, stride: 40 }, { d: 200, bx: a, by: 1.2, stand: 0, sit: 1, stride: 0, hy: -0.4, tailUp: 0.9, tail: -8, eyes: "happy" }], sl,
            [{ d: 200, h: 1500 }, { d: 200, stand: 1, sit: 0, by: -1.5, hy: -1, tail: 0, eyes: "open" }, { d: 280, p1o: 0 }]);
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
            [{ d: 200, bx: 2, by: -2, stride: 40, sx: 1.1 }, { d: 120, by: 0, stride: 0, sx: 1, stand: 0, hy: -1.5, sy: 1 }, { d: 0, paw: 70, pawX: 0.6, pawY: 4, reach: 1.6 }, { d: 120, pawO: 1, paw: 95, eyes: "wide" },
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
        return [put("p1", "fly", -6, 5, 0.8), { d: 200, p1o: 1, eyes: "open", look: -1 }].concat(flight("p1", [[2, 3, 0, -1], [-4, 6, -1, 0], [3.2, 13.6, 0, -1]], 1),
            [{ d: 0, paw: 100, pawX: 0.6, pawY: 4, reach: 1.6 }, { d: 120, pawO: 1, paw: 110, eyes: "squint", hy: -2, lookY: 1 }, { d: 120, paw: 100, pawO: 0, p1x: 12, p1y: 2, hy: 0, lookY: 0 }], lead(go(0, x), "p1", 8, i => i % 2 ? 3 : 5),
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
        return [put("p1", "mouse", 3, 15.2, 0.9), { d: 200, p1o: 1, eyes: "wide", look: -1, lookY: 1, hy: -2 }, { d: 0, paw: 70, pawX: 0.6, pawY: 4, reach: 1.6 }, { d: 120, pawO: 1, paw: 95 },
            { d: 200, paw: 70, p1x: (a - 4) / 2, p1y: 2, p1r: -200, lookY: 0, hy: 0 }, { d: 200, p1x: a - 8, p1y: 9.8, p1r: -360, e: "in", pawO: 0 }]
            .concat(go(0, a, "run"), [{ d: 120, hy: 0, hr: -10 }, { d: 200, hr: 20, hy: -1.5, p1x: a - 6, p1y: 1, p1r: -540 }, { d: 200, p1x: (a + b) / 2, p1y: 0, p1r: -700, e: "lin" },
                { d: 200, p1x: b - 8, p1y: 9.8, p1r: -720, e: "in", hr: 0 }], go(a, b, "run"), pounce(b - 6), [{ d: 200, p1y: 12, eyes: "happy", h: 700 }, { d: 120, hy: -1, mouth: 0.3 }]);
    } },
    { n: "naps in a box at the far end", s: r => {
        const x = -r + 6;
        return [put("p1", "box", x + 15, 12.5), { d: 280, p1o: 1, eyes: "open", look: -1, h: 300 }].concat(go(0, x + 20),
            [{ d: 200, bx: x + 8, by: -2, stride: 40 }, { d: 200, bx: x, by: 1.5, stand: 0, stride: 0, sy: 0.82, sx: 0.9, hy: -0.8, tailUp: 0, eyes: "half", h: 400 }, { d: 0, eyes: "shut" },
                put("p2", "z", x + 2, 8, 0.6), { d: 280, p2o: 1, p2x: x, p2y: 6 }, { d: 280, p2x: x - 2, p2y: 4.5, p2s: 0.8, h: 200 }, gone("p2", x - 4, 3), { d: 280, sy: 0.86, h: 1500 }, { d: 280, sy: 0.82, h: 1500 },
                { d: 120, eyes: "open", h: 300 }, { d: 200, sy: 1, sx: 1, stand: 1, by: -1.5 }, { d: 280, p1o: 0 }]);
    } },
    { n: "fetches the bean", s: r => {
        const x = of(r, 0.8);
        return [put("p1", "bean", 3, 14.6, 1, 90), { d: 200, p1o: 1, eyes: "open", look: -1, lookY: 1, hy: -2, h: 300 }, { d: 0, paw: 70, pawX: 0.6, pawY: 4, reach: 1.6 }, { d: 120, pawO: 1, paw: 95 },
            { d: 200, paw: 70, pawO: 0, p1x: x * 0.4, p1y: 3, p1r: -200, lookY: 0, hy: 0, e: "lin" }, { d: 280, p1x: x * 0.75, p1y: 3, p1r: -400, e: "lin" }, { d: 280, p1x: x - 4, p1y: 9.6, p1r: -450, e: "in" }]
            .concat(go(0, x, "trot"), [{ d: 200, hy: 0.5, p1x: x + 3.5, p1y: 11, p1r: 0 }], go(x, 0, "trot", "p1"),
                [{ d: 200, face: 1, stand: 0, by: 0, hy: 0, p1x: 3, p1y: 14.6, p1r: 90, look: 1, h: 1200 }, { d: 120, mouth: 0.5 }, { d: 200, mouth: 0, h: 400 }, { d: 280, p1o: 0 }]);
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
    { n: "rears up", s: [{ d: 200, eyes: "open", earL: 10, earR: -10, stand: 1, by: -1.5, tailUp: 1 }, { d: 280, rot: 26, hr: -18, e: "over" }, { d: 0, paw: 85, reach: 6, pawX: -2, pawY: 3, pawO: 1 }]
        .concat(R(2, [{ d: 200, paw: 100 }, { d: 200, paw: 80 }]), [{ d: 0, pawO: 0 }, { d: 280, rot: 0, hr: 0 }, { d: 200, stand: 0, by: 0, tailUp: 0, earL: 0, earR: 0, eyes: "happy", h: 400 }]) },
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
            { d: 200, by: -3, bx: x - 5, rot: 25, sx: 1.1, sy: 1, crouch: 0, hx: 0, stride: 30, e: "out" },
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
    { n: "paints", s: [{ d: 200, eyes: "open", lookY: 1, hy: -1.5 }, { d: 0, paw: 70, pawX: 0.6, pawY: 3, reach: 1.6, pawO: 1 }].concat(
        R(3, [{ d: 120, paw: 40 }, { d: 120, paw: 80 }]), [put("p1", "paint", 4.2, 15.4, 0.8), { d: 200, p1o: 1, paw: 70, eyes: "happy", h: 400 }, { d: 0, pawO: 0 },
            { d: 280, lookY: 0, hy: 0, hr: -6, h: 500 }, gone("p1", 4.2, 15.4, 280), { d: 200, hr: 0 }]) },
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
    // it sits up, then one front leg goes up and open in front of its face, the pad turned to you (pads), and holds
    { n: "high five", s: [{ d: 450, sit: 1, eyes: "open", hy: -0.8 }, { d: 0, paw: 120, reach: 6, pawX: 1, pawY: 2 }, { d: 160, pawO: 1, paw: 135 },
        { d: 200, paw: 148, reach: 6.6, pawX: -2.9, pawY: -0.6, pads: 1, hx: 2, hy: -1.8, hr: 6, eyes: "happy", e: "over", h: 450 }, put("p1", "sparkle", -2.4, 3.6, 0.3),
        { d: 120, p1o: 1, p1s: 0.8, p1r: 45 }, { d: 200, p1o: 0, p1s: 1.1, p1r: 90 }, { d: 200, paw: 120, reach: 6, pawX: 1, pawY: 2, pads: 0, hx: 0, hr: 0, hy: -0.8 }, { d: 0, pawO: 0, h: 200 }, { d: 450, sit: 0, hy: 0 }] },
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
    // an eye: an almond, its outer corner higher; m mirrors it
    const lid = (x, m, k) => `M${x - 1.25 * m} ${y + 0.15 * k}Q${x - 1.1 * m} ${y - 1.15 * k} ${x} ${y - 1.12 * k}Q${x + 0.95 * m} ${y - 1.05 * k} ${x + 1.2 * m} ${y + 0.3 * k}Q${x + 0.7 * m} ${y + 1.05 * k} ${x - 0.15 * m} ${y + 0.98 * k}Q${x - 0.95 * m} ${y + 0.85 * k} ${x - 1.25 * m} ${y + 0.15 * k}Z`;
    const both = k => lid(L, 1, k) + lid(Rx, -1, k);
    const shines = (o, r) => ell(L - o + dx, y - 0.45 + dy, r, r) + ell(Rx - o + dx, y - 0.45 + dy, r, r);
    switch (state) {
    case "shut": out.line = shutL + shutR; break;
    case "happy": out.line = "M3.4 7.1Q4.3 6 5.2 7.1M7.2 7.1Q8.1 6 9 7.1"; break;
    case "open": out.iris = both(1); out.pupil = dots(0.5, 0.85); out.shine = shines(0.3, 0.27); break;
    case "wide": out.iris = both(1.2); out.pupil = dots(0.8, 1); out.shine = shines(0.35, 0.35); break;
    case "half":
        out.line = "M3 6.6Q4.2 6 5.4 6.5M7 6.5Q8.2 6 9.4 6.6";
        out.iris = "M3 6.6Q4.2 6 5.4 6.5Q4.9 7.6 4.2 7.5Q3.3 7.4 3 6.6ZM9.4 6.6Q8.2 6 7 6.5Q7.5 7.6 8.2 7.5Q9.1 7.4 9.4 6.6Z";
        out.pupil = ell(L + dx, 6.85, 0.4, 0.5) + ell(Rx + dx, 6.85, 0.4, 0.5);
        break;
    case "squint": out.line = "M3.4 5.9L5 6.6L3.4 7.3M9 5.9L7.4 6.6L9 7.3"; break;
    case "dizzy": out.line = "M3.6 5.9L5 7.3M5 5.9L3.6 7.3M7.4 5.9L8.8 7.3M8.8 5.9L7.4 7.3"; break;
    case "winkL": out.line = shutL; out.iris = lid(Rx, -1, 1); out.pupil = ell(Rx + dx, y + dy, 0.5, 0.85); break;
    case "winkR": out.line = shutR; out.iris = lid(L, 1, 1); out.pupil = ell(L + dx, y + dy, 0.5, 0.85); break;
    case "slit": out.iris = both(1); out.pupil = ell(L + dx * 0.5, y, 0.22, 0.85) + ell(Rx + dx * 0.5, y, 0.22, 0.85); break;
    }
    return out;
}

// ---- the body: the rig's numbers in, SVG paths out ----
// Everything hangs on six columns through the trunk, from the chest (0) to the rump (5), each a point on the back and
// one on the belly. Three poses are drawn (lying, standing, sitting) with the floor at y 16; the rest is blends of
// them. bow leans the blend: 1 the chest is down and the rump up (a stretch), -1 the other way (getting up).
const lieT = [[7.6, 10.6], [11.6, 8.5], [15, 7.6], [18.8, 7.1], [22.6, 7.6], [26.2, 10.4]], lieB = [[7, 13], [8.4, 15.5], [13.4, 15.9], [18, 15.9], [22.6, 15.9], [26.8, 14.2]];
const upT = [[8.4, 7.2], [11.6, 5.4], [15, 6.1], [18.6, 6.1], [22.2, 5.4], [25.4, 7.4]], upB = [[7.9, 9.4], [10.4, 12], [14.2, 11.9], [18, 10.9], [21.2, 10.3], [24.5, 10.2]];
// and two more ways of lying, blended into the lying one: curled into a round mound, and flat on its side
const curlT = [[9.8, 12.6], [11.8, 8.6], [15.2, 6.4], [19, 6.2], [22.6, 7.8], [25, 11.6]], curlB = [[9.4, 14.8], [10.8, 15.9], [14.4, 15.95], [18.4, 15.95], [22, 15.95], [25.2, 14.8]];
const sideT = [[7, 12.4], [11, 10.8], [15, 10.3], [19, 10.1], [23, 10.3], [27, 12.2]], sideB = [[6.6, 14.6], [8.4, 15.9], [13.4, 15.95], [18, 15.95], [22.6, 15.95], [27.4, 15]];
const sitT = [[8.6, 8.9], [12.2, 7.7], [15.7, 8.4], [18.9, 10.1], [21.8, 12.4], [23.2, 14.5]], sitB = [[8.1, 10.6], [8.7, 13], [10.8, 14.6], [13.8, 15.6], [17.6, 15.95], [22.6, 15.95]];
const mixP = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const unit = x => Math.max(0, Math.min(1, x));
const n2 = x => Math.round(x * 100) / 100;
// a puddle (a puddle skin's, CafeCat): an uneven edge round (cx, cy), radii rx ry, smooth through the midpoints
const PUDDLE = [[1, 0.1], [0.82, 0.7], [0.4, 0.95], [-0.05, 0.8], [-0.5, 1.05], [-0.92, 0.55], [-1.05, -0.05], [-0.72, -0.72], [-0.2, -0.9], [0.18, -1.1], [0.66, -0.8]];
function puddleD(cx, cy, rx, ry) {
    const p = PUDDLE.map(([x, y]) => [cx + x * rx, cy + y * ry]), m = (a, b) => `${n2((a[0] + b[0]) / 2)} ${n2((a[1] + b[1]) / 2)}`;
    return `M${m(p[p.length - 1], p[0])}` + p.map((q, i) => `Q${n2(q[0])} ${n2(q[1])} ${m(q, p[(i + 1) % p.length])}`).join("") + "Z";
}

// ---- the body plan: what kind of animal the drawing is (Skins.js plans, a look's lk.plan). Every number here is the
// house cat as drawn above, so a look without a plan draws exactly as it always has. CatGeometry.kt's Plan mirrors it.
// size: the whole animal about its feet; body.depth: chest to belly, standing; legs: len (bones and the standing
// lift), thick (bone radii), paw (paw size); head: k (its scale), muzzle (snout pulled forward, 0 a cat's .. 1 long),
// slant (a fox's narrow, tilted eyes), nose cat | dog, whiskers (how much they show); ear.scale; tail: len (bone x), fluff (a brush: fuller, with locks),
// carry (the tail's up table: cat, low), and a fan's tails: spread (degrees apart), vary (how unlike each other they
// lie), lag (each sways a beat behind the one before as it walks).
// body.hump: a bear's shoulder hump, back: the rump held higher than the withers (a rabbit's); legs.foot: paw (a cat's,
// on its toes), plant (a bear's: heel and sole flat on the floor) or hare (a rabbit's long hind foot); head.eyeK: eye size,
// head.eye: cat (a slit pupil) or round, head.drop: the head carried lower, on a shorter neck (a rabbit's, a hedgehog's); gait: walk (the cat's), amble (a bear's: each side's pair close together, low
// steps, a roll) or hop (front pair then hind pair together, the body bounding); coat.spines: a hedgehog's spine coat;
// tail.brush: its tuft drawn out to a point (a griffin's, a kirin's), not a ball; tail.tuft: a lion's tassel at the end, taper: an otter's thick pointed tail, fin: an axolotl's membrane, links: a robot's jointed metal links (tailD);
// tail.carry hook: a big cat's, low with the end turned up; tail.sweep: a varied fan turned back by so many degrees
// legs.foot hoof (a horse's) or talon (a bird's: three clawed toes forward, one back) or dig (a badger's long front claws); head.nose beak, horse, snout (a dragon's)
// body.rear: sitting, the chest held up that much higher (a rabbit sat up tall); legs.foot flipper: a seal's, a paddle
// forward along the floor, its hind legs none (tail.flipper: its hind flippers, a fan at the tail's end)
// tail.carry plume: a squirrel's, up over the back however it lies or sits; head.eyeX, eyeY: the eyes set further back and up (a capybara's)
// body.shape: a build's own trunk (shapes), in place of the cat's; head.pouch: cheek pouches, the skull's outline swollen at the jaw (pouchD);
// head.whiskerLen: shorter whiskers (whiskersD); head.skull: its own head (skulls), in place of the cat's round one;
// head.eyeGap: the eyes set that much further apart, out to the sides; head.eyes 1: a head in profile, its near eye only (planEyes); legs.fore: the front legs' own foot, if not legs.foot (a griffin's talons)
// tail.lieRoot: lying, a long tail's root bones as long as the cat's, so it rounds off the back of the haunch to the floor; its
// extra length goes into the bones along the floor (a cheetah's)
// tail.point: a brush (tail.brush) drawn out to a longer, finer point from nearer its root, a flame, not a paddle (a sky griffin's, a kirin's)
// body.upright: sitting, it sits up straight on its haunches (uprightShape: a badger's), its short legs lifting nothing
// head.low: sitting, the head carried that much lower (less, higher): a badger's on top of its shoulders, no neck to speak of
// legs.fold: sitting, it beds down on its folded legs instead (a deer's): its body low on them, chest up, its front legs
// folded under its chest and its head held up on its neck (foldShape; on the cat's trunk only, a build's own has its own sit)
const CAT = { size: 1, body: { depth: 1, hump: 0, back: 0, rear: 0, shape: "", upright: 0 }, legs: { len: 1, thick: 1, paw: 1, foot: "paw", fore: "", fold: 0 }, head: { k: 0.8, muzzle: 0, slant: 0, nose: "cat", whiskers: 1, eyeK: 1, eye: "cat", drop: 0, eyeX: 0, eyeY: 0, pouch: 0, whiskerLen: 1, skull: "", eyeGap: 0, eyes: 2, low: 0 },
    ear: { scale: 1 }, tail: { len: 1, fluff: 0, carry: "cat", spread: 11, vary: 0, lag: 0, tuft: 0, taper: 0, fin: 0, sweep: 0, flipper: 0, brush: 0, lieRoot: 0, point: 0 }, gait: "walk", coat: { spines: 0 } };
const plans = {};
// a look's plan (only what differs from the cat) filled in from CAT; the same few plans are asked for every frame
const filled = new Set();
function planOf(o) {
    if (!o || o === CAT || filled.has(o))
        return o || CAT;
    const key = JSON.stringify(o);
    if (key === "{}")
        return CAT;
    if (plans[key])
        return plans[key];
    const p = {};
    for (const k in CAT)
        p[k] = typeof CAT[k] === "object" ? Object.assign({}, CAT[k], o[k]) : o[k] ?? CAT[k];
    filled.add(p);
    return plans[key] = p;
}
// how much higher longer legs hold the body (6.6: shoulder or hip to the floor, standing)
const legLift = P => (P.legs.len - 1) * 6.6;

const humpAt = [0.35, 1, 0.75, 0.25, 0, 0], backAt = [0, 0.15, 0.45, 0.8, 1, 0.8];
// a build's own trunk (a plan's body.shape): its columns lying, standing and sitting, as the cat's above (the floor at
// y 16), and where its head sits in each (headAt). Its legs are hidden in it, only the feet show (CatLeg). Curled
// and flopped it blends into the cat's, as the cat does. Every build with its own trunk has no neck (neckOf), no
// shade crescent behind the cheek, and its belly shade and back light soft and gone sitting up (CafeCat); chest: where it holds its front
// paws up, sitting (legJ); shins: its legs show from the elbow and knee down, below it (CatLeg), and a plan's body.rear
// then only stands its front legs up sitting; crest: its neck's top line bowed up that much (trunkD); shoulder, hip:
// where its legs hang from standing, if not the cat's (a tall build's higher, so its legs reach the floor straight); hoofed: standing, the wrist and hock over the hoof, and lying and
// sitting, the front legs folded under the chest; elbow: where its elbow is sitting, in against its side; legs: how many legs it stands on (legShows), if not four. CatGeometry.kt's shapes mirror these
const catShape = { lieT, lieB, upT, upB, sitT, sitB };
// legs.fold's sit: lying, the chest a little up and set back under a neck rising forward, the back level to the rump
const foldShape = { lieT, lieB, upT, upB, sitT: [[9.2, 9.4], [13, 7.4], [16.2, 7.4], [19.4, 7.2], [22.8, 7.1], [26.4, 10.4]], sitB: [[8.6, 11.8], [9, 13.6], [12.2, 15.9], [18, 15.95], [22.6, 15.95], [26.8, 14.2]] };
const shapes = {
    // a capybara: a deep barrel, the back level and the belly straight, no waist; its short legs show below it (shins)
    barrel: { lieT: [[8, 9.6], [11.4, 8.3], [15.2, 7.8], [19.2, 7.6], [23, 7.8], [26.2, 10.6]], lieB: [[7.6, 14.8], [10, 15.9], [14.4, 15.95], [18.6, 15.95], [22.6, 15.95], [25.4, 15.4]],
        upT: [[8.2, 6.6], [11.6, 4.7], [15.4, 4.8], [19.4, 4.8], [23.2, 4.7], [26.2, 7.4]], upB: [[8, 12], [10.6, 12.3], [14.4, 12.4], [18.6, 12.4], [22.6, 12.5], [25.8, 12.6]],
        sitT: [[9.6, 5.4], [12.6, 3.6], [16.2, 5], [19.6, 7.8], [22.6, 10.6], [23.8, 14.2]], sitB: [[9.4, 11.6], [10.4, 12.4], [12.6, 13.6], [15.6, 15.4], [19.6, 15.95], [23, 15.95]],
        head: [[1.6, 5.2], [1.4, 2], [2.6, 1]], shins: true },
    // a squirrel: a short trunk arched up over a big round haunch, the haunch down to its long hind feet; sat up, its
    // front paws at its chest
    hunch: { lieT: [[8.4, 9.2], [11.6, 7], [15.4, 6.8], [19.4, 6.8], [23.2, 7.4], [26, 10.4]], lieB: [[7.8, 14.6], [10, 15.9], [14.4, 15.95], [18.8, 15.95], [22.8, 15.95], [25.6, 15.2]],
        upT: [[9.4, 7], [12, 5.6], [15.4, 4.4], [19, 3.4], [22.4, 3.8], [25, 8.4]], upB: [[9.2, 11.4], [11.4, 11.8], [14.6, 11.8], [17.4, 12.2], [19.8, 15.4], [24.6, 14.2]],
        sitT: [[12.4, 4.4], [15.6, 3.2], [19.2, 4.8], [22.2, 7.6], [24.2, 10.4], [24.8, 12.8]], sitB: [[11.6, 9], [11, 11.4], [12.4, 14.2], [15.6, 15.95], [19.6, 15.95], [22.8, 15.95]],
        head: [[1.6, 4.8], [2.2, 1.6], [5.6, 0]], chest: [11.4, 10.8], shins: true },
    // a harbour seal: a thick torpedo, widest at the chest and drawn in evenly to the hind flippers; up, its chest and
    // head held high on its fore flipper, no leg showing
    torpedo: { lieT: [[8, 8.7], [12.8, 8.45], [15, 8.65], [19, 9.6], [22.8, 10.8], [26.4, 12.8]], lieB: [[7.8, 14.6], [9.6, 15.9], [14, 15.95], [18.6, 15.95], [22.8, 15.95], [26.4, 15.5]],
        upT: [[8.2, 6], [11.2, 5], [15, 6.4], [19, 8.4], [22.8, 10], [26.4, 12.2]], upB: [[8.6, 12.6], [8.6, 14], [12.4, 15.3], [17, 15.95], [22, 15.95], [26.2, 15.6]],
        sitT: [[8.6, 4.2], [11.6, 3.4], [15.2, 5.4], [19, 8.2], [22.8, 10.2], [26.4, 12.4]], sitB: [[8.8, 11.6], [8.8, 13.4], [12.4, 15.4], [17, 15.95], [22, 15.95], [26.2, 15.6]],
        head: [[3.2, 6], [3.1, 1.3], [3.6, -0.6]] },
    // a sea otter on land: long and low, the back arched up to its peak over the hips, the chest and head carried low in
    // front, the belly near the floor; sat up on its haunches, its front paws at its chest
    arch: { lieT: [[7.8, 8.4], [11.6, 7.8], [15.4, 7.4], [19.4, 7.3], [23.2, 7.9], [26, 11]], lieB: [[7.6, 14.8], [10, 15.9], [14.4, 15.95], [18.6, 15.95], [22.8, 15.95], [25.8, 15.2]],
        upT: [[7.6, 5.8], [11.4, 5.2], [15.2, 4.6], [19, 4.5], [22.8, 5.6], [25.8, 9.4]], upB: [[8, 12.8], [11, 13.2], [15, 13.4], [19, 13.4], [22.6, 13.9], [25.6, 12.6]],
        sitT: [[14, 5.4], [16.2, 4.6], [20, 6.6], [23, 10.2], [23.8, 13.2], [23, 13.8]], sitB: [[12.6, 9], [10, 8.4], [8.8, 12.4], [14.6, 15.95], [18.4, 15.95], [21.6, 15.95]],
        head: [[1.8, 5.6], [2, 3.6], [10, -2.6]], chest: [12.6, 10.2], elbow: [14.4, 12.2], shins: true },
    // a hamster: one egg from the head to the rump, highest over its middle, only its feet under the belly; sitting
    // up, a pear; lying, a low loaf, its rump rounded down to the floor
    egg: { lieT: [[7.6, 7.6], [11.6, 5.4], [15.6, 4.9], [19.8, 5], [23.8, 6.4], [26.3, 10.4]], lieB: [[7, 14.6], [9.6, 15.9], [14, 15.95], [18.4, 15.95], [22.2, 15.95], [25, 15.3]],
        upT: [[7.8, 5.2], [11.6, 3.5], [15.6, 2.2], [20, 2.6], [24, 5], [26.4, 9.2]], upB: [[7, 13.6], [10, 14.7], [14.4, 15.1], [18.8, 15.1], [22.6, 14.6], [25.4, 12.8]],
        sitT: [[13.4, 3.4], [18, 3.4], [22, 6.2], [24.2, 10], [24.4, 13.8], [23.2, 15.7]], sitB: [[10.8, 9.6], [8.4, 10], [7.2, 13.2], [10.2, 15.95], [16.6, 15.95], [21.6, 15.95]],
        head: [[1, 2.7], [1.2, 2.2], [7.4, -1.6]], chest: [9.6, 11.2] },
    // a horse (a unicorn's, a kirin's): a deep body high on long straight legs, the back level from the withers to the
    // croup, the breast out in front; its neck rises arched (crest: how far its top line bows up) from the withers to a
    // head held high. Lying, it rests on its folded legs with its head up; sitting, its rump down, its front legs folded
    // under its chest and its neck up (not a dog's sit). All four legs show (CatLeg: a hoofed build's far hind leg too)
    steed: { lieT: [[10.2, 9.4], [12.8, 8.2], [16.2, 8.6], [20, 8.6], [23.6, 8.2], [26.4, 10.6]], lieB: [[9.4, 12.8], [9.8, 13.6], [13.6, 15.95], [18.4, 15.95], [22.6, 15.95], [26, 15.2]],
        upT: [[10.8, 5.8], [13.4, 4.8], [17, 5.4], [20.6, 5.3], [23.8, 4.9], [26.6, 7]], upB: [[9.8, 8.6], [10, 9.2], [13.6, 10.6], [18, 10.8], [22.2, 10.2], [26, 9.6]],
        sitT: [[10.6, 8.4], [12.8, 7.2], [16.4, 7.8], [19.8, 8.6], [23, 9.6], [25.6, 12]], sitB: [[9.6, 11.6], [10, 12.4], [13.4, 14.6], [17, 15.95], [21, 15.95], [24.6, 15.95]],
        head: [[-0.6, 2.4], [-0.4, -1.6], [-0.8, -0.2]], shoulder: [11.2, 6], hip: [22.6, 6], shins: true, hoofed: true, crest: 1.2 },
    // a firebird (a phoenix's): a pheasant's body held upright on two legs (legs 2: only the hind pair, both of them, its
    // front pair none), the breast high and forward under a head on a short neck, the back sloping down to the tail.
    // Lying, it broods low on the ground, its neck drawn in; sitting, it roosts on its folded legs, its head up, only
    // its toes showing under its belly (legJ)
    fowl: { lieT: [[14.6, 9], [16.6, 8], [19.6, 7.8], [22.6, 8.4], [25.4, 9.4], [27.8, 10.8]], lieB: [[14.2, 12.4], [15, 14.6], [17.6, 15.9], [21.2, 15.95], [24.8, 15.6], [27.6, 13.2]],
        upT: [[14.6, 5.6], [17, 4.2], [19.8, 4.6], [22.6, 5.6], [25.4, 7], [27.6, 8.6]], upB: [[14.2, 8.4], [15.2, 10.6], [18, 12], [21.4, 12.4], [24.6, 11.4], [27.4, 9.8]],
        sitT: [[14.6, 5.8], [17, 4.8], [19.8, 5.4], [22.6, 6.8], [25.4, 8.6], [27.6, 10.6]], sitB: [[14.2, 9.4], [15.2, 12], [17.8, 14.6], [21.2, 15.6], [24.6, 15], [27.4, 12.2]],
        head: [[10.4, 2.6], [9.4, -1.6], [9.6, -1]], hip: [21.4, 8.6], shins: true, legs: 2, crest: -0.7 },
    // a koi: a fish's long deep-bellied body drawn in to a narrow root for its tail fin, no legs (legs 0). Standing it
    // hovers clear of the floor, swimming; lying, it rests on the bottom; sitting, it rises a little nose up (4.5°: the head, which doesn't turn, still meets the back)
    koi: { lieT: [[11.6, 8.9], [13.8, 7.7], [17.2, 7.5], [20.8, 8.5], [24.2, 10.1], [27.2, 11.3]], lieB: [[11.4, 15.1], [13.8, 15.9], [17.2, 15.9], [20.8, 14.9], [24.2, 13.5], [27.2, 12.7]],
        upT: [[11.6, 6], [13.8, 4.8], [17.2, 4.6], [20.8, 5.6], [24.2, 7.2], [27.2, 8.4]], upB: [[11.4, 12.2], [13.8, 13], [17.2, 13], [20.8, 12], [24.2, 10.6], [27.2, 9.8]],
        sitT: [[11.9, 6.8], [14.2, 5.8], [17.6, 5.9], [21.1, 7.2], [24.4, 9], [27.3, 10.4]], sitB: [[11.3, 13], [13.6, 14], [17, 14.2], [20.6, 13.5], [24.1, 12.4], [27.2, 11.8]],
        head: [[2.7, 5.1], [2.7, 2.2], [2.9, 2.6]], legs: 0 },
    // a ball (an arcade chomper's): one small round trunk wholly behind its head, the head the ball itself; no legs, it
    // rests on the floor lying, standing and sitting alike and glides along
    ball: { lieT: [[7.4, 11], [8.2, 8.4], [10, 7.2], [12, 7.2], [13.8, 8.4], [14.6, 11]], lieB: [[7.4, 11.4], [8, 13.8], [9.6, 15], [12.4, 15], [14, 13.8], [14.6, 11.4]],
        upT: [[7.4, 11], [8.2, 8.4], [10, 7.2], [12, 7.2], [13.8, 8.4], [14.6, 11]], upB: [[7.4, 11.4], [8, 13.8], [9.6, 15], [12.4, 15], [14, 13.8], [14.6, 11.4]],
        sitT: [[7.4, 11], [8.2, 8.4], [10, 7.2], [12, 7.2], [13.8, 8.4], [14.6, 11]], sitB: [[7.4, 11.4], [8, 13.8], [9.6, 15], [12.4, 15], [14, 13.8], [14.6, 11.4]],
        head: [[3, 2.2], [3, 2.2], [3, 2.2]], legs: 0, shadow: [10.2, 7] },
    // a bean (a crewmate's): one upright rounded trunk under a domed head, the two together one bean; it stands on two
    // stubby legs under its middle (legs 2), and lying or sitting it sinks down onto them
    bean: { lieT: [[15, 11.8], [16, 8.8], [18.6, 7.4], [22.4, 7.4], [25, 8.8], [26, 11.8]], lieB: [[15, 12.4], [15.4, 15.2], [17.4, 15.95], [23.6, 15.95], [25.6, 15.2], [26, 12.4]],
        upT: [[15, 8.6], [16, 5.6], [18.6, 4.2], [22.4, 4.2], [25, 5.6], [26, 8.6]], upB: [[15, 9.2], [15.4, 12], [17.4, 13.6], [23.6, 13.6], [25.6, 12], [26, 9.2]],
        sitT: [[15, 10.2], [16, 7.2], [18.6, 5.8], [22.4, 5.8], [25, 7.2], [26, 10.2]], sitB: [[15, 10.8], [15.4, 13.6], [17.4, 15.2], [23.6, 15.2], [25.6, 13.6], [26, 10.8]],
        head: [[14.4, 1.7], [14.4, -0.8], [14.4, 0.8]], hip: [20.6, 11.6], shins: true, legs: 2, shadow: [20.4, 6.4] },
    // a wyrm: a long low serpent's body, humped up off the floor between its short legs (shins) and drawn in to the
    // rump, as thick there as its tail's root (CafeCat hides the join), its head carried forward on a neck that runs on
    // into the back in one line. Lying, stretched out flat along the floor, its legs tucked under it (tuck); sitting,
    // its front half reared up, the rest along the floor. Walking (wave), the hump runs back along it and on down the
    // tail; fore: where its front feet stand, under the chest, never out ahead of it
    serpent: { lieT: [[8, 11.6], [11, 11.8], [14.4, 11.6], [18.6, 11.4], [22.8, 12], [26.4, 12.4]], lieB: [[7.8, 15.2], [10, 15.9], [14.4, 15.95], [18.6, 15.95], [22.8, 15.95], [26.4, 15.95]],
        upT: [[8, 9.2], [11, 9.8], [14.4, 10.2], [18.6, 8.4], [22.8, 10.6], [26.4, 12.2]], upB: [[8.4, 13.4], [10, 14], [14.4, 13.6], [18.6, 12.4], [22.8, 13.8], [26.4, 15.8]],
        sitT: [[12.6, 3.4], [14, 6.8], [15.8, 10.2], [18.8, 11.8], [21.6, 12.2], [23.6, 12.4]], sitB: [[8.8, 4.6], [10, 9.4], [11.6, 13.6], [14.6, 15.95], [19, 15.95], [23.6, 15.95]],
        head: [[-0.6, 7.4], [-0.6, 2.8], [3.4, -2.4]], shoulder: [14.2, 12.2], hip: [23, 12.4], shins: true, tuck: true, wave: 1.2, fore: 14, crest: 0.6 }
};
// which of its legs a plan's build shows (shapes legs: 2, the hind pair only; 0, none)
const folds = P => !shapes[P.body.shape] && P.legs.fold > 0;
// body.upright's sit: the rump on the floor, the back steep up to high shoulders, the chest up over straight front legs
// (its own heights: short legs lift nothing sitting); where its shoulder is, sitting, and its front legs (fore)
const uprightShape = { lieT, lieB, upT, upB, sitT: [[10.4, 5.4], [13.2, 3.6], [16.2, 4.6], [18.6, 7.4], [20.2, 11], [20.8, 14.6]], sitB: [[9.4, 8.2], [10, 10.2], [12, 12.2], [14.4, 14.4], [17.6, 15.95], [21, 15.95]], shoulder: [12.4, 7.6],
    fore: [[12, 11.2], [11.7, 14], [11.5, 15.25]] }; // its front legs' elbow, wrist and paw, sitting: straight down in front of it, the far one set forward to show
const uprights = P => !shapes[P.body.shape] && !folds(P) && P.body.upright > 0;
const legShows = (P, i) => { const S = shapes[P.body.shape]; return !S || S.legs === undefined || S.legs === 2 && i % 2 === 1; };

// a plan's own head (head.skull), drawn as the cat's is (snoutD carries its lower front forward into the muzzle): d, its
// outline; rim, its face's edge (faceRim); neck, where the trunk's outline meets it (neckOf); hat, how far a hat
// sits on it (eyesOn): forward and up, so its brim is over the snout and the eyes show under it; bare: no pale muzzle
// patch on it (a horse's face, a bird's beak). Ears, eyes, nose, marks
// and what it wears hang on it as on the cat's, the crown kept near the cat's (y 3) so a hat sits on it
const skulls = {
    // a capybara's: a long deep block, flat on top from the brow back into its back, its front square and blunt
    block: { d: "M-0.2 3.1C3 2.9 8 2.8 10.9 2.9C11.9 3 12.3 3.8 12.3 5L12.2 8.6C12.1 10.4 11.2 11.6 9.4 12C7.4 12.4 4.6 12.5 2.8 12.3C2 12.2 1.6 11.6 1.7 10.8L1.7 9.4C1.2 8.2 -1 7.6 -1 6.6L-1 4.2C-1 3.5 -0.7 3.1 -0.2 3.1Z",
        rim: "M1.7 10.8L1.7 9.4C1.2 8.2 -1 7.6 -1 6.6L-1 4.2C-1 3.5 -0.7 3.1 -0.2 3.1", neck: [[11.6, 3.4], [3.2, 12.3]], hat: [-1.8, -0.7] },
    // a squirrel's: a small wedge, the brow sloping down to a short blunt nose, the crown round behind
    wedge: { d: "M2.2 6.2C3.2 4.4 5 3.2 7.2 3.1C9.4 3 11 4.4 11.2 6.6C11.4 8.8 10.2 10.6 8.2 11.2C6.6 11.7 4.6 11.6 3.4 10.9C2.2 10.2 1.4 9.2 1.3 8.2C1.2 7.4 1.6 6.8 2.2 6.2Z",
        rim: "M3.4 10.9C2.2 10.2 1.4 9.2 1.3 8.2C1.2 7.4 1.6 6.8 2.2 6.2C3.2 4.4 5 3.2 7.2 3.1" },
    // a harbour seal's: a round dome with no ears, its back running on down into the neck; lying (lie, the same commands, skullAt),
    // its crown runs level back over the nape before it rounds down, so its back runs on off the head with no notch
    seal: { d: "M1.8 7C2 4.6 4.2 3 7 3C8.3 3 9.4 3.35 10.25 3.975C11.1 4.6 11.7 5.5 12 6.6C12.2 7.6 12.4 8.6 12.6 9.6C11.6 11.4 9.6 12.2 7.4 12.2C5.4 12.2 3.6 11.8 2.6 10.8C1.8 10 1.6 8.4 1.8 7Z",
        lie: "M1.8 7C2 4.6 4.2 3 7 3C9.4 3 10.6 3 11.4 3.15C12.8 3.45 13.8 4.6 14.1 6.2C14.4 7.6 13.4 9 12.6 9.6C11.6 11.4 9.6 12.2 7.4 12.2C5.4 12.2 3.6 11.8 2.6 10.8C1.8 10 1.6 8.4 1.8 7Z",
        rim: "M2.6 10.8C1.8 10 1.6 8.4 1.8 7C2 4.6 4.2 3 7 3", neck: [[10.2, 4.1], [4.6, 12.2]] },
    // a horse's, in profile: a long wedge angled down from the poll (its ears small on top of it) to a blunt muzzle (snoutD
    // draws it out), the jaw round under a deep cheek and a notch at the throat where the neck goes up behind it
    horse: { d: "M9.4 1.6C10.6 1.6 11.3 2.4 11.2 3.6C11.1 4.8 10.9 6 10.6 7.2L10.2 7.6C10.2 8.8 9.6 10.4 8.4 11.2C7.4 11.8 6.2 11.9 5.6 11.8C4.6 11.8 3.8 11.8 3.2 11.7C2.3 11.6 1.6 11 1.6 10.2L1.6 8.8C1.8 7.6 2.5 6.4 3.3 5.6C4.6 4.2 6.2 3 7.4 2.2C8 1.8 8.7 1.6 9.4 1.6Z",
        rim: "M10.2 7.6C10.2 8.8 9.6 10.4 8.4 11.2C7.4 11.8 6.2 11.9 5.6 11.8C4.6 11.8 3.8 11.8 3.2 11.7C2.3 11.6 1.6 11 1.6 10.2L1.6 8.8C1.8 7.6 2.5 6.4 3.3 5.6C4.6 4.2 6.2 3 7.4 2.2", neck: [[10.8, 3.2], [10.4, 7.6]], bare: true },
    // an eagle's (a griffin's): a round crown, and behind, its hackles, a ruff of pointed feathers laid back down the
    // nape that runs on into the neck and over the chest
    eagle: { d: "M2.6 3.9C3.9 2.6 5.3 2.4 6.7 2.4C8.4 2.4 9.8 2.9 10.8 3.9L12.6 4.6L11.5 5.4L13.4 6.4L12 7.1L13.6 8.4L12.1 8.9L13.2 10.4L11.6 10.6L12.2 12.2L10.4 11.8L10.2 12.9L8.6 12C7.4 12.5 6.4 12.4 5.3 12.35C3.8 12.3 2.6 11.6 2.1 10.6C1.3 9.7 1 8.6 1.1 7.4C1.2 5.9 1.8 4.6 2.6 3.9Z",
        rim: "M8.6 12C7.4 12.5 6.4 12.4 5.3 12.35C3.8 12.3 2.6 11.6 2.1 10.6C1.3 9.7 1 8.6 1.1 7.4C1.2 5.9 1.8 4.6 2.6 3.9C3.9 2.6 5.3 2.4 6.7 2.4C8.4 2.4 9.8 2.9 10.8 3.9L12.6 4.6L11.5 5.4L13.4 6.4L12 7.1L13.6 8.4L12.1 8.9L13.2 10.4L11.6 10.6L12.2 12.2L10.4 11.8L10.2 12.9L8.6 12", neck: [[10.8, 4.4], [8.6, 12.4]], bare: true },
    // a bird's (a firebird's): a small round head, the eagle's without its hackles, on a slim neck
    bird: { d: "M2.6 3.9C3.9 2.6 5.3 2.4 6.7 2.4C8.4 2.4 9.8 2.9 10.8 3.9C11.8 5 12.2 6.6 12 8.2C11.8 9.8 10.8 11.4 9.2 12C7.8 12.5 6.4 12.4 5.3 12.35C3.8 12.3 2.6 11.6 2.1 10.6C1.3 9.7 1 8.6 1.1 7.4C1.2 5.9 1.8 4.6 2.6 3.9Z",
        rim: "M9.2 12C7.8 12.5 6.4 12.4 5.3 12.35C3.8 12.3 2.6 11.6 2.1 10.6C1.3 9.7 1 8.6 1.1 7.4C1.2 5.9 1.8 4.6 2.6 3.9C3.9 2.6 5.3 2.4 6.7 2.4C8.4 2.4 9.8 2.9 10.8 3.9C11.3 4.4 11.6 4.9 11.8 5.5", neck: [[11.2, 5.2], [8.2, 12.3]], bare: true },
    // a badger's (a honey badger's), in profile: a long low wedge, the crown flat from the nape, the brow sloping straight
    // down to a long snout (snoutD draws it out), a shallow jaw; its one small ear on the back of the crown (Skins.js ears mustelid)
    mustelid: { d: "M12 5.2C11.6 4.2 10.6 3.7 9.2 3.6C7.6 3.5 6.2 3.8 5.2 4.4C4.2 5 3.2 6 2.4 7.1C1.8 7.9 1.5 8.5 1.6 9C1.7 9.6 2.3 9.9 3 10.1C4.4 10.6 6 11 7.6 11.1C9 11.2 10.3 10.9 11.1 10.2C11.9 9.4 12.3 8.2 12.3 7C12.3 6.3 12.2 5.7 12 5.2Z",
        rim: "M7.6 11.1C6 11 4.4 10.6 3 10.1C2.3 9.9 1.7 9.6 1.6 9C1.5 8.5 1.8 7.9 2.4 7.1C3.2 6 4.2 5 5.2 4.4C6.2 3.8 7.6 3.5 9.2 3.6", neck: [[11.6, 4.4], [10.2, 10.6]], hat: [1, 0.2] },
    // a koi's: no head piece of its own, the body runs on round its blunt snout (its neck: the top and the foot of
    // the snout, which the trunk's outline closes round), its face drawn on the front of the body
    koi: { d: "M0 0", rim: "M0 0", neck: [[3, 5.8], [2.6, 10.4]], bare: true },
    // a wyrm's, in profile: a dragon's flat skull, its brow low over the eye, two long thin horns swept straight back off the crown, a
    // deep snout (snoutD draws it out) over a lower jaw, the mouth's corner a notch between them; a halo sits over its crown (hat)
    wyrm: { d: "M2 8C3.6 7.2 5.6 6.2 7 5.6C7.6 5 8.4 4.8 9.4 4.8L10.2 4.6C11.6 3.4 13.2 2.6 15.4 2.2C13.6 3.2 12.4 4 11.4 4.8L11.8 5C13.2 4.6 14.8 4.4 16.6 4.6C15 5.2 13.6 5.8 12.4 6.2C12.6 7.6 12.4 9 11.8 10C10.8 11.4 9.4 12 7.6 12.2C5.4 12.4 3.2 12.2 2 11.6C1.4 11.2 1.4 10.6 1.8 10.2L2.6 9.9L1.5 9.5C1.2 9 1.4 8.4 2 8Z",
        rim: "M11.8 10C10.8 11.4 9.4 12 7.6 12.2C5.4 12.4 3.2 12.2 2 11.6C1.4 11.2 1.4 10.6 1.8 10.2L2.6 9.9L1.5 9.5C1.2 9 1.4 8.4 2 8C3.6 7.2 5.6 6.2 7 5.6C7.6 5 8.4 4.8 9.4 4.8L10.2 4.6C11.6 3.4 13.2 2.6 15.4 2.2C13.6 3.2 12.4 4 11.4 4.8L11.8 5C13.2 4.6 14.8 4.4 16.6 4.6C15 5.2 13.6 5.8 12.4 6.2", neck: [[12.4, 6.4], [10.4, 11.2]], hat: [1.9, 2.6], bare: true }
};
// where the trunk's outline meets the head, in the head's own points: the cat's neck, from the nape to the throat; a
// build with its own trunk has none, its back rises on from the crown between the ears and its belly from under the chin
function neckOf(P) {
    const H = skulls[P.head.skull];
    return H && H.neck || (shapes[P.body.shape] ? [[8.4, 2.9], [2.8, 11.8]] : [[10.2, 5.6], [6.2, 10.6]]);
}

// c: the trunk's columns and what the limbs need of them. sx, sy stretch it from the rump and the floor, as ever.
// P: the body plan (planOf); the trunk carries it to the legs, tail and head
function trunk(stand, sit, bow, arch, crouch, sx, sy, ring, side, P, phase, gait) {
    ring = ring || 0;
    side = side || 0;
    P = planOf(P);
    const S = shapes[P.body.shape], F = folds(P), V = uprights(P), B = S || (F ? foldShape : V ? uprightShape : catShape), E = S ? 0 : legLift(P), D = P.body.depth, U = P.body.hump, K = P.body.back, R = S || V ? 0 : P.body.rear;
    const Q = F || V ? 0 : sit; // bedded down, its legs lift nothing and its belly stays on the floor
    const lie = (l, c, s) => [l[0] + (c[0] - l[0]) * ring + (s[0] - l[0]) * side, l[1] + (c[1] - l[1]) * ring + (s[1] - l[1]) * side];
    const sf = unit(stand - bow), sh = unit(stand + bow), floor = 16 + 2.3 * stand; // floor: see CafeCat, by and stand
    const at = (l, u, s, w, lift) => {
        const p = mixP(l, u, w), x = p[0] + (s[0] - l[0]) * sit, y = p[1] + (s[1] - l[1]) * sit - lift;
        const ax = 27 - 6 * sit;
        return [ax + (x - ax) * sx, floor + (y - 16 + 2.4 * crouch * w) * sy];
    };
    const hump = [0, 0.35, 0.9, 1, 0.55, 0.1], t = [], b = [];
    for (let i = 0; i < 6; i++) {
        const w = sf + (sh - sf) * i / 5, e = E * Math.max(w, Q * (1 - i / 5) * (E < 0 ? 0.4 : 1)) + R * Q * (1 - i / 5); // long legs lift it standing, and its chest sitting (short ones lower the chest less)
        t.push(at(lie(B.lieT[i], curlT[i], sideT[i]), B.upT[i], B.sitT[i], w, 4 * arch * hump[i] + e));
        b.push(at(lie(B.lieB[i], curlB[i], sideB[i]), B.upB[i], B.sitB[i], w, 2.6 * arch * hump[i] * w + e));
        if (D !== 1) { // a slimmer chest: the belly comes up, standing (lying, it stays on the floor)
            const k = 1 + (D - 1) * Math.max(w, Q * (1 - i / 5));
            b[i] = mixP(t[i], b[i], k);
        }
        if (U) // a hump of muscle over the shoulders, there lying too
            t[i] = [t[i][0], t[i][1] - U * humpAt[i] * (0.55 + 0.45 * Math.max(w, sit))];
        if (K) { // the rump held high, standing: the back arched up to the top of the haunch and round over the tail
            const k = K * backAt[i] * w * (1 - sit);
            t[i] = [t[i][0], t[i][1] - k];
            b[i] = [b[i][0], b[i][1] - k * 0.6];
        }
    }
    if (S && S.wave && gait) { // walking, a hump runs back along a serpent's body (its ends stay), its belly never under the floor
        const g = gait * sf * (1 - sit), win = [0, 0.6, 1, 1, 0.7, 0];
        for (let i = 1; i < 5; i++) {
            const d = S.wave * g * win[i] * Math.sin(phase - 1.3 * i);
            t[i] = [t[i][0], t[i][1] - d];
            b[i] = [b[i][0], Math.min(b[i][1] - d, floor - 0.05)];
        }
    }
    const c = { t, b, sf, sh, sit, floor, ring, side,
        shoulder: at(lie([10.6, 11.4], [12, 12], [10.4, 12.6]), S && S.shoulder || [11.2, 8.6], F ? [11.8, 10.8] : V ? uprightShape.shoulder : [10.8, 10.4], sf, E * Math.max(sf, Q) + R * Q), hip: at(lie([22.3, 11.4], [21.6, 11.6], [22.6, 12.6]), S && S.hip || [22.6, 8.4], F ? [22.3, 11.4] : [19.2, 12.6], sh, arch + E * sh + (P.legs.foot === "hare" ? 0 : K * 0.75) * sh * (1 - sit)) }; // a rabbit's hip stays low in its round haunch
    if (E < 0) { // a low, deep body (an otter's) is held up whole off its feet, its belly never down through the floor
        let up = 0;
        for (let i = 1; i < 5; i++)
            up = Math.max(up, b[i][1] - (floor - 1.5 * (sf + (sh - sf) * i / 5) * (1 - sit)));
        for (const p of t.concat(b, [c.shoulder, c.hip]))
            p[1] -= up;
        c.held = up; // and its head with it (headAt)
    }
    if (S && S.wave && gait) { // and on down its tail (tailP)
        c.wave = phase;
        c.waveG = gait * sf * (1 - sit);
    }
    if (P !== CAT)
        c.P = P;
    return c;
}

// a smooth line through points (Catmull-Rom), closed or open
function through(p, closed) {
    const n = p.length, g = i => closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))];
    let d = `M${n2(p[0][0])} ${n2(p[0][1])}`;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
        const a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2);
        d += `C${n2(b[0] + (c[0] - a[0]) / 6)} ${n2(b[1] + (c[1] - a[1]) / 6)} ${n2(c[0] - (e[0] - b[0]) / 6)} ${n2(c[1] - (e[1] - b[1]) / 6)} ${n2(c[0])} ${n2(c[1])}`;
    }
    return closed ? d + "Z" : d;
}
// a point u (0..1) along such a line
// end: where the outline runs on past p's last point (the rump trunkD draws, and the point after it): the last stretch
// and what lies past it follow that outline, so a mark laid on the back keeps to it all the way down to the tail
function along(p, u, end) {
    const n = p.length - 1;
    if (end && u > 1)
        return along([p[n - 1], p[n], end[0], end[1]], (u - 1) * n / 3 + 1 / 3);
    const i = Math.max(0, Math.min(n - 1, Math.floor(u * n))), k = u * n - i;
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = end && i + 2 > n ? end[0] : p[Math.min(n, i + 2)];
    const f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * k + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * k * k + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * k * k * k);
    return k < 0 || k > 1 ? mixP(b, c, k) : [f(0), f(1)]; // off either end: straight on
}
// a limb: a line of joints with a thickness at each, round at both ends (fill it by winding: a folded one crosses itself)
function limb(p, r, edges) {
    const n = p.length, l = [], q = [];
    const dir = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], k = Math.hypot(x, y) || 1; return [x / k, y / k]; };
    for (let i = 0; i < n; i++) {
        const v = dir(p[Math.max(0, i - 1)], p[Math.min(n - 1, i + 1)]);
        l.push([p[i][0] + v[1] * r[i], p[i][1] - v[0] * r[i]]);
        q.unshift([p[i][0] - v[1] * r[i], p[i][1] + v[0] * r[i]]);
    }
    if (edges) { // only a sliver along its two sides, thin where it grows out of what is above and where the paw begins
        const out = l.map((a, i) => { const s = 0.38 * Math.sin(Math.PI * i / (n - 1)) / r[i]; return [a, q[n - 1 - i]].map((e, k) => mixP(p[i], e, 1 + s)); });
        return through(l.concat(out.map(o => o[0]).reverse()), true) + through(q.concat(out.map(o => o[1])), true);
    }
    const cap = (k, e) => `A${n2(r[k])} ${n2(r[k])} 0 0 1 ${n2(e[0])} ${n2(e[1])}`;
    return through(l) + cap(n - 1, q[0]) + through(q).replace(/^M[^C]*/, "") + cap(0, l[0]) + "Z";
}

// where a wyrm's tail runs on out of its rump (tailP): the fur over the trunk's end, inside both outlines, so no seam shows
function seamD(c) {
    const a = c.t[5], b = c.b[5];
    return ell(a[0] - 0.6, (a[1] + b[1]) / 2, 1.6, Math.max(0.1, (b[1] - a[1]) / 2 - 0.3));
}
// the trunk's outline runs on up the neck to the back of the skull (nape) and its jaw (throat)
function trunkD(c, nape, throat) {
    const S = c.P && shapes[c.P.body.shape], m = mixP(nape, c.t[1], 0.55);
    return through([nape, S && S.crest ? [m[0], m[1] - S.crest] : m].concat(c.t.slice(1), [[Math.max(c.t[5][0], c.b[5][0]) + 0.1, (c.t[5][1] + c.b[5][1]) / 2]], c.b.slice(1).reverse(), [throat]), true);
}
// a ghost's hem (a plan's body.hem, k): its coat hanging on under the belly in a row of rounded points, as a sheet's,
// never below the floor (lying, it gathers up under it); d: the hem from just inside the belly; edge: its wavy lower line
function hemD(c, k) {
    const n = 10, top = [], f = c.floor - 0.15, low = (p, h) => [p[0], Math.min(p[1] + h * k, f)];
    for (let i = 0; i <= n; i++)
        top.push(along(c.b, 0.08 + 0.86 * i / n));
    let edge = `M${n2(top[0][0])} ${n2(top[0][1])}`;
    for (let i = 0; i < n; i++) {
        const a = top[i], b = top[i + 1], m = low([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], 2.4), e = low(b, i === n - 1 ? 0 : 0.7);
        edge += `Q${n2(m[0])} ${n2(m[1])} ${n2(e[0])} ${n2(e[1])}`;
    }
    const back = top.slice().reverse().map(p => `L${n2(p[0])} ${n2(p[1] - 0.6)}`).join("");
    return { d: edge + back + "Z", edge };
}
// a band of the trunk between two depths (0 the back, 1 the belly) from u0 to u1, thin at both ends
function bandD(c, u0, u1, v0, v1) {
    const a = [], b = [];
    for (let i = 0; i <= 6; i++) {
        const u = u0 + (u1 - u0) * i / 6, s = Math.sin(Math.PI * i / 6), t = along(c.t, u), e = along(c.b, u);
        const lo = v0 < 0.5 ? v0 : v1 - (v1 - v0) * s, hi = v0 < 0.5 ? v0 + (v1 - v0) * s : v1;
        a.push(mixP(t, e, lo));
        b.unshift(mixP(t, e, hi));
    }
    return through(a.concat(b), true);
}

// where a joint sits between two others with bones of length a and b; bend picks the side
function knee(p, q, a, b, bend) {
    const x = q[0] - p[0], y = q[1] - p[1], d = Math.max(0.01, Math.min(Math.hypot(x, y), a + b - 0.01));
    const k = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - k * k)) * bend, m = Math.hypot(x, y) || 1;
    return [p[0] + (x * k - y * h) / m, p[1] + (y * k + x * h) / m];
}
// a cat's four-beat walk and its two-beat trot: when each leg's step starts (far front, far hind, near front, near hind)
const beats = { walk: [0.75, 0.5, 0.25, 0], trot: [0, 0.5, 0.5, 0] };
// a plan's gait: amble, a bear's, each side's hind foot then its front one close behind; hop, a rabbit's, the front feet
// down one after the other, then both long hind feet together landing ahead of them
const gaits = { amble: { beats: [0.62, 0.5, 0.12, 0], on: 0.66, up: [1.1, 1.3] }, hop: { beats: [0.5, 0.02, 0.4, 0], on: 0.45, up: [1.4, 2.4] } };
// where a foot is from its place under the body: x (forward is -) and how high. w: { phase, gait, gaitLen, stride, gallop, dir, amp }
// short legs take shorter, quicker steps (stepK: the bar a stride covers, against the cat's; CafeCat's phase)
const stepL = P => P ? Math.sqrt(Math.min(1, P.legs.len)) : 1;
const stepK = P => P.size * stepL(P);
function footfall(i, w, P) {
    let x = 0, y = 0;
    const g = P && gaits[P.gait];
    if (g && w.gait > 0.01) {
        const reach = 2 * w.gaitLen * stepL(P) * g.on, t = (((w.phase / (2 * Math.PI) + g.beats[i]) % 1) + 1) % 1, s = (t - g.on) / (1 - g.on);
        x = (t < g.on ? t / g.on - 0.5 : 0.5 - s * s * (3 - 2 * s)) * reach * w.gait;
        y = t < g.on ? 0 : g.up[i % 2] * Math.sin(Math.PI * s) * w.gait * Math.min(1, P.legs.len);
    } else if (w.gait > 0.01) {
        const slow = w.gaitLen < 8, on = slow ? 0.62 : 0.4, reach = 2 * w.gaitLen * stepL(P) * on; // a trot's diagonal pairs are down for less than half the beat: all four are off the floor in between
        const t = (((w.phase / (2 * Math.PI) + (slow ? beats.walk : beats.trot)[i]) % 1) + 1) % 1, s = (t - on) / (1 - on);
        x = (t < on ? t / on - 0.5 : 0.5 - s * s * (3 - 2 * s)) * reach * w.gait; // planted, a foot goes back as fast as the cat goes on
        y = t < on ? 0 : (slow ? 1.7 : 2.8) * Math.sin(Math.PI * s) * w.gait * (P ? Math.min(1, P.legs.len) : 1); // a short leg lifts its foot less
    }
    if (w.stride) {
        const k = w.gallop ? (i % 2 ? -1 : 1) : i === 1 || i === 2 ? 1 : -1;
        x -= 6 * Math.sin(k * w.stride * Math.PI / 180);
        if (k * w.dir > 0)
            y += 1.7 * (1 - Math.min(1, Math.pow(w.stride / w.amp, 2)));
    }
    return [x, y];
}
// how far a plan's gait lifts the body off its walk: a hop bounds up as the hind feet push off and comes down on the
// front ones; an amble rolls, a little up and down twice a stride. 0 for the cat (its trot has CafeCat's hop)
function gaitLift(P, phase, gait) {
    if (!P || gait < 0.01 || !gaits[P.gait])
        return 0;
    const t = (((phase / (2 * Math.PI)) % 1) + 1) % 1;
    return P.gait === "hop" ? 1.8 * gait * Math.pow(Math.max(0, Math.sin(Math.PI * (t - 0.45) / 0.55)), 1.5) * (t > 0.45 ? 1 : 0) : 0.35 * gait * (1 - Math.cos(4 * Math.PI * t)) / 2;
}
// a leg's joints: shoulder or hip, elbow or knee, wrist or hock, paw, and the paw's tilt
function legJ(c, i, w, feet, lift) {
    const hind = i % 2 === 1, far = i < 2, st = hind ? c.sh : c.sf, F = c.floor - 0.75, f = footfall(i, w, c.P);
    const fold = folds(c.P || CAT), L = (c.P || CAT).legs.len, E = fold || uprights(c.P || CAT) ? 0 : (legLift(c.P || CAT) + (c.P || CAT).body.rear) * c.sit; // long legs: longer bones; sitting, the front ones stand the chest up
    const at = (l, s, e) => { const p = mixP(l, s, c.sit); return [p[0] - (far ? 1 : 0), c.floor - 16 + p[1] - E * e]; };
    const foot = (c.P || CAT).legs.foot, hare = foot === "hare" && hind, S = shapes[(c.P || CAT).body.shape], hoofed = S && S.hoofed;
    const two = S && S.legs === 2; // a big bird's two legs stand well apart, the far one set forward
    const A = hind ? [c.hip[0] - (far ? two ? 2 : 0.7 : 0), c.hip[1]] : [c.shoulder[0] - (far ? 0.9 : 0), c.shoulder[1]];
    // a rabbit's long hind foot reaches forward under its belly; a plan's gait lifts the body (CafeCat's hop), the feet stay on the floor
    const P = [(hind ? hare ? 21.6 : 23.4 : S && S.fore || 10.4) - (far ? two ? 4.4 : 1.7 : 0) + f[0], F - f[1] + gaitLift(c.P, w.phase, w.gait) / (c.P || CAT).size];
    let C = hind ? [P[0] + (hoofed ? 0.4 : 1.25) * L - f[0] * 0.16, P[1] - 2.35 * L + f[1] * 0.2] : [P[0] + (hoofed ? 0 : 0.35) * L - f[0] * 0.1 - f[1] * 0.45, P[1] - 1.5 * L]; // a hoofed build's wrist and hock over the hoof
    if (foot === "plant") // heel down: the hock and wrist low behind the toes, the sole along the floor; a hind heel lifts as the foot goes back behind it
        C = hind ? mixP([P[0] + 2.1 - f[0] * 0.1, P[1] - 0.55 + f[1] * 0.35], [P[0] + 0.8, P[1] - 2.1], unit(f[0] / 2.5)) : [P[0] + 0.75 - f[0] * 0.05 - f[1] * 0.2, P[1] - 0.9];
    else if (hare) // a long hind foot, its heel on the floor under the haunch
        C = [P[0] + 3.3 - f[0] * 0.12, P[1] - 0.4 + f[1] * 0.3];
    const up = [A, hind ? knee(A, C, 3.6 * L, 3.5 * L, 1) : knee(A, C, 3 * L, 3.3 * L, -1), C, P];
    if (hoofed && !hind) // a hoofed build's elbow stays under the chest as the foreleg reaches forward: the leg leaves the trunk by its underside
        up[1] = [Math.max(up[1][0], c.b[1][0] + 0.4), up[1][1]];
    const low = hind ? foot === "hare" ? [A, at([19.2, 12.6], [16.6, 12.6], 0), at([22.6, 15.1], [20.6, 15.1], 0), at([16.4, 15.3], [14.4, 15.3], 0)] // the long foot flat under it
            : S && S.legs === 2 ? [A, at([21.6, 14.2], [20.6, 14.4], 0), at([23.2, 15.2], [22.4, 15.3], 0), at([20.2, 15.5], [19.4, 15.5], 0)] // a bird's folded under its belly, its toes forward
            : S && S.tuck ? [A, at([23.2, 14.4], [20.8, 14.4], 0), at([22, 15.1], [19.8, 15.1], 0), at([23.8, 15.3], [21.2, 15.3], 0)] // a wyrm's short legs tucked under it
            : fold ? [A, at([18.2, 13], [18.2, 13], 0), at([21.6, 14.9], [21.6, 14.9], 0), at([16.6, 15.25], [16.6, 15.25], 0)] // bedded down, folded under it as lying
            : [A, at([18.2, 13], [14.2, 12.9], 0), at([21.6, 14.9], [18, 15.1], 0), at([16.6, 15.25], [13.3, 15.25], 0)]
        : S && S.tuck ? [A, at([14.2, 14.5], [13.4, 13.6], 0), at([13, 15], [12.8, 14.8], 0), at([14.6, 15.25], [13.6, 15.25], 0)]
        : hoofed ? [A, at([12, 14.4], [12, 14.2], 0), at([9.2, 15.1], [9, 15], 0), at([12, 15.3], [11.8, 15.3], 0)] // lying and sitting, folded under the chest: the knee forward, the hoof back
        : fold ? [A, at([11.8, 14.3], [10.6, 13.4], 0), at([8 + feet * 0.7, 14.9], [6.8, 14.9], 0), at([5.4 + feet, 15.25], [9.8, 15.3], 0)] // bedded down, the knee folded out in front of the chest, the hoof back under it
        : [A, at([11.8, 14.3], [11.5, 12.4], 0.65), at([8 + feet * 0.7, 14.9], [10, 14], 0.25), at([5.4 + feet, 15.25], [9.6, 15.25], 0)];
    if (c.side) { // flopped: front legs out forward, hind ones back, along the floor
        const out = hind ? [A, [25.6, 13.6], [27.8, 14.6], [29.4, 15.25]] : [A, [8.8, 14.2], [5.8, 14.9], [3.6, 15.25]];
        for (let k = 1; k < 4; k++)
            low[k] = mixP(low[k], [out[k][0] - (far ? 1.2 : 0), c.floor - 16 + out[k][1] - (far ? 0.6 : 0)], c.side * (1 - c.sit));
    }
    if (!hind && c.sit < 0.5) {
        low[3][1] += lift;
        low[2][1] += lift * 0.6;
    }
    if (!hind && uprights(c.P || CAT))
        for (let k = 1; k < 4; k++)
            low[k] = mixP(low[k], [uprightShape.fore[k - 1][0] - (far ? 2.2 : 0), c.floor - 16 + uprightShape.fore[k - 1][1]], c.sit);
    if (!hind && S && S.chest) { // sitting up, a build with its own trunk holds its front paws up at its chest
        const q = [S.chest[0] - (far ? 1.2 : 0), c.floor - 16 + S.chest[1] - (far ? 0.2 : 0)];
        low[3] = mixP(low[3], q, c.sit);
        low[2] = mixP(low[2], [q[0] + 0.7, q[1] + 0.9], c.sit);
        if (S.elbow) // and its elbow in against its side, under them
            low[1] = mixP(low[1], [S.elbow[0] - (far ? 1.2 : 0), c.floor - 16 + S.elbow[1]], c.sit);
    }
    const j = up.map((p, k) => k ? mixP(low[k], p, st) : p);
    j.push(st * (f[1] * -12 + (f[1] ? 0 : Math.max(0, f[0]) * -2)));
    return j;
}
// the upper leg (thigh, or shoulder and upper arm), the lower leg and the paw, thinning on the way down
// a leg's two lines of joints with its thickness at each: up, from the hip or shoulder to the knee or elbow; low, from there to the paw
function legLines(c, i, j) {
    const hind = i % 2 === 1, st = hind ? c.sh : c.sf, far = i < 2 ? 0.9 : 1, k = (l, u, s) => (l + (u - l) * st + (s - l) * c.sit) * far;
    const r = hind ? [k(3.7, 2.7, 3.3), k(1.9, 1.55, 2.1), 0.8 * far, 0.72 * far] : [k(2.2, 2, 2.2), k(1.2, 1.15, 1.3), 0.82 * far, 0.8 * far];
    const T = (c.P || CAT).legs.thick;
    if (T !== 1) // slim legs: the thigh and shoulder half as much, as they join the body
        r.forEach((x, n) => { r[n] = x * (n ? T : (1 + T) / 2); });
    return { r, up: [j[0], mixP(j[0], j[1], 0.55), j[1]], upR: [r[0], (r[0] + r[1]) * (hind ? 0.57 : 0.52), r[1]],
        low: [j[1], mixP(j[1], j[2], 0.35), mixP(j[1], j[2], 0.7), j[2], j[3]], lowR: [r[1] * 0.95, r[1] * 0.8 + r[2] * 0.2, r[1] * 0.35 + r[2] * 0.65, r[2], r[3]] };
}
// a leg's foot: a front one its own (legs.fore) if the plan says, a rabbit's long foot only behind
const footOf = (P, i) => i % 2 ? P.legs.foot : P.legs.fore || (P.legs.foot !== "hare" ? P.legs.foot : "paw");
function legD(c, i, j) {
    const L = legLines(c, i, j), top = d => limb(L.up.map(p => [p[0] + d, p[1] + Math.abs(d) * 0.2]), L.upR);
    return { upper: top(0), rim: top(i % 2 === 1 ? -0.4 : 0.4), // the rim: a line of shade that tells it from the flank
        lower: limb(L.low, L.lowR), edges: limb(L.low, L.lowR, true), paw: pawD(j[3], j[4], (i < 2 ? 0.9 : 1) * (c.P || CAT).legs.paw, footOf(c.P || CAT, i)) };
}
// a skin's mark on a leg (Skins.js leg): x 0..10 along its upper part (up) or its lower one, y -5..5 from edge to edge;
// uv: laid on the trunk as a coat's (markD) and kept inside the upper leg, so its lower edge runs on from the coat's
function legMarkD(c, i, j, d, up, uv) {
    if (uv)
        return clipD(markD(d, c, 0, true), legD(c, i, j).upper);
    const L = legLines(c, i, j), p = up ? L.up : L.low, r = up ? L.upR : L.lowR, n = r.length - 1;
    return mapD(d, q => {
        const s = q[0] / 10, a = along(p, s - 0.02), b = along(p, s + 0.02), o = along(p, s), x = b[0] - a[0], y = b[1] - a[1], k = Math.hypot(x, y) || 1;
        const f = Math.max(0, Math.min(n, s * n)), g = Math.min(n - 1, Math.floor(f)), w = (r[g] + (r[g + 1] - r[g]) * (f - g)) * q[1] / 5;
        return [o[0] - y / k * w, o[1] + x / k * w];
    });
}
// a paw: a round heel, a domed top and toes set forward, flat on the floor; a: its tilt
// foot hoof: a horse's, a hard rim sloped forward from the pastern; hare: a rabbit's long hind sole; flipper: a seal's; talon: a bird's thin toes, each to a hooked claw
function pawD(p, a, k, foot) {
    const s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180);
    const q = (x, y) => n2(p[0] + (x * c - y * s) * k) + " " + n2(p[1] + 0.75 + ((y - 0.75) * c + x * s) * k);
    if (foot === "hare") // a rabbit's long hind foot: the sole flat along the floor back to the heel under the hock
        return `M${q(3.2, 0.75)}C${q(3.3, 0.1)} ${q(2, -0.45)} ${q(0.4, -0.55)}C${q(-0.6, -0.65)} ${q(-1.6, -0.3)} ${q(-1.7, 0.3)}C${q(-1.7, 0.6)} ${q(-1.3, 0.75)} ${q(-0.9, 0.75)}Z`;
    if (foot === "flipper") // a seal's: a long flat paddle laid forward along the floor, a blunt rounded end
        return `M${q(1, 0.2)}C${q(0.7, -0.75)} ${q(-0.9, -0.7)} ${q(-2.3, -0.05)}C${q(-3, 0.25)} ${q(-3, 0.75)} ${q(-2.4, 0.75)}L${q(0.6, 0.75)}C${q(0.95, 0.75)} ${q(1.05, 0.5)} ${q(1, 0.2)}Z`;
    if (foot === "hoof")
        return `M${q(0.7, -0.5)}Q${q(-0.1, -0.8)} ${q(-0.75, -0.55)}L${q(-1.15, 0.75)}L${q(0.8, 0.75)}Z`;
    if (foot === "dig") // a badger's front foot: a broad paw, three long claws curved down out in front of it to the floor
        return `M${q(1, 0.1)}C${q(0.95, -0.85)} ${q(-0.2, -1)} ${q(-0.9, -0.62)}C${q(-1.5, -0.3)} ${q(-1.8, 0)} ${q(-2.6, 0.2)}Q${q(-3.2, 0.35)} ${q(-3.3, 0.75)}Q${q(-2.9, 0.45)} ${q(-2.2, 0.5)}`
            + `Q${q(-2.7, 0.6)} ${q(-2.8, 0.85)}Q${q(-2.3, 0.65)} ${q(-1.6, 0.75)}L${q(0.5, 0.75)}C${q(0.85, 0.75)} ${q(1, 0.5)} ${q(1, 0.1)}Z`;
    if (foot === "talon")
        return `M${q(0.55, -0.4)}Q${q(-0.1, -0.7)} ${q(-0.6, -0.1)}L${q(-1.9, 0.45)}Q${q(-2.35, 0.6)} ${q(-2.3, 1.05)}Q${q(-2.05, 0.75)} ${q(-1.7, 0.75)}`
            + `L${q(-1.05, 0.75)}L${q(-1.45, 0.95)}Q${q(-1.55, 1.15)} ${q(-1.4, 1.3)}Q${q(-1.1, 1)} ${q(-0.6, 0.75)}L${q(0.7, 0.75)}Q${q(1.2, 0.8)} ${q(1.5, 1.15)}Q${q(1.4, 0.55)} ${q(0.95, 0.4)}Z`;
    return `M${q(1, 0.1)}C${q(0.95, -0.85)} ${q(-0.2, -1)} ${q(-0.9, -0.62)}C${q(-1.55, -0.3)} ${q(-1.85, 0.25)} ${q(-1.65, 0.52)}C${q(-1.5, 0.78)} ${q(-1.1, 0.75)} ${q(-0.8, 0.75)}L${q(0.5, 0.75)}C${q(0.85, 0.75)} ${q(1, 0.5)} ${q(1, 0.1)}Z`;
}
// an open paw seen from below: a palm pad and four toe beans round the line from the wrist w to the paw p, k: how open
function padsD(w, p, k) {
    const x = p[0] - w[0], y = p[1] - w[1], l = Math.hypot(x, y) || 1, ux = x / l, uy = y / l, at = (a, b) => [p[0] + ux * a - uy * b, p[1] + uy * a + ux * b];
    const c = at(0.15, 0);
    let d = ell(c[0], c[1], 0.62 * k, 0.62 * k);
    for (const [a, b] of [[0.95, -0.75], [1.25, -0.27], [1.25, 0.27], [0.95, 0.75]]) {
        const q = at(a, b);
        d += ell(q[0], q[1], 0.27 * k, 0.27 * k);
    }
    return d;
}
// the lines between its toes
function toesD(p, a) {
    const q = (x, y) => { const r = turn([p[0] + x, p[1] + y], [p[0], p[1] + 0.75], a); return n2(r[0]) + " " + n2(r[1]); };
    return `M${q(-1.05, 0)}Q${q(-1.2, 0.3)} ${q(-1.1, 0.6)}M${q(-0.45, -0.05)}Q${q(-0.6, 0.3)} ${q(-0.5, 0.6)}`;
}
// the raised front leg: its tip where the moves have always put it, turned by paw on a point by the chest
// pawUp: sitting, the paw held up and out in front of the chest (a swat's), so its bent forearm shows. Never longer than
// the front leg: a paw further out stops there, its elbow bent, and the move brings the cat or the toy closer instead;
// a paw hung down over an edge (reach over 10) is the leg's whole length, as it hangs
function raisedJ(c, paw, pawX, pawY, reach, lift) {
    const a = paw * Math.PI / 180, A = c.shoulder, up = (lift || 0) * (c.sit || 0);
    let tip = [5.6 + pawX - reach * Math.sin(a) - 1.4 * up, 11 + pawY + reach * Math.cos(a) - 1.8 * up];
    const dx = tip[0] - A[0], dy = tip[1] - A[1], dd = Math.hypot(dx, dy);
    if (reach <= 10 && dd > 6.4) tip = [A[0] + dx * 6.4 / dd, A[1] + dy * 6.4 / dd];
    const E = knee(A, tip, 3.2, 3.6, -1), x = tip[0] - E[0], y = tip[1] - E[1], k = Math.hypot(x, y) || 1;
    const P = [tip[0] - x / k * 0.9, tip[1] - y / k * 0.9];
    return [A, E, [P[0] - x / k * 1.3, P[1] - y / k * 1.3], P, Math.atan2(-y, -x) * 180 / Math.PI];
}
// the near hind leg on its way to the ear (k 1: there)
function scratchJ(j, ear, k) {
    const P = mixP(j[3], ear, k), K = mixP(j[1], [j[0][0] - 3.4, j[0][1] - 1.6], k), x = P[0] - K[0], y = P[1] - K[1];
    return [j[0], K, mixP(j[2], [K[0] + x * 0.66 + 0.3, K[1] + y * 0.66 - 0.3], k), P, k * 60];
}

// a stub tail's pompom: on the rump, tucked into the haunch sitting
function stubAt(c) {
    return mixP([c.t[5][0] + 0.6, c.t[5][1] + 1.2], [c.t[5][0] - 0.9, c.t[5][1] - 0.6], c.sit);
}

// the tail, five bones from its root in the rump: which way each points (degrees, 0 back, 90 down, 180 forward) laid
// round the front, sitting, hung and up, and how long a bone is. Blended by angle, it swings from one to the next
// A bobtail (a lynx's) is a third as long: it hangs back off the rump, lying on the floor behind it, or stands up short
const tailA = { lie: [40, 78, 140, 176, 184], sit: [55, 12, 2, -8, -40], hang: [22, 52, 72, 58, 20], cat: [-12, -50, -84, -98, -106], bobLie: [14, 30, 42, 50, 54], bob: [-28, -42, -54, -60, -64], curl: [-20, -75, -150, -225, -300], ring: [80, 130, 172, 180, 186] }; // ring: down off the rump, then forward along the floor to the nose
// low (a plan's carry): a fox's brush, held out level behind; plume: a squirrel's S, up off the rump, over the back, the end turned back out
Object.assign(tailA, { low: [26, 16, 8, 2, -10], plume: [-58, -92, -122, -105, -50] });
// flat: a sea otter's, down off the rump and along the floor behind it, however it stands, lies or sits
tailA.flat = [40, 14, 2, 0, 0];
// down: a wolf's, hung from the rump close behind the hocks; sickle: a husky's, up off the rump and curled forward and
// down onto its back over the hip, standing or sitting (tailP); fold: a long tail drawn in on the bar (tailP's room), hung and swept forward along the floor
Object.assign(tailA, { down: [30, 50, 64, 72, 78], sickle: [-75, -115, -160, -200, -235], fold: [66, 100, 146, 176, 186] });
// sickleSit: a husky's sitting, down off the rump to the floor in one short sweep close round the haunch, the end
// turned a little up; it gives way to the curl by how far it sits rather than stands (tailP), never a pop
tailA.sickleSit = [75, 140, 180, 208, 250];
// hook: a big cat's, hung low off the rump and the end turned up and out
tailA.hook = [34, 66, 84, 52, -8];
// train: a firebird's long tail feathers, trailing back and a little down; swim: a fish's, straight back off its body.
// Both lie so however the body lies or sits (tailP)
Object.assign(tailA, { train: [6, 12, 20, 30, 42], swim: [0, 0, 2, 4, 4] });
// wrap: a hung tail (hook, down) sitting: down off the rump to the floor, forward round the feet, the end turned up;
// not a hoofed beast's hair tail (a unicorn's), which hangs behind the rump and lies on the floor behind
tailA.wrap = [96, 150, 178, 188, 214];
// serpent: a wyrm's, out behind it along the floor in a hump, the end turned up, however it stands or lies
tailA.serpent = [-8, -38, 22, 46, 6];
const wraps = P => (P.tail.carry === "hook" || P.tail.carry === "down") && P.legs.foot !== "hoof" && !P.tail.brush; // a brush lies out behind, round the haunch
// how far a husky's tail (carry sickle) is curled over its back, and so drawn whole in front of its flank (CafeCat):
// 0 lying with it down, 1 up standing, eased in between so the copy in front fades in, never pops; sitting, it gives
// way (by sit) to the sweep on the floor, whose part round the haunch lies in front as a hung tail's does (CafeCat low)
function curlW(P, tailUp, sh, sit) {
    if (planOf(P).tail.carry !== "sickle")
        return 0;
    const x = unit((Math.max(tailUp, sh) - 0.35) / 0.3);
    return x * x * (3 - 2 * x) * (1 - sit);
}
const bone = { cat: 2.2, bob: 0.95, curl: 1.7 };
// room (on the bar, a plan's tail): the x it may not reach past (the clock); a tail that would is folded, as little as
// it takes: down and forward along the floor standing, up behind the back sitting
function tailP(c, kind, up, swing, flick, room) {
    const mix = (a, b, k) => a + (b - a) * k, T = (c.P || CAT).tail;
    if (kind === "cat" && (T.carry === "plume" || T.carry === "flat" || T.carry === "train" || T.carry === "swim"))
        up = 1;
    else if (kind === "cat" && T.carry === "serpent") // sitting, it lies out behind as a hung tail does
        up = 1 - c.sit;
    else if (kind === "cat" && T.carry === "sickle") // a husky's stays curled over its back standing or sitting; lying, it may lie along it
        up = Math.max(up, c.sit, c.sh);
    else if ((kind === "cat" && T.flipper) || T.fin) // a seal's lies out behind it; an axolotl's finned tail too, not round its front
        up = Math.max(up, 1 - c.sit);
    const sickle = kind === "cat" && T.carry === "sickle", snake = kind === "cat" && T.carry === "serpent";
    const sat = sickle ? c.sit / Math.max(c.sit + c.sh, 0.25) : 0; // sitting down from lying it goes straight to the sweep
    const own = sickle ? tailA.sickle.map((x, i) => x + (tailA.sickleSit[i] - x) * sat) : kind === "cat" ? tailA[T.carry] : tailA[kind];
    const line = q => {
        const p = [[c.t[5][0] - 1.2, snake ? (c.t[5][1] + c.b[5][1]) / 2 : c.t[5][1] + 0.8]]; // a wyrm's from the middle of its thin rump, running on out of it
        for (let i = 0; i < 5; i++) {
            const w = kind === "cat" && wraps(c.P || CAT) ? c.sit : 0; // sitting, it lies round the feet, held up or not
            // lying, a brush (a griffin's, a kirin's) lies out behind along the floor as it does sitting, not round the front
            const low = kind === "bob" ? tailA.bobLie[i] : mix(mix(mix((kind === "cat" && T.brush ? tailA.sit : tailA.lie)[i], tailA.ring[i], c.ring || 0), w ? tailA.wrap[i] : tailA.sit[i], c.sit), tailA.hang[i], c.sh);
            let a = (kind === "curl" ? tailA.curl[i] : mix(low, mix(own[i], tailA.wrap[i], w), up)) + swing * (0.4 + 0.3 * i) // a swing runs down it, so it bends rather than turning stiff on its root
                + (i > 2 ? flick * (1 - up) * (c.sit > 0.5 ? -1 : 1) * (i - 2) : 0) // the tip lifts from where it lies
                + (kind === "cat" && T.carry === "train" ? 6 * i * c.sit : 0) // a roosting firebird's tail feathers held lower
                + (snake && c.waveG ? 24 * c.waveG * Math.cos(c.wave - 1.3 * (5 + i)) : 0); // a wyrm's walking hump runs on down it
            if (q) // standing, hung down and forward; sitting, raised up behind the back
                a = mix(a, mix(tailA.fold[i], tailA.cat[i], c.sit), q);
            const s = bone[kind] * T.len * (kind === "cat" ? 1 + 0.65 * (c.ring || 0) : 1) // curled, it reaches round the front to its nose
                * (sickle ? 1 - 0.32 * c.sit : 1) // a husky's sitting sweep kept short, close round the haunch
                * mix(1, Math.min(1, 1.12 / T.len), w) // round the feet a long one comes toward you, seen shorter: its end no further than the front paw
                * (kind === "cat" && T.lieRoot ? mix(1, i < 2 ? 1 / T.len : 1 + 2 * (T.len - 1) / (3 * T.len), T.lieRoot * (1 - up) * (1 - c.sit) * (1 - c.sh)) : 1); // lying, rooted in the haunch (lieRoot)
            const x = s * Math.cos(a * Math.PI / 180), y = Math.min(c.floor - 0.8, p[i][1] + s * Math.sin(a * Math.PI / 180)), dy = y - p[i][1]; // on the floor it runs along it
            p.push([p[i][0] + (x < 0 ? -1 : 1) * Math.sqrt(Math.max(0, s * s - dy * dy)), y]);
        }
        return p;
    };
    let p = line(0);
    for (let q = 0.1; room && q < 1.05 && p.some(e => e[0] > room); q += 0.1)
        p = line(Math.min(1, q));
    return p;
}
// tail k of a fan of n (a kitsune's). As the cat: n of its tail, all up, spread degrees apart. A plan that varies them:
// each a long brush of its own, grown from its own place down the back of the haunch, leaving it back and bending
// up and over, its end turned forward like a flame's; between them they sweep from hung low behind to arched over
// the back. Each sways on its own beat: walking, a lag of the stride's phase behind the one before; at rest (idle,
// the breath's clock in radians) slowly, every one out of step with the next
const fanJ = [0.35, -0.8, 0.55, -0.15, 0.9, -0.5, 0.1, -0.95, 0.6, -0.35, 0.45];
function fanP(c, k, n, up, swing, flick, phase, gait, idle, room) {
    const T = (c.P || CAT).tail, m = k - (n - 1) / 2;
    if (!T.vary && !T.lag)
        return tailP(c, "cat", 1, swing + m * T.spread, flick, room); // on the bar, folded as one tail is (room)
    // drawn from the outside in, the two outermost first, so the middle ones stand in front (and the back ones are
    // darker, CafeCat); slot: where in the sweep it lies, 0 lowest .. 1 arched furthest forward
    const f = (k % 2 ? 1 : -1) * ((n - 1) / 2 - Math.floor(k / 2)), slot = f + (n - 1) / 2, v = n > 1 ? slot / (n - 1) : 0.5;
    const j = fanJ[slot % fanJ.length], mix = (a, b, x) => a + (b - a) * x, rad = Math.PI / 180;
    const w = 0.5 + (v - 0.5) * T.spread / 16; // spread: how wide the sweep (16, a kitsune's, all of it)
    const lo = mix(mix(6, -120, w), mix(-10, -128, w), c.sit) + T.sweep, hi = mix(mix(-48, -164, w), mix(-34, -150, w), c.sit) + 6 * j * T.vary + T.sweep; // where it heads, root to tip
    const B = 40 + 12 * j, L = 11 * T.len * (1 + 0.2 * j) * (1 - 0.22 * Math.pow(Math.sin(mix(lo, hi, up) * rad), 2)) / 5, turn = slot % 2 ? 34 : -20; // its bend, the bone, which way its end turns
    const sw = swing * (1 - 0.4 * T.lag * v) + 9 * gait * Math.sin(2 * phase - slot * T.lag) + 5 * Math.sin((idle || 0) + 1.7 * slot) + flick * (1 - up) * v;
    const r = [c.t[5][0] - 1.2 - 1.8 * v, c.t[5][1] + 1.4 - 0.2 * v]; // in the haunch, the body over it
    const line = th => {
        const p = [r];
        for (let i = 0; i < 5; i++) {
            const s = (i + 0.5) / 5, h = (th + B * (1 - 2 * s) - turn * Math.pow(s, 3) + sw * Math.pow(s, 1.4)) * rad;
            p.push([p[i][0] + L * Math.cos(h), Math.min(c.floor - 0.8, p[i][1] + L * Math.sin(h))]);
        }
        return p;
    };
    // on the bar the clock stands just behind the cat (x 31) and the screen's edge above it: a tail that would reach
    // past the clock leans up and over until it clears it; one still past either line, or over the head, is drawn in
    // toward its root
    const z = (c.P || CAT).size, X = 16 + 12.2 / z, Y = c.floor - (14.6 + 1.2 * up) / z; // standing, as tall as the fox
    let th = mix(lo, hi, up), p = line(th);
    for (let i = 0; i < 8 && p.some(q => q[0] > X); i++)
        p = line(th -= 10);
    let k2 = 1;
    for (const q of p) {
        if (r[0] + (q[0] - r[0]) * k2 > X) k2 = Math.min(k2, (X - r[0]) / (q[0] - r[0]));
        if (r[1] + (q[1] - r[1]) * k2 < Y) k2 = Math.min(k2, (r[1] - Y) / (r[1] - q[1]));
        if (r[0] + (q[0] - r[0]) * k2 < 13) k2 = Math.min(k2, (r[0] - 13) / (r[0] - q[0])); // and none reaches over the head
    }
    return k2 < 1 ? p.map(q => [r[0] + (q[0] - r[0]) * k2, r[1] + (q[1] - r[1]) * k2]) : p;
}
function turn(p, o, deg) {
    const s = Math.sin(deg * Math.PI / 180), c = Math.cos(deg * Math.PI / 180), x = p[0] - o[0], y = p[1] - o[1];
    return [o[0] + x * c - y * s, o[1] + x * s + y * c];
}
// a tail w thick: the whole of it, the part in front of a cat lying on it, its rings and its tip, thinning all the way
// fluff (a plan's tail.fluff): a brush, narrow at the root, full past its middle, to a point, with locks of fur along
// both edges and off the end, the tip's own in the tip's colour; soft (a fan's): fewer locks, a brush full past
// its middle and drawn out to a point, a flame
// T (a plan's tail, optional): tuft, a lion's tassel, a round swelling of the last fifth; taper, an otter's, thick at
// the root and drawn to a point; fin, an axolotl's, a membrane along it above and below (fin: its outline); flipper, a
// seal's two hind flippers fanned back from its end (in d, a tail with no fluff). A brush's top: a band along its upper side (a skunk's white)
function tailD(p, w, fluff, soft, T) {
    const n = 18, m = [], r = [], cut = (a, b) => limb(m.slice(a, b), r.slice(a, b)), f = fluff || 0, tuft = T ? T.tuft : 0, taper = T ? T.taper : 0, fin = T ? T.fin : 0;
    for (let i = 0; i <= n; i++) {
        const u = i / n, cat = w * (0.4 - 0.12 * u + 0.04 * Math.sin(Math.PI * u));
        m.push(along(p, u));
        r.push(soft ? w * (0.14 + 0.5 * Math.sin(Math.PI * Math.pow(u, 1.5))) * Math.pow(1 - Math.pow(u, 6), 0.6) : f ? cat + (w * (0.26 + 0.36 * Math.sin(Math.PI * Math.pow(u, 1.25))) * (1 - 0.62 * Math.pow(u, 3)) - cat) * f : cat);
        if (tuft && T.brush) { // a pointed brush: the tail thins away into it, full a little past its root, drawn to a point
            const k = unit((u - 0.7 + 0.12 * T.point) / (0.3 + 0.12 * T.point)); // point: longer, full nearer its root, drawn out finer
            r[i] = Math.max(r[i] * (1 - k), w * 0.62 * tuft * Math.sin(Math.PI * Math.pow(k, 0.6 - 0.2 * T.point)) * Math.pow(1 - k, 0.6 * T.point)); // a point narrows to its end, no blunt paddle
        } else if (tuft)
            r[i] = Math.max(r[i], w * 0.62 * tuft * Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.88) / 0.15, 2))));
        if (taper)
            r[i] += (w * (0.55 * Math.pow(1 - u, 1.1) + 0.05) - r[i]) * taper;
    }
    const links = T ? T.links : 0; // a robot's: short metal links, the tail pinched a little at each joint (every other point), a cap on its end
    if (links) {
        for (let i = 2; i < n - 1; i += 2)
            r[i] *= 1 - 0.18 * links;
        r[n - 1] = r[n] = r[n - 2] * (1 + 0.6 * links); // and a round cap on its end
    }
    const fins = fin ? { fin: limb(m, r.map((x, i) => x + w * 0.55 * fin * Math.sin(Math.PI * Math.pow(i / n, 0.7)))) } : {};
    let flip = "";
    if (T && T.flipper) {
        const e = m[n], a = m[n - 3], l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1, u = [(e[0] - a[0]) / l, (e[1] - a[1]) / l], L = w * 0.9 * T.flipper, H = w * 0.42 * T.flipper;
        const at = (x, y) => `${n2(e[0] + u[0] * x + u[1] * y)} ${n2(e[1] + u[1] * x - u[0] * y)}`, rb = r[n - 3];
        flip = `M${n2(a[0] + u[1] * rb)} ${n2(a[1] - u[0] * rb)}Q${at(0, H * 0.6)} ${at(L, H)}Q${at(L * 0.75, H * 0.25)} ${at(L * 0.45, 0)}Q${at(L * 0.7, -H * 0.35)} ${at(L * 0.9, -H * 0.85)}`
            + `Q${at(0, -H * 0.55)} ${n2(a[0] - u[1] * rb)} ${n2(a[1] + u[0] * rb)}Z`;
    }
    let rings = "";
    for (let i = links ? 2 : 6; i < n - 1; i += links ? 2 : 3) {
        if (links) { // a thin joint line across the pinch, not a band
            const a = m[i], b = m[i + 1], x = (b[0] - a[0]) * 0.14, y = (b[1] - a[1]) * 0.14, k = r[i] / (Math.hypot(x, y) || 1);
            rings += `M${n2(a[0] - x + y * k)} ${n2(a[1] - y - x * k)}L${n2(a[0] + x + y * k)} ${n2(a[1] + y - x * k)}L${n2(a[0] + x - y * k)} ${n2(a[1] + y + x * k)}L${n2(a[0] - x - y * k)} ${n2(a[1] - y + x * k)}Z`;
            continue;
        }
        const a = m[i], b = m[i + 1], x = b[0] - a[0], y = b[1] - a[1], k = r[i] / (Math.hypot(x, y) || 1);
        rings += `M${n2(a[0] + y * k)} ${n2(a[1] - x * k)}L${n2(b[0] + y * k)} ${n2(b[1] - x * k)}L${n2(b[0] - y * k)} ${n2(b[1] + x * k)}L${n2(a[0] - y * k)} ${n2(a[1] + x * k)}Z`;
    }
    const tipAt = soft ? n - 5 : f ? n - 4 - Math.round(2 * f) : n - 4;
    // the part in front, from a third down; its edge open across the cut, so no line shows at the back of the haunch
    const front = cut(6, n + 1), frontEdge = front.slice(0, front.lastIndexOf("A"));
    if (!f)
        return Object.assign({ d: cut(0, n + 1) + flip, front, frontEdge, rings, tip: cut(tipAt, n + 1) }, fins);
    // a lock: a leaf of fur from the edge at i, laid back toward the tip and out; a few along the top, fewer under,
    // and the brush's end drawn out to a point between two more, in the tip's colour
    const pt = q => `${n2(q[0])} ${n2(q[1])}`;
    const dir = i => { const a = m[Math.max(0, i - 1)], b = m[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const side = (i, k) => { const u = dir(i); return [m[i][0] + u[1] * k * r[i], m[i][1] - u[0] * k * r[i]]; };
    const down = dir(n >> 1)[0] > 0 ? -1 : 1;
    let locks = "", tipLocks = "";
    for (const [i, s, k] of soft ? [[9, -down, 0.9], [13, -down, 0.8], [11, down, 0.7], [n - 1, 1, 0.9], [n - 1, -1, 0.9], [n, 0, 1.2]] : [[5, -down, 0.8], [8, -down, 1], [11, -down, 0.9], [14, -down, 0.85], [7, down, 0.7], [12, down, 0.75], [n - 1, 1, 0.8], [n - 1, -1, 0.8], [n, 0, 1]]) {
        const u = dir(i), R = r[i], L = (0.45 + 0.6 * R) * f * k, o = s ? side(i, 0.9 * s) : m[n];
        const at = (a, b) => [o[0] + u[0] * a + u[1] * s * b, o[1] + u[1] * a - u[0] * s * b];
        const d = s ? `M${pt(at(-L * 0.8, -R * 0.35))}Q${pt(at(L * 0.3, L * 0.45))} ${pt(at(L * 1.25, L * 0.42))}Q${pt(at(L * 0.6, -R * 0.1))} ${pt(at(L * 0.4, -R * 0.45))}Z`
            : `M${pt(side(n, 0.95))}Q${pt([o[0] + u[0] * R * 1.2 + u[1] * R * 0.5, o[1] + u[1] * R * 1.2 - u[0] * R * 0.5])} ${pt([o[0] + u[0] * (R + L * 1.3), o[1] + u[1] * (R + L * 1.3)])}`
                + `Q${pt([o[0] + u[0] * R * 1.2 - u[1] * R * 0.5, o[1] + u[1] * R * 1.2 + u[0] * R * 0.5])} ${pt(side(n, -0.95))}Z`;
        if (i > tipAt)
            tipLocks += d;
        locks += d;
    }
    // and its shaded side, under the light from above: a crescent along the lower edge
    const under = m.map((q, i) => side(i, 0.55 * down));
    const edge = cut(0, n + 1); // the brush's own outline, without its locks (a fan's tails are outlined, the locks break the line)
    return Object.assign({ d: edge + locks, front, frontEdge, rings, tip: cut(tipAt, n + 1) + tipLocks, shade: limb(under, r.map(x => x * 0.45)), tipLine: [m[tipAt - 2], m[n]], edge, locks,
        top: limb(m.map((q, i) => side(i, -0.5 * down)), r.map(x => x * 0.5)) }, fins);
}

// a hedgehog's coat (a plan's coat.spines, k): a dome of spines over the back from the nape to the rump, down past
// the middle of the flank; its outline a run of fine points laid back toward the rump, its lower edge ragged. d: the
// dome; tips: the pale bands of the spines across it, short strokes laid back, scattered
function spinesD(c, k) {
    const n = 44, top = [], low = [], tips = [];
    const fr = u => { const a = along(c.t, Math.max(0, u - 0.02)), b = along(c.t, Math.min(1, u + 0.02)), x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
    const depth = u => 0.66 + 0.2 * u * u; // how far down the flank, deeper over the haunch
    for (let i = 0; i <= n; i++) {
        const u = i / n, o = along(c.t, u), t = fr(u), v = [t[1], -t[0]], spike = i % 2 === 0;
        const out = spike ? 1.75 * k * (0.6 + 0.4 * Math.sin(Math.PI * Math.min(1, u * 1.15))) : 0.45, lean = spike ? 0.75 * out : 0; // points laid back
        top.push([o[0] + v[0] * out + t[0] * lean, o[1] + v[1] * out + t[1] * lean]);
        const e = mixP(o, along(c.b, u), depth(u) + (i % 4 === 0 ? 0.07 : 0));
        low.unshift(i % 4 === 0 ? [e[0] + 0.5, e[1] + 0.25] : e);
    }
    for (let i = 0; i < 64; i++) { // scattered, not in rows (rows read as stripes): a low-discrepancy spread over the dome
        const u = 0.02 + 0.95 * ((i * 0.618034) % 1), v = 0.04 + 0.6 * ((i * 0.7548777 + 0.3) % 1), len = (0.75 + 0.55 * ((i * 0.5698403) % 1)) * (1 - 0.35 * v);
        const o = mixP(along(c.t, u), along(c.b, u), v * depth(u) / 0.66), t = fr(u), a = [t[0] * 0.8 + t[1] * 0.6, t[1] * 0.8 - t[0] * 0.6]; // back and up
        tips.push(`M${n2(o[0])} ${n2(o[1])}L${n2(o[0] + a[0] * len * k)} ${n2(o[1] + a[1] * len * k)}`);
    }
    return { d: polyD(top.concat(low)), tips: tips.join("") };
}
// a closed run of straight lines
function polyD(p) {
    return p.map((q, i) => (i ? "L" : "M") + n2(q[0]) + " " + n2(q[1])).join("") + "Z";
}

// ---- a skin's marks, drawn on the old low body (Skins.js), laid onto this one ----
// each point is kept as how far along the old back it was (u) and how deep (v; above the back, how high), so it
// follows any pose; small marks (spots, buckles) are moved and turned whole, not squashed, but a stripe from the back follows it
const hill = [];
for (let i = 0; i <= 40; i++) { // the old back: M5.5 15.8C5 11 8.5 6.4 15.5 6C22.5 5.6 27.6 9 27.6 13.3
    const f = (a, b, c, d, t) => a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t ** 3, t = i % 20 / 20;
    hill.push(i < 20 ? [f(5.5, 5, 8.5, 15.5, t), f(15.8, 11, 6.4, 6, t)] : i < 40 ? [f(15.5, 22.5, 27.6, 27.6, t), f(6, 5.6, 9, 13.3, t)] : [27.6, 13.3]);
}
function onHill(x, y) {
    let i = 3;
    while (i < 39 && hill[i + 1][0] < x)
        i++;
    const a = hill[i], b = hill[i + 1], top = Math.min(14, a[1] + (b[1] - a[1]) * Math.max(-1, Math.min(1, (x - a[0]) / (b[0] - a[0]))));
    return { u: (x - 5.5) / 22.1, v: y < top ? 0 : (y - top) / (15.8 - top), h: Math.max(0, top - y) };
}
// an SVG arc as cubics: [[c1, c2, end], ..]
function arcs(x0, y0, rx, ry, rot, big, sweep, x, y) {
    const f = rot * Math.PI / 180, cf = Math.cos(f), sf = Math.sin(f), dx = (x0 - x) / 2, dy = (y0 - y) / 2;
    const a = cf * dx + sf * dy, b = cf * dy - sf * dx, g = Math.max(1, Math.sqrt(a * a / (rx * rx) + b * b / (ry * ry)));
    rx *= g; ry *= g;
    const q = rx * rx * b * b + ry * ry * a * a, m = Math.sqrt(Math.max(0, (rx * rx * ry * ry - q) / (q || 1))) * (big === sweep ? -1 : 1);
    const u = m * rx * b / ry, v = -m * ry * a / rx, cx = cf * u - sf * v + (x0 + x) / 2, cy = sf * u + cf * v + (y0 + y) / 2;
    const t0 = Math.atan2((b - v) / ry, (a - u) / rx);
    let dt = Math.atan2((-b - v) / ry, (-a - u) / rx) - t0;
    if (sweep && dt < 0) dt += 2 * Math.PI;
    if (!sweep && dt > 0) dt -= 2 * Math.PI;
    const n = Math.max(1, Math.ceil(Math.abs(dt) / 1.6)), s = dt / n, k = 4 / 3 * Math.tan(s / 4), out = [];
    const at = (p, r) => [cx + cf * rx * p - sf * ry * r, cy + sf * rx * p + cf * ry * r];
    for (let i = 0; i < n; i++) {
        const c0 = Math.cos(t0 + i * s), s0 = Math.sin(t0 + i * s), c1 = Math.cos(t0 + (i + 1) * s), s1 = Math.sin(t0 + (i + 1) * s);
        out.push([at(c0 - k * s0, s0 + k * c0), at(c1 + k * s1, s1 - k * c1), at(c1, s1)]);
    }
    return out;
}
// a path (absolute commands) as pieces of cubics: [{ p: [start, c1, c2, end, c1, ..], z: closed }]
function pieces(d) {
    const out = [], t = d.match(/[A-Z]|-?\d*\.?\d+(?:e-?\d+)?/g);
    let i = 0, cmd = "", p = null, x = 0, y = 0, qx = 0, qy = 0;
    const num = () => +t[i++], curve = (a, b, e) => { p.p.push(a, b, e); x = e[0]; y = e[1]; };
    // long straight edges get points in between, or they would cut across a curved back
    const line = (a, b) => { const n = Math.ceil(Math.hypot(a - x, b - y) / 3 - 1e-9) || 1, sx = x, sy = y; for (let k = 0; k < n; k++) { const f = j => [sx + (a - sx) * j / n, sy + (b - sy) * j / n]; curve(f(k + 1 / 3), f(k + 2 / 3), f(k + 1)); } };
    const quad = (a, b, e, f) => { const s = [x, y]; qx = a; qy = b; curve(mixP(s, [a, b], 2 / 3), mixP([e, f], [a, b], 2 / 3), [e, f]); };
    while (i < t.length) {
        if (/[A-Z]/.test(t[i]))
            cmd = t[i++];
        if (cmd === "Z") {
            line(p.p[0][0], p.p[0][1]);
            p.z = true;
            continue;
        }
        if (cmd === "M") { x = num(); y = num(); out.push(p = { p: [[x, y]], z: false }); cmd = "L"; continue; }
        const was = [x, y];
        if (cmd === "L") line(num(), num());
        else if (cmd === "H") line(num(), y);
        else if (cmd === "V") line(x, num());
        else if (cmd === "C") curve([num(), num()], [num(), num()], [num(), num()]);
        else if (cmd === "Q") quad(num(), num(), num(), num());
        else if (cmd === "T") quad(2 * x - qx, 2 * y - qy, num(), num());
        else if (cmd === "A") for (const c of arcs(was[0], was[1], num(), num(), num(), num(), num(), num(), num())) curve(c[0], c[1], c[2]);
        else throw new Error("path command " + cmd);
    }
    return out;
}
const laid = {};
const slingU = 0.56, slingOff = 0.9, slingLean = 0.28; // sitting: where on the back a slung weapon's middle lies, how far off it, and how much steeper than the back (its grip clear of the head, its lower third on the coat)
// uv: a mark drawn on the new body itself (Skins.js garments): x is 20 × how far along it (0 the chest at the neck,
// 20 the rump), y 10 × how deep (0 the back line, 10 the belly), below 0 how high above the back; low: past 10 it goes
// on down below the belly (rain under a cloud), up to 30. low without uv: it floats (balloons on a string): tied to the back at its
// first point and never turned with it, so it stands straight up in every pose. A weapon on the back (Skins.js SLUNG) has two more bare points
// after that one, its middle and one further along it: as the cat sits down it comes to lie along the back, its middle on the strap.
// Tied at y 30, a thing lies on the floor: 30 is the floor in every pose (a knife dragged behind)
function layOut(d, uv, low) {
    const key = (uv ? low ? "uvlow" : "uv" : low ? "low" : "") + d;
    if (laid[key])
        return laid[key];
    if (uv)
        return laid[key] = pieces(d).map(s => ({ z: s.z, c: null, p: s.p.map(p => ({ u: p[0] / 20, v: Math.max(0, Math.min(low ? 3 : 1.05, p[1] / 10)), h: Math.max(0, -p[1]) })) }));
    const all = pieces(d), px = [], py = [];
    if (low) {
        const [x, y] = all[0].p[0];
        const sl = all.length > 2 && all[1].p.length === 1 && all[2].p.length === 1, [a, b] = sl ? [all[1].p[0], all[2].p[0]] : [];
        return laid[key] = all.slice(sl ? 3 : 0).map(s => ({ z: s.z, c: onHill(x, y === 30 ? 6 : y), up: true, floor: y === 30, p: s.p.map(p => [p[0] - x, p[1] - y]), sling: sl ? [a[0] - x, a[1] - y, Math.atan2(b[1] - a[1], b[0] - a[0])] : null }));
    }
    all.forEach(s => s.p.forEach(p => { px.push(p[0]); py.push(p[1]); }));
    // what stands off the back (wings, packs, a shell) is stiff: all of it turns as one, about the same spot; spines grow from the back and follow it
    const up = Math.min(...py), stiff = (up < 3.3 || up < 5.5 && py[0] < 6.1) && Math.max(...py) < 10.5 && Math.min(...px) + Math.max(...px) > 23.8;
    return laid[key] = all.map(s => {
        if (stiff)
            return { z: s.z, c: onHill(18, 6), p: s.p.map(p => [p[0] - 18, p[1] - 6]) };
        const xs = s.p.map(p => p[0]), ys = s.p.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        const tiny = x1 - x0 < 3.4 && y1 - y0 < 3.4, stripe = tiny && !s.z && y0 >= 5.5 && onHill(xs[0], ys[0]).v < 0.1, small = tiny && !stripe, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
        return { z: s.z, c: small ? onHill(mx, my) : null, p: small ? s.p.map(p => [p[0] - mx, p[1] - my]) : s.p.map(p => { const q = onHill(p[0], p[1]); return stripe ? { u: q.u, v: q.v * 1.4, h: q.h } : q; }) }; // the body is slimmer than the old one, so a stripe runs further down it
    });
}
// a mark hangs over the haunch, unless it is the belly's own
const underHaunch = d => { const y = pieces(d).reduce((a, s) => a.concat(s.p.map(p => p[1])), []); return Math.min(...y) > 9 && Math.max(...y) > 15; };
function markD(d, c, w, uv, below) { // w: the width it is stroked, 0 for none; uv, low: see layOut
    const R = [Math.max(c.t[5][0], c.b[5][0]) + 0.1, (c.t[5][1] + c.b[5][1]) / 2], top = [R, c.b[5]], low = [R, c.t[5]]; // trunkD's rump
    const at = q => {
        const t = along(c.t, q.u, top), e = along(c.b, q.u, low);
        if (q.h <= 0.25) // a stripe from the back starts inside it, or its round end stands up as a bump
            return mixP(t, e, Math.max(q.v, 0.45 * (w || 0) / (Math.hypot(e[0] - t[0], e[1] - t[1]) || 1)));
        const p = t;
        const a = along(c.t, q.u + 0.02, top), x = a[0] - t[0], y = a[1] - t[1], k = Math.hypot(x, y) || 1, nx = y / k, ny = -x / k - 1, m = Math.hypot(nx, ny) || 1; // off the back, half way to straight up
        return [p[0] + nx / m * q.h, p[1] + ny / m * q.h];
    };
    let out = "";
    for (const s of layOut(d, uv, below)) {
        let p;
        if (s.c) {
            const o = s.floor ? [at(s.c)[0], c.floor] : at(s.c), a = along(c.t, s.c.u - 0.05), b = along(c.t, s.c.u + 0.05), x = s.up ? 1 : b[0] - a[0], y = s.up ? 0 : b[1] - a[1], k = (Math.hypot(x, y) || 1) / 0.9;
            const back = s.up && !s.floor ? 0.2 * c.sit : 0; // sitting, what floats leans a little back, clear of the head
            p = s.p.map(q => [o[0] + (q[0] * x - q[1] * y) / k - back * Math.min(0, q[1]), o[1] + (q[0] * y + q[1] * x) / k]);
            if (s.sling) { // from where it is carried standing to along the back, sitting
                const [mx, my, a0] = s.sling, e = along(c.t, slingU - 0.14), f = along(c.t, slingU + 0.14), g = Math.atan2(f[1] - e[1], f[0] - e[0]), r = (g + slingLean - a0) * c.sit, cr = Math.cos(r) * 0.9, sr = Math.sin(r) * 0.9;
                const m = mixP([o[0] + mx * 0.9, o[1] + my * 0.9], [(e[0] + f[0]) / 2 + Math.sin(g) * slingOff, (e[1] + f[1]) / 2 - Math.cos(g) * slingOff], c.sit);
                p = s.p.map(q => [m[0] + (q[0] - mx) * cr - (q[1] - my) * sr, m[1] + (q[0] - mx) * sr + (q[1] - my) * cr]);
            }
        } else
            p = s.p.map(at);
        if (below && p.every(q => q[1] >= c.floor)) // what falls below the belly and has no room (lying) is not there
            continue;
        p = p.map(q => [q[0], Math.min(q[1], c.floor)]); // nothing worn or grown goes under the floor
        out += `M${n2(p[0][0])} ${n2(p[0][1])}`;
        for (let i = 1; i < p.length; i += 3)
            out += `C${n2(p[i][0])} ${n2(p[i][1])} ${n2(p[i + 1][0])} ${n2(p[i + 1][1])} ${n2(p[i + 2][0])} ${n2(p[i + 2][1])}`;
        if (s.z)
            out += "Z";
    }
    return out;
}

// a worn thing (a hat, glasses, a collar) dark enough to sink into a dark ground: a fill whose lightness (HSL) is under
// 0.22 gets a thin warm edge there (CafeCat, the phone's CatView), one rule for every hat, none on a light ground
function edgedWorn(m) {
    const f = /^#([0-9a-f]{6}|[0-9a-f]{8})$/i.exec(m.f || ""); // #rrggbb or Qt's #aarrggbb
    if (!f)
        return false;
    const v = [0, 2, 4].map(i => parseInt(f[1].slice(-6).substr(i, 2), 16) / 255);
    return (Math.max(...v) + Math.min(...v)) / 2 < 0.22;
}
// ---- the head: 13 x 13 of its own pixels, where the skins' faces, hats and collars are drawn, worn at headK ----
const headK = 0.8;
// the live cat asleep (`asleep`) for a look: the head lies only as low as what hangs from it (a scarf's ends, a bell) still clears the floor
function asleepFor(marks) {
    const c = trunk(0, 0, 0, 0, 0, 1, 1, 1, 0), h = headAt(c);
    let low = -1e9;
    for (const k of ["head", "top", "behind"])
        for (const m of (marks && marks[k]) || [])
            for (const q of pieces(m.d))
                for (const p of q.p) // a curve stays inside its control points
                    low = Math.max(low, turn(p, [6.5, 10], asleep.hr)[1] + (m.s ? (m.w || 0) / 2 : 0));
    return Object.assign({}, asleep, { hy: Math.min(asleep.hy, c.floor - h[1] - low * headK) });
}
function headAt(c) {
    const P = c.P || CAT, up = Math.max(c.sf, folds(P) ? 0 : c.sit), S = shapes[P.body.shape]; // bedded down, its neck holds its head up as a cat's sat up
    if (S) { // a build's own trunk carries its head where it says
        const p = mixP(S.head[0], S.head[1], c.sf);
        return [p[0] + (S.head[2][0] - S.head[0][0]) * c.sit, p[1] + (S.head[2][1] - S.head[0][1]) * c.sit + c.floor - 16];
    }
    return [1.3 - 0.4 * c.sf + 1.6 * c.sit + 0.4 * P.head.drop * up, 4.4 + (c.floor - 16) * (1 - c.sf) - 1.3 * c.sf - 4.6 * c.sit - legLift(P) * up - P.body.rear * c.sit + P.head.drop * up + P.head.low * c.sit - (c.held || 0)];
}
const skull = "M3 4.1C4.1 3.1 5.3 2.8 6.6 2.8C8 2.8 9.3 3.2 10.1 4.2C11 5.2 11.6 6.6 11.5 8C11.4 9 10.9 9.7 10.2 10.2C9.7 10.7 9 10.9 8.3 11.1C7.4 11.7 6.4 12 5.3 11.95C4 11.9 3 11.3 2.5 10.4C1.8 9.6 1.4 8.6 1.5 7.4C1.6 6 2.2 4.8 3 4.1Z";
// its outline without the crown between the ears (a pale coat's edge: its ends go under the ears, no dash left between them)
const skullRim = "M10.1 4.2C11 5.2 11.6 6.6 11.5 8C11.4 9 10.9 9.7 10.2 10.2C9.7 10.7 9 10.9 8.3 11.1C7.4 11.7 6.4 12 5.3 11.95C4 11.9 3 11.3 2.5 10.4C1.8 9.6 1.4 8.6 1.5 7.4C1.6 6 2.2 4.8 3 4.1";
// cheek pouches (a plan's head.pouch, k): the skull's outline swollen round at the lower cheeks, in front and under the
// jaw, as the skull, its edge, the shade under the cheek and what is worn round the neck go through it (before snoutD);
// 0 leaves them as they are
function pouchD(d, k) {
    if (!k)
        return d;
    return mapD(d, p => {
        const x = p[0] - 6.5, y = p[1] - 7.4, l = Math.hypot(x, y) || 1, near = Math.hypot(p[0] - 7.6, p[1] - 11.6), far = Math.hypot(p[0] - 2.3, p[1] - 10.2);
        const g = k * (1.1 * Math.exp(-near * near / 3.4) + 1.2 * Math.exp(-far * far / 3));
        return [p[0] + x / l * g, p[1] + y / l * g];
    });
}
// only its face's edge, from the jaw round the front to the brow (a build with its own trunk: the rest of it is inside the body)
const faceRim = "M2.5 10.4C1.8 9.6 1.4 8.6 1.5 7.4C1.6 6 2.2 4.8 3 4.1";
const skullOf = H => skulls[H.skull] ? skulls[H.skull].d : skull;
// the skull for a pose: a skull's lying outline (lie) blended in number by number by how far it lies, k (0 up, 1 lying)
function skullAt(H, k) {
    const S = skulls[H.skull];
    if (!S || !S.lie || k <= 0)
        return skullOf(H);
    if (k >= 1)
        return S.lie;
    const b = S.lie.match(/-?\d*\.?\d+/g);
    let i = 0;
    return S.d.replace(/-?\d*\.?\d+/g, a => n2(+a + (b[i++] - a) * k));
}
// the soft shadow on the floor under it: a short build's (shapes shadow) only under it, not a cat's length
function shadowD(P, sit, floor) {
    const S = shapes[P.body.shape];
    const k = folds(P) ? 0 : sit; // bedded down, as long as lying
    return S && S.shadow ? ell(S.shadow[0], floor, S.shadow[1], 0.7) : ell(16 - 1.5 * k, floor, 12 - 4 * k, 0.7);
}
const faceRimOf = H => skulls[H.skull] ? skulls[H.skull].rim : faceRim;
// what is worn over the eyes (glasses) moved with a plan's eyes (head.eyeX, eyeY, eyeGap); a collar under them stays
// where it is, and a hat (a mark wholly above y 6) goes where its head's own skull sets it (skulls hat), its brim over the snout
function eyesOn(d, H) {
    const hat = skulls[H.skull] && skulls[H.skull].hat;
    if (!H.eyeX && !H.eyeY && !H.eyeGap && !hat)
        return d;
    if (hat && pieces(d).every(q => q.p.every(p => p[1] < 6)))
        return mapD(d, p => [p[0] + hat[0], p[1] + hat[1]]);
    const s = x => { x = unit(x); return x * x * (3 - 2 * x); };
    return mapD(d, p => { const w = s((p[1] - 3.6) / 1.4) * s((10 - p[1]) / 1.2); return [p[0] + w * (H.eyeX + (p[0] < 6.2 ? -H.eyeGap : H.eyeGap)), p[1] + w * H.eyeY]; });
}
// whiskers, fanned from the muzzle; a plan's head.whiskerLen draws each that much of its length from its root
const whiskers = "M3 9.3Q1.2 8.4 -0.9 8.5M2.9 9.8Q1 9.7 -0.8 10.4M7.3 9.3Q9.3 8.3 11.6 8.3M7.3 9.8Q9.3 9.6 11.5 10.2";
function whiskersD(k) {
    if (k === 1)
        return whiskers;
    const at = (r, p) => n2(r[0] + (p[0] - r[0]) * k) + " " + n2(r[1] + (p[1] - r[1]) * k);
    return [[[3, 9.3], [1.2, 8.4], [-0.9, 8.5]], [[2.9, 9.8], [1, 9.7], [-0.8, 10.4]], [[7.3, 9.3], [9.3, 8.3], [11.6, 8.3]], [[7.3, 9.8], [9.3, 9.6], [11.5, 10.2]]]
        .map(([r, q, e]) => `M${r[0]} ${r[1]}Q${at(r, q)} ${at(r, e)}`).join("");
}
// the shade behind and under its cheek, the light on its brow, and the muzzle: whisker pads over the chin
const cheek = "M10.6 4.8C11.2 5.7 11.6 6.8 11.5 8C11.4 9 10.9 9.7 10.2 10.2C9.7 10.7 9 10.9 8.3 11.1C7.4 11.7 6.4 12 5.3 11.95C7.5 11.5 9.2 10.6 9.9 9.1C10.6 7.7 10.8 6.3 10.6 4.8Z";
const brow = "M3.6 3.9C4.6 3.2 5.6 3 6.6 3C7.6 3 8.6 3.2 9.4 3.8C8.4 3.7 7.5 3.8 6.5 3.9C5.5 3.9 4.5 3.8 3.6 3.9Z";
const muzzle = "M5 8.9C5.9 8.3 7.3 8.6 7.4 9.7C7.45 10.5 6.9 10.9 6.3 11C6.1 11.5 5.6 11.75 5 11.75C4.3 11.75 3.8 11.5 3.7 11C3 10.9 2.5 10.4 2.6 9.7C2.7 8.6 4.1 8.3 5 8.9Z";
// the face turned three-quarters toward where it goes: its features lie on a ball (the skull) that turns yaw degrees,
// the muzzle standing forward of it, so the far eye narrows and slides toward the far cheek and the near cheek widens.
// The skull's outline, the ears and what stands above the head (hats) stay as they are; whiskers ride the ball's edge
const parsed = {}, turned = {};
let turnedN = 0;
function yawD(d, yaw) {
    const k = Math.round(yaw);
    if (!k || !d || d === none)
        return d;
    const key = k + d;
    if (turned[key])
        return turned[key];
    if (++turnedN > 3000) { // a cache, not a leak: a rainbow or a long session draws many
        for (const n in turned)
            delete turned[n];
        turnedN = 0;
    }
    const a = k * Math.PI / 180, cx = 6.5, cy = 7.2, R = 5.4;
    const f = p => {
        const ry = Math.max(-1, Math.min(1, (p[1] - cy) / R)), r = R * Math.sqrt(1 - ry * ry), dx = p[0] - cx;
        const u = r > 0.01 ? Math.max(-1, Math.min(1, dx / r)) : 0, t = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, Math.asin(u) - a));
        const nose = 1.1 * Math.exp(-dx * dx / 5 - (p[1] - 9.8) * (p[1] - 9.8) / 2.6);
        return [cx + r * Math.sin(t) + (dx - r * u) - nose * Math.sin(a), p[1]];
    };
    const tie = /^M(-?[\d.]+) (-?[\d.]+)M/.exec(d); // a stiff thing (a dial, a medal): a lone point first, and all of it moves as that point does
    if (!tie)
        return turned[key] = mapD(d, f);
    const at = [+tie[1], +tie[2]], by = f(at)[0] - at[0];
    return turned[key] = mapD(d, p => [p[0] + by, p[1]]);
}
// a snout (a plan's head.muzzle, m): the face below the eyes drawn forward and down into a muzzle, its jaw slimmer, so
// a skin's muzzle and masks go with it. The skull, cheek, nose, mouth and the head's marks all go through it, before yawD
const snouted = {};
let snoutedN = 0;
function snoutD(d, m) {
    if (!m || !d || d === none)
        return d;
    const key = m + d;
    if (snouted[key])
        return snouted[key];
    if (++snoutedN > 2000) {
        for (const k in snouted)
            delete snouted[k];
        snoutedN = 0;
    }
    const s = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    return snouted[key] = mapD(d, p => {
        const g = s((10 - p[0]) / 6.5) * s((p[1] - 6.9) / 2.4);
        return [p[0] - 3.4 * m * g, p[1] + m * g * (0.55 - 0.42 * Math.max(0, p[1] - 9.3))];
    });
}
// a nose on a snout (m) and the mouth under it (d, either; nose, the nose they go by): carried whole (the mouth drawn in
// narrower), not warped wide and flat by snoutD, to where the face's old turn (yaw) puts the nose, and for a long snout on to its tip (1.8 - 3.4 m) so
// no bare snout runs on in front of it. A cat's (m 0) turns with its face, as before
const tipped = {};
let tippedN = 0;
function tipD(d, nose, m, yaw) {
    if (!m)
        return yawD(d, yaw);
    const key = m + "|" + Math.round(yaw) + "|" + nose + "|" + d;
    if (tipped[key])
        return tipped[key];
    if (++tippedN > 2000) {
        for (const q in tipped)
            delete tipped[q];
        tippedN = 0;
    }
    const ps = [].concat(...pieces(nose).map(s => s.p)), xs = ps.map(q => q[0]), ys = ps.map(q => q[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), cx = (x0 + x1) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const t = yawD(snoutD(`M${cx} ${cy}L${cx} ${cy}`, m), yaw).match(/-?\d*\.?\d+/g).map(Number), w = Math.min(1, m / 0.6);
    const tx = (1 - w) * t[0] + w * (1.8 - 3.4 * m + 0.15 + (x1 - x0) / 2);
    const k = d === nose ? 1 : 1 - 0.5 * w; // the mouth drawn in to the snout's narrow end
    return tipped[key] = mapD(d, q => [tx + (q[0] - cx) * k, q[1] + t[1] - cy]);
}
// the nose and the mouth under it: a cat's, or a dog's broader nose leather on a longer line to the lip
const noses = { cat: { nose: "M4.2 8.3Q5 8 5.8 8.3Q5.5 9 5 9.2Q4.5 9 4.2 8.3Z", mouth: "M5 9.2V9.7M5 9.7Q4.5 10.4 3.7 10.1M5 9.7Q5.5 10.4 6.4 10.1" },
    dog: { nose: "M3.8 8.15Q4.9 7.6 6.1 8.1Q6.3 8.8 5.6 9.3Q5 9.55 4.4 9.3Q3.7 8.9 3.8 8.15Z", mouth: "M5 9.5V10.1M5 10.1Q4.3 10.7 3.3 10.35M5 10.1Q5.6 10.7 6.5 10.4" },
    // a bear's broad rounded pad; a koala's big leathery spoon down its face; a rabbit's small nose over a split lip;
    // a hedgehog's wet button on the end of its snout
    bear: { nose: "M3.5 8Q5 7.3 6.5 8Q6.7 8.9 5.7 9.55Q5 9.85 4.3 9.55Q3.3 8.9 3.5 8Z", mouth: "M5 9.8V10.4M5 10.4Q4.2 11 3.3 10.6M5 10.4Q5.8 11 6.7 10.6" },
    spoon: { nose: "M3.2 7.1Q5 6.2 6.8 7.1Q7.3 8.7 6.3 10Q5 10.8 3.7 10Q2.7 8.7 3.2 7.1Z", mouth: "M5 10.6V11M5 11Q4.4 11.5 3.7 11.2M5 11Q5.6 11.5 6.3 11.2" },
    bunny: { nose: "M4.3 8.4Q5 8.1 5.7 8.4Q5.5 8.9 5 9.15Q4.5 8.9 4.3 8.4Z", mouth: "M5 9.15V9.7M5 9.7Q4.6 10.25 4 10M5 9.7Q5.4 10.25 6 10" },
    // a capybara's: a broad flat nose across the end of its blunt muzzle, a short split lip over a straight mouth (no smile)
    capy: { nose: "M3 8.2Q5 7.7 7 8.2Q7.1 8.8 6.2 9Q5 9.15 3.8 9Q2.9 8.8 3 8.2Z", mouth: "M5 9.1V9.9M4.2 10.2H5.8" },
    // an axolotl's: no nose to speak of, a wide smile
    smile: { nose: "M4.3 8.6Q4.5 8.4 4.7 8.6Q4.5 8.8 4.3 8.6ZM5.5 8.6Q5.7 8.4 5.9 8.6Q5.7 8.8 5.5 8.6Z", mouth: "M3.8 10.38Q5.74 10.86 7.74 10.02" },
    // a horse's in profile (a unicorn's, a kirin's): one nostril on the end of its muzzle over a short mouth
    steed: { nose: "M3.8 8.6Q4.5 8.1 5 8.7Q4.4 9.1 3.8 8.6Z", mouth: "M3.6 10.4Q4.4 10.6 5.2 10.4" },
    // a griffin's: an eagle's beak, hooked down well out in front of its face
    hook: { nose: "M6.4 7.6Q5 6.8 3.2 7.1Q0.8 7.5 -0.3 9.5Q-0.7 10.7 -0.1 11.5Q0.3 10.5 1 10.2Q3.4 9.8 5.5 9.8Q6.6 9.2 6.4 7.6Z", mouth: "M5.3 9.75Q3.6 9.6 1 10.2" },
    // a koi's: full lips at the front of its head, a barbel hung from each corner of the mouth
    koi: { nose: "M1.6 7.6Q0.6 7.8 0.5 8.6Q0.6 9.4 1.5 9.5Q1.2 10.1 1.1 11.2Q1.5 10.4 1.9 10Q2.1 9.7 2.5 9.4Q2.8 10.2 3.4 10.8Q3.2 10 3.2 9.4Q3 8.6 2.6 8.4Q2.4 7.8 1.6 7.6Z", mouth: "M0.7 8.6Q1.5 8.5 2.3 8.7" },
    // a bird's hooked beak; a horse's two nostrils on the end of its long face; a dragon's flared slits over a long grin
    beak: { nose: "M2.9 7.4Q5 6.7 7 7.5Q6.6 8.6 5.2 9.4Q3.6 10.3 2.4 11.4Q2.3 9.9 2.6 8.7Q2.6 7.9 2.9 7.4Z", mouth: "M3.2 10.4Q4.6 9.8 6.2 8.4" },
    horse: { nose: "M3.3 8.7Q3.8 8 4.4 8.6Q4.1 9.1 3.3 8.7ZM5.7 8.6Q6.3 8 6.8 8.7Q6 9.1 5.7 8.6Z", mouth: "M3.6 10.5Q5.1 11.2 6.6 10.5" },
    snout: { nose: "M3.5 8.4Q4 7.7 4.8 8.2Q4.2 8.3 3.9 8.7ZM5.3 8.2Q6.1 7.7 6.6 8.4L6.2 8.7Q6 8.3 5.3 8.2Z", mouth: "M1.4 9.4Q2.6 10.2 5 10.3Q7.4 10.2 8.8 9.3M2.2 9.9L2.5 10.4M7.9 9.9L7.6 10.4" },
    button: { nose: "M3.9 8.5Q3.9 7.75 4.85 7.75Q5.8 7.75 5.8 8.5Q5.8 9.3 4.85 9.3Q3.9 9.3 3.9 8.5Z", mouth: "M4.85 9.3V9.6M4.85 9.6Q4.4 9.95 3.9 9.8" } };
// a fox's eyes (a plan's head.slant, k): narrower, their outer corners turned up
const slanted = {};
let slantedN = 0;
function slantD(d, k) {
    if (!k || !d || d === none)
        return d;
    const key = k + d;
    if (slanted[key])
        return slanted[key];
    if (++slantedN > 2000) {
        for (const q in slanted)
            delete slanted[q];
        slantedN = 0;
    }
    return slanted[key] = mapD(d, p => {
        const left = p[0] < 6.2, cx = left ? 4.3 : 8.1, x = p[0] - cx, y = (p[1] - 6.6) * (1 - 0.28 * k), a = (left ? 16 : -16) * k * Math.PI / 180;
        return [cx + x * Math.cos(a) - y * Math.sin(a), 6.6 + x * Math.sin(a) + y * Math.cos(a)];
    });
}
// eyeLayers' paths, slanted
function slantEyes(e, k) {
    return k ? { line: slantD(e.line, k), iris: slantD(e.iris, k), pupil: slantD(e.pupil, k), shine: slantD(e.shine, k) } : e;
}
// and by a plan's head: slanted, each eye scaled about its own middle (eyeK), a round pupil for a round eye
function planEyes(e, H) {
    e = slantEyes(e, H.slant);
    if (H.eyes === 1) { // a head in profile: only the near eye, every piece of the far one dropped (each starts right of x 6.2)
        const near = d => (d.match(/M[^M]*/g) || []).filter(s => parseFloat(s.slice(1)) < 6.2).join("") || none;
        const one = { line: near(e.line), iris: near(e.iris), pupil: near(e.pupil), shine: near(e.shine) };
        // a wink of the far eye closes the near one: a wink that shows nothing would look missed
        e = e.line !== none && one.line === none && one.iris !== none ? { line: slantD("M3.4 6.6Q4.3 7.5 5.2 6.6", H.slant), iris: none, pupil: none, shine: none } : one;
    }
    if (H.eyeK === 1 && H.eye !== "round" && !H.eyeX && !H.eyeY && !H.eyeGap)
        return e;
    const f = (d, rx, ry) => d === none ? d : mapD(d, p => { const cx = p[0] < 6.2 ? 4.3 : 8.1; return [cx + (p[0] - cx) * H.eyeK * rx + H.eyeX + (cx < 6.2 ? -H.eyeGap : H.eyeGap), 6.6 + (p[1] - 6.6) * H.eyeK * ry + H.eyeY]; });
    const r = H.eye === "round";
    return { line: f(e.line, 1, 1), iris: f(e.iris, 1, r ? 1.05 : 1), pupil: f(e.pupil, r ? 1.5 : 1, r ? 0.85 : 1), shine: f(e.shine, 1, 1) };
}
// what of path d lies inside the convex outline o, in short straight lines (Sutherland-Hodgman, each curve in 6 steps)
function clipD(d, o) {
    const pts = s => {
        const q = [s.p[0]];
        for (let i = 1; i < s.p.length; i += 3)
            for (let k = 1; k <= 6; k++) {
                const t = k / 6, u = 1 - t;
                q.push([0, 1].map(n => u * u * u * s.p[i - 1][n] + 3 * u * u * t * s.p[i][n] + 3 * u * t * t * s.p[i + 1][n] + t * t * t * s.p[i + 2][n]));
            }
        return q;
    };
    // the outline's hull (a limb dips in a hair where its round end meets its side, and one dent's line would cut
    // across it), counter-clockwise, no point twice
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = ps => ps.reduce((h, p) => {
        while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0)
            h.pop();
        return h.concat([p]);
    }, []).slice(0, -1);
    const all = pts(pieces(o)[0]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), box = half(all).concat(half(all.reverse())), m = box.length;
    let out = "";
    for (const s of pieces(d)) {
        let poly = pts(s);
        for (let i = 0; i < m && poly.length > 2; i++) {
            const a = box[i], b = box[(i + 1) % m], side = p => cr(a, b, p);
            const next = [];
            poly.forEach((p, k) => {
                const q = poly[(k + 1) % poly.length], sp = side(p), sq = side(q);
                if (sp >= 0)
                    next.push(p);
                if (sp >= 0 !== sq >= 0)
                    next.push(mixP(p, q, sp / (sp - sq)));
            });
            poly = next;
        }
        if (poly.length > 2)
            out += "M" + poly.map(p => n2(p[0]) + " " + n2(p[1])).join("L") + "Z";
    }
    return out;
}
// a path with every point moved by f
function mapD(d, f) {
    let out = "";
    for (const s of parsed[d] ?? (parsed[d] = pieces(d))) {
        const q = s.p.map(f);
        out += `M${n2(q[0][0])} ${n2(q[0][1])}`;
        for (let i = 1; i < q.length; i += 3)
            out += `C${n2(q[i][0])} ${n2(q[i][1])} ${n2(q[i + 1][0])} ${n2(q[i + 1][1])} ${n2(q[i + 2][0])} ${n2(q[i + 2][1])}`;
        if (s.z)
            out += "Z";
    }
    return out;
}
// a pointed ear with a bowed outer edge and a rounded tip, from the skins' three-cornered one; other ears as they are
function earD(d) {
    const m = /^M(\S+) (\S+)L(\S+) (\S+)L(\S+) (\S+)Z$/.exec(d);
    if (!m)
        return d;
    const [ax, ay, tx, ty, bx, by] = m.slice(1).map(Number), out = (px, py, k) => { // a bow outward from the ear's middle
        const mx = (px + tx) / 2, my = (py + ty) / 2, cx = (ax + bx + tx) / 3, cy = (ay + by + ty) / 3, l = Math.hypot(mx - cx, my - cy) || 1;
        return [n2(mx + (mx - cx) / l * k), n2(my + (my - cy) / l * k)];
    };
    const size = Math.hypot(ax - bx, ay - by) / 4, p = out(ax, ay, 0.75 * size), q = out(bx, by, 0.6 * size);
    const near = (x, y) => [n2(tx + (x - tx) * 0.12), n2(ty + (y - ty) * 0.12)], u = near(ax, ay), v = near(bx, by);
    return `M${ax} ${ay}Q${p[0]} ${p[1]} ${u[0]} ${u[1]}Q${tx} ${ty} ${v[0]} ${v[1]}Q${q[0]} ${q[1]} ${bx} ${by}Z`;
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
    // a cardboard box seen from the side and a little above, its bottom on the floor (y 3.5): the near end flap folded out
    // and down, the far one standing open, the front flap folded down over the front, its far end in shade; a strip of tape
    box: [{ f: "#c4955f", s: "#8a6238", w: 0.3, d: "M-8.5 -1.2H8.5V3.5H-8.5ZM8.5 -1.2L10.1 -2.3V2.5L8.5 3.5Z" + "M-8.5 -1.2L-11.9 0.3L-11.6 1.3L-8.5 -0.1ZM8.5 -1.2L10.4 -4.8L11.2 -4.4L10.1 -2.3Z" },
        { f: "#e0bb86", s: "#8a6238", w: 0.25, d: "M-8.5 -1.2H8.5L8.9 0.7H-8.9ZM-1 0.7H1V2.4H-1Z" },
        { f: "#808a6238", d: "M8.5 -1.2L10.1 -2.3V2.5L8.5 3.5ZM-8.5 -1.2L-11.9 0.3L-11.6 1.3L-8.5 -0.1Z" }],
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
    // the toy's oval (ToyArt portal) laid in the floor: its blue rim alight, and through it the same warm room
    portal: [{ f: "#e4b47c", s: "#0e5cc0", w: 1, d: ell(0, 0, 4.9, 1.5) }, { s: "#2c9cff", w: 0.66, d: ell(0, 0, 4.9, 1.5) },
        { s: "#a8e8ff", w: 0.2, d: ell(0, 0, 4.85, 1.46) + "M-5.5 -0.5Q-5.1 -1.6 -3.6 -1.95M5.5 0.5Q5.1 1.6 3.6 1.95M2.4 -2Q4 -1.95 4.9 -1.25M-2.4 2Q-4 1.95 -4.9 1.25" }],
    roar: [{ s: cream, w: 0.9, d: "M0 -2Q-1.4 0 0 2M-1.6 -3Q-3.4 0 -1.6 3" }, { s: ink, w: 0.4, d: "M0 -2Q-1.4 0 0 2M-1.6 -3Q-3.4 0 -1.6 3" }],
    mochi: [{ f: "#fbf6ee", s: "#e0d4c4", w: 0.25, d: ell(0, 0, 2.2, 1.3) }, { f: "#ffffff", d: ell(-0.6, -0.4, 0.6, 0.3) }],
    paint: [{ f: "#4b84b6", d: ell(-1, 0, 0.7, 0.5) }, { f: "#d64541", d: ell(0.6, -0.6, 0.6, 0.45) }, { f: "#f2c14e", d: ell(0.8, 0.7, 0.6, 0.45) }],
    // the sets' and the levels' own
    candy: [{ f: "#d64541", d: "M-2.6 -1L-1.2 0L-2.6 1ZM2.6 -1L1.2 0L2.6 1Z" }, { f: "#f4ead8", s: "#d64541", w: 0.3, d: ell(0, 0, 1.3, 1.1) }, { s: "#d64541", w: 0.35, d: "M-0.8 -0.6Q0 0.4 0.8 -0.6" }],
    croissant: [{ f: "#d9a050", s: "#9c6a2a", w: 0.3, d: "M-3 0.8Q-2.4 -2 0 -2Q2.4 -2 3 0.8Q1.6 0 0 0.2Q-1.6 0 -3 0.8Z" }, { s: "#9c6a2a", w: 0.3, d: "M-1.4 -1.6L-1 0.1M0 -2L0 0.2M1.4 -1.6L1 0.1" }],
    // falling green code: a glyph of it
    glyph: [{ s: "#3ae070", w: 0.45, d: "M-1.2 -1.8H1.2M0 -1.8V1.8M-1.2 0.2L1.2 1.4" }],
    // a blue police box, its lamp on top
    policebox: [{ f: "#1e4a8a", d: "M-1.6 -2.2H1.6V2.6H-1.6Z" }, { f: "#163a6e", d: "M-1.9 -2.6H1.9V-2H-1.9Z" }, { f: "#f0f0e8", d: "M-0.4 -3.4H0.4V-2.6H-0.4Z" }, { s: "#c8d8f0", w: 0.25, d: "M-1 -1.2H-0.2V0H-1ZM0.2 -1.2H1V0H0.2Z" }, { s: "#163a6e", w: 0.25, d: "M0 -2V2.6M-1.6 0.8H1.6" }],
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
