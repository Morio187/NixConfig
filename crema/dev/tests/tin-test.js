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

// roll() picks through kept running totals and a binary search: the same skin as the old plain scan, draw for draw
{
  const R=new Function(src.replace(".pragma library","")+";return {roll,pools,tiers,weight,dry,list}")();
  const old=(pool,rand,since,wish,luck)=>{
    const d=R.dry(since), p=t=>t.p*(t.rank>=3?1+(luck??0):1)*(t.rank>=4?1+d:1);
    let x=rand()*R.tiers.reduce((a,t)=>a+p(t),0), tier=R.tiers[R.tiers.length-1];
    for(const t of R.tiers) if((x-=p(t))<0){tier=t;break;}
    const ps=R.pools[pool][tier.id].skins;
    let y=rand()*ps.reduce((a,s)=>a+R.weight(s,wish),0);
    for(const s of ps) if((y-=R.weight(s,wish))<0) return s.id;
    return ps[ps.length-1].id;
  };
  const kinds=Object.keys(R.pools);
  for(let k=0;k<kinds.length;k++){
    const pool=kinds[k], wish=k%2?R.list.filter(s=>s.pool===pool).slice(k%7,k%7+4).map(s=>s.id):[];
    const a=seeded(99+k), b=seeded(99+k);
    for(let i=0;i<4000;i++){const since=i%90, luck=i%3?0.1:0; assert.equal(R.roll(pool,a,since,wish,luck),old(pool,b,since,wish,luck));}
  }
  // speed: 10,000 café tins at once well under a second (the old scan took about 90 ms in node, 1.4 s in the shell)
  const t=Date.now();
  S.drawMany("main",10000,{owned:{},shinies:{},dry:0,wish:[]},{wx:"",wxP:0,luck:0,shinyP:1/256,dupe:0,xpOf},seeded(5));
  assert(Date.now()-t<60,"10,000 tins took "+(Date.now()-t)+" ms in node");
}

// ownCounts (Club.owns, one pass) counts what a filter per tier and per pool did
{
  const R=new Function(src.replace(".pragma library","")+";return {ownCounts,list,pools,tiers}")();
  const old=o=>{const s={};const mine=R.list.filter(k=>o[k.id]);for(const t of R.tiers)s["t-"+t.id]=mine.filter(k=>k.tier===t.id).length;
    for(const id in R.pools){const n=mine.filter(k=>k.pool===id).length;s["p-"+id]=n;s["pc-"+id]=n===R.tiers.reduce((x,t)=>x+R.pools[id][t.id].skins.length,0)?1:0;}return s;};
  const rnd=seeded(31);
  for(let i=0;i<20;i++){const o={};for(const k of R.list)if(rnd()<i/19)o[k.id]=1+Math.floor(rnd()*3);assert.deepStrictEqual(R.ownCounts(o),old(o));}
  const all={};R.list.forEach(k=>all[k.id]=1);assert.deepStrictEqual(R.ownCounts(all),old(all));
  assert(Object.values(R.ownCounts(all)).every(v=>Number.isInteger(v)));
}

// A big Open (Wardrobe.openLots): S.CHUNK tins at a time with the state carried over, summed up with tally() and
// added with addTally(), comes out as one drawMany of all of them: same skins, same totals for the card and the club
{
  const R=new Function(src.replace(".pragma library","")+";return {drawMany,tally,rows,haul,addTally,CHUNK,list,pools,holidays}")();
  assert(R.CHUNK>=1000);
  const hol=R.holidays[0].id;
  for(const [kind,n,k] of [["main",12345,1],["main",3*R.CHUNK,2],[hol,R.CHUNK+7,3]]){
    const st={owned:{},shinies:{},dry:5,wish:R.list.filter(s=>s.pool===kind).slice(0,2).map(s=>s.id)};
    const o={wx:"",wxP:0,luck:0.1,shinyP:0.05,dupe:1,xpOf};
    const one=R.drawMany(kind,n,st,o,seeded(40+k));
    const rnd=seeded(40+k); let cur=st, t=null, done=0;
    while(done<n){const m=Math.min(R.CHUNK,n-done), r=R.drawMany(kind,m,cur,o,rnd);cur={owned:r.owned,shinies:r.shinies,dry:r.dry,wish:st.wish};t=R.tally(t,r.out);done+=m;}
    assert.equal(cur.dry,one.dry);
    const w=R.addTally({},{},t);
    assert.deepStrictEqual(w.owned,one.owned); assert.deepStrictEqual(w.shinies,one.shinies);
    const all=one.out, big=["legendary","mythic","insanity"];
    assert.equal(t.n,n); assert.equal(t.trade,false);
    assert.equal(t.fresh,all.filter(r=>r.isNew).length); assert.equal(t.shiny,all.filter(r=>r.shiny).length);
    assert.equal(t.beans,all.reduce((s,r)=>s+r.beans,0)); assert.equal(t.xp,all.reduce((s,r)=>s+r.xp,0));
    assert.equal(t.pity,all.some(r=>r.pity)); assert.equal(t.shinyBig,all.some(r=>r.shiny&&big.includes(r.tier)));
    assert.equal(t.firstBig,all.findIndex(r=>["epic"].concat(big).includes(r.tier))+1);
    assert.equal(t.hol,kind===hol?n:0);
    assert.deepStrictEqual(R.rows(t),R.haul(all));
    // added on top of what is already owned: each skin's count grows by its copies
    const base={[all[0].id]:4}, w2=R.addTally(base,{},t);
    assert.equal(w2.owned[all[0].id],4+one.owned[all[0].id]); assert.equal(base[all[0].id],4);
  }
  // trade-ins tally as trades
  assert.equal(R.tally(null,[{id:R.list[0].id,tier:"common",isNew:true,shiny:false,beans:0,xp:5,trade:true}]).trade,true);
}
console.log("tin-test chunks ok");
