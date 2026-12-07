.pragma library

// The cat's gifts: 1,000 kinds, a colour and a thing. Up to DAILY a day, one waiting at a time; one left
// on the counter at midnight is gone. Each kind of thing brings one boost, and every gift taken adds `per` to
// it for good, up to its cap. Ten boosts, four things each (thing-major below).
const DAILY = 5;
const effects = {
    luck: { name: "Luck", icon: "auto_awesome", per: 1, cap: 25, unit: "%", sub: "Epic or better, likelier in every tin" },
    beans: { name: "Beans", icon: "savings", per: 1, cap: 10, unit: " beans", sub: "Each hour at the desk" },
    xp: { name: "XP", icon: "bolt", per: 1, cap: 25, unit: "%", sub: "On all the XP you earn" },
    tin: { name: "Quick tins", icon: "timer", per: 1, cap: 15, unit: " min", sub: "The café tin at the desk comes sooner" },
    dupe: { name: "Spare beans", icon: "content_copy", per: 1, cap: 10, unit: " beans", sub: "On top of each duplicate skin" },
    shiny: { name: "Shine", icon: "flare", per: 4, cap: 100, unit: "%", sub: "Shinies, likelier in every tin" },
    tips: { name: "Tips", icon: "volunteer_activism", per: 1, cap: 10, unit: " beans", sub: "On top of each visitor's tip" },
    quests: { name: "Quest pay", icon: "task_alt", per: 2, cap: 30, unit: " beans", sub: "On top of each quest done" },
    holiday: { name: "Holiday deal", icon: "celebration", per: 1, cap: 15, unit: " beans", sub: "Off each holiday tin" },
    weather: { name: "Weather eye", icon: "partly_cloudy_day", per: 1, cap: 15, unit: "%", sub: "More café tins drawn from the weather" }
};
const order = ["luck", "beans", "xp", "tin", "dupe", "shiny", "tips", "quests", "holiday", "weather"];
const colours = [["Rusty", "#b5562f"], ["Mossy", "#6f8a3c"], ["Dusky", "#7a6688"], ["Sandy", "#d1b27a"], ["Inky", "#2f3a56"],
    ["Rosy", "#d77f8f"], ["Minty", "#8fcfb2"], ["Honey", "#e0a83a"], ["Slate", "#6f7b86"], ["Cocoa", "#6b4a33"],
    ["Plum", "#7d3c62"], ["Teal", "#2f8a8a"], ["Butter", "#f0d77a"], ["Cherry", "#c23b3b"], ["Pearl", "#ece4d6"],
    ["Sage", "#9aae8a"], ["Lilac", "#b9a3d6"], ["Copper", "#c2763d"], ["Sky", "#83b6dc"], ["Olive", "#808a3a"],
    ["Ember", "#de6b2f"], ["Frost", "#cfe3ec"], ["Caramel", "#b97c42"], ["Midnight", "#232846"], ["Peachy", "#f0a985"]];
const things = ["feather", "leaf", "bottle cap", "button", "pebble", "acorn", "sock", "ribbon", "cork", "paper clip",
    "shell", "marble", "hair tie", "pine cone", "twig", "petal", "thimble", "key", "coin", "teaspoon",
    "bead", "bow", "scrap of yarn", "bit of string", "ticket stub", "sugar cube", "coffee bean", "receipt", "crayon", "eraser",
    "ring", "star sticker", "conker", "clover", "seed pod", "mitten", "bell", "toy mouse", "biscuit", "paper boat"];
// thing-major: the 25 colours of one thing share its one effect; ids keep their place in the list
const list = [];
things.forEach((t, ti) => colours.forEach(([c, hex]) => list.push({ id: "g" + list.length, name: c + " " + t, thing: t, c: hex, effect: order[ti % order.length] })));
// the four things behind each boost: { luck: ["feather", ...], ... }
const thingsOf = {};
order.forEach((k, i) => thingsOf[k] = things.filter((t, ti) => ti % order.length === i));
const byId = {};
list.forEach(g => byId[g.id] = g);

// the effects of the gifts taken ({ id: times }), each capped: { luck, beans, xp, tin, ... }
function boosts(taken) {
    const b = {};
    for (const k of order)
        b[k] = 0;
    for (const id in taken)
        if (byId[id])
            b[byId[id].effect] += taken[id] * effects[byId[id].effect].per;
    for (const k of order)
        b[k] = Math.min(effects[k].cap, b[k]);
    return b;
}
// a gift the cat brings: any of the thousand, the ones not found yet twice as likely
function pick(taken, rand) {
    const w = list.map(g => taken[g.id] ? 1 : 2);
    let x = rand() * w.reduce((a, n) => a + n, 0);
    for (let i = 0; i < list.length; i++)
        if ((x -= w[i]) < 0)
            return list[i].id;
    return list[list.length - 1].id;
}
