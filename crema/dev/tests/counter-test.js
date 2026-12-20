// the counter's rules: orders, scoring, staff, upgrades and the run-on while nobody is there
const fs = require("fs");
const src = fs.readFileSync(__dirname + "/../../services/Counter.js", "utf8").replace(".pragma library", "");
const C = new Function(src + "; return { dose, pullQuality, DOSE, GRIND, BASKET, order, visit, wants, match, week, wareText, shotOf, wares, aim, steam, sweet, milkText, RESTOCK, HOPPER, CARTON, score, stars, shot, pay, cost, genCost, boost, nextMile, price, line, arrive, level, menu, advance, apprenticeMs, apprenticePay, rate, perMinute, renownFor, bonus, drinkById, LINE, ARRIVE, TICK, seasonal, festival, festRecipe, decor, decorById, decorSlots, syrupTones, drinks, syrups, toppings, perks, perkById, perkPoints, perkState, branches, passiveMult, fxMul, fxAdd, renownMult, grads, rush, night, milksFor, pass, PASTRY, HEAD, crowd, arrivals, upgrades, gens };")();
const eq = (a, b, m) => { if (a !== b) throw new Error(`${m || ""} ${a} !== ${b}`); };
const near = (a, b, m) => { if (Math.abs(a - b) > 1e-6) throw new Error(`${m || ""} ${a} != ${b}`); };
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// orders are well formed, and only from the drinks the cafe's level opens
for (let i = 0; i < 500; i++) {
    const o = C.order(rand, 7), d = C.drinkById[o.drink];
    if (!d) throw new Error("no drink " + o.drink);
    if (o.drink === "espresso") { eq(o.size, "S"); eq(o.liquid, ""); eq(o.syrup, ""); }
    if (o.drink === "mocha") eq(o.syrup, "chocolate");
    if (o.drink === "flatwhite" || o.drink === "cortado") eq(o.shots, 2);
    if (o.drink === "redeye") { eq(o.shots, 3); eq(o.liquid, "water"); }
    if (d.liquid === "milk" && !["whole", "oat", "almond", "soy"].includes(o.liquid)) throw new Error("milk " + o.liquid);
    if (o.drink === "hotchoc") { eq(o.shots, 0); eq(o.syrup, "chocolate"); eq(o.decaf, false); }
    if (o.drink === "tea") { eq(o.shots, 0); eq(o.liquid, "water"); if (!["black", "green", "mint"].includes(o.tea)) throw new Error("tea " + o.tea); }
    else eq(o.tea, "");
    if (o.note && (d.liquid !== "milk" || d.iced)) throw new Error("note on " + o.drink);
    if (d.iced) eq(o.topping, "");
    if (!["espresso", "americano", "latte"].includes(C.order(rand, 0).drink)) throw new Error("level 0 menu");
}
eq(C.level(0), 0); eq(C.level(9), 0); eq(C.level(10), 1); eq(C.level(5000), 7);
eq(C.menu(0).length, 3); eq(C.menu(7).length, 12);

// a perfect cup scores 100 and tips; a wrong size alone still passes; a mess pays nothing
const o = { drink: "latte", size: "M", shots: 2, liquid: "oat", syrup: "vanilla", topping: "" };
const good = { size: "M", shots: [1, 1], liquid: "oat", fill: 0.9, syrup: "vanilla", topping: "", temp: 62, foam: 0.3 };
eq(C.score(o, good), 100); eq(C.stars(100), 3);
eq(C.pay({}, "latte", 100), 8); // 5 + latte 1 + tip 2
eq(C.score(o, Object.assign({}, good, { size: "L" })), 70); eq(C.pay({}, "americano", 70), 5);
eq(C.score(o, { size: "S", shots: [], liquid: "water", fill: 0.2, syrup: "", topping: "cocoa" }), 0);
// the milk: a few degrees off is nothing, cold or scalded costs; the foam; decaf, ice and tea are each right or wrong
eq(C.score(o, Object.assign({}, good, { temp: 65 })), 100); eq(C.score(o, Object.assign({}, good, { temp: 5 })), 80);
eq(C.score(o, Object.assign({}, good, { temp: 80 })), 70); eq(C.score(o, Object.assign({}, good, { foam: 0.8 })), 85);
eq(C.score(o, Object.assign({}, good, { decaf: true })), 75); eq(C.score(Object.assign({}, o, { decaf: true }), Object.assign({}, good, { decaf: true })), 100);
eq(C.score(o, Object.assign({}, good, { ice: true })), 80);
const iced = { drink: "icedlatte", size: "M", ware: "glass", shots: 1, liquid: "soy", syrup: "", topping: "" };
eq(C.score(iced, { size: "M", ware: "glass", shots: [1], liquid: "soy", fill: 0.85, syrup: "", topping: "", ice: true, temp: 6, foam: 0.5 }), 100);
const tea = { drink: "tea", size: "L", ware: "mug", shots: 0, liquid: "water", syrup: "", topping: "", tea: "mint" };
eq(C.score(tea, { size: "L", ware: "mug", shots: [], liquid: "water", fill: 0.85, syrup: "", topping: "", tea: "mint" }), 100);
eq(C.score(tea, { size: "L", ware: "mug", shots: [], liquid: "water", fill: 0.85, syrup: "", topping: "", tea: "green" }), 75);
// notes move the aim: half milk, dry, extra foam, extra hot
near(C.aim(Object.assign({}, o, { note: "half milk" })).fill, 0.2 + 0.35); eq(C.aim(Object.assign({}, o, { note: "dry" })).foam, 1);
near(C.aim(Object.assign({}, o, { note: "extra foam" })).foam, 0.6); eq(C.aim(Object.assign({}, o, { note: "extra hot" })).temp, 70);
eq(C.aim(iced).temp, 4); eq(C.milkText(o), "steamed to 62°, some foam"); eq(C.milkText(iced), "cold, over ice");
// steaming: near the surface it foams and warms, deep it heats faster; the frother stops it at the heat
const cold = { amount: 1, temp: 5, foam: 0 };
let st = C.steam(cold, 5, 1, 0); near(st.temp, 15); near(st.foam, 0.35);
st = C.steam(cold, 40, 1, 0); near(st.temp, 21); eq(st.foam, 0);
eq(C.steam(cold, -1, 1, 0), cold); eq(C.steam({ amount: 0, temp: 5, foam: 0 }, 5, 1, 0).temp, 5);
eq(C.steam({ amount: 1, temp: 60, foam: 0 }, 40, 1, 62).temp, 62); eq(C.steam({ amount: 1, temp: 62, foam: 0 }, 5, 1, 62).foam, 0);
// stock: a hopper is 250 g, a carton four pitchers, each bought back for a few beans
eq(C.HOPPER, 250); eq(C.CARTON, 4); eq(C.RESTOCK.beans, 3); eq(C.RESTOCK.soy, 2);
eq(C.pay({ lv: { price: 3, tips: 2 } }, "americano", 95), 12);
near(C.pay({ renown: 3 }, "americano", 60), 6.5);
// grinding and weighing: 9 g a shot, up to three; a gram and a half off spoils it
eq(C.dose(0).shots, 0); eq(C.dose(4).shots, 0); eq(C.dose(18).shots, 2); eq(C.dose(18).q, 1);
near(C.dose(18.75).q, 0.5); eq(C.dose(20).q, 0); eq(C.dose(40).shots, 3);
eq(C.pullQuality(0.7, 9), 1); eq(C.pullQuality(0.7, 7), 0);
// tamped level it is all there; tamped crooked, six tenths at worst
eq(C.pullQuality(0.7, 9, 1), 1); near(C.pullQuality(0.7, 9, 0), 0.6); near(C.pullQuality(0.7, 9, 0.5), 0.8);
// the gauge upgrade widens the green
eq(C.sweet({}).join(), "0.6,0.8"); near(C.sweet({ lv: { gauge: 2 } })[0], 0.54); eq(C.shot(0.55), C.shot(0.55, C.sweet({})));
eq(C.shot(0.55, C.sweet({ lv: { gauge: 2 } })), 1); if (C.shot(0.55) >= 1) throw new Error("0.55 outside the green");
eq(C.score(o, Object.assign({}, good, { shots: [0, 0] })), 80); // two ruined shots cost a fifth
eq(C.shot(0.7), 1); eq(Math.round(C.shot(0.9) * 1000), 667); eq(C.shot(0), 0);

// upgrades grow and stop at the top; staff and kit grow by 15% and double at milestones
eq(C.cost("price", 0), 60); eq(C.cost("price", 1), 96); eq(C.cost("queue", 5), 0);
eq(C.genCost("apprentice", 0), 40); eq(C.genCost("apprentice", 1), 46);
eq(C.boost(9), 1); eq(C.boost(10), 2); eq(C.boost(25), 4); eq(C.nextMile(10), 25); eq(C.nextMile(300), 0);
eq(C.line({ lv: { queue: 2 } }), 14); eq(C.arrive({ lv: { sign: 1 } }), 51000);
near(C.rate({ gens: { grinder: 10 } }), 2); // 10 x 0.1 x 2
near(C.rate({ gens: { grinder: 1 }, lv: { card: 5 }, renown: 2 }), 0.1 * 1.5 * 1.2);

// run on: one customer a minute, never more than the line holds
const s = { line: [], arriveAt: 0, apprAt: 0, paidAt: 0, next: 0, served: 0 };
let r = C.advance(s, 3 * C.ARRIVE, {}, rand, ["bird"]);
eq(s.line.length, 3); eq(r.beans, 0);
C.advance(s, 60 * C.ARRIVE, {}, rand, ["bird"]);
eq(s.line.length, C.LINE, "line full");
// ten apprentices with a milestone serve two a minute, but only one comes in a minute: each pays a fifth of the price.
// They serve from the back and leave the front one for you, so one always waits
const t = { line: [], arriveAt: 0, apprAt: 0, paidAt: 0, next: 0, served: 0 };
r = C.advance(t, 60 * C.ARRIVE + 1, { gens: { apprentice: 10 } }, rand, ["bird"]);
eq(r.served, 59, "apprentice served"); near(r.beans, 59); eq(t.line.length, 1); eq(t.line[0].id, 0, "the front one is left");
// a full line: the back one goes, the front stays
const one = { gens: { apprentice: 1 } }, T = 1e6;
const f = { line: [{ id: 0 }, { id: 1 }, { id: 2 }], arriveAt: T, apprAt: T - C.apprenticeMs(one), paidAt: T, next: 3, served: 0 };
C.advance(f, T + 1, one, rand, ["bird"]);
eq(f.line.map(c => c.id).join(), "0,1", "back served, front kept");
const g = { line: [{ id: 0 }], arriveAt: T, apprAt: T - C.apprenticeMs(one), paidAt: T, next: 1, served: 0 };
eq(C.advance(g, T + 1, one, rand, ["bird"]).served, 0, "a lone customer is yours"); eq(g.line.length, 1);
near(C.perMinute({ gens: { apprentice: 10 } }), 1);
// the kit pays each tick, in fractions
const h = { line: [], arriveAt: 0, apprAt: 0, paidAt: 0, next: 0, served: 0 };
r = C.advance(h, 3 * C.TICK + 5, { gens: { grinder: 3 } }, rand, ["bird"]);
near(r.beans, 0.3 * 30 / 60); eq(h.paidAt, 3 * C.TICK);
// renown: the square root of all earned over 500
eq(C.renownFor(499), 0); eq(C.renownFor(500), 1); eq(C.renownFor(8000), 4);

// the board's current bonus per upgrade
eq(C.bonus("sign", 0), "a customer every 60 s"); eq(C.bonus("sign", 1), "a customer every 51 s");
eq(C.bonus("queue", 2), "14 can wait"); eq(C.bonus("price", 3), "8 beans a drink");
eq(C.bonus("tips", 1), "a perfect cup tips 3"); eq(C.bonus("training", 2), "apprentices 30% faster");
eq(C.bonus("card", 4), "+40% without you"); eq(C.bonus("training", 0), "none yet");
eq(C.bonus("doser", 1), "stops at 9, 18 and 27 g"); eq(C.bonus("doser", 0), "none yet");
eq(C.bonus("gauge", 0), "green on 20% of the dial"); eq(C.bonus("gauge", 3), "green on 38% of the dial");
eq(C.bonus("frother", 1), "stops at the order's heat");

// cups: each drink in its own, a fifth to go (never an espresso), sizes only where the cup has them
let togo = 0;
for (let i = 0; i < 2000; i++) {
    const o = C.order(rand, 7);
    if (!C.wares[o.ware].includes(o.size)) throw new Error(`${o.ware} ${o.size}`);
    if (o.ware === "paper") togo++;
    else eq(o.ware, C.drinkById[o.drink].ware);
    if (o.drink === "espresso") { eq(o.ware, "demitasse"); eq(o.size, "S"); }
    if (o.drink === "cortado") eq(o.size, "S");
}
if (togo < 250 || togo > 400) throw new Error("to go " + togo);
eq(C.wareText({ ware: "paper", size: "L" }), "large to go"); eq(C.wareText({ ware: "cup", size: "M" }), "cup and saucer");
eq(C.wareText({ size: "S" }), "small glass", "a saved order is a glass");
eq(C.shotOf("demitasse"), 0.3); eq(C.shotOf("mug"), 0.1);
// the wrong cup is the wrong size; a saved order without a cup is a glass
eq(C.score(Object.assign({ ware: "mug" }, o, { ware: "mug" }), good), 70);
eq(C.score(Object.assign({}, o, { ware: "glass" }), good), 100);
// who comes in: at level 1 one drink each; later groups of 2-4, now and then the critic or an office of 6-10 to go
for (let i = 0; i < 300; i++) {
    const v = C.visit(rand, 0);
    eq(v.orders.length, 1); eq(v.vip, "");
}
const kinds = {};
for (let i = 0; i < 4000; i++) {
    const v = C.visit(rand, 5), n = v.orders.length;
    const k = v.vip || (n > 1 ? "group" : "one");
    kinds[k] = (kinds[k] || 0) + 1;
    if (v.vip === "office") { if (n < 6 || n > 10) throw new Error("office " + n); v.orders.forEach(x => eq(x.ware, "paper")); }
    else if (v.vip === "critic") eq(n, 1);
    else if (n < 1 || n > 4) throw new Error("group " + n);
}
["one", "group", "critic", "office"].forEach(k => { if (!kinds[k]) throw new Error("never " + k); });
if (kinds.group < 450 || kinds.group > 750) throw new Error("groups " + kinds.group);
eq(C.visit(rand, 3, true).vip, "star");
eq(C.wants({ order: o }).length, 1, "a saved line"); eq(C.wants({ orders: [o, o] }).length, 2);
// a cup goes to the drink of the group it is closest to
const espresso = { drink: "espresso", size: "S", ware: "demitasse", shots: 1, liquid: "", syrup: "", topping: "" };
const m = C.match({ orders: [espresso, o] }, good);
eq(m.i, 1); eq(m.score, 100);
// pay: the critic's rave, the famous guest, the office
eq(C.pay({}, "americano", 96, "critic"), 57); eq(C.pay({}, "americano", 94, "critic"), 7);
eq(C.pay({}, "americano", 60, "star"), 30); eq(C.pay({}, "americano", 60, "office"), 7.5); eq(C.pay({}, "americano", 40, "star"), 0);
// apprentices serve the critic, and leave the front, the star and a group with drinks on the tray; a group goes a drink at a time
const v = { line: [{ id: 0, orders: [o] }, { id: 1, orders: [o, o] }, { id: 2, vip: "critic", orders: [o] }, { id: 3, made: [good], orders: [o] }],
    arriveAt: T, apprAt: T - C.apprenticeMs(one), paidAt: T, next: 4, served: 0 };
C.advance(v, T + 1, one, rand, ["bird"]);
eq(v.line.map(c => c.id + ":" + C.wants(c).length).join(), "0:1,1:2,3:1", "critic served");
const fv = { line: [{ id: 0, vip: "critic", orders: [o] }, { id: 1, vip: "star", orders: [o] }],
    arriveAt: T, apprAt: T - C.apprenticeMs(one), paidAt: T, next: 2, served: 0 };
eq(C.advance(fv, T + 1, one, rand, ["bird"]).served, 0, "front critic and star stay yours");
// an office at the back goes down a drink at a time, and a line of offices does not stall
const ov = { line: [{ id: 0, orders: [o] }, { id: 1, vip: "office", orders: [o, o, o] }, { id: 2, vip: "office", orders: [o, o] }],
    arriveAt: T, apprAt: T - C.apprenticeMs(one), paidAt: T, next: 3, served: 0 };
eq(C.advance(ov, T + 1, one, rand, ["bird"]).served, 1);
eq(ov.line.map(c => c.id + ":" + C.wants(c).length).join(), "0:1,1:3,2:1", "office a drink at a time");
// the week's famous guest comes once a week, from level 2
const w = { line: [], arriveAt: 0, apprAt: 0, paidAt: 0, next: 0, served: 20 };
C.advance(w, 9 * C.ARRIVE, { lv: { queue: 5 } }, () => 0.05, ["bird"]);
eq(w.line.filter(c => c.vip === "star").length, 1, "one star"); eq(w.starWeek, C.week(C.ARRIVE));
eq(C.week(0), 0); eq(C.week(4 * 86400000 - 1), 0, "Thursday 1 Jan 1970 to Sunday"); eq(C.week(4 * 86400000), 1, "Monday");
// the season's lattes only in their week, the festival latte on the first weekend of a month, each always with its
// syrup and topping; and every syrup has a colour
eq(C.seasonal({ seasons: ["halloween"] }).map(d => d.id).join(), "pumpkin"); eq(C.seasonal({}).length, 0); eq(C.seasonal(null).length, 0);
const xmas = { seasons: ["christmas"], fest: true, month: 11 };
let nSeason = 0, nFest = 0;
for (let i = 0; i < 2000; i++) {
    const o = C.order(rand, 0, false, xmas), d = C.drinkById[o.drink];
    if (d.season && d.season !== "christmas") throw new Error("out of season " + o.drink);
    if (o.drink === "gingerbread") { nSeason++; eq(o.syrup, "gingerbread"); eq(o.topping, "nutmeg"); }
    if (o.drink === "festival") { nFest++; eq(o.syrup, C.festRecipe(11).syrup); eq(o.topping, C.festRecipe(11).topping); }
}
if (nFest < 400 || nFest > 600) throw new Error("festival share " + nFest);
if (nSeason < 350 || nSeason > 600) throw new Error("season share " + nSeason);
for (let i = 0; i < 300; i++) if (C.drinkById[C.order(rand, 7).drink].season || C.order(rand, 7).drink === "festival") throw new Error("seasonal without ctx");
C.drinks.forEach(d => { if (d.syrup && !C.syrupTones[d.syrup]) throw new Error("no tone " + d.syrup); });
C.syrups.forEach(s => { if (!C.syrupTones[s]) throw new Error("no tone " + s); });
for (let m = 0; m < 12; m++) { const r = C.festRecipe(m); if (!C.syrupTones[r.syrup] || !C.toppings.includes(r.topping)) throw new Error("recipe " + m); }
eq(C.festival(new Date(2026, 11, 5)), true, "Sat 5 Dec"); eq(C.festival(new Date(2026, 11, 6)), true, "Sun 6 Dec");
eq(C.festival(new Date(2026, 11, 12)), false, "Sat 12 Dec"); eq(C.festival(new Date(2026, 10, 1)), false, "Sun 1 Nov, before the Saturday");
eq(C.festival(new Date(2026, 10, 7)), true, "Sat 7 Nov"); eq(C.festival(new Date(2026, 10, 8)), true, "Sun 8 Nov"); eq(C.festival(new Date(2026, 11, 8)), false, "Tue 8 Dec");
eq(C.pay({}, "americano", 70, "", { fest: true }), 10, "double on a festival"); eq(C.pay({}, "pumpkin", 70), 8);
const sv = { line: [], arriveAt: 0, apprAt: 0, paidAt: 0, next: 0, served: 0 };
C.advance(sv, 40 * C.ARRIVE, { lv: { queue: 5 } }, rand, ["bird"], { seasons: ["halloween"] });
if (!sv.line.some(c => C.wants(c).some(o => o.drink === "pumpkin"))) throw new Error("no pumpkin in the line");
// the decor: each slot has a free first piece, and ids are unique
C.decorSlots.forEach(sl => { const ds = C.decor.filter(d => d.slot === sl); if (ds.length < 3 || ds[0].cost !== 0) throw new Error("slot " + sl); });
eq(Object.keys(C.decorById).length, C.decor.length);
// the perks: five branches of eight, each a ladder 1,2,2,3,3,4,5,6; each changes its rule, and none without it
eq(C.perks.length, 40); C.branches.forEach(b => eq(C.perks.filter(p => p.branch === b.id).map(p => p.cost).join(), "1,2,2,3,3,4,5,6", b.id));
eq(C.perks.reduce((t, p) => t + p.cost, 0), 130); eq(Object.keys(C.perkById).length, 40, "unique ids");
const pk = ps => ({ renown: 6, perks: ps });
eq(C.perkPoints(pk(["regulars", "door"])), 3); eq(C.perkPoints({}), 0);
eq(C.perkState(pk([]), "regulars"), "open"); eq(C.perkState(pk([]), "door"), "locked");
eq(C.perkState(pk(["regulars"]), "door"), "open"); eq(C.perkState(pk(["regulars", "door", "hand"]), "rush"), "open"); eq(C.perkState(pk(["regulars", "door", "rush"]), "word"), "short");
eq(C.perkState(pk(["regulars"]), "regulars"), "own");
eq(C.arrive(pk(["regulars"])), 54000); eq(C.line(pk(["regulars", "door", "terrace"])), C.LINE + 8);
near(C.sweet(pk(["hand"]))[0], 0.56); near(C.sweet(pk(["hand", "green"]))[1], 0.88);
near(C.pay({}, "americano", 95), 5 + 2); near(C.pay({ perks: ["tips"] }, "americano", 95), 5 + 4);
near(C.pay({ perks: ["signature"] }, "americano", 95), 7 * 1.5); near(C.pay({ perks: ["signature"] }, "americano", 70), 5);
near(C.pay({ perks: ["favourite"] }, "americano", 70, "", { fest: true }), 15);
near(C.passiveMult({ perks: ["overtime", "wholesale"] }), 1.5625); near(C.passiveMult({ renown: 2 }), 1.2);
near(C.renownMult({ renown: 10, perks: ["investors"] }), 2.2); eq(C.renownFor(8000, { perks: ["franchise"] }), 5);
eq(C.pay({}, "americano", 45), 0); eq(C.pay({ perks: ["kind"] }, "americano", 45), 5); eq(C.pass({ perks: ["kind"] }), 40);
near(C.pay({ perks: ["champion", "dualhead"] }, "americano", 70), 12.5); near(C.pay({ perks: ["blend"] }, "americano", 70), 7);
near(C.pay({ perks: ["darling"] }, "americano", 96, "critic"), 107); near(C.pay({ perks: ["photowall"] }, "americano", 60, "star"), 55);
eq(C.crowd({ perks: ["crowd"] }), 2); near(C.fxMul({ perks: ["hoppers"] }, "use"), 0.5);
// the morning rush and the night: by the hour in ctx, only with the perk
const rushed = { perks: ["rush"], hour: 8 };
eq(C.rush(rushed), true); eq(C.rush({ perks: ["rush"], hour: 9 }), false); eq(C.rush({ hour: 8 }), false);
eq(C.arrive({}, rushed), 30000); near(C.pay({}, "americano", 70, "", rushed), 10);
eq(C.night({ perks: ["late"], hour: 23 }), true); eq(C.night({ perks: ["late"], hour: 5 }), true); eq(C.night({ perks: ["late"], hour: 12 }), false);
near(C.pay({}, "americano", 70, "", { perks: ["late"], hour: 22 }), 7.5);
{ seed = 4; let n = 0; for (let k = 0; k < 2000; k++) if (C.drinkById[C.order(rand, 5, false, { perks: ["late"], hour: 22 }).drink].night) n++;
  if (n < 450 || n > 750) throw new Error("night drinks " + n);
  seed = 4; for (let k = 0; k < 2000; k++) if (C.drinkById[C.order(rand, 5, false, { perks: ["late"], hour: 12 }).drink].night) throw new Error("a night drink by day"); }
if (C.menu(9).some(d => d.night)) throw new Error("night drinks on the day menu");
{ seed = 2; const o = Array.from({ length: 400 }, () => C.order(rand, 5, false, { perks: ["late"], hour: 22 })).find(o => o.drink === "nightcap");
  eq(o.decaf, true, "a nightcap is decaf"); eq(o.syrup, "vanilla"); eq(o.topping, "nutmeg"); }
// the milk menu: coconut in the fridge and on orders, a plant milk two more
eq(C.milksFor({}).includes("coconut"), false); eq(C.milksFor({ perks: ["milkmenu"] }).includes("coconut"), true);
{ seed = 6; let co = 0; for (let k = 0; k < 3000; k++) if (C.order(rand, 5, false, { perks: ["milkmenu"] }).liquid === "coconut") co++; if (co < 60) throw new Error("coconut " + co); }
near(C.pay({ perks: ["milkmenu"] }, { drink: "latte", liquid: "oat" }, 70), 8); near(C.pay({ perks: ["milkmenu"] }, { drink: "latte", liquid: "whole" }, 70), 6);
// the bakery: a pastry on some orders, plated it pays three (six with the night baker), the wrong one costs the score
{ seed = 8; let pa = 0; for (let k = 0; k < 2000; k++) if (C.order(rand, 5, false, { perks: ["bakery"] }).pastry) pa++; if (pa < 400 || pa > 600) throw new Error("pastries " + pa);
  seed = 8; for (let k = 0; k < 500; k++) if (C.order(rand, 5, false, null).pastry) throw new Error("a pastry without the bakery"); }
near(C.pay({}, { drink: "americano", pastry: "cake" }, 70, "", null, { pastry: "cake" }), 5 + C.PASTRY);
near(C.pay({}, { drink: "americano", pastry: "cake" }, 70, "", null, { pastry: "" }), 5);
near(C.pay({ perks: ["baker"] }, { drink: "americano", pastry: "cake" }, 70), 5 + 2 * C.PASTRY);
// catering: eight to twelve to go with a due, staff make it a cup at a time; three times, half again late
{ seed = 9; let ca = null; for (let k = 0; k < 4000 && !ca; k++) { const v = C.visit(rand, 3, false, { perks: ["catering"] }); if (v.vip === "catering") ca = v; }
  if (!ca || ca.orders.length < 8 || ca.orders.length > 12 || ca.orders.some(o => o.ware !== "paper")) throw new Error("catering " + JSON.stringify(ca));
  seed = 9; for (let k = 0; k < 4000; k++) if (C.visit(rand, 3, false, null).vip === "catering") throw new Error("catering without the perk"); }
near(C.pay({}, "americano", 70, "catering"), 15); near(C.pay({}, "americano", 70, "late"), 7.5);
{ const cv = { line: [{ id: 0, kind: "bird", orders: [{ drink: "latte" }], made: [] }, { id: 1, kind: "bird", vip: "catering", due: 0, orders: [{ drink: "latte" }, { drink: "latte" }], made: [] }],
    arriveAt: 1e12, apprAt: 0, paidAt: 0, next: 2, served: 0 };
  const ms = C.apprenticeMs({ gens: { apprentice: 1 } }), ar = C.advance(cv, ms * 2, { gens: { apprentice: 1 } }, rand, ["bird"]);
  eq(ar.served, 2, "apprentices finish a catering order"); eq(ar.taught, 2); near(ar.beans, 2 * C.apprenticePay({})); eq(cv.line.length, 1);
  const one = () => ({ line: [{ id: 0, kind: "bird", orders: [{ drink: "latte" }], made: [] }, { id: 1, kind: "bird", vip: "catering", due: 1 + C.HEAD, orders: [{ drink: "americano" }], made: [] }],
    arriveAt: 1e12, apprAt: 0, headAt: 1, paidAt: 0, next: 2, served: 0 });
  near(C.advance(one(), 1 + C.HEAD, { perks: ["head"] }, rand, ["bird"]).beans, 3 * 7, "the head barista on time: three times");
  const lv = one(); lv.line[1].due = 0;
  near(C.advance(lv, 1 + C.HEAD, { perks: ["head"] }, rand, ["bird"]).beans, 1.5 * 7, "late: half again"); eq(lv.line.length, 1);
  const tray = one(); tray.line[1].made = [{ drink: "latte", score: 90 }];
  eq(C.advance(tray, 1 + C.HEAD, { perks: ["head"] }, rand, ["bird"]).served, 0, "staff leave a catering order you started"); }
// staff: quick hands, school, graduation, the head barista, the merch shelf
near(C.apprenticeMs({ gens: { apprentice: 1 }, perks: ["quick"] }), C.apprenticeMs({ gens: { apprentice: 1 } }) / 1.2);
near(C.apprenticePay({ perks: ["school"] }), C.apprenticePay({}) * 1.5);
eq(C.grads({ gens: { apprentice: 2 }, perks: ["grads"], taught: 250 }), 2); eq(C.grads({ gens: { apprentice: 2 }, perks: ["grads"], taught: 150 }), 1); eq(C.grads({ gens: { apprentice: 2 }, taught: 250 }), 0);
near(C.apprenticeMs({ gens: { apprentice: 1 }, perks: ["grads"], taught: 100 }), C.apprenticeMs({ gens: { apprentice: 1 } }) / 3);
{ const hv = { line: [{ id: 0, kind: "bird", orders: [{ drink: "latte" }], made: [] }, { id: 1, kind: "bird", orders: [{ drink: "americano" }], made: [] }],
    arriveAt: 1e12, apprAt: 0, headAt: 1, paidAt: 0, next: 2, served: 0 };
  const hr = C.advance(hv, 1 + C.HEAD, { perks: ["head"] }, rand, ["bird"]);
  eq(hr.served, 1, "the head barista serves the back"); eq(hr.taught, 0); near(hr.beans, 7); eq(hv.line.length, 1); }
near(C.rate({ perks: ["merch"] }), 2.5); eq(C.rate({}), 0);
// word of mouth: the critic twice as often
let crit = [0, 0];
[1, 2].forEach((b, i) => { seed = 11; for (let k = 0; k < 20000; k++) if (C.visit(rand, 3, false, null, b).vip === "critic") crit[i]++; });
if (crit[1] < crit[0] * 1.7) throw new Error("word of mouth " + crit);
// more customers: the awning sooner, the A-board and the tram several at once, the bench a longer line, the
// record player more groups; old saves (no new levels) run as before
eq(C.crowd({}), 1); eq(C.crowd({ lv: { board: 2, tram: 3 } }), 3);
eq(C.arrive({ lv: { awning: 1 } }), 54000); eq(C.line({ lv: { bench: 2 } }), C.LINE + 6);
seed = 5; let two = 0; for (let k = 0; k < 4000; k++) two += C.arrivals({ lv: { board: 1 } }, rand); if (two < 4800 || two > 5200) throw new Error("a quarter bring a friend " + two);
{ let calls = 0; eq(C.arrivals({}, () => (calls++, 0)), 1); eq(calls, 0, "no draw without the board or the tram"); }
const cr = { line: [], arriveAt: 0, apprAt: 0, paidAt: 0, next: 0, served: 0 };
C.advance(cr, 3 * C.ARRIVE, { lv: { tram: 2 } }, rand, ["bird"]);
eq(cr.line.length, 6, "the tram lets off two each time");
C.advance(cr, 60 * C.ARRIVE, { lv: { tram: 2 } }, rand, ["bird"]);
eq(cr.line.length, C.LINE, "never past the line's room");
near(C.perMinute({ gens: { apprentice: 100 }, lv: { tram: 2 } }), Math.min(60000 / C.apprenticeMs({ gens: { apprentice: 100 } }), 2) * C.apprenticePay({}));
seed = 3; let gr = [0, 0]; [0, 0.25].forEach((m, i) => { for (let k = 0; k < 20000; k++) if (C.visit(rand, 0, false, null, 1, m).orders.length > 1) gr[i]++; });
if (gr[1] < gr[0] * 2) throw new Error("the record player's groups " + gr);
C.upgrades.forEach(u => { if (C.bonus(u.id, 0) === "" || C.bonus(u.id, u.max) === "") throw new Error("no board text for " + u.id); });
console.log("counter ok");
