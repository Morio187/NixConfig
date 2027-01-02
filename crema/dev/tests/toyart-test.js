// the drawn toys: every piece of furniture has its art and its act, comes back to rest, and lands where it was thrown
const fs=require("fs"),a=require("assert");
const load=(f,out)=>new Function(fs.readFileSync(__dirname+"/../../"+f,"utf8").replace(".pragma library","")+";return {"+out+"}")();
const C=load("services/Club.js","furniture");
const A=load("modules/bar/ToyArt.js","art,acts,pose,flight,src,SPAN");
const finite=(o,id)=>{ for (const k in o) typeof o[k]==="object" ? o[k] && finite(o[k],id) : a.ok(typeof o[k]!=="number" || Number.isFinite(o[k]), id+" "+k); };
for (const f of C.furniture) {
    const art=A.art(f.id);
    a.ok(art && A.acts[f.id], f.id+" has no art or act");
    a.ok(art.box[2]>art.box[0] && art.box[3]>art.box[1], f.id+" box");
    art.parts.forEach((p,i)=>a.ok(!/NaN|undefined/.test(decodeURIComponent(A.src(f.id,i))), f.id+" part "+i));
    for (const d of [-1,1]) {
        for (let t=0; t<A.SPAN; t+=0.02) {
            const q=A.pose(f.id,t,d);
            finite(q,f.id);
            for (const p in q?.parts ?? {})
                a.ok(art.parts.some(x=>x.n===p), f.id+" moves a part it lacks: "+p);
        }
        a.strictEqual(A.pose(f.id,A.SPAN,d),null);
        for (const [lift,dx] of [[0,0],[25,60*d],[90,200*d]]) {
            const fl=A.flight(f.id,f.s,lift,dx), end=fl.at(1);
            a.ok(fl.ms>0 && fl.ms<5000, f.id+" flight "+fl.ms);
            a.ok(Math.abs(fl.at(0).lift-lift)<1e-6, f.id+" starts elsewhere");
            a.ok(end.x===1 && end.lift===0 && end.spin%360===0, f.id+" lands askew");
        }
    }
}
// each of the cat's gifts has a drawing of its own in its colour, inside its 10 units, and one flat tone for one not found
const G=load("services/Gifts.js","list,things");
for (const g of G.list) for (const end of [g.c, "#8a8078:flat"]) {
    const id=`gift:${g.thing}:${end}`, l=A.art(id)?.parts[0].l;
    a.ok(l && l.length, id+" has no drawing");
    a.ok(!/NaN|undefined/.test(decodeURIComponent(A.src(id,0))), id);
    if (end!==g.c) a.ok(l.every(x=>[x.f,x.s].every(p=>!p || p==="#8a8078")), id+" is not flat");
}
a.strictEqual(new Set(G.things.map(t=>A.art(`gift:${t}:#b5562f`).parts[0].l.map(x=>x.d).join())).size, G.things.length);
console.log("toyart ok");
