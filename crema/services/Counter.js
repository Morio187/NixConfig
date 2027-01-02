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
//   perks: each point of renown is also spent once on a perk (perks), kept for good too: five branches of
//     eight, some a number (fx), some a new thing at the counter (perk(st, id) where it happens).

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
const RESTOCK = { beans: 3, decaf: 3, whole: 2, oat: 2, almond: 2, soy: 2, coconut: 2, pastry: 4 }; // beans to fill each again
const NOTE = 0.2;       // of the hot milk drinks that come with a note, from café level 2
const DECAF = 0.1;      // of the coffees asked for decaf, from café level 1
const SEASONAL = 0.3;   // of the orders that are the season's drink, in a holiday's week
const FESTIVE = 0.25;   // of the orders that are the festival latte, on a festival weekend
const NIGHT = 0.3;      // of the orders that are a night drink, open at night (the late perk)
const CATER = 0.02;     // of the customers who are a catering order, with its perk, from café level 3
const PASTRY = 3, PASTRIES = 0.25; // beans a plated pastry pays; of the orders that want one (the bakery perk)
const HEAD = 240000;    // ms the head barista takes over a drink
const PLANT = ["oat", "almond", "soy", "coconut"];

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
    { id: "festival", name: "Festival latte", liquid: "milk", fill: 0.9, ware: "glass", lvl: 0, pay: 3, foam: 0.5, fest: true },
    // the night's drinks, on the menu from 20:00 to 06:00 once the café opens at night
    { id: "nightcap", name: "Decaf nightcap", liquid: "milk", fill: 0.85, ware: "mug", lvl: 0, pay: 3, foam: 0.3, night: true, syrup: "vanilla", topping: "nutmeg", decaf: true },
    { id: "moonlatte", name: "Moon latte", liquid: "milk", fill: 0.9, ware: "glass", lvl: 0, pay: 3, foam: 0.4, night: true, syrup: "lavender", topping: "shavings" }
];
const drinkById = {};
drinks.forEach(d => drinkById[d.id] = d);
const sizes = ["S", "M", "L"];
// the cups, each in the sizes it comes in; a glass or a paper cup in three, the rest in one
const wares = { glass: sizes, paper: sizes, cup: ["M"], mug: ["L"], demitasse: ["S"] };
const wareNames = { glass: "glass", paper: "to go", cup: "cup and saucer", mug: "mug", demitasse: "demitasse" };
const milks = ["whole", "oat", "almond", "soy"];
const milkNames = { whole: "whole milk", oat: "oat milk", almond: "almond milk", soy: "soy milk", coconut: "coconut milk", water: "hot water" };
const pastries = ["croissant", "cake"];
const pastryNames = { croissant: "a croissant", cake: "a slice of cake" };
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
    { id: "apprentice", name: "Sorcerer's apprentice", line: "Serves the back of the line, never the front", base: 40, rate: 0 },
    { id: "grinder", name: "Dream jars", line: "Grinds ahead for the takeaway crowd", base: 100, rate: 0.1 },
    { id: "tables", name: "Table for two noses", line: "Somebody always sits at it", base: 500, rate: 0.4 },
    { id: "pastry", name: "Courtesans in pink boxes", line: "A croissant with every other cup", base: 2500, rate: 1.5 },
    { id: "machine", name: "Moving castle machine", line: "Two group heads, twice the crowd", base: 12500, rate: 5 },
    { id: "bike", name: "Phone home express", line: "Coffee to the offices nearby", base: 60000, rate: 16 },
    { id: "roaster", name: "The midnight train", line: "Roasts your own beans, sells the rest", base: 300000, rate: 50 },
    { id: "cart", name: "My cabbages!", line: "Out on the square, rain or shine", base: 1500000, rate: 160 }
];
const genById = {};
gens.forEach(g => genById[g.id] = g);

// upgrades: lv[id] from 0 to max
const upgrades = [
    { id: "sign", name: "Alley cat neon", line: "Customers come 15% sooner", max: 10, base: 80, grow: 1.7 },
    { id: "awning", name: "Two windmills awning", line: "Passers-by stop: customers come 10% sooner", max: 10, base: 1500, grow: 1.8 },
    { id: "board", name: "Lines after class", line: "One customer in four more brings a friend", max: 4, base: 600, grow: 2.2 },
    { id: "tram", name: "Rainy bus stop", line: "Each bus lets off half a customer more", max: 6, base: 8000, grow: 2.1 },
    { id: "music", name: "Alley cats' gramophone", line: "Groups come 5% more often", max: 5, base: 1000, grow: 2 },
    { id: "queue", name: "No soup for you", line: "Two more can wait", max: 5, base: 120, grow: 2 },
    { id: "bench", name: "Box of chocolates", line: "Three more can wait", max: 5, base: 2500, grow: 2.2 },
    { id: "price", name: "Wishing beans", line: "Each drink pays a bean more", max: 20, base: 60, grow: 1.6 },
    { id: "tips", name: "Adventure savings", line: "A perfect cup tips a bean more", max: 10, base: 50, grow: 1.5 },
    { id: "training", name: "Wax on, wax off", line: "Apprentices work 15% faster", max: 10, base: 150, grow: 1.7 },
    { id: "card", name: "Golden ticket", line: "Everything that pays without you pays 10% more", max: 20, base: 400, grow: 1.6 },
    { id: "doser", name: "Banana grinder", line: "Stops by itself at each shot's dose", max: 1, base: 300, grow: 1 },
    { id: "gauge", name: "Wasteland gauge", line: "The green on the machine's gauge grows", max: 3, base: 200, grow: 2 },
    { id: "frother", name: "Clumsy helper arm", line: "The steam stops by itself at the order's heat", max: 1, base: 600, grow: 1 }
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
    return drinks.filter(d => d.lvl <= lvl && !d.season && !d.fest && !d.night);
}
// the milks in the fridge: coconut too with the milk menu
function milksFor(st) {
    return perk(st, "milkmenu") ? milks.concat(["coconut"]) : milks;
}
// ctx's perks (Counter.qml passes a.perks and the hour): the morning rush 7 to 9, the night 20 to 6
function has(ctx, id) {
    return (ctx?.perks || []).includes(id);
}
function rush(ctx) {
    return has(ctx, "rush") && ctx.hour >= 7 && ctx.hour < 9;
}
function night(ctx) {
    return has(ctx, "late") && (ctx.hour >= 20 || ctx.hour < 6);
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
        : season.length && rand() < SEASONAL ? pick(season, rand)
        : night(ctx) && rand() < NIGHT ? pick(drinks.filter(x => x.night), rand) : pick(menu(lvl), rand);
    const ware = togo || (d.id !== "espresso" && rand() < TAKEAWAY) ? "paper" : d.ware;
    const r = rand();
    const milk = d.liquid === "milk" ? (r < 0.2 ? "oat" : r < 0.3 ? "almond" : r < 0.4 ? "soy" : r < 0.47 && has(ctx, "milkmenu") ? "coconut" : "whole") : d.liquid;
    const plain = ["espresso", "cortado", "redeye", "tea", "icedamericano"].includes(d.id);
    const fest = d.fest ? festRecipe(ctx.month || 0) : null;
    const syrup = fest ? fest.syrup : d.syrup !== undefined ? d.syrup : d.id === "mocha" || d.id === "hotchoc" ? "chocolate"
        : !plain && rand() < 0.3 ? pick(["vanilla", "caramel", "hazelnut", "lavender"], rand) : "";
    const topping = fest ? fest.topping : d.topping !== undefined ? d.topping : d.id === "cappuccino" ? (rand() < 0.6 ? "cocoa" : "")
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
        decaf: shots > 0 && (!!d.decaf || lvl >= 1 && rand() < DECAF),
        tea: d.id === "tea" ? pick(teas, rand) : "",
        note: d.liquid === "milk" && !d.iced && lvl >= 2 && rand() < NOTE ? pick(notes, rand) : "",
        pastry: has(ctx, "bakery") && rand() < PASTRIES ? pick(pastries, rand) : ""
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
// who comes in: { orders: [order], vip ("" | "critic" | "office" | "star" | "catering") }; star: the week's famous
// guest; ctx: as in seasonal; buzz: how many times as often the critic comes (word of mouth); more: groups' extra
// chance. A catering order (its perk) is eight to twelve to go, wanted by its due (advance sets it).
function visit(rand, lvl, star, ctx, buzz, more) {
    const critic = CRITIC * (buzz || 1), group = GROUP + (more || 0), cater = lvl >= 2 && has(ctx, "catering") ? CATER : 0;
    lvl = lvl || 0;
    if (star)
        return { vip: "star", orders: [order(rand, lvl, false, ctx)] };
    const r = lvl >= 1 ? rand() : 1;
    if (lvl >= 2 && r < OFFICE)
        return { vip: "office", orders: Array.from({ length: 6 + Math.floor(rand() * 5) }, () => order(rand, lvl, true, ctx)) };
    if (r < OFFICE + critic)
        return { vip: "critic", orders: [order(rand, lvl, false, ctx)] };
    if (r < OFFICE + critic + cater)
        return { vip: "catering", orders: Array.from({ length: 8 + Math.floor(rand() * 5) }, () => order(rand, lvl, true, ctx)) };
    const n = r < OFFICE + critic + cater + group ? 2 + Math.floor(rand() * 3) : 1;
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
    const w = 0.03 * up(st || {}, "gauge") + fxAdd(st || {}, "sweet");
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
    if ((c.pastry || "") !== (o.pastry || ""))
        s -= 10;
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
    return 1 + (0.1 + fxAdd(st, "renownPt")) * (st.renown || 0);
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
    return LINE + 2 * up(st, "queue") + 3 * up(st, "bench") + fxAdd(st, "line");
}
// ms between customers; ctx: the morning rush halves it
function arrive(st, ctx) {
    return Math.round(ARRIVE * Math.pow(0.85, up(st, "sign")) * Math.pow(0.9, up(st, "awning")) * fxMul(st, "arrive") * (rush(ctx) ? 0.5 : 1));
}
// customers who come in at once, on average: the A-board's friends, the tram's crowd
function crowd(st) {
    return 1 + 0.25 * up(st, "board") + 0.5 * up(st, "tram") + fxAdd(st, "crowd");
}
// how many come in this time: crowd's whole part, and one more by chance for its fraction
function arrivals(st, rand) {
    const c = crowd(st), f = c % 1;
    return Math.floor(c) + (f && rand() < f ? 1 : 0);
}
function price(st) {
    return PRICE + up(st, "price") + fxAdd(st, "price");
}
// the score a cup pays from (the kind regulars perk takes it lower)
function pass(st) {
    return PASS + fxAdd(st, "pass");
}
// a drink made by hand (o: the order, or only its drink's id), for whom: the critic pays ten drinks more for a
// rave, the famous guest five, an office half again, a catering order three times (half again when late); all
// of it twice on a festival weekend (ctx.fest). The perks: their fx, a plant milk two more on the milk menu, a
// plated pastry (cup: what was handed over; none, the head barista's), the morning rush twice, the night half again.
function pay(st, o, s, vip, ctx, cup) {
    if (s < pass(st))
        return 0;
    o = typeof o === "string" ? { drink: o } : o;
    let base = price(st) + (drinkById[o.drink]?.pay || 0) + (s >= TIP ? (2 + up(st, "tips")) * fxMul(st, "tip") : 0);
    if (perk(st, "milkmenu") && PLANT.includes(o.liquid))
        base += 2;
    if (o.pastry && (!cup || cup.pastry === o.pastry))
        base += PASTRY * (perk(st, "baker") ? 2 : 1);
    if (s >= TIP)
        base *= fxMul(st, "perfect");
    if (vip === "critic" && s >= RAVE)
        base += 10 * price(st) * fxMul(st, "rave");
    else if (vip === "star")
        base += 5 * price(st) * fxMul(st, "starPay");
    else if (vip === "office" || vip === "late")
        base *= 1.5;
    else if (vip === "catering")
        base *= 3;
    return base * renownMult(st) * fxMul(st, "hand") * (ctx?.fest ? 2 * fxMul(st, "fest") : 1) * (rush(ctx) ? 2 : 1) * (night(ctx) ? 1.5 : 1);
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
    return (1 + 0.1 * up(st, "card")) * renownMult(st) * fxMul(st, "passive");
}
// apprentices graduated (the perk): one per hundred drinks they made this café (st.taught), up to one each
function grads(st) {
    return perk(st, "grads") ? Math.min(owned(st, "apprentice"), Math.floor((st.taught || 0) / 100)) : 0;
}
// ms an apprentice drink takes with all of them at it, 0 none; a graduate works as three
function apprenticeMs(st) {
    const n = owned(st, "apprentice");
    return n ? APPR / ((n + 2 * grads(st)) * boost(n) * (1 + 0.15 * up(st, "training")) * fxMul(st, "appr")) : 0;
}
function apprenticePay(st) {
    return price(st) * SHARE * passiveMult(st) * fxMul(st, "apprPay");
}
// the kit's beans a minute (apprentices not counted); the merch shelf half a drink a minute
function rate(st) {
    return (gens.reduce((a, g) => a + owned(st, g.id) * g.rate * boost(owned(st, g.id)), 0) + (perk(st, "merch") ? 0.5 * price(st) : 0)) * passiveMult(st);
}
// beans a minute without you, apprentices at a full line
function perMinute(st) {
    const ms = apprenticeMs(st);
    const drinks = ms ? Math.min(60000 / ms, 60000 / arrive(st) * crowd(st)) : 0;
    return rate(st) + drinks * apprenticePay(st);
}
// renown a cafe that has earned this much in all is worth (the franchise perk: more)
function renownFor(earned, st) {
    return Math.floor(Math.sqrt(Math.max(0, earned) / 500) * fxMul(st || {}, "renownGain"));
}

// Run the counter on to now: customers come in, apprentices and the head barista serve, in the order they fall,
// and the kit pays each TICK (also for the time the shell was not running). s = { line, arriveAt, apprAt, headAt,
// paidAt, next, served, starWeek }; changed in place. Returns { beans, served, taught } earned on their own (taught:
// the apprentices' drinks). kinds: who may come in; ctx: the season's and the festival's drinks, as in seasonal,
// the perks and the hour (shortcut: a night off is caught up at the hour it is now, not hour by hour).
// Apprentices serve from the back, a drink at a time (an office too, one cup after another, and the critic), and leave
// you the front, a group already on the tray and the famous guest. A catering order they make a cup at a time too,
// so one left late still pays late. The head barista (the perk) serves the same way, every HEAD, a drink paid as one
// made by hand.
function advance(s, now, st, rand, kinds, ctx) {
    let beans = 0, served = 0, taught = 0;
    const every = apprenticeMs(st), head = perk(st, "head") ? HEAD : 0, gap = arrive(st, ctx), room = line(st), lvl = level(s.served || 0);
    if (!every)
        s.apprAt = now;
    if (!head || !s.headAt)
        s.headAt = now;
    for (let i = 0; i < 40000; i++) { // a guard: some days of customers
        const tArrive = s.arriveAt + gap, tAppr = every ? s.apprAt + every : Infinity, tHead = head ? s.headAt + head : Infinity;
        const t = Math.min(tArrive, tAppr, tHead);
        if (t > now)
            break;
        if (t === tArrive) {
            s.arriveAt = t;
            for (let j = s.line.length < room ? arrivals(st, rand) : 0; j > 0 && s.line.length < room; j--) {
                const buzz = fxMul(st, "buzz"), star = lvl >= 1 && s.starWeek !== week(t) && rand() < STAR * buzz;
                if (star)
                    s.starWeek = week(t);
                const c = Object.assign({ id: s.next++, kind: pick(kinds, rand), made: [] }, visit(rand, lvl, star, ctx, buzz, 0.05 * up(st, "music")));
                if (c.vip === "catering")
                    c.due = t + 300000 + 30000 * c.orders.length;
                s.line.push(c);
            }
        } else {
            const byHead = t === tHead && t !== tAppr;
            if (byHead)
                s.headAt = t;
            else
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
                beans += byHead ? pay(st, wants(c)[0], 92, c.vip === "catering" && t > c.due ? "late" : c.vip, ctx) : apprenticePay(st);
                served++;
                taught += byHead ? 0 : 1;
            }
        }
    }
    if (s.arriveAt + gap <= now) // the guard ran out: start again from now
        s.arriveAt = now;
    if (every && s.apprAt + every <= now)
        s.apprAt = now;
    if (head && s.headAt + head <= now)
        s.headAt = now;
    const n = Math.floor((now - s.paidAt) / TICK);
    if (n > 0) {
        s.paidAt += n * TICK;
        beans += rate(st) * n * TICK / 60000;
    }
    return { beans, served, taught };
}

// the café's look, bought with beans and kept through a new café: one of each slot in use, the first of each free
const decor = [
    { id: "plaster", slot: "wall", name: "Plaster", line: "Warm, plain and patient", cost: 0 },
    { id: "stripes", slot: "wall", name: "Afterlife stripes", line: "Black, white and never quite straight", cost: 150 },
    { id: "damask", slot: "wall", name: "Detective's damask", line: "A yellow ring, and somebody was bored", cost: 400 },
    { id: "tiles", slot: "wall", name: "Sunken city tiles", line: "Sea-green glaze, brass, a small leak", cost: 800 },
    { id: "brick", slot: "wall", name: "Coffeehouse brick", line: "Old paint, an arch bricked up", cost: 1500 },
    { id: "planks", slot: "floor", name: "Plank floor", line: "Long oak boards", cost: 0 },
    { id: "checker", slot: "floor", name: "Endgame floor", line: "Maple and walnut, a king laid down", cost: 200 },
    { id: "herringbone", slot: "floor", name: "Red room floor", line: "A zigzag right across, a red hem", cost: 600 },
    { id: "terrazzo", slot: "floor", name: "Terrazzo", line: "Chips of stone set in pale cement", cost: 1200 },
    { id: "domes", slot: "lamp", name: "Dome shades", line: "Enamel domes in the café's colour", cost: 0 },
    { id: "globes", slot: "lamp", name: "That's no lamp", line: "Grey, round, with a trench and a dish", cost: 150 },
    { id: "edison", slot: "lamp", name: "Talking lights", line: "Fat coloured bulbs, one after another", cost: 500 },
    { id: "lanterns", slot: "lamp", name: "Bathhouse lanterns", line: "Red paper between two black rings", cost: 1000 },
    { id: "bare", slot: "shelf", name: "No shelf", line: "Just the wall", cost: 0 },
    { id: "mugs", slot: "shelf", name: "Shelf of borrowed mugs", line: "Eight mugs from eight worlds", cost: 250 },
    { id: "books", slot: "shelf", name: "The shelf that answers", line: "Gaps, fallen books, lines in the dust", cost: 600 },
    { id: "hanging", slot: "shelf", name: "Little sprouts", line: "A leaf, a bud or a flower on each", cost: 900 }
];
const decorById = {};
decor.forEach(d => decorById[d.id] = d);
const decorSlots = ["wall", "floor", "lamp", "shelf"];

// renown perks: five branches of eight, each needing the one before it; a point of renown spent on one is spent
// for good (the 10% a point pays stays too), so all forty take 130. fx: the numbers a perk changes, read with
// fxMul (arrive, buzz, tip, perfect, hand, appr, apprPay, passive, fest, cost, renownGain, use, rave, starPay) or
// fxAdd (line, crowd, sweet, price, pass, renownPt); the rest are things at the counter, read with perk(st, id).
const branches = [{ id: "front", name: "Front of house" }, { id: "craft", name: "Craft" }, { id: "staff", name: "Staff" },
    { id: "trade", name: "The business" }, { id: "bar", name: "The bar" }];
const TIERS = [1, 2, 2, 3, 3, 4, 5, 6];
const perks = [
    ["front", "regulars", "Regulars", "Customers come 10% sooner", { arrive: 0.9 }],
    ["front", "door", "A wider door", "Three more can wait in line", { line: 3 }],
    ["front", "rush", "Morning rush", "From 7 to 9 customers come twice as fast, and every drink pays double"],
    ["front", "word", "Word of mouth", "The critic and famous guests come twice as often", { buzz: 2 }],
    ["front", "terrace", "Street seating", "Five more can wait, out on the pavement", { line: 5 }],
    ["front", "late", "Night opening", "Open from 20 to 6: night drinks on the menu, and what you make pays half again"],
    ["front", "catering", "Catering orders", "Now and then eight to twelve to go, by a time: three times the pay, half again when late"],
    ["front", "crowd", "Crowd puller", "One more customer comes in each time", { crowd: 1 }],
    ["craft", "hand", "Steady hand", "The green on the gauge a little wider", { sweet: 0.04 }],
    ["craft", "knock", "Auto knock-out", "The handle empties itself after a pull"],
    ["craft", "tips", "Generous tips", "A cup that tips tips twice as much", { tip: 2 }],
    ["craft", "milkmenu", "Milk menu", "Coconut milk in the fridge, and a plant milk pays two beans more"],
    ["craft", "signature", "Signature cup", "A perfect cup pays half again", { perfect: 1.5 }],
    ["craft", "bakery", "Bakery counter", "One order in four wants a pastry from the case, for three beans more"],
    ["craft", "baker", "Night baker", "The pastry case is full every morning, and pastries pay twice"],
    ["craft", "champion", "Barista champion", "Everything you make pays twice", { hand: 2 }],
    ["staff", "friends", "Old friends", "A new café opens with an apprentice"],
    ["staff", "quick", "Quick hands", "Apprentices work 20% faster", { appr: 1.2 }],
    ["staff", "cashier", "Cashier", "A group or an office pays each drink as you make it, and 10% more"],
    ["staff", "grads", "Graduation", "Every hundred drinks an apprentice makes, one graduates and works as three"],
    ["staff", "head", "Head barista", "Serves the back of the line every four minutes, paid as if by hand"],
    ["staff", "restock", "Auto-restock", "An empty hopper or carton fills itself, for free"],
    ["staff", "manager", "Manager", "Buys the cheapest staff, kit or upgrade when it costs a tenth of your beans"],
    ["staff", "school", "Barista school", "An apprentice's drink pays half again", { apprPay: 1.5 }],
    ["trade", "overtime", "Overtime", "Staff and kit pay 25% more", { passive: 1.25 }],
    ["trade", "merch", "Merch shelf", "Mugs and tote bags sell themselves: half a drink a minute"],
    ["trade", "favourite", "Festival favourite", "A festival weekend pays three times", { fest: 1.5 }],
    ["trade", "wholesale", "Wholesale beans", "Staff and kit pay 25% more again", { passive: 1.25 }],
    ["trade", "haggler", "Haggler", "Staff, kit and upgrades cost 10% less", { cost: 0.9 }],
    ["trade", "headstart", "Starting bonus", "A new café opens with staff, kit, two upgrades and 100 beans a renown"],
    ["trade", "investors", "Investors", "Each point of renown pays 12% instead of 10%", { renownPt: 0.02 }],
    ["trade", "franchise", "Franchise", "A new café earns a quarter more renown", { renownGain: 1.25 }],
    ["bar", "hoppers", "Big hoppers", "Hoppers and cartons last twice as long", { use: 0.5 }],
    ["bar", "blend", "House blend", "Each drink pays two beans more", { price: 2 }],
    ["bar", "green", "Fresh beans", "The green on the gauge wider again", { sweet: 0.04 }],
    ["bar", "kind", "Kind regulars", "A cup pays from 40, not 50", { pass: -10 }],
    ["bar", "darling", "Critic's darling", "A rave pays twice as much", { rave: 2 }],
    ["bar", "dualhead", "Dual boiler", "Everything you make pays 25% more", { hand: 1.25 }],
    ["bar", "photowall", "Photo wall", "A famous guest pays twice as much", { starPay: 2 }],
    ["bar", "roastmaster", "Roastmaster", "Staff and kit pay half again", { passive: 1.5 }]
].map(([branch, id, name, line, fx], i) => ({ branch, id, name, line, fx: fx ?? null, cost: TIERS[i % 8] }));
const perkById = {};
perks.forEach(p => perkById[p.id] = p);
// the perks' numbers (fx): all of a key multiplied, or added up
function fxMul(st, key) {
    return (st.perks || []).reduce((m, id) => m * (perkById[id]?.fx?.[key] ?? 1), 1);
}
function fxAdd(st, key) {
    return (st.perks || []).reduce((t, id) => t + (perkById[id]?.fx?.[key] ?? 0), 0);
}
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

// what crema sync wrote into counter.json (j) since the shell last wrote it (disk): the totals as the change to add,
// the purchases as they are. The shell's own clock and line are not synced (crema/sync/laptop.mjs LOCAL)
const SYNC_COUNTS = ["served", "byHand", "perfect", "earned", "stars", "taught", "renown"];
const SYNC_KEPT = ["lv", "gens", "perks", "decorOwned", "photos", "decor"];
function synced(disk, j) {
    const add = {}, set = {};
    for (const k of SYNC_COUNTS)
        if (typeof j[k] === "number" && j[k] !== disk[k])
            add[k] = j[k] - (disk[k] ?? 0);
    for (const k of SYNC_KEPT)
        if (j[k] !== undefined && JSON.stringify(j[k]) !== JSON.stringify(disk[k]))
            set[k] = j[k];
    return { add, set };
}
function diskOf(a) {
    const o = {};
    for (const k of SYNC_COUNTS.concat(SYNC_KEPT))
        o[k] = JSON.parse(JSON.stringify(a[k] ?? null));
    return o;
}
