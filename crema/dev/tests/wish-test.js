const fs=require("fs"),assert=require("assert");
const src=fs.readFileSync(__dirname + "/../../modules/bar/Skins.js","utf8");
const S=new Function(src.replace(".pragma library","")+";return {list,byId,pools,WISH,WISHED,chance,odds,roll}")();
assert.equal(S.WISH,3);
const p=S.pools.main.rare.skins, id=p[0].id, base=S.chance(id), w=S.chance(id,[id]);
assert(w>base*1.9 && w<base*2, `wished chance ${w} vs ${base}`); // doubled, less the tier's bigger total
// tier odds unchanged: summed chance of a tier stays the same with a wish
const sum=(t,wish)=>S.pools.main[t].skins.reduce((a,s)=>a+S.chance(s.id,wish),0);
assert(Math.abs(sum("rare",[id])-sum("rare"))<1e-12);
// rolls: wished one comes ~2× as often
let r=1;const rand=()=>(r=(r*16807)%2147483647)/2147483647;
let a=0,b=0;const N=400000;for(let i=0;i<N;i++){if(S.roll("main",rand,0)===id)a++;if(S.roll("main",rand,0,[id])===id)b++;}
assert(b/a>1.7&&b/a<2.3,`ratio ${b/a}`);
assert.equal(S.roll("main",()=>0.5,0), S.roll("main",()=>0.5,0,[])); // no wish: same as before
console.log("wish ok",S.odds(id),"→",S.odds(id,[id]),"ratio",(b/a).toFixed(2));
