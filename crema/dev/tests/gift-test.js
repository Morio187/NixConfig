// the cat's gifts: a thousand kinds, ten capped boosts one per thing, new kinds likelier; luck lifts Epic or better in the tin draw
const fs = require("fs"), assert = require("assert");
const load = (p, names) => new Function(fs.readFileSync(__dirname + p, "utf8").replace(".pragma library", "") + `;return {${names}}`)();
const G = load("/../../services/Gifts.js", "list,byId,boosts,pick,effects,order,thingsOf,DAILY");
assert.strictEqual(G.list.length, 1000);
assert.strictEqual(new Set(G.list.map(g => g.name)).size, 1000, "dupe gift names");
assert.strictEqual(G.DAILY, 5);
assert.strictEqual(G.order.length, 10);
// one boost per thing: every colour of a thing brings the same one, and each boost has four things
const byThing = {};
for (const g of G.list) {
    byThing[g.thing] = byThing[g.thing] ?? g.effect;
    assert.strictEqual(byThing[g.thing], g.effect, g.name);
}
for (const k of G.order) {
    assert(G.effects[k] && G.effects[k].per > 0 && G.effects[k].cap >= G.effects[k].per, k);
    assert.strictEqual(G.thingsOf[k].length, 4, k);
    assert.strictEqual(G.list.filter(g => g.effect === k).length, 100, k);
}
const ids = k => G.list.filter(g => g.effect === k).map(g => g.id);
const zero = {}; G.order.forEach(k => zero[k] = 0);
assert.deepStrictEqual(G.boosts({}), zero);
const luckIds = ids("luck");
assert.deepStrictEqual(G.boosts({ [luckIds[0]]: 3, [luckIds[1]]: 1, nope: 9 }), Object.assign({}, zero, { luck: 4 }));
assert.deepStrictEqual(G.boosts({ [ids("shiny")[0]]: 2, [ids("quests")[0]]: 1 }), Object.assign({}, zero, { shiny: 8, quests: 2 }), "per");
for (const k of G.order) { // every boost stops at its cap
    const m = {}; ids(k).slice(0, 60).forEach(id => m[id] = 1);
    assert.strictEqual(G.boosts(m)[k], G.effects[k].cap, k + " capped");
}
// all but one taken: the one left is twice as likely as any other
const taken = {}; G.list.slice(1).forEach(g => taken[g.id] = 1);
let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let hits = 0; const N = 200000; for (let i = 0; i < N; i++) if (G.pick(taken, rand) === "g0") hits++;
assert(Math.abs(hits / N - 2 / 1001) < 0.0006, "new kinds weigh double: " + hits / N);
// luck: +25% makes Epic or better about 25% likelier
const S = load("/../../modules/bar/Skins.js", "roll,byId,tierOf");
const rare = luck => { let n = 0; for (let i = 0; i < 300000; i++) if (S.tierOf[S.byId[S.roll("main", rand, 0, [], luck)].tier].rank >= 3) n++; return n / 300000; };
const r0 = rare(0), r25 = rare(0.25);
assert(Math.abs(r25 / r0 - 1.25) < 0.05, `luck lift ${r0} -> ${r25}`);
console.log("gifts ok", r0.toFixed(4), r25.toFixed(4));
