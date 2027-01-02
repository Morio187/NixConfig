.pragma library

// The café club's rules, kept apart from Club.qml so they can be tested: two levels, the streak's payouts,
// the cat's moods and the achievements. Every achievement is a counter in the stats Club.qml keeps and a
// target for it, so the club can show how far along each one is.

// the account: XP from everything; the cat: XP from attention. total XP to reach level L,
// cubic so the first levels come quickly and the late ones slowly (level 30: 330,600 and 132,240)
const need = L => 10 * L * (L - 1) * (L + 8);
const catNeed = L => 4 * L * (L - 1) * (L + 8);
function levelOf(xp, f) {
    let L = 1;
    while (f(L + 1) <= xp)
        L++;
    return L;
}
// fifty titles; the in-between ones nod at films, shows and games
const titles = [[1, "Walk-in"], [2, "A New Brew"], [3, "Regular"], [4, "Fellowship of the Bean"], [5, "Barista"], [6, "Milk Runner"],
    [7, "Grind Theft Mocha"], [8, "Espresso Patronum"], [9, "Foam Alone"], [10, "Head barista"], [11, "Breaking Bean"], [12, "Bean Me Up"],
    [13, "Latte Kart champ"], [14, "Pour Fighter"], [15, "Latte artist"], [16, "Grand Brewdapest"], [17, "Bean There, Brewed That"],
    [18, "Breath of the Mild Roast"], [19, "Cup Fiction"], [20, "Roaster"], [21, "The Brewne Identity"], [22, "Mission: Steamable"],
    [23, "Final Fantasip"], [24, "This Is the Whey"], [25, "Cupper"], [26, "Stranger Brews"], [27, "Game of Grounds"], [28, "Beancraft"],
    [29, "The Cake Is a Latte"], [30, "Café owner"], [32, "The Big Lebrewski"], [34, "Doctor Brew"], [36, "Ghostbrewers"],
    [38, "Back to the Frother"], [40, "Bean baron"], [42, "Lord of the Grinds"], [44, "Roast Hunter"], [46, "Jurassic Perk"],
    [48, "The Dark Roast Rises"], [50, "Coffee legend"], [55, "Raiders of the Lost Roast"], [60, "Brew Raider"], [65, "Red Bean or Blue Bean"],
    [70, "Interstellatte"], [75, "The bean itself"], [80, "Hollow Bean"], [85, "Elden Grind"], [90, "The Last of Brews"], [95, "A Space Latte"],
    [100, "Crema"]].map(([lv, name]) => ({ lv, name }));
// what each account level brings: beans always, a tin every fifth, a title now and then
function perks(L) {
    return { beans: 10 * L, tins: L % 5 === 0 ? 1 : 0, title: titles.find(t => t.lv === L)?.name ?? "" };
}
const titleAt = L => titles.filter(t => t.lv <= L).pop().name;

// XP for a tin's draw; a duplicate gives half, with its beans
const xpOf = { common: 5, uncommon: 8, rare: 15, epic: 30, legendary: 80, mythic: 200, insanity: 5000 };

// the bean jar: each day the beans that sat in it since yesterday grow 1%, up to 30
const jarCap = 30;
const jarPay = settled => Math.min(jarCap, Math.floor(Math.max(0, settled) * 0.01));

// streak tins: days in a row → tins, once for each streak
const streak = [[7, 1], [14, 2], [30, 3], [60, 5], [100, 8], [365, 20]].map(([day, tins]) => ({ day, tins }));

// mood 0..100: up with attention, down slowly when left alone
const moods = [[0, "grumpy"], [20, "bored"], [40, "content"], [65, "happy"], [88, "overjoyed"]].map(([at, name]) => ({ at, name }));
const moodOf = m => moods.filter(x => x.at <= m).pop().name;

// ---- visitors on the bar's rim (Visitor.qml): id is the CatMoves prop; face 1 if drawn facing right, -1 left,
// 0 if it looks the same both ways; move is how it gets about ----
const visitors = [
    ["bird", "bird", "flutter_dash", "hop", -1], ["mouse", "mouse", "pest_control_rodent", "scurry", 1],
    ["butterfly", "butterfly", "emoji_nature", "flutter", -1], ["snail", "snail", "spa", "crawl", -1], ["frog", "frog", "eco", "hop", -1],
    ["hedgehog", "hedgehog", "psychiatry", "scurry", -1], ["ladybird", "ladybird", "bug_report", "crawl", -1], ["duck", "duck", "sailing", "waddle", -1],
    ["bee", "bee", "hive", "flutter", -1], ["squirrel", "squirrel", "forest", "scurry", -1], ["owl", "owl", "owl", "hop", 0],
    ["rabbit", "rabbit", "cruelty_free", "hop", -1], ["spook", "ghost", "bedtime", "float", 0], ["robot", "robot", "smart_toy", "waddle", -1],
    ["slime", "slime", "water_drop", "squish", 0]
].map(([id, name, icon, move, face]) => ({ id, name, icon, move, face }));
const visitorById = {};
visitors.forEach(v => visitorById[v.id] = v);
// a gait: pixels per 300 ms step, how high it bobs, whether it keeps moving while it waits
const gaits = { hop: { step: 7, up: 2 }, scurry: { step: 11, up: 0 }, flutter: { step: 7, up: 2, still: true }, crawl: { step: 3, up: 0 },
    waddle: { step: 5, up: 0.5 }, float: { step: 6, up: 1, still: true }, squish: { step: 8, up: 0 } };

// ---- achievements: { id, name, desc, key, n, xp, beans } ----
const ach = [];
function add(id, name, desc, key, n, size) {
    const k = [1, 2, 4, 8, 16][size ?? 1];
    ach.push({ id, name, desc, key, n, xp: 25 * k, beans: 10 * k });
}
const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
// the count in a "# tins" text; one reads as one: "once", "1 tin", "1 shiny skin", "1 accessory"
function counted(desc, n) {
    if (n !== 1)
        return desc.replace("#", fmt(n));
    if (desc.includes("# times"))
        return desc.replace("# times", "once");
    const w = desc.split(" "), i = w.indexOf("#");
    w[i] = "1";
    const j = w.findIndex((x, k) => k > i && /s$/.test(x) && x !== "famous"); // the noun: the first plural after the count
    if (j > 0)
        w[j] = w[j].replace(/ies$/, "y").replace(/s$/, "");
    return w.join(" ");
}
function ladder(key, steps, name, desc) {
    steps.forEach((n, i) => add(key + "-" + n, name[i], counted(desc, n), key, n, Math.min(4, Math.floor(i * 5 / steps.length))));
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
    add("wx-first-" + k, `${n} debut`, `Draw a ${n.toLowerCase()} skin`, "p-wx-" + k, 1, 0);
    add("wx-all-" + k, `${k === "storm" ? "Storm" : n} complete`, `Collect every ${n.toLowerCase()} skin`, "pc-wx-" + k, 1, 4);
}
ladder("shinies", [1, 5, 10, 25], ["Something shiny", "Magpie", "Glitter", "Disco ball"], "Draw # shiny skins");
ladder("pets", [1, 100, 1000, 5000, 10000], ["Hello, cat", "Good cat", "Best friends", "Inseparable", "Ten thousand pets"], "Pet the cat # times");
ladder("visitors", [1, 25, 100, 500], ["Company", "Bird watcher", "Open house", "Grand central"], "Greet # visitors");
ladder("rare", [1, 10], ["Special delivery", "On first-name terms"], "Meet the courier # times");
ladder("catLevel", [5, 10, 15, 20, 25, 30], ["Kitten no more", "Clever cat", "Trickster", "Show cat", "Star of the show", "Crowned"], "Raise the cat to level #");
ladder("giftKinds", [1, 25, 100, 250, 1000], ["It's the thought", "Show and tell", "Hoarder", "Little museum", "A thousand thanks"], "Find # kinds of the cat's gifts");
ladder("level", [5, 10, 25, 50, 75, 100], ["Barista", "Head barista", "Cupper", "Coffee legend", "The bean itself", "Crema"], "Reach account level #");
ladder("best", [7, 14, 30, 60, 100, 365], ["A week straight", "Fortnight", "A month of mornings", "Two months", "Hundred days", "A year of coffee"], "Open the café # days in a row");
ladder("sets", [1, 5, 10, 25, 50, 99], ["Matching set", "Coordinated", "Curated", "Archivist", "Completionist", "Set ninety-nine"], "Complete # sets");
ladder("themes", [1, 3, 6, 10, 25, 50], ["Redecorated", "Interior designer", "Every room", "Mood board", "Paint the town", "Full spectrum"], "Own # café themes");
ladder("earned", [100, 1000, 5000, 10000, 50000], ["Tip jar", "Savings", "Bean counter", "Ten thousand beans", "Bean empire"], "Earn # beans in all");
ladder("deskHours", [10, 100, 500, 1000, 2500], ["Opening shift", "Full-timer", "Old hand", "Fixture", "Part of the furniture"], "Spend # hours at the counter");
ladder("holidayTins", [1, 10, 50], ["Festive", "Holiday spirit", "Every day's a holiday"], "Open # holiday tins");
// one-offs
add("pity", "Third time lucky", "Get a Legendary or better after 20 tins without one", "pity", 1, 1);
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
// the back room, the post and the desk; names nod at films, shows and games
ladder("letters", [1, 10, 25, 50, 100], ["Post haste", "Pen pal", "Letterbox", "Correspondent", "The postmaster"], "Get # letters from the courier");
ladder("accs", [1, 5, 10, 25, 50, 100, 150], ["Accessorised", "Dressed up", "Fashionista", "Bling ring", "Haberdasher", "Prop department", "Every last trinket"], "Buy # accessories");
for (const [k, name] of [["head", "Mad hatter"], ["face", "Face value"], ["neck", "Neck and neck"], ["back", "Got your back"], ["paw", "Paws for applause"]])
    add("acc-all-" + k, name, `Own every ${k} accessory`, "ac-" + k, 1, 3);
ladder("furniture", [1, 5, 10, 25, 50], ["Moving in", "Home sweet home", "Set dresser", "Furnished", "The whole back room"], "Buy # pieces of bar furniture");
ladder("stars", [1, 3, 5], ["Rising star", "Star-studded", "Constellation"], "Earn # prestige stars");
ladder("questWeeks", [1, 4, 12, 26, 52], ["Side quest", "Quest log", "Questing season", "Half a year of quests", "Quest of a lifetime"], "Finish all three quests in # weeks");
ladder("orders", [1, 7, 30, 100], ["Order up", "Regular order", "The usual, please", "Menu memorised"], "Fill # daily orders");
ladder("breaks", [10, 100, 500], ["Coffee break", "Breaktime", "Away from keys"], "Lock the screen # times");
ladder("shots", [1, 25, 100, 500], ["Say cheese", "Shutterbug", "Photo album", "Paparazzo"], "Take # screenshots");
ladder("tastes", [1, 25, 100], ["Colour me curious", "Palette", "Chromatic"], "Pick # colours off the screen");
ladder("hops", [100, 1000, 10000], ["Desk hopper", "Frequent flyer", "Warp drive"], "Switch desks # times");
ladder("launches", [10, 100, 1000, 5000], ["Liftoff", "Launch control", "Mission specialist", "Rocket scientist"], "Launch # apps");
ladder("fish", [1, 10, 50, 100], ["First bite", "Angler", "Fish tales", "Old cat and the pond"], "Catch # fish");
ladder("trades", [1, 10, 50], ["Swap shop", "Trader", "Merchant prince"], "Make # trade-ins");
ladder("kinds", [5, 15], ["Menagerie", "Everyone's welcome"], "Have # kinds of visitor come by");
ladder("ach", [25, 50, 100], ["Trophy case", "Trophy cabinet", "Hall of fame"], "Earn # achievements");
// the cat's place (Super+C)
ladder("placeVisits", [1, 10, 50, 250], ["Come on in", "Make yourself at home", "Rug regular", "Lives here now"], "Visit the cat's place # times");
ladder("toyPlays", [1, 25, 100, 500, 2000], ["Playtime", "Toy box", "Play date", "Recess", "Playground legend"], "Play with a toy # times");
ladder("flings", [1, 25, 100, 500], ["Fetch!", "Throw it again", "Long toss", "Catapult"], "Fling a toy for the cat # times");
ladder("lasers", [10, 100, 1000], ["Red dot", "Dot com", "Laser focus"], "Send the cat after the laser # times");
ladder("treats", [1, 10, 50, 250], ["Snack time", "Treat yourself", "Fish Friday", "Spoilt for fish"], "Give the cat # treats");
// the counter (Counter.qml sets these; cBats from CounterPlace)
ladder("cServed", [10, 100, 500, 2500, 10000], ["Open for business", "Morning rush", "Steady trade", "Bustling", "Ten thousand cups"], "Serve # drinks at the counter");
ladder("cPerfect", [1, 25, 100, 500], ["Nailed it", "Latte artist", "Precision pour", "Master of the bar"], "Make # perfect cups");
ladder("cRaves", [1, 3, 10], ["A good review", "Critics' darling", "Five-star café"], "Earn # stars from the critic");
ladder("cPhotos", [1, 5, 15], ["Signed and framed", "Wall of fame", "Where the stars drink"], "Serve # famous guests");
ladder("cGroups", [1, 25, 100], ["Table for four", "A round of coffees", "Party of many"], "Serve # groups");
ladder("cOffices", [1, 10, 50], ["Office run", "Coffee for the meeting", "Catering contract"], "Fill # office orders");
ladder("cLevel", [3, 5, 8], ["Growing café", "Neighbourhood café", "The full menu"], "Reach café level #");
ladder("cRenown", [1, 5, 10, 18], ["A fresh start", "Known in town", "Renowned", "The talk of the town"], "Earn # renown");
ladder("cPerks", [1, 9], ["Perk of the job", "Every perk going"], "Own # counter perks");
ladder("cDecor", [1, 5, 13], ["Fresh coat", "Feathering the nest", "Showroom"], "Buy # pieces of café decor");
ladder("cFest", [1, 50], ["Festival goer", "Festival veteran"], "Serve # drinks on a festival weekend");
ladder("cSeason", [1, 50], ["Seasonal special", "Taste of the season"], "Serve # seasonal drinks");
ladder("cBats", [1, 10], ["Nudge nudge", "Paws off the counter"], "Watch the cat bat a glass # times");
add("placeAll", "Every trick in the book", "Play with a toy, fling one, use the laser and give a treat in one visit", "placeAll", 1, 2);
add("placeRain", "Rainy day in", "Visit the cat's place while it rains", "placeRain", 1, 1);
add("placeSnow", "Snowed in", "Visit the cat's place while it snows", "placeSnow", 1, 1);
add("placeNight", "Lamp-lit", "Visit the cat's place after dark", "placeNight", 1, 0);
add("placeSun", "Sunbeam", "Visit the cat's place on a clear day", "placeSun", 1, 0);
add("placeRainbow", "Over the rainbow", "See a rainbow from the cat's place window, in the hour after rain", "placeRainbow", 1, 1);
add("moonZoomies", "Moonstruck", "Catch the bar cat's zoomies on a full-moon night", "moonZoomies", 1, 1);
add("second", "Two's company", "Invite a second cat", "second", 1, 1);
add("named", "What's in a name", "Name the cat", "named", 1, 0);
// each regular: the first visit, the first heart, all five
for (const [v, a, b, c] of [["bird", "Little tweeter", "Birdman", "Free bird"], ["mouse", "Squeak peek", "Mouse of cards", "Big cheese"],
    ["butterfly", "Flutter by", "Social butterfly", "The butterfly affect"], ["snail", "Slow and steady", "Snail mail", "Shell shocked"],
    ["frog", "Hop on", "Who framed Ribbit?", "Pond royalty"], ["hedgehog", "Spiky", "Gotta go slow", "Hedge fund"],
    ["ladybird", "Lucky spots", "Lady and the bug", "Spot on"], ["duck", "Quack", "Mighty quacks", "Ducks in a row"],
    ["bee", "Bee-line", "Bee movie night", "Queen bee"], ["squirrel", "Nutcase", "Scrat-ch that", "Nuts about you"],
    ["owl", "Who's there?", "Hootenanny", "Night at the owlseum"], ["rabbit", "Down the hole", "What's up, doc?", "Hare apparent"],
    ["spook", "Ghost of a chance", "Who you gonna call?", "Boo-tiful friendship"], ["robot", "Beep boop", "I, Barista", "Domo arigato"],
    ["slime", "Gooey hello", "Slimer time", "Gelatinous regular"]]) {
    const who = visitorById[v].name;
    add(`v-${v}-1`, a, `Greet the ${who} on the bar`, "v-" + v, 1, 0);
    add(`v-${v}-10`, b, `Greet the ${who} 10 times: a first heart`, "v-" + v, 10, 1);
    add(`v-${v}-50`, c, `Greet the ${who} 50 times: five hearts`, "v-" + v, 50, 3);
}

const achById = {};
ach.forEach(a => achById[a.id] = a);
// everything the achievements count, from club.json (a) and the wardrobe (w: opened, count, earned, worn, shinies,
// accs). Club.qml and the phone (android/tools/cat-bridge.js) both build it here. owns: S.ownCounts plus maxDup;
// sets: the sets complete; best: the counter game's best (laptop only, 0 on the phone); slots, accessories: Skins.js's
function statsOf(a, w, owns, sets, best, slots, accessories) {
    const s = Object.assign({}, a.stats, owns);
    return Object.assign(s, {
        opened: w.opened, count: w.count, earned: w.earned, worn: w.worn.length,
        shinies: Object.keys(w.shinies).length, accs: w.accs.length,
        catLevel: levelOf(a.catXp, catNeed), level: levelOf(a.xp, need), best, sets, themes: a.themes.length,
        deskHours: Math.floor((a.stats.deskMin ?? 0) / 60), birthday: a.birthday ? 1 : 0, ach: a.told.length,
        letters: a.letters.length, furniture: a.furniture.length, stars: a.stars, kinds: Object.keys(a.regulars).length,
        second: a.second ? 1 : 0, named: a.catName ? 1 : 0, giftKinds: Object.keys(a.gifts).length
    }, ...visitors.map(v => ({ ["v-" + v.id]: a.regulars[v.id] ?? 0 })),
        ...slots.map(sl => ({ ["ac-" + sl.id]: accessories.every(x => x.slot !== sl.id || w.accs.includes(x.id)) ? 1 : 0 })));
}
const progress = (a, s) => Math.min(a.n, s[a.key] ?? 0);
const earned = (a, s) => (s[a.key] ?? 0) >= a.n;

// ---- barista quests: three a week from this pool, picked by the week's Monday so they hold all week.
// Progress is a stat's rise since the week began; each pays once, all three add a café tin.
// three hundred weekly quests: per stat, a line of names that nod at films, shows and games; the amount
// cycles through a range a normal week reaches, so every name pays the same 50 XP and 50 beans
const questKinds = [
    ["pets", "Pet the cat # times", 10, 10, 15, "Regular's cat|Purr Pressure|The Purrsuit of Happiness|Cat Me If You Can|The Good, the Bad and the Fluffy|Paws of Thrones|Whiskered Away|My Neighbour Furball|Fast & Furry-ous|Star Purrs|The Nap-ening|Strokes of Genius|Purrsona|Kitty Kart|Feline Fantasy|Animal Purrsing|Catsablanca|The Silence of the Purrs|Mittens Impossible|Breakfast at Whiskers'|Paws|Lion Around|Catpocalypse Now|The Furminator|The Meowtrix|The Clawfather|Pawrasite|Purrfect Dark|Super Pet Bros.|Lap of Duty"],
    ["opened", "Open # tin(s)", 3, 1, 10, "Rush hour|Tin Can Alley|Can't Stop the Tin|The Lidtle Mermaid|Unboxing Day|Lid Wars|The Tin Crowd|Crack the Lid|Loot Box Office|Pandora's Tin|Tinception|Lid Road|The Tin Commandments|Tin Story|Gacha Gotcha|Lootin' Tootin'|Unlid Potential|Tin Pan Alley|Raiders of the Lost Tin|Open Sesame"],
    ["count", "Find # skin(s) you didn't have", 2, 1, 8, "Fresh stock|New Arrivals|Gotta Brew 'Em All|The Fresh Prince of Bean-Air|Mint Condition|Collector's Edition|First Edition|New Kid on the Block|Fresh Off the Roast|Dex Completionist|Rookie Season|The Neverending Shelf|Shelf Help|Catalogue Fever|Brand New Bag"],
    ["visitors", "Greet # visitor(s) on the bar", 3, 1, 18, "Front of house|Guess Who's Coming to Brunch|Bird Watch|The Birds and the Beans|Close Encounters of the Bird Kind|Where Everybody Knows Your Beak|Squeak Peek|The Butterfly Affect|Moth to a Latte|Wingardium Visitosa|Night at the Café|Meet the Squeakers|Flock Star|Tweet Dreams|The Maître D' Strikes Back|Bird Is the Word|Cheese Louise|Social Butterfly|Open Door Policy|House Guests|The Fellowship of the Wing|Mouse of Cards|Free Bird|Fly Me to the Foam|Wing It"],
    ["deskMin", "Spend # hour(s) at the desk", 120, 60, 19, "Long shift|Desk Wars|Office Hours|Overtime Overlord|Clock Watchers|Groundhog Shift|The Daily Grind|Workaholic|Desk Souls|Keyboard Warrior|Hours of Our Lives|Twenty-Four Shots|Mad Mugs|Parks and Percolation|Chair Force|Shift Happens|Burning the Midnight Roast|Desk of Duty|Full Shift Alchemist|The Long Haul|Endless Shift|Grind Fidelity|The Sit-uation Room|Lord of the Desk|Brew Hard"],
    ["buys", "Buy # tin(s) with beans", 1, 1, 5, "Shopping run|Retail Therapy|Bean Counter|Shop Till You Drop|Till Bill|Window Shopper|The Wolf of Bean Street|Grand Total Auto"],
    ["worn", "Wear # skin(s) you haven't worn yet", 1, 1, 5, "Dress rehearsal|Catwalk|Project Purrway|Quick Change|Fashion Police|Costume Party|The Devil Wears Crema|Through the Wardrobe|Style Points|Glow Up"],
    ["earned", "Earn # beans", 100, 100, 10, "Tip jar|Spill the Beans|Show Me the Beans|Bean Machine|Beanstalker|Cool Beans|Full of Beans|Bean Dreams|Hill of Beans|Ocean's Beans|Money Talks|Beanflation|Has Bean|Bean Bag|The Bean Scene|Bean Royale|GoldenBean|Bean Quest|Dragon Bean Z|Counting House|Pay Day|The Treasure of the Sierra Mocha|Rich Roast|The Big Bean Theory|A Fistful of Beans"],
    ["shots", "Take # screenshot(s)", 1, 1, 10, "Say Cheese|Snapshot|Photo Finish|Rear Windows|Picture Purrfect|Pics or It Didn't Happen|Frame Job|Shutter Speed|The Big Picture|Paparazzi|Instant Classic|Darkroom Days|Screen Test|Camera Obscura|Lights, Camera, Latte"],
    ["tastes", "Pick # colour(s) off the screen", 1, 1, 8, "Pick a Colour|Palette Cleanser|Fifty Shades of Brew|Hue Are You?|Roy G. Biv|Splash of Colour|The Colour of Mocha|Dye Another Day|Over the Rainbow|Eyedropper|Shade Shifter|Chromatic Aberration"],
    ["breaks", "Lock the screen # time(s)", 2, 1, 11, "Lock and Load|Lock, Stock and Two Smoking Mugs|Gone in Sixty Sips|Take Five|Out to Lunch|Breather|The Great Escapade|Lockdown|Shut-Eye|Away From Keyboard|Back in Five|Pause Menu|The Break-fast Club|Intermission|Do Not Disturb"],
    ["hops", "Switch desks # times", 25, 25, 16, "Desk Hopper|Commuter|Workspace Warp|Teleporter|Portal Jumper|Warp Zone|Fast Travel|Hopscotch|Bunny Hop|Quantum Hop|Bigger on the Inside|Planes, Trains and Desktops|Around the Desks in 80 Days|Desk Odyssey|Hop Gun|Speed Hopper|Gotta Go Fast|Road Trip|The Hoppening|Fast Forward|21 Desk Street|Leap of Faith|Grasshopper|Bounce House|Tour de Desk|Desk Jockey|The Amazing Pace|Hyperdrive|Light Speed|Wormhole"],
    ["launches", "Launch # apps", 10, 10, 15, "Quick Draw|Launch Pad|Lift Off|Houston, We Have a Latte|Ready Player Brew|App-ocalypse|Rocket Brew|Mission Control|Blast Off|Barrel Roll|Space Program|To Infinity and Beyond|Ignition|Countdown|Zero Gravity|Apollo Brew|Launch Codes|Command Line Hero|Speed Dial|Hot Keys|App Happy|One Click Wonder|Open Season|Summoner|Spellbook|Power Up|Press Start|Insert Coin|Player One|Boot Camp"],
    ["fish", "Catch # fish", 1, 1, 10, "Gone Fishing|Finding Lunch|Something Fishy|The Old Cat and the Pond|A Fish Called Latte|We're Gonna Need a Bigger Bowl|Reel Life|Bigger Fish|Hook, Line and Sipper|Catch of the Day|Fishy Business|Moby Sip|Plenty of Fish|Valley Angler|Off the Hook"],
    ["trades", "Make # trade-in(s)", 1, 1, 6, "Trade Secrets|Swap Meet|Trading Faces|The Haggle|Deal With It|Done Deal|Bartertown|Fair Trade|Pawn Shop|Two for One|The Exchange|Wheeler Dealer"],
    ["toggles", "Switch on # set reward(s)", 1, 1, 3, "Flip the Switch|Light Switch Rave|On Air"],
    ["ach", "Earn # achievement(s)", 1, 1, 3, "Achievement Unlocked|Trophy Hunter|Platinum Run|Gold Star|Hall of Fame"],
    ["catXpGained", "Give the cat # XP", 100, 100, 3, "Training Montage|Nine Lives Club|Experience Purrs"],
    ["xpGained", "Earn # XP", 500, 500, 2, "Level Up|Grind Session"]
];
const quests = questKinds.reduce((all, [key, desc, n0, step, levels, names]) => all.concat(names.split("|").map((name, i) => {
    const n = n0 + step * (i % levels), shown = key === "deskMin" ? n / 60 : n;
    return { id: key + "-" + i, name, desc: desc.replace("#", fmt(shown)).replace(/\((\w+)\)/g, shown === 1 ? "" : "$1"), key, n, xp: 50, beans: 50 };
})), []);
function questsOf(monday) {
    let h = 0;
    for (const ch of monday)
        h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const left = quests.slice(), out = [];
    while (out.length < 3) {
        h = (h * 1103515245 + 12345) >>> 0;
        const q = left.splice((h >>> 16) % left.length, 1)[0]; // the low bits of an LCG repeat
        if (!out.some(o => o.key === q.key)) // three different stats
            out.push(q);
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
// Each writer's town is on the postcard with their letter (Postcard.qml): its sky (day, dusk, night) and what
// is drawn in it (hills, roofs, trees, water).
const writers = {
    pip: { name: "Pip", kind: "bird", town: "Chimney Hollow", sky: "day", land: "hills roofs" },
    crumb: { name: "Crumb", kind: "mouse", town: "Bookshelf End", sky: "dusk", land: "roofs" },
    flit: { name: "Flit", kind: "butterfly", town: "Breadmore", sky: "day", land: "hills roofs trees" },
    courier: { name: "The courier", kind: "envelope", town: "The Sorting Office", sky: "day", land: "roofs" },
    all: { name: "Pip, Crumb and Flit", kind: "", town: "The Rim", sky: "dusk", land: "hills roofs" },
    escargo: { name: "Escargo", kind: "snail", town: "Slowbridge", sky: "day", land: "hills water" },
    croaky: { name: "Croaky", kind: "frog", town: "Lilypad Ford", sky: "day", land: "water trees" },
    quill: { name: "Quill", kind: "hedgehog", town: "Hedgerow Halt", sky: "dusk", land: "hills trees" },
    speck: { name: "Speck", kind: "ladybird", town: "Sillside", sky: "day", land: "hills" },
    puddle: { name: "Puddle", kind: "duck", town: "Duckpond Green", sky: "day", land: "water roofs" },
    bumble: { name: "Bumble", kind: "bee", town: "Clover Heath", sky: "day", land: "hills trees" },
    nutmeg: { name: "Nutmeg", kind: "squirrel", town: "Acorn Oaks", sky: "dusk", land: "trees" },
    hoot: { name: "Professor Hoot", kind: "owl", town: "Owlbury", sky: "night", land: "hills roofs trees" },
    tardy: { name: "Tardy", kind: "rabbit", town: "Lateham", sky: "dusk", land: "hills roofs" },
    wisp: { name: "Wisp", kind: "spook", town: "Fogmoor", sky: "night", land: "hills water" },
    beep: { name: "Beep", kind: "robot", town: "Cubeworth", sky: "day", land: "roofs" },
    gloop: { name: "Gloop", kind: "slime", town: "Bogwater", sky: "dusk", land: "water trees" },
    everyone: { name: "Everyone on the rim", kind: "", town: "The Rim", sky: "day", land: "hills roofs trees" }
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
    ["all", "All of us at once, because the courier says one letter is cheaper. Thank you for keeping the counter open. We'll keep coming by."],
    ["courier", "New faces on the route. A snail, a frog and a robot have all asked for stamps. I've said yes to the first two. The robot is still being considered."],
    ["escargo", "I set off to visit you on Monday. It's Friday. I'm very nearly at the door. Keep the light on."],
    ["croaky", "Getting to your café takes four lanes of road and a river with logs on it. I've got it down to a system. Mostly."],
    ["quill", "Hello! I came by fast, so you might have missed me. I'm the round one. If you see a blur, wave."],
    ["speck", "I landed on your windowsill by mistake and stayed on purpose. Seven spots, in case anyone's counting. Someone always is."],
    ["puddle", "I am a duck. I want that on record before anyone says goose. I have taken nothing from the café. Yet."],
    ["bumble", "On paper I shouldn't be able to fly. Nobody has shown me the paper, so I carry on."],
    ["nutmeg", "I've been chasing one particular acorn for a very long time. It rolled under your counter. I'm not asking you to get it. I'm asking you to keep an eye on it."],
    ["hoot", "Professor Hoot here. I keep a small museum of things people drop, and your café has been very generous to the collection. I'm awake at night if you'd like a tour. Hoo."],
    ["tardy", "Sorry I'm late. I'm always late, it's a whole thing. I meant to write this last week."],
    ["wisp", "I'm the one who goes shy when the cat looks at me. If you see me with my hands over my face, I'm not hiding. I'm resting."],
    ["beep", "BEEP. Translation: hello. I tidy things into small cubes. I found a seedling in an old boot behind your café, and I'm keeping it safe."],
    ["gloop", "Most people who meet a slime hit it with a stick and walk on. You said hello. I'm still a bit wobbly about it."],
    ["pip", "The bird count on the roof is now three. We've agreed a roster for the awning. I have Tuesdays."],
    ["crumb", "There are a lot more of us now. I've started a guest list. The ghost isn't on it; it was here before me, apparently."],
    ["flit", "The bee says it's a professional and I'm an amateur. I've never been happier to be an amateur."],
    ["courier", "The snail handed me a letter on Monday and it arrived on Monday. I'd like that noted, since the snail keeps telling everyone it got there itself."],
    ["escargo", "I've been dreaming of going fast. Not fast like the hedgehog. Fast like a snail who's had a coffee. Is that something you could arrange?"],
    ["croaky", "Lost a life on the way here. Not mine, a sandwich's. It's fine. The duck ate it."],
    ["quill", "I found a gold ring under your doormat. Then another. I don't know why I collect them. I just feel I have to."],
    ["speck", "The cat sat next to me for a whole minute and didn't do anything. I think that was a hug."],
    ["puddle", "I may have taken a teaspoon. And a bell. And somebody's glasses. Ducks don't honk, but it's what I'd say if I could."],
    ["bumble", "The flowers by your window are a bit sad. I've had a word with them. Give it a week."],
    ["nutmeg", "The acorn moved. I don't know how. I was watching it the whole time and it moved."],
    ["hoot", "A visitor brought in a fossil this morning. It was a croissant. I've catalogued it anyway: croissant, late period."],
    ["tardy", "Oh dear, oh dear. I've got a watch now, so I'll never be late again. It's two days slow, but it's a start."],
    ["wisp", "The robot asked whether I'm real. I asked whether it was. We left it there."],
    ["beep", "Cube count: 412. Seedling count: 1. The seedling is doing well. I water it at 07:00, as instructed by myself."],
    ["gloop", "An adventurer came through and asked if I had any gold. I said no, but I had a nice café to recommend. He looked confused, but he went."],
    ["pip", "The loud bird has started bringing its friends. They're all loud. They can come if they use their indoor voices. They do not have indoor voices."],
    ["crumb", "The thimble has a draught, so I've stuffed it with a napkin from your counter. It says thank you on it. Feels right."],
    ["flit", "I rode the steam from your machine up to the ceiling. Don't tell anyone. It was the best morning of the season."],
    ["courier", "The owl would like it known that it is not a bird like the other birds. I asked what kind it is. It said the academic kind."],
    ["escargo", "Nearly halfway across the counter. The view from here is lovely. No rush."],
    ["croaky", "I sat on a lily pad and thought about your café for an hour. Then I ate a fly. A very full day."],
    ["quill", "Ran three laps of the block before breakfast. I don't know how to slow down. I've tried. I just end up going in a circle."],
    ["speck", "It rained, so I sheltered under a sugar packet. Crumb says it's his. We've agreed I can borrow it on wet days."],
    ["puddle", "Everyone keeps saying they saw a goose near the bins. It was me. I was being a duck near the bins."],
    ["bumble", "I've been dancing to tell the others where your café is. It's a complicated dance. Left, left, wiggle, steam."],
    ["nutmeg", "I put the acorn somewhere very safe. I've forgotten where. This happens more than I'd like."],
    ["hoot", "The museum now has a wing for lost buttons. Crumb tried to trade one back. I explained that acquisitions are final. Hoo."],
    ["tardy", "I came to the café on time today! It was closed. I'd got the day wrong. Still counts."],
    ["wisp", "I tried haunting the coffee machine, but it's louder than me, so now we just hum together."],
    ["beep", "BEEP BEEP. Translation: the duck took one of my cubes. I am not upset. I am recalibrating."],
    ["gloop", "I split in two by accident. We've both decided to visit. Please greet whichever of us is closer."],
    ["courier", "More letters this year than I can carry at once. I've started doing two trips. My wings have never looked better."],
    ["pip", "I taught the hiss to the frog. The frog does it better. I'm happy for the frog. Mostly."],
    ["crumb", "Dear cat. It's still me, the grey one. Thursdays are still a bad day, and I've now added Sundays. Thank you for your understanding."],
    ["flit", "The bee and I raced to the rim. I lost on purpose. Don't tell the bee."],
    ["escargo", "I made it to your counter! Then you moved the cup. That's fine. I'll start again."],
    ["croaky", "If you ever see a frog stuck between two cars with a puzzled face, that's my cousin. He's fine. He always gets there in the end."],
    ["quill", "I tried walking slowly for a day, like the snail. I got just as far, only later. I think that's progress."],
    ["speck", "The cat let me walk along its tail. It was a very long walk. I'll write a book about it."],
    ["puddle", "I returned the teaspoon. I kept the bell. A duck has to have something."],
    ["bumble", "There's honey in your cupboard that wasn't made by anyone I know. I'm not jealous. I'm interested."],
    ["nutmeg", "Found the acorn! It was in my cheek. It had been in my cheek all along."],
    ["hoot", "I've finished my lecture on the history of foam. Twenty minutes, no slides. The robot attended and took notes in cubes."],
    ["tardy", "I had tea with a hatter on the way here, which is why I'm late. He asked why a raven is like a writing desk. I never know what to say."],
    ["wisp", "I stopped being shy for a whole morning. Then the cat yawned at me and it all came back."],
    ["beep", "The seedling has grown a leaf. I have shown it to everyone. Everyone has said nice leaf. Correct response."],
    ["gloop", "Both of me are back together. It was nice to have company, but we kept finishing each other's wobbles."],
    ["courier", "A sealed letter came for the cat. It's from the mouse. I've decided I didn't see it. Please don't show the mouse this."],
    ["pip", "The roof has a nest on it now. Not mine. I'm the godbird. I take it very seriously."],
    ["crumb", "I'm turning the collection into a museum. The owl is furious. Competition, she says. I say there's room for two museums on this street."],
    ["flit", "Saw a leaf that looked just like me. Said hello anyway. It didn't answer, but I think it wanted to."],
    ["escargo", "A year of visiting. Total distance: the length of your counter, twice. I'm counting it as a marathon."],
    ["croaky", "The pond has started calling your café the far bank. As in: where's Croaky? Gone to the far bank. I like it."],
    ["quill", "I've decided to stop sometimes. I stopped by your cup this morning for nearly four seconds. Too long, but lovely."],
    ["speck", "Seven spots, still. I check every morning. You can't be too careful."],
    ["puddle", "I would like to apologise formally for the glasses. They were someone else's. I have no idea whose. They suit me, though."],
    ["bumble", "The sad flowers aren't sad any more. I won't take all the credit. Most of it."],
    ["hoot", "I've made you an honorary member of the museum. Your exhibit is the receipt from your first week. Hoo, hoo."],
    ["tardy", "I've decided being late is part of my charm. The watch agrees. It stopped yesterday, out of solidarity."],
    ["beep", "BEEP. Translation: the seedling is a small tree now. I've put it outside your door. It's yours. Please don't cube it."],
    ["gloop", "The adventurer came back. No stick this time. He brought a cup. I took him to your café, and now he's a regular too."],
    ["everyone", "From all of us on the rim, because the courier says one big letter is still cheaper than fifteen small ones: thank you for keeping the counter open. We'll keep coming by. Even the snail."]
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
// bar furniture, each one of CatMoves.js's props by its id. s: its scale on the bar; w, b: its half width and its
// depth below the centre, in prop units; m: a move the cat does while it is out
const furniture = [["yarn", "Yarn ball", 300, 3.6, 1.9, 1.9], ["box", "Sneaking box", 300, 1.6, 11, 3], ["lantern", "Lost princess's lantern", 500, 3.4, 2, 2.8],
    ["balloon", "Balloon", 600, 2.1, 1.8, 4.2], ["crown", "Crown", 1500, 3.8, 2.4, 1, "crowns itself"],
    ["mug", "Espresso cup", 250, 1.3, 8.6, 5.7, "pulls a shot"],
    ["cup", "Unbirthday cup", 200, 4, 2.9, 1.6, "sips tea"],
    ["croissant", "Croissant", 150, 4, 3.1, 0.9],
    ["macaron", "Macaron", 180, 4, 3.6, 1.5],
    ["apple", "Poisoned apple", 200, 3, 2, 2],
    ["candy", "Sugar racer's lollipop", 220, 4, 2.8, 1.3],
    ["mochi", "Mochi", 350, 4, 4.5, 1.4, "pounds mochi"],
    ["pumpkin", "Jack-o'-lantern", 600, 2.3, 6, 2.4, "boo"],
    ["cucumber", "Suspicious cucumber", 150, 4, 4.6, 1.4],
    ["cheese", "Moon cheese", 300, 4, 2.1, 1.4, "nibbles cheese"],
    ["bamboo", "Bamboo shoot", 450, 4, 3.6, 1.1, "munches bamboo"],
    ["yuzu", "Yuzu", 160, 3.3, 3.6, 1.6],
    ["gem", "Heart of the Sea", 3500, 3.8, 1.9, 1.9],
    ["coin", "Plumber's coin", 400, 3.9, 3.4, 1.8, "somersault"],
    ["gift", "Wrapped gift", 350, 2.7, 2.2, 2],
    ["egg", "Dragon egg", 2800, 3.3, 1.8, 2.1, "breathes fire"],
    ["envelope", "Owl-post letter", 300, 4, 2.4, 1.6],
    ["snowball", "Snowball", 250, 3.6, 3.8, 1.9, "snow flurry"],
    ["hat", "Spare Santa hat", 450, 2.8, 4.6, 2, "snow flurry"],
    ["wand", "Wand in its box", 1200, 1.5, 8.6, 1.6, "casts a spell"],
    ["spyglass", "Pirate's spyglass", 700, 4, 0.1, 1.1, "spyglass"],
    ["gear", "Station clock's gear", 500, 3.7, 1.9, 1.9],
    ["portal", "Portal ring", 3000, 4, 2.3, 1.7, "opens a portal"],
    ["rainbow", "Pot-less rainbow", 1800, 1.6, 8.3, 5.8, "rainbow sneeze"],
    ["star", "Star in a jar", 1500, 3.7, 2, 1.7, "wish star"],
    ["sun", "Bouncing desk lamp", 800, 3.2, 12, 2.2, "shines"],
    ["firefly", "Shiny firefly", 400, 4, 2.8, 1.4],
    ["feather", "Quill feather", 220, 3.5, 2.2, 2.1],
    ["flame", "Moving-castle fire", 2200, 3.5, 2, 2, "breathes fire"],
    ["snail", "Snail racer", 650, 3.7, 4.6, 1.2, "victory lap"],
    ["frog", "Frog prince", 700, 3.7, 3.4, 1.2, "blows a kiss"],
    ["hedgehog", "Speedy hedgehog", 900, 3.5, 3.6, 1.2, "spins on the spot"],
    ["ladybird", "Ladybird", 300, 4, 5.2, 1.2],
    ["duck", "Rubber duck", 250, 3.2, 3.2, 1.2, "blows bubbles"],
    ["bee", "Bumblebee bot", 1100, 3.5, 4.8, 1.2, "reboot"],
    ["squirrel", "Acorn chaser", 600, 2.9, 3.8, 1.2, "stuffs its cheeks"],
    ["owl", "Post owl", 1300, 3, 2.8, 1.2, "takes flight"],
    ["rabbit", "Late white rabbit", 1000, 2.5, 5, 1.2, "binky"],
    ["spook", "Friendly spook", 1400, 2.7, 2.4, 1.2, "boo"],
    ["robot", "Trash compactor bot", 2500, 2.4, 2.3, 1.2, "reboot"],
    ["slime", "Pet slime", 500, 3.2, 3, 1.2, "juggles beans"],
    ["bird", "Grumpy bird", 450, 3, 3.8, 2, "rears up"],
    ["fish", "Lost clownfish", 550, 4, 2.6, 1.6],
    ["mouse", "Toy mouse", 200, 4, 2.4, 0.8, "mouse dive"],
    ["bolt", "Lightning in a bottle", 2000, 2.2, 1.8, 3.1, "calls lightning"]
].map(([id, name, price, s, w, b, m]) => ({ id, name, price, s, w, b, m: m ?? "" }));
// the back room's shelf: the bar pieces out beside the cat, at most `spots` and `shelf` px of rim wide
const spots = 4, shelf = 120;
const wide = f => 2 * f.w * f.s + 3;
const shelfOf = ids => ids.map(id => furniture.find(f => f.id === id)).filter(f => f);
// can `id` join the pieces already out?
function fits(ids, id) {
    const f = furniture.find(x => x.id === id);
    return !!f && !ids.includes(id) && ids.length < spots
        && shelfOf(ids).reduce((n, g) => n + wide(g), wide(f)) <= shelf;
}
// put out every owned piece that fits, in buying order
function placeAll(ids, owned) {
    const out = ids.slice();
    let skipped = 0;
    for (const id of owned)
        if (!out.includes(id)) {
            if (fits(out, id))
                out.push(id);
            else
                skipped++;
        }
    return { ids: out, skipped };
}
// save version 2 keeps a shelf list where version 1 kept one `placed` piece
function migrate(o) {
    if (!(o.v >= 2)) {
        o.shelf = o.placed ? [o.placed] : (o.shelf ?? []);
        o.placed = "";
        o.v = 2;
    }
    return o;
}
