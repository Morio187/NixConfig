const fs=require("fs"),assert=require("assert");
const C=new Function(fs.readFileSync(__dirname + "/../../services/Club.js","utf8").replace(".pragma library","")+";return {need,catNeed,levelOf,perks,titles,titleAt,xpOf,streak,moods,moodOf,ach,achById,progress,earned}")();
console.log("achievements", C.ach.length);
assert.strictEqual(C.ach.length, 321);
const V=new Function(require("fs").readFileSync(__dirname + "/../../services/Club.js","utf8").replace(".pragma library","")+";return visitors")();
for (const v of V) assert(C.ach.some(a => a.key === "v-" + v.id), "no achievement for " + v.id);
assert.strictEqual(new Set(C.ach.map(a=>a.id)).size, C.ach.length, "dupe ach ids");
// a count of one reads as one: "once", "1 tin", never "1 times" or "1 tins"
for (const a of C.ach) assert(!/\b1 (times|(?!famous)\w+s)\b/.test(a.desc), "plural for one: " + a.desc);
assert.strictEqual(C.achById["pets-1"].desc, "Pet the cat once");
assert.strictEqual(C.achById["accs-1"].desc, "Buy 1 accessory");
assert.strictEqual(C.achById["cPhotos-1"].desc, "Serve 1 famous guest");
assert.strictEqual(C.ach.find(a => a.desc.startsWith("Draw 1 shiny")).desc, "Draw 1 shiny skin");
assert.strictEqual(new Set(C.ach.map(a=>a.name)).size, C.ach.length, "dupe ach names " + C.ach.map(a=>a.name).filter((x,i,a)=>a.indexOf(x)!==i));
assert.strictEqual(C.levelOf(0,C.need),1); assert.strictEqual(C.levelOf(200,C.need),2); assert.strictEqual(C.levelOf(199,C.need),1);
assert.strictEqual(C.levelOf(C.catNeed(30),C.catNeed),30);
assert.strictEqual(C.need(30),330600); assert.strictEqual(C.catNeed(2),80); assert.strictEqual(C.levelOf(659,C.need),2);
assert.strictEqual(C.titleAt(1),"Walk-in"); assert.strictEqual(C.titleAt(12),"Bean Me Up"); assert.strictEqual(C.titleAt(31),"Café owner"); assert.strictEqual(C.titles.length,50);
assert.deepStrictEqual(C.perks(10),{beans:100,tins:1,title:"Head barista"});
assert.strictEqual(C.moodOf(0),"grumpy"); assert.strictEqual(C.moodOf(70),"happy"); assert.strictEqual(C.moodOf(100),"overjoyed");
assert(C.earned(C.achById["opened-10"],{opened:10})); assert(!C.earned(C.achById["opened-10"],{opened:9}));
console.log("cat L10", C.catNeed(10), "L30", C.catNeed(30), "| acct L10", C.need(10), "L50", C.need(50));
console.log("ok");
{ // barista quests
const Q=new Function(fs.readFileSync(__dirname + "/../../services/Club.js","utf8").replace(".pragma library","")+";return {quests,questsOf}")();
const a=Q.questsOf("2026-12-07"), b=Q.questsOf("2026-12-07"), c=Q.questsOf("2026-12-14");
assert.deepStrictEqual(a.map(q=>q.id), b.map(q=>q.id), "same week, same quests");
assert.strictEqual(new Set(a.map(q=>q.id)).size, 3, "three different quests"); assert.strictEqual(new Set(a.map(q=>q.key)).size, 3, "three different stats");
const seen=new Set(); for(let d=1;d<=1000;d++){ Q.questsOf("2026-W"+d).forEach(q=>seen.add(q.id)); }
assert.strictEqual(seen.size, Q.quests.length, "every quest comes up");
assert.strictEqual(Q.quests.length, 300); assert.strictEqual(Q.quests.find(q=>q.id==="xpGained-1").desc, "Earn 1,000 XP"); assert(!Q.quests.some(q=>q.key==="level"||q.key==="catLevel"), "no level quests"); assert.strictEqual(Q.quests.find(q=>q.id==="deskMin-8").desc, "Spend 10 hours at the desk");
console.log("quests", a.map(q=>q.id).join(","), "|", c.map(q=>q.id).join(","));
}
// "Every set" names the number of sets
{ const Sk = new Function(require("fs").readFileSync(__dirname + "/../../modules/bar/Skins.js", "utf8").replace(".pragma library", "") + ";return {sets}")();
  assert.strictEqual(C.ach.find(a => a.id === "sets-all").n, Sk.sets.length, "sets-all out of date"); }
