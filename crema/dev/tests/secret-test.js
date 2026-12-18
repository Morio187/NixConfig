const fs=require("fs");
const src=fs.readFileSync(__dirname + "/../../modules/bar/Skins.js","utf8");
const S=new Function(src.replace(".pragma library","")+";return {list,byId,secrets,secretOf,secretPool,odds,tins,look,draw:typeof draw!=='undefined'?draw:null}")();
const assert=require("assert");
assert.equal(S.secrets.length,67);
assert.equal(new Set(S.secrets.map(x=>x.key+">="+x.n)).size,67,"two secrets on one threshold");
for(const x of S.secrets){const s=S.byId[x.id];assert(s&&s.pool==="secret"&&s.tier===(x.id==="secret-miro"?"unique":"legendary"),x.id);assert.equal(S.odds(x.id),"no tin");S.look(x.id,false);S.look(x.id,true);}
assert(!S.list.some(s=>s.pool==="main"&&s.id.startsWith("secret-")));
for(const x of S.secrets) assert(x.deed && !/undefined|#|%/.test(x.deed),x.id+": "+x.deed);
console.log(S.secrets.map(x=>x.deed).slice(-6).join("\n"));
console.log("main odds ok:",S.odds(S.list[5].id), "total",S.list.length);
