// Tins: n opened at once draw exactly what n single opens would (same rand calls, same state carried over),
// and the haul summary groups them without losing a copy, rarest first.
const fs=require("fs"),assert=require("assert");
const src=fs.readFileSync(__dirname + "/../../modules/bar/Skins.js","utf8");
const S=new Function(src.replace(".pragma library","")+";return {list,pools,tierOf,DRY,drawMany,haul}")();
const xpOf={common:5,uncommon:8,rare:15,epic:30,legendary:80,mythic:200,insanity:5000};
const seeded=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const wxKinds=Object.keys(S.pools).filter(k=>k.startsWith("wx-")).map(k=>k.slice(3));
const holiday=Object.keys(S.pools).find(k=>k!=="main"&&!k.startsWith("wx-"));
for(let k=0;k<40;k++){
  const r0=seeded(1000+k), kind=k%3===2?holiday:"main";
  const st={owned:{},shinies:{},dry:Math.floor(r0()*60),wish:S.list.filter(s=>s.pool===kind).slice(0,3).map(s=>s.id)};
  const o={wx:k%2?wxKinds[k%wxKinds.length]:"",wxP:0.25,luck:k%4?0.12:0,shinyP:0.2,dupe:k%5,xpOf};
  const n=1+Math.floor(r0()*300);
  const many=S.drawMany(kind,n,st,o,seeded(7+k));
  // n single opens, each from the state the last one left
  const rs=seeded(7+k); let cur=st, singles=[];
  for(let i=0;i<n;i++){const one=S.drawMany(kind,1,cur,o,rs);singles.push(one.out[0]);cur={owned:one.owned,shinies:one.shinies,dry:one.dry,wish:st.wish};}
  assert.deepStrictEqual(many.out,singles);
  assert.deepStrictEqual(many.owned,cur.owned);
  assert.deepStrictEqual(many.shinies,cur.shinies);
  assert.equal(many.dry,cur.dry);
  assert.deepStrictEqual(st.owned,{}); // input untouched
  // haul: every copy counted once, beans kept, rarest first
  const h=S.haul(many.out);
  assert.equal(h.reduce((s,g)=>s+g.n,0),n);
  assert.equal(h.reduce((s,g)=>s+g.beans,0),many.out.reduce((s,r)=>s+r.beans,0));
  for(let i=1;i<h.length;i++) assert(S.tierOf[h[i-1].tier].rank>=S.tierOf[h[i].tier].rank);
  assert.equal(new Set(h.map(g=>g.id+g.shiny)).size,h.length);
}
// a fixed small case for the haul
const c=S.pools.main.common.skins[0].id, e=S.pools.main.epic.skins[0].id;
assert.deepStrictEqual(S.haul([{id:c,tier:"common",isNew:true,shiny:false,beans:0},{id:e,tier:"epic",isNew:true,shiny:false,beans:0},{id:c,tier:"common",isNew:false,shiny:false,beans:3},{id:c,tier:"common",isNew:true,shiny:true,beans:0}]),
  [{id:e,tier:"epic",shiny:false,n:1,isNew:true,beans:0},{id:c,tier:"common",shiny:true,n:1,isNew:true,beans:0},{id:c,tier:"common",shiny:false,n:2,isNew:true,beans:3}]);
console.log("tin-test ok");
