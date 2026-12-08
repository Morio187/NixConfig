.pragma library

// The counter's rules (Counter.qml keeps the state, modules/counter draws it), kept apart so they can be tested.
// Customers come in one a minute while there is room in the line; each wants one drink. The barista builds it:
// a cup, espresso ground and weighed into the handle on the scale (DOSE grams a shot), locked in and pulled on
// the machine, a liquid poured to the line, a syrup and a topping. score() marks
// it out of 100; from PASS it pays, from TIP it tips. Beans come in fractions (0.x a minute) and are handed to
// the wardrobe whole.
// The incremental part, all bought with beans:
//   staff and kit (gens): bought again and again, each one dearer (GROW); at 10, 25, 50, 100 and 200 owned
//     one kind works twice as hard. Apprentices serve the line; the rest pay a little each minute.
//   upgrades: levels up to a max: more customers, a longer line, better prices, tips, faster staff.
//   the cafe's level: more drinks served opens more of the menu, and the newer drinks pay more.
//   a new cafe: start over (staff, kit, upgrades) for renown, each point +10% on everything, kept for good.

const LINE = 10;        // customers waiting at most, before the longer line
const ARRIVE = 60000;   // ms between customers, before the sign
const PRICE = 5;        // beans a drink by hand, before better beans
const SHARE = 0.2;      // of a drink's price an apprentice's drink pays (the staff keep the rest)
const APPR = 600000;    // ms an apprentice takes over a drink
const PASS = 50, TIP = 90;
const SHOT = 0.1;       // of the cup a shot fills
const DOSE = 9;         // grams of ground coffee a shot; the handle holds three
const GRIND = 6;        // grams a second of holding the grinder
const BASKET = 3 * DOSE + 6; // grams the handle holds at most
const POUR = 0.45;      // of the cup a second of pouring fills
const SWEET = [0.6, 0.8]; // where on the machine's gauge a pull comes out right
const GROW = 1.15;
const MILES = [10, 25, 50, 100, 200];
const LEVELS = [0, 10, 30, 75, 150, 300, 600, 1200]; // drinks served for each cafe level
const TICK = 10000;     // ms between the kit's payouts

// drink: the liquid it takes ("" none, "milk" whole or oat), how full it goes, the cafe level it opens at and
// the beans it pays over the price
const drinks = [
    { id: "espresso", name: "Espresso", liquid: "", fill: 0, lvl: 0, pay: 0 },
    { id: "americano", name: "Americano", liquid: "water", fill: 0.85, lvl: 0, pay: 0 },
    { id: "latte", name: "Latte", liquid: "milk", fill: 0.9, lvl: 0, pay: 1 },
    { id: "cappuccino", name: "Cappuccino", liquid: "milk", fill: 0.7, lvl: 1, pay: 1 },
    { id: "flatwhite", name: "Flat white", liquid: "milk", fill: 0.75, lvl: 2, pay: 2 },
    { id: "mocha", name: "Mocha", liquid: "milk", fill: 0.85, lvl: 3, pay: 2 },
    { id: "cortado", name: "Cortado", liquid: "milk", fill: 0.45, lvl: 4, pay: 3 },
    { id: "redeye", name: "Red eye", liquid: "water", fill: 0.6, lvl: 5, pay: 4 }
];
const drinkById = {};
drinks.forEach(d => drinkById[d.id] = d);
const sizes = ["S", "M", "L"];
const liquids = ["water", "whole", "oat"];
const syrups = ["vanilla", "caramel", "chocolate"];
const toppings = ["cocoa", "cinnamon"];

// staff and kit: base price, beans a minute each (the apprentice serves the line instead)
const gens = [
    { id: "apprentice", name: "Apprentice", line: "Serves the back of the line, never the front", base: 40, rate: 0 },
    { id: "grinder", name: "Second grinder", line: "Grinds ahead for the takeaway crowd", base: 100, rate: 0.1 },
    { id: "tables", name: "Cafe table", line: "Somebody always sits at it", base: 500, rate: 0.4 },
    { id: "pastry", name: "Pastry case", line: "A croissant with every other cup", base: 2500, rate: 1.5 },
    { id: "machine", name: "Second machine", line: "Two group heads, twice the crowd", base: 12500, rate: 5 },
    { id: "bike", name: "Delivery bike", line: "Coffee to the offices nearby", base: 60000, rate: 16 },
    { id: "roaster", name: "Roastery", line: "Roasts your own beans, sells the rest", base: 300000, rate: 50 }
];
const genById = {};
gens.forEach(g => genById[g.id] = g);

// upgrades: lv[id] from 0 to max
const upgrades = [
    { id: "sign", name: "Sign outside", line: "Customers come 15% sooner", max: 10, base: 80, grow: 1.7 },
    { id: "queue", name: "Longer line", line: "Two more can wait", max: 5, base: 120, grow: 2 },
    { id: "price", name: "Better beans", line: "Each drink pays a bean more", max: 20, base: 60, grow: 1.6 },
    { id: "tips", name: "Tip jar", line: "A perfect cup tips a bean more", max: 10, base: 50, grow: 1.5 },
    { id: "training", name: "Training", line: "Apprentices work 15% faster", max: 10, base: 150, grow: 1.7 },
    { id: "card", name: "Loyalty card", line: "Everything that pays without you pays 10% more", max: 20, base: 400, grow: 1.6 }
];
const upgradeById = {};
upgrades.forEach(u => upgradeById[u.id] = u);

function pick(list, rand) {
    return list[Math.floor(rand() * list.length) % list.length];
}
function level(served) {
    return LEVELS.filter(t => served >= t).length - 1;
}
function menu(lvl) {
    return drinks.filter(d => d.lvl <= lvl);
}
// one customer's order: { drink, size, shots, liquid, syrup, topping }, from the drinks the cafe's level opens
function order(rand, lvl) {
    const d = pick(menu(lvl || 0), rand);
    const milk = d.liquid === "milk" ? (rand() < 0.3 ? "oat" : "whole") : d.liquid;
    const plain = d.id === "espresso" || d.id === "cortado" || d.id === "redeye";
    const syrup = d.id === "mocha" ? "chocolate" : !plain && rand() < 0.3 ? pick(["vanilla", "caramel"], rand) : "";
    const topping = d.id === "cappuccino" ? (rand() < 0.6 ? "cocoa" : "") : !plain && rand() < 0.15 ? pick(toppings, rand) : "";
    return {
        drink: d.id,
        size: d.id === "espresso" || d.id === "cortado" ? "S" : pick(sizes, rand),
        shots: d.id === "redeye" ? 3 : d.id === "flatwhite" || d.id === "cortado" ? 2 : rand() < 0.35 ? 2 : 1,
        liquid: milk,
        syrup,
        topping
    };
}
// a shot's quality from where the gauge stopped, 0..1
function shot(g) {
    const off = g < SWEET[0] ? SWEET[0] - g : g > SWEET[1] ? g - SWEET[1] : 0;
    return Math.max(0, 1 - off / 0.3);
}
// the grounds weighed in the handle: { shots, q }, the shots they make (0 too little to pull) and how close
// the weight came to that many doses, 0..1 (a gram and a half off is nothing)
function dose(grams) {
    const n = Math.max(0, Math.min(3, Math.round(grams / DOSE)));
    return { shots: n, q: n ? Math.max(0, 1 - Math.abs(grams - n * DOSE) / 1.5) : 0 };
}
// a pull's quality: where the needle stopped and how well the handle was weighed
function pullQuality(g, grams) {
    return shot(g) * dose(grams).q;
}
// a cup: { size, shots: [quality], liquid ("" | water | whole | oat | "mixed"), fill (0..1, all of it), syrup, topping }
function score(o, c) {
    let s = 100;
    if (c.size !== o.size)
        s -= 30;
    s -= 15 * Math.abs(c.shots.length - o.shots);
    if (c.shots.length)
        s -= 20 * (1 - c.shots.reduce((a, q) => a + q, 0) / c.shots.length);
    if (c.liquid !== o.liquid)
        s -= 25;
    if (o.liquid)
        s -= Math.min(30, Math.abs(c.fill - drinkById[o.drink].fill) * 150);
    if (c.syrup !== o.syrup)
        s -= 10;
    if (c.topping !== o.topping)
        s -= 10;
    return Math.max(0, Math.round(s));
}
function stars(s) {
    return s >= TIP ? 3 : s >= 70 ? 2 : s >= PASS ? 1 : 0;
}

// st: { lv: {upgrade: level}, gens: {gen: owned}, renown }
function up(st, id) {
    return (st.lv || {})[id] || 0;
}
function owned(st, id) {
    return (st.gens || {})[id] || 0;
}
function renownMult(st) {
    return 1 + 0.1 * (st.renown || 0);
}
function boost(n) {
    return Math.pow(2, MILES.filter(m => n >= m).length);
}
function nextMile(n) {
    return MILES.find(m => n < m) || 0;
}
function cost(id, n) {
    const u = upgradeById[id];
    return n >= u.max ? 0 : Math.round(u.base * Math.pow(u.grow, n));
}
function genCost(id, n) {
    return Math.ceil(genById[id].base * Math.pow(GROW, n));
}
function line(st) {
    return LINE + 2 * up(st, "queue");
}
function arrive(st) {
    return Math.round(ARRIVE * Math.pow(0.85, up(st, "sign")));
}
function price(st) {
    return PRICE + up(st, "price");
}
// a drink made by hand
function pay(st, drink, s) {
    if (s < PASS)
        return 0;
    const base = price(st) + (drinkById[drink]?.pay || 0) + (s >= TIP ? 2 + up(st, "tips") : 0);
    return base * renownMult(st);
}
// what an upgrade gives at level n, all of it, for the board
function bonus(id, n) {
    const st = { lv: { [id]: n } };
    return {
        sign: `a customer every ${Math.round(arrive(st) / 1000)} s`,
        queue: `${line(st)} can wait`,
        price: `${price(st)} beans a drink`,
        tips: `a perfect cup tips ${2 + n}`,
        training: n ? `apprentices ${15 * n}% faster` : "none yet",
        card: n ? `+${10 * n}% without you` : "none yet"
    }[id] ?? "";
}
function passiveMult(st) {
    return (1 + 0.1 * up(st, "card")) * renownMult(st);
}
// ms an apprentice drink takes with all of them at it, 0 none
function apprenticeMs(st) {
    const n = owned(st, "apprentice");
    return n ? APPR / (n * boost(n) * (1 + 0.15 * up(st, "training"))) : 0;
}
function apprenticePay(st) {
    return price(st) * SHARE * passiveMult(st);
}
// the kit's beans a minute (apprentices not counted)
function rate(st) {
    return gens.reduce((a, g) => a + owned(st, g.id) * g.rate * boost(owned(st, g.id)), 0) * passiveMult(st);
}
// beans a minute without you, apprentices at a full line
function perMinute(st) {
    const ms = apprenticeMs(st);
    const drinks = ms ? Math.min(60000 / ms, 60000 / arrive(st)) : 0;
    return rate(st) + drinks * apprenticePay(st);
}
// renown a cafe that has earned this much in all is worth
function renownFor(earned) {
    return Math.floor(Math.sqrt(Math.max(0, earned) / 500));
}

// Run the counter on to now: customers come in and apprentices serve, in the order they fall, and the kit pays
// each TICK (also for the time the shell was not running). s = { line, arriveAt, apprAt, paidAt, next, served };
// changed in place. Returns { beans, served } earned on their own. kinds: who may come in.
function advance(s, now, st, rand, kinds) {
    let beans = 0, served = 0;
    const every = apprenticeMs(st), gap = arrive(st), room = line(st), lvl = level(s.served || 0);
    if (!every)
        s.apprAt = now;
    for (let i = 0; i < 40000; i++) { // a guard: some days of customers
        const tArrive = s.arriveAt + gap, tAppr = every ? s.apprAt + every : Infinity;
        const t = Math.min(tArrive, tAppr);
        if (t > now)
            break;
        if (t === tArrive) {
            s.arriveAt = t;
            if (s.line.length < room)
                s.line.push({ id: s.next++, kind: pick(kinds, rand), order: order(rand, lvl) });
        } else {
            s.apprAt = t;
            if (s.line.length > 1) { // from the back of the line; the front one waits for you
                s.line.pop();
                beans += apprenticePay(st);
                served++;
            }
        }
    }
    if (s.arriveAt + gap <= now) // the guard ran out: start again from now
        s.arriveAt = now;
    if (every && s.apprAt + every <= now)
        s.apprAt = now;
    const n = Math.floor((now - s.paidAt) / TICK);
    if (n > 0) {
        s.paidAt += n * TICK;
        beans += rate(st) * n * TICK / 60000;
    }
    return { beans, served };
}
