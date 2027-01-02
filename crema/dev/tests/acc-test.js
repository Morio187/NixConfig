const fs=require("fs");
let src=fs.readFileSync(__dirname + "/../../modules/bar/Skins.js","utf8").replace(".pragma library","");
src=src.replace(/^\.import .*$/mg,"");
const S=new Function(src+";return {look,dress,accessories,accById,slots,gear,gearColours,kit,accColour};")();
let mv=fs.readFileSync(__dirname + "/../../modules/bar/CatMoves.js","utf8").replace(".pragma library","");
const M=new Function(mv+";return {extra};")();
const a=require("assert");
a.strictEqual(S.accessories.length,150);
a.strictEqual(new Set(S.accessories.map(x=>x.id)).size,150);
a.strictEqual(new Set(S.accessories.map(x=>x.name)).size,150);
for (const s of S.slots) a.ok(S.accessories.filter(x=>x.slot===s.id).length>=20, s.id);
a.ok(S.accById.scarf.coloured && !S.accById.crown.coloured && S.accById.gemcirclet.coloured);
a.ok(S.accessories.filter(x=>x.move).length>=60);
for (const x of S.accessories) {
    a.ok(S.slots.some(s=>s.id===x.slot), x.id);
    a.ok(x.price>=100 && x.price<=5000, x.id);
    a.ok(!x.move || M.extra[x.move], x.id+" move "+x.move);
    if (!S.gearColours.includes(S.accColour(x.id))) throw x.id+": first worn in a colour that cannot be picked";
    for (const c of S.gearColours) {
        const g=(S.kit[x.id]??S.gear[x.id])(c), j=JSON.stringify(g);
        a.ok(!/undefined|NaN/.test(j), x.id);
        a.ok(["body","top","back"].some(k=>(g[k]??[]).length), x.id+" draws nothing");
    }
}
const lk=S.look("house");
a.strictEqual(S.dress(lk,{}),lk);
const d=S.dress(lk,{head:{id:"crown"},neck:{id:"scarf",c:"#2e4a7a"},face:{id:"nope"},back:{id:"dragonwings"},paw:{id:"wand"}});
a.strictEqual(d.marks.top.length,lk.marks.top.length+6+4+3); // the crown: leaves in three layers, their veins, the band and its light; the wand: twig, grip, light; the scarf: wound twice round the neck, in the head's space
a.strictEqual(d.marks.body.length,lk.marks.body.length+4); // its long end over the back: cloth, two kinds of bands, fringe
a.strictEqual(d.marks.back.length,lk.marks.back.length+5); // the bat wings: the far wing, the near one, its bones, their light, the claw
a.ok(d.marks.top.some(m=>m.f==="#2e4a7a"));
a.deepStrictEqual(d.moves.slice(-3),["breathes fire","crowns itself","casts a spell"]); // back, neck, face, head, paw
a.strictEqual(lk.marks.top.length,S.look("house").marks.top.length); // not mutated
a.strictEqual(lk.moves.length,S.look("house").moves.length);
console.log("acc ok");
