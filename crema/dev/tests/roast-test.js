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
// ---- Roast all: the same as single roasts run until none is left ----
const R=new Function(fs.readFileSync(__dirname + "/../../modules/bar/Skins.js","utf8").replace(".pragma library","")+";return {list,ROAST,roast,roastAll,roastBeans}")();
{
const ids=R.list.slice(0,40).map(s=>s.id);
// fixed: a last copy (1), exactly ROAST (never), ROAST+1 (once), shinies count out, unknown ids left alone
const [a,b,c,d]=ids, own={[a]:1,[b]:R.ROAST,[c]:R.ROAST+1,[d]:3*R.ROAST+5,nope:50}, sh={[d]:5};
const r=R.roastAll(own,sh);
assert.deepEqual(r.owned,{[a]:1,[b]:R.ROAST,[c]:1,[d]:15,nope:50});
assert.equal(r.n,3);
assert.equal(own[c],R.ROAST+1); // input untouched
// random: the total equals single roasts run until none is left, a plain copy and every shiny stay
let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
for(let run=0;run<50;run++){
  const o={},h={};
  for(const id of ids){ const n=Math.floor(rnd()*45); if(n){o[id]=n; if(rnd()<0.3)h[id]=Math.floor(rnd()*Math.min(n,4));} }
  const all=R.roastAll(o,h);
  let cur=Object.assign({},o),beans=0,n=0;
  for(const id of ids){ let x; while((x=R.roast(cur,h,id))){cur=x.owned;beans+=x.beans;n++;} }
  assert.deepEqual(all.owned,cur); assert.equal(all.beans,beans); assert.equal(all.n,n);
  for(const id in o){ assert.ok(all.owned[id]-(h[id]||0)>=1,"a plain copy stays"); assert.ok(all.owned[id]>=(h[id]||0),"shinies stay"); }
}

}
console.log("ok");
