// Money.repair: the save repair that runs on every load must never hang or invent beans.
const fs = require("fs"), path = require("path"), a = require("assert");
const M = new Function(fs.readFileSync(path.join(__dirname, "../../services/Money.js"), "utf8").replace(/^\.pragma.*$/m, "") + ";return {repair, WRAP}")();
const W = M.WRAP;
a.deepStrictEqual(M.repair(5, 100, { d: 100 }), { beans: 5, earned: 100, fixed: false }, "correct: unchanged");
a.deepStrictEqual(M.repair(5, 3e9 - W, { d: 3e9 }), { beans: 5, earned: 3e9, fixed: true }, "earned wrapped once");
a.deepStrictEqual(M.repair(5, 7.8e9 - 2 * W, { d: 7e9, e: 0.8e9 }), { beans: 5, earned: 7.8e9, fixed: true }, "earned wrapped twice");
a.deepStrictEqual(M.repair(-100, 50, {}), { beans: W - 100, earned: 50, fixed: true }, "negative wallet");
a.deepStrictEqual(M.repair(5, 100, { d: "100", e: "9999999999999" }).earned <= 100 + 3 * W, true, "string days: capped");
const t = Date.now(); M.repair(5, 100, { d: "1e300" }); a.ok(Date.now() - t < 50, "no hang on a huge log");
a.deepStrictEqual(M.repair(5, 100, { d: "abc" }), { beans: 5, earned: 100, fixed: false }, "unreadable day: no change");
a.deepStrictEqual(M.repair(5, 100, undefined), { beans: 5, earned: 100, fixed: false }, "no log");
a.deepStrictEqual(M.repair(5, 100, { d: Infinity }), { beans: 5, earned: 100, fixed: false }, "infinite log: skipped");
console.log("money ok");
