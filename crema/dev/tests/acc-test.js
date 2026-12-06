const fs=require("fs");
let src=fs.readFileSync(__dirname + "/../../modules/bar/Skins.js","utf8").replace(".pragma library","");
src=src.replace(/^\.import .*$/mg,"");
const S=new Function(src+";return {look,dress,accessories,accById,slots,gear};")();
const a=require("assert");
a.strictEqual(S.accessories.length,15);
a.ok(S.accById.scarf.coloured && !S.accById.crown.coloured);
const lk=S.look("house");
a.strictEqual(S.dress(lk,{}),lk);
const d=S.dress(lk,{head:{id:"crown"},neck:{id:"scarf",c:"#2e4a7a"},face:{id:"nope"}});
a.strictEqual(d.marks.top.length,lk.marks.top.length+2);
a.strictEqual(d.marks.body.length,lk.marks.body.length+2);
a.strictEqual(d.marks.body.at(-2).f,"#2e4a7a");
a.strictEqual(lk.marks.top.length,S.look("house").marks.top.length); // not mutated
console.log("acc ok");
