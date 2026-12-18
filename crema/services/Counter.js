.pragma library

// The counter's rules (Counter.qml keeps the state, modules/counter draws it), kept apart so they can be tested.
// Customers come in one a minute while there is room in the line (the A-board and the tram bring several at once); most want one drink, a group two to four, an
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
//   upgrades: levels up to a max: more customers, more at once, a longer line, better prices, tips, faster staff.
//   the cafe's level: more drinks served opens more of the menu, and the newer drinks pay more.
//   a new cafe: start over (staff, kit, upgrades) for renown, each point +10% on everything, kept for good.
//   perks: each point of renown is also spent once on a perk (perks), kept for good too.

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
const SEASONAL = 0.3;   // of the orders that are the season's drink, in a holiday's week
const FESTIVE = 0.25;   // of the orders that are the festival latte, on a festival weekend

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
    { id: "redeye", name: "Red eye", liquid: "water", fill: 0.6, ware: "mug", lvl: 5, pay: 4, shots: 3 },
    // the season's lattes, on the menu only in their holiday's week (Skins.js's holiday ids), each with its syrup
    // and topping always; and the festival latte, on the first weekend of each month
    { id: "pumpkin", name: "Pumpkin spice latte", liquid: "milk", fill: 0.9, ware: "glass", lvl: 0, pay: 3, foam: 0.3, season: "halloween", syrup: "pumpkin", topping: "cinnamon" },
    { id: "gingerbread", name: "Gingerbread latte", liquid: "milk", fill: 0.9, ware: "glass", lvl: 0, pay: 3, foam: 0.3, season: "christmas", syrup: "gingerbread", topping: "nutmeg" },
    { id: "rose", name: "Rose latte", liquid: "milk", fill: 0.9, ware: "glass", lvl: 0, pay: 3, foam: 0.3, season: "valentine", syrup: "rose", topping: "shavings" },
    { id: "honey", name: "Honey latte", liquid: "milk", fill: 0.9, ware: "glass", lvl: 0, pay: 3, foam: 0.3, season: "easter", syrup: "honey", topping: "cinnamon" },
    { id: "maple", name: "Maple latte", liquid: "milk", fill: 0.9, ware: "glass", lvl: 0, pay: 3, foam: 0.3, season: "newyear", syrup: "maple", topping: "" },
    { id: "sesame", name: "Black sesame latte", liquid: "milk", fill: 0.9, ware: "glass", lvl: 0, pay: 3, foam: 0.3, season: "lunar", syrup: "sesame", topping: "" },
    { id: "coconut", name: "Iced coconut latte", liquid: "milk", fill: 0.85, ware: "glass", lvl: 0, pay: 3, season: "summer", syrup: "coconut", topping: "", iced: true },
    { id: "birthday", name: "Birthday latte", liquid: "milk", fill: 0.9, ware: "glass", lvl: 0, pay: 3, foam: 0.3, season: "birthday", syrup: "cake", topping: "shavings" },
    { id: "festival", name: "Festival latte", liquid: "milk", fill: 0.9, ware: "glass", lvl: 0, pay: 3, foam: 0.5, fest: true }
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
// each syrup's colour in the bottle and the cup, and its name on the ticket
const syrupTones = { vanilla: "#e9cf7c", caramel: "#b86a24", hazelnut: "#a8743a", lavender: "#9a86c0", chocolate: "#4a2616",
    pumpkin: "#d9772b", gingerbread: "#8a4a22", rose: "#e58fa6", honey: "#e2a92c", maple: "#a8541c", sesame: "#3a3532", coconut: "#f1ece2", cake: "#f2b8cf" };
const syrupNames = { pumpkin: "pumpkin spice", gingerbread: "gingerbread", cake: "birthday cake", sesame: "black sesame" };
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
    { id: "roaster", name: "Roastery", line: "Roasts your own beans, sells the rest", base: 300000, rate: 50 },
    { id: "cart", name: "Coffee cart", line: "Out on the square, rain or shine", base: 1500000, rate: 160 }
];
const genById = {};
gens.forEach(g => genById[g.id] = g);

// upgrades: lv[id] from 0 to max
const upgrades = [
    { id: "sign", name: "Sign outside", line: "Customers come 15% sooner", max: 10, base: 80, grow: 1.7 },
    { id: "awning", name: "Striped awning", line: "Passers-by stop: customers come 10% sooner", max: 10, base: 1500, grow: 1.8 },
    { id: "board", name: "Chalk A-board", line: "One customer in four more brings a friend", max: 4, base: 600, grow: 2.2 },
    { id: "tram", name: "Tram stop", line: "Each tram lets off half a customer more", max: 6, base: 8000, grow: 2.1 },
    { id: "music", name: "Record player", line: "Groups come 5% more often", max: 5, base: 1000, grow: 2 },
    { id: "queue", name: "Longer line", line: "Two more can wait", max: 5, base: 120, grow: 2 },
    { id: "bench", name: "Window bench", line: "Three more can wait", max: 5, base: 2500, grow: 2.2 },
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
// the drinks the cafe's level opens, all year round
function menu(lvl) {
    return drinks.filter(d => d.lvl <= lvl && !d.season && !d.fest);
}
// the season's drinks today: ctx { seasons: [holiday id], fest (a festival weekend), month (0..11) }
function seasonal(ctx) {
    return drinks.filter(d => d.season && (ctx?.seasons || []).includes(d.season));
}
// the first Saturday of the month and the Sunday after it
function festival(date) {
    const dow = date.getDay(), n = date.getDate();
    return (dow === 6 && n <= 7) || (dow === 0 && n >= 2 && n <= 8);
}
// the festival latte's syrup and topping, a different pair each month
function festRecipe(month) {
    return { syrup: ["vanilla", "caramel", "hazelnut", "lavender"][month % 4], topping: toppings[(month + Math.floor(month / 4)) % 4] };
}
// one drink: { drink, size, ware, shots, liquid, syrup, topping, decaf, tea, note }, from the drinks the cafe's
// level opens; to go always for an office. Most milk is whole; oat, almond and soy for the rest. ctx: as in
// seasonal; in a holiday's week some ask for its latte, on a festival weekend for the festival latte.
function order(rand, lvl, togo, ctx) {
    lvl = lvl || 0;
    const season = seasonal(ctx);
    const d = ctx?.fest && rand() < FESTIVE ? drinkById.festival
        : season.length && rand() < SEASONAL ? pick(season, rand) : pick(menu(lvl), rand);
    const ware = togo || (d.id !== "espresso" && rand() < TAKEAWAY) ? "paper" : d.ware;
    const r = rand();
    const milk = d.liquid === "milk" ? (r < 0.2 ? "oat" : r < 0.3 ? "almond" : r < 0.4 ? "soy" : "whole") : d.liquid;
    const plain = ["espresso", "cortado", "redeye", "tea", "icedamericano"].includes(d.id);
    const fest = d.fest ? festRecipe(ctx.month || 0) : null;
    const syrup = fest ? fest.syrup : d.season ? d.syrup : d.id === "mocha" || d.id === "hotchoc" ? "chocolate"
        : !plain && rand() < 0.3 ? pick(["vanilla", "caramel", "hazelnut", "lavender"], rand) : "";
    const topping = fest ? fest.topping : d.season ? d.topping : d.id === "cappuccino" ? (rand() < 0.6 ? "cocoa" : "")
        : !plain && !d.iced && rand() < 0.15 ? pick(toppings, rand) : "";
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
// who comes in: { orders: [order], vip ("" | "critic" | "office" | "star") }; star: the week's famous guest;
// ctx: as in seasonal; buzz: how many times as often the critic comes (word of mouth); more: groups' extra chance
function visit(rand, lvl, star, ctx, buzz, more) {
    const critic = CRITIC * (buzz || 1), group = GROUP + (more || 0);
    lvl = lvl || 0;
    if (star)
        return { vip: "star", orders: [order(rand, lvl, false, ctx)] };
    const r = lvl >= 1 ? rand() : 1;
    if (lvl >= 2 && r < OFFICE)
        return { vip: "office", orders: Array.from({ length: 6 + Math.floor(rand() * 5) }, () => order(rand, lvl, true, ctx)) };
    if (r < OFFICE + critic)
        return { vip: "critic", orders: [order(rand, lvl, false, ctx)] };
    const n = r < OFFICE + critic + group ? 2 + Math.floor(rand() * 3) : 1;
    return { vip: "", orders: Array.from({ length: n }, () => order(rand, lvl, false, ctx)) };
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
    const w = 0.03 * up(st || {}, "gauge") + (perk(st || {}, "hand") ? 0.04 : 0);
    return [SWEET[0] - w, SWEET[1] + w];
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

// st: { lv: {upgrade: level}, gens: {gen: owned}, renown, perks: [perk id] }
function up(st, id) {
    return (st.lv || {})[id] || 0;
}
function owned(st, id) {
    return (st.gens || {})[id] || 0;
}
function perk(st, id) {
    return (st.perks || []).includes(id);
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
    return LINE + 2 * up(st, "queue") + 3 * up(st, "bench") + (perk(st, "door") ? 3 : 0);
}
function arrive(st) {
    return Math.round(ARRIVE * Math.pow(0.85, up(st, "sign")) * Math.pow(0.9, up(st, "awning")) * (perk(st, "regulars") ? 0.9 : 1));
}
// customers who come in at once, on average: the A-board's friends, the tram's crowd
function crowd(st) {
    return 1 + 0.25 * up(st, "board") + 0.5 * up(st, "tram");
}
// how many come in this time: crowd's whole part, and one more by chance for its fraction
function arrivals(st, rand) {
    const c = crowd(st), f = c % 1;
    return Math.floor(c) + (f && rand() < f ? 1 : 0);
}
function price(st) {
    return PRICE + up(st, "price");
}
// a drink made by hand, for whom: the critic pays ten drinks more for a rave, the famous guest five, an office
// half again; all of it twice on a festival weekend (fest). The perks: a tip twice, a perfect cup half again, a
// festival three times.
function pay(st, drink, s, vip, fest) {
    if (s < PASS)
        return 0;
    let base = price(st) + (drinkById[drink]?.pay || 0) + (s >= TIP ? (2 + up(st, "tips")) * (perk(st, "tips") ? 2 : 1) : 0);
    if (s >= TIP && perk(st, "signature"))
        base *= 1.5;
    if (vip === "critic" && s >= RAVE)
        base += 10 * price(st);
    else if (vip === "star")
        base += 5 * price(st);
    else if (vip === "office")
        base *= 1.5;
    return base * renownMult(st) * (fest ? perk(st, "favourite") ? 3 : 2 : 1);
}
// what an upgrade gives at level n, all of it, for the board
function bonus(id, n) {
    const st = { lv: { [id]: n } };
    return {
        sign: `a customer every ${Math.round(arrive(st) / 1000)} s`,
        awning: n ? `${100 - Math.round(100 * Math.pow(0.9, n))}% sooner` : "none yet",
        board: n ? `${crowd(st)} come in at once` : "one at a time",
        tram: n ? `${crowd(st)} come in at once` : "one at a time",
        music: `groups ${Math.round(100 * (GROUP + 0.05 * n))}% of the time`,
        bench: n ? `${3 * n} more wait` : "none yet",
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
    return (1 + 0.1 * up(st, "card")) * renownMult(st) * (perk(st, "night") ? 1.25 : 1);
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
    const drinks = ms ? Math.min(60000 / ms, 60000 / arrive(st) * crowd(st)) : 0;
    return rate(st) + drinks * apprenticePay(st);
}
// renown a cafe that has earned this much in all is worth
function renownFor(earned) {
    return Math.floor(Math.sqrt(Math.max(0, earned) / 500));
}

// Run the counter on to now: customers come in and apprentices serve, in the order they fall, and the kit pays
// each TICK (also for the time the shell was not running). s = { line, arriveAt, apprAt, paidAt, next, served,
// starWeek }; changed in place. Returns { beans, served } earned on their own. kinds: who may come in; ctx: the
// season's and the festival's drinks, as in seasonal.
// Apprentices serve from the back, a drink at a time (an office too, one cup after another, and the critic), and leave
// you the front, a group already on the tray and the famous guest.
function advance(s, now, st, rand, kinds, ctx) {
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
            for (let j = s.line.length < room ? arrivals(st, rand) : 0; j > 0 && s.line.length < room; j--) {
                const buzz = perk(st, "word") ? 2 : 1, star = lvl >= 1 && s.starWeek !== week(t) && rand() < STAR * buzz;
                if (star)
                    s.starWeek = week(t);
                s.line.push(Object.assign({ id: s.next++, kind: pick(kinds, rand), made: [] }, visit(rand, lvl, star, ctx, buzz, 0.05 * up(st, "music"))));
            }
        } else {
            s.apprAt = t;
            let k = s.line.length - 1;
            while (k > 0 && (s.line[k].vip === "star" || s.line[k].made?.length))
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

// the café's look, bought with beans and kept through a new café: one of each slot in use, the first of each free
const decor = [
    { id: "plaster", slot: "wall", name: "Plaster", line: "Warm, plain and patient", cost: 0 },
    { id: "stripes", slot: "wall", name: "Striped paper", line: "Cream and caramel stripes", cost: 150 },
    { id: "damask", slot: "wall", name: "Damask paper", line: "A curling leaf, over and over", cost: 400 },
    { id: "tiles", slot: "wall", name: "Metro tiles", line: "White brick tiles, dark grout", cost: 800 },
    { id: "brick", slot: "wall", name: "Bare brick", line: "Plaster knocked off to the brick", cost: 1500 },
    { id: "planks", slot: "floor", name: "Plank floor", line: "Long oak boards", cost: 0 },
    { id: "checker", slot: "floor", name: "Checkerboard", line: "Black and cream tiles", cost: 200 },
    { id: "herringbone", slot: "floor", name: "Herringbone", line: "Short boards in a zigzag", cost: 600 },
    { id: "terrazzo", slot: "floor", name: "Terrazzo", line: "Chips of stone set in pale cement", cost: 1200 },
    { id: "domes", slot: "lamp", name: "Dome shades", line: "Enamel domes in the café's colour", cost: 0 },
    { id: "globes", slot: "lamp", name: "Opal globes", line: "Milk glass, soft all round", cost: 150 },
    { id: "edison", slot: "lamp", name: "Bare bulbs", line: "Glowing filaments on long cords", cost: 500 },
    { id: "lanterns", slot: "lamp", name: "Paper lanterns", line: "Round and warm, they sway a little", cost: 1000 },
    { id: "bare", slot: "shelf", name: "No shelf", line: "Just the wall", cost: 0 },
    { id: "mugs", slot: "shelf", name: "Mug shelf", line: "Odd mugs from the regulars", cost: 250 },
    { id: "books", slot: "shelf", name: "Book shelf", line: "Paperbacks to borrow", cost: 600 },
    { id: "hanging", slot: "shelf", name: "Hanging plants", line: "Trailing green over a plank", cost: 900 }
];
const decorById = {};
decor.forEach(d => decorById[d.id] = d);
const decorSlots = ["wall", "floor", "lamp", "shelf"];

// renown perks: three branches of three, each needing the one before it; a point of renown spent on one is spent
// for good (the +10% a point stays too), so all nine take 18
const branches = [{ id: "front", name: "Front of house" }, { id: "craft", name: "Craft" }, { id: "trade", name: "The business" }];
const perks = [
    { id: "regulars", branch: "front", cost: 1, name: "Regulars", line: "Customers come 10% sooner" },
    { id: "door", branch: "front", cost: 2, name: "A wider door", line: "Three more can wait in line" },
    { id: "word", branch: "front", cost: 3, name: "Word of mouth", line: "The critic and famous guests come twice as often" },
    { id: "hand", branch: "craft", cost: 1, name: "Steady hand", line: "The green on the gauge a little wider" },
    { id: "tips", branch: "craft", cost: 2, name: "Generous tips", line: "A cup that tips tips twice as much" },
    { id: "signature", branch: "craft", cost: 3, name: "Signature cup", line: "A perfect cup pays half again" },
    { id: "friends", branch: "trade", cost: 1, name: "Old friends", line: "A new café opens with an apprentice" },
    { id: "night", branch: "trade", cost: 2, name: "Night shift", line: "Staff and kit pay 25% more" },
    { id: "favourite", branch: "trade", cost: 3, name: "Festival favourite", line: "A festival weekend pays three times" }
];
const perkById = {};
perks.forEach(p => perkById[p.id] = p);
// renown not yet spent on perks
function perkPoints(st) {
    return (st.renown || 0) - (st.perks || []).reduce((t, id) => t + (perkById[id]?.cost || 0), 0);
}
// "own", "open" (affordable, the one before owned), "short" (the one before owned, not enough renown), "locked"
function perkState(st, id) {
    const p = perkById[id], i = perks.indexOf(p);
    if (perk(st, id))
        return "own";
    if (i > 0 && perks[i - 1].branch === p.branch && !perk(st, perks[i - 1].id))
        return "locked";
    return perkPoints(st) >= p.cost ? "open" : "short";
}
