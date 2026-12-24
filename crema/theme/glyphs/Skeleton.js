.pragma library

// The meanings the looks with a hand of their own (house, Great hall's nib, Light cycle's circuit) still took from
// Material Symbols, drawn once as skeletons; each look's pen draws them in its hand (pen(set, name, size)). A look's
// own drawing of a name (House.js, Nib.js, Circuit.js) comes first; then the skeleton in its pen; then Material.
// A skeleton is the idea only: where the lines run, on the 24 px grid, straight runs at 0, 45 or 90 degrees where it can.
// It names no width, ends, corners or fill: that is the pen's.
//   [x, y, x, y, …, {a: […]}, …]  an open line through the points; an arc in it continues the line
//   {z: [x, y, …]}                 a closed outline (its corners are the pen's: rounded, sharp or chamfered)
//   {a: [cx, cy, r, from, to]}     an arc, degrees clockwise from three o'clock, to > from
//   {o: [cx, cy, r]}               a circle            {dot: [x, y]}   a dot
// Keys: d the lines; faint what is not reached (a level); fill the one solid accent; cut a line (x1, y1, x2, y2) the
// drawing is cut back from on both sides, so a slash over it reads; s a simpler skeleton at small sizes.
// x: the circuit's own form of a skeleton where routing would bend it (free: runs left as drawn).
// Off is one rule everywhere: the thing at full strength, the slash through it, a gap cut where the slash crosses.

function R(x, y, w, h) { return { z: [x, y, x + w, y, x + w, y + h, x, y + h] }; }
var SLASH = [4, 4, 20, 20];
// the wifi fan over its point (house draws its own)
function fan(r) { return { a: [12, 19.5, r, 225, 315] }; }
var FAN = [fan(4.5), fan(8.75), fan(13)];
var BT = [7, 7, 16.5, 16.5, 12, 21, 12, 3, 16.5, 7.5, 7, 17];
var SPEAKER = { z: [3, 9, 7, 9, 12, 4.5, 12, 19.5, 7, 15, 3, 15] };
function wave(r) { return { a: [12, 12, r, -45, 45] }; }
var BELL = [[6, 17, 6, 11, { a: [12, 11, 6, 180, 360] }, 18, 17], [4, 17, 20, 17], [10, 20.5, 14, 20.5], [12, 3, 12, 5]];
var MIC = [[9, 11, 9, 6, { a: [12, 6, 3, 180, 360] }, 15, 11, { a: [12, 11, 3, 0, 180] }], [{ a: [12, 11, 6.5, 0, 180] }], [12, 17.5, 12, 21], [8.5, 21, 15.5, 21]];

var skeletons = {
    // ---- the bar ----
    wifi: { d: FAN, fill: [{ dot: [12, 19.5] }] },
    wifi_2_bar: { d: FAN.slice(0, 2), faint: FAN.slice(2), fill: [{ dot: [12, 19.5] }] },
    wifi_1_bar: { d: FAN.slice(0, 1), faint: FAN.slice(1), fill: [{ dot: [12, 19.5] }] },
    wifi_off: { d: FAN.concat([{ dot: [12, 19.5] }]), cut: SLASH, s: { d: FAN.slice(1).concat([{ dot: [12, 19.5] }]), cut: SLASH } },
    // on a network that has no internet: the fan, and a cross where the signal should go on
    signal_wifi_off: { d: FAN.slice(1).concat([[16.5, 15.5, 20.5, 19.5], [20.5, 15.5, 16.5, 19.5]]), fill: [{ dot: [12, 19.5] }] },
    // looking for networks: the fan's outer arcs over a lens
    wifi_find: { d: [fan(8.75), fan(13), { o: [12, 17, 2.5] }, [13.8, 18.8, 16.5, 21.5]] },
    // wired: three boxes on one wire
    lan: { d: [R(9.5, 3, 5, 4.5), R(3.5, 16.5, 5, 4.5), R(15.5, 16.5, 5, 4.5), [12, 7.5, 12, 12], [6, 16.5, 6, 12, 18, 12, 18, 16.5]] },
    bluetooth: { d: [BT] },
    bluetooth_connected: { d: [BT], fill: [{ dot: [3.5, 12] }, { dot: [20.5, 12] }] },
    bluetooth_disabled: { d: [BT], cut: SLASH },
    bluetooth_searching: { d: [[4, 7, 13.5, 16.5, 9, 21, 9, 3, 13.5, 7.5, 4, 17], { a: [13, 12, 4.5, -40, 40] }, { a: [13, 12, 8, -40, 40] }] },
    volume_up: { d: [SPEAKER, wave(4), wave(8)] },
    volume_down: { d: [SPEAKER, wave(4)], faint: [wave(8)] },
    volume_mute: { d: [SPEAKER], faint: [wave(4), wave(8)] },
    volume_off: { d: [SPEAKER, [15.5, 9.5, 20.5, 14.5], [20.5, 9.5, 15.5, 14.5]] },
    notifications: { d: BELL },
    notifications_active: { d: BELL.concat([{ a: [12, 11, 9.5, 195, 230] }, { a: [12, 11, 9.5, 310, 345] }]),
        s: { d: BELL.slice(0, 2).concat([{ a: [12, 11, 9.5, 195, 230] }, { a: [12, 11, 9.5, 310, 345] }]) } },
    notifications_off: { d: BELL, cut: SLASH },
    // a keyboard: a wide case, two rows of keys and the space bar (three dots over a bar read as a face)
    keyboard: { d: [R(1.5, 5, 21, 14), [7.5, 15.5, 16.5, 15.5]], fill: [5.5, 9.5, 14.5, 18.5].map(function (x) { return { dot: [x, 8.75] }; })
        .concat([7.5, 12, 16.5].map(function (x) { return { dot: [x, 12.25] }; })) },
    // a receipt (the bar's unseen tickets): its torn foot in 45 degree teeth, two lines
    // a till receipt: torn zigzag at both ends, its lines and a short total (one torn end read as a scroll)
    receipt_long: { d: [{ z: [4, 5, 6, 3, 8, 5, 10, 3, 12, 5, 14, 3, 16, 5, 18, 3, 20, 5, 20, 19, 18, 21, 16, 19, 14, 21, 12, 19, 10, 21, 8, 19, 6, 21, 4, 19] }, [7.5, 9, 16.5, 9], [7.5, 12, 16.5, 12], [12, 15, 16.5, 15]] },
    smartphone: { d: [R(6.5, 2.5, 11, 19), [10.5, 18.5, 13.5, 18.5]] },
    // a pencil: its tip marked off by a line, the lead solid
    draw: { d: [{ z: [16, 3.5, 20.5, 8, 9, 19.5, 4.5, 19.5, 4.5, 15] }, [14, 5.5, 18.5, 10], [7.5, 12, 12, 16.5]], fill: [{ z: [4.5, 17, 7, 19.5, 4.5, 19.5] }],
        // the circuit's: a long pencil, its tip a sharp point (a right-angle tip chamfers into a pill), the line under it
        x: { free: true, d: [{ z: [16, 2, 20, 6, 10, 16, 4, 18, 6, 12] }, [6, 12, 10, 16], [13.5, 4.5, 17.5, 8.5], [3, 21, 21, 21]], fill: [{ z: [4.8, 15.6, 6.4, 16.8, 4, 18] }] } },
    apps: { d: [R(3, 3, 7, 7), R(14, 3, 7, 7), R(3, 14, 7, 7), R(14, 14, 7, 7)] }, // four squares, wide gaps (close ones read as a die)
    // a lightning bolt: its long edges at 45 degrees and its short ones upright, so every pen draws the same bolt
    // the circuit keeps the classic silhouette (free: its runs not routed onto the grid)
    bolt: { d: [{ z: [15, 2.5, 6.5, 11, 11, 11, 11, 21.5, 19, 13.5, 15, 13.5] }], x: { free: true, d: [{ z: [14, 2.5, 6, 13.5, 11.5, 13.5, 10, 21.5, 18, 10.5, 12.5, 10.5] }] } },
    music_note: { d: [{ o: [8.5, 17.5, 3] }, [11.5, 17.5, 11.5, 3.5, 17, 9]] },
    // play, skip: the triangle about as wide as tall (a narrow one read as a D); x: the circuit's own form, a pointed
    // plate whose edges stay on its 45/90 grid
    play_arrow: { d: [{ z: [5.5, 4, 20, 12, 5.5, 20] }], x: { free: true, d: [{ z: [5.5, 4, 20, 12, 5.5, 20] }] } },
    pause: { d: [R(6, 5, 4, 14), R(14, 5, 4, 14)] }, // bars, not hairlines: the weight of play beside it
    skip_next: { d: [{ z: [4, 5, 15, 12, 4, 19] }, [18.5, 5, 18.5, 19]], x: { free: true, d: [{ z: [4, 5, 15, 12, 4, 19] }, [18.5, 5, 18.5, 19]] } },
    skip_previous: { d: [{ z: [20, 5, 9, 12, 20, 19] }, [5.5, 5, 5.5, 19]], x: { free: true, d: [{ z: [20, 5, 9, 12, 20, 19] }, [5.5, 5, 5.5, 19]] } },
    eject: { d: [{ z: [12, 4, 20, 12, 4, 12] }, [4, 17.5, 20, 17.5]] },
    battery_full: { d: [R(7, 4.5, 10, 17), [10, 2.5, 14, 2.5]], fill: [R(9.5, 7, 5, 12)] },
    battery_saver: { d: [R(7, 4.5, 10, 17), [10, 2.5, 14, 2.5], [12, 10, 12, 16], [9, 13, 15, 13]] },
    mic: { d: MIC },
    mic_off: { d: MIC, cut: SLASH },
    // less motion: a ball and its trail, struck through
    motion_photos_off: { d: [{ o: [14.5, 12, 4.5] }, [3, 9.5, 8, 9.5], [3.5, 14.5, 8, 14.5]], cut: SLASH },
    // a memory chip: a wide package, its notch, pins along both sides (the stick with chips read as a face)
    memory_alt: { d: [R(4, 7, 16, 10), { a: [4, 12, 1.75, -90, 90] }, [7.5, 4.5, 7.5, 7], [10.5, 4.5, 10.5, 7], [13.5, 4.5, 13.5, 7], [16.5, 4.5, 16.5, 7],
        [7.5, 17, 7.5, 19.5], [10.5, 17, 10.5, 19.5], [13.5, 17, 13.5, 19.5], [16.5, 17, 16.5, 19.5]],
        s: { d: [R(4, 7, 16, 10), { a: [4, 12, 1.75, -90, 90] }, [9, 4, 9, 7], [15, 4, 15, 7], [9, 17, 9, 20], [15, 17, 15, 20]] } },
    power_settings_new: { d: [{ a: [12, 13, 8, -60, 240] }, [12, 3, 12, 12]] },
    // ---- panels: the plain marks ----
    check: { d: [[5, 12.5, 9.5, 17, 19, 7.5]] },
    close: { d: [[6, 6, 18, 18], [18, 6, 6, 18]] },
    add: { d: [[12, 5, 12, 19], [5, 12, 19, 12]] },
    remove: { d: [[5, 12, 19, 12]] },
    chevron_left: { d: [[15, 5, 8, 12, 15, 19]] },
    chevron_right: { d: [[9, 5, 16, 12, 9, 19]] },
    expand_less: { d: [[5, 15.5, 12, 8.5, 19, 15.5]] },
    expand_more: { d: [[5, 8.5, 12, 15.5, 19, 8.5]] },
    // leave: the door and the arrow out of it
    logout: { d: [[11, 3.5, 4, 3.5, 4, 20.5, 11, 20.5], [9, 12, 20.5, 12], [16, 7.5, 20.5, 12, 16, 16.5]] },
    // restart: the ring with its arrowhead
    restart_alt: { d: [{ a: [12, 13, 7.5, -90, 200] }, [14.5, 3, 12, 5.5, 14.5, 8]] },
    // reboot into the other system: a four-paned window, a large arrow sweeping over its top right corner (a ring round
    // the window read as a timer, a small hook under it as a grid with a blob)
    boot_other: { d: [R(3, 9, 11, 12), [8.5, 9, 8.5, 21], [3, 15, 14, 15], { a: [14, 10, 6, -150, 0] }, [17.5, 8, 20, 10.5, 22.5, 8]] },
    schedule: { d: [{ o: [12, 12, 9] }, [12, 7, 12, 12, 15.5, 15.5]] },
    home: { d: [{ z: [3.5, 11.5, 12, 3, 20.5, 11.5, 18, 11.5, 18, 20.5, 6, 20.5, 6, 11.5] }, [10, 20.5, 10, 15, 14, 15, 14, 20.5]] },
    info: { d: [{ o: [12, 12, 9] }, [12, 11, 12, 16.5]], fill: [{ dot: [12, 7.75] }] },
    // a warning: the road sign's diamond (45 degree sides, so the circuit pen keeps it whole) and its mark
    warning: { d: [{ z: [12, 2.5, 21.5, 12, 12, 21.5, 2.5, 12] }, [12, 7.5, 12, 13]], fill: [{ dot: [12, 16.25] }],
        // the circuit's: the warning triangle (its diamond read as a road sign, not a warning)
        x: { free: true, d: [{ z: [12, 3, 22, 20.5, 2, 20.5] }, [12, 9, 12, 14]], fill: [{ dot: [12, 17.25] }] } },
    download: { d: [[12, 3.5, 12, 15], [7, 10, 12, 15, 17, 10], [4.5, 20, 19.5, 20]] },
    folder: { d: [{ z: [3, 5, 9.5, 5, 11.5, 7, 21, 7, 21, 19, 3, 19] }, [3, 10, 21, 10]] },
    calendar_month: { d: [R(3.5, 5, 17, 15.5), [3.5, 9.5, 20.5, 9.5], [8, 3, 8, 6.5], [16, 3, 16, 6.5]], fill: [{ dot: [8, 13.5] }, { dot: [12, 13.5] }, { dot: [16, 13.5] }, { dot: [8, 17] }, { dot: [12, 17] }] },
    // ---- the phone's hold menu and control centre (Pens.kt draws them in every pen) ----
    // settings: a gear, eight teeth round its hole (the house's; the nib and the circuit draw their own)
    settings: { d: [{ z: [18.52, 10.07, 21.33, 10.19, 21.33, 13.81, 18.52, 13.93, 17.98, 15.24, 19.88, 17.31, 17.31, 19.88, 15.24, 17.98, 13.93, 18.52, 13.81, 21.33, 10.19, 21.33, 10.07, 18.52, 8.76, 17.98, 6.69, 19.88, 4.12, 17.31, 6.02, 15.24, 5.48, 13.93, 2.67, 13.81, 2.67, 10.19, 5.48, 10.07, 6.02, 8.76, 4.12, 6.69, 6.69, 4.12, 8.76, 6.02, 10.07, 5.48, 10.19, 2.67, 13.81, 2.67, 13.93, 5.48, 15.24, 6.02, 17.31, 4.12, 19.88, 6.69, 17.98, 8.76] }, { o: [12, 12, 3] }] },
    // a painter's palette: its round edge cut in at the thumb, three dabs of paint
    palette: { d: [[{ a: [12, 12, 9, 60, 360] }, 16.5, 14.5, 16.5, 19.8]], fill: [{ dot: [7.5, 10] }, { dot: [11, 6.5] }, { dot: [15.5, 8] }] },
    // a wallpaper: a picture, two hills and a sun
    wallpaper: { d: [R(3, 4, 18, 16), [3, 17, 8.5, 11.5, 13.5, 16.5], [11.5, 14.5, 14.5, 11.5, 21, 18]], fill: [{ dot: [16, 8.5] }] },
    // widgets: three tiles and a fourth turned on its corner (four even squares are the apps)
    widgets: { d: [R(3, 3, 8, 8), R(3, 13, 8, 8), R(13, 13, 8, 8), { z: [17, 2, 22, 7, 17, 12, 12, 7] }] },
    // a gift: the lid, the box, the ribbon down the middle and its bow
    redeem: { d: [R(3, 8, 18, 4), [4.5, 12, 4.5, 21, 19.5, 21, 19.5, 12], [12, 8, 12, 21], [12, 8, 8.5, 4.5, 6.5, 6.5, 9, 8], [12, 8, 15.5, 4.5, 17.5, 6.5, 15, 8]] },
    // a paw: the pad and four toes
    pets: { d: [{ z: [12, 12, 16.5, 16.5, 15, 20, 9, 20, 7.5, 16.5] }], fill: [{ dot: [5.5, 10.5] }, { dot: [9, 6] }, { dot: [15, 6] }, { dot: [18.5, 10.5] }] },
    // tune: three sliders, each knob at another place
    tune: { d: [[3, 6, 12, 6], [17, 6, 21, 6], [14.5, 3.5, 14.5, 8.5], [3, 12, 7, 12], [12, 12, 21, 12], [9.5, 9.5, 9.5, 14.5], [3, 18, 13, 18], [18, 18, 21, 18], [15.5, 15.5, 15.5, 20.5]] },
    // a torch: the wide head, the barrel and its switch
    flashlight_on: { d: [{ z: [6, 2.5, 18, 2.5, 18, 6, 15, 9, 15, 21.5, 9, 21.5, 9, 9, 6, 6] }, [6, 6, 18, 6]], fill: [{ dot: [12, 14] }] },
    // vibrate: the phone shaking, a zigzag either side
    vibration: { d: [R(8, 3.5, 8, 17), [5, 8, 3, 10, 5, 12, 3, 14, 5, 16], [19, 8, 21, 10, 19, 12, 21, 14, 19, 16]] },
    // NFC: the tap's waves going out from one point
    nfc: { d: [{ a: [5, 12, 5, -50, 50] }, { a: [5, 12, 10, -45, 45] }, { a: [5, 12, 15, -40, 40] }], fill: [{ dot: [5, 12] }] },
    // a place: the map pin and the hole in its head
    location_on: { d: [[{ a: [12, 9.5, 6.5, 135, 405] }, 12, 21.5, 7.4, 14.1], { o: [12, 9.5, 2.5] }] },
};

function has(name) {
    return !!skeletons[name];
}
function at(name, size, smallAt) {
    var k = skeletons[name];
    return !k ? null : size <= smallAt && k.s ? k.s : k;
}

// ---- tracing: a skeleton's primitives as points and arcs ----
var T8 = Math.tan(Math.PI / 8);
function n2(v) { return +v.toFixed(2); }
function on(cx, cy, r, deg) { var a = deg * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
// the octagon a circle becomes on a 45/90 grid (its flats r from the centre): the point at an angle
function oct(cx, cy, r, deg) {
    var a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), ac = Math.abs(c), as = Math.abs(s);
    var k = Math.min(ac > 1e-9 ? r / ac : 1e9, as > 1e-9 ? r / as : 1e9, r * (1 + T8) / (ac + as));
    return [cx + k * c, cy + k * s];
}
// an arc on the octagon: its ends and the corners between them
function octArc(cx, cy, r, a0, a1) {
    var p = [oct(cx, cy, r, a0)];
    for (var v = 22.5 + 45 * Math.ceil((a0 - 22.5) / 45 + 1e-6); v < a1 - 1e-6; v += 45)
        p.push(oct(cx, cy, r, v));
    p.push(oct(cx, cy, r, a1));
    return p;
}
// a primitive as a list of steps: [x, y] points, or {arc} for the pens that draw true arcs
function steps(pr) {
    if (Array.isArray(pr)) {
        var out = [];
        for (var i = 0; i < pr.length; i++)
            if (typeof pr[i] === "number") { out.push([pr[i], pr[i + 1]]); i++; }
            else out.push({ arc: pr[i].a });
        return { s: out, closed: false };
    }
    if (pr.z) return { s: steps(pr.z).s, closed: true };
    if (pr.a) return { s: [{ arc: pr.a }], closed: false };
    if (pr.o) return { s: [{ arc: [pr.o[0], pr.o[1], pr.o[2], 0, 360] }], closed: true };
    return null;
}

// ---- the pens ----
// A pen is an engine and its corners (style: the set's rule, Glyphs.js; the house and the sets named here by name):
// house: round ends and joins, outline corners rounded, true arcs, a dot a solid disc
// nib: sharp corners, true arcs (the broad nib makes the thick and thin), a dot one short cut of the nib
// circuit: every arc on the octagon, every run off the 45/90 grid routed like a trace (straight, 45, straight),
//          right-angle corners chamfered, a dot a small square; the trail is snapped to pixels when drawn (Circuit.js);
//          without diagonals (diag false: pixel art) every run off the 0/90 grid goes in steps of one 2-unit cell, on
//          cell centres, corners square, a dot one cell
function style(set, rule) {
    var e = rule && rule.engine || set;
    return { e: e, c: rule && rule.corners || (e === "house" ? "round" : e === "nib" ? "sharp" : "chamfer"), diag: !rule || rule.diag !== false };
}
function corner(st, prev, p, next) {
    var ax = prev[0] - p[0], ay = prev[1] - p[1], bx = next[0] - p[0], by = next[1] - p[1];
    var la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    if (st.c === "sharp" || st.c === "square" || la < 1e-6 || lb < 1e-6) return "L" + n2(p[0]) + " " + n2(p[1]);
    var right = Math.abs(ax * bx + ay * by) / (la * lb) < 0.02;
    // a corner of 2 (1 on a small box: a chamfered 5 px box reads as a ring)
    var r = st.c === "chamfer" && Math.min(la, lb) < 8 ? Math.min(1, la / 4, lb / 4) : Math.min(2, la / 3, lb / 3);
    if (st.c === "chamfer" && !right) return "L" + n2(p[0]) + " " + n2(p[1]);
    var p1 = [p[0] + ax / la * r, p[1] + ay / la * r], p2 = [p[0] + bx / lb * r, p[1] + by / lb * r];
    return "L" + n2(p1[0]) + " " + n2(p1[1]) + (st.c === "round" ? "Q" + n2(p[0]) + " " + n2(p[1]) + " " : "L") + n2(p2[0]) + " " + n2(p2[1]);
}
// a run off the grid, as a trace: straight halves at both ends, the 45 run between
function route(a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], ax = Math.abs(dx), ay = Math.abs(dy);
    if (ax < 1e-6 || ay < 1e-6 || Math.abs(ax - ay) < 1e-6) return [b];
    var d = Math.min(ax, ay), sx = Math.sign(dx), sy = Math.sign(dy);
    var h = ax > ay ? [(ax - d) / 2 * sx, 0] : [0, (ay - d) / 2 * sy];
    var p1 = [a[0] + h[0], a[1] + h[1]], p2 = [p1[0] + d * sx, p1[1] + d * sy];
    return [p1, p2, b];
}
// a run without diagonals: from cell centre to cell centre (odd units) in single-cell steps along 0 and 90 degrees
function cell(v) { return 2 * Math.round((v - 1) / 2) + 1; }
function stairs(a, b) {
    var x = a[0], y = a[1], dx = Math.abs(b[0] - x) / 2, dy = Math.abs(b[1] - y) / 2, sx = Math.sign(b[0] - x), sy = Math.sign(b[1] - y);
    if (!dx || !dy) return [b];
    var out = [], err = dx - dy;
    while (x !== b[0] || y !== b[1]) { // Bresenham over the cells, a diagonal move split in two
        var e2 = 2 * err;
        if (e2 > -dy) { err -= dy; x += 2 * sx; out.push([x, y]); }
        if (e2 < dx) { err += dx; y += 2 * sy; out.push([x, y]); }
    }
    return out;
}
// the corners of a run of points (collinear and repeated points dropped)
function corners(p, closed) {
    var q = p.filter(function (v, i) { return i === 0 || v[0] !== p[i - 1][0] || v[1] !== p[i - 1][1]; });
    if (closed && q.length > 1 && q[0][0] === q[q.length - 1][0] && q[0][1] === q[q.length - 1][1]) q.pop();
    return q.filter(function (v, i) {
        if (!closed && (i === 0 || i === q.length - 1)) return true;
        var u = q[(i + q.length - 1) % q.length], w = q[(i + 1) % q.length];
        return (v[0] - u[0]) * (w[1] - v[1]) - (v[1] - u[1]) * (w[0] - v[0]) !== 0;
    });
}
// a primitive as plain points: circuit arcs on the octagon and runs routed; house and nib arcs sampled every 7.5 degrees
function points(st, t) {
    var pts = [], i;
    for (i = 0; i < t.s.length; i++) {
        var s = t.s[i];
        if (!s.arc) pts.push(s);
        else if (st.e === "circuit") pts = pts.concat(octArc.apply(null, s.arc));
        else {
            var c = s.arc, n = Math.max(2, Math.ceil((c[4] - c[3]) / 7.5));
            for (var k = 0; k <= n; k++) pts.push(on(c[0], c[1], c[2], c[3] + (c[4] - c[3]) * k / n));
        }
    }
    if (st.e !== "circuit" || free && st.diag) return pts;
    var step = st.diag ? route : stairs, full = [];
    if (!st.diag) pts = pts.map(function (v) { return [cell(v[0]), cell(v[1])]; });
    for (i = 0; i < pts.length; i++)
        full = full.concat(i === 0 ? [pts[0]] : step(full[full.length - 1], pts[i]));
    if (t.closed && full.length > 2) {
        var back = step(full[full.length - 1], full[0]);
        full = full.concat(back.slice(0, back.length - 1));
    }
    return st.diag ? full : corners(full, t.closed);
}
// the gap a slash cuts: how far a point is from the cut line, and the runs of a line left outside the gap
var GAP = 2.2;
function off(cut, p) {
    var dx = cut[2] - cut[0], dy = cut[3] - cut[1];
    return Math.abs((p[0] - cut[0]) * dy - (p[1] - cut[1]) * dx) / Math.hypot(dx, dy);
}
function clip(pts, closed, cut) {
    var p = closed ? pts.concat([pts[0]]) : pts, runs = [], run = [];
    for (var i = 1; i < p.length; i++) {
        var a = p[i - 1], b = p[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.25));
        for (var k = i === 1 ? 0 : 1; k <= n; k++) {
            var q = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n];
            if (off(cut, q) >= GAP) { if (k === n || k === 0 || !run.length || off(cut, run[run.length - 1]) >= GAP) run.push(q); }
            else if (run.length) { runs.push(run); run = []; }
        }
    }
    if (run.length) runs.push(run);
    // shortcut: drop the in-between samples of straight runs, keep the ends and corners
    return runs.filter(function (r) { return r.length > 1; }).map(function (r) {
        return r.filter(function (q, j) {
            if (j === 0 || j === r.length - 1) return true;
            var u = r[j - 1], w = r[j + 1];
            return Math.abs((q[0] - u[0]) * (w[1] - q[1]) - (q[1] - u[1]) * (w[0] - q[0])) > 1e-4;
        });
    });
}
function trace(st, pr) {
    var t = steps(pr);
    if (!t) return "";
    var i;
    if (st.e === "circuit")
        return poly(st, points(st, t), t.closed);
    // house and nib: true arcs; outlines made only of points get the pen's corners
    if (t.s.every(function (x) { return !x.arc; }))
        return poly(st, t.s, t.closed);
    var d = "", cur = null;
    for (i = 0; i < t.s.length; i++) {
        var s = t.s[i];
        if (s.arc) {
            var c = s.arc, sweep = c[4] - c[3];
            var a = on(c[0], c[1], c[2], c[3]);
            d += (cur ? "L" : "M") + n2(a[0]) + " " + n2(a[1]);
            if (sweep >= 360) {
                var m = on(c[0], c[1], c[2], c[3] + 180);
                d += "A" + c[2] + " " + c[2] + " 0 0 1 " + n2(m[0]) + " " + n2(m[1]) + "A" + c[2] + " " + c[2] + " 0 0 1 " + n2(a[0]) + " " + n2(a[1]);
                cur = a;
            } else {
                cur = on(c[0], c[1], c[2], c[4]);
                d += "A" + c[2] + " " + c[2] + " 0 " + (sweep > 180 ? 1 : 0) + " 1 " + n2(cur[0]) + " " + n2(cur[1]);
            }
        } else {
            d += (cur ? "L" : "M") + n2(s[0]) + " " + n2(s[1]);
            cur = s;
        }
    }
    return d + (t.closed ? "Z" : "");
}
function poly(st, p, closed) {
    var n = p.length, d = "M" + n2(p[0][0]) + " " + n2(p[0][1]);
    if (closed && st.c !== "sharp" && st.c !== "square" && n > 2) { // start mid-edge so every corner gets its turn
        var m = [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2];
        d = "M" + n2(m[0]) + " " + n2(m[1]);
        for (var k = 1; k <= n; k++)
            d += corner(st, p[k - 1], p[k % n], p[(k + 1) % n]);
        return d + "Z";
    }
    for (var i = 1; i < n; i++)
        d += "L" + n2(p[i][0]) + " " + n2(p[i][1]);
    return d + (closed ? "Z" : "");
}
// a dot in the pen: { key: where it goes, d: its path }
function dot(st, x, y) {
    if (st.e === "house") return { fill: "M" + (x + 1.5) + " " + y + "a1.5 1.5 0 1 1-3 0a1.5 1.5 0 1 1 3 0Z" };
    if (st.e === "nib") return { line: "M" + n2(x - 0.45) + " " + n2(y - 0.75) + "L" + n2(x + 0.45) + " " + n2(y + 0.75) };
    var h = st.diag ? 1.2 : 1; // a lit square about one trail wide (a ring of trail ran keys together); a pixel art cell
    if (!st.diag) x = cell(x), y = cell(y);
    return { fill: "M" + n2(x - h) + " " + n2(y - h) + "L" + n2(x + h) + " " + n2(y - h) + "L" + n2(x + h) + " " + n2(y + h) + "L" + n2(x - h) + " " + n2(y + h) + "Z" };
}
// one list of primitives in a pen: { line, fill } paths
function draw(st, list, solid, cut) {
    var line = "", fill = "";
    (list || []).forEach(function (pr) {
        if (cut && pr.dot) {
            if (off(cut, pr.dot) >= GAP) line += dot(st, pr.dot[0], pr.dot[1]).line || "", fill += dot(st, pr.dot[0], pr.dot[1]).fill || "";
        } else if (cut) {
            var t = steps(pr);
            clip(points(st, t), t.closed, cut).forEach(function (r) {
                if (!st.diag) r = corners(r.map(function (v) { return [cell(v[0]), cell(v[1])]; }), false); // the cut ends on cells
                if (r.length > 1) line += poly(st, r, false);
            });
        } else if (pr.dot) {
            var t = dot(st, pr.dot[0], pr.dot[1]);
            line += t.line || "";
            fill += t.fill || "";
        } else if (solid) { // a solid accent: filled (house, circuit), gilt under its outline (nib); pixel art's runs
            // from cell centre to centre, so its trail fills the outer half cells
            fill += trace(st, pr);
            if (st.e === "nib" || !st.diag) line += trace(st, pr);
        } else
            line += trace(st, pr);
    });
    return { line: line, fill: fill };
}

// a skeleton in a look's pen, in that engine's keys: house { d, faint, fill }, nib { d, gilt, faint }, circuit { d, faint,
// fill }; with a cut, the slash itself goes on top, uncut. rule: the set's (its engine and corners); without one the
// pen is the set's name (house, nib, circuit)
var cache = {}, free = false; // free: the skeleton being drawn keeps its runs off the grid
function pen(set, name, size, smallAt, rule) {
    var k = at(name, size, smallAt || 0), st = style(set, rule);
    if (!k) return null;
    var key = set + "/" + name + "/" + (k === skeletons[name] ? "" : "s");
    if (st.e === "circuit" && k.x) k = k.x;
    free = !!k.free;
    if (cache[key]) return cache[key];
    var d = draw(st, k.d, false, k.cut), f = draw(st, k.faint, false, k.cut), s = draw(st, k.fill, true, k.cut);
    var slash = k.cut ? trace(st, k.cut) : "";
    var out = { d: d.line + s.line + slash, faint: f.line + f.fill };
    if (st.e === "house" || st.e === "circuit") out.fill = d.fill + s.fill;
    else if (st.e === "nib") out.gilt = d.fill + s.fill;
    return cache[key] = out;
}
