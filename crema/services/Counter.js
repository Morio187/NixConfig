.pragma library

// The counter's rules (Counter.qml keeps the state, modules/counter draws it), kept apart so they can be tested.
// Customers come in one a minute while there is room in the line; most want one drink, a group two to four, an
// office order six to ten to go (visit()). The barista builds each: the right cup (ware: a glass, a cup and
// saucer, a mug, a demitasse, a paper cup to go), espresso ground and weighed into the handle on the scale (DOSE
// grams a shot), locked in and pulled on the machine, a liquid poured to the line, a syrup and a topping. A drink
// of a group waits on the tray until the last one is made; then the lot pays. Now and then the critic comes
// (a perfect cup earns the café a star) and once a week a famous guest (a signed photo for the wall). score() marks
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
const TAKEAWAY = 0.2;   // of the orders that go out in a paper cup
const GROUP = 0.15, OFFICE = 0.02, CRITIC = 0.03; // of the customers who come in, from café level 2 (office 3)
const STAR = 0.1;       // the chance each customer is the week's famous guest, until one has come
const RAVE = 95;        // the critic's score for a star
const WEEK = 7 * 86400000;
const HOT = 62, EXTRA = 70, ICED = 4; // the milk's heat an order wants: steamed, steamed extra hot, cold over ice
const WARM = 4;         // degrees either way of it that count as right
const SCALD = 76;       // past this the milk scalds
const STRETCH = 14;     // px under the milk's surface the wand's tip stretches it (foam); deeper it only heats
const HOPPER = 250;     // grams of beans a full hopper holds
const CARTON = 4;       // pitchers a carton of milk fills
const RESTOCK = { beans: 3, decaf: 3, whole: 2, oat: 2, almond: 2, soy: 2 }; // beans to fill each again
const NOTE = 0.2;       // of the hot milk drinks that come with a note, from café level 2
const DECAF = 0.1;      // of the coffees asked for decaf, from café level 1

// drink: the liquid it takes ("" none, "milk" any of them), how full it goes, the cup it is served in here, the
// cafe level it opens at, the beans it pays over the price; the foam on its milk (0..1), its shots when they are
// always the same, iced (over ice, the milk cold)
const drinks = [
    { id: "espresso", name: "Espresso", liquid: "", fill: 0, ware: "demitasse", lvl: 0, pay: 0 },
    { id: "americano", name: "Americano", liquid: "water", fill: 0.85, ware: "mug", lvl: 0, pay: 0 },
    { id: "latte", name: "Latte", liquid: "milk", fill: 0.9, ware: "glass", lvl: 0, pay: 1, foam: 0.3 },
    { id: "cappuccino", name: "Cappuccino", liquid: "milk", fill: 0.7, ware: "cup", lvl: 1, pay: 1, foam: 0.7 },
    { id: "tea", name: "Tea", liquid: "water", fill: 0.85, ware: "mug", lvl: 1, pay: 0, shots: 0 },
    { id: "flatwhite", name: "Flat white", liquid: "milk", fill: 0.75, ware: "cup", lvl: 2, pay: 2, foam: 0.15, shots: 2 },
    { id: "hotchoc", name: "Hot chocolate", liquid: "milk", fill: 0.85, ware: "mug", lvl: 2, pay: 1, foam: 0.2, shots: 0 },
    { id: "icedamericano", name: "Iced americano", liquid: "water", fill: 0.8, ware: "glass", lvl: 2, pay: 1, iced: true },
    { id: "mocha", name: "Mocha", liquid: "milk", fill: 0.85, ware: "mug", lvl: 3, pay: 2, foam: 0.3 },
    { id: "icedlatte", name: "Iced latte", liquid: "milk", fill: 0.85, ware: "glass", lvl: 3, pay: 2, iced: true },
    { id: "cortado", name: "Cortado", liquid: "milk", fill: 0.45, ware: "glass", lvl: 4, pay: 3, foam: 0.1, shots: 2 },
    { id: "redeye", name: "Red eye", liquid: "water", fill: 0.6, ware: "mug", lvl: 5, pay: 4, shots: 3 }
];
const drinkById = {};
drinks.forEach(d => drinkById[d.id] = d);
const sizes = ["S", "M", "L"];
// the cups, each in the sizes it comes in; a glass or a paper cup in three, the rest in one
const wares = { glass: sizes, paper: sizes, cup: ["M"], mug: ["L"], demitasse: ["S"] };
const wareNames = { glass: "glass", paper: "to go", cup: "cup and saucer", mug: "mug", demitasse: "demitasse" };
const milks = ["whole", "oat", "almond", "soy"];
const milkNames = { whole: "whole milk", oat: "oat milk", almond: "almond milk", soy: "soy milk", water: "hot water" };
const syrups = ["vanilla", "caramel", "hazelnut", "lavender", "chocolate"];
const toppings = ["cocoa", "cinnamon", "nutmeg", "shavings"];
const toppingNames = { cocoa: "cocoa", cinnamon: "cinnamon", nutmeg: "nutmeg", shavings: "chocolate shavings" };
const teas = ["black", "green", "mint"];
const notes = ["extra foam", "dry", "half milk", "extra hot"];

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
    { id: "card", name: "Loyalty card", line: "Everything that pays without you pays 10% more", max: 20, base: 400, grow: 1.6 },
    { id: "doser", name: "Dosing grinder", line: "Stops by itself at each shot's dose", max: 1, base: 300, grow: 1 },
    { id: "gauge", name: "Wider gauge", line: "The green on the machine's gauge grows", max: 3, base: 200, grow: 2 },
    { id: "frother", name: "Auto frother", line: "The steam stops by itself at the order's heat", max: 1, base: 600, grow: 1 }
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
// one drink: { drink, size, ware, shots, liquid, syrup, topping, decaf, tea, note }, from the drinks the cafe's
// level opens; to go always for an office. Most milk is whole; oat, almond and soy for the rest.
function order(rand, lvl, togo) {
    lvl = lvl || 0;
    const d = pick(menu(lvl), rand);
    const ware = togo || (d.id !== "espresso" && rand() < TAKEAWAY) ? "paper" : d.ware;
    const r = rand();
    const milk = d.liquid === "milk" ? (r < 0.2 ? "oat" : r < 0.3 ? "almond" : r < 0.4 ? "soy" : "whole") : d.liquid;
    const plain = ["espresso", "cortado", "redeye", "tea", "icedamericano"].includes(d.id);
    const syrup = d.id === "mocha" || d.id === "hotchoc" ? "chocolate"
        : !plain && rand() < 0.3 ? pick(["vanilla", "caramel", "hazelnut", "lavender"], rand) : "";
    const topping = d.id === "cappuccino" ? (rand() < 0.6 ? "cocoa" : "") : !plain && !d.iced && rand() < 0.15 ? pick(toppings, rand) : "";
    const shots = d.shots ?? (rand() < 0.35 ? 2 : 1);
    return {
        drink: d.id,
        size: d.id === "cortado" || d.id === "espresso" ? "S" : wares[ware].length > 1 ? pick(sizes, rand) : wares[ware][0],
        ware,
        shots,
        liquid: milk,
        syrup,
        topping,
        decaf: shots > 0 && lvl >= 1 && rand() < DECAF,
        tea: d.id === "tea" ? pick(teas, rand) : "",
        note: d.liquid === "milk" && !d.iced && lvl >= 2 && rand() < NOTE ? pick(notes, rand) : ""
    };
}
// what an order wants of the cup beyond its parts: how full, how much foam on the milk (0..1), how hot the milk.
// Half milk is half the milk over the shots; dry is all foam.
function aim(o) {
    const d = drinkById[o.drink], share = o.shots * shotOf(o.ware);
    return {
        fill: o.note === "half milk" ? share + (d.fill - share) / 2 : d.fill,
        foam: o.note === "dry" ? 1 : Math.min(1, (d.foam || 0) + (o.note === "extra foam" ? 0.3 : 0)),
        temp: d.iced ? ICED : o.note === "extra hot" ? EXTRA : HOT
    };
}
// the milk in the pitcher { amount, temp, foam } after dt s on the steam wand, its tip depth px under the surface
// (< 0 out of it): near the surface the milk stretches into foam and warms, deeper it only heats, faster. stopAt:
// the auto frother's heat, where it stops by itself (0 none).
function steam(m, depth, dt, stopAt) {
    if (depth < 0 || !m.amount || (stopAt && m.temp >= stopAt))
        return m;
    const near = depth < STRETCH;
    return Object.assign({}, m, {
        temp: Math.min(stopAt || 100, m.temp + (near ? 10 : 16) * dt),
        foam: Math.min(1, m.foam + (near ? 0.35 * dt : 0))
    });
}
// the order's notes and the like in words, for the ticket
function milkText(o) {
    const d = drinkById[o.drink], a = aim(o);
    if (d.iced)
        return "cold, over ice";
    return `steamed to ${a.temp}°, ${a.foam >= 0.9 ? "all foam" : a.foam >= 0.5 ? "deep foam" : a.foam >= 0.25 ? "some foam" : "a thin foam"}`;
}
// of the cup a shot fills: a demitasse is small
function shotOf(ware) {
    return ware === "demitasse" ? 0.3 : SHOT;
}
// who comes in: { orders: [order], vip ("" | "critic" | "office" | "star") }; star: the week's famous guest
function visit(rand, lvl, star) {
    lvl = lvl || 0;
    if (star)
        return { vip: "star", orders: [order(rand, lvl)] };
    const r = lvl >= 1 ? rand() : 1;
    if (lvl >= 2 && r < OFFICE)
        return { vip: "office", orders: Array.from({ length: 6 + Math.floor(rand() * 5) }, () => order(rand, lvl, true)) };
    if (r < OFFICE + CRITIC)
        return { vip: "critic", orders: [order(rand, lvl)] };
    const n = r < OFFICE + CRITIC + GROUP ? 2 + Math.floor(rand() * 3) : 1;
    return { vip: "", orders: Array.from({ length: n }, () => order(rand, lvl)) };
}
// the drinks a customer still waits for (a line saved before groups has one order)
function wants(c) {
    return c.orders ?? (c.order ? [c.order] : []);
}
// which of them a cup is closest to: { i, score }
function match(c, cup) {
    let i = 0, best = -1;
    wants(c).forEach((o, k) => {
        const s = score(o, cup);
        if (s > best) {
            best = s;
            i = k;
        }
    });
    return { i, score: best };
}
function week(t) {
    return Math.floor((t + 3 * 86400000) / WEEK); // from Mondays
}
// the order's cup in words: "large glass", "medium to go", "mug"
function wareText(o) {
    const w = o.ware ?? "glass";
    return wares[w].length > 1 ? `${({ S: "small", M: "medium", L: "large" })[o.size]} ${wareNames[w]}` : wareNames[w];
}
// where on the gauge a pull comes out right, the green widened by the gauge upgrade
function sweet(st) {
    const n = up(st || {}, "gauge");
    return [SWEET[0] - 0.03 * n, SWEET[1] + 0.03 * n];
}
// a shot's quality from where the gauge stopped, 0..1
function shot(g, sw) {
    sw = sw || SWEET;
    const off = g < sw[0] ? sw[0] - g : g > sw[1] ? g - sw[1] : 0;
    return Math.max(0, 1 - off / 0.3);
}
// the grounds weighed in the handle: { shots, q }, the shots they make (0 too little to pull) and how close
// the weight came to that many doses, 0..1 (a gram and a half off is nothing)
function dose(grams) {
    const n = Math.max(0, Math.min(3, Math.round(grams / DOSE)));
    return { shots: n, q: n ? Math.max(0, 1 - Math.abs(grams - n * DOSE) / 1.5) : 0 };
}
// a pull's quality: where the needle stopped, how well the handle was weighed and how level it was tamped (0..1,
// an uneven tamp lets the water through one side)
function pullQuality(g, grams, tamp, sw) {
    return shot(g, sw) * dose(grams).q * (0.6 + 0.4 * (tamp ?? 1));
}
// a cup: { size, ware, shots: [quality], decaf, liquid ("" | water | a milk | "mixed"), fill (0..1, all of it), syrup,
// topping, ice, tea, temp (the milk's, °C), foam (0..1) }
function score(o, c) {
    const d = drinkById[o.drink], a = aim(o);
    let s = 100;
    if (c.size !== o.size || (c.ware ?? "glass") !== (o.ware ?? "glass"))
        s -= 30;
    s -= 15 * Math.abs(c.shots.length - o.shots);
    if (c.shots.length)
        s -= 20 * (1 - c.shots.reduce((a, q) => a + q, 0) / c.shots.length);
    if (c.liquid !== o.liquid)
        s -= 25;
    if (o.liquid)
        s -= Math.min(30, Math.abs(c.fill - a.fill) * 150);
    if (c.syrup !== o.syrup)
        s -= 10;
    if (c.topping !== o.topping)
        s -= 10;
    if (!!c.decaf !== !!o.decaf)
        s -= 25;
    if (!!c.ice !== !!d.iced)
        s -= 20;
    if ((c.tea || "") !== (o.tea || ""))
        s -= 25;
    if (d.liquid === "milk") { // the milk's heat, a few degrees either way nothing; scalded is spoilt; its foam
        s -= Math.min(20, Math.max(0, Math.abs((c.temp ?? 0) - a.temp) - WARM) * 1.5) + ((c.temp ?? 0) > SCALD ? 10 : 0);
        if (!d.iced)
            s -= Math.min(15, Math.abs((c.foam ?? 0) - a.foam) * 30);
    }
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
// a drink made by hand, for whom: the critic pays ten drinks more for a rave, the famous guest five, an office
// half again
function pay(st, drink, s, vip) {
    if (s < PASS)
        return 0;
    let base = price(st) + (drinkById[drink]?.pay || 0) + (s >= TIP ? 2 + up(st, "tips") : 0);
    if (vip === "critic" && s >= RAVE)
        base += 10 * price(st);
    else if (vip === "star")
        base += 5 * price(st);
    else if (vip === "office")
        base *= 1.5;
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
        card: n ? `+${10 * n}% without you` : "none yet",
        doser: n ? `stops at ${DOSE}, ${2 * DOSE} and ${3 * DOSE} g` : "none yet",
        gauge: `green on ${Math.round((sweet(st)[1] - sweet(st)[0]) * 100)}% of the dial`,
        frother: n ? "stops at the order's heat" : "none yet"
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
// each TICK (also for the time the shell was not running). s = { line, arriveAt, apprAt, paidAt, next, served,
// starWeek }; changed in place. Returns { beans, served } earned on their own. kinds: who may come in.
// Apprentices serve from the back, a drink at a time, and leave you the front, a group already on the tray, the
// critic, the office and the famous guest.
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
            if (s.line.length < room) {
                const star = lvl >= 1 && s.starWeek !== week(t) && rand() < STAR;
                if (star)
                    s.starWeek = week(t);
                s.line.push(Object.assign({ id: s.next++, kind: pick(kinds, rand), made: [] }, visit(rand, lvl, star)));
            }
        } else {
            s.apprAt = t;
            let k = s.line.length - 1;
            while (k > 0 && (s.line[k].vip || s.line[k].made?.length))
                k--;
            if (k > 0) { // never the front one: that one waits for you
                const c = s.line[k], rest = wants(c).slice(1);
                if (rest.length)
                    s.line[k] = Object.assign({}, c, { orders: rest });
                else
                    s.line.splice(k, 1);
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
