const fs = require("fs"), assert = require("assert");
const S = new Function(fs.readFileSync(__dirname + "/../../services/ScreenTime.js", "utf8").replace(".pragma library", "") + ";return {key,add,clean,prune,total,week,top,span}")();

const today = new Date(2026, 11, 19, 15, 30);
assert.strictEqual(S.key(today), "2026-12-19");
assert.strictEqual(S.key(new Date(2027, 0, 3, 0, 0)), "2027-01-03");

// adding, and idle taken back never below 0
const days = {};
S.add(days, today, "firefox", 59.96);
S.add(days, today, "firefox", 60.04);
S.add(days, today, "kitty", 30);
S.add(days, today, "kitty", -300);
assert.deepStrictEqual(days, { "2026-12-19": { firefox: 120, kitty: 0 } });

// an odd file: only well-formed days and seconds stay
assert.deepStrictEqual(S.clean([]), {});
assert.deepStrictEqual(S.clean(5), {});
assert.deepStrictEqual(S.clean(null), {});
assert.deepStrictEqual(S.clean({ "2026-12-18": { code: 3600, bad: "z", neg: -3 }, "2026-12-19": 5, x: { a: 1 }, "2026-12-17": [] }), { "2026-12-18": { code: 3600 } });
assert.deepStrictEqual(S.clean({ "2026-12-19": { firefox: 120, kitty: 0 } }), { "2026-12-19": { firefox: 120, kitty: 0 } });

// 30 days kept: today and the 29 before; a month edge on the way
for (let i = 0; i < 40; i++)
    S.add(days, new Date(2026, 11, 19 - i), "code", 3600);
S.prune(days, today, 30);
const keys = Object.keys(days).sort();
assert.strictEqual(keys.length, 30);
assert.strictEqual(keys[0], "2026-11-20");
assert.strictEqual(keys[29], "2026-12-19");

// the week: seven days, today last, a missing day is 0
delete days["2026-12-17"];
const w = S.week(days, today);
assert.strictEqual(w.length, 7);
assert.strictEqual(S.key(w[6].d), "2026-12-19");
assert.strictEqual(S.key(w[0].d), "2026-12-13");
assert.strictEqual(w[6].secs, 3600 + 120);
assert.strictEqual(w[4].secs, 0);
// across a year edge
assert.strictEqual(S.key(S.week({}, new Date(2027, 0, 2))[0].d), "2026-12-27");

// top: summed over days, longest first, under a minute left out
const t = S.top([days["2026-12-19"], days["2026-12-18"]], 5);
assert.deepStrictEqual(t, [{ app: "code", secs: 7200 }, { app: "firefox", secs: 120 }]);
assert.strictEqual(S.top([{ a: 1, b: 2, c: 3, d: 400, e: 500, f: 600 }], 2).map(x => x.app).join(), "f,e");

assert.strictEqual(S.span(30), "under a minute");
assert.strictEqual(S.span(42 * 60 + 59), "42 min");
assert.strictEqual(S.span(3 * 3600 + 5 * 60), "3 h 05");
console.log("screentime ok");
