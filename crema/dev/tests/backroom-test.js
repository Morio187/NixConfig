const fs = require("fs"), src = fs.readFileSync(__dirname + "/../../services/Club.js", "utf8");
const C = new Function(src.replace(".pragma library", "") + ";return {happyOf, hearts};")();
const assert = require("assert");
const hs = new Set();
for (let d = 1; d <= 28; d++) { const h = C.happyOf(`2026-02-${String(d).padStart(2, "0")}`); assert(h >= 15 && h <= 17); hs.add(h); }
assert.equal(hs.size, 3, "all three hours turn up");
assert.equal(C.happyOf("2026-12-07"), C.happyOf("2026-12-07"));
assert.deepEqual([0, 9, 10, 19, 20, 49, 50, 999].map(C.hearts), [0, 0, 1, 1, 2, 4, 5, 5]);
console.log("backroom ok, 12-07 happy hour", C.happyOf("2026-12-07"));
