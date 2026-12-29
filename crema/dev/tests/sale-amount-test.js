// Selling only some (Skins.js sellAll and sellShinies with their optional max, the phone's typed amount): commonest tier
// first, then by id; one plain copy and one shiny of each skin, the worn skin and the wishes always stay; no max sells all
const fs = require("fs"), assert = require("assert");
const S = new Function(fs.readFileSync(__dirname + "/../../modules/bar/Skins.js", "utf8").replace(".pragma library", "") + ";return {sellAll,sellShinies,shinyBeans,list,tierOf}")();
const of = (t, i = 0) => S.list.filter(s => s.tier === t && s.pool === "main").map(s => s.id).sort()[i];
const c1 = of("common"), c2 = of("common", 1), r1 = of("rare"), u1 = of("uncommon");
const owned = { [r1]: 4, [c2]: 3, [u1]: 2, [c1]: 5 }, beansOf = id => S.tierOf[S.list.find(s => s.id === id).tier].beans;
const all = S.sellAll(owned, {}, []);
assert.strictEqual(all.n, 4 + 2 + 1 + 3);

// no max, or a max of all of them: the same as before
assert.deepStrictEqual(S.sellAll(owned, {}, [], undefined), all);
assert.deepStrictEqual(S.sellAll(owned, {}, [], all.n), all);
// above the maximum: still only what there is to spare (the bridge refuses a sale that isn't the amount asked)
assert.deepStrictEqual(S.sellAll(owned, {}, [], all.n + 1), all);
assert.deepStrictEqual(S.sellAll(owned, {}, [], 1e15), all);
// 0, or nonsense: nothing goes
for (const m of [0, -3, NaN]) assert.deepStrictEqual(S.sellAll(owned, {}, [], m), { owned, n: 0, beans: 0 }, String(m));
// 1: the first common skin by id
let r = S.sellAll(owned, {}, [], 1);
assert.deepStrictEqual([r.n, r.beans, r.owned[c1], r.owned[c2]], [1, beansOf(c1), 4, 3]);
// 5: the commons all go (4 of c1, then 1 of c2), nothing of a dearer tier
r = S.sellAll(owned, {}, [], 5);
assert.deepStrictEqual([r.n, r.owned[c1], r.owned[c2], r.owned[u1], r.owned[r1]], [5, 1, 2, 2, 4]);
// 7: then the uncommon, the rare last
r = S.sellAll(owned, {}, [], 7);
assert.deepStrictEqual([r.n, r.owned[c2], r.owned[u1], r.owned[r1]], [7, 1, 1, 4]);
assert.strictEqual(r.beans, 6 * 1 + 1 * 2);
// the worn skin and the wishes (keep) and the shinies stay, partial or not
r = S.sellAll({ [c1]: 9, [c2]: 6, [u1]: 3 }, { [c2]: 4 }, [c1], 3);
assert.deepStrictEqual([r.n, r.owned[c1], r.owned[c2], r.owned[u1]], [3, 9, 5, 1], "c1 kept whole, c2 keeps its four shinies and a plain one, then the uncommon");
// the inputs are not changed
assert.deepStrictEqual(owned, { [r1]: 4, [c2]: 3, [u1]: 2, [c1]: 5 });

// shinies: one of each stays, ten times the plain price, the commonest first too
const sh = { [r1]: 3, [c1]: 4 }, ow = { [r1]: 3, [c1]: 6 };
const allSh = S.sellShinies(ow, sh, []);
assert.strictEqual(allSh.n, 2 + 3);
assert.deepStrictEqual(S.sellShinies(ow, sh, [], undefined, allSh.n), allSh);
assert.deepStrictEqual(S.sellShinies(ow, sh, [], undefined, allSh.n + 1), allSh);
assert.strictEqual(S.sellShinies(ow, sh, [], undefined, 0).n, 0);
r = S.sellShinies(ow, sh, [], undefined, 4);
assert.deepStrictEqual([r.n, r.shinies[c1], r.shinies[r1], r.owned[c1], r.owned[r1]], [4, 1, 2, 3, 2]);
assert.strictEqual(r.beans, 3 * S.shinyBeans(c1) + S.shinyBeans(r1));
// one skin's, some of them
r = S.sellShinies(ow, sh, [], r1, 1);
assert.deepStrictEqual([r.n, r.shinies[r1], r.shinies[c1], r.beans], [1, 2, 4, S.shinyBeans(r1)]);
assert.strictEqual(S.sellShinies(ow, sh, [], r1, 5).n, 2, "never the last shiny");
assert.strictEqual(S.sellShinies(ow, sh, [r1], r1, 1).n, 0, "worn or wished: kept");

// very large counts, past 32 bits
const big = { [c1]: 3_000_000_123, [u1]: 1_600_000_001 };
r = S.sellAll(big, {}, [], 3_100_000_000);
assert.deepStrictEqual([r.n, r.owned[c1], r.owned[u1]], [3_100_000_000, 1, 1_600_000_001 - (3_100_000_000 - 3_000_000_122)]);
assert.strictEqual(r.beans, 3_000_000_122 + 2 * (3_100_000_000 - 3_000_000_122));
r = S.sellShinies({ [c1]: 1_600_000_000 }, { [c1]: 1_600_000_000 }, [], c1, 1_599_999_999);
assert.deepStrictEqual([r.n, r.shinies[c1]], [1_599_999_999, 1]);
