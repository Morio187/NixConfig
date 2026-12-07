// bar furniture: 50 pieces, each one of CatMoves.js's props, with a real move where it teaches one
const fs=require("fs"),a=require("assert");
const C=new Function(fs.readFileSync(__dirname + "/../../services/Club.js","utf8").replace(".pragma library","")+";return {furniture}")();
const M=new Function(fs.readFileSync(__dirname + "/../../modules/bar/CatMoves.js","utf8").replace(".pragma library","")+";return {props,extra}")();
a.strictEqual(C.furniture.length,50);
a.strictEqual(new Set(C.furniture.map(f=>f.id)).size,50);
a.strictEqual(new Set(C.furniture.map(f=>f.name)).size,50);
a.ok(C.furniture.filter(f=>f.m).length>=25);
a.ok(new Set(C.furniture.map(f=>f.price)).size>=20);
for (const f of C.furniture) {
    a.ok(M.props[f.id], f.id+" has no prop");
    a.ok(!f.m || M.extra[f.m], f.id+" move "+f.m);
    a.ok(f.s>=1 && f.s<=4 && f.w>0 && f.price>=100, f.id);
}
console.log("furniture ok");
