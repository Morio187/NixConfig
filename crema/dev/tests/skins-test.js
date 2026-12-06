const fs = require("fs");
const load = (p, names) => new Function(fs.readFileSync(p, "utf8").replace(".pragma library", "") + `;return {${names}}`)();
const S = load(__dirname + "/../../modules/bar/Skins.js", "list,tiers,look,shadow,roll,odds,chance,byId,PITY,pools,tins,sets,holidaysOn,SHINY");
const M = load(__dirname + "/../../modules/bar/CatMoves.js", "extra,props,reward");
const assert = require("assert");
const dupe = a => a.filter((x, i) => a.indexOf(x) !== i);
const want = { main: 500, streak: 200 };
for (const t of S.tins) {
  const ps = S.list.filter(s => s.pool === t.id);
  assert.strictEqual(ps.length, want[t.id] ?? 100, t.id + " count");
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
for (const pool of ["main", "streak", "lunar"]) {
  const got = {}; const N = 3e5;
  for (let i = 0; i < N; i++) { const s = S.byId[S.roll(pool, rand, 0)]; assert.strictEqual(s.pool, pool); got[s.tier] = (got[s.tier] ?? 0) + 1; }
  for (const t of S.tiers) assert(Math.abs(got[t.id] / N - t.p) < 0.004, pool + " " + t.id + " " + got[t.id] / N);
  for (let i = 0; i < 2000; i++) assert(["epic","legendary","mythic"].includes(S.byId[S.roll(pool, rand, 39)].tier));
}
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
