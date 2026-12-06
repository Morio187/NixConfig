const fs = require("fs"), assert = require("assert");
const S = new Function(fs.readFileSync(__dirname + "/../../modules/bar/Skins.js", "utf8").replace(".pragma library", "") + ";return {ROAST,roast}")();
// 11 plain: 10 go, one plain stays, one shiny comes
assert.deepStrictEqual(S.roast({ a: 11 }, {}, "a"), { owned: { a: 2 }, shinies: { a: 1 } });
// 10 plain: the one kept would go too
assert.strictEqual(S.roast({ a: 10 }, {}, "a"), null);
// 11 copies, 5 of them shiny: only 6 plain, not enough
assert.strictEqual(S.roast({ a: 11 }, { a: 5 }, "a"), null);
// shinies already there stay; other skins untouched
assert.deepStrictEqual(S.roast({ a: 13, b: 4 }, { a: 1 }, "a"), { owned: { a: 4, b: 4 }, shinies: { a: 2 } });
assert.strictEqual(S.roast({}, {}, "a"), null);
console.log("ok");
