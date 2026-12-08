// the counter's rules: orders, scoring, staff, upgrades and the run-on while nobody is there
const fs = require("fs");
const src = fs.readFileSync(__dirname + "/../../services/Counter.js", "utf8").replace(".pragma library", "");
const C = new Function(src + "; return { dose, pullQuality, DOSE, GRIND, BASKET, order, score, stars, shot, pay, cost, genCost, boost, nextMile, price, line, arrive, level, menu, advance, apprenticeMs, apprenticePay, rate, perMinute, renownFor, bonus, drinkById, LINE, ARRIVE, TICK };")();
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
    if (d.liquid === "milk" && !["whole", "oat"].includes(o.liquid)) throw new Error("milk " + o.liquid);
    if (!["espresso", "americano", "latte"].includes(C.order(rand, 0).drink)) throw new Error("level 0 menu");
}
eq(C.level(0), 0); eq(C.level(9), 0); eq(C.level(10), 1); eq(C.level(5000), 7);
eq(C.menu(0).length, 3); eq(C.menu(7).length, 8);

// a perfect cup scores 100 and tips; a wrong size alone still passes; a mess pays nothing
const o = { drink: "latte", size: "M", shots: 2, liquid: "oat", syrup: "vanilla", topping: "" };
const good = { size: "M", shots: [1, 1], liquid: "oat", fill: 0.9, syrup: "vanilla", topping: "" };
eq(C.score(o, good), 100); eq(C.stars(100), 3);
eq(C.pay({}, "latte", 100), 8); // 5 + latte 1 + tip 2
eq(C.score(o, Object.assign({}, good, { size: "L" })), 70); eq(C.pay({}, "americano", 70), 5);
eq(C.score(o, { size: "S", shots: [], liquid: "water", fill: 0.2, syrup: "", topping: "cocoa" }), 0);
eq(C.pay({ lv: { price: 3, tips: 2 } }, "americano", 95), 12);
near(C.pay({ renown: 3 }, "americano", 60), 6.5);
// grinding and weighing: 9 g a shot, up to three; a gram and a half off spoils it
eq(C.dose(0).shots, 0); eq(C.dose(4).shots, 0); eq(C.dose(18).shots, 2); eq(C.dose(18).q, 1);
near(C.dose(18.75).q, 0.5); eq(C.dose(20).q, 0); eq(C.dose(40).shots, 3);
eq(C.pullQuality(0.7, 9), 1); eq(C.pullQuality(0.7, 7), 0);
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
console.log("counter ok");
