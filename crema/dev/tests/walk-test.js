const fs = require("fs");
const src = fs.readFileSync(__dirname + "/../../modules/bar/CatMoves.js", "utf8").replace(/^\.pragma.*$/m, "").replace(/^\.import.*$/mg, "");
const M = new Function(src + ";return {roam, route, roamHome, leap, visit, leave, rest, check};")();
const assert = require("assert");
const ok = (steps, name) => {
    for (const s of steps) {
        for (const k in s) assert(k in M.rest || ["d", "h", "e", "over", "rotAbs"].includes(k), name + ": bad key " + k);
        assert((s.d ?? 200) <= 280, name + ": step too long " + s.d);
    }
};
// two tiled windows below the bar, one far away out of reach
const segs = [{ a: -900, b: -300, y: 40 }, { a: -280, b: 20, y: 40 }, { a: -3000, b: -2500, y: 40 }];
const r = M.route(segs);
assert.strictEqual(r.length, 2, "two reachable tops, got " + r.length);
assert.strictEqual(r[0].land.x, 0, "drops straight onto the window under it");
const s = M.roam(segs);
ok(s, "roam");
const last = s.filter(x => x.bx !== undefined).pop();
assert(Math.abs(last.bx) < 0.01 && Math.abs(last.by + 1.5) < 0.01, "ends home standing: " + JSON.stringify(last));
assert.deepStrictEqual(M.roam([]), [], "no windows, no trip");
assert.deepStrictEqual(M.roam([{ a: -3000, b: -2500, y: 40 }]), [], "out of reach, no trip");
const h = M.roamHome(-200, 38.5);
ok(h, "home");
assert(h.filter(x => x.bx !== undefined).pop().bx === 0);
// over to a screen beside: off this one's end, round its windows, back the same way, ending home
const v = M.visit(segs, -700, 40);
ok(v, "visit");
assert.deepStrictEqual(v.filter(x => x.over !== undefined).map(x => [x.over, x.bx, x.d]), [[true, 40, 0], [false, -700, 0]], "over and back once each");
assert(Math.abs(v.filter(x => x.bx !== undefined).pop().bx) < 0.01, "visit ends home");
assert.deepStrictEqual(M.visit([], -700, 40), [], "nothing to walk over there, no trip");
ok(M.leave(-700, 40), "leave");
assert.deepStrictEqual(M.check(), []);
const ms = s.reduce((t, x) => t + Math.min(x.d ?? 200, 280) + (x.h ?? 0), 0);
console.log("ok: " + s.length + " steps, " + (ms / 1000).toFixed(1) + " s");
