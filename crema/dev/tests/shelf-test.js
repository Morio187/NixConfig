// back room shelf: old one-piece saves migrate, round trips keep every piece, placing respects spots and rim width
const fs = require("fs"), assert = require("assert");
const C = new Function(fs.readFileSync(__dirname + "/../../services/Club.js", "utf8").replace(".pragma library", "") + ";return {furniture,spots,shelf,fits,placeAll,migrate}")();
const old = { furniture: ["yarn", "box", "crown"], placed: "box", second: "luna", jar: 120, jarFresh: 3, fishAt: 1700000000000, beans: 999, xp: 4200 };
const got = C.migrate(JSON.parse(JSON.stringify(old)));
assert.deepStrictEqual(got.shelf, ["box"]);
assert.strictEqual(got.v, 2);
for (const k of Object.keys(old)) if (k !== "placed") assert.deepStrictEqual(got[k], old[k], k);
assert.deepStrictEqual(C.migrate({ furniture: [], placed: "" }).shelf, []); // nothing out stays nothing out
// round trip: save → load → migrate keeps every piece, and a v2 save is left alone
const saved = JSON.parse(JSON.stringify({ ...got, shelf: ["box", "yarn", "crown"] }));
assert.deepStrictEqual(C.migrate(saved).shelf, ["box", "yarn", "crown"]);
// fits: no doubles, at most `spots`, the rim never overflows
const ids = C.furniture.map(f => f.id);
assert(!C.fits(["yarn"], "yarn"));
assert(!C.fits([], "nope"));
const small = C.furniture.filter(f => 2 * f.w * f.s + 3 <= C.shelf / (C.spots + 1)).map(f => f.id);
assert(small.length > C.spots, "enough small pieces to fill every spot");
assert(!C.fits(small.slice(0, C.spots), small[C.spots]));
const width = out => out.reduce((n, id) => { const f = C.furniture.find(x => x.id === id); return n + 2 * f.w * f.s + 3; }, 0);
for (const f of C.furniture) assert(C.fits([], f.id), f.id + " fits alone");
const all = C.placeAll([], ids);
assert(all.ids.length <= C.spots && width(all.ids) <= C.shelf);
assert.strictEqual(all.ids.length + all.skipped, ids.length);
assert.deepStrictEqual(C.placeAll(["box"], ["box"]), { ids: ["box"], skipped: 0 }); // nothing left: no change
console.log("shelf ok", all.ids.join(","), "skipped", all.skipped);
