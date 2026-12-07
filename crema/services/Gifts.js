.pragma library

// The cat's gifts: 1,000 kinds, a colour and a thing. Up to DAILY a day, one waiting at a time; one left
// on the counter at midnight is gone. Each one taken adds one point to its thing's passive effect for good,
// up to that effect's cap: +1% luck on tins, +1 bean an hour at the desk, or +1% XP.
const DAILY = 5;
const effects = {
    luck: { name: "luck", cap: 25, unit: "% luck on Epic or better" },
    beans: { name: "beans", cap: 10, unit: " beans an hour at the desk" },
    xp: { name: "XP", cap: 25, unit: "% XP" }
};
const order = ["luck", "beans", "xp"];
const colours = [["Rusty", "#b5562f"], ["Mossy", "#6f8a3c"], ["Dusky", "#7a6688"], ["Sandy", "#d1b27a"], ["Inky", "#2f3a56"],
    ["Rosy", "#d77f8f"], ["Minty", "#8fcfb2"], ["Honey", "#e0a83a"], ["Slate", "#6f7b86"], ["Cocoa", "#6b4a33"],
    ["Plum", "#7d3c62"], ["Teal", "#2f8a8a"], ["Butter", "#f0d77a"], ["Cherry", "#c23b3b"], ["Pearl", "#ece4d6"],
    ["Sage", "#9aae8a"], ["Lilac", "#b9a3d6"], ["Copper", "#c2763d"], ["Sky", "#83b6dc"], ["Olive", "#808a3a"],
    ["Ember", "#de6b2f"], ["Frost", "#cfe3ec"], ["Caramel", "#b97c42"], ["Midnight", "#232846"], ["Peachy", "#f0a985"]];
const things = ["feather", "leaf", "bottle cap", "button", "pebble", "acorn", "sock", "ribbon", "cork", "paper clip",
    "shell", "marble", "hair tie", "pine cone", "twig", "petal", "thimble", "key", "coin", "teaspoon",
    "bead", "bow", "scrap of yarn", "bit of string", "ticket stub", "sugar cube", "coffee bean", "receipt", "crayon", "eraser",
    "ring", "star sticker", "conker", "clover", "seed pod", "mitten", "bell", "toy mouse", "biscuit", "paper boat"];
// thing-major: the 25 colours of one thing share its effect
const list = [];
things.forEach((t, ti) => colours.forEach(([c, hex], ci) => list.push({ id: "g" + list.length, name: c + " " + t, c: hex, effect: order[ti % 3] })));
const byId = {};
list.forEach(g => byId[g.id] = g);

// the effects of the gifts taken ({ id: times }), each capped: { luck, beans, xp }
function boosts(taken) {
    const b = { luck: 0, beans: 0, xp: 0 };
    for (const id in taken)
        if (byId[id])
            b[byId[id].effect] += taken[id];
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
