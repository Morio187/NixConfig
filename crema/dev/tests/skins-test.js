const fs = require("fs");
delete Array.prototype.flat; delete Array.prototype.flatMap; // the shell's JS engine (Qt V4) has neither
const load = (p, names) => new Function(fs.readFileSync(p, "utf8").replace(".pragma library", "") + `;return {${names}}`)();
const S = load(__dirname + "/../../modules/bar/Skins.js", "list,tiers,look,shadow,roll,odds,chance,byId,tierOf,DRY,dry,pools,tins,weathers,sets,holidaysOn,SHINY,tradeFor");
const M = load(__dirname + "/../../modules/bar/CatMoves.js", "extra,props,reward");
const assert = require("assert");
const dupe = a => a.filter((x, i) => a.indexOf(x) !== i);
// five times the first catalogue, plus five Insanity skins a tin; 200 per weather, its five Insanity among them
const want = { main: 2505, streak: 1005 };
assert.deepStrictEqual(Object.keys(S.pools), S.tins.concat(S.weathers).map(t => t.id), "weather pools draw, weather is no tin");
assert.strictEqual(S.weathers.length, 8);
for (const t of S.tins.concat(S.weathers)) {
  const ps = S.list.filter(s => s.pool === t.id);
  assert.strictEqual(ps.length, want[t.id] ?? (t.id.startsWith("wx-") ? 200 : 505), t.id + " count");
  assert.strictEqual(ps.filter(s => s.tier === "insanity").length, 5, t.id + " insanity");
  const per = {}; ps.forEach(s => per[s.tier] = (per[s.tier] ?? 0) + 1);
  console.log(t.id.padEnd(10), ps.length, JSON.stringify(per));
  assert.deepStrictEqual(dupe(ps.map(s => s.name)), [], t.id + " dupe names");
  for (const tr of S.tiers) assert(S.pools[t.id][tr.id].skins.length > 0, t.id + " empty " + tr.id);
  const tot = ps.reduce((a, s) => a + S.chance(s.id), 0); assert(Math.abs(tot - 1) < 1e-9, t.id + " chances sum " + tot);
}
assert.deepStrictEqual(dupe(S.list.map(s => s.id)), [], "dupe ids");
// every look, plain and shiny, resolves to valid colours and paths; every skin is tagged; its moves exist
const col = /^#([0-9a-f]{6}|[0-9a-f]{8})$|^transparent$|^$/i;
const check = (l, id) => {
  for (const k of ["fur","shade","inner","dark","eye","nose","iris","paw","sock"]) assert(col.test(l[k]), id + " " + k + " " + l[k]);
  l.legs.forEach(c => assert(col.test(c), id + " legs " + c));
  for (const k of ["c","tip","ring"]) assert(col.test(l.tail[k]), id + " tail." + k + " " + l.tail[k]);
  assert(col.test(l.ear.c) && col.test(l.ear.inC), id + " ear colour");
  for (const g in l.marks) for (const m of l.marks[g]) {
    assert(typeof m.d === "string" && !/NaN|undefined/.test(m.d), id + " mark " + g);
    if (m.f) assert(col.test(m.f), id + " f " + m.f); if (m.s) assert(col.test(m.s), id + " s " + m.s);
  }
  for (const k of ["L","Li","R","Ri","x"]) assert(typeof l.ear[k] === "string" && !/NaN|undefined/.test(l.ear[k]), id + " ear " + k);
  assert(["cat","stub","thin","bob","curl","none"].includes(l.tail.k), id + " tail " + l.tail.k);
  assert(!l.fx.glow || col.test(l.fx.glow), id + " glow " + l.fx.glow);
  assert(!l.fx.spark || M.props[l.fx.spark] || ["sparkle","snow","leaf","petal"].includes(l.fx.spark), id + " spark " + l.fx.spark);
  for (const n of l.moves) assert(M.extra[n], id + " move " + n);
  assert(!l.bigMove || M.extra[l.bigMove], id + " big move " + l.bigMove);
  assert(!l.shiny || l.fx.glow, id + " shiny without a glow");
};
for (const s of S.list) {
  assert(s.tags.length > 0, s.id + " untagged");
  check(S.look(s.id), s.id);
  check(S.look(s.id, true), s.id + " shiny");
  assert(S.look(s.id, true).shiny);
  check(S.shadow(S.look(s.id), "#00000033"), s.id + " shadow");
}
// distribution and pity, per pool
let r = 1; const rand = () => (r = (r * 16807) % 2147483647) / 2147483647;
for (const pool of ["main", "streak", "lunar", "wx-rain"]) {
  const got = {}; const N = 3e5;
  for (let i = 0; i < N; i++) { const s = S.byId[S.roll(pool, rand, 0)]; assert.strictEqual(s.pool, pool); got[s.tier] = (got[s.tier] ?? 0) + 1; }
  for (const t of S.tiers) assert(Math.abs((got[t.id] ?? 0) / N - t.p) < 0.004, pool + " " + t.id + " " + (got[t.id] ?? 0) / N);
}
// dry spells: every DRY tins without a Legendary+ make one 1% likelier; 2000 dry tins double it
assert.strictEqual(S.dry(0), 0); assert.strictEqual(S.dry(19), 0); assert.strictEqual(S.dry(20), 0.01); assert.strictEqual(S.dry(65), 0.03);
{
  const rate = since => { let n = 0; for (let i = 0; i < 3e5; i++) n += S.tierOf[S.byId[S.roll("main", rand, since)].tier].rank >= 4; return n / 3e5; };
  const a = rate(0), b = rate(100 * S.DRY);
  assert(Math.abs(b / a - 2) < 0.15, "dry spell doubles Legendary+ " + a + " → " + b);
}
assert.strictEqual(S.tiers.find(t => t.id === "insanity").p, 1e-7);
assert.strictEqual(S.tradeFor("mythic", {}, Math.random), null, "no trade reaches Insanity");
assert(S.list.filter(s => s.bigMove).length >= 100, "big moves for level 100");
// sets: none empty, rewards real
for (const st of S.sets) {
  assert(st.skins.length >= 2, st.id + " has " + st.skins.length);
  if (st.reward.m) assert(M.extra[st.reward.m], st.id + " move " + st.reward.m);
  else { assert(M.props[st.reward.p], st.id + " prop " + st.reward.p); assert(["rise","rain","toss","orbit","pop"].includes(st.reward.t), st.id + " t"); M.reward(st.reward).forEach(x => assert((x.d ?? 200) <= 280)); }
}
const sz = S.sets.map(s => s.skins.length); console.log("sets", S.sets.length, "sizes", Math.min(...sz) + "-" + Math.max(...sz));
// holiday windows
const on = (d, b) => S.holidaysOn(new Date(d + "T12:00"), b ?? "").join(",");
assert.strictEqual(on("2026-10-28"), "halloween"); assert.strictEqual(on("2026-11-01"), "");
assert.strictEqual(on("2026-12-26"), "christmas"); assert.strictEqual(on("2026-12-29"), "newyear"); assert.strictEqual(on("2027-01-03"), "newyear");
assert.strictEqual(on("2027-03-28"), "easter"); assert.strictEqual(on("2027-02-05"), "lunar"); assert.strictEqual(on("2027-02-15"), "valentine");
assert.strictEqual(on("2026-06-24"), "midsummer"); assert.strictEqual(on("2026-07-03", "07-01"), "birthday"); assert.strictEqual(on("2026-07-03"), "");
assert.strictEqual(on("2026-12-06"), "");
console.log("main golden", S.odds("golden"), "streak diamond", S.odds("streak-diamond"), "xmas mythic", S.odds("christmas-winter-spirit"));
console.log("ok");
module.exports = S;
// every tinned skin has a number weight and real odds. The shell's V4 left a short row's `w` from the row before in
// `for (const [name, spec, tags, w] of rows)` (a weather pool's spirits got ["wxpun"], odds "1 in NaN"); node does
// not, so the destructuring loop itself is kept out of fill()
for (const s of S.list) assert.strictEqual(typeof s.w, "number", s.id + " weight");
for (const s of S.list.filter(s => S.pools[s.pool])) assert(/^1 in [\d,]+$/.test(S.odds(s.id)), s.id + " odds " + S.odds(s.id));
assert(!/for \(const \[[^\]]*\] of cands\)/.test(fs.readFileSync(__dirname + "/../../modules/bar/Skins.js", "utf8")), "fill() reads its rows by index");
console.log("skin weights and odds ok");
