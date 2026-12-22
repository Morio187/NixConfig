// Club.statsOf (shared with the phone) gives exactly what Club.qml's stats binding gave before it moved there.
// usage: node stats-test.js [club.json wardrobe.json] — a copy of real state, or a small built-in one
const fs = require("fs"), assert = require("assert");
const load = (f, names) => new Function(fs.readFileSync(__dirname + "/../../" + f, "utf8").replace(".pragma library", "") + ";return {" + names + "}")();
const C = load("services/Club.js", "statsOf,levelOf,need,catNeed,visitors");
const S = load("modules/bar/Skins.js", "byId,ownCounts,sets,slots,accessories,list");
const [cf, wf] = process.argv.slice(2);
const a = cf ? JSON.parse(fs.readFileSync(cf)) : { xp: 1234, catXp: 456, stats: { deskMin: 125, toyPlays: 3 }, themes: ["x"], told: ["a", "b"],
    letters: [], furniture: ["lamp"], stars: 0, regulars: { bird: 2 }, second: "", catName: "Bo", gifts: { g1: 1 }, birthday: "" };
const wj = wf ? JSON.parse(fs.readFileSync(wf)) : { owned: { [S.list[0].id]: 2, [S.list[1].id]: 1 }, shinies: {}, opened: 3, earned: 99, worn: ["house"], accs: [] };
const w = { opened: wj.opened, count: Object.keys(wj.owned).filter(id => S.byId[id]).length, earned: wj.earned, worn: wj.worn, shinies: wj.shinies, accs: wj.accs };
const owns = Object.assign({ maxDup: Math.max(0, ...Object.values(wj.owned)) }, S.ownCounts(wj.owned));
const done = S.sets.filter(st => st.skins.every(id => wj.owned[id])).map(st => st.id);
const best = 7, catLevel = C.levelOf(a.catXp, C.catNeed), level = C.levelOf(a.xp, C.need), giftKinds = Object.keys(a.gifts).length;
// Club.qml's binding as it was (2026-12-22)
const s = Object.assign({}, a.stats, owns);
const before = Object.assign(s, {
    opened: w.opened, count: w.count, earned: w.earned, worn: w.worn.length,
    shinies: Object.keys(w.shinies).length, accs: w.accs.length,
    catLevel, level, best, sets: done.length, themes: a.themes.length,
    deskHours: Math.floor((a.stats.deskMin ?? 0) / 60), birthday: a.birthday ? 1 : 0, ach: a.told.length,
    letters: a.letters.length, furniture: a.furniture.length, stars: a.stars, kinds: Object.keys(a.regulars).length,
    second: a.second ? 1 : 0, named: a.catName ? 1 : 0, giftKinds
}, ...C.visitors.map(v => ({ ["v-" + v.id]: a.regulars[v.id] ?? 0 })),
    ...S.slots.map(sl => ({ ["ac-" + sl.id]: S.accessories.every(x => x.slot !== sl.id || w.accs.includes(x.id)) ? 1 : 0 })));
const after = C.statsOf(a, w, owns, done.length, best, S.slots, S.accessories);
assert.deepStrictEqual(after, before);
console.log("stats-test: ok,", Object.keys(after).length, "keys");
