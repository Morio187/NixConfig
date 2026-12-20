.pragma library

// Café themes, bought with beans in the café club: the whole shell in other colours, by day and by night.
// A key a theme leaves out keeps the house colour; the glass is its surface, see-through. Apps keep coffee.
function glassOf(p, dark, solid) {
    const s = p.surface;
    return s ? Object.assign({ glass: "#" + (solid ? "f4" : dark ? "b8" : "c8") + s.slice(1), glassStrong: "#" + (solid ? "fb" : dark ? "e6" : "eb") + s.slice(1) }, p) : p;
}
const list = [
    { id: "matcha", name: "Matcha bar", price: 800, about: "Whisked green, bamboo and milk.",
      latte: { surface: "#e9eedc", raised: "#dbe3c8", sunken: "#c9d4b0", ink: "#26321a", inkSoft: "#46563a", inkFaint: "#4e5e3e",
               accent: "#4e6a2a", accentInk: "#f2f6e8", accentSoft: "#bccb98", liquid: "#6f8f3a", foam: "#f2f6e4", sage: "#3c5a1c" },
      espresso: { surface: "#151a10", raised: "#232b1b", sunken: "#0e120a", ink: "#e2ead0", inkSoft: "#c2cfa8", inkFaint: "#8e9c74",
               accent: "#b4cc7c", accentInk: "#18200e", accentSoft: "#3e4e22", liquid: "#53702a", foam: "#d8e6b0" } },
    { id: "earlgrey", name: "Earl Grey", price: 1100, about: "Bergamot blue, porcelain and slate.",
      latte: { surface: "#e8ebef", raised: "#d8dde4", sunken: "#c4ccd6", ink: "#1e2732", inkSoft: "#3e4a58", inkFaint: "#4a5664",
               accent: "#3a5a7e", accentInk: "#eef2f6", accentSoft: "#b2c2d6", liquid: "#5c7a9a", foam: "#f2f4f7" },
      espresso: { surface: "#11151b", raised: "#1e242d", sunken: "#0b0e12", ink: "#dde4ec", inkSoft: "#b6c2d0", inkFaint: "#83909e",
               accent: "#9bbbe0", accentInk: "#0f1a28", accentSoft: "#2c3e56", liquid: "#3e5a7a", foam: "#c8d8ea" } },
    { id: "strawberry", name: "Strawberry milk", price: 1400, about: "Pink milk, cream and a cherry on top.",
      latte: { surface: "#f6e6e6", raised: "#eed4d6", sunken: "#e2bec2", ink: "#3a1c22", inkSoft: "#5e3a42", inkFaint: "#6a464e",
               accent: "#a83a52", accentInk: "#fbeff1", accentSoft: "#e6b0bc", liquid: "#d27a8c", foam: "#fbf1f1" },
      espresso: { surface: "#1c1013", raised: "#2e1b20", sunken: "#13090c", ink: "#f0dde0", inkSoft: "#d6b6bc", inkFaint: "#a07e86",
               accent: "#f09aae", accentInk: "#2a0e16", accentSoft: "#5a2434", liquid: "#8a3c50", foam: "#f4ccd4" } },
    { id: "lavender", name: "Lavender latte", price: 1800, about: "Lavender syrup, oat milk, dusk.",
      latte: { surface: "#ece8f2", raised: "#ddd6e8", sunken: "#cbc1dc", ink: "#2a2238", inkSoft: "#4a4060", inkFaint: "#564c6c",
               accent: "#5e4590", accentInk: "#f3f0f8", accentSoft: "#c4b4e0", liquid: "#8a70b8", foam: "#f5f2f9" },
      espresso: { surface: "#15121c", raised: "#241f30", sunken: "#0e0c13", ink: "#e6e0f0", inkSoft: "#c4bad8", inkFaint: "#8e84a6",
               accent: "#c0a8f0", accentInk: "#1a1230", accentSoft: "#3c2e5e", liquid: "#5a4486", foam: "#dcd0f4" } },
    { id: "diner", name: "Midnight diner", price: 2400, about: "Navy booths, chrome and a red neon sign.",
      latte: { surface: "#e6ebf0", raised: "#d2dbe4", sunken: "#bccad8", ink: "#141e2c", inkSoft: "#34445a", inkFaint: "#425066",
               accent: "#b8282e", accentInk: "#f8eeee", accentSoft: "#e4b0b2", liquid: "#2a4a6e", foam: "#f0f4f8", cherry: "#b8282e" },
      espresso: { surface: "#0c1220", raised: "#172036", sunken: "#070b14", ink: "#e0e8f4", inkSoft: "#b4c2d8", inkFaint: "#7c8ca6",
               accent: "#ff5a64", accentInk: "#2a0608", accentSoft: "#5a1c24", liquid: "#22406a", foam: "#c8dcf4", cherry: "#ff7a80" } },
    { id: "gold", name: "Black & gold", price: 3000, about: "Lacquer, brass and gold leaf. The good china.",
      latte: { surface: "#f2ecdc", raised: "#e6dcc2", sunken: "#d4c6a2", ink: "#1a160c", inkSoft: "#3c3420", inkFaint: "#5a4e32",
               accent: "#7a5c08", accentInk: "#fbf6e6", accentSoft: "#dcc68a", liquid: "#b08a2a", foam: "#faf4e2", brass: "#c8b07a30" },
      espresso: { surface: "#0e0d0a", raised: "#1c1a14", sunken: "#070604", ink: "#efe6cc", inkSoft: "#d0c296", inkFaint: "#9a8c64",
               accent: "#e6c25a", accentInk: "#1c1404", accentSoft: "#4e3e12", liquid: "#8a6a1a", foam: "#f0dc9a", brass: "#80e6c25a" } }
];

// ---- the rest are worked out from a hue: an accent hue and chroma (OKLCH) and the paper's own hue, so each
// keeps the house's lightness steps and contrast. Some swap the shell's icons (icons: { glyph: glyph }), change
// how it moves (motion: "snappy", "floaty" or "bouncy", all inside the 280 ms ceiling) and teach the cat a move
// (idle, a CatMoves.js extra) ----
function hexOf(L, C, h) {
    for (let c = C; ; c *= 0.92) { // chroma down until it fits in sRGB
        const a = c * Math.cos(h * Math.PI / 180), b = c * Math.sin(h * Math.PI / 180);
        const l_ = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3), m_ = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3), s_ = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
        const lin = [4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_, -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_, -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_];
        if (c > 0.002 && lin.some(v => v < -0.0005 || v > 1.0005))
            continue;
        return "#" + lin.map(v => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055))).toString(16).padStart(2, "0")).join("");
    }
}
// h, c: the accent; ph: the paper's hue (the accent's if left out)
function brew(h, c, ph) {
    const p = ph ?? h;
    return {
        latte: { surface: hexOf(0.95, 0.018, p), raised: hexOf(0.905, 0.028, p), sunken: hexOf(0.855, 0.036, p), ink: hexOf(0.26, 0.04, p), inkSoft: hexOf(0.39, 0.04, p), inkFaint: hexOf(0.46, 0.035, p),
                 accent: hexOf(0.47, c, h), accentInk: hexOf(0.975, 0.01, h), accentSoft: hexOf(0.83, c * 0.45, h), liquid: hexOf(0.6, c * 0.9, h), foam: hexOf(0.975, 0.015, p) },
        espresso: { surface: hexOf(0.17, 0.02, p), raised: hexOf(0.235, 0.026, p), sunken: hexOf(0.13, 0.016, p), ink: hexOf(0.92, 0.02, p), inkSoft: hexOf(0.82, 0.03, p), inkFaint: hexOf(0.64, 0.03, p),
                 accent: hexOf(0.79, c, h), accentInk: hexOf(0.2, 0.03, h), accentSoft: hexOf(0.36, c * 0.6, h), liquid: hexOf(0.46, c * 0.8, h), foam: hexOf(0.88, c * 0.4, h) }
    };
}
// icon sets a theme can swap in, all Material Symbols Rounded names
const iconSets = {
    space: { coffee: "rocket_launch", star: "auto_awesome", music_note: "satellite_alt", search: "travel_explore", notifications: "radar", settings: "public", apps: "grid_view" },
    spooky: { coffee: "skull", star: "dark_mode", notifications: "crisis_alert", lock: "lock_person", pets: "cruelty_free", music_note: "graphic_eq", search: "visibility" },
    pirate: { coffee: "sailing", search: "explore", lock: "anchor", star: "diamond", mail: "drafts", settings: "sailing" },
    arcade: { coffee: "videogame_asset", star: "stars", music_note: "piano", settings: "tune", apps: "grid_view", search: "joystick" },
    magic: { star: "auto_awesome", settings: "magic_button", search: "visibility", lock: "key", mail: "history_edu", coffee: "emoji_food_beverage" },
    nature: { coffee: "eco", star: "local_florist", music_note: "nature", settings: "yard", search: "forest", apps: "potted_plant" },
    ocean: { coffee: "sailing", star: "water", music_note: "waves", settings: "anchor", search: "scuba_diving" },
    cyber: { coffee: "memory", star: "bolt", settings: "developer_board", search: "radar", lock: "fingerprint", apps: "hub", music_note: "graphic_eq" },
    winter: { coffee: "emoji_food_beverage", star: "ac_unit", music_note: "snowing", settings: "severe_cold", search: "snowboarding" }
};
// [id, name, price, about, accent hue, chroma, paper hue, extras]
const brewed = [
    ["spice", "Spice harvest", 1600, "Sand, two suns and eyes blue on blue.", 60, 0.14, 70, { motion: "floaty" }],
    ["hyperspace", "Hyperspace", 2600, "Star fields and the hum of a laser sword.", 250, 0.14, null, { icons: "space", motion: "snappy", idle: "wish star" }],
    ["upsidedown", "The other side", 2200, "Flickering fairy lights and a red sky.", 22, 0.17, 10, { icons: "spooky", idle: "boo" }],
    ["greenrain", "Green rain", 2400, "Falling code. Red pill or blue?", 145, 0.17, 150, { icons: "cyber", motion: "snappy", idle: "glitches out" }],
    ["breakfast", "Second breakfast", 1200, "Round doors, moss and pipe smoke.", 120, 0.09, 85, { icons: "nature" }],
    ["bathhouse", "Spirit bathhouse", 1800, "Lacquer red, steam and soot sprites.", 25, 0.15, 50, { idle: "hot spring" }],
    ["forestspirit", "Forest spirit", 1500, "Rain on a big leaf at the bus stop.", 140, 0.1, 120, { icons: "nature", motion: "floaty", idle: "leaf fall" }],
    ["greathall", "Great hall", 2000, "Floating candles and house banners.", 25, 0.13, 70, { icons: "magic", idle: "casts a spell" }],
    ["potions", "Dungeon potions", 1700, "Silver, serpent green and a cauldron.", 165, 0.1, 180, { icons: "magic", idle: "blows bubbles" }],
    ["mushroomkingdom", "Mushroom kingdom", 1900, "Red caps, green pipes, coin blocks.", 28, 0.18, 95, { icons: "arcade", motion: "bouncy", idle: "somersault" }],
    ["wilds", "Hero of the wilds", 2100, "A green tunic and a golden triangle.", 135, 0.13, 90, { idle: "charges" }],
    ["blocks", "Block by block", 1300, "Dirt, grass and a creeper's hiss.", 135, 0.14, 75, { icons: "arcade", motion: "snappy", idle: "juggles a pebble" }],
    ["pocket", "Pocket monsters", 1800, "Electric yellow and a red-and-white ball.", 95, 0.16, 25, { icons: "arcade", motion: "bouncy", idle: "calls lightning" }],
    ["testchamber", "Test chamber", 2300, "White panels, an orange door and a blue one.", 55, 0.17, 240, { icons: "cyber", idle: "opens a portal" }],
    ["lightcycle", "Light cycle", 2500, "Neon on black, the grid.", 210, 0.14, 230, { icons: "cyber", motion: "snappy", idle: "spins on the spot" }],
    ["neonrain", "Neon rain", 2200, "Off-world ads in the drizzle.", 340, 0.18, 280, { icons: "cyber", idle: "scans" }],
    ["dreamhouse", "Dream house", 1600, "Everything pink, all the time.", 350, 0.17, null, { motion: "bouncy", idle: "blows a kiss" }],
    ["woe", "Woe", 1400, "Black dress, white collar, no smiling.", 290, 0.02, 290, { icons: "spooky", idle: "sulks" }],
    ["ghosttour", "Ghost tour", 1500, "Dusty purple halls and a ballroom of ghosts.", 305, 0.12, null, { icons: "spooky", motion: "floaty", idle: "fades through the bar" }],
    ["cursedrum", "Cursed rum", 2000, "Tar, rum and a cursed medallion.", 75, 0.12, 55, { icons: "pirate", idle: "spyglass" }],
    ["reef", "Reef swim", 1700, "Coral, clownfish and a turtle current.", 45, 0.15, 210, { icons: "ocean", motion: "floaty", idle: "blows bubbles" }],
    ["wayfinder", "Wayfinder", 1700, "An ocean that picks you, sails at dawn.", 200, 0.12, 80, { icons: "ocean", idle: "waves its tail" }],
    ["letitsnow", "Let it snow", 1600, "Ice palaces and a snowman who likes hugs.", 225, 0.1, null, { icons: "winter", motion: "floaty", idle: "snow flurry" }],
    ["darkside", "Dark side roast", 2800, "Black helmets, red blades, heavy breathing.", 25, 0.19, 0, { icons: "space", idle: "charges" }],
    ["frontier", "Final frontier", 2200, "Command gold, science blue. Engage.", 85, 0.13, 250, { icons: "space", motion: "snappy", idle: "victory lap" }],
    ["towelday", "Towel day", 1420, "Don't panic, and bring a towel.", 105, 0.12, null, { icons: "space", idle: "floats off" }],
    ["policebox", "Police box blue", 2000, "Bigger on the inside.", 258, 0.13, null, { icons: "space", idle: "fades through the bar" }],
    ["donutyellow", "Donut town", 1300, "Yellow skin, pink donuts, blue sky.", 350, 0.14, 100, { motion: "bouncy", idle: "sneaks a sip" }],
    ["orangecouch", "Orange couch", 1200, "Six friends and coffee that never ends.", 50, 0.13, 60, { idle: "pulls a shot" }],
    ["papercompany", "Paper company", 900, "Beige walls, a stapler in jelly.", 85, 0.06, 85, { motion: "snappy", idle: "turns its back" }],
    ["cherrypie", "Damn fine coffee", 1900, "Red curtains, cherry pie and owls.", 15, 0.16, 40, { idle: "sips tea" }],
    ["fluxtime", "Eighty-eight", 2400, "Steel doors and flaming tyre tracks.", 40, 0.16, 250, { motion: "snappy", idle: "calls lightning" }],
    ["slimer", "Who you gonna call", 1800, "Slime green and a proton stream.", 130, 0.17, 100, { icons: "spooky", idle: "boo" }],
    ["islandpark", "Island park", 2100, "Ferns, amber and a jeep in the rain.", 115, 0.12, 80, { icons: "nature", idle: "roar" }],
    ["pride", "Pride rock", 1900, "A savanna sunset and the circle of life.", 55, 0.15, 65, { icons: "nature", idle: "roar" }],
    ["spaceranger", "Space ranger", 2000, "Purple, green and on past infinity.", 300, 0.15, 140, { icons: "space", motion: "bouncy", idle: "takes flight" }],
    ["balloonhouse", "Balloon house", 1800, "A thousand balloons and a grape soda badge.", 230, 0.12, 80, { motion: "floaty", idle: "floats off" }],
    ["trashplanet", "Trash planet", 1600, "Rust, dust and one green sprout.", 65, 0.12, 60, { icons: "cyber", idle: "reboot" }],
    ["littlechef", "Little chef", 1700, "Copper pans and Paris at night.", 40, 0.12, 265, { idle: "washes a snack" }],
    ["fallingblocks", "Falling blocks", 1500, "Seven shapes and a folk tune on loop.", 280, 0.16, 265, { icons: "arcade", motion: "snappy", idle: "spins on the spot" }],
    ["powerpellet", "Power pellet", 1500, "Maze blue, ghost pink, wakka wakka.", 95, 0.17, 270, { icons: "arcade", motion: "snappy", idle: "stuffs its cheeks" }],
    ["blueblur", "Gotta go roast", 2100, "A blue blur and golden rings.", 255, 0.17, null, { icons: "arcade", motion: "snappy", idle: "victory lap" }],
    ["islandlife", "Island life", 1400, "Bells, fossils and a raccoon landlord.", 150, 0.1, 110, { icons: "nature", motion: "floaty", idle: "waves its tail" }],
    ["valleyfarm", "Valley farm", 1300, "Parsnips, a letter from grandpa, the town hall.", 95, 0.11, 75, { icons: "nature", idle: "kneads" }],
    // not for sale: the café counter's renown milestone at 50 (Club.qml grants it)
    ["renowned", "Renowned", 0, "Brass, cream and gold leaf on the window.", 80, 0.13, 75, { idle: "pulls a shot", renown: 50 }]
];
for (const [id, name, price, about, h, c, ph, x] of brewed)
    list.push(Object.assign({ id, name, price, about, icons: iconSets[x.icons] ?? null, motion: x.motion ?? "", idle: x.idle ?? "", renown: x.renown ?? 0 }, brew(h, c, ph)));
// ---- worlds: what a theme changes beyond colour. A key a world leaves out keeps the house look. ----
// round: corners, times the house radius (0 = square). border: panel edge in px; bevel: a lit top-left and a
// shaded bottom-right edge instead of the brass hairline. solid: panels are opaque, not glass.
// display/ui: font families (nixpkgs, open licence); caps: headings in capitals; track: their letter spacing.
// sizes: the type scale, for faces drawn on a pixel grid. texture: a still tile on every panel
// (theme/textures/<id>-latte.svg, -espresso.svg). glyphs: icon set (theme/glyphs/<id>.js); pixel: app icons and
// glyphs the set lacks are drawn on this many cells. tint: app icons in one colour ("phosphor").
// cursor: cursor set, installed as crema-<cursor>-latte / -espresso. steps: motion moves in this many hard steps.
// signature: the theme's own moment ("lineclear", "rain"). pieces: extra colours a world draws with.
// edge: how a ticket ends ("zig" torn teeth, "crenel" square teeth, "tractor" a straight cut with feed holes).
// shadow: "soft" (blurred, the house) or "hard" (a flat offset block). press: "dip" (shrinks) or "drop" (sinks 2 px).
const house = { round: 1, border: 1, bevel: false, solid: false, display: "Besley", ui: "Literata", caps: false, track: 0,
    sizes: null, texture: "", glyphs: "", pixel: 0, tint: "", cursor: "", steps: 0, signature: "", pieces: [],
    edge: "zig", shadow: "soft", press: "dip" };
const worlds = {
    // the well: square blocks with a lit edge, a playfield grid, motion that drops a row at a time
    fallingblocks: { round: 0, border: 3, bevel: true, solid: true, display: "Departure Mono", ui: "Departure Mono", caps: true, track: 1,
        sizes: { small: 11, body: 11, label: 11, title: 16, large: 22, huge: 44, clock: 110 },
        texture: "well", glyphs: "blocks", pixel: 12, cursor: "blocks", steps: 4, signature: "lineclear", edge: "crenel", shadow: "hard", press: "drop",
        pieces: ["#3cc6d8", "#f2c230", "#9b5de5", "#4cc26b", "#e5484d", "#3d6be0", "#f08a2c"] },
    // a phosphor terminal by night, green-bar printout paper by day; the active thing in inverse video
    greenrain: { round: 0, border: 1, solid: true, display: "VT323", ui: "VT323",
        sizes: { small: 16, body: 18, label: 19, title: 24, large: 32, huge: 56, clock: 150 },
        texture: "scan", glyphs: "rain", pixel: 20, tint: "phosphor", cursor: "rain", signature: "rain", edge: "tractor" }
};
function worldOf(id) {
    return Object.assign({}, house, worlds[id] ?? {});
}
// A staircase easing for BezierSpline: n flat steps, each rising almost at once.
function steps(n) {
    const out = [];
    for (let k = 1; k <= n; k++) {
        const x0 = (k - 1) / n, x1 = k / n, y = k / n, e = 0.004;
        out.push(x0 + e / 3, y, x0 + e * 2 / 3, y, x0 + e, y, x1 - 0.01, y, x1 - 0.005, y, x1, y);
    }
    return out;
}
// the two flagships carry their own palettes, not a hue brew
const own = {
    fallingblocks: {
        latte: { surface: "#eceaf4", raised: "#dedbea", sunken: "#cfcbe0", ink: "#1d1838", inkSoft: "#3d3760", inkFaint: "#4f4873",
                 accent: "#5a2fc2", accentInk: "#f4f0ff", accentSoft: "#c7b8f0", liquid: "#7a55e0", foam: "#f6f3ff",
                 brass: "#2e1d1838", cherry: "#b3261e", sage: "#2f6b1f" },
        espresso: { surface: "#15122b", raised: "#221d40", sunken: "#0d0b1c", ink: "#ecebff", inkSoft: "#c4c1e6", inkFaint: "#9590c0",
                 accent: "#b48cff", accentInk: "#1a1233", accentSoft: "#3b2d6b", liquid: "#6b4fd0", foam: "#d9ccff",
                 brass: "#2eecebff", cherry: "#ff7b72", sage: "#8fe07a" } },
    greenrain: {
        latte: { surface: "#f3f6ec", raised: "#e2eedb", sunken: "#d2e3ca", ink: "#18251c", inkSoft: "#33473a", inkFaint: "#45594b",
                 accent: "#1d6b34", accentInk: "#f2f8ee", accentSoft: "#b9d9bf", liquid: "#3d8a52", foam: "#f6faf2",
                 brass: "#661d6b34", cherry: "#a3261d", sage: "#1d6b34" },
        espresso: { surface: "#040b06", raised: "#0a1a0f", sunken: "#020503", ink: "#a6ffb6", inkSoft: "#6fe08a", inkFaint: "#4cb065",
                 accent: "#5cff84", accentInk: "#031006", accentSoft: "#0f3a1b", liquid: "#2fae55", foam: "#c8ffd3",
                 brass: "#665cff84", cherry: "#ff8a7a", sage: "#5cff84" } }
};
list.forEach(t => Object.assign(t, own[t.id] ?? {}));
list.forEach(t => Object.assign(t, { latte: glassOf(t.latte, false, worlds[t.id]?.solid), espresso: glassOf(t.espresso, true, worlds[t.id]?.solid) }));
const byId = {};
list.forEach(t => byId[t.id] = t);
