const fs = require("fs"), assert = require("assert");
const S = new Function(fs.readFileSync(__dirname + "/../../modules/bar/Skins.js", "utf8").replace(".pragma library", "") + ";return {ROAST,ROASTED,roast,list,tierOf}")();
const a = S.list.find(s => s.tier === "rare").id, pay = Math.round(S.ROAST * S.tierOf.rare.beans * S.ROASTED);
// 11 plain: 10 go for beans, one plain stays; no shiny comes of it
assert.deepStrictEqual(S.roast({ [a]: 11 }, {}, a), { owned: { [a]: 1 }, beans: pay });
assert(pay > S.ROAST * S.tierOf.rare.beans, "roasting beats holding duplicates");
// 10 plain: the one kept would go too
assert.strictEqual(S.roast({ [a]: 10 }, {}, a), null);
// 11 copies, 5 of them shiny: only 6 plain, not enough
assert.strictEqual(S.roast({ [a]: 11 }, { [a]: 5 }, a), null);
// shiny copies are never roasted; other skins untouched
assert.deepStrictEqual(S.roast({ [a]: 13, b: 4 }, { [a]: 1 }, a), { owned: { [a]: 3, b: 4 }, beans: pay });
assert.strictEqual(S.roast({}, {}, a), null);
console.log("ok", pay);
