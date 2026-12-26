// A big Open all at once (Skins.openFast) follows drawMany's odds: the same means, run against run, for every tier,
// the wished skins, shinies, new copies, beans, XP, the pity, the first big and the dry spell after; every tin counted
// once, exactly, also past 2^32; and the state it was given is left as it was.
const fs=require("fs"),assert=require("assert");
const src=fs.readFileSync(__dirname + "/../../modules/bar/Skins.js","utf8");
const S=new Function(src.replace(".pragma library","")+";return {list,pools,tiers,tierOf,DRY,drawMany,tally,openFast,openStart,openStep,openEnd,binomial}")();
const xpOf={common:5,uncommon:8,rare:15,epic:30,legendary:80,mythic:200,insanity:5000};
// spread seeds, first draws dropped: this generator's first draw from neighbouring seeds is nearly the same
const seeded=s0=>{let s=1+(s0*2654435761)%2147483646; const r=()=>(s=(s*16807)%2147483647)/2147483647; for(let i=0;i<20;i++) r(); return r;};
const wxKind=Object.keys(S.pools).find(k=>k.startsWith("wx-")).slice(3);
const holiday=Object.keys(S.pools).find(k=>k!=="main"&&!k.startsWith("wx-"));
// numbers of one run's tally
function stats(t,wish){
  const m={fresh:t.fresh,shiny:t.shiny,beans:t.beans,xp:t.xp,pity:t.pity?1:0,firstBig:t.firstBig,dry:t.dry,hol:t.hol,wished:0,newShiny:0};
  for(const x of S.tiers) m["t-"+x.id]=0;
  for(const k in t.by){const g=t.by[k]; m["t-"+g.tier]+=g.n; if(wish.includes(g.id)) m.wished+=g.n; if(g.shiny&&g.isNew) m.newShiny++;}
  return m;
}
// one case: R runs each way, every mean within 5 standard errors of the other's (seeded, so the same every time)
function compare(name,kind,n,st,o,R){
  const a=[],b=[];
  for(let i=0;i<R;i++){
    const r=S.drawMany(kind,n,st,o,seeded(11+i)); const t=S.tally(null,r.out); t.dry=r.dry; a.push(stats(t,st.wish));
    const f=S.openFast(kind,n,st,o,seeded(90011+i)); b.push(stats(f,st.wish));
    assert.equal(Object.values(f.by).reduce((s,g)=>s+g.n,0),n,name+": every tin once");
    assert.equal(Object.values(f.by).reduce((s,g)=>s+g.beans,0),f.beans,name+": beans per skin add up");
  }
  for(const k in a[0]){
    const ma=a.reduce((s,x)=>s+x[k],0)/R, mb=b.reduce((s,x)=>s+x[k],0)/R;
    const va=a.reduce((s,x)=>s+(x[k]-ma)**2,0)/(R-1), vb=b.reduce((s,x)=>s+(x[k]-mb)**2,0)/(R-1);
    const se=Math.sqrt((va+vb)/R);
    assert(se===0?ma===mb:Math.abs(ma-mb)<=5*se, `${name}: ${k} drawMany ${ma.toFixed(3)} vs fast ${mb.toFixed(3)} (se ${se.toFixed(3)})`);
  }
}
const mainWish=S.list.filter(s=>s.pool==="main"&&(s.tier==="rare"||s.tier==="epic")).slice(0,3).map(s=>s.id);
const someOwned={}; S.list.filter(s=>s.pool==="main").slice(0,400).forEach((s,i)=>someOwned[s.id]=1+i%3);
const someShiny={}; S.list.filter(s=>s.pool==="main").slice(0,60).forEach(s=>someShiny[s.id]=1);
const o=(x)=>Object.assign({wx:"",wxP:0.25,luck:0,shinyP:1/256,dupe:0,xpOf},x);
const allOwned={},allShiny={}; S.list.forEach(s=>{allOwned[s.id]=2;allShiny[s.id]=1;});
// several wishes in one pool and tier, and wishes across tiers
const oneTier=S.list.filter(s=>s.pool==="main"&&s.tier==="uncommon").slice(0,3).map(s=>s.id);
const max=o({wx:wxKind,wxP:0.4,luck:0.25,shinyP:2/256,dupe:10});
const plain={owned:{},shinies:{},dry:0,wish:[]};
for(const n of [1,20,21]) compare("n "+n,"main",n,{owned:someOwned,shinies:{},dry:0,wish:[]},o({}),4000);
compare("n 19 from a dry 1 short of a step","main",19,{owned:{},shinies:{},dry:19,wish:[]},o({}),4000);
for(const n of [2000,2001]) compare("n "+n,"main",n,plain,o({}),400);
compare("plain","main",400,plain,o({}),1500);
compare("weather, luck, shiny boost, dupe beans","main",300,{owned:someOwned,shinies:someShiny,dry:37,wish:[]},o({wx:wxKind,luck:0.12,shinyP:0.05,dupe:3}),1500);
compare("max boosts","main",300,{owned:someOwned,shinies:someShiny,dry:0,wish:mainWish},max,1500);
compare("wishes","main",600,{owned:{},shinies:{},dry:5,wish:mainWish},o({shinyP:0.02}),1500);
compare("three wishes in one pool tier","main",80,{owned:{},shinies:{},dry:0,wish:oneTier},o({}),3000);
compare("a long dry spell","main",60,{owned:someOwned,shinies:{},dry:400,wish:[]},o({}),3000);
compare("deep dry spell, max luck","main",30,{owned:{},shinies:{},dry:2000,wish:[]},max,3000);
compare("everything owned","main",500,{owned:allOwned,shinies:allShiny,dry:7,wish:oneTier},max,1000);
compare("holiday tin",holiday,200,plain,o({}),1500);
// the binomial itself, small and large n·p: mean and variance
for(const [n,p] of [[20,0.3],[1000,0.02],[5e6,0.37],[3e9,1e-7],[1.6e9,0.5]]){
  const r=seeded(5),R=4000; let s=0,s2=0;
  for(let i=0;i<R;i++){const x=S.binomial(n,p,r); assert(x>=0&&x<=n&&x%1===0); s+=x; s2+=x*x;}
  const m=s/R,v=s2/R-m*m,se=Math.sqrt(n*p*(1-p)/R);
  assert(Math.abs(m-n*p)<=5*se,`binomial(${n},${p}) mean ${m}`); assert(Math.abs(v/(n*p*(1-p))-1)<0.15,`binomial(${n},${p}) variance ${v}`);
}
// past 2^32, exactly: every tin once, the state untouched, a job left half way has written nothing
const st={owned:{house:1},shinies:{},dry:3,wish:mainWish}, keep=JSON.stringify(st);
const j=S.openStart("main",5e9,st,o({wx:wxKind}));
let done=0; while(done<1) done=S.openStep(j,seeded(3),4e8);
const big=S.openEnd(j,seeded(4));
assert.equal(Object.values(big.by).reduce((s,g)=>s+g.n,0),5e9);
assert.equal(big.n,5e9);
assert(big.beans>2**32&&big.xp>2**32&&Number.isSafeInteger(big.beans)&&Number.isSafeInteger(big.xp));
assert.equal(JSON.stringify(st),keep,"the state given is left as it was");
console.log("fastopen-test ok");
