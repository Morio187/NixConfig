const fs=require("fs"),assert=require("assert");
const C=new Function(fs.readFileSync(__dirname + "/../../services/Club.js","utf8").replace(".pragma library","")+";return {need,catNeed,levelOf,perks,titles,titleAt,xpOf,streak,moods,moodOf,ach,achById,progress,earned}")();
console.log("achievements", C.ach.length);
assert(C.ach.length >= 100);
assert.strictEqual(new Set(C.ach.map(a=>a.id)).size, C.ach.length, "dupe ach ids");
assert.strictEqual(new Set(C.ach.map(a=>a.name)).size, C.ach.length, "dupe ach names " + C.ach.map(a=>a.name).filter((x,i,a)=>a.indexOf(x)!==i));
assert.strictEqual(C.levelOf(0,C.need),1); assert.strictEqual(C.levelOf(100,C.need),2); assert.strictEqual(C.levelOf(99,C.need),1);
assert.strictEqual(C.levelOf(C.catNeed(30),C.catNeed),30);
assert.strictEqual(C.titleAt(1),"Walk-in"); assert.strictEqual(C.titleAt(12),"Head barista");
assert.deepStrictEqual(C.perks(10),{beans:100,tins:1,title:"Head barista"});
assert.strictEqual(C.moodOf(0),"grumpy"); assert.strictEqual(C.moodOf(70),"happy"); assert.strictEqual(C.moodOf(100),"overjoyed");
assert(C.earned(C.achById["opened-10"],{opened:10})); assert(!C.earned(C.achById["opened-10"],{opened:9}));
console.log("cat L10", C.catNeed(10), "L30", C.catNeed(30), "| acct L10", C.need(10), "L50", C.need(50));
console.log("ok");
{ // barista quests
const Q=new Function(fs.readFileSync(__dirname + "/../../services/Club.js","utf8").replace(".pragma library","")+";return {quests,questsOf}")();
const a=Q.questsOf("2026-12-07"), b=Q.questsOf("2026-12-07"), c=Q.questsOf("2026-12-14");
assert.deepStrictEqual(a.map(q=>q.id), b.map(q=>q.id), "same week, same quests");
assert.strictEqual(new Set(a.map(q=>q.id)).size, 3, "three different quests");
const seen=new Set(); for(let d=1;d<=60;d++){ Q.questsOf("2026-W"+d).forEach(q=>seen.add(q.id)); }
assert.strictEqual(seen.size, Q.quests.length, "every quest comes up");
assert.strictEqual(Q.quests.find(q=>q.id==="desk").desc, "Spend 10 hours at the desk");
console.log("quests", a.map(q=>q.id).join(","), "|", c.map(q=>q.id).join(","));
}
// "Every set" names the number of sets
{ const Sk = new Function(require("fs").readFileSync(__dirname + "/../../modules/bar/Skins.js", "utf8").replace(".pragma library", "") + ";return {sets}")();
  assert.strictEqual(C.ach.find(a => a.id === "sets-all").n, Sk.sets.length, "sets-all out of date"); }
