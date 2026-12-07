.pragma library

// The café club's rules, kept apart from Club.qml so they can be tested: two levels, the streak's payouts,
// the cat's moods and the achievements. Every achievement is a counter in the stats Club.qml keeps and a
// target for it, so the club can show how far along each one is.

// the account: XP from everything; the cat: XP from attention. total XP to reach level L
const need = L => 50 * L * (L - 1);
const catNeed = L => 20 * L * (L - 1);
function levelOf(xp, f) {
    let L = 1;
    while (f(L + 1) <= xp)
        L++;
    return L;
}
const titles = [[1, "Walk-in"], [3, "Regular"], [5, "Barista"], [10, "Head barista"], [15, "Latte artist"], [20, "Roaster"], [25, "Cupper"],
    [30, "Café owner"], [40, "Bean baron"], [50, "Coffee legend"], [75, "The bean itself"], [100, "Crema"]].map(([lv, name]) => ({ lv, name }));
// what each account level brings: beans always, a tin every fifth, a title now and then
function perks(L) {
    return { beans: 10 * L, tins: L % 5 === 0 ? 1 : 0, title: titles.find(t => t.lv === L)?.name ?? "" };
}
const titleAt = L => titles.filter(t => t.lv <= L).pop().name;

// XP for a tin's draw; a duplicate gives half, with its beans
const xpOf = { common: 5, uncommon: 8, rare: 15, epic: 30, legendary: 80, mythic: 200, insanity: 5000 };

// the bean jar: each Monday the beans that sat in it all week grow 10%, up to 300
const jarCap = 300;
const jarPay = settled => Math.min(jarCap, Math.floor(Math.max(0, settled) * 0.1));

// streak tins: days in a row → tins, once for each streak
const streak = [[7, 1], [14, 2], [30, 3], [60, 5], [100, 8], [365, 20]].map(([day, tins]) => ({ day, tins }));

// mood 0..100: up with attention, down slowly when left alone
const moods = [[0, "grumpy"], [20, "bored"], [40, "content"], [65, "happy"], [88, "overjoyed"]].map(([at, name]) => ({ at, name }));
const moodOf = m => moods.filter(x => x.at <= m).pop().name;

// ---- achievements: { id, name, desc, key, n, xp, beans } ----
const ach = [];
function add(id, name, desc, key, n, size) {
    const k = [1, 2, 4, 8, 16][size ?? 1];
    ach.push({ id, name, desc, key, n, xp: 25 * k, beans: 10 * k });
}
const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
function ladder(key, steps, name, desc) {
    steps.forEach((n, i) => add(key + "-" + n, name[i], desc.replace("#", fmt(n)), key, n, Math.min(4, Math.floor(i * 5 / steps.length))));
}
ladder("opened", [1, 10, 50, 100, 250, 500, 1000, 2500],
    ["First sip", "Tin opener", "Habit forming", "Hundred tins", "Tin stacker", "Tin tower", "Tin mountain", "Tin moon"], "Open # tins");
ladder("count", [10, 25, 50, 100, 250, 500, 750, 1000, 1500],
    ["Wardrobe", "Dresser", "Closet", "Walk-in closet", "Boutique", "Department store", "Fashion house", "Couture", "Every last one"], "Collect # different skins");
for (const [t, a, b] of [["common", "Plain and simple", "The whole menu"], ["uncommon", "Off the menu", "Specials board"], ["rare", "Rare roast", "Rare collection"],
    ["epic", "Epic brew", "Epic shelf"], ["legendary", "Legend has it", "Hall of legends"], ["mythic", "Myth made real", "Mythology"]]) {
    add("first-" + t, a, `Draw your first ${t[0].toUpperCase() + t.slice(1)} skin`, "t-" + t, 1, ["common", "uncommon"].includes(t) ? 0 : ["rare", "epic"].includes(t) ? 1 : 3);
    add("ten-" + t, b, `Collect 10 ${t[0].toUpperCase() + t.slice(1)} skins`, "t-" + t, 10, ["common", "uncommon", "rare"].includes(t) ? 1 : t === "epic" ? 2 : 4);
}
add("first-insanity", "One in ten million", "Draw an Insanity skin", "t-insanity", 1, 4);
const poolName = { main: "Café", streak: "Streak", halloween: "Halloween", christmas: "Christmas", valentine: "Valentine's", easter: "Easter",
    newyear: "New Year's Eve", lunar: "Lunar New Year", midsummer: "Midsummer", birthday: "Birthday" };
for (const p in poolName) {
    add("pool-first-" + p, `${poolName[p]} debut`, `Draw a skin from the ${poolName[p]} tin`, "p-" + p, 1, 0);
    // the two long pool names would elide on the achievement card
    add("pool-all-" + p, `${{ newyear: "New Year", lunar: "Lunar year" }[p] ?? poolName[p]} complete`, `Collect every skin of the ${poolName[p]} tin`, "pc-" + p, 1, 4);
}
// the café tin's weather pools (Skins.js WX)
for (const [k, n] of [["clear", "Clear skies"], ["partly", "Sun and cloud"], ["cloudy", "Cloudy"], ["fog", "Fog"], ["drizzle", "Drizzle"], ["rain", "Rain"], ["snow", "Snow"], ["storm", "Thunderstorm"]]) {
    add("wx-first-" + k, `${n} debut`, `Draw a ${n.toLowerCase()} skin from the café tin in that weather`, "p-wx-" + k, 1, 0);
    add("wx-all-" + k, `${n} complete`, `Collect every ${n.toLowerCase()} skin`, "pc-wx-" + k, 1, 4);
}
ladder("shinies", [1, 5, 10, 25], ["Something shiny", "Magpie", "Glitter", "Disco ball"], "Draw # shiny skins");
ladder("pets", [1, 100, 1000, 5000, 10000], ["Hello, cat", "Good cat", "Best friends", "Inseparable", "Ten thousand pets"], "Pet the cat # times");
ladder("visitors", [1, 25, 100, 500], ["Company", "Bird watcher", "Open house", "Grand central"], "Greet # visitors");
ladder("rare", [1, 10], ["Special delivery", "On first-name terms"], "Meet the courier # times");
ladder("catLevel", [5, 10, 15, 20, 25, 30], ["Kitten no more", "Clever cat", "Trickster", "Show cat", "Star of the show", "Crowned"], "Raise the cat to level #");
ladder("level", [5, 10, 25, 50, 75, 100], ["Barista", "Head barista", "Cupper", "Coffee legend", "The bean itself", "Crema"], "Reach account level #");
ladder("best", [7, 14, 30, 60, 100, 365], ["A week straight", "Fortnight", "A month of mornings", "Two months", "Hundred days", "A year of coffee"], "Open the café # days in a row");
ladder("sets", [1, 5, 10, 25, 50, 99], ["Matching set", "Coordinated", "Curated", "Archivist", "Completionist", "Set ninety-nine"], "Complete # sets");
ladder("themes", [1, 3, 6], ["Redecorated", "Interior designer", "Every room"], "Own # café themes");
ladder("earned", [100, 1000, 5000, 10000, 50000], ["Tip jar", "Savings", "Bean counter", "Ten thousand beans", "Bean empire"], "Earn # beans in all");
ladder("deskHours", [10, 100, 500, 1000, 2500], ["Opening shift", "Full-timer", "Old hand", "Fixture", "Part of the furniture"], "Spend # hours at the counter");
ladder("holidayTins", [1, 10, 50], ["Festive", "Holiday spirit", "Every day's a holiday"], "Open # holiday tins");
// one-offs
add("pity", "Third time lucky", "Get an Epic or better from the pity tin", "pity", 1, 1);
add("lucky", "Beginner's luck", "Draw an Epic or better in your first ten tins", "lucky", 1, 2);
add("night", "Night owl", "Open a tin between 2 and 5 at night", "night", 1, 1);
add("early", "Early bird", "Open a tin before 7 in the morning", "early", 1, 1);
add("worn", "Quick change", "Wear 25 different skins", "worn", 25, 1);
add("worn100", "Costume party", "Wear 100 different skins", "worn", 100, 2);
add("dup", "Same again", "Draw one skin five times", "maxDup", 5, 1);
add("receipt", "Bookkeeper", "Read a weekly receipt", "receipts", 1, 0);
add("toggle", "Show-off", "Turn on a set's reward", "toggles", 1, 0);
add("overjoyed", "Spoilt rotten", "Make the cat overjoyed", "joy", 1, 1);
add("grumpy", "Cold shoulder", "Leave the cat grumpy", "grumpy", 1, 0);
add("buy", "Shopkeeper", "Buy 10 tins with beans", "buys", 10, 1);
add("holidayBuy", "Seasonal splurge", "Buy a holiday tin", "holidayBuys", 1, 0);
add("birthday", "Many happy returns", "Set your birthday", "birthday", 1, 0);
add("legendShiny", "Gilded legend", "Draw a shiny Legendary, Mythic or Insanity skin", "shinyLegend", 1, 4);
add("sets-all", "Every set", "Complete all 285 sets", "sets", 285, 4);

const achById = {};
ach.forEach(a => achById[a.id] = a);
const progress = (a, s) => Math.min(a.n, s[a.key] ?? 0);
const earned = (a, s) => (s[a.key] ?? 0) >= a.n;

// ---- barista quests: three a week from this pool, picked by the week's Monday so they hold all week.
// Progress is a stat's rise since the week began; each pays once, all three add a café tin.
const quests = [
    ["tins", "Rush hour", "Open # tins", "opened", 10],
    ["new", "Fresh stock", "Find # skins you didn't have", "count", 5],
    ["pets", "Regular's cat", "Pet the cat # times", "pets", 25],
    ["visitors", "Front of house", "Greet # visitors on the bar", "visitors", 5],
    ["desk", "Long shift", "Spend # hours at the desk", "deskMin", 600],
    ["buys", "Shopping run", "Buy # tins with beans", "buys", 3],
    ["wear", "Dress rehearsal", "Wear # skins you haven't worn yet", "worn", 2],
    ["beans", "Tip jar", "Earn # beans", "earned", 200]
].map(([id, name, desc, key, n]) => ({ id, name, desc: desc.replace("#", key === "deskMin" ? n / 60 : fmt(n)), key, n, xp: 50, beans: 50 }));
function questsOf(monday) {
    let h = 0;
    for (const ch of monday)
        h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const left = quests.slice(), out = [];
    while (out.length < 3) {
        h = (h * 1103515245 + 12345) >>> 0;
        out.push(left.splice((h >>> 16) % left.length, 1)[0]); // the low bits of an LCG repeat
    }
    return out;
}

// ---- the daily order: one small desktop deed a day, picked by the date, never yesterday's again ----
const orders = [
    ["apps", "Pastry case", "Open # apps from the launcher", "launches", 3],
    ["shot", "Snapshot", "Take a screenshot", "shots", 1],
    ["colour", "Colour match", "Pick a colour off the screen", "tastes", 1],
    ["tables", "Clear the tables", "Close # windows with Super + Q", "drains", 3],
    ["break", "Coffee break", "Lock the screen for a break", "breaks", 1],
    ["hop", "Table hopping", "Switch workspaces # times", "hops", 5],
    ["hour", "Morning shift", "Spend an hour at the desk", "deskMin", 60]
].map(([id, name, desc, key, n]) => ({ id, name, desc: desc.replace("#", n), key, n, xp: 30, beans: 30 }));
function orderOf(day, last) {
    let h = 0;
    for (const ch of day)
        h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    h = (h * 1103515245 + 12345) >>> 0;
    const k = (h >>> 16) % orders.length;
    return orders[orders[k].id === last ? (k + 1) % orders.length : k];
}

// ---- letters: the courier (one visitor in twenty) brings the next one with its tin, in this order ----
const writers = {
    pip: { name: "Pip", kind: "bird" },
    crumb: { name: "Crumb", kind: "mouse" },
    flit: { name: "Flit", kind: "butterfly" },
    courier: { name: "The courier", kind: "envelope" },
    all: { name: "Pip, Crumb and Flit", kind: "" }
};
const letters = [
    ["courier", "First delivery on this route. The others asked me to carry their post, since none of them can reach the letterbox. Expect more. The tin is from the house."],
    ["crumb", "Thank you for the hello on the rim. I took one crumb from under the counter. Only one. I'm telling you so it's honest."],
    ["pip", "Your cat watched me the whole time. I watched back. I think we're friends now, or about to be."],
    ["flit", "I only meant to rest on the rim for a moment, but the steam from the machine was warm, so I stayed. Is that allowed? I'll assume yes."],
    ["crumb", "I've started a collection of sugar packets. Four so far, all different. Do you have any in the brown paper? I'd trade a button."],
    ["pip", "I've been practising the sound your milk jug makes. I can do the first half. The hiss is harder than it looks."],
    ["flit", "Today I went three streets over and came back. Everything there smells of bread and nothing of coffee. I don't know how they live."],
    ["courier", "A note from the sorting room: the mouse keeps asking whether letters can be sent to cats. Officially, no. Unofficially, I'll see."],
    ["crumb", "Five sugar packets. One is from a café across the river, and I'm not saying how I got it."],
    ["pip", "Rain all morning. I sat under the awning and counted cups going out. Forty-one. Is that a good day? It looked like a good day."],
    ["flit", "A spider asked me what I do all day. I said I visit a café. She said that isn't a job. I said it is if you do it every day."],
    ["crumb", "This one is for the cat. Dear cat: I'm the grey one. Please don't run after me on Thursdays. Other days are fine."],
    ["pip", "I did the hiss! Nobody was around to hear it, but I did it. Tomorrow I'll do it near the counter so you can judge."],
    ["flit", "The cat sneezed while I was on the rim and I went quite high. I don't hold it against anyone."],
    ["courier", "The bird would like it on record that it did the hiss. I heard it. It was close."],
    ["crumb", "The collection outgrew the space behind the radiator, so I've moved behind the bookshelf. Lots of room. Smells of paper."],
    ["pip", "There's a new bird on the roof. Bigger than me, very loud. I haven't told it about your café. Some things are for regulars."],
    ["flit", "It's getting colder, so I may be away for a while. If you see a leaf that looks a bit like me, it isn't, but say hello anyway."],
    ["crumb", "I counted the beans that fall on the floor at closing. Seven, on average. I don't take them. I just think someone should know."],
    ["pip", "The loud bird came in for a crumb. I told it to say hello properly. It did. You're welcome."],
    ["flit", "Back, and warmer now. The café smells the same, which is the best thing a place can do."],
    ["courier", "The cat gave me something to carry back, I think. It was a whisker. I've filed it under miscellaneous."],
    ["crumb", "I traded the packet from across the river for a thimble. I sleep in it now. If I seem well rested, that's why."],
    ["all", "All of us at once, because the courier says one letter is cheaper. Thank you for keeping the counter open. We'll keep coming by."]
].map(([from, body]) => ({ from, body }));

// ---- the back room and the odd extras ----
// happy hour: one hour a day, 15, 16 or 17 o'clock, picked from the date so it stays put all day
function happyOf(day) {
    let h = 0;
    for (const c of day)
        h = (h * 31 + c.charCodeAt(0)) % 997;
    return 15 + h % 3;
}
// a visitor kind's hearts: one every 10 visits, five at most
const hearts = n => Math.min(5, Math.floor(n / 10));
const PRESTIGE = 30; // the level a star resets from
// s: its scale on the bar; w, b: its half width and its depth below the centre, in prop units (CatMoves.js)
const furniture = [["yarn", "Yarn ball", 300, 3.6, 1.9, 1.9], ["box", "Cardboard box", 300, 1.6, 11, 3], ["lantern", "Lantern", 500, 3.4, 2, 2.8],
    ["balloon", "Balloon", 600, 2.1, 1.8, 4.2], ["crown", "Crown", 1500, 3.8, 2.4, 1]].map(([id, name, price, s, w, b]) => ({ id, name, price, s, w, b }));
