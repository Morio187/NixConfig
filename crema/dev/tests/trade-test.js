const fs=require("fs"),assert=require("assert");
const src=fs.readFileSync(__dirname + "/../../modules/bar/Skins.js","utf8");
const S=new Function(src.replace(".pragma library","")+";return {list,byId,tiers,pools,TRADE,spares,tradeTake,tradeFor}")();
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
console.log("trade ok, TRADE",S.TRADE);
