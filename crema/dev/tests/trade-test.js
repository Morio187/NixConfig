const fs=require("fs"),assert=require("assert");
const src=fs.readFileSync(__dirname + "/../../modules/bar/Skins.js","utf8");
const S=new Function(src.replace(".pragma library","")+";return {list,byId,tiers,pools,TRADE,spares,tradeTake,tradeFor,tradeCount,tradeRun,sellAll,tierOf}")();
const com=S.pools.main.common.skins.map(s=>s.id);
const [a,b,c]=com;
// spares: one plain copy and every shiny stays
assert.deepEqual(S.spares({[a]:3,[b]:1,[c]:4},{[c]:2},"common").sort((x,y)=>x.id<y.id?-1:1),[{id:a,n:2},{id:c,n:1}].sort((x,y)=>x.id<y.id?-1:1));
// below 5 spares: nothing
assert.deepEqual(S.tradeTake({[a]:3,[b]:3},{},"common"),[]);
// most-doubled first
const t=S.tradeTake({[a]:5,[b]:3,[c]:2},{},"common");
assert.equal(t.length,5);
const n={};t.forEach(x=>n[x]=(n[x]||0)+1);
assert.deepEqual(n,{[a]:3,[b]:2}); // a 4→… evens out with b: a,a,b?,… a ends with 2 left, b 1 left
// next tier, from main, unowned first
let r=0;const rand=()=>(r=(r*9301+49297)%233280)/233280;
const owned={};for(let i=0;i<500;i++){const id=S.tradeFor("common",owned,rand);const s=S.byId[id];assert.equal(s.tier,"uncommon");assert.equal(s.pool,"main");
  const fresh=S.pools.main.uncommon.skins.filter(x=>!owned[x.id]).length;assert(fresh===0||!owned[id],"fresh first");owned[id]=1;}
assert.equal(S.tradeFor("mythic",{},Math.random),null);
assert.equal(S.byId[S.tradeFor("legendary",{},Math.random)].tier,"mythic");
// trade in all: counts whole trades now; the run keeps one plain copy of each skin and every shiny, and
// trades on in the tier above while a reward makes 5 spares there
const u=S.pools.main.uncommon.skins.map(s=>s.id), m=S.pools.main.mythic.skins.map(s=>s.id);
assert.equal(S.tradeCount({[a]:7,[b]:5,[c]:1,[u[0]]:5,[m[0]]:30},{[b]:2}),1);
assert.equal(S.tradeCount({[a]:12,[u[0]]:6,[u[1]]:6},{}),4);
assert.equal(S.tradeCount({[a]:5},{}),0);
for(let k=0;k<50;k++){
  const own={},sh={};
  for(const s of S.list.filter(s=>s.pool==="main"&&s.tier!=="insanity").slice(0,400)) if(rand()<0.6){own[s.id]=1+Math.floor(rand()*6); if(rand()<0.1) sh[s.id]=1;}
  const run=S.tradeRun(own,sh,rand);
  for(const id in own){assert(run.owned[id]>=1,"last copy kept");assert(run.owned[id]-(sh[id]||0)>=Math.min(1,own[id]-(sh[id]||0)),"plain copy kept");assert(run.owned[id]>=(sh[id]||0),"shinies kept");}
  for(const t of S.tiers.slice(0,-2)) assert.equal(S.tradeTake(run.owned,sh,t.id).length,0,"nothing left to trade");
  const before=Object.values(own).reduce((x,y)=>x+y,0), after=Object.values(run.owned).reduce((x,y)=>x+y,0);
  assert.equal(before-after, run.got.length*(S.TRADE-1)); // 5 go, 1 comes back, per trade
  assert(run.got.length>=S.tradeCount(own,sh));
}
// a reward that is a spare trades on: every Uncommon owned twice, so the Common trade's reward makes a 5th spare
{ const own={[a]:6}; u.slice(0,4).forEach(x=>own[x]=2); S.pools.main.uncommon.skins.forEach(s=>own[s.id]=own[s.id]||1);
  const run=S.tradeRun(own,{},rand);
  assert.equal(run.got.length,2); assert.equal(S.byId[run.got[1].id].tier,"rare"); }
// sell all: never the last plain copy, a shiny, the kept ids or an unknown id; beans = the sum of tier prices
{ const own={[a]:4,[b]:3,[c]:1,[u[0]]:2,[m[0]]:3,gone:9}, sh={[b]:2,[m[0]]:1};
  const r=S.sellAll(own,sh,[u[0]]);
  assert.deepEqual(r.owned,{[a]:1,[b]:3,[c]:1,[u[0]]:2,[m[0]]:2,gone:9});
  assert.equal(r.n,4); assert.equal(r.beans,3*S.tierOf.common.beans+1*S.tierOf.mythic.beans);
  assert.equal(own[a],4,"input untouched"); }
for(let k=0;k<50;k++){
  const own={},sh={};
  for(const s of S.list.slice(0,3000)) if(rand()<0.3){own[s.id]=1+Math.floor(rand()*6); if(rand()<0.2) sh[s.id]=Math.min(own[s.id],1+Math.floor(rand()*2));}
  const r=S.sellAll(own,sh,[]); let beans=0,n=0;
  for(const id in own){const sold=own[id]-r.owned[id]; assert(r.owned[id]>=1,"last copy kept"); assert(r.owned[id]>=(sh[id]||0)+(own[id]>(sh[id]||0)?1:0),"shinies and a plain copy kept"); n+=sold; beans+=sold*S.tierOf[S.byId[id].tier].beans;}
  assert.equal(r.n,n); assert.equal(r.beans,beans);
}
console.log("trade ok, TRADE",S.TRADE);
// the one-pass tradeRun gives what one tradeTake per trade gave, with the same random draws
{ const slow=(owned,shinies,rand)=>{const o=Object.assign({},owned),got=[];
    for(const t of S.tiers.slice(0,-2)) for(let take=S.tradeTake(o,shinies,t.id);take.length;take=S.tradeTake(o,shinies,t.id)){
      const id=S.tradeFor(t.id,o,rand); for(const x of take) o[x]-=1; got.push({id,isNew:!o[id]}); o[id]=(o[id]||0)+1;}
    return {owned:o,got};};
  const seeded=seed=>{let q=seed;return ()=>(q=(q*9301+49297)%233280)/233280;};
  for(let k=0;k<30;k++){
    const own={},sh={}, pick=seeded(k+7);
    for(const s of S.list.filter(s=>s.pool==="main"&&s.tier!=="insanity")) if(pick()<(k%3?0.05:0.9)){own[s.id]=1+Math.floor(pick()*(k%5?6:40)); if(pick()<0.1) sh[s.id]=1;}
    assert.deepStrictEqual(S.tradeRun(own,sh,seeded(k)),slow(own,sh,seeded(k)),"same as one trade at a time, case "+k);
  }
  // a big pile: every main skin with 60 copies
  const own={}; for(const s of S.list.filter(s=>s.pool==="main"&&s.tier!=="insanity")) own[s.id]=60;
  const t0=Date.now(), run=S.tradeRun(own,{},Math.random), ms=Date.now()-t0;
  console.log("big pile:",run.got.length,"trade-ins in",ms,"ms");
  assert(ms<3000);
}
