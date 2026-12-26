// "Sell duplicate shinies" (Skins.js sellShinies): every shiny over the one kept of a skin, 10x a plain duplicate's beans
const fs = require("fs"), assert = require("assert");
const S = new Function(fs.readFileSync(__dirname + "/../../modules/bar/Skins.js", "utf8").replace(".pragma library", "") + ";return {sellShinies,shinyBeans,sellAll,roastAll,tradeCount,SHINY_SOLD,list,tierOf,tiers}")();
const of = t => S.list.find(s => s.tier === t && s.pool === "main").id;
const a = of("rare"), b = of("common");

// the price: 10x what a plain duplicate of its tier sells for, every tier
assert.strictEqual(S.SHINY_SOLD, 10);
for (const t of S.tiers) {
    const s = S.list.find(x => x.tier === t.id);
    if (s) assert.strictEqual(S.shinyBeans(s.id), 10 * S.tierOf[t.id].beans, t.id);
}
// 0 shinies: nothing; 1: the one kept; 2: one goes; 5: four go
assert.deepStrictEqual(S.sellShinies({ [a]: 3 }, {}, []), { owned: { [a]: 3 }, shinies: {}, n: 0, beans: 0 });
assert.deepStrictEqual(S.sellShinies({ [a]: 3 }, { [a]: 1 }, []), { owned: { [a]: 3 }, shinies: { [a]: 1 }, n: 0, beans: 0 });
assert.deepStrictEqual(S.sellShinies({ [a]: 3 }, { [a]: 2 }, []), { owned: { [a]: 2 }, shinies: { [a]: 1 }, n: 1, beans: S.shinyBeans(a) });
let r = S.sellShinies({ [a]: 7, [b]: 4 }, { [a]: 5, [b]: 2 }, []);
assert.deepStrictEqual(r, { owned: { [a]: 3, [b]: 3 }, shinies: { [a]: 1, [b]: 1 }, n: 5, beans: 4 * S.shinyBeans(a) + S.shinyBeans(b) });
// the plain copies stay as they were (owned counts the shinies too)
assert.strictEqual(r.owned[a] - r.shinies[a], 7 - 5);
assert.strictEqual(r.owned[b] - r.shinies[b], 4 - 2);
// one skin only
assert.deepStrictEqual(S.sellShinies({ [a]: 7, [b]: 4 }, { [a]: 5, [b]: 2 }, [], a), { owned: { [a]: 3, [b]: 4 }, shinies: { [a]: 1, [b]: 2 }, n: 4, beans: 4 * S.shinyBeans(a) });
// the worn skin and the wishes are kept whole, as Sell all duplicates keeps them
assert.strictEqual(S.sellShinies({ [a]: 7 }, { [a]: 5 }, [a]).n, 0);
assert.strictEqual(S.sellShinies({ [a]: 7 }, { [a]: 5 }, [b, a], a).n, 0);
// the inputs are not changed
const o = { [a]: 7 }, sh = { [a]: 5 };
S.sellShinies(o, sh, []);
assert.deepStrictEqual([o, sh], [{ [a]: 7 }, { [a]: 5 }]);
// an id the catalogue no longer has is left alone
assert.strictEqual(S.sellShinies({ gone: 9 }, { gone: 9 }, []).n, 0);
// after 1.6 billion tins: counts past 32 bits stay exact
const big = 3_000_000_123, bigSh = 11_718_751;
r = S.sellShinies({ [a]: big }, { [a]: bigSh }, []);
assert.strictEqual(r.n, bigSh - 1);
assert.strictEqual(r.owned[a], big - (bigSh - 1));
assert.strictEqual(r.beans, (bigSh - 1) * S.shinyBeans(a));
assert(Number.isSafeInteger(r.beans));
// the other sales still leave shinies alone
assert.strictEqual(S.sellAll({ [a]: 3 }, { [a]: 3 }, []).n, 0);
assert.strictEqual(S.roastAll({ [a]: 25 }, { [a]: 25 }).n, 0);
assert.strictEqual(S.tradeCount({ [b]: 30 }, { [b]: 30 }), 0);
console.log("shiny-sell ok");
