const fs=require("fs"),assert=require("assert");
const src=fs.readFileSync(__dirname + "/../../modules/bar/Skins.js","utf8");
const S=new Function(src.replace(".pragma library","")+";return {list,ROAST,roast,roastAll,roastBeans}")();
const ids=S.list.slice(0,40).map(s=>s.id);
// fixed: a last copy (1), exactly ROAST (never), ROAST+1 (once), shinies count out, unknown ids left alone
const [a,b,c,d]=ids, own={[a]:1,[b]:S.ROAST,[c]:S.ROAST+1,[d]:3*S.ROAST+5,nope:50}, sh={[d]:5};
const r=S.roastAll(own,sh);
assert.deepEqual(r.owned,{[a]:1,[b]:S.ROAST,[c]:1,[d]:15,nope:50});
assert.equal(r.n,3);
assert.equal(own[c],S.ROAST+1); // input untouched
// random: the total equals single roasts run until none is left, a plain copy and every shiny stay
let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
for(let run=0;run<50;run++){
  const o={},h={};
  for(const id of ids){ const n=Math.floor(rnd()*45); if(n){o[id]=n; if(rnd()<0.3)h[id]=Math.floor(rnd()*Math.min(n,4));} }
  const all=S.roastAll(o,h);
  let cur=Object.assign({},o),beans=0,n=0;
  for(const id of ids){ let x; while((x=S.roast(cur,h,id))){cur=x.owned;beans+=x.beans;n++;} }
  assert.deepEqual(all.owned,cur); assert.equal(all.beans,beans); assert.equal(all.n,n);
  for(const id in o){ assert.ok(all.owned[id]-(h[id]||0)>=1,"a plain copy stays"); assert.ok(all.owned[id]>=(h[id]||0),"shinies stay"); }
}
console.log("roast-test ok");
