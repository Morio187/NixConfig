// the cat's gifts: a thousand kinds, capped boosts, new kinds likelier; luck lifts Epic or better in the tin draw
const fs = require("fs"), assert = require("assert");
const load = (p, names) => new Function(fs.readFileSync(__dirname + p, "utf8").replace(".pragma library", "") + `;return {${names}}`)();
const G = load("/../../services/Gifts.js", "list,byId,boosts,pick,effects,DAILY");
assert.strictEqual(G.list.length, 1000);
assert.strictEqual(new Set(G.list.map(g => g.name)).size, 1000, "dupe gift names");
assert.strictEqual(G.DAILY, 5);
for (const k of ["luck", "beans", "xp"]) assert(G.list.filter(g => g.effect === k).length >= 300, k);
const luckIds = G.list.filter(g => g.effect === "luck").map(g => g.id);
assert.deepStrictEqual(G.boosts({}), { luck: 0, beans: 0, xp: 0 });
assert.deepStrictEqual(G.boosts({ [luckIds[0]]: 3, [luckIds[1]]: 1, nope: 9 }), { luck: 4, beans: 0, xp: 0 });
const many = {}; luckIds.slice(0, 40).forEach(id => many[id] = 1);
assert.strictEqual(G.boosts(many).luck, 25, "luck capped");
const beanIds = G.list.filter(g => g.effect === "beans").map(g => g.id), b = {}; beanIds.slice(0, 30).forEach(id => b[id] = 1);
assert.strictEqual(G.boosts(b).beans, 10, "beans capped");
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
