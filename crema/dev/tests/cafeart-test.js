// the café's drawings: each one the scene asks for is there, whole at every level, and dimmed without a broken colour
const fs=require("fs"),a=require("assert"),dir=__dirname+"/../../";
const load=(f,out)=>new Function(fs.readFileSync(dir+f,"utf8").replace(".pragma library","")+";return {"+out+"}")();
const A=load("modules/counter/CafeArt.js","art,src"),K=load("services/Counter.js","decor,gens,upgrades");
const max=Object.fromEntries(K.upgrades.map(u=>[u.id,u.max]).concat(K.gens.map(g=>[g.id,10])));
for (const id in A.art) for (let l=max[id]?1:0;l<=(max[id]||9);l++) for (const dim of [0,0.6]) {
    const d=A.art[id](l),s=decodeURIComponent(A.src(id,l,dim).split("utf8,")[1]);
    a.ok(d.w>0 && d.h>0 && !/NaN|undefined|null/.test(s), id+" "+l);
    a.ok((s.match(/#[0-9a-fA-F]+/g)||[]).every(c=>/^#([0-9a-f]{6}|[0-9a-f]{8})$/.test(c) || /url\(/.test(s)), id+" has a broken colour");
    a.strictEqual((s.match(/<g[ >]/g)||[]).length,(s.match(/<\/g>/g)||[]).length, id+" has an open group");
}
for (const d of K.decor.filter(d=>d.slot==="shelf" && d.id!=="bare")) a.ok(A.art[d.id], d.id);
for (const f of fs.readdirSync(dir+"modules/counter").filter(f=>f.endsWith(".qml")))
    for (const m of fs.readFileSync(dir+"modules/counter/"+f,"utf8").matchAll(/Drawn \{[^}]*?\bname: "(\w+)"/g)) a.ok(A.art[m[1]], f+": "+m[1]);
console.log("cafeart ok");
