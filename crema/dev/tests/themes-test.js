// café themes: 51 (one the renown milestone gives), every palette readable (WCAG contrast) by day and by night, extras that exist
const fs=require("fs"),a=require("assert");
const T=new Function(fs.readFileSync(__dirname + "/../../theme/Themes.js","utf8").replace(".pragma library","")+";return {list,byId}")();
const M=new Function(fs.readFileSync(__dirname + "/../../modules/bar/CatMoves.js","utf8").replace(".pragma library","")+";return {extra}")();
const lum=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(-6).slice(i-1,i+1),16)/255).map(c=>c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4));return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2];};
const cr=(x,y)=>{const [p,q]=[lum(x),lum(y)].sort((m,n)=>n-m);return (p+0.05)/(q+0.05);};
a.strictEqual(T.list.length,51);
a.strictEqual(new Set(T.list.map(t=>t.id)).size,51);
a.strictEqual(new Set(T.list.map(t=>t.name)).size,51);
a.ok(new Set(T.list.map(t=>t.price)).size>=15);
a.ok(T.list.filter(t=>t.icons).length>=20 && T.list.filter(t=>t.motion).length>=15 && T.list.filter(t=>t.idle).length>=30);
for (const t of T.list) {
    for (const m of ["latte","espresso"]) {
        const p=t[m];
        a.ok(cr(p.ink,p.surface)>=7, `${t.id} ${m} ink ${cr(p.ink,p.surface).toFixed(1)}`);
        a.ok(cr(p.inkSoft,p.surface)>=4.5, `${t.id} ${m} inkSoft`);
        a.ok(cr(p.ink,p.raised)>=4.5, `${t.id} ${m} ink on raised`);
        a.ok(cr(p.accentInk,p.accent)>=4.5, `${t.id} ${m} accent ${cr(p.accentInk,p.accent).toFixed(1)}`);
        a.ok(p.glass && p.glassStrong, t.id);
    }
    a.ok(!t.idle || M.extra[t.idle], t.id+" idle "+t.idle);
    a.ok(!t.motion || ["snappy","floaty","bouncy"].includes(t.motion), t.id);
}
console.log("themes ok");
