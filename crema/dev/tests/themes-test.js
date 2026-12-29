// café themes: 66 (one the renown milestone gives), every palette readable (WCAG contrast) by day and by night, extras that exist
const fs=require("fs"),a=require("assert");
const T=new Function(fs.readFileSync(__dirname + "/../../theme/Themes.js","utf8").replace(".pragma library","")+";return {list,byId,cafeLooks,worldOf}")();
const M=new Function(fs.readFileSync(__dirname + "/../../modules/bar/CatMoves.js","utf8").replace(".pragma library","")+";return {extra}")();
const lum=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(-6).slice(i-1,i+1),16)/255).map(c=>c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4));return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2];};
const cr=(x,y)=>{const [p,q]=[lum(x),lum(y)].sort((m,n)=>n-m);return (p+0.05)/(q+0.05);};
a.strictEqual(T.list.length,66);
a.strictEqual(new Set(T.list.map(t=>t.id)).size,66);
a.strictEqual(new Set(T.list.map(t=>t.name)).size,66);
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
// the café looks' surfaces (cafeLooks): a texture of their own, only white on a latte panel and only black on an espresso
// one, so it moves away from the ink and never costs text contrast; and no two of them share an outline, surface and face
{
    const ids=Object.keys(T.cafeLooks);
    a.deepStrictEqual(ids.sort(),["diner","earlgrey","gold","lavender","matcha","renowned","strawberry"]);
    for (const id of ids) {
        const w=T.worldOf(id);
        a.ok(w.texture && !w.props && !w.words && !w.solid, `${id}: a glass café look with a texture, no world`);
        for (const [m,c] of [["latte","#ffffff"],["espresso","#000000"]]) {
            const svg=fs.readFileSync(`${__dirname}/../../theme/textures/${w.texture}-${m}.svg`,"utf8");
            const paints=[...svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]{6})"/g)].map(x=>x[1]);
            a.ok(paints.length && paints.every(x=>x===c), `${id} ${m}: ${w.texture} paints ${paints} (only ${c})`);
        }
    }
    const key=id=>{const w=T.worldOf(id);return [w.round,w.border,w.bevel,w.trim,w.edge,w.texture,w.display].join("/");};
    a.strictEqual(new Set(["",...ids].map(key)).size,ids.length+1,"two café looks (or one and the house) share outline, surface and face");
    // round 2: four looks read apart at real size by their outline, buttons and sliders (Outline.qml, Nodes.qml,
    // QuickToggle, CremaFill); the house and the other three keep the plain box
    const shape=id=>{const w=T.worldOf(id);return [w.outline,w.button,w.slider].join("/");};
    a.deepStrictEqual(Object.fromEntries(["","matcha","earlgrey","lavender","renowned","strawberry","diner","gold"].map(id=>[id,shape(id)])),
        {"":"//",matcha:"bamboo/square/bamboo",earlgrey:"tag//",lavender:"arch/pill/",renowned:"shield/bevel/",strawberry:"//",diner:"//",gold:"//"});
}
// the next four worlds read apart at real size by their outline, their buttons drawn the same (Outline.qml, QuickToggle,
// CremaFill; Surface.kt lookShape, lookButton, lookTrack); every other world keeps the plain box (the fields default to "")
const four={cupsaucer:"inked/inked/straw",dalgona:"pricked/pricked/",refill:"gable/gable/",phantom:"skew/skew/",
    shipscat:"hull/hull/",macrodata:"crt/crt/",twentytwo:"taped/taped/",hollowroast:"notched/notched/",
    // the shaped looks (structures): outline, button, slider of their own, judged in greyscale first
    templecrumb:"stepped/stepped/bridge",biggerboat:"waterline/waterline/barrel",marmalade:"suitcase/suitcase/strap",
    pastrybox:"box/box/funicular",checkpoint:"dossier/dossier/shutter"};
for (const t of T.list) if (!T.cafeLooks[t.id]) a.strictEqual([T.worldOf(t.id).outline,T.worldOf(t.id).button,T.worldOf(t.id).slider].join("/"),four[t.id]??"//",t.id);
// the shaped looks' switch and pip are theirs alone (SwitchMark.qml, ShapePip.qml; Centre.kt, Pages.kt), in greys only until
// their colours come: every palette colour has r = g = b; no props, words or sounds of their own yet
const shaped={templecrumb:"plate/route",biggerboat:"float/fin",marmalade:"lid/label",pastrybox:"bell/keys",checkpoint:"stamps/window"};
for (const t of T.list) {
    const w=T.worldOf(t.id);
    a.strictEqual([w.switch,shaped[t.id]?w.pip:""].join("/"),shaped[t.id]??"/",t.id);
    if (!shaped[t.id]) continue;
    a.ok(!w.props && !w.words && !w.sound, `${t.id}: no props, words or sound yet`);
    for (const m of ["latte","espresso"]) for (const [k,v] of Object.entries(t[m])) if (/^#[0-9a-f]{6}$/i.test(v))
        a.ok(v.slice(1,3)===v.slice(3,5)&&v.slice(3,5)===v.slice(5,7), `${t.id} ${m}.${k} ${v} not grey`);
}
console.log("themes ok");
