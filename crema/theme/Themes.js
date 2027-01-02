.pragma library

// Café themes, bought with beans in the café club: the whole shell in other colours, by day and by night.
// A key a theme leaves out keeps the house colour; the glass is its surface, see-through. Apps keep coffee.
function glassOf(p, dark, solid) {
    const s = p.surface;
    return s ? Object.assign({ glass: "#" + (solid ? "f4" : dark ? "b8" : "c8") + s.slice(1), glassStrong: "#" + (solid ? "fb" : dark ? "e6" : "eb") + s.slice(1) }, p) : p;
}
const list = [
    { id: "matcha", name: "Matcha bar", price: 800, about: "Whisked green, bamboo and milk.", aboutDe: "Grün aufgeschlagen, Bambus und Milch.",
      latte: { surface: "#e9eedc", raised: "#dbe3c8", sunken: "#c9d4b0", ink: "#26321a", inkSoft: "#46563a", inkFaint: "#4e5e3e",
               accent: "#4e6a2a", accentInk: "#f2f6e8", accentSoft: "#bccb98", liquid: "#6f8f3a", foam: "#f2f6e4", sage: "#3c5a1c" },
      espresso: { surface: "#151a10", raised: "#232b1b", sunken: "#0e120a", ink: "#e2ead0", inkSoft: "#c2cfa8", inkFaint: "#8e9c74",
               accent: "#b4cc7c", accentInk: "#18200e", accentSoft: "#3e4e22", liquid: "#53702a", foam: "#d8e6b0" } },
    { id: "earlgrey", name: "Earl Grey", price: 1100, about: "Bergamot blue, porcelain and slate.", aboutDe: "Bergamottblau, Porzellan und Schiefer.",
      latte: { surface: "#e8ebef", raised: "#d8dde4", sunken: "#c4ccd6", ink: "#1e2732", inkSoft: "#3e4a58", inkFaint: "#4a5664",
               accent: "#3a5a7e", accentInk: "#eef2f6", accentSoft: "#b2c2d6", liquid: "#5c7a9a", foam: "#f2f4f7" },
      espresso: { surface: "#11151b", raised: "#1e242d", sunken: "#0b0e12", ink: "#dde4ec", inkSoft: "#b6c2d0", inkFaint: "#83909e",
               accent: "#9bbbe0", accentInk: "#0f1a28", accentSoft: "#2c3e56", liquid: "#3e5a7a", foam: "#c8d8ea" } },
    { id: "strawberry", name: "Strawberry milk", price: 1400, about: "Pink milk, cream and a cherry on top.", aboutDe: "Rosa Milch, Sahne und eine Kirsche obendrauf.",
      latte: { surface: "#f6e6e6", raised: "#eed4d6", sunken: "#e2bec2", ink: "#3a1c22", inkSoft: "#5e3a42", inkFaint: "#6a464e",
               accent: "#a83a52", accentInk: "#fbeff1", accentSoft: "#e6b0bc", liquid: "#d27a8c", foam: "#fbf1f1" },
      espresso: { surface: "#1c1013", raised: "#2e1b20", sunken: "#13090c", ink: "#f0dde0", inkSoft: "#d6b6bc", inkFaint: "#a07e86",
               accent: "#f09aae", accentInk: "#2a0e16", accentSoft: "#5a2434", liquid: "#8a3c50", foam: "#f4ccd4" } },
    { id: "lavender", name: "Lavender latte", price: 1800, about: "Lavender syrup, oat milk, dusk.", aboutDe: "Lavendelsirup, Hafermilch, Dämmerung.",
      latte: { surface: "#ece8f2", raised: "#ddd6e8", sunken: "#cbc1dc", ink: "#2a2238", inkSoft: "#4a4060", inkFaint: "#564c6c",
               accent: "#5e4590", accentInk: "#f3f0f8", accentSoft: "#c4b4e0", liquid: "#8a70b8", foam: "#f5f2f9" },
      espresso: { surface: "#15121c", raised: "#241f30", sunken: "#0e0c13", ink: "#e6e0f0", inkSoft: "#c4bad8", inkFaint: "#8e84a6",
               accent: "#c0a8f0", accentInk: "#1a1230", accentSoft: "#3c2e5e", liquid: "#5a4486", foam: "#dcd0f4" } },
    { id: "diner", name: "Midnight diner", price: 2400, about: "Navy booths, chrome and a red neon sign.", aboutDe: "Marineblaue Nischen, Chrom und ein rotes Neonschild.",
      latte: { surface: "#e6ebf0", raised: "#d2dbe4", sunken: "#bccad8", ink: "#141e2c", inkSoft: "#34445a", inkFaint: "#425066",
               accent: "#b8282e", accentInk: "#f8eeee", accentSoft: "#e4b0b2", liquid: "#2a4a6e", foam: "#f0f4f8", cherry: "#b8282e" },
      espresso: { surface: "#0c1220", raised: "#172036", sunken: "#070b14", ink: "#e0e8f4", inkSoft: "#b4c2d8", inkFaint: "#7c8ca6",
               accent: "#ff5a64", accentInk: "#2a0608", accentSoft: "#5a1c24", liquid: "#22406a", foam: "#c8dcf4", cherry: "#ff7a80" } },
    { id: "gold", name: "Black & gold", price: 3000, about: "Lacquer, brass and gold leaf. The good china.", aboutDe: "Lack, Messing und Blattgold. Das gute Porzellan.",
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
    // nature without its settings and search: a house-family look keeps the house's gear and magnifier
    hill: { coffee: "eco", star: "local_florist", music_note: "nature", apps: "potted_plant" },
    ocean: { coffee: "sailing", star: "water", music_note: "waves", settings: "anchor", search: "scuba_diving" },
    cyber: { coffee: "memory", star: "bolt", settings: "developer_board", search: "radar", lock: "fingerprint", apps: "hub", music_note: "graphic_eq" },
    winter: { coffee: "emoji_food_beverage", star: "ac_unit", music_note: "snowing", settings: "severe_cold", search: "snowboarding" }
};
// [id, name, price, about, its German (aboutDe, for the phone), accent hue, chroma, paper hue, extras]
const brewed = [
    ["spice", "Spice harvest", 1600, "Sand, two suns and eyes blue on blue.", "Sand, zwei Sonnen und Augen blau in blau.", 60, 0.14, 70, { motion: "floaty" }],
    ["hyperspace", "Hyperspace", 2600, "Star fields and the hum of a laser sword.", "Sternenfelder und das Summen eines Laserschwerts.", 250, 0.14, null, { icons: "space", motion: "snappy", idle: "wish star" }],
    ["upsidedown", "The other side", 2200, "Flickering fairy lights and a red sky.", "Flackernde Lichterketten und ein roter Himmel.", 22, 0.17, 10, { icons: "spooky", idle: "boo" }],
    ["greenrain", "Green rain", 2400, "Falling code. Red pill or blue?", "Fallender Code. Rote Pille oder blaue?", 145, 0.17, 150, { icons: "cyber", motion: "snappy", idle: "glitches out" }],
    ["breakfast", "Second breakfast", 1200, "Round doors, moss and pipe smoke.", "Runde Türen, Moos und Pfeifenrauch.", 120, 0.09, 85, { icons: "hill" }],
    ["bathhouse", "Spirit bathhouse", 1800, "Lacquer red, steam and soot sprites.", "Lackrot, Dampf und Rußmännchen.", 25, 0.15, 50, { idle: "hot spring" }],
    ["forestspirit", "Forest spirit", 1500, "Rain on a big leaf at the bus stop.", "Regen auf einem großen Blatt an der Bushaltestelle.", 140, 0.1, 120, { icons: "nature", motion: "floaty", idle: "leaf fall" }],
    ["greathall", "Great hall", 2000, "Floating candles and house banners.", "Schwebende Kerzen und die Banner der Häuser.", 25, 0.13, 70, { icons: "magic", idle: "casts a spell" }],
    ["potions", "Dungeon potions", 1700, "Silver, serpent green and a cauldron.", "Silber, Schlangengrün und ein Kessel.", 165, 0.1, 180, { icons: "magic", idle: "blows bubbles" }],
    ["mushroomkingdom", "Mushroom kingdom", 1900, "Red caps, green pipes, coin blocks.", "Rote Pilzhüte, grüne Röhren, Münzblöcke.", 28, 0.18, 95, { icons: "arcade", motion: "bouncy", idle: "somersault" }],
    ["wilds", "Hero of the wilds", 2100, "A green tunic and a golden triangle.", "Eine grüne Tunika und ein goldenes Dreieck.", 135, 0.13, 90, { idle: "charges" }],
    ["blocks", "Block by block", 1300, "Dirt, grass and a creeper's hiss.", "Erde, Gras und das Zischen eines Creepers.", 135, 0.14, 75, { icons: "arcade", motion: "snappy", idle: "juggles a pebble" }],
    ["pocket", "Pocket monsters", 1800, "Electric yellow and a red-and-white ball.", "Elektrisches Gelb und ein rot-weißer Ball.", 95, 0.16, 25, { icons: "arcade", motion: "bouncy", idle: "calls lightning" }],
    ["testchamber", "Test chamber", 2300, "White panels, an orange door and a blue one.", "Weiße Platten, eine orange Tür und eine blaue.", 55, 0.17, 240, { icons: "cyber", idle: "opens a portal" }],
    ["lightcycle", "Light cycle", 2500, "Neon on black, the grid.", "Neon auf Schwarz, das Raster.", 210, 0.14, 230, { icons: "cyber", motion: "snappy", idle: "spins on the spot" }],
    ["neonrain", "Neon rain", 2200, "Off-world ads in the drizzle.", "Werbung für die Kolonien im Nieselregen.", 340, 0.18, 280, { icons: "cyber", idle: "scans" }],
    ["dreamhouse", "Dream house", 1600, "Everything pink, all the time.", "Alles pink, und zwar immer.", 350, 0.17, null, { motion: "bouncy", idle: "blows a kiss" }],
    ["woe", "Woe", 1400, "Black dress, white collar, no smiling.", "Schwarzes Kleid, weißer Kragen, kein Lächeln.", 290, 0.02, 290, { icons: "spooky", idle: "sulks" }],
    ["ghosttour", "Ghost tour", 1500, "Dusty purple halls and a ballroom of ghosts.", "Staubige lila Flure und ein Ballsaal voller Geister.", 305, 0.12, null, { icons: "spooky", motion: "floaty", idle: "fades through the bar" }],
    ["cursedrum", "Cursed rum", 2000, "Tar, rum and a cursed medallion.", "Teer, Rum und ein verfluchtes Medaillon.", 75, 0.12, 55, { icons: "pirate", idle: "spyglass" }],
    ["reef", "Reef swim", 1700, "Coral, clownfish and a turtle current.", "Korallen, Clownfische und eine Schildkrötenströmung.", 45, 0.15, 210, { icons: "ocean", motion: "floaty", idle: "blows bubbles" }],
    ["wayfinder", "Wayfinder", 1700, "An ocean that picks you, sails at dawn.", "Ein Ozean, der dich erwählt, Segel im Morgengrauen.", 200, 0.12, 80, { icons: "ocean", idle: "waves its tail" }],
    ["letitsnow", "Let it snow", 1600, "Ice palaces and a snowman who likes hugs.", "Eispaläste und ein Schneemann, der Umarmungen mag.", 225, 0.1, null, { icons: "winter", motion: "floaty", idle: "snow flurry" }],
    ["darkside", "Dark side roast", 2800, "Black helmets, red blades, heavy breathing.", "Schwarze Helme, rote Klingen, schweres Atmen.", 25, 0.19, 0, { icons: "space", idle: "charges" }],
    ["frontier", "Final frontier", 2200, "Command gold, science blue. Engage.", "Kommandogold, Wissenschaftsblau. Energie!", 85, 0.13, 250, { icons: "space", motion: "snappy", idle: "victory lap" }],
    ["towelday", "Towel day", 1420, "Don't panic, and bring a towel.", "Keine Panik, und nimm ein Handtuch mit.", 105, 0.12, null, { icons: "space", idle: "floats off" }],
    ["policebox", "Police box blue", 2000, "Bigger on the inside.", "Innen größer als außen.", 258, 0.13, null, { icons: "space", idle: "fades through the bar" }],
    ["donutyellow", "Donut town", 1300, "Yellow skin, pink donuts, blue sky.", "Gelbe Haut, rosa Donuts, blauer Himmel.", 350, 0.14, 100, { motion: "bouncy", idle: "sneaks a sip" }],
    ["orangecouch", "Orange couch", 1200, "Six friends and coffee that never ends.", "Sechs Freunde und Kaffee ohne Ende.", 50, 0.13, 60, { idle: "pulls a shot" }],
    ["papercompany", "Paper company", 900, "Beige walls, a stapler in jelly.", "Beige Wände, ein Tacker in Wackelpudding.", 85, 0.06, 85, { motion: "snappy", idle: "turns its back" }],
    ["cherrypie", "Damn fine coffee", 1900, "Red curtains, cherry pie and owls.", "Rote Vorhänge, Kirschkuchen und Eulen.", 15, 0.16, 40, { idle: "sips tea" }],
    ["fluxtime", "Eighty-eight", 2400, "Steel doors and flaming tyre tracks.", "Stahltüren und brennende Reifenspuren.", 40, 0.16, 250, { motion: "snappy", idle: "calls lightning" }],
    ["slimer", "Who you gonna call", 1800, "Slime green and a proton stream.", "Schleimgrün und ein Protonenstrahl.", 130, 0.17, 100, { icons: "spooky", idle: "boo" }],
    ["islandpark", "Island park", 2100, "Ferns, amber and a jeep in the rain.", "Farne, Bernstein und ein Jeep im Regen.", 115, 0.12, 80, { icons: "nature", idle: "roar" }],
    ["pride", "Pride rock", 1900, "A savanna sunset and the circle of life.", "Ein Sonnenuntergang über der Savanne und der ewige Kreis.", 55, 0.15, 65, { icons: "hill", idle: "roar" }],
    ["spaceranger", "Space ranger", 2000, "Purple, green and on past infinity.", "Lila, Grün und bis zur Unendlichkeit und noch weiter.", 300, 0.15, 140, { icons: "space", motion: "bouncy", idle: "takes flight" }],
    ["balloonhouse", "Balloon house", 1800, "A thousand balloons and a grape soda badge.", "Tausend Ballons und ein Traubenlimo-Abzeichen.", 230, 0.12, 80, { motion: "floaty", idle: "floats off" }],
    ["trashplanet", "Trash planet", 1600, "Rust, dust and one green sprout.", "Rost, Staub und ein grüner Spross.", 65, 0.12, 60, { icons: "cyber", idle: "reboot" }],
    ["littlechef", "Little chef", 1700, "Copper pans and Paris at night.", "Kupferpfannen und Paris bei Nacht.", 40, 0.12, 265, { idle: "washes a snack" }],
    ["fallingblocks", "Falling blocks", 1500, "Seven shapes and a folk tune on loop.", "Sieben Formen und ein Volkslied in Dauerschleife.", 280, 0.16, 265, { icons: "arcade", motion: "snappy", idle: "spins on the spot" }],
    ["powerpellet", "Power pellet", 1500, "Maze blue, ghost pink, wakka wakka.", "Labyrinthblau, Geisterrosa, wakka wakka.", 95, 0.17, 270, { icons: "arcade", motion: "snappy", idle: "stuffs its cheeks" }],
    ["blueblur", "Gotta go roast", 2100, "A blue blur and golden rings.", "Ein blauer Blitz und goldene Ringe.", 255, 0.17, null, { icons: "arcade", motion: "snappy", idle: "victory lap" }],
    ["islandlife", "Island life", 1400, "Bells, fossils and a raccoon landlord.", "Glocken, Fossilien und ein Waschbär als Vermieter.", 150, 0.1, 110, { icons: "nature", motion: "floaty", idle: "waves its tail" }],
    ["valleyfarm", "Valley farm", 1300, "Parsnips, a letter from grandpa, the town hall.", "Pastinaken, ein Brief vom Opa, das Rathaus.", 95, 0.11, 75, { icons: "hill", idle: "kneads" }],
    ["teashop", "Uncle's tea shop", 1600, "Jasmine steam, lotus ponds and a slow afternoon.", "Jasmindampf, Lotusteiche und ein langsamer Nachmittag.", 150, 0.08, 85, { motion: "floaty", idle: "sips tea" }],
    ["yeschef", "Yes, chef", 1700, "Stainless steel, tickets on the rail. Heard.", "Edelstahl, Bons an der Leiste. Gehört.", 260, 0.1, 90, { motion: "snappy", idle: "pulls a shot" }],
    ["cupsaucer", "Cup and saucer", 1800, "Rubber-hose ink and a teacup with a bendy straw.", "Gummischlauch-Tusche und eine Teetasse mit Knickstrohhalm.", 30, 0.16, 85, { motion: "bouncy", idle: "somersault" }],
    ["dalgona", "Dalgona game", 1700, "Honeycomb candy, a needle and one shape to save.", "Waben-Karamell, eine Nadel und eine Form, die heil bleiben muss.", 355, 0.17, 75, { motion: "snappy", idle: "balances a bean" }],
    ["refill", "Small-town refill", 1500, "A gazebo on the square and a mug that never empties.", "Ein Pavillon am Marktplatz und ein Becher, der nie leer wird.", 35, 0.1, 70, { idle: "sneaks a sip" }],
    ["phantom", "Phantom roast", 2400, "Red, black and a calling card left on the counter.", "Rot, Schwarz und eine Visitenkarte auf dem Tresen.", 25, 0.2, 0, { motion: "snappy", idle: "vanishes in smoke" }],
    ["shipscat", "Ship's cat", 2200, "A long haul, amber lamps and one cat who makes it home.", "Eine lange Fahrt, Bernsteinlampen und eine Katze, die heimkommt.", 70, 0.13, 145, { idle: "scans" }],
    ["macrodata", "Macrodata refill", 1900, "Cold teal, numbers that feel wrong and a melon bar for a good quarter.", "Kaltes Petrol, Zahlen, die sich falsch anfühlen, und Melone für ein gutes Quartal.", 175, 0.08, 160, { idle: "reboot" }],
    ["twentytwo", "Twenty-two minutes", 2000, "A campfire, a marshmallow and a sun about to go.", "Ein Lagerfeuer, ein Marshmallow und eine Sonne kurz vor dem Ende.", 55, 0.17, 280, { motion: "floaty", idle: "spyglass" }],
    ["hollowroast", "Hollow roast", 2300, "Rain on a buried city and a lantern full of glowing bugs.", "Regen über einer versunkenen Stadt und eine Laterne voller Leuchtkäfer.", 255, 0.07, 255, { motion: "snappy", idle: "hot spring" }],
    // not for sale: the café counter's renown milestone at 50 (Club.qml grants it)
    ["renowned", "Renowned", 0, "Brass, cream and gold leaf on the window.", "Messing, Creme und Blattgold am Fenster.", 80, 0.13, 75, { idle: "pulls a shot", renown: 50 }]
];
for (const [id, name, price, about, aboutDe, h, c, ph, x] of brewed)
    list.push(Object.assign({ id, name, price, about, aboutDe, icons: iconSets[x.icons] ?? null, motion: x.motion ?? "", idle: x.idle ?? "", renown: x.renown ?? 0 }, brew(h, c, ph)));
// the shaped looks, built shape first (their worlds below, themes-next10.md): their own palettes (own), props, words and sounds
const shaped = [
    { id: "templecrumb", name: "Temple of crumb", price: 1900, about: "Stone steps, a rope bridge and a golden sugar pot.", aboutDe: "Steinstufen, eine Hängebrücke und eine goldene Zuckerdose." },
    { id: "biggerboat", name: "Bigger boat", price: 2000, about: "A white hull, yellow barrels and a fin on the swell.", aboutDe: "Ein weißer Rumpf, gelbe Fässer und eine Flosse in der Dünung." },
    { id: "marmalade", name: "Marmalade platform", price: 1500, about: "A battered suitcase, a luggage label and a jar of marmalade.", aboutDe: "Ein ramponierter Koffer, ein Gepäckanhänger und ein Glas Orangenmarmelade." },
    { id: "pastrybox", name: "Pastry box pink", price: 1700, about: "Pastry boxes tied with string and a bell on the desk.", aboutDe: "Konditorschachteln mit Schnur und eine Glocke am Empfang." },
    { id: "checkpoint", name: "Border stamp", price: 1600, about: "Stamped papers, a booth window and a queue in the snow.", aboutDe: "Gestempelte Papiere, ein Schalterfenster und eine Schlange im Schnee." },
    { id: "erdgold", name: "Golden tree", price: 2100, about: "A great golden tree over grey plains, its leaves drifting down.", aboutDe: "Ein großer goldener Baum über grauen Ebenen, seine Blätter wehen herab." },
    { id: "underworld", name: "Underworld espresso", price: 2000, about: "Marble pillars, a red river and a ferry that waits.", aboutDe: "Marmorsäulen, ein roter Fluss und eine Fähre, die wartet." },
    { id: "vaultbrew", name: "Vault brew", price: 1800, about: "A cog door in the hill, a needle on its scale and a cap for change.", aboutDe: "Eine Zahnradtür im Hügel, eine Nadel auf der Skala und ein Kronkorken als Wechselgeld." },
    { id: "powersuit", name: "Orange power suit", price: 1900, about: "Round shoulders, full tanks and a map of rooms.", aboutDe: "Runde Schultern, volle Tanks und eine Karte voller Räume." },
    { id: "determination", name: "Determination drip", price: 1700, about: "A white line on black and one small red heart.", aboutDe: "Eine weiße Linie auf Schwarz und ein kleines rotes Herz." },
    { id: "inkturf", name: "Ink turf", price: 1600, about: "Wet paint over every edge, a roller and a tank to fill.", aboutDe: "Nasse Farbe über jeder Kante, eine Rolle und ein Tank zum Füllen." },
    { id: "sumie", name: "Sumi-e sunrise", price: 1800, about: "Heavy black brush strokes, a red sun and a branch in blossom.", aboutDe: "Schwere schwarze Pinselstriche, eine rote Sonne und ein Zweig in Blüte." },
    { id: "impossible", name: "Impossible pour", price: 1900, about: "Stairs that meet where they can't, domes and a crank to turn.", aboutDe: "Treppen, die sich unmöglich treffen, Kuppeln und eine Kurbel." },
    { id: "gardenhonk", name: "Garden honk", price: 1500, about: "A picket fence, a garden hose and muddy webbed prints.", aboutDe: "Ein Lattenzaun, ein Gartenschlauch und matschige Schwimmfüße." },
    { id: "rapture", name: "Rapture deco", price: 2000, about: "Brass shells, a glass pipe and lit portholes in deep water.", aboutDe: "Messingmuscheln, ein Glasrohr und helle Bullaugen im tiefen Wasser." },
    { id: "lineon", name: "Kitchen on fire", price: 1600, about: "Order slips on a rail, a conveyor belt and a hob alight.", aboutDe: "Bestellzettel an der Schiene, ein Förderband und ein Herd in Flammen." },
    { id: "rollroast", name: "Roll the roast", price: 1700, about: "Bright knobs all round and a ball that grows as it rolls.", aboutDe: "Bunte Noppen ringsum und eine Kugel, die beim Rollen wächst." },
    { id: "summit", name: "Summit strawberry", price: 1800, about: "Ice crystals, a rope on its pegs and a strawberry at the top.", aboutDe: "Eiskristalle, ein Seil an Haken und eine Erdbeere am Gipfel." },
    { id: "lookout", name: "Fire lookout", price: 1700, about: "A cabin on tall legs, a trail through the pines and evening light.", aboutDe: "Eine Hütte auf hohen Beinen, ein Pfad durch die Kiefern und Abendlicht." },
    { id: "gaslamp", name: "Gaslamp hunt", price: 2000, about: "Wet cobbles, wrought iron and one lantern still lit.", aboutDe: "Nasses Pflaster, Schmiedeeisen und eine Laterne, die noch brennt." },
    { id: "crewshift", name: "Emergency meeting", price: 1600, about: "A hull plate, loose wires to join and one red button.", aboutDe: "Eine Bordwand, lose Kabel zum Verbinden und ein roter Knopf." },
    { id: "deepbase", name: "Deep base", price: 1900, about: "A glass dome on the sea floor, floats on a line and a flare.", aboutDe: "Eine Glaskuppel am Meeresgrund, Schwimmer an der Leine und eine Fackel." },
    { id: "frontiertown", name: "Frontier town", price: 1700, about: "Painted shop fronts, a lasso and swing doors.", aboutDe: "Bemalte Ladenfronten, ein Lasso und Schwingtüren." },
    { id: "box", name: "Cardboard box", price: 1500, about: "Brown card, a strip of tape and somebody looking out.", aboutDe: "Brauner Karton, ein Streifen Klebeband und jemand, der herausschaut." },
    { id: "sunsetcity", name: "Sunset city", price: 1800, about: "A rounded hotel corner in neon, an open car and a palm before the sun.", aboutDe: "Eine runde Hotelecke in Neon, ein offener Wagen und eine Palme vor der Sonne." },
    { id: "invaders", name: "Invaders", price: 1600, about: "Small critters marching in step and one cannon under a shelter.", aboutDe: "Kleine Biester im Gleichschritt und eine Kanone unter dem Bunker." },
    { id: "overgrown", name: "Overgrown city", price: 1900, about: "Broken concrete, ivy over the bricks and a pale moth.", aboutDe: "Geborstener Beton, Efeu über den Ziegeln und eine helle Motte." },
    { id: "puzzlehat", name: "Puzzle top hat", price: 1600, about: "A jigsaw on sepia card, a magnifying glass and a tall hat.", aboutDe: "Ein Puzzle auf sepiafarbener Pappe, eine Lupe und ein hoher Hut." },
    { id: "pampas", name: "Pampas wind", price: 2000, about: "Tall grass bent by the wind, a cloth in the doorway and red maple.", aboutDe: "Hohes Gras im Wind, ein Tuch in der Tür und roter Ahorn." },
    { id: "tavernsea", name: "Tavern at sea", price: 1800, about: "Canvas between two spars, a chest of coins and turquoise water.", aboutDe: "Segeltuch zwischen zwei Spieren, eine Truhe voll Münzen und türkises Wasser." },
    { id: "leapoffaith", name: "Leap of faith", price: 1800, about: "Clay tiles on a warm wall, a feather and a cart of hay far below.", aboutDe: "Tonziegel auf warmem Putz, eine Feder und tief unten ein Karren voll Heu." },
    { id: "crystalmenu", name: "Crystal menu", price: 1900, about: "Windows with a double line and cut corners, a glove that points and a potion.", aboutDe: "Fenster mit doppelter Linie und geschliffenen Ecken, ein zeigender Handschuh und ein Trank." },
    { id: "huntcamp", name: "Hunt camp", price: 1700, about: "Hide laced into a wooden frame, a tent with a lamp and meat on the spit.", aboutDe: "Leder, in einen Holzrahmen geschnürt, ein Zelt mit Lampe und Fleisch am Spieß." },
    { id: "crowbar", name: "Crowbar", price: 1700, about: "Steel plates, one corner bent up, orange marks and a breaker that sparks.", aboutDe: "Stahlplatten, eine Ecke aufgebogen, orange Marken und ein Schalter, der Funken schlägt." },
    { id: "hungryship", name: "Hungry ship", price: 1800, about: "Boards that lean, small wet footprints and one yellow raincoat.", aboutDe: "Schiefe Bretter, kleine nasse Fußspuren und ein gelber Regenmantel." },
    { id: "dojo", name: "Street dojo", price: 1800, about: "A mat with cloth ends, a knotted headband and hits that add up.", aboutDe: "Eine Matte mit Stoffkanten, ein geknotetes Stirnband und Treffer, die sich summieren." },
    { id: "ashfog", name: "Ash fog", price: 1700, about: "Grey walls where the paint peels, and a pocket radio that crackles.", aboutDe: "Graue Wände, von denen die Farbe blättert, und ein Taschenradio, das knistert." },
    { id: "mineshaft", name: "Mine shaft", price: 1700, about: "Round posts under a beam, a knotted rope, a torch and gold in the cart.", aboutDe: "Runde Stempel unter einem Balken, ein Seil mit Knoten, eine Fackel und Gold im Wagen." },
    { id: "noirsepia", name: "Paint on the wall", price: 1900, about: "Thick oil paint with one ridge of light, a palette knife and a loud necktie.", aboutDe: "Dicke Ölfarbe mit einem Lichtgrat, ein Malmesser und eine laute Krawatte." },
    { id: "whiphall", name: "Whip and candle", price: 1900, about: "Stone corners that rise to a point, a chandelier and a coiled whip.", aboutDe: "Steinerne Ecken, die spitz aufsteigen, ein Kronleuchter und eine gerollte Peitsche." },
    { id: "generator", name: "Heat generator", price: 1800, about: "A steel plate with fire behind its bars, a bed of coal and frost outside.", aboutDe: "Eine Stahlplatte mit Feuer hinter Stäben, ein Kohlebett und draußen Frost." },
    { id: "slugrain", name: "Industrial rain", price: 1700, about: "Wet concrete between steel beams, a sluice, and rain that comes and goes.", aboutDe: "Nasser Beton zwischen Stahlträgern, ein Schieber und Regen, der kommt und geht." },
    { id: "bonfire", name: "Ash and bonfire", price: 1900, about: "Rough stone corners, a wood pile, embers in the ash and a quiet sword.", aboutDe: "Raue Steinecken, ein Holzstoß, Glut in der Asche und ein stilles Schwert." },
    { id: "skygarden", name: "Floating garden ruin", price: 1800, about: "Old stone with grass on top, small clouds, a little plane and a windmill.", aboutDe: "Alter Stein mit Gras obenauf, kleine Wolken, ein kleines Flugzeug und eine Windmühle." },
    { id: "potatofarm", name: "Potato farm", price: 1700, about: "White canvas over hoops on red ground, a row of plants and a solar panel.", aboutDe: "Weiße Plane über Bögen auf rotem Boden, eine Pflanzenreihe und ein Solarmodul." },
    { id: "frostaxe", name: "Frost axe", price: 1900, about: "A thick beam over snow, a groove in the ice and an axe that comes back.", aboutDe: "Ein dicker Balken im Schnee, eine Rinne im Eis und eine Axt, die zurückkommt." },
    { id: "whiterussian", name: "White Russian lane", price: 1700, about: "Lane wood, a dark gutter on each side, a slow ball and a glass with ice.", aboutDe: "Bahnholz, links und rechts eine dunkle Rinne, eine ruhige Kugel und ein Glas mit Eis." },
    { id: "hedgemaze", name: "Hedge maze roast", price: 1800, about: "Clipped hedges with one way in, an orange carpet and a key on its hook.", aboutDe: "Gestutzte Hecken mit einem Eingang, ein oranger Teppich und ein Schlüssel am Haken." },
    { id: "seabakery", name: "Bakery by the sea", price: 1700, about: "Blue shutters over the harbour, a warm oven and a broom by the door.", aboutDe: "Blaue Fensterläden über dem Hafen, ein warmer Ofen und ein Besen an der Tür." },
    { id: "noodledojo", name: "Noodle-shop dojo", price: 1800, about: "Stacked bamboo steamers, one very long noodle and a kick before closing time.", aboutDe: "Gestapelte Bambusdämpfer, eine sehr lange Nudel und ein Tritt vor Ladenschluss." },
    { id: "nordcrest", name: "Northern crest", price: 1900, about: "A heavy pelt with one clasp, a long horn of mead and a tankard that foams.", aboutDe: "Ein schweres Fell mit einer Spange, ein langes Horn voll Met und ein Krug mit Schaum." },
    { id: "dustbowl", name: "Dust bowl", price: 1800, about: "Old books on the right, dust along the foot and a truck that leaves a cloud.", aboutDe: "Alte Bücher rechts, Staub am Boden und ein Pritschenwagen mit Staubwolke." },
    { id: "truthin", name: "The truth is in there", price: 1800, about: "A steel drawer, a red thread from pin to pin and a lamp left on downstairs.", aboutDe: "Eine Stahlschublade, ein Faden von Nadel zu Nadel und unten brennt noch Licht." },
    { id: "futurecity", name: "Delivery city", price: 1700, about: "Glass travel tubes, hover cars nose to tail and a parcel that is always late.", aboutDe: "Reiseröhren aus Glas, Schwebeautos dicht an dicht und ein Paket, das immer zu spät ist." },
    { id: "waxon", name: "Wax on", price: 1700, about: "A chrome bumper, paint wiped in circles and a small tree that needs patience.", aboutDe: "Eine Chromstoßstange, in Kreisen polierter Lack und ein Bäumchen, das Geduld braucht." },
    { id: "kombat", name: "Temple gong", price: 1900, about: "A rope round the corner, a gong in the yard and boards that break in two.", aboutDe: "Ein Seil um die Ecke, ein Gong im Hof und Bretter, die entzweibrechen." },
    { id: "heist", name: "Casino heist", price: 1800, about: "Chips stacked at the feet, cards face down and one pull of the lever.", aboutDe: "Gestapelte Jetons am Fuß, verdeckte Karten und ein Zug am Hebel." },
    { id: "desertblue", name: "Desert blue", price: 1800, about: "An old camper van, blue glass broken small and scales that must balance.", aboutDe: "Ein altes Wohnmobil, fein zerbrochenes blaues Glas und eine Waage, die stimmen muss." },
    { id: "precinct", name: "Precinct nine", price: 1700, about: "A light bar on the roof, tape across the door and cuffs that always click.", aboutDe: "Ein Blaulicht auf dem Dach, Absperrband vor der Tür und Handschellen, die immer klicken." },
    { id: "flightdeck", name: "Flight deck", price: 1700, about: "A deck with its tower, steam on the rail and sunglasses for every landing.", aboutDe: "Ein Deck mit Turm, Dampf auf der Schiene und eine Sonnenbrille für jede Landung." },
    { id: "nat20", name: "Natural twenty", price: 1900, about: "A folded map, a floor walked square by square and dice that decide the rest.", aboutDe: "Eine gefaltete Karte, ein Boden, Feld für Feld begangen, und Würfel, die den Rest entscheiden." },
    { id: "towereve", name: "Tower on Christmas Eve", price: 1800, about: "An air duct along the ceiling, windows lit floor by floor and a lift that waits.", aboutDe: "Ein Lüftungsschacht unter der Decke, Fenster, die Etage für Etage angehen, und ein wartender Aufzug." },
    { id: "weallfloat", name: "We all float", price: 1800, about: "A wet kerb, rain in the gutter and a paper boat on its way to the drain.", aboutDe: "Ein nasser Bordstein, Regen im Rinnstein und ein Papierboot auf dem Weg zum Gully." },
    { id: "arena", name: "Arena sand", price: 1800, about: "Sand, a broken column and ears of wheat between you and home.", aboutDe: "Sand, eine zerbrochene Säule und Ähren zwischen dir und daheim." },
    { id: "biscuits", name: "Biscuits with the boss", price: 1700, about: "A corner flag, fresh chalk on the grass and a pink box every morning.", aboutDe: "Eine Eckfahne, frische Kreide auf dem Rasen und jeden Morgen eine rosa Schachtel." },
    { id: "checkmate", name: "Mate in two", price: 1800, about: "A wooden box with honest corners, a strip of inlay and a king that can fall.", aboutDe: "Ein Holzkasten mit ehrlichen Ecken, ein Streifen Intarsie und ein König, der fallen kann." },
    { id: "settlers", name: "Wood for wheat", price: 1700, about: "Six-sided fields by the sea, a road of painted sticks and a house that wants to be a town.", aboutDe: "Sechseckige Felder am Meer, eine Straße aus bunten Stäbchen und ein Haus, das Stadt werden will." },
    { id: "furyroast", name: "Chrome and coffee", price: 1900, about: "Spikes on the plate, tracks in the sand and a little chrome for the big day.", aboutDe: "Stacheln auf dem Blech, Spuren im Sand und etwas Chrom für den großen Tag." },
    { id: "byorder", name: "By order of the barista", price: 1800, about: "Factory roofs over the canal, a white rail and a horse you should not bet on.", aboutDe: "Fabrikdächer über dem Kanal, eine weiße Bande und ein Pferd, auf das du nicht setzen solltest." },
    { id: "yellowsuit", name: "Yellow and black", price: 1900, about: "One clean cut, swept stones in the snow and the knock of bamboo.", aboutDe: "Ein sauberer Schnitt, freigefegte Steine im Schnee und das Klacken von Bambus." },
    { id: "fullhouse", name: "Full house roast", price: 1800, about: "Two cards up the sleeve of every panel, chips in a tray and a hole card worth turning.", aboutDe: "Zwei Karten hinter jeder Kante, Jetons in der Schale und eine verdeckte Karte, die sich lohnt." },
    { id: "tossacoin", name: "Toss a coin", price: 1900, about: "A notice board with work on it, a lute for the road and a purse that is rarely full.", aboutDe: "Ein Aushang mit Arbeit, eine Laute für den Weg und ein Beutel, der selten voll ist." },
    { id: "podbay", name: "Pod bay brew", price: 1900, about: "White corridors, a pod at the dock and one red lens that listens.", aboutDe: "Weiße Gänge, eine Kapsel am Dock und eine rote Linse, die zuhört." },
    { id: "standoff", name: "Three-way standoff", price: 1800, about: "Sun on the wall, a full belt and a very long look before anything happens.", aboutDe: "Sonne auf der Mauer, ein voller Gurt und ein sehr langer Blick, bevor etwas geschieht." },
    { id: "labspark", name: "Lab spark", price: 1700, about: "Copper coils in a storm, a switch for brave hands and one spark that stays.", aboutDe: "Kupferspulen im Sturm, ein Schalter für Mutige und ein Funke, der bleibt." }
];
for (const t of shaped)
    list.push(Object.assign({ icons: null, motion: "", idle: "", renown: 0 }, t));
// ---- worlds: what a theme changes beyond colour. A key a world leaves out keeps the house look. ----
// round: corners, times the house radius (0 = square). border: panel edge in px; bevel: a lit top-left and a
// shaded bottom-right edge instead of the brass hairline. solid: panels are opaque, not glass.
// display/ui: font families (nixpkgs, open licence); caps: headings in capitals; track: their letter spacing.
// sizes: the type scale, for faces drawn on a pixel grid or with a small x-height (EB Garamond); keys left out keep the house size. texture: a still tile on every panel
// (theme/textures/<id>-latte.svg, -espresso.svg). glyphs: set when the world draws its own props (theme/glyphs/Props.js:
// smooth drawings; every other icon stays the house Material Symbol). tint: app icons in one colour ("phosphor").
// gauge: the colour a prop fills with (PropFill), where the accent sits too near its grey empty part.
// cursor: cursor set, installed as crema-<cursor>-latte / -espresso. steps: motion moves in this many hard steps.
// signature: the theme's own moment ("lineclear", "rain"). pieces: extra colours a world draws with.
// edge: how a ticket ends ("zig" torn teeth, "crenel" square teeth, "tractor" a straight cut with feed holes,
// "straight" a plain cut).
// shadow: "soft" (blurred, the house) or "hard" (a flat offset block). press: "dip" (shrinks) or "drop" (sinks 2 px).
// enter: how panels arrive (Arrive.qml: pop, crt, slide, unfurl, warp, dash, drop, rez, portal, door, sweep, flip). frame: what an app's tile sits
// in (AppFrame.qml). trim: "double" (a second line inside every popup's edge), "fret" (a frame line with stepped corners on every
// panel), "pass" (a steel bar with a rail, popups as torn tickets with feed holes; Trim.qml) or a strip along its foot
// (theme/textures/<trim>-latte.svg…). slant: headings in italic. weight: the headings' weight (0 = the face's own).
// text: the ui face's size factor, where its x-height is small (Linden Hill: 78 against Literata's 102): small, body
// and label on the laptop, every sp on the phone (Looks.kt textScaled).
// pip: "piece" keeps Falling blocks' falling pieces; every other world marks its workspaces with props.pip (PropPip.qml).
// outline: the panels' shape (Outline.qml: "arch", "tag", "shield", "bamboo"; "inked" a thick ink line with a hard drop,
// "pricked" a needle's dashed line inside a square edge, "gable" the top rising to a ridge, "skew" the sides leaning,
// "hull" the four corners chamfered, "crt" the sides bowed out like an old screen, "taped" tape across two corners,
// "notched" the four corners cut round into the panel).
// button: the control tiles' ("pill", "square", "bevel", or one of the outlines above). slider: "bamboo", "straw" (CremaFill).
// The shaped looks add outlines "stepped" (the top climbing in steps to a flat middle), "waterline" (a hull
// band along the foot under a wavy line), "suitcase" (a handle on top, two straps down), "box" (a lid band overhanging
// the top, a string crossing both ways) and "dossier" (a sheet with its top right corner folded down and a staple);
// sliders "bridge" (planks between two ropes), "barrel" (a line with a barrel float), "strap" (punched holes, a buckle),
// "funicular" (a slanted rail and a cable car), "shutter" (slats and a pull) (CremaFill); group two's outlines "ogee", "pillars",
// "cog", "pauldron", "pixel", sliders "bough", "river", "dial", "tanks", "strike"; switch: a toggle's state as a
// shape beside its words, readable without colour (SwitchMark.qml: "plate", "float", "lid", "bell", "stamps");
// pip "route", "fin", "label", "keys", "window" (ShapePip.qml: drawn, not props). sign: a café look's own in the cup's place.
const house = { round: 1, border: 1, bevel: false, solid: false, display: "Besley", ui: "Literata", caps: false, track: 0,
    sizes: null, texture: "", glyphs: "", tint: "", cursor: "", steps: 0, signature: "", pieces: [],
    edge: "zig", shadow: "soft", press: "dip", enter: "", frame: "", trim: "", slant: false, weight: 0, text: 1, pip: "", sign: "", props: null, words: null,
    outline: "", button: "", slider: "", switch: "" };
// ---- the café looks: not worlds (no props, words or sounds: the bar keeps its coffee), the house's glass in their own
// colours, each with its own outline, a faint surface and a display face; worldOf lays them over the house as a world ----
const cafeLooks = {
    // a tea garden: paper panes in the corner of every panel, a dark sill under it, powder sifted along the sliders, a
    // faint fern, a soft-shouldered serif, icons inked with a broad nib
    matcha: { pip: "teabrush", sign: "teabowl", outline: "papergrid", button: "papergrid", slider: "powder", switch: "caddy", round: 0.5, border: 2, display: "Fraunces 144pt Soft", texture: "fern-cafe", glyphs: "leaf" },
    // a tea table: every panel's foot scalloped like a saucer, a thin double rule inside the edge, faint
    // damask, small capitals, nib-inked icons
    earlgrey: { pip: "bergamot", sign: "teapot", outline: "saucer", button: "saucer", slider: "teatag", switch: "sugarbowl", round: 0.3, trim: "double", display: "Cormorant SC", caps: true, track: 1, texture: "damask-cafe", glyphs: "lace" },
    // a milkshake: a checked cloth over one corner, round corners and a thick edge, faint polka dots, a fat friendly face
    strawberry: { pip: "berryflower", sign: "wholeberry", outline: "gingham", button: "gingham", slider: "milkcarton", switch: "icelolly", round: 1.6, border: 2, display: "Sniglet", texture: "polka-cafe", glyphs: "puff" },
    // a boudoir at dusk: a tied bunch of lavender at the side of every panel, faint drapes, an
    // italic old-style face, tickets cut straight
    // lavender's figures in its ui face (figures: "ui"): its italic display figures read faint and small beside a slider
    lavender: { pip: "sprig", sign: "sprigcup", outline: "sprigs", button: "sprigs", slider: "budstem", switch: "lavshutter", display: "Cormorant Infant", slant: true, weight: 600, figures: "ui", texture: "drapes-cafe", edge: "straight", glyphs: "sprinkle" },
    // chrome and tile: square corners, a faint checker floor, a sign-painter's script, tickets cut straight
    diner: { pip: "fries", sign: "roadsign", outline: "chromeband", button: "chromeband", slider: "jukebox", switch: "milkshake", round: 0, display: "Shrikhand", texture: "checker-cafe", edge: "straight", frame: "sign", glyphs: "neon" },
    // art deco: square corners with a lit bevel, a fine pinstripe, Roman capitals spaced wide
    gold: { pip: "onyx", sign: "coupe", outline: "artdeco", button: "artdeco", slider: "chain", switch: "foldfan", round: 0, bevel: true, display: "Cinzel", caps: true, track: 2, weight: 700, texture: "pinstripe-cafe", glyphs: "facet" },
    // a prize plate: a pleated rosette at the corner of every panel, a thick bevelled edge, brushed metal, a high-contrast Didone
    renowned: { pip: "coffeetwig", sign: "leverpress", outline: "rosette", button: "rosette", slider: "pressure", switch: "portafilter", round: 0.3, border: 2, bevel: true, display: "Bodoni Moda", weight: 700, texture: "brushed-cafe", frame: "shield", glyphs: "stud" }
};
const worlds = {
    // the well: square blocks with a lit edge, a playfield grid, motion that drops a row at a time
    fallingblocks: { round: 0, border: 3, bevel: true, solid: true, display: "Departure Mono", ui: "Departure Mono", caps: true, track: 1,
        sizes: { small: 11, body: 11, label: 11, title: 16, large: 22, huge: 44, clock: 110 },
        texture: "well", glyphs: "blocks", cursor: "blocks", steps: 4, signature: "lineclear", edge: "crenel", shadow: "hard", press: "drop",
        pip: "piece",
        pieces: ["#3cc6d8", "#f2c230", "#9b5de5", "#4cc26b", "#e5484d", "#3d6be0", "#f08a2c"] },
    // a phosphor terminal by night, green-bar printout paper by day; the active thing in inverse video
    greenrain: { round: 0, border: 1, solid: true, display: "VT323", ui: "VT323",
        sizes: { small: 16, body: 18, label: 19, title: 24, large: 32, huge: 56, clock: 150 },
        texture: "scan", glyphs: "rain", tint: "phosphor", cursor: "rain", signature: "rain", edge: "tractor" },
    // ---- arcade ----
    // a side-scrolling level: sky by day, the blue-brick underground by night; a wide pipe standing at every
    // panel's foot with bricks along it, panels that pop up like a bumped block and tickets that hop out of the level
    mushroomkingdom: { outline: "pipe", button: "pipe", slider: "hopcoins", switch: "pblock",
        round: 1.4, border: 2, solid: true, display: "Sniglet", ui: "Nunito", track: 0.5,
        texture: "bricks", glyphs: "overworld", cursor: "overworld", signature: "bump", edge: "crenel", shadow: "hard",
        press: "drop", enter: "pop", frame: "rivet",
        pip: "coin",
        pieces: ["#f5b324", "#c4321c", "#2f9a3a", "#4a8ef0", "#f4e2c0", "#e86a1e", "#8a5cd0"] },
    // the inventory: grey bevelled panels, sunken slots, cubes for icons; a ticket is mined, not dismissed
    blocks: { round: 0, border: 2, bevel: true, solid: true, display: "Ark Pixel 12px P latin", ui: "Ark Pixel 12px P latin",
        sizes: { small: 12, body: 12, label: 12, title: 24, large: 24, huge: 48, clock: 120 },
        texture: "dirt", glyphs: "voxel", cursor: "voxel", steps: 3, signature: "mine", edge: "crenel", shadow: "hard",
        press: "drop", enter: "drop", frame: "slot",
        pip: "cube",
        pieces: ["#5a9a34", "#8a5a3a", "#8a8a8a", "#3e66d8", "#a07a48", "#3fc8c0", "#c8281e"] },
    // a handheld's white dialog boxes with a double rounded border, halftone icons, party slots with a bar
    pocket: { outline: "handheld", button: "handheld", slider: "healthbar", switch: "cartslot", round: 1.6, border: 2, solid: true, display: "Ark Pixel 16px M latin", ui: "Ark Pixel 12px M latin",
        sizes: { small: 12, body: 12, label: 12, title: 16, large: 32, huge: 48, clock: 128 },
        texture: "lcd", glyphs: "handheld", cursor: "handheld", signature: "capture", edge: "straight",
        enter: "unfurl", frame: "party", trim: "double",
        pip: "hp",
        pieces: ["#e8602c", "#3a86e0", "#4aa84a", "#f2c418", "#d8508a", "#6ad0d8", "#b8b098"] },
    // the maze: double blue walls, a pellet grid, dots for icons; tickets are eaten a bite at a time
    powerpellet: { outline: "warptunnel", button: "warptunnel", slider: "pelletrow", switch: "balltop",
        round: 1.6, border: 1, solid: true, display: "Pixel Code", ui: "Pixel Code", caps: true, track: 2, weight: 900,
        sizes: { small: 11, body: 12, label: 13, title: 16, large: 22, huge: 40, clock: 104 },
        texture: "pellets", glyphs: "maze", cursor: "maze", steps: 4, signature: "chomp", edge: "straight", shadow: "hard",
        enter: "slide", frame: "maze",
        pip: "pellet",
        pieces: ["#ff3b3b", "#ff9ad8", "#3ae0f0", "#ffa83a", "#ffd400", "#2a3ae8"] },
    // speed: cobalt and gold, italic heavy type, leaning trace icons in gold rings, a ticket gone in a streak
    blueblur: { outline: "quarterpipe", button: "quarterpipe", slider: "boostpads", switch: "springpad",
        round: 1.2, border: 2, solid: true, display: "Kanit", ui: "Kanit", slant: true, weight: 800, caps: true,
        texture: "checker", glyphs: "rings", cursor: "rings", signature: "dash", shadow: "hard", enter: "dash", frame: "ring",
        pip: "ring",
        pieces: ["#ffc62a", "#2a5cf0", "#e8302a", "#2fbf5a", "#ff8a2a", "#9a5cf0", "#22c8e0"] },
    // ---- cyber ----
    // the grid: black glass ruled in thin light, icons drawn as one unbroken trail, panels rez up out of the floor
    // and a ticket derezzes to a line; the bar's tables are light trails, yours in front, the others' behind
    lightcycle: { outline: "lightwall", button: "lightwall", slider: "ribbonwall", switch: "discport",
        round: 0, border: 1, solid: true, display: "Orbitron", ui: "B612", caps: true, track: 1,
        texture: "grid", glyphs: "circuit", cursor: "cycle", signature: "derez", edge: "straight", shadow: "hard", press: "drop",
        enter: "rez", frame: "circuit", trim: "trail", pip: "trail",
        pieces: ["#3ae4ff", "#ff8a1e", "#f4f4f4", "#2a6cff", "#ffd23a", "#ff4a8a", "#5ce08a"] },
    // a wet street of signs: tall condensed lettering, icons bent from neon tube, a drizzle over every panel;
    // panels strike up like a tube and a ticket flickers out like a dying one
    neonrain: { outline: "fireladder", button: "fireladder", slider: "wetsign", switch: "sodabox",
        round: 0.6, border: 1, solid: true, display: "Antonio", ui: "B612 Mono", caps: true, track: 2, weight: 700,
        texture: "drizzle", glyphs: "neon", cursor: "neon", signature: "flicker", edge: "straight", enter: "crt", frame: "sign",
        pip: "tube",
        pieces: ["#ff4fa3", "#2ee6e6", "#ffb23a", "#9a6aff", "#ff5a3a", "#5aff9a"] },
    // a clean test lab: white seamed wall panels, plain geometric type, pictograms in panel strips; panels open
    // like a portal from a slit and a ticket steps through one on its left
    testchamber: { outline: "wallarm", button: "wallarm", slider: "lightbridge", switch: "pedestal",
        round: 0.4, border: 1, solid: true, display: "Jost*", ui: "Jost*", caps: true, track: 1,
        texture: "panels", glyphs: "lab", cursor: "lab", signature: "portal", edge: "straight", enter: "portal",
        frame: "panel", pip: "portal",
        pieces: ["#ff9a2e", "#3aa0ff", "#e8ecef", "#5a626c", "#ffd23a", "#c8d0d8"] },
    // an eighties dashboard: brushed steel plates with screws, a condensed gothic and a terminal face, stamped
    // icons, lamps for tables, two burning tyre tracks under every popup; a ticket hits speed and is gone in a flash
    fluxtime: { outline: "clockgable", button: "clockgable", slider: "firetracks", switch: "amp",
        round: 0.2, border: 2, bevel: true, solid: true, display: "League Gothic", ui: "IBM 3270", caps: true, track: 1,
        texture: "brushed", glyphs: "flux", cursor: "flux", signature: "jump", edge: "straight", shadow: "hard",
        press: "drop", enter: "slide", frame: "plate", pip: "lamp",
        pieces: ["#ff8a1e", "#ff3b2a", "#4aff6a", "#ffb000", "#c8ccd2", "#3a8aff"] },
    // a junk world: corrugated rust, stencil heavy headings over typed manifests, engraved icons on crates,
    // hazard stripes; a ticket is compacted into a cube and dropped, and a table with windows grows a sprout
    trashplanet: { outline: "scrapcube", button: "scrapcube", slider: "compactor", switch: "bootsprout", round: 0.3, border: 2, solid: true, display: "The Neue", ui: "Courier Prime", caps: true, track: 1,
        texture: "corrugated", glyphs: "scrap", cursor: "scrap", signature: "compact", edge: "straight", shadow: "hard",
        press: "drop", enter: "drop", frame: "crate", pip: "sprout",
        pieces: ["#c8642a", "#e0b030", "#8ad06a", "#7a6a50", "#a8a090", "#5a8aa8"] },
    // ---- space ----
    // a star field: tall wide-set capitals, twinkling icons in portholes; panels jump out of hyperspace and a
    // ticket goes to lightspeed. A desert planet's sand by day
    hyperspace: { outline: "cockpit", button: "cockpit", slider: "starlines", switch: "hyperlever",
        round: 0.8, border: 1, solid: true, display: "Oswald", ui: "IBM Plex Sans", caps: true, track: 4, weight: 600,
        texture: "stars", glyphs: "twinkle", cursor: "stars", signature: "lightspeed", edge: "straight", enter: "warp",
        frame: "porthole", pip: "star",
        pieces: ["#ffd84a", "#4ab0ff", "#6ae07a", "#ff5a4a", "#f2f0e6", "#c8a0ff"] },
    // the flagship's deck: black panels behind vent grilles, chiselled imperial capitals over a plain mono,
    // icons drawn in blades; panels part like blast doors and a ticket is crushed in two jerks
    darkside: { outline: "blastdoor", button: "blastdoor", slider: "corridor", switch: "hilt", round: 0.2, border: 1, solid: true, display: "Cinzel", ui: "IBM Plex Mono", caps: true, track: 4,
        texture: "vents", glyphs: "saber", cursor: "saber", signature: "choke", edge: "straight", shadow: "hard", press: "drop",
        enter: "door", frame: "deck", pip: "blade",
        pieces: ["#ff3030", "#4a4a50", "#5ad07a", "#4a8aff", "#ffd23a", "#eeeeee"] },
    // a starship console: flat black, round keys and pill bars in amber, blue and salmon, soft round icons;
    // panels sweep in and a ticket shimmers away in a beam
    frontier: { outline: "elbow", button: "elbow", slider: "segments", switch: "replicator", round: 2, border: 1, solid: true, display: "Barlow Condensed", ui: "Lexend", caps: true, track: 2, weight: 600,
        glyphs: "console", cursor: "comm", signature: "beam", edge: "straight", enter: "sweep", frame: "key",
        pip: "pill",
        pieces: ["#f2a93a", "#8ab0ff", "#c77a5a", "#cc99cc", "#ffcc66", "#7ad0a0"] },
    // a friendly guidebook: big fat letters, a handwritten hand, a striped towel weave, cross-stitched icons;
    // panels pop up and a ticket floats off
    towelday: { outline: "towelrail", button: "towelrail", slider: "improbability", switch: "button", round: 1.4, border: 2, solid: true, display: "Shrikhand", ui: "Shantell Sans",
        texture: "towel", glyphs: "guide", cursor: "towel", signature: "floatoff", edge: "straight", enter: "pop",
        frame: "towel", pip: "towel",
        pieces: ["#9ae05a", "#ff8a3a", "#4ac8e0", "#ffd23a", "#e05a8a", "#eef4ea"] },
    // bigger on the inside: every panel, tile and table marker is a square inside a square inside a square,
    // receding; icons in window panes, and a ticket wheezes out of being, fading and coming back
    policebox: { round: 0.3, border: 2, solid: true, display: "IBM Plex Sans Condensed", ui: "Spectral", caps: true, track: 2, weight: 600,
        texture: "recede", glyphs: "pane", cursor: "nest", signature: "wheeze", edge: "straight", shadow: "hard",
        trim: "double", frame: "nest", pip: "nest",
        pieces: ["#ffe08a", "#3a64d8", "#f0f2fa", "#6a8ad8", "#ff6a6a", "#6ad08a"] },
    // ---- spooky ----
    // the other side: an eighties paperback's red serif over typed case notes, motes adrift on every panel,
    // a string of coloured lights under each popup and bulbs for icons; panels flip over, a ticket is pulled under
    upsidedown: { outline: "tendrils", button: "tendrils", slider: "fairylights", switch: "mirrorhouse", round: 0.4, border: 1, solid: true, display: "Bodoni Moda", ui: "TT2020Base", caps: true, track: 3, weight: 700,
        texture: "spores", glyphs: "bulbs", cursor: "bulbs", signature: "flip", enter: "flip", frame: "bulbs",
        pip: "bulb",
        pieces: ["#ff4a3a", "#ffd23a", "#3ad0ff", "#5aff8a", "#ff8ad8", "#ffffff"] },
    // black dress, white collar: square corners, pinstripes, a fine old face, lace icons, a candle for each table;
    // nothing bounces, and a ticket is dismissed with a curt snap after a pause
    woe: { outline: "collar", button: "collar", slider: "plait", switch: "umbrella", round: 0, border: 1, solid: true, display: "Linden Hill", ui: "Junicode", caps: true, track: 3,
        texture: "pinstripe", glyphs: "lace", gauge: "#a8283c", cursor: "candle", signature: "snap", edge: "straight", frame: "collar",
        pip: "candle",
        pieces: ["#e8e8ec", "#101012", "#6a3a8a", "#8a1a24", "#9a9aa0"] },
    // a haunted ballroom: glass stays glass, damask on the walls, italic display, a staircase's banister at every
    // panel's foot, icons in soft puffs; a ticket drifts sideways through the wall and is gone
    ghosttour: { outline: "banister", button: "banister", slider: "portraits", switch: "bellpull",
        display: "Cormorant", ui: "EB Garamond", sizes: { small: 13, body: 14, label: 15 }, slant: true, weight: 600,
        texture: "damask", glyphs: "puff", cursor: "ghost", signature: "passthrough", frame: "portrait", trim: "double",
        pip: "ghost",
        pieces: ["#c8a6ff", "#7ae0c8", "#d8b04a", "#ff9ab8", "#9ac8ff", "#f0eaf6"] },
    // slime: fat rounded panels, a brush-lettered display, goo pooled along every popup's foot, dripping icons;
    // a ticket is caught in a flash and pulled down into a trap
    slimer: { outline: "ooze", button: "ooze", slider: "stream", switch: "trap", round: 1.6, border: 2, solid: true, display: "Knewave", ui: "Comfortaa",
        texture: "goo", glyphs: "slime", cursor: "goo", signature: "trap", edge: "straight", enter: "drop", frame: "slime",
        pip: "drop",
        pieces: ["#7aff3a", "#ff7a1a", "#3ad0ff", "#ff3a5a", "#d8d8d8", "#ffd23a"] },
    // a diner in a small town: heavy draped curtains, a soft heavy serif, lattice-crust icons on a dish, cherries
    // for tables; panels open between the curtains and a ticket is closed behind them
    cherrypie: { outline: "redcurtain", button: "redcurtain", slider: "percolator", switch: "pie", round: 0.6, border: 1, solid: true, display: "Fraunces", ui: "Goudy Bookletter 1911", weight: 800,
        texture: "drapes", glyphs: "lattice", cursor: "pie", signature: "curtain", enter: "portal", frame: "dish", pip: "cherry",
        pieces: ["#c8141e", "#2a1a12", "#f2e4c8", "#5a8a3a", "#e8a040", "#7a4a2a"] },
    // ---- fantasy ----
    // a candlelit hall of stone: unicase display, icons in broad-nib strokes, apps on hanging banners in four
    // house colours; panels unfurl like a banner and a ticket vanishes in a spell
    greathall: { outline: "banner", button: "banner", slider: "candles", switch: "spellbook", round: 0.5, border: 1, solid: true, display: "Cormorant Unicase", ui: "Goudy Bookletter 1911", track: 1, weight: 700,
        texture: "stone", glyphs: "nib", cursor: "wand", signature: "spell", enter: "unfurl", frame: "banner",
        pip: "banner",
        pieces: ["#a8262a", "#2a4a9a", "#2f7a3a", "#d8a830", "#e8b84a", "#6a5038"] },
    // a dungeon store room: scaled walls, bubbling icons, apps in glass flasks filled with their colour; panels
    // pop like a bubble and a ticket floats up wobbling and pops
    potions: { outline: "flaskneck", button: "flaskneck", slider: "condenser", switch: "cauldron", round: 1.2, border: 1, solid: true, display: "Cormorant Garamond", ui: "Spectral", caps: true, track: 2, weight: 700,
        texture: "scales", glyphs: "bubble", cursor: "cauldron", signature: "popbubble", edge: "straight", enter: "pop",
        frame: "flask", pip: "flask",
        pieces: ["#5ae0a8", "#b8c4c8", "#c86aff", "#ffb03a", "#ff5a6a", "#3ac8ff"] },
    // a burrow under a hill: everything round and soft, moss on the panels, apps behind round doors with a
    // brass knob; a ticket goes up as a smoke ring
    breakfast: { outline: "rounddoor", button: "rounddoor", slider: "smokerings", switch: "kettle", round: 2, border: 2, solid: true, display: "Fraunces 144pt Soft", ui: "EB Garamond", sizes: { small: 13, body: 14, label: 15 }, weight: 600,
        texture: "moss", glyphs: "round", cursor: "pipe", signature: "smokering", frame: "door", pip: "door",
        pieces: ["#3f7a2a", "#e0a040", "#8a5a30", "#c8a060", "#5a8a3a", "#b0442a"] },
    // a desert under two suns: a strange mono display, dunes on every panel, grainy sand icons under twin suns;
    // panels slide in on the wind and a ticket sinks into the sand
    spice: { outline: "dune", button: "dune", slider: "wormsand", switch: "waterflask", round: 0.3, border: 1, solid: true, display: "Major Mono Display", ui: "Barlow Semi Condensed", caps: true, track: 2,
        texture: "dunes", glyphs: "grain", cursor: "hourglass", signature: "sink", edge: "straight", enter: "slide",
        frame: "suns", pip: "sun",
        pieces: ["#f0a030", "#ffd27a", "#4aa8ff", "#c87a3a", "#e8d0a0", "#1450a8"] },
    // an adventurer's map: contour lines, small caps, icons drawn in leaves, apps on shields, hearts for tables;
    // panels drop in and a ticket is cut down with a flash
    wilds: { outline: "tablet", button: "tablet", slider: "bowdraw", switch: "claypot", round: 0.8, border: 2, solid: true, display: "Cormorant SC", ui: "Fraunces 9pt", track: 2, weight: 700,
        texture: "map", glyphs: "leaf", cursor: "compass", signature: "slash", edge: "straight", shadow: "hard", enter: "drop",
        frame: "shield", pip: "heart",
        pieces: ["#2f8a3a", "#e8c040", "#e04a4a", "#4a8ad8", "#8a6a3a", "#f2ecd8"] },
    // ---- hand-painted nature ----
    // a bathhouse at dusk: lacquered red, paper screens, a heavy painted sign face, brush-stroke icons, apps
    // in paper lanterns; panels rise like steam and a ticket drifts off in it
    bathhouse: { outline: "curvedeaves", button: "curvedeaves", slider: "bathtag", switch: "bucket", round: 0.4, border: 2, solid: true, display: "Fraunces 72pt", ui: "Spectral", weight: 900,
        texture: "shoji", glyphs: "brush", cursor: "lantern", signature: "steam", edge: "straight", enter: "rez",
        frame: "lantern", pip: "lantern",
        pieces: ["#c8301e", "#f0c060", "#2a2a2a", "#8ac8c0", "#e8e0d0", "#7a3a28"] },
    // rain on a big leaf: soft round letters, rain on every panel, droplet icons on leaves, acorns for tables;
    // a ticket drifts down like a falling leaf
    forestspirit: { outline: "leafroof", button: "leafroof", slider: "busroute", switch: "spintop", round: 1.8, border: 1, solid: true, display: "Comfortaa", ui: "Nunito", weight: 700,
        texture: "rain", glyphs: "droplet", cursor: "raindrop", signature: "leaffall", enter: "drop", frame: "leaf",
        pip: "acorn",
        pieces: ["#4a9a3a", "#8ab8e0", "#8a6a4a", "#c8a040", "#2f6a2a", "#e8e0c8"] },
    // an island holiday: chunky friendly letters, sand and shells, pebble icons on name tags, a bell for each
    // table; a ticket is buried in the sand
    islandlife: { outline: "awning", button: "awning", slider: "bobber", switch: "fossil", round: 2, border: 2, solid: true, display: "Shantell Sans", ui: "Lexend Deca", weight: 800,
        texture: "sand", glyphs: "pebble", cursor: "shovel", signature: "bury", edge: "straight", enter: "pop",
        frame: "tag", pip: "bell",
        pieces: ["#6ac08a", "#f2c860", "#7ab8e8", "#f0a0a0", "#c8a070", "#f0f0e0"] },
    // a valley farm: wooden planks with a bevel, a handwritten sign, icons in tilled rows on a plank board;
    // a table's crop grows with its use, and a ticket is pulled up like a harvest and tossed in the basket
    valleyfarm: { outline: "greenhouse", button: "greenhouse", slider: "eggtray", switch: "mailbox", round: 0.3, border: 2, bevel: true, solid: true, display: "Dancing Script", ui: "Fraunces 9pt Soft", weight: 700,
        texture: "planks", glyphs: "patch", cursor: "can", signature: "harvest", edge: "straight", shadow: "hard",
        press: "drop", enter: "drop", frame: "plank", pip: "crop",
        pieces: ["#6aa83a", "#e8c060", "#a8743a", "#d86a3a", "#7ab8e0", "#f0e8d0"] },
    // an island park in the rain: park-sign capitals, ferns, faceted icons set in amber, eggs for tables;
    // panels slide in and a ticket shudders with heavy footsteps before it goes
    islandpark: { outline: "cablefence", button: "cablefence", slider: "helix", switch: "goggles",
        round: 0.6, border: 2, solid: true, display: "Oswald", ui: "IBM Plex Sans", caps: true, track: 2, weight: 700,
        texture: "fern", glyphs: "facet", cursor: "egg", signature: "tremor", edge: "straight", shadow: "hard", enter: "slide",
        frame: "amber", pip: "egg",
        pieces: ["#e89020", "#3f7a2a", "#c83a1e", "#e8d050", "#6a5a3a", "#f0ead8"] },
    // ---- sea & snow ----
    // a ship's hold: tarred deck boards, rope along every popup's foot, a chiselled serif, rope-strand icons on
    // rum barrels, a holed coin for each table; a ticket walks the plank
    cursedrum: { outline: "raft", button: "raft", slider: "anchorchain", switch: "chart", round: 0.4, border: 2, solid: true, display: "Junicode", ui: "Spectral", caps: true, track: 2, weight: 700,
        texture: "deck", glyphs: "rope", cursor: "spyglass", signature: "plank", shadow: "hard", enter: "slide", frame: "barrel",
        pip: "medallion",
        pieces: ["#d8a84a", "#8a3a1a", "#3a3a32", "#c8b890", "#6a4a2a", "#a8a8a0"] },
    // a reef: light rippling on every panel, round soft letters, coral icons, apps as fish; panels sweep in on the
    // tide and a ticket is carried off by the current
    reef: { outline: "coral", button: "coral", slider: "current", switch: "clam", round: 1.6, border: 1, solid: true, display: "Fraunces 144pt SuperSoft", ui: "Nunito", weight: 700,
        texture: "caustics", glyphs: "coral", cursor: "fish", signature: "current", edge: "straight", enter: "sweep",
        frame: "fish", pip: "fish",
        pieces: ["#ff8a5a", "#f2c84a", "#3ad0d0", "#ff5a8a", "#8a6ad8", "#f4f4f0"] },
    // the open sea at dawn: a wide airy display like the horizon, a long swell, icons drawn as waves, apps under
    // sail; panels unfurl like a sail and a ticket rides a wave and dives
    wayfinder: { outline: "outrigger", button: "outrigger", slider: "starpath", switch: "clawsail", round: 0.8, border: 1, solid: true, display: "Lexend Zetta", ui: "Lexend", caps: true, weight: 600,
        texture: "swell", glyphs: "wave", cursor: "canoe", signature: "wave", edge: "straight", enter: "unfurl",
        frame: "sail", pip: "wave",
        pieces: ["#0f6aa0", "#ffb46a", "#e8d8b8", "#3aa0d8", "#c8603a", "#f4f4ee"] },
    // an ice palace: glass that stays glass, frost, a thin italic, snowflake icons in blocks of ice; a ticket
    // frosts over and drops like an icicle
    letitsnow: { outline: "frostcurl", button: "frostcurl", slider: "sledrun", switch: "snowman",
        display: "Fraunces 144pt", ui: "Lexend", slant: true, weight: 300,
        texture: "frost", glyphs: "flake", cursor: "snowflake", signature: "freeze", edge: "straight", frame: "ice", pip: "flake",
        pieces: ["#8ad0ff", "#ffffff", "#d8b4ff", "#4a8ad8", "#c8e8ff", "#ff9ab0"] },
    // ---- tv rooms ----
    // a cartoon town: fat outlines and hard shadows, a blue sky with clouds, sprinkle icons on iced donuts;
    // panels boing in and a ticket squashes, stretches and springs off the top
    donutyellow: { outline: "coolingtowers", button: "coolingtowers", slider: "monorail", switch: "saxophone",
        round: 1.4, border: 2, solid: true, display: "Knewave", ui: "Nunito",
        texture: "clouds", glyphs: "sprinkle", cursor: "donut", signature: "boing", edge: "straight", shadow: "hard", enter: "pop",
        frame: "donut", pip: "donut",
        pieces: ["#ff7ab0", "#ffd83a", "#7ac8ff", "#7ad07a", "#ff8a3a", "#f4f2ea"] },
    // a coffee house with a big couch: warm brick, a clean geometric sans over a bookish serif, coffee-bean
    // icons on mugs, a mug for each table filled to its use; a ticket flops down onto the cushions
    orangecouch: { outline: "sofa", button: "sofa", slider: "cuprow", switch: "aptdoor", round: 1, border: 1, solid: true, display: "Jost*", ui: "EB Garamond", sizes: { small: 13, body: 14, label: 15 }, weight: 600,
        texture: "brickwall", glyphs: "bean", cursor: "pour", signature: "flop", frame: "mug", pip: "mug",
        pieces: ["#f28a3a", "#6a3a1e", "#7a2a5a", "#3a7a8a", "#e8c070", "#f6ece0"] },
    // an open-plan office: drop-ceiling tiles, letterhead capitals over typed memos, stapled icons in manila
    // folders, a stack of paper per table; a ticket is filed away in a drawer
    papercompany: { outline: "clipboard", button: "clipboard", slider: "printout", switch: "shredder", round: 0.2, border: 1, solid: true, display: "Lexend Exa", ui: "Courier Prime", weight: 600,
        texture: "ceiling", glyphs: "staple", cursor: "stapler", signature: "file", edge: "straight", enter: "slide",
        frame: "folder", pip: "paper",
        pieces: ["#e8c060", "#3a5a8a", "#d8d2c2", "#a8261e", "#5a8a3a", "#ffe080"] },
    // everything pink: polka dots, a glamorous italic, heart icons in a vanity mirror ringed with bulbs, bows for
    // tables; panels pop and a ticket blows away like a kiss
    dreamhouse: { outline: "vanity", button: "vanity", slider: "lipstick", switch: "compact", round: 2, border: 2, solid: true, display: "Bodoni Moda", ui: "Nunito", slant: true, weight: 800,
        texture: "polka", glyphs: "heart", cursor: "hearts", signature: "kiss", edge: "straight", enter: "pop", frame: "mirror",
        pip: "bow",
        pieces: ["#ff6ab4", "#ffffff", "#ffb4d8", "#c8186e", "#ffd0e8", "#e8c060"] },
    // ---- animated features ----
    // a savanna at sunset: tall grass on every panel, regal capitals, grass-tuft icons under a low sun, a paw
    // print for each table; panels rise like the sun and a ticket sinks with it
    pride: { outline: "prowrock", button: "prowrock", slider: "savanna", switch: "lionhead", round: 0.6, border: 1, solid: true, display: "Cinzel", ui: "Lexend", caps: true, track: 3, weight: 700,
        texture: "grass", glyphs: "tuft", cursor: "sunrise", signature: "sunset", edge: "straight", enter: "rez", frame: "sunset",
        pip: "paw",
        pieces: ["#ff9a3a", "#e8402a", "#f8d050", "#3a2a1a", "#a8c06a", "#7a4a26"] },
    // a toy box in space: glossy plastic, chunky wide capitals, studded icons under a bubble visor, planets for
    // tables; panels pop out of the box and a ticket shakes and blasts off
    spaceranger: { outline: "wings", button: "wings", slider: "jet", switch: "helmet", round: 1.2, border: 2, solid: true, display: "Orbitron", ui: "Nunito", caps: true, track: 2, weight: 900,
        texture: "chevrons", glyphs: "stud", cursor: "rocket", signature: "launch", edge: "straight", shadow: "hard", enter: "pop",
        frame: "visor", pip: "planet",
        pieces: ["#7aea5a", "#a86aff", "#ffffff", "#e8402a", "#3a8aff", "#ffd23a"] },
    // a house carried off by balloons: an open sky with clouds, fat friendly letters, round icons on balloons in
    // every colour, a balloon per table; a ticket drifts up and away
    balloonhouse: { outline: "clapboard", button: "clapboard", slider: "bunch", switch: "balloon", round: 2, border: 1, solid: true, display: "Shrikhand", ui: "Lexend Deca",
        texture: "clouds", glyphs: "bauble", cursor: "balloons", signature: "liftoff", edge: "straight", frame: "balloon",
        pip: "balloon",
        pieces: ["#ff5a6a", "#ffb84a", "#5ac8ff", "#a86ae8", "#7ad06a", "#ffe04a", "#ff8ad0"] },
    // a kitchen in the city at night: white tiles, a copper-warm italic, piped icons in copper pans, a chef's hat
    // per table; panels slide in and a ticket is tossed from the pan
    littlechef: { outline: "copperpot", button: "copperpot", slider: "chop", switch: "shaker", round: 0.3, border: 1, solid: true, display: "Cormorant Infant", ui: "EB Garamond", sizes: { small: 13, body: 14, label: 15 }, slant: true, weight: 700,
        texture: "kitchen", glyphs: "piping", cursor: "whisk", signature: "toss", edge: "straight", enter: "slide", frame: "pan",
        pip: "toque",
        pieces: ["#c8743a", "#f2d47a", "#2a2a5a", "#e8e0d0", "#6a8a3a", "#a8261e"] },
    // ---- tea and service ----
    // a tea house over the city walls: rice paper in a square window frame whose corners step in, a calm old-style
    // serif over a plain humanist face, lotus icons in the house's hand; panels unroll like a hanging scroll and a
    // ticket drifts down like a tea leaf
    teashop: { outline: "lattice", button: "lattice", slider: "abacus", switch: "flowertile", round: 0, border: 1, solid: true, display: "Cormorant Garamond", ui: "Lexend", weight: 600,
        texture: "ricepaper", glyphs: "jasmine", signature: "leaffall", edge: "straight", enter: "unfurl",
        pieces: ["#3a6a4a", "#c83a1e", "#2a6ab8", "#d8c27a", "#b07a2a", "#f6f2e4"] },
    // a restaurant line at service: the bar brushed steel with a rail along its foot, every popup an order ticket
    // with feed holes and a torn-off foot, condensed ticket capitals over a printer's mono, burners for workspaces;
    // panels drop onto the pass and a ticket is cut through like a knife through an onion
    yeschef: { outline: "steelpass", button: "steelpass", slider: "chives", switch: "orderticket", round: 0.3, border: 1, solid: true, display: "Oswald", ui: "IBM Plex Mono", caps: true, track: 1, weight: 600,
        trim: "pass", glyphs: "pass", signature: "slash", edge: "tractor", shadow: "hard", press: "drop", enter: "drop",
        pieces: ["#2a4a8a", "#c82a1e", "#e8b830", "#3a7a3a", "#8a5a3a", "#e8e4d8"] },
    // ---- the next four of the chosen ten: each read apart at real size by its outline (Outline.qml, Surface.kt lookShape) ----
    // a 1930s cartoon: every panel and button inked with a thick black line and a hard black drop (outline and button
    // "inked"), sliders striped like a bendy straw, film grain, a fat soft serif; panels pop in and a ticket bursts
    cupsaucer: { round: 1.4, border: 3, solid: true, display: "Fraunces 144pt SuperSoft", ui: "Nunito", weight: 900,
        texture: "filmgrain", glyphs: "saucer", signature: "popbubble", edge: "straight", shadow: "hard", press: "drop", enter: "pop",
        outline: "inked", button: "inked", slider: "straw",
        pieces: ["#c82a1e", "#2a6ab8", "#e8c060", "#1a1210", "#f0e2c0", "#3a8a4a"] },
    // a playground's games: every panel and button pricked with a needle's dashed line inside its square edge, as a shape
    // is traced in honeycomb candy (outline and button "pricked"), bubbles in the sugar, black geometric capitals,
    // circle, triangle and square for workspaces; panels drop in and a ticket snaps
    dalgona: { round: 0, border: 2, solid: true, display: "Jost*", ui: "Lexend", caps: true, track: 1, weight: 900,
        texture: "honeycomb", glyphs: "candy", signature: "snap", edge: "crenel", enter: "drop",
        outline: "pricked", button: "pricked",
        pieces: ["#e8287a", "#2a8a6a", "#d8a85a", "#1a1a1a", "#f2e8d8", "#f2d21e"] },
    // a small town in autumn: every panel and button roofed like the gazebo on the square (outline and button "gable": the
    // top rising to a ridge), flannel plaid, a bookish serif; panels open like the diner's door and a ticket steams off
    refill: { round: 0.8, border: 1, solid: true, display: "Spectral", ui: "Lexend Deca", weight: 600,
        texture: "plaid", glyphs: "gazebo", signature: "steam", edge: "straight", enter: "door",
        outline: "gable", button: "gable",
        pieces: ["#8a3a2a", "#3a5a3a", "#c8762a", "#6a4a2a", "#f4ead8", "#d8a84a"] },
    // a gentleman thief's calling card: every panel and button thrown at a slant (outline and button "skew": the sides
    // leaning), halftone dots, tall slanted condensed capitals, a jagged ticket end; panels dash in and a ticket flips away
    phantom: { round: 0, border: 2, solid: true, display: "League Gothic", ui: "Barlow Semi Condensed", caps: true, track: 1, slant: true,
        texture: "halftone", glyphs: "calling", signature: "flip", edge: "zig", shadow: "hard", enter: "dash",
        outline: "skew", button: "skew",
        pieces: ["#e8141e", "#f2d21e", "#f4f4f4", "#0e0e0e", "#3a3a3a", "#8a0a10"] },
    // ---- the last four of the chosen ten, read apart the same way ----
    // a towing ship's corridors: every panel and button a bulkhead plate, its four corners chamfered and a rivet in each
    // of a big one's (outline and button "hull"), ribbed hull plating, tall condensed capitals over an old terminal mono, amber
    // lamps on olive; screens warm up like old monitors and a ticket flickers out like a failing light
    shipscat: { round: 0.3, border: 2, solid: true, display: "Antonio", ui: "IBM 3270", caps: true, track: 1, weight: 700,
        texture: "ribs", glyphs: "hull", signature: "flicker", edge: "tractor", shadow: "hard", press: "drop", enter: "crt",
        outline: "hull", button: "hull",
        pieces: ["#e0a63a", "#6f8a6a", "#c9d8b4", "#1c2320", "#c8401e", "#8a8070"] },
    // a severed office floor: every panel and button a curved old monitor screen, its sides bowed out (outline and
    // button "crt"), faint numbers drifting on it, a light terminal mono over a plain grotesk, cold teal on white;
    // panels slide in like the lift doors and a ticket is filed away into its bin
    macrodata: { round: 0.6, border: 1, solid: true, display: "IBM Plex Mono", ui: "IBM Plex Sans", weight: 500, track: 0.5,
        texture: "numbers", glyphs: "bins", signature: "file", edge: "straight", enter: "slide",
        outline: "crt", button: "crt",
        pieces: ["#2e7a6a", "#1e4a4a", "#6a7a72", "#e8ece8", "#d8b84a", "#c8503a"] },
    // a wooden ship held together with tape: every panel and button a round box with tape across two corners (outline
    // and button "taped"), spiral writing on the walls, a hand-drawn face, campfire orange on deep space; panels warp in
    // and a ticket goes down like the sun at the end of the loop
    twentytwo: { round: 1.2, border: 2, solid: true, display: "Shantell Sans", ui: "Nunito", weight: 800,
        texture: "nomai", glyphs: "hearth", signature: "sunset", edge: "zig", enter: "warp",
        outline: "taped", button: "taped",
        pieces: ["#f28a2a", "#4a8ac8", "#e8d8a0", "#3a5a3a", "#8a5a3a", "#0e0e1e"] },
    // a buried kingdom of bugs: every panel and button a carved frame, its corners notched round (outline and button
    // "notched"), a fine rule inside the edge, hand-inked hatching, carved Roman capitals over an old-style
    // book face, pale ink on blue-black; panels unfurl and a ticket sinks into the dark
    hollowroast: { round: 0, border: 1, solid: true, display: "Cinzel", ui: "Linden Hill", track: 1, text: 1.31,
        texture: "hatch", glyphs: "lumen", signature: "sink", edge: "straight", enter: "unfurl", trim: "double",
        outline: "notched", button: "notched",
        pieces: ["#e8ecf0", "#3a5a8a", "#f2d86a", "#6a7a8a", "#0c1018", "#8ab0d8"] },
    // the shaped looks (themes-next10.md): structure first, judged in greyscale, then their colours, props, words and sounds

    // a temple front: panels step up to a flat middle, a rope-bridge slider, a pressure plate that sinks, a route on a map
    templecrumb: { glyphs: "carved", round: 0, border: 2, solid: true, display: "Oswald", ui: "Courier Prime", caps: true, track: 1, weight: 600,
        outline: "stepped", button: "stepped", slider: "bridge", switch: "plate", pip: "route" },
    // a boat: a hull band along every panel's foot, a fishing line with a barrel float, a float that bobs up, a fin in the waves
    biggerboat: { glyphs: "barrel", round: 0.3, border: 2, solid: true, display: "Antonio", ui: "B612", caps: true, track: 1, weight: 700,
        outline: "waterline", button: "waterline", slider: "barrel", switch: "float", pip: "fin" },
    // a suitcase: a handle and two straps, a leather strap with a buckle, a jar lid that turns, luggage labels
    marmalade: { glyphs: "luggage", round: 1, border: 2, solid: true, display: "Fraunces 144pt", ui: "Goudy Bookletter 1911", weight: 700,
        outline: "suitcase", button: "suitcase", slider: "strap", switch: "lid", pip: "label" },
    // a pastry box: a lid band and a string, a funicular up a slant, a desk bell, room keys on a board
    pastrybox: { glyphs: "ribbon", round: 0, border: 1, solid: true, display: "Jost*", ui: "EB Garamond", caps: true, track: 3, weight: 500,
        sizes: { small: 13, body: 14, label: 15 }, outline: "box", button: "box", slider: "funicular", switch: "bell", pip: "keys" },
    // a document: a dog-ear and a staple, a booth shutter, two rubber stamps, a queue of booth windows
    checkpoint: { glyphs: "stamp", round: 0, border: 1, solid: true, display: "League Gothic", ui: "Courier Prime", caps: true, track: 1,
        outline: "dossier", button: "dossier", slider: "shutter", switch: "stamps", pip: "window" },
    // group two, five games (plans/themes-g2-design.md)
    // a gothic window's point over every panel, a branch in leaf, a bud that opens, a sprout
    erdgold: { glyphs: "gilt", round: 0, border: 1, solid: true, display: "Cormorant Unicase", ui: "EB Garamond", track: 1, weight: 600, text: 1.08,
        outline: "ogee", button: "ogee", slider: "bough", switch: "bud", pip: "leaf" },
    // pillars, a red river with its ferry, a coin that turns its face, a pomegranate
    underworld: { glyphs: "marble", round: 0, border: 2, solid: true, display: "Cormorant SC", ui: "Spectral", track: 2, weight: 700,
        outline: "pillars", button: "pillars", slider: "river", switch: "coin", pip: "seeds" },
    // gear teeth, a needle on a scale, a cog door that rolls aside, bottle caps
    vaultbrew: { glyphs: "shelter", round: 0, border: 2, solid: true, display: "Jost*", ui: "IBM Plex Mono", track: 1, weight: 700,
        outline: "cog", button: "cog", slider: "dial", switch: "vault", pip: "cap" },
    // round shoulders, a row of tanks, a blast door, a map's rooms
    powersuit: { glyphs: "visor", round: 0.5, border: 2, solid: true, display: "Orbitron", ui: "Barlow Semi Condensed", figures: "ui", track: 1, weight: 700,
        outline: "pauldron", button: "pauldron", slider: "tanks", switch: "door", pip: "rooms" },
    // a text box in square steps, bars to stop on, a heart that chooses
    determination: { glyphs: "mercy", round: 0, border: 3, solid: true, display: "Departure Mono", ui: "Departure Mono", trim: "double",
        outline: "pixel", button: "pixel", slider: "strike", switch: "choice", pip: "heart" },
    // group three, five games (plans/themes-g3-design.md)
    // paint over the edge with two drips, a roller, a tank that fills, a splat
    inkturf: { glyphs: "wetpaint", round: 0, border: 2, solid: true, display: "Knewave", ui: "Kanit", figures: "all", weight: 500, second: ["#2fd65c", "#3aff6a"], titleGap: 6,
        outline: "splat", button: "splat", slider: "roller", switch: "ink", pip: "splash" },
    // one heavy stroke along the top and down the left, a stroke up to the value, a ring that closes, a blossom
    sumie: { glyphs: "inkwash", round: 0, border: 0, solid: true, display: "Linden Hill", ui: "Goudy Bookletter 1911", track: 1, text: 1.08,
        outline: "brushed", button: "brushed", slider: "stroke", switch: "ring", pip: "blossom" },
    // a slab with a lit top and a shaded side, steps to the value, a path that joins up, a cube
    impossible: { glyphs: "isles", round: 0, border: 0, solid: true, display: "Lexend Exa", ui: "Lexend", figures: "ui", track: 1, weight: 500,
        outline: "block", button: "block", slider: "stairs", switch: "path", pip: "cube" },
    // fence tips, a hose and its nozzle, a gate, webbed prints
    gardenhonk: { glyphs: "hedge", round: 0, border: 2, solid: true, display: "Sniglet", ui: "Nunito", figures: "all", displayFrom: 20, weight: 700,
        outline: "picket", button: "picket", slider: "hose", switch: "gate", pip: "print" },
    // a shell in each upper corner, a glass pipe, a valve wheel, a porthole
    rapture: { glyphs: "deepbrass", round: 0, border: 1, solid: true, display: "Jost*", ui: "Spectral", figures: "ui", caps: true, track: 4, weight: 600,
        outline: "fan", button: "fan", slider: "gauge", switch: "valve", pip: "porthole" },
    // group four, five games (plans/themes-g4-design.md)
    // a slip on a steel rail, a conveyor belt, a burner, a plate
    lineon: { glyphs: "galley", round: 0, border: 1, solid: true, display: "Barlow Condensed", ui: "Barlow Semi Condensed", weight: 700,
        outline: "ticket", button: "ticket", slider: "belt", switch: "hob", pip: "dish" },
    // knobs in four colours, a ball that grows
    rollroast: { glyphs: "scraps", round: 1.4, border: 1, solid: true, display: "Comfortaa", ui: "Nunito", figures: "ui", weight: 700,
        outline: "knobs", button: "knobs", slider: "clump", switch: "ball", pip: "lump" },
    // crystals out of two corners, a rope, a strawberry
    summit: { glyphs: "icefall", round: 0, border: 1, solid: true, display: "Antonio", ui: "Lexend Deca", figures: "ui", caps: true, track: 2, weight: 700,
        outline: "shards", button: "shards", slider: "climb", switch: "crystal", pip: "berry" },
    // a roof, crossed legs, a trail on a map
    lookout: { glyphs: "ranger", round: 0, border: 1, solid: true, display: "League Gothic", ui: "IBM Plex Sans", figures: "ui", caps: true, track: 1,
        outline: "cabin", button: "cabin", slider: "trail", switch: "beacon", pip: "tower" },
    // thin iron and a lantern, a flame that grows
    gaslamp: { glyphs: "nightwatch", round: 0, border: 1, solid: true, display: "Junicode", ui: "EB Garamond", sizes: { small: 13, body: 14, label: 15 }, weight: 600,
        outline: "ironwork", button: "ironwork", slider: "wick", switch: "lantern", pip: "cobble" },
    // group five, five games (plans/themes-g5-batch10.md)
    // a hazard band, three wires, a grille, the red button
    crewshift: { glyphs: "crewship", round: 0, border: 2, solid: true, display: "Lexend Exa", ui: "Lexend", figures: "ui", weight: 700,
        outline: "airlock", button: "airlock", slider: "wires", switch: "vent", pip: "button" },
    // glass over a white hull, floats on a line, a flare
    deepbase: { glyphs: "sealab", round: 1, border: 2, solid: true, display: "Jost*", ui: "B612", weight: 600,
        outline: "dome", button: "dome", slider: "depth", switch: "flare", pip: "pod" },
    // timber, a lasso, swing doors, a wagon wheel
    frontiertown: { glyphs: "frontier", round: 0, border: 1, solid: true, display: "Besley", ui: "Literata", weight: 700,
        outline: "falsefront", button: "falsefront", slider: "lasso", switch: "saloon", pip: "wagon" },
    // card, tape, sweeps and a blip, eyes in a slot
    box: { glyphs: "kraft", round: 0, border: 1, solid: true, display: "Oswald", ui: "IBM Plex Sans Condensed", figures: "ui", caps: true, track: 1, weight: 600,
        outline: "carton", button: "carton", slider: "radar", switch: "lurk", pip: "crate" },
    // a hotel corner in neon, a road, a palm
    sunsetcity: { glyphs: "boulevard", round: 0.4, border: 1, solid: true, display: "Dancing Script", ui: "Jost*", figures: "ui", displayFrom: 18, weight: 700,
        outline: "ledges", button: "ledges", slider: "boulevard", switch: "palm", pip: "sundown" },
    // group six, five games (plans/themes-g6-batch11.md)
    // a pixel shelter, critters in step, a cannon
    invaders: { glyphs: "coinop", round: 0, border: 2, solid: true, display: "Ark Pixel 16px M latin", ui: "Pixel Code", caps: true, track: 1, weight: 700,
        sizes: { small: 11, body: 12, label: 13, title: 16, large: 32, huge: 48, clock: 112 },
        outline: "bunker", button: "bunker", slider: "march", switch: "critter", pip: "cannon" },
    // broken concrete, ivy, a roller shutter, a moth
    overgrown: { glyphs: "thicket", round: 0, border: 1, solid: true, display: "League Gothic", ui: "Barlow Semi Condensed", track: 1, weight: 600,
        outline: "ruin", button: "ruin", slider: "ivy", switch: "rollup", pip: "moth" },
    // a jigsaw's card, its pieces, a top hat, a magnifying glass
    puzzlehat: { glyphs: "riddler", round: 0.5, border: 1, solid: true, display: "Fraunces 72pt", ui: "Literata", figures: "ui", weight: 600,
        outline: "jigsaw", button: "jigsaw", slider: "pieces", switch: "tophat", pip: "riddle" },
    // a cloth on a rod, grass in the wind, a wind chime, maple
    pampas: { glyphs: "reedwind", round: 0, border: 1, solid: true, display: "Cormorant Garamond", ui: "Spectral", weight: 700,
        outline: "noren", button: "noren", slider: "reeds", switch: "chime", pip: "maple" },
    // canvas and spars, flags on a line, a chest, a ship
    tavernsea: { glyphs: "deckhand", round: 0, border: 1, solid: true, display: "Cormorant SC", ui: "EB Garamond", sizes: { small: 13, body: 14, label: 15 }, weight: 700,
        outline: "sailcloth", button: "sailcloth", slider: "pennants", switch: "chest", pip: "galleon" },
    // group seven, five games (plans/themes-g7-batch12.md)
    // clay tiles on plaster, a leap into straw, a hood, a feather
    leapoffaith: { glyphs: "rooftop", round: 0, border: 1, solid: true, display: "Cinzel", ui: "Spectral", weight: 700,
        outline: "rooftile", button: "rooftile", slider: "leap", switch: "hood", pip: "pinion" },
    // a double line, cut corners, slanted facets, a potion, a crystal
    crystalmenu: { glyphs: "crystalcave", round: 0.4, border: 2, solid: true, display: "Cormorant Infant", ui: "IBM Plex Sans", figures: "ui", weight: 700,
        outline: "command", button: "command", slider: "facetbar", switch: "potion", pip: "facetgem" },
    // hide in a frame, a spit over the fire, a tent, meat on the bone
    huntcamp: { glyphs: "huntgear", round: 0.3, border: 1, solid: true, display: "Fraunces 144pt Soft", ui: "Fraunces 9pt Soft", weight: 700,
        outline: "hide", button: "hide", slider: "spit", switch: "tentflap", pip: "haunch" },
    // a steel plate bent open, plugs in a tray, a breaker, a crowbar
    crowbar: { glyphs: "labgrime", round: 0, border: 1, solid: true, display: "Barlow Condensed", ui: "IBM Plex Sans Condensed", caps: true, track: 1, weight: 600,
        outline: "hatchway", button: "hatchway", slider: "conduit", switch: "breaker", pip: "prybar" },
    // leaning boards, wet steps, a small door, a raincoat
    hungryship: { glyphs: "galleydark", round: 0, border: 1, solid: true, display: "Linden Hill", ui: "Literata", weight: 600,
        outline: "crooked", button: "crooked", slider: "footprints", switch: "ajar", pip: "raincoat" },
    // group eight, five games (plans/themes-g8-batch13.md)
    // a mat with cloth ends, rising hits, a headband, its knot
    dojo: { glyphs: "sparring", round: 0, border: 1, solid: true, display: "Kanit", ui: "Barlow Semi Condensed", weight: 700,
        outline: "mat", button: "mat", slider: "combo", switch: "headband", pip: "knot" },
    // a painted wall that peels, a radio's noise, a pocket radio
    ashfog: { glyphs: "foghush", round: 0, border: 1, solid: true, display: "TT2020Base", ui: "IBM Plex Sans Condensed", weight: 400,
        outline: "peeling", button: "peeling", slider: "static", switch: "radio", pip: "handset" },
    // two posts and a beam, a rope with knots, a torch, a pickaxe
    mineshaft: { glyphs: "minegear", round: 0, border: 1, solid: true, display: "Shantell Sans", ui: "Nunito", weight: 700,
        outline: "timbered", button: "timbered", slider: "pitline", switch: "torch", pip: "pickaxe" },
    // thick paint with one ridge of light, a knife's stroke, a necktie
    noirsepia: { glyphs: "paintwall", round: 0, border: 0, solid: true, display: "Cormorant Unicase", ui: "Spectral", weight: 700,
        outline: "impasto", button: "impasto", slider: "smear", switch: "necktie", pip: "cravat" },
    // stone brackets in the upper corners, a whip in waves, a chandelier, a coiled whip
    whiphall: { glyphs: "castlehall", round: 0, border: 1, solid: true, display: "Junicode", ui: "EB Garamond", weight: 700,
        outline: "tracery", button: "tracery", slider: "coils", switch: "chandelier", pip: "lash" },
    // group nine, three games and two films (plans/themes-g9-batch14.md)
    // a steel plate with a firebox slot along its foot, a bed of coal, a furnace door, a stove
    generator: { glyphs: "embergear", round: 0, border: 1, solid: true, display: "Besley", ui: "IBM Plex Sans Condensed", weight: 700,
        outline: "grate", button: "grate", slider: "coalbed", switch: "furnace", pip: "heattower" },
    // a steel beam's two flanges, rain from a ledge, a sluice, a fruit that glows
    slugrain: { glyphs: "drainworks", round: 0, border: 1, solid: true, display: "Antonio", ui: "Barlow Semi Condensed", weight: 700,
        outline: "girder", button: "girder", slider: "downpour", switch: "sluice", pip: "glowfruit" },
    // long and short stones up both sides, embers in ash, a wood pile, a sword in ash
    bonfire: { glyphs: "ashkeep", round: 0, border: 1, solid: true, display: "Cormorant SC", ui: "EB Garamond", weight: 700,
        outline: "quoins", button: "quoins", slider: "embers", switch: "woodpile", pip: "ashsword" },
    // a stone slab with grass on top, small clouds, a windmill, a stone on a cord
    skygarden: { glyphs: "skyruin", round: 0, border: 1, solid: true, display: "Goudy Bookletter 1911", ui: "Nunito", weight: 400,
        outline: "turf", button: "turf", slider: "updraft", switch: "windmill", pip: "skystone" },
    // canvas over hoops, a row of plants, a solar panel, a plant in a tray
    potatofarm: { glyphs: "redfield", round: 0, border: 1, solid: true, display: "Lexend Exa", ui: "Lexend", weight: 600,
        outline: "habitat", button: "habitat", slider: "furrow", switch: "solarwing", pip: "planttray" },
    // group ten, a game and four films (plans/themes-g10-batch15.md)
    // one thick beam, a post through it at each upper corner, a groove in the ice, an axe in a log, a round hall
    frostaxe: { glyphs: "coldhearth", round: 0, border: 1, solid: true, display: "Spectral SC", ui: "Spectral", weight: 700,
        outline: "longhouse", button: "longhouse", slider: "thaw", switch: "throwaxe", pip: "longhall" },
    // a strip of lane wood between two gutters, a rolling ball, a pin, a tumbler with ice
    whiterussian: { glyphs: "lanenight", round: 0, border: 1, solid: true, display: "Shrikhand", ui: "Lexend Deca", weight: 400,
        outline: "lane", button: "lane", slider: "rolling", switch: "ninepin", pip: "lanebowl" },
    // clipped hedges with one gap, a path of equal steps, a key on its hook, a lift with its dial
    hedgemaze: { glyphs: "wintercare", round: 0, border: 1, solid: true, display: "Jost*", ui: "Jost*", weight: 700,
        outline: "hedge", button: "hedge", slider: "maze", switch: "hotelkey", pip: "hallbike" },
    // a pair of blue shutters and a sill, roofs under a broom, an oven, a long loaf
    seabakery: { glyphs: "harbouroven", round: 0, border: 1, solid: true, display: "Fraunces 144pt SuperSoft", ui: "Literata", weight: 600,
        outline: "shutters", button: "shutters", slider: "delivery", switch: "breadoven", pip: "longloaf" },
    // two stacked steamer rings and a low lid, a long noodle, a bowl, a dumpling
    noodledojo: { glyphs: "brothhouse", round: 0, border: 1, solid: true, display: "Sniglet", ui: "Nunito", weight: 400,
        outline: "steamer", button: "steamer", slider: "noodle", switch: "lidbowl", pip: "dumpling" },
    // group eleven, a game, two films and two series (plans/themes-g11.md)
    // a pelt over the top, one shoulder low, a clasp; a long horn filling with mead; a tankard; iron bars and a horned helmet
    nordcrest: { glyphs: "snowinn", round: 0, border: 1, solid: true, display: "Cinzel", ui: "EB Garamond", sizes: { small: 13, body: 14, label: 15 }, weight: 700,
        outline: "pelt", button: "pelt", slider: "meadhorn", switch: "stein", pip: "ironbars" },
    // a bookcase down the right side and a drift of dust; a farm truck trailing dust; a wrist watch; a ring round a black disc
    dustbowl: { glyphs: "farmcoord", round: 0, border: 1, solid: true, display: "Besley", ui: "IBM Plex Sans", weight: 700,
        outline: "shelf", button: "shelf", slider: "dusttrail", switch: "wristwatch", pip: "spacebook" },
    // a steel filing drawer with a card slot and a cup pull; a thread from pin to pin; a desk lamp; a fir in a beam
    truthin: { glyphs: "basementoffice", round: 0, border: 1, solid: true, display: "TT2020Base", ui: "Courier Prime", weight: 400,
        outline: "cabinet", button: "cabinet", slider: "threadpins", switch: "desklamp", pip: "casefile" },
    // a glass travel tube round one corner; hover cars nose to tail; a sleeper's tube; a tube stop
    futurecity: { glyphs: "parceldock", round: 0, border: 1, solid: true, display: "Comfortaa", ui: "Lexend", weight: 700,
        outline: "tube", button: "tube", slider: "hovertraffic", switch: "cryotube", pip: "tubestop" },
    // a chrome bumper with two guards and a blank plate; car paint wiped in circles; a small tree, trimmed; a fence brush
    waxon: { glyphs: "porchdojo", round: 0, border: 1, solid: true, display: "Kanit", ui: "Nunito", weight: 700,
        outline: "bumper", button: "bumper", slider: "waxswirl", switch: "bonsai", pip: "fencebrush" },
    // group twelve, a game, two films and two series (plans/themes-g12.md)
    // a rope round one corner, a steel dart at its end; boards broken in two; a gong; a hat with a steel brim
    kombat: { glyphs: "templeyard", round: 0, border: 1, solid: true, display: "League Gothic", ui: "Barlow Semi Condensed", weight: 400,
        outline: "ropedart", button: "ropedart", slider: "boards", switch: "gong", pip: "brimhat" },
    // stacks of chips at the feet; cards dealt face down; a machine's lever; a vault wheel
    heist: { glyphs: "cashcage", round: 0, border: 1, solid: true, display: "Bodoni Moda", ui: "Jost*", weight: 700,
        outline: "chips", button: "chips", slider: "deal", switch: "slotlever", pip: "vaultwheel" },
    // a camper van's side, its sleeping cab jutting out; blue glass broken small; pan scales; the van itself
    desertblue: { glyphs: "roadsidelab", round: 0, border: 1, solid: true, display: "Antonio", ui: "IBM Plex Sans Condensed", weight: 700,
        outline: "camper", button: "camper", slider: "blueglass", switch: "scales", pip: "campervan" },
    // a low light bar on the top, a door stripe; barrier tape; handcuffs; a plain badge
    precinct: { glyphs: "squadroom", round: 0, border: 1, solid: true, display: "Oswald", ui: "IBM Plex Sans", weight: 600,
        outline: "lightbar", button: "lightbar", slider: "tape", switch: "handcuffs", pip: "badge" },
    // a deck with a tower, its foot sloping in; steam along the rail behind a jet; sunglasses; a jet from above
    flightdeck: { glyphs: "readyroom", round: 0, border: 1, solid: true, display: "Barlow Condensed", ui: "B612", weight: 700,
        outline: "carrier", button: "carrier", slider: "launch", switch: "aviators", pip: "windsock" },
    // group thirteen, a table game, three films and a series (plans/themes-g13.md)
    // a map folded in three, one corner turned over; floor squares walked one by one; a scroll; dice, all blank
    nat20: { glyphs: "tavernkit", round: 0, border: 1, solid: true, display: "Junicode", ui: "Goudy Bookletter 1911", weight: 700,
        outline: "foldmap", button: "foldmap", slider: "squares", switch: "spellscroll", pip: "polydice" },
    // a square air duct along the top, its grille at the corner; office windows lit in pairs; a sprinkler; a lift and a tower
    towereve: { glyphs: "serviceshaft", round: 0, border: 1, solid: true, display: "Oswald", ui: "Barlow Semi Condensed", weight: 600,
        outline: "airduct", button: "airduct", slider: "litfloor", switch: "sprinkler", pip: "hightower" },
    // a kerb stone with a drain in it; rain in the gutter and a paper boat; a manhole cover; a storm lantern
    weallfloat: { glyphs: "oldtown", round: 0, border: 1, solid: true, display: "Besley", ui: "Courier Prime", weight: 700,
        outline: "kerb", button: "kerb", slider: "gutter", switch: "manhole", pip: "stormlantern" },
    // a broken column and its fallen drum; ears of wheat, a small wooden horse; a gate that lifts; a helmet with a grille
    arena: { glyphs: "pithall", round: 0, border: 1, solid: true, display: "Cinzel", ui: "Goudy Bookletter 1911", weight: 700,
        outline: "drums", button: "drums", slider: "wheatrow", switch: "drawgate", pip: "grilledhelm" },
    // a corner flag and the chalk round it; a line drawn on grass; a box of biscuits; a whistle, a boot, a ball
    biscuits: { glyphs: "bootroom", round: 0, border: 1, solid: true, display: "Jost*", ui: "Lexend", weight: 700,
        outline: "cornerflag", button: "cornerflag", slider: "chalkline", switch: "biscuitbox", pip: "leatherball" },
    // group fourteen, two table games, two films and a series (plans/themes-g14.md)
    // a cloth board hung over the corner; a strip of inlay, a bishop; a king that falls; tea, a park table, a knight
    checkmate: { glyphs: "chessclub", round: 0, border: 1, solid: true, display: "Cormorant SC", ui: "EB Garamond", weight: 700,
        outline: "clothboard", button: "clothboard", slider: "inlay", switch: "kingpiece", pip: "knightpiece" },
    // six-sided tiles make the coast; painted sticks laid as a road, an ox cart; a house that grows; clay, ore, a wooded field
    settlers: { glyphs: "harbourtown", round: 0, border: 1, solid: true, display: "Junicode", ui: "Spectral", weight: 700,
        outline: "hexcoast", button: "hexcoast", slider: "roadsticks", switch: "housetown", pip: "hextree" },
    // an armour plate with spikes welded on; a tyre's track in the sand, a tank lorry; a can of chrome spray; a jerrycan, a spare wheel, an engine
    furyroast: { glyphs: "warrigyard", round: 0, border: 1, solid: true, display: "Antonio", ui: "Barlow Semi Condensed", weight: 700,
        outline: "spikeplate", button: "spikeplate", slider: "treadtrack", switch: "spraycan", pip: "ventblock" },
    // a factory's saw-tooth roof, lit from the north; a white racing rail, a horse at full gallop; a whisky glass; a pipe, a saddle, a flat cap
    byorder: { glyphs: "canalworks", round: 0, border: 1, solid: true, display: "League Gothic", ui: "Goudy Bookletter 1911", weight: 400,
        outline: "sawtooth", button: "sawtooth", slider: "racerail", switch: "tumbler", pip: "flatcap" },
    // one clean cut through the card; stones swept of snow, a wooden sandal; a bamboo spout that tips; a lantern in snow, a flask, a sword at rest
    yellowsuit: { glyphs: "snowgarden", round: 0, border: 1, solid: true, display: "Barlow Condensed", ui: "IBM Plex Sans Condensed", weight: 700,
        outline: "cleancut", button: "cleancut", slider: "steppingstones", switch: "bamboospout", pip: "standsword" },
    // group fifteen, a card room, a fantasy road, a ship, a western and a laboratory (plans/themes-g15.md)
    // two cards tucked behind the edge, backs out; chips on edge in a tray, a card with a spade; a card that turns; the suits
    fullhouse: { glyphs: "cardroom", round: 0, border: 1, solid: true, display: "Bodoni Moda", ui: "Literata", weight: 700,
        outline: "tuckedcards", button: "tuckedcards", slider: "chiptray", switch: "holecard", pip: "cardsuits" },
    // a notice board under a narrow shingled ridge; the neck of a lute, a lute; a purse that opens; herbs, a broken tower, two swords
    tossacoin: { glyphs: "bogvillage", round: 0, border: 1, solid: true, display: "Spectral SC", ui: "Literata", weight: 700,
        outline: "noticeboard", button: "noticeboard", slider: "lutestrings", switch: "coinpurse", pip: "twinswords" },
    // padded corridor ribs on the edge, one lit slit; a ship's long spine, its round head; a lens that wakes; a food tray, a lounge chair, a helmet
    podbay: { glyphs: "pearlship", round: 0, border: 1, solid: true, display: "Jost*", ui: "Lexend Deca", weight: 600,
        outline: "paddedribs", button: "paddedribs", slider: "spineship", switch: "redlens", pip: "loungechair" },
    // a sun-baked wall with its beam ends; a belt of cartridges, its buckle; a field gun raised; a spur, a coffee pot, a poncho on a line
    standoff: { glyphs: "dustfort", round: 0, border: 1, solid: true, display: "Besley", ui: "Goudy Bookletter 1911", weight: 700,
        outline: "adobe", button: "adobe", slider: "gunbelt", switch: "fieldgun", pip: "bandedponcho" },
    // a copper coil on the edge, a thin arc; a spark along a rod, a brass ball; an open blade switch; a retort, rubber gloves, a lightning rod
    labspark: { glyphs: "stormtower", round: 0, border: 1, solid: true, display: "Oswald", ui: "Courier Prime", weight: 600,
        outline: "coilmast", button: "coilmast", slider: "arcrod", switch: "knifeswitch", pip: "stormrod" }
};
// ---- props: each world's own objects, standing in for the café's coffee things (drawn as glyphs, blocks.js prop_*).
// emblem: the bar's cup and the cup icon; tool: the hot cup and other tools; battery: what fills with charge;
// money: the beans' name, one and many, and their glyph; cpu, memory, temp, disk: the Back office gauges (the
// world's standard glyph where a slot is left out). The save keeps counting beans; only the words and pictures change.
const props = {
    fallingblocks: { emblem: "prop_tpiece", tool: "prop_lpiece", battery: "prop_ipiece", money: ["line", "lines", "prop_line"], pip: ["prop_tpiece", "prop_lpiece", "prop_ipiece"], counter: "prop_spiece", tray: "prop_opiece", rail: "cartridge" },
    greenrain: { emblem: "prop_pill", tool: "prop_phone", battery: "prop_pod", money: ["bit", "bits", "prop_bit"], cpu: "prop_crt", pip: ["prop_pill"], counter: "prop_handset", tray: "prop_key", rail: "panel" },
    mushroomkingdom: { emblem: "prop_qblock", tool: "prop_shroom", battery: "prop_pipe", money: ["coin", "coins", "prop_coin"], temp: "prop_flower", pip: ["prop_brick"], counter: "prop_greenshell", tray: "prop_flag", rail: "cartridge" },
    blocks: { emblem: "prop_grass", tool: "prop_pickaxe", battery: "prop_bucket", money: ["emerald", "emeralds", "prop_emerald"], disk: "prop_chest", pip: ["prop_turf"], counter: "prop_sword", tray: "prop_torch", rail: "cartridge" },
    pocket: { emblem: "prop_ball", tool: "prop_rod", battery: "prop_potion", money: ["coin", "coins", "prop_coin"], cpu: "prop_console", memory: "prop_cart", temp: "prop_flame", disk: "prop_box", pip: ["prop_egg"], counter: "prop_badge", tray: "prop_bag", rail: "cartridge" },
    powerpellet: { emblem: "prop_cherry", tool: "prop_key", battery: "prop_pearl", money: ["pellet", "pellets", "prop_pellet"], pip: ["prop_pellet"], counter: "prop_strawberry", tray: "prop_apple", rail: "cartridge" },
    blueblur: { emblem: "prop_loop", tool: "prop_shoe", battery: "prop_airbubble", money: ["ring", "rings", "prop_ring"], pip: ["prop_sunflower"], counter: "prop_itembox", tray: "prop_emerald", rail: "cartridge" },
    lightcycle: { emblem: "prop_disc", tool: "prop_cycle", battery: "prop_cell", money: ["bit", "bits", "prop_bit"], cpu: "prop_core", memory: "prop_ram", temp: "prop_heat", disk: "prop_drive", pip: ["prop_chevron"], counter: "prop_joystick", tray: "prop_recognizer", rail: "panel" },
    neonrain: { emblem: "prop_origami", tool: "prop_umbrella", battery: "prop_sake", money: ["credit", "credits", "prop_coin"], pip: ["prop_drop"], counter: "prop_takeout", tray: "prop_lantern", rail: "panel" },
    testchamber: { emblem: "prop_portal", tool: "prop_portalgun", battery: "prop_beaker", money: ["cube", "cubes", "prop_ccube"], pip: ["prop_button"], counter: "prop_radio", tray: "prop_cake", rail: "panel" },
    fluxtime: { emblem: "prop_flux", tool: "prop_hoverboard", battery: "prop_gascan", money: ["gigawatt", "gigawatts", "prop_canister"], pip: ["prop_bolt"], counter: "prop_alarm", tray: "prop_cassette", rail: "panel" },
    trashplanet: { emblem: "prop_boot", tool: "prop_sprout", battery: "prop_battery", money: ["cube", "cubes", "prop_trashcube"], pip: ["prop_bottle"], counter: "prop_tire", tray: "prop_bulb", rail: "tag" },
    hyperspace: { emblem: "prop_saber", tool: "prop_xwing", battery: "prop_powercell", money: ["credit", "credits", "prop_coin"], disk: "prop_station", pip: ["prop_star4"], counter: "prop_planet", tray: "prop_asteroid", rail: "panel" },
    darkside: { emblem: "prop_station", tool: "prop_tie", battery: "prop_redsaber", money: ["credit", "credits", "prop_coin"], pip: ["prop_redcrystal"], counter: "prop_comet", tray: "prop_moon", rail: "panel" },
    frontier: { emblem: "prop_console", tool: "prop_slate", battery: "prop_cell", money: ["credit", "credits", "prop_chit"], cpu: "prop_core", memory: "prop_module", temp: "prop_coil", disk: "prop_disk", pip: ["prop_light"], counter: "prop_panel", tray: "prop_locker", rail: "panel" },
    towelday: { emblem: "prop_towel", tool: "prop_fish", battery: "prop_teacup", money: ["Altairian dollar", "Altairian dollars", "prop_coin"], pip: ["prop_petunia"], counter: "prop_tablet", tray: "prop_bag", rail: "panel" },
    policebox: { emblem: "prop_policebox", tool: "prop_sonic", battery: "prop_hourglass", money: ["jelly baby", "jelly babies", "prop_jellybaby"], pip: ["prop_bowtie"], counter: "prop_oldkey", tray: "prop_fobwatch", rail: "card" },
    upsidedown: { emblem: "prop_lights", tool: "prop_walkie", battery: "prop_bulb", money: ["waffle", "waffles", "prop_waffle"], pip: ["prop_d20"], counter: "prop_flashlight", tray: "prop_cap", rail: "arch" },
    woe: { emblem: "prop_cello", tool: "prop_typewriter", battery: "prop_candle", money: ["coin", "coins", "prop_coin"], pip: ["prop_quill"], counter: "prop_letter", tray: "prop_candelabra", rail: "arch" },
    ghosttour: { emblem: "prop_candelabra", tool: "prop_crystal", battery: "prop_urn", money: ["spirit", "spirits", "prop_wisp"], temp: "prop_candle", pip: ["prop_tombstone"], counter: "prop_bat", tray: "prop_portrait", rail: "arch" },
    slimer: { emblem: "prop_trap", tool: "prop_pke", battery: "prop_ectojar", money: ["drop of slime", "drops of slime", "prop_slime"], pip: ["prop_marshmallow"], counter: "prop_siren", tray: "prop_deskphone", rail: "card" },
    cherrypie: { emblem: "prop_pie", tool: "prop_owl", battery: "prop_preserves", money: ["dime", "dimes", "prop_dime"], pip: ["prop_cherries"], counter: "prop_shake", tray: "prop_basket", rail: "card" },
    greathall: { emblem: "prop_wand", tool: "prop_broom", battery: "prop_goblet", money: ["galleon", "galleons", "prop_galleon"], cpu: "prop_orb", memory: "prop_memchip", temp: "prop_candle", disk: "prop_chest", pip: ["prop_pennant"], counter: "prop_wingball", tray: "prop_cauldron", rail: "scroll" },
    potions: { emblem: "prop_cauldron", tool: "prop_snake", battery: "prop_flask", money: ["sickle", "sickles", "prop_coin"], pip: ["prop_phial"], counter: "prop_spellbook", tray: "prop_mortar", rail: "scroll" },
    breakfast: { emblem: "prop_kettle", tool: "prop_mushroom", battery: "prop_alemug", money: ["silver penny", "silver pennies", "prop_coin"], pip: ["prop_acorn"], counter: "prop_pan", tray: "prop_ring", rail: "scroll" },
    spice: { emblem: "prop_drop", tool: "prop_crysknife", battery: "prop_jug", money: ["measure of spice", "measures of spice", "prop_spice"], pip: ["prop_sun"], counter: "prop_hourglass", tray: "prop_pouch", rail: "scroll" },
    wilds: { emblem: "prop_sword", tool: "prop_shield2", battery: "prop_heart", money: ["rupee", "rupees", "prop_rupee"], pip: ["prop_claypot"], counter: "prop_boomerang", tray: "prop_chest", rail: "scroll" },
    bathhouse: { emblem: "prop_token", tool: "prop_train", battery: "prop_kettle", money: ["gold nugget", "gold nuggets", "prop_nugget"], pip: ["prop_onsen"], counter: "prop_washtub", tray: "prop_bun", rail: "scroll" },
    forestspirit: { emblem: "prop_umbrella", tool: "prop_busstop", battery: "prop_corn", money: ["acorn", "acorns", "prop_acorn"], pip: ["prop_leaf"], counter: "prop_top", tray: "prop_bento", rail: "tag" },
    islandlife: { emblem: "prop_peach", tool: "prop_shovel", battery: "prop_wateringcan", money: ["bell", "bells", "prop_bellbag"], pip: ["prop_tulip"], counter: "prop_net", tray: "prop_shell", rail: "plank" },
    valleyfarm: { emblem: "prop_parsnip", tool: "prop_can", battery: "prop_pail", money: ["gold", "gold", "prop_coin"], pip: ["prop_sprout"], counter: "prop_barn", tray: "prop_corn", rail: "plank" },
    islandpark: { emblem: "prop_volcano", tool: "prop_footprint", battery: "prop_glass", money: ["amber", "amber", "prop_amber"], pip: ["prop_egg"], counter: "prop_bone", tray: "prop_car", rail: "polaroid" },
    cursedrum: { emblem: "prop_compass", tool: "prop_cutlass", battery: "prop_rum", money: ["doubloon", "doubloons", "prop_coin"], pip: ["prop_anchor"], counter: "prop_spyglass", tray: "prop_chest", rail: "scroll" },
    reef: { emblem: "prop_anemone", tool: "prop_mask", battery: "prop_bag", money: ["shell", "shells", "prop_shell"], pip: ["prop_fish"], counter: "prop_starfish", tray: "prop_crab", rail: "plank" },
    wayfinder: { emblem: "prop_spiral", tool: "prop_hook", battery: "prop_coconut", money: ["pearl", "pearls", "prop_pearl"], pip: ["prop_wave"], counter: "prop_oar", tray: "prop_canoe", rail: "plank" },
    letitsnow: { emblem: "prop_tiara", tool: "prop_carrot", battery: "prop_gem", money: ["snowflake", "snowflakes", "prop_snow"], pip: ["prop_icicle"], counter: "prop_mitten", tray: "prop_cocoa", rail: "arch" },
    donutyellow: { emblem: "prop_tv", tool: "prop_hardhat", battery: "prop_barrel", money: ["dollar", "dollars", "prop_bill"], pip: ["prop_donut"], counter: "prop_pin", tray: "prop_couch", rail: "polaroid" },
    orangecouch: { emblem: "prop_sofa", tool: "prop_guitar", battery: "prop_carafe", money: ["tip", "tips", "prop_piggy"], pip: ["prop_mug"], counter: "prop_muffin", tray: "prop_lamp", rail: "card" },
    papercompany: { emblem: "prop_stapler", tool: "prop_clip", battery: "prop_officemug", money: ["Schrute buck", "Schrute bucks", "prop_beet"], pip: ["prop_paper"], counter: "prop_phone", tray: "prop_cabinet", rail: "card" },
    dreamhouse: { emblem: "prop_heel", tool: "prop_car", battery: "prop_perfume", money: ["heart", "hearts", "prop_heart"], pip: ["prop_bow"], counter: "prop_lipstick", tray: "prop_purse", rail: "polaroid" },
    pride: { emblem: "prop_baobab", tool: "prop_tree", battery: "prop_waterpot", money: ["pawprint", "pawprints", "prop_paw"], pip: ["prop_sunrise"], counter: "prop_drum", tray: "prop_tuft", rail: "tag" },
    spaceranger: { emblem: "prop_rocket", tool: "prop_laser", battery: "prop_fueltank", money: ["battery", "batteries", "prop_energycell"], pip: ["prop_star5"], counter: "prop_helmet", tray: "prop_ufo", rail: "panel" },
    balloonhouse: { emblem: "prop_balloonhouse", tool: "prop_cane", battery: "prop_balloon", money: ["badge", "badges", "prop_badge"], pip: ["prop_cloud"], counter: "prop_scrapbook", tray: "prop_mailbox", rail: "polaroid" },
    littlechef: { emblem: "prop_toque", tool: "prop_knife", battery: "prop_pot", money: ["cheese", "cheeses", "prop_wheel"], pip: ["prop_cheese"], counter: "prop_ladle", tray: "prop_mill", rail: "tag" },
    teashop: { emblem: "prop_jasminepot", tool: "prop_teabowl", battery: "prop_caddy", money: ["tea leaf", "tea leaves", "prop_tealeaf"], pip: ["prop_lotus"], counter: "prop_abacus", tray: "prop_lantern", rail: "scroll" },
    yeschef: { emblem: "prop_slip", tool: "prop_tongs", battery: "prop_deli", money: ["cover", "covers", "prop_cloche"], pip: ["prop_burner"], counter: "prop_sidetowel", tray: "prop_squeeze", rail: "tag" },
    cupsaucer: { emblem: "prop_strawcup", tool: "prop_reel", battery: "prop_milkbottle", money: ["sugar cube", "sugar cubes", "prop_sugarcube"], cpu: "prop_alarmclock", memory: "prop_filmstrip", temp: "prop_teapot", disk: "prop_trunk", pip: ["prop_cuppip"], counter: "prop_dice", tray: "prop_sugarbowl", rail: "polaroid" },
    dalgona: { emblem: "prop_dalgona", tool: "prop_ladle", battery: "prop_pigbank", money: ["marble", "marbles", "prop_marble"], cpu: "prop_paengi", memory: "prop_glassbridge", temp: "prop_briquette", disk: "prop_bunks", pip: ["prop_shapecircle", "prop_shapetri", "prop_shapesq"], counter: "prop_ddakji", tray: "prop_lunchbox", rail: "card" },
    refill: { emblem: "prop_bigmug", tool: "prop_book", battery: "prop_dinerpot", money: ["pie", "pies", "prop_pieslice"], cpu: "prop_jukebox", memory: "prop_catalog", temp: "prop_thermos", disk: "prop_record", pip: ["prop_gazebo"], counter: "prop_aframe", tray: "prop_basket", rail: "tag" },
    phantom: { emblem: "prop_domino", tool: "prop_grapple", battery: "prop_siphon", money: ["jewel", "jewels", "prop_jewel"], cpu: "prop_pocketwatch", memory: "prop_safe", temp: "prop_smokebomb", disk: "prop_swag", pip: ["prop_jagcard"], counter: "prop_tophat", tray: "prop_attache", rail: "card" },
    shipscat: { emblem: "prop_carrier", tool: "prop_tracker", battery: "prop_pod", money: ["share", "shares", "prop_sharechit"], cpu: "prop_terminal", memory: "prop_tapereels", temp: "prop_valve", disk: "prop_blackbox", pip: ["prop_blip"], counter: "prop_dipbird", tray: "prop_helmet", rail: "panel" },
    macrodata: { emblem: "prop_mdr", tool: "prop_trackball", battery: "prop_bin", money: ["finger trap", "finger traps", "prop_fingertrap"], cpu: "prop_deskpod", memory: "prop_keycard", temp: "prop_thermostat", disk: "prop_lift", pip: ["prop_bins"], counter: "prop_melonbar", tray: "prop_waffle", rail: "card" },
    twentytwo: { emblem: "prop_mallowstick", tool: "prop_banjo", battery: "prop_oxtank", money: ["marshmallow", "marshmallows", "prop_mallow"], cpu: "prop_scout", memory: "prop_spiraltext", temp: "prop_campfire", disk: "prop_woodship", pip: ["prop_tinyplanet"], counter: "prop_hourglass", tray: "prop_mallowbag", rail: "plank" },
    hollowroast: { emblem: "prop_bugjar", tool: "prop_quill", battery: "prop_vessel", money: ["shard", "shards", "prop_shard"], cpu: "prop_stagbell", memory: "prop_foldmap", temp: "prop_hotspring", disk: "prop_bench", pip: ["prop_lumafly"], counter: "prop_lamppost", tray: "prop_gate", rail: "arch" },
    // the shaped looks' own things (HouseLooks.js: carved, barrel, luggage, ribbon, stamp); their gauges keep the house hand's
    templecrumb: { emblem: "prop_idolpot", tool: "prop_torch", battery: "prop_sandbag", money: ["relic", "relics", "prop_relic"], counter: "prop_tablet", tray: "prop_temple", rail: "scroll" },
    biggerboat: { emblem: "prop_barrel", tool: "prop_lifering", battery: "prop_jerrycan", money: ["fish", "fish", "prop_catch"], counter: "prop_porthole", tray: "prop_boat", rail: "plank" },
    marmalade: { emblem: "prop_jar", tool: "prop_tag", battery: "prop_case", money: ["orange", "oranges", "prop_orange"], counter: "prop_stationclock", tray: "prop_hat", rail: "tag" },
    pastrybox: { emblem: "prop_boxes", tool: "prop_deskbell", battery: "prop_cablecar", money: ["pastry", "pastries", "prop_choux"], counter: "prop_roomkey", tray: "prop_pillbox", rail: "arch" },
    checkpoint: { emblem: "prop_stamp", tool: "prop_passport", battery: "prop_inkpot", money: ["credit", "credits", "prop_credit"], counter: "prop_booth", tray: "prop_drawer", rail: "card" },
    erdgold: { emblem: "prop_goldtree", tool: "prop_longsword", battery: "prop_flask", money: ["sliver", "slivers", "prop_goldshard"], counter: "prop_waystone", tray: "prop_chest", rail: "arch" },
    underworld: { emblem: "prop_crest", tool: "prop_bident", battery: "prop_amphora", money: ["obol", "obols", "prop_obol"], counter: "prop_lyre", tray: "prop_ferry", rail: "scroll" },
    vaultbrew: { emblem: "prop_shelter", tool: "prop_spanner", battery: "prop_powercell", money: ["bottle cap", "bottle caps", "prop_crimpcap"], counter: "prop_wireless", tray: "prop_lunchtin", rail: "plank" },
    powersuit: { emblem: "prop_divehelm", tool: "prop_grapple", battery: "prop_airtank", money: ["spore", "spores", "prop_spore"], counter: "prop_mapscreen", tray: "prop_crate", rail: "card" },
    determination: { emblem: "prop_spark", tool: "prop_twig", battery: "prop_heartcell", money: ["button", "buttons", "prop_button"], counter: "prop_signpost", tray: "prop_carton", rail: "card" },
    inkturf: { emblem: "prop_paintroller", tool: "prop_widebrush", battery: "prop_inktank", money: ["drop", "drops", "prop_inkdrop"], counter: "prop_turfflag", tray: "prop_paintbucket", rail: "tag" },
    sumie: { emblem: "prop_inkbrush", tool: "prop_foldfan", battery: "prop_gourd", money: ["petal", "petals", "prop_petalfive"], counter: "prop_hangscroll", tray: "prop_inkstone", rail: "scroll" },
    impossible: { emblem: "prop_onionspire", tool: "prop_handcrank", battery: "prop_glasslamp", money: ["tile", "tiles", "prop_isocube"], counter: "prop_oddgate", tray: "prop_twindrawer", rail: "card" },
    gardenhonk: { emblem: "prop_rosecan", tool: "prop_trowel", battery: "prop_teaflask", money: ["carrot", "carrots", "prop_pulledcarrot"], counter: "prop_lawnsign", tray: "prop_picnicbasket", rail: "plank" },
    rapture: { emblem: "prop_sealight", tool: "prop_handtorch", battery: "prop_glasscell", money: ["token", "tokens", "prop_shelltoken"], counter: "prop_domeradio", tray: "prop_bathysphere", rail: "arch" },
    lineon: { emblem: "prop_stockpot", tool: "prop_cleaver", battery: "prop_extinguisher", money: ["onion", "onions", "prop_onionbulb"], counter: "prop_orderslip", tray: "prop_fryingpan", rail: "tag" },
    rollroast: { emblem: "prop_stickyball", tool: "prop_pencilstub", battery: "prop_sweetjar", money: ["marble", "marbles", "prop_glassmarble"], counter: "prop_toyhouse", tray: "prop_toychest", rail: "cartridge" },
    summit: { emblem: "prop_iceaxe", tool: "prop_carabiner", battery: "prop_snowflask", money: ["berry", "berries", "prop_wildberry"], counter: "prop_peakflag", tray: "prop_basecamp", rail: "card" },
    lookout: { emblem: "prop_watchcabin", tool: "prop_fieldradio", battery: "prop_fieldcanteen", money: ["cone", "cones", "prop_fircone"], counter: "prop_trailpost", tray: "prop_rucksack", rail: "plank" },
    gaslamp: { emblem: "prop_streetlamp", tool: "prop_handbell", battery: "prop_lampoil", money: ["match", "matches", "prop_litmatch"], counter: "prop_innsign", tray: "prop_doctorbag", rail: "arch" },
    crewshift: { emblem: "prop_callbutton", tool: "prop_wirecutter", battery: "prop_fuelcan", money: ["vote", "votes", "prop_voteslip"], counter: "prop_meettable", tray: "prop_floorvent", rail: "panel" },
    deepbase: { emblem: "prop_minisub", tool: "prop_handflare", battery: "prop_airbottle", money: ["crystal", "crystals", "prop_seacrystal"], counter: "prop_floatbeacon", tray: "prop_seacase", rail: "card" },
    frontiertown: { emblem: "prop_widehat", tool: "prop_horseshoe", battery: "prop_oillamp", money: ["poker chip", "poker chips", "prop_pokerchip"], counter: "prop_swingdoors", tray: "prop_saddlebags", rail: "plank" },
    box: { emblem: "prop_lurkbox", tool: "prop_tapegun", battery: "prop_rationtin", money: ["label", "labels", "prop_parcellabel"], counter: "prop_sacktruck", tray: "prop_openflaps", rail: "tag" },
    sunsetcity: { emblem: "prop_palmdusk", tool: "prop_brickphone", battery: "prop_sundowner", money: ["mixtape", "mixtapes", "prop_mixtape"], counter: "prop_motelsign", tray: "prop_opentop", rail: "polaroid" },
    invaders: { emblem: "prop_blockcritter", tool: "prop_ballstick", battery: "prop_blockcell", money: ["token", "tokens", "prop_arcadetoken"], counter: "prop_arcadebox", tray: "prop_coindoor", rail: "card" },
    overgrown: { emblem: "prop_leafmoth", tool: "prop_angletorch", battery: "prop_rainbarrel", money: ["bottle cap", "bottle caps", "prop_crowncap"], counter: "prop_ivyshutter", tray: "prop_trailpack", rail: "plank" },
    puzzlehat: { emblem: "prop_silkhat", tool: "prop_readglass", battery: "prop_inkvial", money: ["riddle coin", "riddle coins", "prop_riddlecoin"], counter: "prop_standtrunk", tray: "prop_puzzlebox", rail: "card" },
    pampas: { emblem: "prop_maplesun", tool: "prop_glasschime", battery: "prop_ricegourd", money: ["old coin", "old coins", "prop_holecoin"], counter: "prop_stonelamp", tray: "prop_lacquerbox", rail: "tag" },
    tavernsea: { emblem: "prop_onesail", tool: "prop_brasstube", battery: "prop_notebottle", money: ["doubloon", "doubloons", "prop_doubloon"], counter: "prop_tavernboard", tray: "prop_seachest", rail: "plank" },
    leapoffaith: { emblem: "prop_haycart", tool: "prop_eagleplume", battery: "prop_strawflask", money: ["florin", "florins", "prop_towercoin"], counter: "prop_belltower", tray: "prop_tilestack", rail: "arch" },
    crystalmenu: { emblem: "prop_crystalspire", tool: "prop_partyblade", battery: "prop_etherflask", money: ["cut coin", "cut coins", "prop_facetcoin"], counter: "prop_restcrystal", tray: "prop_gemchest", rail: "card" },
    huntcamp: { emblem: "prop_roastspit", tool: "prop_fieldknife", battery: "prop_waterskin", money: ["fang", "fangs", "prop_fangcord"], counter: "prop_huntboard", tray: "prop_supplybox", rail: "tag" },
    crowbar: { emblem: "prop_prybar", tool: "prop_wheelvalve", battery: "prop_wallcharger", money: ["day pass", "day passes", "prop_clippass"], counter: "prop_snackmachine", tray: "prop_slatcrate", rail: "panel" },
    hungryship: { emblem: "prop_yellowcoat", tool: "prop_flintlighter", battery: "prop_giantpot", money: ["old key", "old keys", "prop_cabinkey"], counter: "prop_highchair", tray: "prop_ropedcase", rail: "plank" },
    dojo: { emblem: "prop_armpost", tool: "prop_sparglove", battery: "prop_dipperpail", money: ["square coin", "square coins", "prop_squarecoin"], counter: "prop_heavybag", tray: "prop_foldedgi", rail: "panel" },
    ashfog: { emblem: "prop_roadpost", tool: "prop_pocketlamp", battery: "prop_carbattery", money: ["room tag", "room tags", "prop_roomtag"], counter: "prop_payphone", tray: "prop_firstaid", rail: "tag" },
    mineshaft: { emblem: "prop_orecart", tool: "prop_rockpick", battery: "prop_pitlamp", money: ["rough gem", "rough gems", "prop_rawgem"], counter: "prop_windlass", tray: "prop_lootsack", rail: "plank" },
    noirsepia: { emblem: "prop_easel", tool: "prop_paletteknife", battery: "prop_brushjar", money: ["tram ticket", "tram tickets", "prop_tramticket"], counter: "prop_tapedeck", tray: "prop_clipledger", rail: "card" },
    whiphall: { emblem: "prop_sconce", tool: "prop_coiledwhip", battery: "prop_silverewer", money: ["crown piece", "crown pieces", "prop_crownpiece"], counter: "prop_longclock", tray: "prop_ironcoffer", rail: "arch" },
    generator: { emblem: "prop_heatcore", tool: "prop_coalshovel", battery: "prop_coalhopper", money: ["ration slip", "ration slips", "prop_rationslip"], counter: "prop_warmhorn", tray: "prop_supplysled", rail: "panel" },
    slugrain: { emblem: "prop_lampfruit", tool: "prop_rebarspear", battery: "prop_raincistern", money: ["dull pearl", "dull pearls", "prop_greypearl"], counter: "prop_raingauge", tray: "prop_shelterhatch", rail: "panel" },
    bonfire: { emblem: "prop_restfire", tool: "prop_dungeonkey", battery: "prop_emberflask", money: ["iron ring", "iron rings", "prop_ironring"], counter: "prop_wallbell", tray: "prop_kindling", rail: "arch" },
    skygarden: { emblem: "prop_skyisle", tool: "prop_flygoggles", battery: "prop_liftballoon", money: ["old coin", "old coins", "prop_oldcoin"], counter: "prop_windvane", tray: "prop_airsatchel", rail: "plank" },
    potatofarm: { emblem: "prop_growtray", tool: "prop_handtrowel", battery: "prop_oxycylinder", money: ["potato", "potatoes", "prop_spud"], counter: "prop_signaldish", tray: "prop_samplecase", rail: "tag" },
    frostaxe: { emblem: "prop_warmhearth", tool: "prop_frostaxe", battery: "prop_fatlamp", money: ["hack silver", "hack silver", "prop_hacksilver"], counter: "prop_horncup", tray: "prop_furpack", rail: "plank" },
    whiterussian: { emblem: "prop_lanedeck", tool: "prop_shoebrush", battery: "prop_creamjug", money: ["league chip", "league chips", "prop_leaguechip"], counter: "prop_shoedesk", tray: "prop_ballreturn", rail: "panel" },
    hedgemaze: { emblem: "prop_snowhotel", tool: "prop_lawnmallet", battery: "prop_oldboiler", money: ["hotel token", "hotel tokens", "prop_hoteltoken"], counter: "prop_keyrack", tray: "prop_topiary", rail: "panel" },
    seabakery: { emblem: "prop_harbourshop", tool: "prop_doorbroom", battery: "prop_flourjar", money: ["sugar biscuit", "sugar biscuits", "prop_sugarbiscuit"], counter: "prop_shopscale", tray: "prop_stringparcel", rail: "plank" },
    noodledojo: { emblem: "prop_steamstack", tool: "prop_rollpin", battery: "prop_brothpot", money: ["peach", "peaches", "prop_goldpeach"], counter: "prop_papernlamp", tray: "prop_ricesack", rail: "arch" },
    nordcrest: { emblem: "prop_passhouse", tool: "prop_forgehammer", battery: "prop_redbottle", money: ["mountain coin", "mountain coins", "prop_septcoin"], counter: "prop_cheesewheel", tray: "prop_ironchest", rail: "scroll" },
    dustbowl: { emblem: "prop_dustfarm", tool: "prop_fieldspanner", battery: "prop_fuelcell", money: ["seed packet", "seed packets", "prop_seedpacket"], counter: "prop_booklean", tray: "prop_farmradio", rail: "polaroid" },
    truthin: { emblem: "prop_radiomast", tool: "prop_penlight", battery: "prop_taperoll", money: ["phone coin", "phone coins", "prop_phonecoin"], counter: "prop_indexbox", tray: "prop_boardpins", rail: "card" },
    futurecity: { emblem: "prop_domecity", tool: "prop_parcelgun", battery: "prop_ionjar", money: ["fare chip", "fare chips", "prop_farechip"], counter: "prop_slipcounter", tray: "prop_parcelcart", rail: "cartridge" },
    waxon: { emblem: "prop_porchhouse", tool: "prop_waxmitt", battery: "prop_waxtin", money: ["trophy", "trophies", "prop_trophycup"], counter: "prop_paintpail", tray: "prop_beltfold", rail: "tag" },
    kombat: { emblem: "prop_templegate", tool: "prop_trainpost", battery: "prop_brazier", money: ["temple coin", "temple coins", "prop_templecoin"], counter: "prop_drumstand", tray: "prop_boardstack", rail: "plank" },
    heist: { emblem: "prop_casinofront", tool: "prop_stethoscope", battery: "prop_duffel", money: ["house chip", "house chips", "prop_housechip"], counter: "prop_cashwindow", tray: "prop_chiprack", rail: "card" },
    desertblue: { emblem: "prop_desertmesa", tool: "prop_rubberglove", battery: "prop_gasbottle", money: ["roll of notes", "rolls of notes", "prop_noteroll"], counter: "prop_coolbox", tray: "prop_glasstray", rail: "cartridge" },
    precinct: { emblem: "prop_stationhouse", tool: "prop_whistle", battery: "prop_watercooler", money: ["meter coin", "meter coins", "prop_metercoin"], counter: "prop_caseboard", tray: "prop_evidencebag", rail: "tag" },
    flightdeck: { emblem: "prop_deckisland", tool: "prop_eardefender", battery: "prop_droptank", money: ["mess token", "mess tokens", "prop_messtoken"], counter: "prop_decktable", tray: "prop_gearlocker", rail: "panel" },
    nat20: { emblem: "prop_dungeondoor", tool: "prop_twinaxe", battery: "prop_healingdraught", money: ["gold piece", "gold pieces", "prop_goldpiece"], counter: "prop_mastersscreen", tray: "prop_lootchest", rail: "card" },
    towereve: { emblem: "prop_liftdoors", tool: "prop_radiohandset", battery: "prop_detonatorcell", money: ["bearer bond", "bearer bonds", "prop_bearerbond"], counter: "prop_securitydesk", tray: "prop_duffelbag", rail: "panel" },
    weallfloat: { emblem: "prop_boardedhouse", tool: "prop_slingshot", battery: "prop_pockettorch", money: ["fairground token", "fairground tokens", "prop_balloontoken"], counter: "prop_kidsbike", tray: "prop_bikebasket", rail: "tag" },
    arena: { emblem: "prop_arcadewall", tool: "prop_shortblade", battery: "prop_wateramphora", money: ["bone token", "bone tokens", "prop_bonetoken"], counter: "prop_boxseat", tray: "prop_weaponrack", rail: "plank" },
    biscuits: { emblem: "prop_terracestand", tool: "prop_tacticsboard", battery: "prop_drinkscrate", money: ["raffle ticket", "raffle tickets", "prop_raffleticket"], counter: "prop_staffmug", tray: "prop_kitbench", rail: "card" },
    checkmate: { emblem: "prop_foldingboard", tool: "prop_tourneyclock", battery: "prop_teasamovar", money: ["brass pawn", "brass pawns", "prop_brasspawn"], counter: "prop_clubtable", tray: "prop_piecebox", rail: "plank" },
    settlers: { emblem: "prop_palisadegate", tool: "prop_claytrowel", battery: "prop_grainsilo", money: ["sheaf", "sheaves", "prop_sheaftoken"], counter: "prop_harbourstall", tray: "prop_cargocrane", rail: "tag" },
    furyroast: { emblem: "prop_scrapgate", tool: "prop_boltcutter", battery: "prop_fueldrum", money: ["bullet cap", "bullet caps", "prop_bulletcap"], counter: "prop_drumrig", tray: "prop_toolroll", rail: "panel" },
    byorder: { emblem: "prop_yardarch", tool: "prop_smithhammer", battery: "prop_gasmantle", money: ["betting slip", "betting slips", "prop_racingslip"], counter: "prop_snugbar", tray: "prop_coalscoop", rail: "card" },
    yellowsuit: { emblem: "prop_gardengate", tool: "prop_whetstone", battery: "prop_snowbarrel", money: ["pierced coin", "pierced coins", "prop_piercedcoin"], counter: "prop_lowtable", tray: "prop_scrolltray", rail: "scroll" },
    fullhouse: { emblem: "prop_paddeddoor", tool: "prop_dealingshoe", battery: "prop_tablelight", money: ["table plaque", "table plaques", "prop_tableplaque"], counter: "prop_ovaltable", tray: "prop_chipcase", rail: "card" },
    tossacoin: { emblem: "prop_stilthut", tool: "prop_silverdagger", battery: "prop_herbphial", money: ["silver mark", "silver marks", "prop_silvermark"], counter: "prop_herbrack", tray: "prop_pannierpair", rail: "tag" },
    podbay: { emblem: "prop_sixhatch", tool: "prop_panelkey", battery: "prop_sleeppod", money: ["punched card", "punched cards", "prop_punchedcard"], counter: "prop_ringconsole", tray: "prop_strawtray", rail: "panel" },
    standoff: { emblem: "prop_missionarch", tool: "prop_diggingspade", battery: "prop_powderkeg", money: ["gold sack", "gold sacks", "prop_goldsack"], counter: "prop_bivouacfire", tray: "prop_bedroll", rail: "plank" },
    labspark: { emblem: "prop_towerdoor", tool: "prop_crucibletongs", battery: "prop_leydenjar", money: ["wire spool", "wire spools", "prop_wirespool"], counter: "prop_apparatusbench", tray: "prop_tuberack", rail: "cartridge" }
};
// ---- words: each world's own idiom where the café had its own (the lock's door sign, the day and night hours, the
// power menu, Keep awake), never a franchise's catchphrase or a character's name. Theme.word(key, plain) reads them; a
// world without a key gets the plain word. Per world: lock sign [lead, word], unlock [lead, word], light and dark
// ("… from"), the power menu's title, Keep awake's name and Material icon, then the power menu's six notes (lock,
// suspend, log out, reboot, Windows, shut down).
function vocab(lock, lockWord, unlock, unlockWord, light, dark, power, awake, awakeIcon, notes) {
    return { lockLead: lock, lockWord, unlockLead: unlock, unlockWord, lightFrom: light, darkFrom: dark, power, awake, awakeIcon, notes };
}
const words = {
    fallingblocks: vocab("Game", "Paused", "Next", "round", "Day well from", "Night well from", "Game over?", "No gravity", "grid_view", ["hold piece", "soft drop", "leave the well", "new round", "other well", "top out"]),
    greenrain: vocab("Signal", "Cut", "Welcome back,", "operator", "Daylight from", "Night shift from", "Exit", "Stay connected", "terminal", ["hang up", "go dark", "log off", "reload", "other line", "pull the plug"]),
    mushroomkingdom: vocab("Course", "Paused", "Back on", "course", "Day course from", "Night course from", "Exit course", "Star power", "star", ["save block", "warp to sleep", "leave course", "restart", "warp pipe", "game over"]),
    blocks: vocab("Night", "Falls", "Morning,", "miner", "Day from", "Night falls at", "Leave world", "No sleeping", "wb_sunny", ["chest shut", "sleep in bed", "save and quit", "respawn", "other world", "quit game"]),
    pocket: vocab("Taking a", "Rest", "Back on the", "road", "Morning from", "Evening from", "Save and rest", "Keep exploring", "explore", ["save first", "rest at the inn", "leave town", "heal up", "other region", "save and quit"]),
    powerpellet: vocab("Game", "Paused", "Player one", "ready", "Day maze from", "Night maze from", "Insert coin", "Power up", "bolt", ["pause", "attract mode", "cash out", "next level", "other cabinet", "game over"]),
    blueblur: vocab("Too", "Slow", "Back up to", "speed", "Day zone from", "Night zone from", "Brake", "Keep running", "speed", ["checkpoint", "catch a breath", "leave zone", "restart act", "other zone", "full stop"]),
    lightcycle: vocab("Grid", "Locked", "User", "recognised", "Grid lit from", "Grid dark from", "Derez", "Stay on the grid", "grid_on", ["lock grid", "idle cycle", "exit grid", "recompile", "other system", "derez"]),
    neonrain: vocab("Shutters", "Down", "Back in the", "rain", "Smog day from", "Neon night from", "Power down", "Stay wired", "electric_bolt", ["shutters down", "dream a bit", "check out", "reboot", "off-world", "power down"]),
    testchamber: vocab("Test", "Paused", "Testing", "resumes", "Chamber lit from", "After hours from", "End testing", "Keep testing", "science", ["seal chamber", "stasis", "leave facility", "reset test", "other wing", "shut down"]),
    fluxtime: vocab("Time", "Frozen", "Right on", "time", "Daytime from", "Night-time from", "Set the clock", "Keep the flux on", "bolt", ["park it", "skip a night", "leave town", "jump again", "other timeline", "switch off"]),
    trashplanet: vocab("Compacting", "Paused", "Back to", "work", "Dusty day from", "Dusk from", "Power down", "Keep compacting", "recycling", ["lid shut", "solar nap", "roll home", "restart", "other heap", "full stop"]),
    hyperspace: vocab("Ship", "Docked", "Cleared for", "launch", "Daylight from", "Deep space from", "Drop out", "Stay in hyperspace", "rocket_launch", ["dock", "cryo nap", "leave ship", "jump again", "other galaxy", "power down"]),
    darkside: vocab("Station", "Sealed", "Welcome back,", "commander", "Day cycle from", "Night cycle from", "Stand down", "Stay on watch", "shield", ["seal", "stand by", "leave the bridge", "restart", "other fleet", "shut down"]),
    frontier: vocab("Bridge", "Secured", "Welcome aboard,", "captain", "Day watch from", "Night watch from", "All stop", "Stay on duty", "radar", ["secure", "stasis", "leave the bridge", "reinitialise", "other ship", "all stop"]),
    towelday: vocab("Out to", "Lunch", "Hello again,", "hitchhiker", "Lunchtime from", "Teatime from", "Thumb out", "Keep the towel", "public", ["towel on", "nap", "thumb a ride", "start again", "other planet", "switch off"]),
    policebox: vocab("Doors", "Shut", "Off we", "go", "Earth day from", "Earth night from", "Dematerialise", "Keep travelling", "schedule", ["doors shut", "drift", "step outside", "regenerate", "other time", "power down"]),
    upsidedown: vocab("Lights", "Off", "Lights", "on", "Bike rides from", "Strings lit from", "Over and out", "Keep the lights on", "lightbulb", ["door locked", "sleepover", "ride home", "start over", "other side", "over and out"]),
    woe: vocab("Do not", "Disturb", "Unfortunately,", "you're back", "Gloom lifts at", "Gloom falls at", "Retire", "No rest", "nights_stay", ["locked", "brief rest", "depart", "begin again", "elsewhere", "the end"]),
    ghosttour: vocab("Haunting", "Paused", "Boo,", "you're back", "Daylight from", "Witching hour from", "Give up the ghost", "Keep haunting", "nightlight", ["seal the crypt", "rest in peace", "vanish", "rise again", "other realm", "fade away"]),
    slimer: vocab("Containment", "On", "Back on", "call", "Day shift from", "Night shift from", "Clock out", "On call", "warning", ["contain", "firehouse nap", "clock out", "reset the pack", "other district", "power down"]),
    cherrypie: vocab("Station", "Closed", "Morning,", "agent", "Mill shift from", "Night owls from", "Close the case", "Stay on the case", "forest", ["file locked", "dream on", "leave town", "new lead", "the lodge", "case closed"]),
    greathall: vocab("Lights", "Out", "Good", "morning", "Day lessons from", "Curfew from", "Leave the hall", "Midnight oil", "auto_stories", ["door charmed shut", "to the dorm", "leave the hall", "fresh start", "other house", "snuff candles"]),
    potions: vocab("Cauldron", "Cooling", "Back to", "the cauldron", "Day class from", "Night class from", "Douse the fire", "Keep simmering", "science", ["stopper it", "sleeping draught", "leave dungeon", "new batch", "other dungeon", "douse the fire"]),
    breakfast: vocab("Round door", "Shut", "Good", "morning", "Elevenses from", "Supper from", "Off to bed", "One more meal", "restaurant", ["door shut", "snooze", "off on a trip", "start afresh", "next burrow", "pipe out"]),
    spice: vocab("Shield", "Up", "Back on", "the sand", "Sunrise from", "Cold night from", "Leave the dune", "Stay awake", "landscape", ["seal the suit", "sleep in shade", "leave the sietch", "new harvest", "other world", "still"]),
    wilds: vocab("Resting by", "the fire", "Rise", "and roam", "Dawn from", "Nightfall from", "Rest", "Keep exploring", "explore", ["shrine sealed", "sleep till dawn", "leave", "wake anew", "other land", "lay down sword"]),
    bathhouse: vocab("Bath", "Closed", "Welcome,", "guest", "Lanterns out from", "Lanterns lit from", "Close the baths", "Night shift", "hot_tub", ["door shut", "nap on the mats", "leave", "fresh water", "other bank", "close"]),
    forestspirit: vocab("Forest", "Asleep", "The forest", "wakes", "Sunshine from", "Moonlight from", "Go home", "Wait for the bus", "forest", ["gate shut", "nap on a leaf", "walk home", "sprout again", "other path", "rest"]),
    islandlife: vocab("Gone", "Fishing", "Welcome", "home", "Morning from", "Evening from", "Head home", "Stay up late", "beach_access", ["door locked", "hammock nap", "catch the plane", "new day", "other island", "goodnight"]),
    valleyfarm: vocab("Farm", "Closed", "Good", "morning", "Rooster from", "Lamps lit from", "Go to bed", "One more day", "agriculture", ["barn shut", "save and sleep", "leave the valley", "new season", "other farm", "pass out"]),
    islandpark: vocab("Gates", "Locked", "Welcome to", "the park", "Park open from", "Fences live from", "Shut the gates", "Keep the power on", "fence", ["gates shut", "rest in the jeep", "leave the park", "reset paddocks", "other island", "power down"]),
    cursedrum: vocab("Ship", "Anchored", "All hands", "on deck", "Day watch from", "Night watch from", "Abandon ship", "No shore leave", "sailing", ["batten down", "swing a hammock", "go ashore", "weigh anchor", "other port", "sink her"]),
    reef: vocab("Resting", "at depth", "Up for", "air", "Sunlit water from", "Deep water from", "Surface", "Stay submerged", "scuba_diving", ["shell shut", "drift", "swim off", "new tide", "other reef", "surface"]),
    wayfinder: vocab("Canoe", "Beached", "Back to", "the sea", "Sun up from", "Stars out from", "Beach the canoe", "Keep sailing", "sailing", ["beached", "drift at sea", "go ashore", "new voyage", "other island", "drop the sail"]),
    letitsnow: vocab("Snowed", "In", "Thawed", "out", "Sunny slopes from", "Snowfall from", "Freeze", "Stay frosty", "ac_unit", ["snowed in", "hibernate", "leave the castle", "new snow", "other slope", "freeze"]),
    donutyellow: vocab("Plant", "Closed", "Back at", "work", "Day shift from", "Night shift from", "Clock out", "No napping on shift", "factory", ["lunch break", "nap at the desk", "clock out", "new shift", "bowling night", "go home"]),
    orangecouch: vocab("Couch", "Taken", "Your couch is", "free", "Morning shift from", "Evening shift from", "Leave", "One more episode", "weekend", ["saved seat", "couch nap", "head home", "start the day", "across the hall", "lamps off"]),
    papercompany: vocab("Out of", "Office", "Back at", "your desk", "Office hours from", "After hours from", "Leave the office", "Overtime", "work", ["desk locked", "quick nap", "clock out", "new day", "other branch", "turn off"]),
    dreamhouse: vocab("Doors", "Locked", "Welcome", "home", "Day look from", "Night look from", "Lamps off", "Stay fabulous", "favorite", ["doors locked", "beauty sleep", "head out", "fresh look", "other house", "lamps off"]),
    pride: vocab("Pride", "Asleep", "The sun", "rises", "Sunrise from", "Sundown from", "Rest", "Keep watch", "wb_twilight", ["den shut", "nap in the shade", "leave the rock", "new dawn", "other land", "sleep"]),
    spaceranger: vocab("Mission", "Paused", "Mission", "resumed", "Day mission from", "Night mission from", "Return to base", "Stay on mission", "rocket_launch", ["helmet on", "hypersleep", "back to the box", "relaunch", "other planet", "power down"]),
    balloonhouse: vocab("Landed", "For now", "Up and", "away", "Clear skies from", "Stars out from", "Land", "Stay aloft", "air", ["door shut", "float a bit", "step off", "launch again", "other sky", "land"]),
    littlechef: vocab("Kitchen", "Closed", "Kitchen", "open", "Lunch from", "Dinner from", "Close the kitchen", "Keep cooking", "soup_kitchen", ["cover the pot", "rest the dough", "leave the kitchen", "new dishes", "other kitchen", "ovens off"]),
    teashop: vocab("Tea", "Steeping", "Welcome back,", "guest", "Morning tea from", "Evening tea from", "Leave the tea house", "Another pot", "emoji_food_beverage", ["cup covered", "nap by the pond", "take a walk", "new leaves", "other city", "lanterns out"]),
    yeschef: vocab("Kitchen", "Closed", "Yes,", "chef", "Lunch service from", "Dinner service from", "Close the line", "Double shift", "skillet", ["wrap the station", "staff meal", "clock out", "reset the line", "other kitchen", "kill the burners"]),
    cupsaucer: vocab("Reel", "Paused", "And we're", "rolling", "Matinee from", "Late show from", "Roll the credits", "One more reel", "movie", ["reel stopped", "intermission", "leave the show", "rewind", "other picture", "the end"]),
    dalgona: vocab("Game", "Paused", "Player", "returns", "Day games from", "Night games from", "Leave the game", "One more round", "videogame_asset", ["dorm locked", "bunk down", "walk away", "next round", "other game", "game over"]),
    refill: vocab("Shop", "Closed", "Back in", "town", "Town wakes at", "Town sleeps at", "Leave town", "All-nighter", "local_library", ["sign flipped", "nap on the couch", "drive to the city", "fresh start", "other town", "porch light off"]),
    phantom: vocab("Mask", "Off", "Welcome back,", "thief", "Daylight from", "After dark from", "Leave the hideout", "Stay on the heist", "theater_comedy", ["hideout locked", "lie low", "slip away", "new heist", "other world", "vanish"]),
    shipscat: vocab("Hyper", "Sleep", "Crew", "revived", "Ship day from", "Ship night from", "Abandon ship", "Lamps on", "radar", ["airlock sealed", "hypersleep", "leave the ship", "restart the ship", "other vessel", "self-destruct"]),
    macrodata: vocab("Floor", "Severed", "Welcome back,", "refiner", "Shift starts at", "Lights dim at", "Clock out", "Keep refining", "dataset", ["desk locked", "break room", "leave the floor", "new quarter", "other department", "power down the floor"]),
    twentytwo: vocab("Fire", "Banked", "Back at", "camp", "Sunrise from", "Stars out from", "Leave the system", "One more loop", "local_fire_department", ["fire banked", "nap by the fire", "launch", "new loop", "other planet", "supernova"]),
    hollowroast: vocab("Bench", "Rest", "Back from the", "deep", "Lamplight from", "Darkness from", "Leave the kingdom", "Keep the lantern lit", "emoji_objects", ["bench rest", "dream", "leave the caverns", "wake again", "other kingdom", "lantern out"]),
    templecrumb: vocab("Temple", "Sealed", "Back from the", "dig", "Sun up from", "Torchlight from", "Leave the temple", "Torch lit", "local_fire_department", ["seal the door", "rest at camp", "leave the dig", "dig again", "other site", "bury the temple"]),
    biggerboat: vocab("Boat", "Moored", "Back on", "deck", "Daylight from", "Night watch from", "Back to shore", "Stay on watch", "sailing", ["drop anchor", "below deck", "go ashore", "cast off again", "other harbour", "scuttle"]),
    marmalade: vocab("Case", "Shut", "Welcome", "home", "Daytime from", "Bedtime from", "Leave the station", "Stay up late", "nightlight", ["lock the case", "nap on the train", "step off", "next train", "other platform", "last stop"]),
    pastrybox: vocab("Desk", "Closed", "Welcome,", "guest", "Day service from", "Night service from", "Check out", "Room service", "room_service", ["do not disturb", "turn down", "check out", "check in again", "other hotel", "close the hotel"]),
    checkpoint: vocab("Booth", "Closed", "Papers", "in order", "Day shift from", "Night shift from", "End the shift", "Stay on duty", "badge", ["shutter down", "break", "clock out", "next in line", "other booth", "close the border"]),
    erdgold: vocab("Leaves", "Settle", "Back under the", "tree", "Gold light from", "Dusk from", "Leave the plains", "Keep the glow", "park", ["rest by the tree", "doze in the grass", "ride on", "rise again", "other road", "let the leaves fall"]),
    underworld: vocab("River", "Crossed", "Back from", "below", "Torches up from", "Embers from", "Leave the halls", "Keep the fires fed", "local_fire_department", ["bar the gate", "doze by the river", "take the ferry", "try again", "other hall", "put the fires out"]),
    vaultbrew: vocab("Door", "Sealed", "Welcome back,", "neighbour", "Lamps up from", "Lamps low from", "Leave the shelter", "Generator on", "bolt", ["seal the door", "bunk down", "go outside", "new fuse", "other shelter", "last one out"]),
    powersuit: vocab("Hatch", "Closed", "Suit", "ready", "Glow up from", "Glow down from", "Leave the cavern", "Keep tanks full", "bolt", ["close the hatch", "rest in the suit", "surface", "dive again", "other cavern", "power down"]),
    determination: vocab("Taking a", "Breather", "Still", "here", "Lights on from", "Lights off from", "Walk away", "Stay awake", "favorite", ["close the door", "nap on the floor", "walk away", "try once more", "other room", "switch it off"]),
    inkturf: vocab("Paint", "Drying", "Fresh", "coat", "Bright ink from", "Dark ink from", "Rinse the brushes", "Keep it wet", "format_paint", ["let it dry", "lie down in the wet", "leave the turf", "roll again", "other team", "cap the tanks"]),
    sumie: vocab("Brush", "Rests", "The sun", "is up", "Morning paper from", "Night ink from", "Roll up the scroll", "Keep the ink wet", "brush", ["cover the stone", "sit under the branch", "leave the table", "a new sheet", "other painter", "wash the brush"]),
    impossible: vocab("Path", "Folded", "The path", "joins", "Pale stone from", "Violet hour from", "Leave the tower", "Keep it turning", "stairs", ["fold the path", "rest on the steps", "step off", "turn it again", "other traveller", "let the tower sink"]),
    gardenhonk: vocab("Garden", "Closed", "The gate", "is open", "Gardening from", "Bedtime from", "Leave the garden", "Stay on the lawn", "grass", ["shut the gate", "tuck the beak in", "waddle off", "start over", "other garden", "lock up the garden"]),
    rapture: vocab("Airlock", "Sealed", "Pressure", "is good", "Lamps up from", "Deep water from", "Leave the city", "Pumps on", "water_drop", ["seal the airlock", "drift a while", "surface", "restart the pumps", "other quarters", "shut the city down"]),
    lineon: vocab("Kitchen", "Closed", "Orders", "up", "Lunch rush from", "Late shift from", "Hang up the apron", "Keep the hob on", "local_fire_department", ["bar the pantry", "sit on the flour", "leave the pass", "fire it again", "other cook", "kill the gas"]),
    rollroast: vocab("The ball", "Rests", "Rolling", "again", "Bright rug from", "Night sky from", "Let it roll away", "Keep it rolling", "sports_baseball", ["park the ball", "nap on the pile", "roll off", "start small again", "other roller", "send it to the stars"]),
    summit: vocab("Camp", "Asleep", "One more", "ledge", "Snow light from", "Aurora from", "Climb down", "Hold on", "landscape", ["zip the tent", "rest on the ledge", "climb down", "try the jump again", "other climber", "bury the fire"]),
    lookout: vocab("Radio", "Silent", "The tower", "is manned", "Golden hour from", "After dusk from", "Leave the tower", "Keep watch", "visibility", ["lock the hatch", "doze in the chair", "hike out", "call in again", "other lookout", "close for the season"]),
    gaslamp: vocab("The bell", "Is still", "The lamp", "is lit", "Grey morning from", "Lamps lit from", "Go back indoors", "Sit up tonight", "local_fire_department", ["bolt the door", "rest by the lamp", "slip away", "wake again", "other hunter", "put out the lamps"]),
    crewshift: vocab("The doors", "Sealed", "All crew", "on board", "Lights up from", "Lights low from", "Leave the ship", "Reactor on", "bolt", ["seal the doors", "sleep in the pod", "step off", "restart the ship", "other crew", "cut the power"]),
    deepbase: vocab("The hatch", "Closed", "Welcome back,", "diver", "Shallow light from", "Deep dark from", "Go up for air", "Lamps on", "scuba_diving", ["close the hatch", "float a while", "swim up", "refill the tanks", "other diver", "shut the base"]),
    frontiertown: vocab("The doors", "Barred", "The town", "is awake", "High noon from", "Campfire from", "Ride out", "Keep the fire up", "local_fire_department", ["bar the doors", "nap on the porch", "ride off", "saddle up again", "other rider", "board up the town"]),
    box: vocab("The box", "Is empty", "Coast", "is clear", "Day shift from", "Night shift from", "Fold it up", "Keep still", "visibility", ["duck under", "nap in the box", "sneak out", "fresh box", "other box", "fold it flat"]),
    sunsetcity: vocab("The car", "Is locked", "The strip", "is open", "Pool light from", "Neon from", "Leave the strip", "Drive all night", "wb_twilight", ["lock the car", "doze by the pool", "head home", "rewind the tape", "other driver", "switch off the neon"]),
    invaders: vocab("The shelter", "Is shut", "Cannon", "at the ready", "Screen light from", "Dark screen from", "Leave the game", "Hold the line", "videogame_asset", ["lower the shutter", "pause the wave", "leave the arcade", "next wave", "other player", "pull the plug"]),
    overgrown: vocab("The gate", "Barred", "The path", "is clear", "Green light from", "Torchlight from", "Leave the ruins", "Keep a torch lit", "flashlight_on", ["bar the gate", "rest in the grass", "move on", "start the generator", "other traveller", "let the ivy win"]),
    puzzlehat: vocab("The case", "Is closed", "A riddle", "is waiting", "Parlour light from", "Gaslight from", "Close the book", "Think it over", "extension", ["lock the drawer", "sleep on it", "close the case", "start over", "other solver", "clear the table"]),
    pampas: vocab("The doorway", "Is shut", "The wind", "is up", "Morning mist from", "Lanterns from", "Follow the wind", "Sit by the fire", "air", ["draw the cloth", "rest in the reeds", "ride on", "wake with the wind", "other rider", "let the fire die"]),
    tavernsea: vocab("The hatch", "Is shut", "All hands", "on deck", "Fair wind from", "Lanterns lit from", "Row ashore", "Keep the watch", "sailing", ["lock the chest", "doze in a hammock", "row ashore", "raise the anchor", "other sailor", "drop the anchor"]),
    leapoffaith: vocab("The rooftops", "Are quiet", "The street", "is below", "Sun on the tiles", "Lanterns from", "Climb down", "Keep the lookout", "wb_sunny", ["pull up the hood", "nap in the hay", "slip away", "climb again", "other rooftop", "bar the shutters"]),
    crystalmenu: vocab("The party", "Is resting", "Your turn", "is up", "Dawn over the inn", "Moonrise from", "Leave the party", "Stay on watch", "diamond", ["close the menu", "sleep at the inn", "part ways", "try once more", "other world", "end the quest"]),
    huntcamp: vocab("The camp", "Is asleep", "Fresh tracks", "ahead", "Sunup over camp", "Embers from", "Break camp", "Feed the fire", "local_fire_department", ["tie the flap", "doze by the fire", "head home", "set out again", "other hunter", "put out the fire"]),
    crowbar: vocab("The hatch", "Is sealed", "The door", "gives way", "Work lights from", "Night shift from", "Leave the lab", "Keep the lights on", "bolt", ["seal the hatch", "take a break", "clock out", "flip the breaker", "other sector", "cut the power"]),
    hungryship: vocab("The door", "Creaks shut", "Tiptoe", "back in", "Grey light from", "Dark below from", "Sneak off", "Keep the flame", "visibility", ["hide in a case", "curl up small", "sneak away", "wake up again", "other cabin", "snuff the flame"]),
    dojo: vocab("The dojo", "Is closed", "The mat", "is free", "Morning drill from", "Evening bout from", "Bow and leave", "Keep your guard", "bolt", ["loosen the wraps", "rest on the mat", "bow out", "one more round", "other fighter", "close the dojo"]),
    ashfog: vocab("The town", "Is silent", "Footsteps", "come closer", "Pale light from", "Fog rolls in from", "Leave the town", "Keep the radio on", "visibility", ["switch off the light", "sit on a bench", "walk out of town", "follow the road", "other visitor", "pull the shutters"]),
    mineshaft: vocab("The mine", "Is closed", "The cart", "is rolling", "Daylight down to", "Torches lit from", "Climb out", "Keep the torch lit", "local_fire_department", ["drop the pickaxe", "nap by the cart", "climb out", "go back down", "other digger", "seal the shaft"]),
    noirsepia: vocab("The case", "Is on hold", "A new thought", "turns up", "Grey dawn from", "Street lamps from", "Close the notebook", "Stay sharp", "visibility", ["lock the hotel room", "doze in the chair", "walk to the pier", "start over", "other detective", "end the shift"]),
    whiphall: vocab("The castle", "Is asleep", "The hall", "is lit", "Cock crow from", "Candles lit from", "Leave the hall", "Keep the candles", "local_fire_department", ["bolt the gate", "sleep in the tower", "ride off", "storm the gate", "other heir", "snuff the candles"]),
    generator: vocab("The furnace", "Is banked", "The horn", "calls the shift", "Pale sun until", "Night shift from", "Leave the city", "Keep the fire fed", "local_fire_department", ["bar the workshop", "warm up by the stove", "leave with the sled", "relight the furnace", "other stoker", "put the fire out"]),
    slugrain: vocab("The shelter", "Is shut", "The rain", "is coming", "Dry until", "Rain due from", "Leave the shelter", "Stay out of the rain", "umbrella", ["shut the hatch", "curl up", "crawl out", "wait for the rain", "other crawler", "flood the pipes"]),
    bonfire: vocab("The bonfire", "Has burned down", "Embers", "still glow", "Grey light from", "Embers glow from", "Leave the fire", "Sit by the fire", "local_fire_department", ["bar the gate", "rest at the fire", "travel on", "try once more", "other wanderer", "let it burn out"]),
    skygarden: vocab("The garden", "Lies in cloud", "A light wind", "lifts the kite", "Clear sky from", "First stars from", "Fly home", "Keep turning", "air", ["lock the garden gate", "nap in the grass", "fly home", "catch the next wind", "other flyer", "tie down the kite"]),
    potatofarm: vocab("The habitat", "Is sealed", "The plants", "want water", "Red dawn from", "Blue dusk from", "Leave the farm", "Lamps stay on", "potted_plant", ["seal the airlock", "sleep in the tent", "drive the rover", "plant again", "other farmer", "power down"]),
    frostaxe: vocab("The hall", "Is barred", "The ravens", "are restless", "Pale light from", "Long night from", "Leave the hall", "Keep the watch", "ac_unit", ["bar the hall door", "sleep by the hearth", "row home", "wake the hall again", "other traveller", "bank the fire"]),
    whiterussian: vocab("The lanes", "Are closed", "Your lane", "is free", "House lights from", "Lane lights from", "Hang up the shoes", "One more frame", "nightlife", ["lock the shoe desk", "nap on the rug", "leave the league", "set the pins again", "other bowler", "switch off the lanes"]),
    hedgemaze: vocab("The hotel", "Is shut for winter", "The caretaker", "is typing", "Snow light from", "Hall lamps from", "Leave the hotel", "Stay all winter", "ac_unit", ["lock the front doors", "nap in the lobby", "check out", "fire up the boiler", "other guest", "close for the season"]),
    seabakery: vocab("The bakery", "Is shut", "A parcel", "is ready to fly", "Sea light from", "Harbour lights from", "Fly home", "Keep baking", "bakery_dining", ["pull the shutters", "nap in the attic", "fly home", "sweep and open again", "other baker", "let the oven cool"]),
    noodledojo: vocab("The noodle shop", "Has sold out", "The broth", "is ready", "Peach light from", "Paper lamps from", "Hang up the apron", "Keep it simmering", "ramen_dining", ["bar the kitchen", "nap on the sacks", "bow and go home", "train again", "other student", "cover the pots"]),
    nordcrest: vocab("The inn", "Is barred", "The bard", "is out of songs", "Pass light from", "Hearth light from", "Leave the inn", "One more round", "sports_bar", ["bar the inn door", "nap by the fire", "ride north", "relight the hearth", "other wanderer", "bank the coals"]),
    dustbowl: vocab("The farmhouse", "Is shuttered", "The dust", "is settling", "Field light from", "Star light from", "Leave the farm", "Stay a while", "agriculture", ["close the shutters", "nap upstairs", "drive off", "restart the truck", "other farmer", "shut it all off"]),
    truthin: vocab("The office", "Is locked", "A file", "has gone missing", "Window light from", "Desk lamp from", "Leave the basement", "Keep digging", "folder_open", ["lock the office", "nap at the desk", "hand in the badge", "open the file again", "other agent", "switch off the lamp"]),
    futurecity: vocab("The dock", "Is closed", "A parcel", "is late again", "Blue sky from", "City lights from", "Take the tube home", "One more delivery", "local_shipping", ["shut the dock", "nap in the tube", "quit the crew", "restart the ship", "other courier", "power down"]),
    waxon: vocab("The garage", "Is shut", "The fence", "is still wet", "Porch light from", "Garage light from", "Hang up the belt", "Once more", "self_improvement", ["close the garage", "nap on the porch", "bow and leave", "start from the top", "other student", "switch the light off"]),
    kombat: vocab("The gate", "Is barred", "The gong", "is still", "Torch light from", "Ember light from", "Leave the yard", "One more round", "sports_martial_arts", ["bar the gate", "rest on the steps", "bow and leave", "strike the gong", "other fighter", "put out the fires"]),
    heist: vocab("The cage", "Is locked", "The dealer", "is shuffling", "House lights from", "Table lamps from", "Cash out", "One more hand", "casino", ["lock the cage", "sit this one out", "walk away clean", "deal again", "other player", "cut the power"]),
    desertblue: vocab("The van", "Is locked up", "The batch", "is cooling", "Desert sun from", "Cabin light from", "Drive away", "Stay parked", "rv_hookup", ["lock the van", "nap in the cab", "leave the desert", "start the engine", "other partner", "shut off the burner"]),
    precinct: vocab("The squad room", "Is closed", "The case", "is going cold", "Morning shift from", "Night shift from", "End the shift", "Work a double", "local_police", ["lock the evidence", "nap in the back room", "hand in the radio", "reopen the case", "other detective", "last one out"]),
    flightdeck: vocab("The deck", "Is clear", "The crew", "is on the ground", "Sunrise from", "Deck lights from", "Call it a day", "One more flight", "flight_takeoff", ["close the canopy", "stand by", "leave the ship", "go around", "other pilot", "cut the engines"]),
    nat20: vocab("The dungeon door", "Is barred", "The table", "is thinking", "Inn morning from", "Lantern light from", "Pack up the table", "One more room", "casino", ["bar the door", "take a long rest", "end the session", "roll again", "other adventurer", "lantern out"]),
    towereve: vocab("The building", "Is locked down", "The party", "is upstairs", "Office lights from", "Night lights from", "Leave the building", "Check one more floor", "apartment", ["seal the doors", "hide in the vent", "go home early", "ride the lift again", "other guest", "cut the power"]),
    weallfloat: vocab("The old house", "Is boarded up", "The rain", "has stopped", "Grey morning from", "Storm light from", "Ride home", "One more dare", "water_drop", ["board it up", "wait out the storm", "ride home", "go back down", "other friend", "put lantern out"]),
    arena: vocab("The gate", "Is down", "The crowd", "is waiting", "Noon sun from", "Torches from", "Walk out free", "One more fight", "stadium", ["drop the gate", "rest in the shade", "leave the arena", "step out again", "other fighter", "put torches out"]),
    biscuits: vocab("The office", "Is shut", "The team", "is on the bus", "Training from", "Floodlights from", "Head home", "Extra time", "sports_soccer", ["lock the boot room", "sit on the bench", "blow full time", "kick off again", "other coach", "floodlights off"]),
    checkmate: vocab("The game", "Is adjourned", "Your clock", "is running", "Park bench from", "Club lamps from", "Shake hands", "One more game", "grid_on", ["adjourn the game", "rest the pieces", "resign politely", "set up again", "other player", "lamps out"]),
    settlers: vocab("The harbour", "Is closed", "The road", "is open", "Harvest sun from", "Hearth light from", "Pack up the board", "One more trade", "agriculture", ["close the harbour", "let the fields rest", "leave the island", "deal again", "other settler", "put the hearth out"]),
    furyroast: vocab("The gates", "Are chained", "The engine", "is warm", "Dust and sun from", "Headlights from", "Cut the engine", "Drive all night", "local_fire_department", ["chain the gates", "rest by the rig", "walk home", "start her up again", "other driver", "headlights off"]),
    byorder: vocab("The yard", "Is shut", "The boss", "is expecting you", "Race day from", "Gaslight from", "Close the works", "Keep the fires in", "factory", ["shut the yard", "bank the fires", "leave by the canal", "open up again", "other brother", "turn the gas down"]),
    yellowsuit: vocab("The garden", "Is silent", "The list", "is waiting", "Snow light from", "Lanterns from", "Sheathe the sword", "Stay until dawn", "sports_martial_arts", ["slide the door shut", "kneel a while", "cross off a name", "walk in again", "other student", "blow out lanterns"]),
    fullhouse: vocab("The table", "Is closed", "The deal", "is yours", "Window light from", "Table lamps from", "Cash in and go", "One more hand", "casino", ["lock the card room", "sit this one out", "leave the table", "shuffle again", "other player", "lamps off"]),
    tossacoin: vocab("The road", "Is too dark", "The notice", "is still up", "Marsh light from", "Campfire from", "Make camp", "Ride on tonight", "music_note", ["bar the door", "rest by the fire", "leave the village", "saddle up again", "other traveller", "bury the fire"]),
    podbay: vocab("The bay", "Is sealed", "The crew", "is awake", "Full panels from", "Dimmed panels from", "Begin the long sleep", "Stand the watch", "rocket_launch", ["seal the bay", "drift a while", "leave the ship", "start the ring again", "other pilot", "panels dark"]),
    standoff: vocab("The fort", "Is quiet", "The sun", "is high", "High sun from", "Firelight from", "Ride into the dusk", "Hold the stare", "wb_sunny", ["bar the gate", "rest in the shade", "ride out", "ride in again", "other stranger", "smother the fire"]),
    labspark: vocab("The tower", "Is locked", "The storm", "is close", "Grey daylight from", "Gaslight from", "Pull the switch up", "Wait for the bolt", "bolt", ["lock the tower", "let it cool", "go down the stairs", "charge it again", "other professor", "pull the switch"])
};
// each world's sound family (assets/sounds/<family>/, made by dev/make-sounds.py); none plays the house's own
const soundFamilies = {
    blip: ["fallingblocks", "mushroomkingdom", "blocks", "pocket", "powerpellet", "blueblur"],
    synth: ["greenrain", "lightcycle", "neonrain", "testchamber", "fluxtime", "trashplanet", "hyperspace", "darkside", "frontier", "towelday", "policebox", "spaceranger", "phantom", "shipscat", "macrodata"],
    spooky: ["upsidedown", "woe", "ghosttour", "slimer", "cherrypie"],
    chime: ["greathall", "potions", "letitsnow", "hollowroast"],
    wood: ["wilds", "bathhouse", "forestspirit", "islandlife", "valleyfarm", "islandpark", "breakfast", "spice", "cursedrum", "teashop", "refill", "twentytwo"],
    bubble: ["reef", "wayfinder"],
    // the shaped looks, one family each (themes-next10.md): a stone grind, two low notes and a splash, a whistle and a latch,
    // a desk bell and a lid set down, a stamp's thud and a drawer
    stone: ["templecrumb"], deck: ["biggerboat"], platform: ["marmalade"], lobby: ["pastrybox"], booth: ["checkpoint"],
    // group two: a low horn over a held fifth, leaves in the wind; a plucked lyre and a stone door; a relay, a hiss of air
    // and a steel door; a sonar note in a wide cave; short square blips
    grove: ["erdgold"], styx: ["underworld"], bunker: ["vaultbrew"], cavern: ["powersuit"], blips: ["determination"],
    // group three: wet slaps and drops; a plucked silk string and a wood block; soft bells climbing; a gate, a bicycle
    // horn far off; a ship's bell under water
    slosh: ["inkturf"], koto: ["sumie"], isle: ["impossible"], yard: ["gardenhonk"], abyss: ["rapture"],
    // group four: pans and a pass bell; wooden toys tumbling; ice ringing; a radio among the trees; iron and a far church bell
    pans: ["lineon"], toybox: ["rollroast"], glacier: ["summit"], ridge: ["lookout"], cobble: ["gaslamp"],
    // group five: a panel's beeps; bubbles and a sonar; spurs, a struck triangle; paper and tape; a soft old synthesiser
    bulkhead: ["crewshift"], seabed: ["deepbase"], spurs: ["frontiertown"], carton: ["box"], neonwave: ["sunsetcity"],
    // group six: square-wave steps; leaves and a low string; a parlour piano and a clock; a glass bell in the wind; a squeezebox and rope
    arcade: ["invaders"], creepers: ["overgrown"], parlour: ["puzzlehat"], windbell: ["pampas"], squeezebox: ["tavernsea"],
    // group seven: a lute and a far bell; a cursor and a glass harp; a skin drum and a horn; a steel plate and a relay; creaking boards and a music box
    claylute: ["leapoffaith"], menuglass: ["crystalmenu"], huntdrum: ["huntcamp"], sparkgap: ["crowbar"], creakdeck: ["hungryship"],
    // group eight: a wood clapper and a drum; a radio between stations; a pick on rock and its echo; a piano in the next room; an organ and a small bell
    matwood: ["dojo"], fogradio: ["ashfog"], shaftpick: ["mineshaft"], oilkeys: ["noirsepia"], hallorgan: ["whiphall"],
    // group nine: a steam horn and a shovel; drops in a pipe; a low choir and embers; a wooden flute in the wind; an air lock and a soft beep
    steamhorn: ["generator"], wetpipes: ["slugrain"], lowchoir: ["bonfire"], windflute: ["skygarden"], airhiss: ["potatofarm"],
    // group ten: a low horn over snow; a ball on boards and pins; typewriter keys in a large room; a shop bell and an accordion; a small gong and a wooden spoon
    icehorn: ["frostaxe"], lanewood: ["whiterussian"], emptyhall: ["hedgemaze"], harbourbell: ["seabakery"], brothgong: ["noodledojo"],
    // group eleven: a lute by the fire; an organ and a falling book; a whistle and a drawer; air in a tube; a wind chime and a flute
    hearthlute: ["nordcrest"], attichum: ["dustbowl"], basementtape: ["truthin"], tubewhoosh: ["futurecity"], porchchime: ["waxon"],
    // group twelve: a gong in a yard; brushes and a low bass; a slide guitar; a radio click; a deck horn
    yardgong: ["kombat"], loungevibes: ["heist"], roadslide: ["desertblue"], squadradio: ["precinct"], deckhorn: ["flightdeck"],
    // group thirteen: dice on wood; a lift's bell; drips in a drain; a long horn; a whistle
    tavernroll: ["nat20"], liftbell: ["towereve"], draindrip: ["weallfloat"], sandhorn: ["arena"], matchday: ["biscuits"],
    // group fourteen: a piece on felt; a pipe and the surf; big drums; a hammer on an anvil; bamboo on stone
    chessclock: ["checkmate"], islandtrade: ["settlers"], wardrum: ["furyroast"], forgeyard: ["byorder"], bambooknock: ["yellowsuit"],
    // group fifteen: a card on felt; gut strings; a still ship; a whistle and wind; a humming arc
    cardtable: ["fullhouse"], luteroad: ["tossacoin"], stillship: ["podbay"], whistlewind: ["standoff"], copperarc: ["labspark"],
    toy: ["donutyellow", "orangecouch", "papercompany", "dreamhouse", "pride", "balloonhouse", "littlechef", "yeschef", "cupsaucer", "dalgona"]
};
// the sounds a family has its own take on; the rest stay the house's everywhere
const familySounds = ["notification", "lock", "unlock", "dismiss", "bell", "quest", "click", "whoosh"];
function soundOf(id) {
    return Object.keys(soundFamilies).find(f => soundFamilies[f].includes(id)) ?? "";
}
// the office's away heading in each world's idiom (Theme.word("away"), at most 20 characters)
const away = {
    fallingblocks: "BETWEEN ROUNDS", greenrain: "WHEN YOU JACK OUT", mushroomkingdom: "WHEN YOU PAUSE", blocks: "WHEN NIGHT FALLS",
    pocket: "WHILE YOU REST", powerpellet: "BETWEEN COINS", blueblur: "WHEN YOU STOP", lightcycle: "OFF THE GRID",
    neonrain: "WHEN THE NEON DIMS", testchamber: "BETWEEN TESTS", fluxtime: "BETWEEN JUMPS", trashplanet: "WHEN YOU POWER DOWN",
    hyperspace: "WHILE DOCKED", darkside: "OFF DUTY", frontier: "WHEN YOU BEAM OUT", towelday: "WHILE OUT TO LUNCH",
    policebox: "BETWEEN TRIPS", upsidedown: "WHEN LIGHTS GO OUT", woe: "IN YOUR ABSENCE", ghosttour: "WHEN YOU VANISH",
    slimer: "OFF CALL", cherrypie: "OFF THE CASE", greathall: "LEAVING THE HALL", potions: "LEAVING THE CAULDRON",
    breakfast: "OUT ON AN ADVENTURE", spice: "OFF THE SAND", wilds: "WHILE YOU CAMP", bathhouse: "AFTER THE BATH",
    forestspirit: "WHEN THE WOODS SLEEP", islandlife: "WHILE GONE FISHING", valleyfarm: "OFF THE FIELDS", islandpark: "WHEN THE GATES SHUT",
    cursedrum: "WHILE ANCHORED", reef: "WHEN YOU SURFACE", wayfinder: "WHEN YOU MAKE LAND", letitsnow: "WHEN SNOWED IN",
    donutyellow: "AFTER THE SHIFT", orangecouch: "OFF THE COUCH", papercompany: "OUT OF THE OFFICE", dreamhouse: "WHEN YOU STEP OUT",
    pride: "WHEN THE SUN SETS", spaceranger: "BETWEEN MISSIONS", balloonhouse: "WHILE YOU DRIFT", littlechef: "OUT OF THE KITCHEN",
    teashop: "WHILE THE TEA STEEPS", yeschef: "BETWEEN SERVICES", cupsaucer: "AT INTERMISSION", dalgona: "BETWEEN GAMES",
    refill: "OFF ON A ROAD TRIP", phantom: "WHILE YOU LIE LOW",
    shipscat: "IN HYPERSLEEP", macrodata: "WHILE YOU'RE OUTSIDE", twentytwo: "UNTIL THE NEXT LOOP", hollowroast: "WHILE YOU REST",
    templecrumb: "OUT ON A DIG", biggerboat: "GONE ASHORE", marmalade: "ON THE NEXT TRAIN", pastrybox: "OUT ON AN ERRAND", checkpoint: "OFF SHIFT",
    erdgold: "RIDING THE PLAINS",
    underworld: "ACROSS THE RIVER", vaultbrew: "OUT IN THE DUST", powersuit: "DEEPER DOWN", determination: "SOMEWHERE ELSE",
    inkturf: "WHILE IT DRIES", sumie: "UNTIL THE INK DRIES", impossible: "ROUND THE CORNER", gardenhonk: "OUT ON THE LAWN", rapture: "GONE TO THE SURFACE",
    lineon: "OUT FOR ONIONS", rollroast: "ROLLED OFF", summit: "ABOVE THE CLOUDS", lookout: "OUT ON THE TRAIL", gaslamp: "OUT IN THE FOG",
    crewshift: "OUT ON A TASK", deepbase: "DOWN IN THE KELP", frontiertown: "OUT ON THE RANGE", box: "NOBODY IN HERE", sunsetcity: "OUT FOR A DRIVE",
    invaders: "BEHIND THE SHELTER", overgrown: "OUT PAST THE WALL", puzzlehat: "OUT FOR A CLUE", pampas: "OUT IN THE GRASS", tavernsea: "OUT ON THE WAVES",
    leapoffaith: "OUT ON THE ROOFS", crystalmenu: "OUT ON A QUEST", huntcamp: "OUT ON THE TRAIL", crowbar: "OUT IN THE VENTS", hungryship: "HIDING UNDER A BUNK",
    dojo: "OUT TRAINING", ashfog: "LOST IN THE FOG", mineshaft: "DOWN THE SHAFT", noirsepia: "OUT ON A CASE", whiphall: "UP IN THE TOWER",
    generator: "FEEDING THE FIRE", slugrain: "OUT IN THE RAIN", bonfire: "RESTING BY THE FIRE", skygarden: "UP IN THE CLOUDS", potatofarm: "OUT IN THE FIELD",
    frostaxe: "OUT IN THE SNOW", whiterussian: "BACK NEXT FRAME", hedgemaze: "LOST IN THE HEDGES", seabakery: "OUT DELIVERING", noodledojo: "TRAINING UPSTAIRS",
    nordcrest: "OVER THE PASS", dustbowl: "OUT IN THE FIELDS", truthin: "FOLLOWING A LEAD", futurecity: "ON A DELIVERY", waxon: "PAINTING THE FENCE",
    kombat: "AT THE TOURNAMENT", heist: "CASING THE PLACE", desertblue: "OUT IN THE DESERT", precinct: "OUT ON A CALL", flightdeck: "IN THE AIR",
    nat20: "DEEP IN THE DUNGEON", towereve: "UP IN THE TOWER", weallfloat: "OUT IN THE RAIN", arena: "OUT ON THE SAND", biscuits: "OUT ON THE PITCH",
    checkmate: "BETWEEN TWO MOVES", settlers: "OUT ON THE ISLAND", furyroast: "OUT ON THE ROAD", byorder: "DOWN BY THE CANAL", yellowsuit: "OUT IN THE SNOW",
    fullhouse: "AWAY FROM THE TABLE", tossacoin: "OUT ON THE PATH", podbay: "OUTSIDE THE SHIP", standoff: "OUT IN THE SUN", labspark: "UP ON THE ROOF"
};
// what every world says where it has no idiom of its own: plain words, never the café's
const worldPlain = {
    away: "WHEN YOU STEP AWAY",
    soundsSub: "Lock, notifications, timer, charger, panels, workspaces, the cat",
    stillSub: "Panels and notifications snap into place; the bar's loops rest"
};
function wordsOf(id) {
    return words[id] ? Object.assign({}, worldPlain, away[id] ? { away: away[id] } : {}, words[id]) : null;
}
function worldOf(id) {
    return Object.assign({}, house, cafeLooks[id] ?? worlds[id] ?? {}, props[id] ? { props: props[id] } : {}, { words: wordsOf(id), sound: soundOf(id) });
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
// worlds carry their own palettes, not a hue brew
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
                 brass: "#665cff84", cherry: "#ff8a7a", sage: "#5cff84" } },
    mushroomkingdom: {
        latte: { surface: "#e4f0ff", raised: "#d0e3fb", sunken: "#bcd5f3", ink: "#2a1a12", inkSoft: "#4a3226", inkFaint: "#5a4034",
                 accent: "#b52e1a", accentInk: "#fff4e8", accentSoft: "#f2b8a8", liquid: "#e05a2a", foam: "#fff8ec",
                 brass: "#a83a20", cherry: "#b3261e", sage: "#24782c" },
        espresso: { surface: "#0e1630", raised: "#18224a", sunken: "#080c1c", ink: "#f2eee0", inkSoft: "#c8c6d8", inkFaint: "#9a9ab8",
                 accent: "#f5b324", accentInk: "#1e1404", accentSoft: "#4a3a10", liquid: "#d98c1a", foam: "#ffe6a0",
                 brass: "#4a66c8", cherry: "#ff7a6a", sage: "#6ad06a" } },
    blocks: {
        latte: { surface: "#c6c6c6", raised: "#d6d6d6", sunken: "#ababab", ink: "#1c1c1c", inkSoft: "#333333", inkFaint: "#444444",
                 accent: "#235412", accentInk: "#f2f2f2", accentSoft: "#9fc48c", liquid: "#4a8a2e", foam: "#eeeeee",
                 brass: "#555555", cherry: "#9a1a12", sage: "#235412" },
        espresso: { surface: "#1e1e1e", raised: "#2c2c2c", sunken: "#121212", ink: "#f0f0f0", inkSoft: "#c8c8c8", inkFaint: "#9a9a9a",
                 accent: "#7fd65a", accentInk: "#10200a", accentSoft: "#2e4a22", liquid: "#4a8a2e", foam: "#cdeeb8",
                 brass: "#5a5a5a", cherry: "#ff6a5a", sage: "#7fd65a" } },
    pocket: {
        latte: { surface: "#fbfaf4", raised: "#efede0", sunken: "#e2dfcc", ink: "#202030", inkSoft: "#404058", inkFaint: "#55556c",
                 accent: "#bf2a24", accentInk: "#fff6f0", accentSoft: "#f6c8bc", liquid: "#f2c418", foam: "#fff8d8",
                 brass: "#3a3a58", cherry: "#b3261e", sage: "#2f7a3a" },
        espresso: { surface: "#141a34", raised: "#1f2750", sunken: "#0c1024", ink: "#f4f2e8", inkSoft: "#c9cbe0", inkFaint: "#9a9ec0",
                 accent: "#ffd23a", accentInk: "#201a04", accentSoft: "#4a3e0c", liquid: "#e8b400", foam: "#fff0a8",
                 brass: "#8890c8", cherry: "#ff7a6a", sage: "#7ad08a" } },
    powerpellet: {
        latte: { surface: "#f4f2ea", raised: "#e8e7f0", sunken: "#d8d8ea", ink: "#10102a", inkSoft: "#2e2e54", inkFaint: "#44446a",
                 accent: "#1f2fc8", accentInk: "#fffbe6", accentSoft: "#c0c6f4", liquid: "#f2c200", foam: "#fffbe6",
                 brass: "#1f2fc8", cherry: "#c8201e", sage: "#1e7a3a" },
        espresso: { surface: "#05050f", raised: "#0e0e2a", sunken: "#000000", ink: "#f2f2ff", inkSoft: "#c8c8e8", inkFaint: "#9a9ac8",
                 accent: "#ffd400", accentInk: "#1a1400", accentSoft: "#3a3200", liquid: "#2a3ae8", foam: "#ffe680",
                 brass: "#3445f0", cherry: "#ff4a4a", sage: "#4aff8a" } },
    blueblur: {
        latte: { surface: "#eef3ff", raised: "#dbe6ff", sunken: "#c6d6fa", ink: "#0e1a3a", inkSoft: "#283a66", inkFaint: "#3a4c78",
                 accent: "#1a4fd8", accentInk: "#f4f7ff", accentSoft: "#b8ccfa", liquid: "#f0b020", foam: "#fff6dc",
                 brass: "#1a4fd8", cherry: "#d01e2a", sage: "#1f8a3a" },
        espresso: { surface: "#0a1030", raised: "#132056", sunken: "#060a20", ink: "#eef2ff", inkSoft: "#c4cef0", inkFaint: "#93a0d0",
                 accent: "#ffc62a", accentInk: "#1e1600", accentSoft: "#3e3410", liquid: "#2a5cf0", foam: "#ffe9a0",
                 brass: "#2a5cf0", cherry: "#ff6a6a", sage: "#5ce08a" } },
    lightcycle: {
        latte: { surface: "#eef4f6", raised: "#e0eaee", sunken: "#cfdde3", ink: "#06141c", inkSoft: "#1e3440", inkFaint: "#33505e",
                 accent: "#006a84", accentInk: "#f0fcff", accentSoft: "#b6e2ec", liquid: "#e06a10", foam: "#f4fbff",
                 brass: "#0a7f9a", cherry: "#b3261e", sage: "#1f7a3a" },
        espresso: { surface: "#03070b", raised: "#08121a", sunken: "#000000", ink: "#e4fbff", inkSoft: "#a8d4de", inkFaint: "#7aa6b2",
                 accent: "#3ae4ff", accentInk: "#001820", accentSoft: "#0a3a44", liquid: "#ff8a1e", foam: "#bff6ff",
                 brass: "#1fb8d4", cherry: "#ff6a5a", sage: "#5ce08a" } },
    neonrain: {
        latte: { surface: "#eeedf2", raised: "#e2e0ea", sunken: "#d4d1df", ink: "#17121f", inkSoft: "#352c44", inkFaint: "#4a4058",
                 accent: "#b0145e", accentInk: "#fff2f8", accentSoft: "#f2c0d8", liquid: "#0f8a94", foam: "#fbf5ff",
                 brass: "#5a4a78", cherry: "#b3261e", sage: "#1f7a5a" },
        espresso: { surface: "#0a0916", raised: "#141228", sunken: "#050410", ink: "#f1ecff", inkSoft: "#c6bde0", inkFaint: "#968cb4",
                 accent: "#ff4fa3", accentInk: "#22000f", accentSoft: "#4a1230", liquid: "#2ee6e6", foam: "#ffd0e8",
                 brass: "#6a4aa8", cherry: "#ff6a6a", sage: "#4ae0b0" } },
    testchamber: {
        latte: { surface: "#f3f4f5", raised: "#ffffff", sunken: "#e1e4e7", ink: "#1b1f24", inkSoft: "#3a4048", inkFaint: "#4e5660",
                 accent: "#1460c8", accentInk: "#f4f8ff", accentSoft: "#c4d8f4", liquid: "#e86a10", foam: "#ffffff",
                 brass: "#8a929c", cherry: "#b3261e", sage: "#2a7a3a" },
        espresso: { surface: "#16191d", raised: "#20242a", sunken: "#0e1013", ink: "#eef1f4", inkSoft: "#c2c8d0", inkFaint: "#929aa4",
                 accent: "#ff9a2e", accentInk: "#221000", accentSoft: "#4a2e0c", liquid: "#3aa0ff", foam: "#ffe2c0",
                 brass: "#5a626c", cherry: "#ff6a5a", sage: "#6ad08a" } },
    fluxtime: {
        latte: { surface: "#e3e5e8", raised: "#eef0f2", sunken: "#cfd3d8", ink: "#14171b", inkSoft: "#30353c", inkFaint: "#454b54",
                 accent: "#a8420a", accentInk: "#fff4ec", accentSoft: "#f0c6a8", liquid: "#c8201e", foam: "#fff6ee",
                 brass: "#6a717a", cherry: "#b3261e", sage: "#1f7a3a" },
        espresso: { surface: "#1a1c20", raised: "#26292e", sunken: "#101114", ink: "#eceef1", inkSoft: "#c0c4ca", inkFaint: "#9096a0",
                 accent: "#ff8a1e", accentInk: "#200e00", accentSoft: "#4a2a0c", liquid: "#ff3b2a", foam: "#ffd8a8",
                 brass: "#7a828c", cherry: "#ff5a4a", sage: "#4aff6a" } },
    trashplanet: {
        latte: { surface: "#ebe2cc", raised: "#f3ecda", sunken: "#ddd2b8", ink: "#2a2116", inkSoft: "#4a3c2a", inkFaint: "#5c4c36",
                 accent: "#94400f", accentInk: "#fff6ea", accentSoft: "#ecc8a8", liquid: "#d8a020", foam: "#fff8e8",
                 brass: "#7a6a50", cherry: "#a8261c", sage: "#3c7428" },
        espresso: { surface: "#1c1914", raised: "#28231b", sunken: "#12100c", ink: "#f0e8d8", inkSoft: "#cabfa8", inkFaint: "#9c917c",
                 accent: "#e8954a", accentInk: "#1e0e02", accentSoft: "#4a2c12", liquid: "#e0b030", foam: "#ffe0b8",
                 brass: "#6a5a40", cherry: "#ff6a4a", sage: "#8ad06a" } },
    hyperspace: {
        latte: { surface: "#f3ead6", raised: "#faf3e2", sunken: "#e6dabd", ink: "#24190c", inkSoft: "#463620", inkFaint: "#5a4830",
                 accent: "#8a5200", accentInk: "#fff8e8", accentSoft: "#f0d8a8", liquid: "#1a6ad0", foam: "#fffbf0",
                 brass: "#a08a60", cherry: "#a8261c", sage: "#3a7a2a" },
        espresso: { surface: "#05060d", raised: "#0c0f1c", sunken: "#000000", ink: "#f2f0e6", inkSoft: "#c8c6d8", inkFaint: "#9896b0",
                 accent: "#ffd84a", accentInk: "#1a1400", accentSoft: "#3e3410", liquid: "#4ab0ff", foam: "#fff0b0",
                 brass: "#5a6080", cherry: "#ff5a4a", sage: "#6ae07a" } },
    darkside: {
        latte: { surface: "#ececee", raised: "#f8f8fa", sunken: "#d8d8dc", ink: "#111113", inkSoft: "#2e2e33", inkFaint: "#444449",
                 accent: "#b0141a", accentInk: "#fff2f2", accentSoft: "#f2c0c0", liquid: "#b0141a", foam: "#ffffff",
                 brass: "#6a6a72", cherry: "#b0141a", sage: "#2a7a3a" },
        espresso: { surface: "#0a0a0b", raised: "#151517", sunken: "#000000", ink: "#eeeeee", inkSoft: "#c0c0c4", inkFaint: "#909096",
                 accent: "#ff3030", accentInk: "#1a0000", accentSoft: "#4a0c0c", liquid: "#ff3030", foam: "#ffb0a0",
                 brass: "#4a4a50", cherry: "#ff6a5a", sage: "#5ad07a" } },
    frontier: {
        latte: { surface: "#f1efe8", raised: "#fbfaf5", sunken: "#e1ddd0", ink: "#161820", inkSoft: "#343846", inkFaint: "#4a4e5e",
                 accent: "#9a5200", accentInk: "#fff8ec", accentSoft: "#f2d6a8", liquid: "#2a5ab8", foam: "#ffffff",
                 brass: "#a8603a", cherry: "#b3261e", sage: "#2a7a4a" },
        espresso: { surface: "#07080e", raised: "#11131e", sunken: "#000000", ink: "#f4eee0", inkSoft: "#cfc8b8", inkFaint: "#a09a8a",
                 accent: "#f2a93a", accentInk: "#1c1000", accentSoft: "#4a3410", liquid: "#8ab0ff", foam: "#ffe0a8",
                 brass: "#c77a5a", cherry: "#e0503a", sage: "#7ad0a0" } },
    towelday: {
        latte: { surface: "#f4f2e6", raised: "#fdfcf4", sunken: "#e6e2cc", ink: "#1a2018", inkSoft: "#364034", inkFaint: "#4a5648",
                 accent: "#2f6e12", accentInk: "#f6ffee", accentSoft: "#cde8b8", liquid: "#c8501a", foam: "#ffffff",
                 brass: "#8a8a6a", cherry: "#b3261e", sage: "#2f6e12" },
        espresso: { surface: "#0b1416", raised: "#13201f", sunken: "#060c0d", ink: "#eef4ea", inkSoft: "#c4d2c4", inkFaint: "#93a396",
                 accent: "#9ae05a", accentInk: "#0e1a04", accentSoft: "#2c4a14", liquid: "#ff8a3a", foam: "#e0ffc0",
                 brass: "#4a6a5a", cherry: "#ff6a5a", sage: "#9ae05a" } },
    policebox: {
        latte: { surface: "#eef1f8", raised: "#f8f9fd", sunken: "#dde3f0", ink: "#0e1a3a", inkSoft: "#283a66", inkFaint: "#3a4c78",
                 accent: "#1d3f9a", accentInk: "#f4f7ff", accentSoft: "#c4d0f0", liquid: "#1d3f9a", foam: "#ffffff",
                 brass: "#1d3f9a", cherry: "#b3261e", sage: "#2a7a3a" },
        espresso: { surface: "#0a1430", raised: "#12204a", sunken: "#060c1e", ink: "#f0f2fa", inkSoft: "#c6cce4", inkFaint: "#98a0c4",
                 accent: "#ffe08a", accentInk: "#1a1400", accentSoft: "#3a3418", liquid: "#3a64d8", foam: "#fff4c8",
                 brass: "#2e4a9a", cherry: "#ff6a6a", sage: "#6ad08a" } },
    upsidedown: {
        latte: { surface: "#f2ece2", raised: "#faf6ee", sunken: "#e4dccd", ink: "#231a16", inkSoft: "#42332c", inkFaint: "#574740",
                 accent: "#a82a14", accentInk: "#fff4ee", accentSoft: "#f2c4b4", liquid: "#b07a00", foam: "#ffffff",
                 brass: "#8a6a5a", cherry: "#a82a14", sage: "#2a7a3a" },
        espresso: { surface: "#0e0608", raised: "#1a0c0f", sunken: "#060203", ink: "#f4e8e4", inkSoft: "#d0bcb6", inkFaint: "#a08880",
                 accent: "#ff4a2a", accentInk: "#200400", accentSoft: "#4a1208", liquid: "#ffd23a", foam: "#ffc8b0",
                 brass: "#5a2a28", cherry: "#ff6a5a", sage: "#6ad08a" } },
    woe: {
        latte: { surface: "#f4f4f2", raised: "#ffffff", sunken: "#e2e2e0", ink: "#101012", inkSoft: "#2c2c30", inkFaint: "#444448",
                 accent: "#101012", accentInk: "#ffffff", accentSoft: "#c8c8cc", liquid: "#4a2a6a", foam: "#ffffff",
                 brass: "#2c2c30", cherry: "#8a1a24", sage: "#3a5a4a" },
        espresso: { surface: "#0c0c0e", raised: "#18181b", sunken: "#050506", ink: "#f2f2f2", inkSoft: "#c4c4c8", inkFaint: "#95959b",
                 accent: "#e8e8ec", accentInk: "#0c0c0e", accentSoft: "#2e2e33", liquid: "#6a3a8a", foam: "#ffffff",
                 brass: "#3a3a40", cherry: "#c8505a", sage: "#7aa08a" } },
    ghosttour: {
        latte: { surface: "#efe8f2", raised: "#f8f4fa", sunken: "#e0d6e6", ink: "#1e1428", inkSoft: "#3c2e4a", inkFaint: "#52445e",
                 accent: "#5e2f8e", accentInk: "#faf4ff", accentSoft: "#dcc8f0", liquid: "#1f7a6a", foam: "#ffffff",
                 brass: "#9a7a3a", cherry: "#a8243a", sage: "#1f7a6a" },
        espresso: { surface: "#150f1e", raised: "#20182c", sunken: "#0c0812", ink: "#f0eaf6", inkSoft: "#cbc0d8", inkFaint: "#9c90ac",
                 accent: "#c8a6ff", accentInk: "#1a0c2a", accentSoft: "#3e2a5a", liquid: "#7ae0c8", foam: "#e8dcff",
                 brass: "#8a7040", cherry: "#ff7a8a", sage: "#7ae0c8" } },
    slimer: {
        latte: { surface: "#eef3e6", raised: "#f8fbf2", sunken: "#dde6d0", ink: "#142010", inkSoft: "#2e3e28", inkFaint: "#42543c",
                 accent: "#2e7a0a", accentInk: "#f4ffee", accentSoft: "#c8eaa8", liquid: "#c8501a", foam: "#ffffff",
                 brass: "#6a7a5a", cherry: "#b3261e", sage: "#2e7a0a" },
        espresso: { surface: "#0a120a", raised: "#132013", sunken: "#050a05", ink: "#eaf6e6", inkSoft: "#c0d4bc", inkFaint: "#90a68c",
                 accent: "#7aff3a", accentInk: "#0e2004", accentSoft: "#234a10", liquid: "#ff7a1a", foam: "#d8ffb8",
                 brass: "#3a5a2a", cherry: "#ff5a4a", sage: "#7aff3a" } },
    cherrypie: {
        latte: { surface: "#f6efe4", raised: "#fffaf2", sunken: "#e8decd", ink: "#241612", inkSoft: "#45312a", inkFaint: "#5a453c",
                 accent: "#a8141e", accentInk: "#fff4f0", accentSoft: "#f2c0bc", liquid: "#6a3a1e", foam: "#ffffff",
                 brass: "#8a3a2a", cherry: "#a8141e", sage: "#2f6a3a" },
        espresso: { surface: "#1a0607", raised: "#26090b", sunken: "#0e0304", ink: "#f6e8e0", inkSoft: "#d8bfb4", inkFaint: "#a8908a",
                 accent: "#ff6a5a", accentInk: "#200404", accentSoft: "#4a1210", liquid: "#6a3a1e", foam: "#ffe8d0",
                 brass: "#7a2a20", cherry: "#ff6a5a", sage: "#8ac08a" } },
    greathall: {
        latte: { surface: "#f2e9d6", raised: "#faf4e6", sunken: "#e4d8bf", ink: "#241a10", inkSoft: "#45362a", inkFaint: "#5a4a3c",
                 accent: "#8a2a1c", accentInk: "#fff6ea", accentSoft: "#f0c8b8", liquid: "#8a6a10", foam: "#fffaf0",
                 brass: "#8a6a3a", cherry: "#8a2a1c", sage: "#2a6a3a" },
        espresso: { surface: "#16110d", raised: "#221a14", sunken: "#0c0907", ink: "#f4ead8", inkSoft: "#d4c6ae", inkFaint: "#a8987e",
                 accent: "#e8b84a", accentInk: "#1e1404", accentSoft: "#4a3810", liquid: "#a8262a", foam: "#ffe6b0",
                 brass: "#6a5038", cherry: "#ff6a5a", sage: "#6ac08a" } },
    potions: {
        latte: { surface: "#eef2f0", raised: "#f8faf9", sunken: "#dde5e1", ink: "#10201a", inkSoft: "#2a3e36", inkFaint: "#3e544a",
                 accent: "#1a6a4a", accentInk: "#f0fff8", accentSoft: "#bfe6d4", liquid: "#5a6a70", foam: "#ffffff",
                 brass: "#7a8a88", cherry: "#b3261e", sage: "#1a6a4a" },
        espresso: { surface: "#0b1412", raised: "#13201d", sunken: "#060c0a", ink: "#e6f0ec", inkSoft: "#bfcfc8", inkFaint: "#8fa49c",
                 accent: "#5ae0a8", accentInk: "#04180f", accentSoft: "#10402c", liquid: "#b8c4c8", foam: "#c8ffe6",
                 brass: "#6a7a78", cherry: "#ff6a6a", sage: "#5ae0a8" } },
    breakfast: {
        latte: { surface: "#f2f0e2", raised: "#faf9f0", sunken: "#e4e0cc", ink: "#1e1e12", inkSoft: "#3c3c2a", inkFaint: "#50503c",
                 accent: "#3f6a1a", accentInk: "#f8fff0", accentSoft: "#d0e4b4", liquid: "#9a6a10", foam: "#ffffff",
                 brass: "#8a7450", cherry: "#a8361e", sage: "#3f6a1a" },
        espresso: { surface: "#121610", raised: "#1c2218", sunken: "#0a0d08", ink: "#f0eee0", inkSoft: "#cfccb6", inkFaint: "#a29e88",
                 accent: "#a8d060", accentInk: "#142004", accentSoft: "#2e4416", liquid: "#e0a040", foam: "#f0f8d0",
                 brass: "#6a5a3a", cherry: "#ff7a5a", sage: "#a8d060" } },
    spice: {
        latte: { surface: "#f0e2c4", raised: "#f8eed6", sunken: "#e2d0aa", ink: "#2a1e0c", inkSoft: "#4a3a20", inkFaint: "#5e4c30",
                 accent: "#1450a8", accentInk: "#f0f6ff", accentSoft: "#c4d8f4", liquid: "#a85a10", foam: "#fff8e8",
                 brass: "#9a7a40", cherry: "#a8361e", sage: "#4a6a2a" },
        espresso: { surface: "#17130c", raised: "#221c12", sunken: "#0d0a06", ink: "#f2e8d4", inkSoft: "#d0c4ac", inkFaint: "#a49880",
                 accent: "#4aa8ff", accentInk: "#041428", accentSoft: "#10304a", liquid: "#e0a050", foam: "#c8e4ff",
                 brass: "#6a5a3a", cherry: "#ff6a4a", sage: "#8ac08a" } },
    wilds: {
        latte: { surface: "#f1ecdc", raised: "#f9f6ea", sunken: "#e3dcc4", ink: "#1c2014", inkSoft: "#3a4030", inkFaint: "#4e5444",
                 accent: "#2a6e30", accentInk: "#f2fff2", accentSoft: "#c4e4c0", liquid: "#a07a10", foam: "#ffffff",
                 brass: "#9a8040", cherry: "#b02a2a", sage: "#2a6e30" },
        espresso: { surface: "#0d1410", raised: "#16211a", sunken: "#070c09", ink: "#eef2e4", inkSoft: "#c8d0bc", inkFaint: "#9aa490",
                 accent: "#6ad07a", accentInk: "#062010", accentSoft: "#1e4426", liquid: "#e8c040", foam: "#d8f8d0",
                 brass: "#8a7a40", cherry: "#ff5a5a", sage: "#6ad07a" } },
    bathhouse: {
        latte: { surface: "#f5eee2", raised: "#fcf8f0", sunken: "#e8dece", ink: "#22150e", inkSoft: "#43302a", inkFaint: "#58443c",
                 accent: "#b0261a", accentInk: "#fff4ee", accentSoft: "#f2c2b8", liquid: "#2a7a72", foam: "#ffffff",
                 brass: "#8a4a30", cherry: "#b0261a", sage: "#2f6a4a" },
        espresso: { surface: "#160c0a", raised: "#22120f", sunken: "#0c0605", ink: "#f6ebe0", inkSoft: "#d6c6b8", inkFaint: "#a8968a",
                 accent: "#ff6a4a", accentInk: "#200602", accentSoft: "#4a1a10", liquid: "#8ac8c0", foam: "#ffd8c8",
                 brass: "#7a3a28", cherry: "#ff6a5a", sage: "#7ac09a" } },
    forestspirit: {
        latte: { surface: "#edf3ec", raised: "#f7faf6", sunken: "#dce7da", ink: "#142018", inkSoft: "#2e4034", inkFaint: "#425446",
                 accent: "#2f6a2a", accentInk: "#f2fff0", accentSoft: "#c4e2bc", liquid: "#2a5a8a", foam: "#ffffff",
                 brass: "#6a7a66", cherry: "#b3261e", sage: "#2f6a2a" },
        espresso: { surface: "#0c140f", raised: "#141f18", sunken: "#060b08", ink: "#e8f2ea", inkSoft: "#c0d2c4", inkFaint: "#90a696",
                 accent: "#8ad08a", accentInk: "#0a200c", accentSoft: "#20441f", liquid: "#8ab8e0", foam: "#d8f8d8",
                 brass: "#4a5a48", cherry: "#ff7a6a", sage: "#8ad08a" } },
    islandlife: {
        latte: { surface: "#f2f5e8", raised: "#fbfcf4", sunken: "#e2e8d4", ink: "#182418", inkSoft: "#34443a", inkFaint: "#48584c",
                 accent: "#1f7a4a", accentInk: "#f0fff6", accentSoft: "#c0e8d0", liquid: "#a07a10", foam: "#ffffff",
                 brass: "#8a9a70", cherry: "#b3261e", sage: "#1f7a4a" },
        espresso: { surface: "#0e1618", raised: "#162226", sunken: "#080e10", ink: "#eef6f0", inkSoft: "#c6d6cc", inkFaint: "#96aa9e",
                 accent: "#7ad8a8", accentInk: "#082014", accentSoft: "#1a4430", liquid: "#f2c860", foam: "#d8fff0",
                 brass: "#4a6a60", cherry: "#ff7a6a", sage: "#7ad8a8" } },
    valleyfarm: {
        latte: { surface: "#f4ecd8", raised: "#fbf6e8", sunken: "#e6dcc2", ink: "#241a0e", inkSoft: "#45382a", inkFaint: "#5a4c3c",
                 accent: "#5a6a10", accentInk: "#fafff0", accentSoft: "#dfe6b0", liquid: "#a0561a", foam: "#ffffff",
                 brass: "#8a6a40", cherry: "#a8361e", sage: "#3f6a1a" },
        espresso: { surface: "#15120c", raised: "#211c13", sunken: "#0c0a06", ink: "#f2ead6", inkSoft: "#d2c8ae", inkFaint: "#a69c84",
                 accent: "#c8d050", accentInk: "#1a1e04", accentSoft: "#3e4214", liquid: "#d88a3a", foam: "#f0f8c8",
                 brass: "#7a5a36", cherry: "#ff6a4a", sage: "#8ac85a" } },
    islandpark: {
        latte: { surface: "#eef0e2", raised: "#f8f9f0", sunken: "#dee2cc", ink: "#1a1e10", inkSoft: "#363c2a", inkFaint: "#4a503c",
                 accent: "#9a5200", accentInk: "#fff8ea", accentSoft: "#f2d6a8", liquid: "#3f7a2a", foam: "#ffffff",
                 brass: "#8a8050", cherry: "#b02a1a", sage: "#3f7a2a" },
        espresso: { surface: "#0c120b", raised: "#141d12", sunken: "#060a05", ink: "#eef0e2", inkSoft: "#c8ceba", inkFaint: "#98a08a",
                 accent: "#f0a030", accentInk: "#1e1000", accentSoft: "#4a3008", liquid: "#6ab04a", foam: "#ffe0a8",
                 brass: "#5a5a3a", cherry: "#ff5a3a", sage: "#6ab04a" } },
    cursedrum: {
        latte: { surface: "#efe6d2", raised: "#f8f2e4", sunken: "#e0d4ba", ink: "#1e180e", inkSoft: "#3e3426", inkFaint: "#534838",
                 accent: "#7a4a0a", accentInk: "#fff8ea", accentSoft: "#ecd4a8", liquid: "#7a2a12", foam: "#ffffff",
                 brass: "#7a6440", cherry: "#a02a1a", sage: "#3a6a4a" },
        espresso: { surface: "#12100c", raised: "#1d1912", sunken: "#0a0806", ink: "#f0e6d2", inkSoft: "#d0c4ac", inkFaint: "#a49880",
                 accent: "#d8a84a", accentInk: "#1e1404", accentSoft: "#4a3812", liquid: "#8a3a1a", foam: "#ffe2a8",
                 brass: "#5a4a30", cherry: "#ff6a4a", sage: "#7ab08a" } },
    reef: {
        latte: { surface: "#eaf4f6", raised: "#f6fbfc", sunken: "#d6e8ec", ink: "#0c1e26", inkSoft: "#26404c", inkFaint: "#3a5460",
                 accent: "#b0401a", accentInk: "#fff4ee", accentSoft: "#f6cab8", liquid: "#0f7a7a", foam: "#ffffff",
                 brass: "#4a7a8a", cherry: "#b3261e", sage: "#1f7a5a" },
        espresso: { surface: "#06141e", raised: "#0c1f2c", sunken: "#030b12", ink: "#eaf6fa", inkSoft: "#c0d8e0", inkFaint: "#8eaab6",
                 accent: "#ff8a5a", accentInk: "#200800", accentSoft: "#4a2010", liquid: "#3ad0d0", foam: "#ffd8c8",
                 brass: "#2a5a6a", cherry: "#ff6a6a", sage: "#6ad0a0" } },
    wayfinder: {
        latte: { surface: "#f4efe4", raised: "#fbf8f2", sunken: "#e6dfd0", ink: "#0e1a24", inkSoft: "#283a48", inkFaint: "#3c4e5c",
                 accent: "#0f5a8a", accentInk: "#f0f8ff", accentSoft: "#c0dcee", liquid: "#b0601a", foam: "#ffffff",
                 brass: "#8a7a60", cherry: "#b3261e", sage: "#1f7a6a" },
        espresso: { surface: "#071420", raised: "#0e1f30", sunken: "#030a12", ink: "#eef4f8", inkSoft: "#c4d4e0", inkFaint: "#94a8b8",
                 accent: "#ffb46a", accentInk: "#201004", accentSoft: "#4a2e14", liquid: "#3aa0d8", foam: "#ffe4c4",
                 brass: "#2e4e6a", cherry: "#ff6a6a", sage: "#6ad0b0" } },
    letitsnow: {
        latte: { surface: "#f0f5fb", raised: "#fafcff", sunken: "#dfe8f4", ink: "#0e1a30", inkSoft: "#28385a", inkFaint: "#3c4c6e",
                 accent: "#1a5aa8", accentInk: "#f2f8ff", accentSoft: "#c4daf4", liquid: "#6a3aa8", foam: "#ffffff",
                 brass: "#8aa0c0", cherry: "#b3261e", sage: "#1f7a6a" },
        espresso: { surface: "#0a1222", raised: "#121c32", sunken: "#060a16", ink: "#eef4ff", inkSoft: "#c6d2ec", inkFaint: "#96a4c4",
                 accent: "#8ad0ff", accentInk: "#041a2a", accentSoft: "#16344e", liquid: "#d8b4ff", foam: "#e8f6ff",
                 brass: "#3a5078", cherry: "#ff7a8a", sage: "#7ad8c0" } },
    donutyellow: {
        latte: { surface: "#e6f2fb", raised: "#f4f9fd", sunken: "#d0e4f4", ink: "#121a28", inkSoft: "#2c3648", inkFaint: "#404a5e",
                 accent: "#b0306a", accentInk: "#fff2f8", accentSoft: "#f6c4da", liquid: "#c89a00", foam: "#ffffff",
                 brass: "#4a6a9a", cherry: "#b3261e", sage: "#2a7a3a" },
        espresso: { surface: "#101626", raised: "#182036", sunken: "#0a0e1a", ink: "#f4f2ea", inkSoft: "#cfcfd8", inkFaint: "#a0a2b4",
                 accent: "#ffd83a", accentInk: "#1e1600", accentSoft: "#4a3e0c", liquid: "#ff7ab0", foam: "#fff0a0",
                 brass: "#3a4a7a", cherry: "#ff6a6a", sage: "#7ad07a" } },
    orangecouch: {
        latte: { surface: "#f6ece0", raised: "#fcf6ee", sunken: "#e8dccb", ink: "#22160e", inkSoft: "#43342a", inkFaint: "#58483c",
                 accent: "#a84a10", accentInk: "#fff6ee", accentSoft: "#f4cdb0", liquid: "#6a3a1e", foam: "#ffffff",
                 brass: "#8a5a3a", cherry: "#a8261e", sage: "#3a6a3a" },
        espresso: { surface: "#1a120c", raised: "#261a12", sunken: "#100a06", ink: "#f6ece0", inkSoft: "#d8c8b8", inkFaint: "#a89888",
                 accent: "#f28a3a", accentInk: "#200c00", accentSoft: "#4a2810", liquid: "#6a3a1e", foam: "#ffd8b8",
                 brass: "#7a5030", cherry: "#ff6a5a", sage: "#8ac07a" } },
    papercompany: {
        latte: { surface: "#f1ede2", raised: "#faf8f2", sunken: "#e2dccd", ink: "#1e1c16", inkSoft: "#3c3830", inkFaint: "#504c42",
                 accent: "#3a5a8a", accentInk: "#f4f8ff", accentSoft: "#c8d6ea", liquid: "#8a6a1a", foam: "#ffffff",
                 brass: "#8a8270", cherry: "#a8261e", sage: "#3a6a3a" },
        espresso: { surface: "#1a1814", raised: "#25221c", sunken: "#100f0c", ink: "#f0ece2", inkSoft: "#cfc9bc", inkFaint: "#a19b8e",
                 accent: "#e8c060", accentInk: "#1e1604", accentSoft: "#4a3e1a", liquid: "#8ab0d0", foam: "#fff0c8",
                 brass: "#5a5448", cherry: "#ff6a5a", sage: "#8ac08a" } },
    dreamhouse: {
        latte: { surface: "#fff0f6", raised: "#fff8fb", sunken: "#f8dcea", ink: "#2a0e1e", inkSoft: "#4a2a3c", inkFaint: "#603e52",
                 accent: "#c8186e", accentInk: "#fff4fa", accentSoft: "#f8c4de", liquid: "#e8609c", foam: "#ffffff",
                 brass: "#c06a9a", cherry: "#b3261e", sage: "#2a7a5a" },
        espresso: { surface: "#1e0c18", raised: "#2c1224", sunken: "#12060e", ink: "#fff0f8", inkSoft: "#e8c8dc", inkFaint: "#b896ac",
                 accent: "#ff6ab4", accentInk: "#2a0618", accentSoft: "#5a1a40", liquid: "#ffd0e8", foam: "#ffe0f0",
                 brass: "#7a3a62", cherry: "#ff6a8a", sage: "#7ad0b0" } },
    pride: {
        latte: { surface: "#f6ead2", raised: "#fcf4e4", sunken: "#ead8b8", ink: "#24180a", inkSoft: "#45341e", inkFaint: "#5a4630",
                 accent: "#a8460a", accentInk: "#fff6ea", accentSoft: "#f4cea8", liquid: "#b02a12", foam: "#ffffff",
                 brass: "#9a7040", cherry: "#a8261e", sage: "#5a7a2a" },
        espresso: { surface: "#1a100a", raised: "#261810", sunken: "#100a06", ink: "#f8ead6", inkSoft: "#dcc6a8", inkFaint: "#ac987e",
                 accent: "#ff9a3a", accentInk: "#200c00", accentSoft: "#4a2a0e", liquid: "#e8402a", foam: "#ffd8a8",
                 brass: "#7a4a26", cherry: "#ff6a4a", sage: "#a8c06a" } },
    spaceranger: {
        latte: { surface: "#f2eef8", raised: "#faf8fd", sunken: "#e2dcee", ink: "#1a1028", inkSoft: "#382c4a", inkFaint: "#4c405e",
                 accent: "#5a2aa8", accentInk: "#f8f4ff", accentSoft: "#d8c8f4", liquid: "#2a8a1a", foam: "#ffffff",
                 brass: "#8a80a8", cherry: "#b3261e", sage: "#2a8a1a" },
        espresso: { surface: "#120c1c", raised: "#1c142a", sunken: "#0a0612", ink: "#f2eefa", inkSoft: "#cdc4e0", inkFaint: "#9d94b4",
                 accent: "#7aea5a", accentInk: "#0c2004", accentSoft: "#1e4416", liquid: "#a86aff", foam: "#d8ffc8",
                 brass: "#4a3a6a", cherry: "#ff5a5a", sage: "#7aea5a" } },
    balloonhouse: {
        latte: { surface: "#f2f6fb", raised: "#fafcfe", sunken: "#dfe8f3", ink: "#121a2c", inkSoft: "#2c3650", inkFaint: "#404a66",
                 accent: "#2a5ab8", accentInk: "#f2f6ff", accentSoft: "#c4d4f2", liquid: "#c83a5a", foam: "#ffffff",
                 brass: "#8a9ab8", cherry: "#b3261e", sage: "#2a7a4a" },
        espresso: { surface: "#0e1424", raised: "#161e34", sunken: "#080c18", ink: "#f2f4fa", inkSoft: "#cad0e2", inkFaint: "#9aa2bc",
                 accent: "#ffb84a", accentInk: "#201200", accentSoft: "#4a3410", liquid: "#ff6a8a", foam: "#ffe4b0",
                 brass: "#3a4a78", cherry: "#ff6a6a", sage: "#7ad0a0" } },
    littlechef: {
        latte: { surface: "#f6f1ea", raised: "#fcfaf6", sunken: "#e9e1d6", ink: "#1e1612", inkSoft: "#3e322a", inkFaint: "#54463c",
                 accent: "#a24a1a", accentInk: "#fff6ee", accentSoft: "#f2cdb4", liquid: "#2a2a5a", foam: "#ffffff",
                 brass: "#b06a3a", cherry: "#a8261e", sage: "#3a6a3a" },
        espresso: { surface: "#0e0c1c", raised: "#16142a", sunken: "#080612", ink: "#f4eee6", inkSoft: "#d2c8c0", inkFaint: "#a29a94",
                 accent: "#e8945a", accentInk: "#200c02", accentSoft: "#4a2a16", liquid: "#f2d47a", foam: "#ffdcc0",
                 brass: "#8a5a3a", cherry: "#ff6a5a", sage: "#8ac08a" } },
    teashop: {
        latte: { surface: "#f2ead6", raised: "#faf5e8", sunken: "#e4d8bc", ink: "#1c261d", inkSoft: "#38463a", inkFaint: "#4c5a4c",
                 accent: "#33603f", accentInk: "#f6f2e4", accentSoft: "#c4d8b8", liquid: "#b07a2a", foam: "#fffbf0",
                 brass: "#a8883a", cherry: "#b8351c", sage: "#33603f" },
        espresso: { surface: "#121812", raised: "#1d261d", sunken: "#0b0f0b", ink: "#efe8d4", inkSoft: "#cfc6ae", inkFaint: "#9e967f",
                 accent: "#8ec89c", accentInk: "#0f1e12", accentSoft: "#2c4834", liquid: "#b07a2a", foam: "#f2e0b0",
                 brass: "#8a7030", cherry: "#ff7a5a", sage: "#8ec89c" } },
    yeschef: {
        latte: { surface: "#efeeea", raised: "#fbfaf7", sunken: "#dedcd5", ink: "#141414", inkSoft: "#34343a", inkFaint: "#48484e",
                 accent: "#24457f", accentInk: "#f2f4fa", accentSoft: "#c0cce4", liquid: "#8a5a3a", foam: "#ffffff",
                 brass: "#8e949c", cherry: "#b8261a", sage: "#3a6a3a" },
        espresso: { surface: "#121416", raised: "#1c1f22", sunken: "#0a0b0c", ink: "#eceae4", inkSoft: "#c8c6c0", inkFaint: "#96948e",
                 accent: "#8eaaea", accentInk: "#0e1830", accentSoft: "#263a66", liquid: "#8a5a3a", foam: "#f0e8dc",
                 brass: "#6a7078", cherry: "#ff6a5a", sage: "#8ac08a" } },
    cupsaucer: {
        latte: { surface: "#efe2c2", raised: "#f8eed6", sunken: "#e2d2aa", ink: "#1a1210", inkSoft: "#3a2c22", inkFaint: "#584638",
                 accent: "#b8261a", accentInk: "#fff6e6", accentSoft: "#f2c4a8", liquid: "#2a6ab8", foam: "#fff8e8",
                 brass: "#8a6a3a", cherry: "#b8261a", sage: "#3a7a3a" },
        espresso: { surface: "#16110c", raised: "#221a12", sunken: "#0c0906", ink: "#f4e8cc", inkSoft: "#d8c8a4", inkFaint: "#a8987a",
                 accent: "#ff6a4a", accentInk: "#2a0800", accentSoft: "#5a2014", liquid: "#5a9ae8", foam: "#ffe8b0",
                 brass: "#6a5434", cherry: "#ff6a4a", sage: "#8ac08a" } },
    dalgona: {
        latte: { surface: "#f2e8d8", raised: "#faf4ea", sunken: "#e6d8c2", ink: "#1a1a1a", inkSoft: "#3a3636", inkFaint: "#55504c",
                 accent: "#c01a5e", accentInk: "#fff4f8", accentSoft: "#f6c0d6", liquid: "#d8a85a", foam: "#fff6e4",
                 brass: "#2a8a6a", cherry: "#c01a3a", sage: "#2a8a6a" },
        espresso: { surface: "#121212", raised: "#1e1c1c", sunken: "#0a0a0a", ink: "#f4ece0", inkSoft: "#d4c8b8", inkFaint: "#a09484",
                 accent: "#ff5a9a", accentInk: "#2a0614", accentSoft: "#5a1834", liquid: "#d8a85a", foam: "#ffe4b0",
                 brass: "#2a8a6a", cherry: "#ff6a7a", sage: "#5ac8a0" } },
    refill: {
        latte: { surface: "#f4ead8", raised: "#fbf5ea", sunken: "#e8dcc4", ink: "#2a1c12", inkSoft: "#4a3626", inkFaint: "#5e4a38",
                 accent: "#8a3a2a", accentInk: "#fff4ea", accentSoft: "#ecc8b8", liquid: "#c8762a", foam: "#fff8ec",
                 brass: "#a07a4a", cherry: "#a8301e", sage: "#3a5a3a" },
        espresso: { surface: "#16120e", raised: "#221b15", sunken: "#0d0a08", ink: "#f2e6d4", inkSoft: "#d6c6ae", inkFaint: "#a6967e",
                 accent: "#f0a070", accentInk: "#2a1006", accentSoft: "#4e2a1a", liquid: "#c8762a", foam: "#ffe2c0",
                 brass: "#7a5a36", cherry: "#ff7a5a", sage: "#9ac08a" } },
    phantom: {
        latte: { surface: "#f4f4f4", raised: "#ffffff", sunken: "#e2e2e2", ink: "#0e0e0e", inkSoft: "#2e2e2e", inkFaint: "#4a4a4a",
                 accent: "#c8101a", accentInk: "#ffffff", accentSoft: "#f4b8bc", liquid: "#c8101a", foam: "#fff4c0",
                 brass: "#0e0e0e", cherry: "#c8101a", sage: "#2a7a3a" },
        espresso: { surface: "#0e0e0e", raised: "#1a1a1a", sunken: "#060606", ink: "#f4f4f4", inkSoft: "#d0d0d0", inkFaint: "#a0a0a0",
                 accent: "#ff2a34", accentInk: "#0e0000", accentSoft: "#5a0a10", liquid: "#e8141e", foam: "#f2d21e",
                 brass: "#e8141e", cherry: "#ff4a4a", sage: "#8ad08a" } },
    shipscat: {
        latte: { surface: "#e4e2d6", raised: "#f0eee4", sunken: "#d4d1c2", ink: "#141a16", inkSoft: "#2e3a32", inkFaint: "#4c5850",
                 accent: "#8a5806", accentInk: "#fff8e8", accentSoft: "#eed4a4", liquid: "#c8861a", foam: "#fbf8ee",
                 brass: "#5a7656", cherry: "#b0321a", sage: "#4a6a42" },
        espresso: { surface: "#0b0f0c", raised: "#161d19", sunken: "#060807", ink: "#d2dfbe", inkSoft: "#aebc9c", inkFaint: "#80907a",
                 accent: "#e0a63a", accentInk: "#1a1004", accentSoft: "#4a3612", liquid: "#e0a63a", foam: "#c9d8b4",
                 brass: "#4e6a4c", cherry: "#ff6a44", sage: "#8ab878" } },
    macrodata: {
        latte: { surface: "#e8ece8", raised: "#f6f8f6", sunken: "#d8dfda", ink: "#0e2626", inkSoft: "#1e4a4a", inkFaint: "#3e5c58",
                 accent: "#2a7464", accentInk: "#ffffff", accentSoft: "#c2ded6", liquid: "#2e7a6a", foam: "#f2f2ea",
                 brass: "#8a9a92", cherry: "#b0382a", sage: "#2e7a4a" },
        espresso: { surface: "#0b1414", raised: "#132020", sunken: "#060c0c", ink: "#e4ece8", inkSoft: "#b6c8c2", inkFaint: "#869892",
                 accent: "#6ac8b0", accentInk: "#06201a", accentSoft: "#1a4840", liquid: "#4aa890", foam: "#f2f2ea",
                 brass: "#3a5852", cherry: "#ff7a6a", sage: "#7ac8a0" } },
    twentytwo: {
        latte: { surface: "#f2ead4", raised: "#fbf6e8", sunken: "#e6dcc0", ink: "#1a1a2e", inkSoft: "#34344e", inkFaint: "#55556e",
                 accent: "#b0500a", accentInk: "#fff6ea", accentSoft: "#f4cca4", liquid: "#e07a1e", foam: "#fffaf0",
                 brass: "#4a7ab0", cherry: "#b0381a", sage: "#3a6a3a" },
        espresso: { surface: "#0e0e1e", raised: "#1a1a30", sunken: "#08080f", ink: "#efe2b0", inkSoft: "#cfc296", inkFaint: "#968c6c",
                 accent: "#f28a2a", accentInk: "#1e0c00", accentSoft: "#4a2a10", liquid: "#f28a2a", foam: "#e8d8a0",
                 brass: "#3a6aa0", cherry: "#ff6a4a", sage: "#6aa86a" } },
    hollowroast: {
        latte: { surface: "#e6eaee", raised: "#f4f6f8", sunken: "#d4dae2", ink: "#0c1018", inkSoft: "#283040", inkFaint: "#485264",
                 accent: "#34527e", accentInk: "#ffffff", accentSoft: "#c4d2e8", liquid: "#c8a020", foam: "#fffbe8",
                 brass: "#6a7a8a", cherry: "#a8283a", sage: "#3a6a4a" },
        espresso: { surface: "#0c1018", raised: "#151b26", sunken: "#06080c", ink: "#e8ecf0", inkSoft: "#bcc4d0", inkFaint: "#8a94a4",
                 accent: "#a8c4e8", accentInk: "#0a1220", accentSoft: "#22324a", liquid: "#f2d86a", foam: "#f2d86a",
                 brass: "#5a6878", cherry: "#ff7a8a", sage: "#8ac0a0" } },
    // the shaped looks, each beside its phone wallpaper: a temple's burnt orange and leather, a white hull over turquoise
    // and deep blue (the one red the second colour), a blue coat with a red hat and a tan label, pastry pink with plum and
    // gold, a near-black red with brick and grey green
    templecrumb: {
        latte: { surface: "#ecd9b4", raised: "#f6e8c8", sunken: "#dfc89c", ink: "#2c1a0c", inkSoft: "#4a3020", inkFaint: "#5e4430",
                 accent: "#94461a", accentInk: "#fff4e2", accentSoft: "#efc69a", liquid: "#c8761e", foam: "#fbf1dc",
                 brass: "#8a5a2a", cherry: "#a8341e", sage: "#5a6a2a" },
        espresso: { surface: "#1a120a", raised: "#281c10", sunken: "#100a05", ink: "#f0dcb4", inkSoft: "#d4bc90", inkFaint: "#a88e68",
                 accent: "#e8903a", accentInk: "#241000", accentSoft: "#4e2c10", liquid: "#d8862a", foam: "#f6d8a0",
                 brass: "#7a5028", cherry: "#ff7a4a", sage: "#a8b86a" } },
    biggerboat: {
        latte: { surface: "#eef4f6", raised: "#fbfdfd", sunken: "#d8e7ec", ink: "#0c2234", inkSoft: "#23405a", inkFaint: "#3a566c",
                 accent: "#0f6a86", accentInk: "#f4fbfd", accentSoft: "#bfe2ea", liquid: "#e0b81e", foam: "#ffffff",
                 brass: "#5a8aa0", cherry: "#c0392b", sage: "#2a7a6a" },
        espresso: { surface: "#08161f", raised: "#10242f", sunken: "#040d13", ink: "#e4f0f4", inkSoft: "#b4ccd6", inkFaint: "#84a0ae",
                 accent: "#5cc4d8", accentInk: "#04202a", accentSoft: "#134656", liquid: "#f0d040", foam: "#d8f0f4",
                 brass: "#2e5a6c", cherry: "#ff6a5a", sage: "#6ab8a0" } },
    marmalade: {
        latte: { surface: "#f2e8cc", raised: "#faf3e0", sunken: "#e6d9b4", ink: "#142c56", inkSoft: "#28446e", inkFaint: "#3e5680",
                 accent: "#b4302a", accentInk: "#fff6ea", accentSoft: "#f2c0b4", liquid: "#e8902a", foam: "#fff8e6",
                 brass: "#9a7a4a", cherry: "#b4302a", sage: "#4a6a3a" },
        espresso: { surface: "#0f1a2e", raised: "#1a2842", sunken: "#08101e", ink: "#f2e8cc", inkSoft: "#d6caa8", inkFaint: "#a89c80",
                 accent: "#f2705a", accentInk: "#2a0804", accentSoft: "#5a2420", liquid: "#f0a040", foam: "#f6d08a",
                 brass: "#8a6a3e", cherry: "#ff6a5a", sage: "#8ab07a" } },
    pastrybox: {
        latte: { surface: "#f4dce2", raised: "#fbeef1", sunken: "#ebcbd4", ink: "#3a1a3a", inkSoft: "#563254", inkFaint: "#6a4466",
                 accent: "#a4264a", accentInk: "#fff2f4", accentSoft: "#f0b8c6", liquid: "#c89a3a", foam: "#fbf3ea",
                 brass: "#b08a4a", cherry: "#a4264a", sage: "#4a6a8a" },
        espresso: { surface: "#1e1220", raised: "#2e1e30", sunken: "#140b16", ink: "#f4dce2", inkSoft: "#dcbcc6", inkFaint: "#ab8c98",
                 accent: "#f08aa0", accentInk: "#2a0814", accentSoft: "#5a2438", liquid: "#d8b060", foam: "#f6e4c8",
                 brass: "#8a6a3a", cherry: "#ff7a90", sage: "#9ab8d8" } },
    checkpoint: {
        latte: { surface: "#dcd0b6", raised: "#ebe2cc", sunken: "#cfc3a6", ink: "#1a1210", inkSoft: "#382a24", inkFaint: "#4a3c34",
                 accent: "#9a2820", accentInk: "#fff2ea", accentSoft: "#e8b8a8", liquid: "#4a6a52", foam: "#f4ecd8",
                 brass: "#6a6a58", cherry: "#9a2820", sage: "#3e5a44" },
        espresso: { surface: "#170a0a", raised: "#261414", sunken: "#0e0404", ink: "#e2d6bc", inkSoft: "#c4b69c", inkFaint: "#9a8c78",
                 accent: "#de6a60", accentInk: "#1a0404", accentSoft: "#4e1a18", liquid: "#4e6e58", foam: "#e2d6bc",
                 brass: "#4a5a4a", cherry: "#ff6a5a", sage: "#7aa088" } },
    erdgold: {
        latte: { surface: "#e4e2d6", raised: "#f3f1e6", sunken: "#d5d2c3", ink: "#22201a", inkSoft: "#3e3a2e", inkFaint: "#545040",
                 accent: "#7a5608", accentInk: "#fff8e2", accentSoft: "#ecd48e", liquid: "#d8a828", foam: "#fbf6e2",
                 brass: "#a88430", cherry: "#a8341e", sage: "#5a6a3a" },
        espresso: { surface: "#100e0a", raised: "#1e1b13", sunken: "#080705", ink: "#f2e4b0", inkSoft: "#d0c290", inkFaint: "#a09468",
                 accent: "#e8c060", accentInk: "#221800", accentSoft: "#4a3a12", liquid: "#e8c060", foam: "#fbf0c4",
                 brass: "#8a7a4a", cherry: "#ff7a5a", sage: "#a8b880" } },
    underworld: {
        latte: { surface: "#ebe4da", raised: "#f8f3ec", sunken: "#dbd2c6", ink: "#280e1a", inkSoft: "#46283a", inkFaint: "#5c4050",
                 accent: "#a81c2c", accentInk: "#fff2ee", accentSoft: "#f0b4ac", liquid: "#d22e2c", foam: "#fdf6ea",
                 brass: "#a07a34", cherry: "#a81c2c", sage: "#1e6e52" },
        espresso: { surface: "#140a10", raised: "#24121c", sunken: "#0a0508", ink: "#e8dcc8", inkSoft: "#ccb8aa", inkFaint: "#a08c88",
                 accent: "#ff6a5a", accentInk: "#2a0406", accentSoft: "#5a1620", liquid: "#e8302a", foam: "#f4e4cc",
                 brass: "#9a7430", cherry: "#ff6a5a", sage: "#3ae8a8" } },
    vaultbrew: {
        latte: { surface: "#e8e0c8", raised: "#f5efdc", sunken: "#d8cfb2", ink: "#14233e", inkSoft: "#2c3c58", inkFaint: "#42506a",
                 accent: "#2a4a8a", accentInk: "#fdf6dc", accentSoft: "#b8c8e4", liquid: "#e8b41e", foam: "#fff8e0",
                 brass: "#8a6a3a", cherry: "#a83a22", sage: "#4a6a3a" },
        espresso: { surface: "#12171e", raised: "#1e2733", sunken: "#0a0e13", ink: "#e8e0c8", inkSoft: "#c6c0ac", inkFaint: "#979486",
                 accent: "#f2c82a", accentInk: "#1c1600", accentSoft: "#2a4a8a", liquid: "#f2c82a", foam: "#fbf0c8",
                 brass: "#8a6038", cherry: "#ff7a5a", sage: "#9ab87a" } },
    powersuit: {
        latte: { surface: "#dce4e4", raised: "#eef4f3", sunken: "#c9d4d5", ink: "#12202a", inkSoft: "#2a3c48", inkFaint: "#3e505c",
                 accent: "#9e400a", accentInk: "#fff4ea", accentSoft: "#f6c8a0", liquid: "#e8782a", foam: "#fbfaf0",
                 brass: "#6a7e88", cherry: "#b0301e", sage: "#1a6e48" },
        espresso: { surface: "#0a0e14", raised: "#17212b", sunken: "#05080c", ink: "#e8e0c8", inkSoft: "#bcc4c4", inkFaint: "#8a969c",
                 accent: "#f58a3c", accentInk: "#260e00", accentSoft: "#5a2c0c", liquid: "#e8782a", foam: "#c8f4d8",
                 brass: "#4a6272", cherry: "#ff6a5a", sage: "#3ac87a" } },
    determination: {
        latte: { surface: "#f2f2f2", raised: "#ffffff", sunken: "#e0e0e0", ink: "#0a0a0a", inkSoft: "#303030", inkFaint: "#4c4c4c",
                 accent: "#c01818", accentInk: "#ffffff", accentSoft: "#f6bcbc", liquid: "#e8282a", foam: "#ffffff",
                 brass: "#0a0a0a", cherry: "#c01818", sage: "#6a5a00" },
        espresso: { surface: "#000000", raised: "#141414", sunken: "#000000", ink: "#f4f4f4", inkSoft: "#c8c8c8", inkFaint: "#9a9a9a",
                 accent: "#ff5a5a", accentInk: "#200000", accentSoft: "#4a1010", liquid: "#e8282a", foam: "#ffffff",
                 brass: "#f4f4f4", cherry: "#ff5a5a", sage: "#f2d21e" } },
    inkturf: {
        latte: { surface: "#f0f0f4", raised: "#ffffff", sunken: "#dcdce6", ink: "#14141a", inkSoft: "#32323e", inkFaint: "#484856",
                 accent: "#b80f56", accentInk: "#ffffff", accentSoft: "#ffb4d2", liquid: "#ff3a8a", foam: "#ffffff",
                 brass: "#3a3ad8", cherry: "#b80f56", sage: "#0a6a34" },
        espresso: { surface: "#121218", raised: "#20202a", sunken: "#0a0a0e", ink: "#f4f4f8", inkSoft: "#cacad6", inkFaint: "#9c9cae",
                 accent: "#ff5c9e", accentInk: "#2a0014", accentSoft: "#5a1034", liquid: "#ff3a8a", foam: "#ffffff",
                 brass: "#7a7aff", cherry: "#ff6a7a", sage: "#3aff6a" } },
    sumie: {
        latte: { surface: "#f2ead6", raised: "#fbf5e6", sunken: "#e2d8c0", ink: "#1a1a1a", inkSoft: "#38342e", inkFaint: "#4e483e",
                 accent: "#a82018", accentInk: "#fff6ea", accentSoft: "#ecbcb8", liquid: "#1a1a1a", foam: "#fffaf0",
                 brass: "#8a7a5a", cherry: "#b8241a", sage: "#2e5a40" },
        espresso: { surface: "#141210", raised: "#221f1b", sunken: "#0b0a08", ink: "#f0e8d6", inkSoft: "#ccc2ae", inkFaint: "#a0967f",
                 accent: "#f0705e", accentInk: "#2a0604", accentSoft: "#5a1a14", liquid: "#e8e0ce", foam: "#fff8ea",
                 brass: "#a08c64", cherry: "#f0705e", sage: "#8ab89a" } },
    impossible: {
        latte: { surface: "#f4e8e0", raised: "#fdf6f0", sunken: "#e6d6cc", ink: "#2e2a50", inkSoft: "#464070", inkFaint: "#565078",
                 accent: "#5a4a9a", accentInk: "#ffffff", accentSoft: "#f0b49e", liquid: "#8a8ad0", foam: "#fff8f0",
                 brass: "#d8a860", cherry: "#a83a3a", sage: "#2a6460" },
        espresso: { surface: "#1c1a34", raised: "#2a2748", sunken: "#121024", ink: "#f2e6e4", inkSoft: "#ccc2d8", inkFaint: "#a298b8",
                 accent: "#f0a68c", accentInk: "#2c1008", accentSoft: "#6a6ab8", liquid: "#8ac8c8", foam: "#fff4e8",
                 brass: "#d8b070", cherry: "#ff8a80", sage: "#8ac8c8" } },
    gardenhonk: {
        latte: { surface: "#eef2e0", raised: "#fafbf2", sunken: "#dce4c8", ink: "#22301f", inkSoft: "#38482f", inkFaint: "#485a40",
                 accent: "#9a4408", accentInk: "#fff8ee", accentSoft: "#f6cc9c", liquid: "#4a9ac8", foam: "#fffef6",
                 brass: "#a8782a", cherry: "#b0321e", sage: "#2e6a2e" },
        espresso: { surface: "#121a12", raised: "#1f2a1e", sunken: "#0a100a", ink: "#eaf0dc", inkSoft: "#c0ccb0", inkFaint: "#94a288",
                 accent: "#f59a48", accentInk: "#2a1200", accentSoft: "#54300e", liquid: "#5aaad8", foam: "#fffef0",
                 brass: "#b88a3a", cherry: "#ff7a5a", sage: "#7aba6a" } },
    rapture: {
        latte: { surface: "#dfe8e4", raised: "#f0f5f1", sunken: "#ccd8d3", ink: "#0e2226", inkSoft: "#28403f", inkFaint: "#3c5452",
                 accent: "#0e5e5a", accentInk: "#f4fff8", accentSoft: "#a8dcd2", liquid: "#1a9a8e", foam: "#f8f4e2",
                 brass: "#8a6a24", cherry: "#98321f", sage: "#2a5e3a" },
        espresso: { surface: "#081418", raised: "#13242a", sunken: "#040c0f", ink: "#e8dcc0", inkSoft: "#c4bca4", inkFaint: "#959482",
                 accent: "#3ad0c0", accentInk: "#02201c", accentSoft: "#124a48", liquid: "#2ac8b8", foam: "#f4ecd0",
                 brass: "#c8a24a", cherry: "#ff7a62", sage: "#8ac890" } },
    lineon: {
        latte: { surface: "#fbf8f0", raised: "#ffffff", sunken: "#e8e4d8", ink: "#1e1e22", inkSoft: "#3a3a42", inkFaint: "#50505a",
                 accent: "#b8330e", accentInk: "#ffffff", accentSoft: "#fad86a", liquid: "#e8502a", foam: "#fff4d0",
                 brass: "#66707c", cherry: "#b8330e", sage: "#1c5f94" },
        espresso: { surface: "#17181c", raised: "#25272d", sunken: "#0d0e11", ink: "#f4f2ea", inkSoft: "#c8c6be", inkFaint: "#9c9b95",
                 accent: "#ff8458", accentInk: "#2a0c00", accentSoft: "#5a2812", liquid: "#f0602e", foam: "#ffe9a8",
                 brass: "#98a4b2", cherry: "#ff8458", sage: "#6ab8ec" } },
    rollroast: {
        latte: { surface: "#fbe9f2", raised: "#fff8fc", sunken: "#f0d2e2", ink: "#1f1c4a", inkSoft: "#3c3868", inkFaint: "#504b7c",
                 accent: "#1c5ac0", accentInk: "#ffffff", accentSoft: "#f8d838", liquid: "#ff6ab8", foam: "#fffdf0",
                 brass: "#f0b81e", cherry: "#b0186c", sage: "#1e7a2c" },
        espresso: { surface: "#17143a", raised: "#24204e", sunken: "#0e0c28", ink: "#fbeaf6", inkSoft: "#d2c4e2", inkFaint: "#a89cc4",
                 accent: "#6ab0ff", accentInk: "#04183c", accentSoft: "#8a6a10", liquid: "#ff6ab8", foam: "#fff6d0",
                 brass: "#f8d838", cherry: "#ff8ac4", sage: "#5ae070" } },
    summit: {
        latte: { surface: "#e9e8f8", raised: "#f8f7ff", sunken: "#d4d2ee", ink: "#1e1746", inkSoft: "#3b3268", inkFaint: "#4f467e",
                 accent: "#6434b4", accentInk: "#ffffff", accentSoft: "#cbb8f2", liquid: "#5ab4dc", foam: "#ffffff",
                 brass: "#7a68b8", cherry: "#b01e54", sage: "#1c6472" },
        espresso: { surface: "#1a1438", raised: "#281f52", sunken: "#110c28", ink: "#f2f0ff", inkSoft: "#c8c0ec", inkFaint: "#a096cc",
                 accent: "#c49cff", accentInk: "#1c0a40", accentSoft: "#4c2f8c", liquid: "#3ac8e8", foam: "#dff8ff",
                 brass: "#8a72d8", cherry: "#ff6a98", sage: "#6adcc8" } },
    lookout: {
        latte: { surface: "#f3ddd2", raised: "#fdf0e6", sunken: "#e2c2b8", ink: "#331628", inkSoft: "#4e2c40", inkFaint: "#604052",
                 accent: "#6e2448", accentInk: "#fff0e4", accentSoft: "#e4a6a4", liquid: "#f08038", foam: "#fff2d8",
                 brass: "#58283f", cherry: "#a8321a", sage: "#3e5e34" },
        espresso: { surface: "#231020", raised: "#361a30", sunken: "#170914", ink: "#fbe6d6", inkSoft: "#dcbcb8", inkFaint: "#b09098",
                 accent: "#f0a0a8", accentInk: "#320c1e", accentSoft: "#6a2c4c", liquid: "#f08038", foam: "#ffe6b8",
                 brass: "#8c5068", cherry: "#ff8a6a", sage: "#a4c07c" } },
    gaslamp: {
        latte: { surface: "#dcdad2", raised: "#ebe9e1", sunken: "#c6c4ba", ink: "#141216", inkSoft: "#302c32", inkFaint: "#443f46",
                 accent: "#7e1c16", accentInk: "#fbf2e4", accentSoft: "#d4a89a", liquid: "#e0962a", foam: "#fff0c4",
                 brass: "#1c1a20", cherry: "#7e1c16", sage: "#34523c" },
        espresso: { surface: "#0e0c10", raised: "#1c191f", sunken: "#070608", ink: "#e2dac8", inkSoft: "#b8ae9e", inkFaint: "#928a7e",
                 accent: "#e8b04a", accentInk: "#241400", accentSoft: "#4a1a16", liquid: "#e8a030", foam: "#ffeab0",
                 brass: "#a8a2b0", cherry: "#f0705e", sage: "#8ab08e" } },
    crewshift: {
        latte: { surface: "#dfe6f0", raised: "#f3f6fb", sunken: "#c6d0e0", ink: "#131a33", inkSoft: "#2c3556", inkFaint: "#434c6c", accent: "#0f5c74", accentInk: "#ffffff", accentSoft: "#a8dbe8", liquid: "#25a8c8", foam: "#ffe07a", brass: "#56627e", cherry: "#c01f2e", sage: "#1b6546" },
        espresso: { surface: "#10162e", raised: "#1c2444", sunken: "#090d1e", ink: "#eaf0ff", inkSoft: "#bcc6e4", inkFaint: "#929cc0", accent: "#5ad4ee", accentInk: "#04222c", accentSoft: "#164a64", liquid: "#35bfe0", foam: "#ffe07a", brass: "#8a98ba", cherry: "#ff6a70", sage: "#6ad8a0" } },
    deepbase: {
        latte: { surface: "#dcecec", raised: "#f6fbfb", sunken: "#c2dbdc", ink: "#06282e", inkSoft: "#1d454c", inkFaint: "#30555b", accent: "#0b5f66", accentInk: "#ffffff", accentSoft: "#9fdcd8", liquid: "#22a8a4", foam: "#ffffff", brass: "#4c6e78", cherry: "#a8321a", sage: "#1f5e44" },
        espresso: { surface: "#06222a", raised: "#0f343e", sunken: "#03151b", ink: "#e6f8f6", inkSoft: "#b4d4d4", inkFaint: "#88acae", accent: "#58e0d0", accentInk: "#012a28", accentSoft: "#12525a", liquid: "#2cc4bc", foam: "#ffffff", brass: "#dcebec", cherry: "#ffa04a", sage: "#7adca0" } },
    frontiertown: {
        latte: { surface: "#dde6ea", raised: "#f4f1e8", sunken: "#c3d0d7", ink: "#26190f", inkSoft: "#453526", inkFaint: "#544434", accent: "#2f5570", accentInk: "#ffffff", accentSoft: "#a9c6d6", liquid: "#5a8cab", foam: "#f6ecd6", brass: "#4e3520", cherry: "#963016", sage: "#43592a" },
        espresso: { surface: "#1a2027", raised: "#29323b", sunken: "#10151a", ink: "#efe6d6", inkSoft: "#cdc3b2", inkFaint: "#a19a8e", accent: "#9cc4dc", accentInk: "#0c2230", accentSoft: "#2f4a5c", liquid: "#6aa2c4", foam: "#f2e6cc", brass: "#8a6444", cherry: "#f0846a", sage: "#a8bc7c" } },
    box: {
        latte: { surface: "#d6b48a", raised: "#e8cfab", sunken: "#c39f73", ink: "#21180c", inkSoft: "#35280f", inkFaint: "#41321c", accent: "#3b4420", accentInk: "#f6f0dc", accentSoft: "#b0b27c", liquid: "#5c6b34", foam: "#f4e6c8", brass: "#7a5730", cherry: "#7c1c0e", sage: "#2c4526" },
        espresso: { surface: "#3a2a1a", raised: "#4c3a26", sunken: "#261a0e", ink: "#f4e6cc", inkSoft: "#d8c4a2", inkFaint: "#c4ae8c", accent: "#c4cc8a", accentInk: "#1e2408", accentSoft: "#5a6030", liquid: "#98a658", foam: "#f0dfba", brass: "#b08a58", cherry: "#ffa68a", sage: "#a8c48a" } },
    sunsetcity: {
        latte: { surface: "#fde8da", raised: "#fff6ef", sunken: "#f6d0bc", ink: "#2c1238", inkSoft: "#4a2a56", inkFaint: "#5a3a64", accent: "#a81664", accentInk: "#ffffff", accentSoft: "#f8b4d0", liquid: "#1ca4c4", foam: "#fffaf2", brass: "#0f7a94", cherry: "#a81836", sage: "#0c5e56" },
        espresso: { surface: "#1f1038", raised: "#321c50", sunken: "#140926", ink: "#ffeef4", inkSoft: "#dcc2e0", inkFaint: "#b49ac0", accent: "#ff86c0", accentInk: "#3a0424", accentSoft: "#6c2060", liquid: "#38c8e4", foam: "#fff0e4", brass: "#48c4dc", cherry: "#ff7a8a", sage: "#6ce0c8" } },
    invaders: {
        latte: { surface: "#e6e8e2", raised: "#f6f7f3", sunken: "#cfd3ca", ink: "#0e120e", inkSoft: "#2c342c", inkFaint: "#454f45", accent: "#0f5e22", accentInk: "#ffffff", accentSoft: "#a9dcae", liquid: "#25a83c", foam: "#ffffff", brass: "#4a5a4a", cherry: "#a8201c", sage: "#1c5c30" },
        espresso: { surface: "#060806", raised: "#141a14", sunken: "#000200", ink: "#f0f4ee", inkSoft: "#c2ccc0", inkFaint: "#94a092", accent: "#4cf060", accentInk: "#032008", accentSoft: "#14501e", liquid: "#34d848", foam: "#ffffff", brass: "#8a9a88", cherry: "#ff6a5a", sage: "#6ae08a" } },
    overgrown: {
        latte: { surface: "#d3dec8", raised: "#eaf1e2", sunken: "#b9c9ad", ink: "#18241a", inkSoft: "#2e3f30", inkFaint: "#415343", accent: "#2f5d28", accentInk: "#ffffff", accentSoft: "#a8cf98", liquid: "#4f8f3c", foam: "#f4f1e2", brass: "#8a4a26", cherry: "#8e2c14", sage: "#2b5632" },
        espresso: { surface: "#161e17", raised: "#243026", sunken: "#0d130e", ink: "#e8efdf", inkSoft: "#c0ccb8", inkFaint: "#95a38f", accent: "#9ad07a", accentInk: "#12240a", accentSoft: "#365a2c", liquid: "#74b256", foam: "#efe9d2", brass: "#c07a4a", cherry: "#f2906a", sage: "#98cf98" } },
    puzzlehat: {
        latte: { surface: "#efdfbf", raised: "#faf1dc", sunken: "#dcc69c", ink: "#2a1c10", inkSoft: "#47331f", inkFaint: "#574230", accent: "#1f4e7e", accentInk: "#ffffff", accentSoft: "#a9c8e4", liquid: "#3f7fb4", foam: "#fffaec", brass: "#6a4622", cherry: "#8e2a1a", sage: "#3f5a2c" },
        espresso: { surface: "#172233", raised: "#243348", sunken: "#0d1521", ink: "#f4e8d0", inkSoft: "#d0c6b2", inkFaint: "#a49c8c", accent: "#8cc0ec", accentInk: "#0a2440", accentSoft: "#2c4e70", liquid: "#5a9ed2", foam: "#fff2d6", brass: "#c89a5c", cherry: "#f48a70", sage: "#a8c088" } },
    pampas: {
        latte: { surface: "#ece6dc", raised: "#faf7f1", sunken: "#d6ccbd", ink: "#231426", inkSoft: "#413046", inkFaint: "#533f57", accent: "#9a1f22", accentInk: "#ffffff", accentSoft: "#ecb6ac", liquid: "#b8924e", foam: "#fffdf6", brass: "#5c3a56", cherry: "#a01c1c", sage: "#3e5a3a" },
        espresso: { surface: "#1e1322", raised: "#2f2135", sunken: "#130b16", ink: "#f2ebdf", inkSoft: "#cfc2c8", inkFaint: "#a595a2", accent: "#f08468", accentInk: "#360a06", accentSoft: "#6a2630", liquid: "#cdb07a", foam: "#f6eeda", brass: "#c4b49a", cherry: "#ff8a78", sage: "#a4c49a" } },
    tavernsea: {
        latte: { surface: "#edeadb", raised: "#fbfaf0", sunken: "#d6d0ba", ink: "#1c2a2a", inkSoft: "#34484a", inkFaint: "#465a5a", accent: "#0a6664", accentInk: "#ffffff", accentSoft: "#98dcd2", liquid: "#1aa89e", foam: "#fffbee", brass: "#5e3d22", cherry: "#962c18", sage: "#1f5c48" },
        espresso: { surface: "#231812", raised: "#35261c", sunken: "#150e0a", ink: "#f4ecd6", inkSoft: "#d4c8b0", inkFaint: "#a89c88", accent: "#5ad8c8", accentInk: "#04302c", accentSoft: "#17595a", liquid: "#30b8ac", foam: "#fff4d8", brass: "#b07c48", cherry: "#ff9a70", sage: "#88d4a4" } },
    leapoffaith: {
        latte: { surface: "#e9dfcf", raised: "#f8f2e7", sunken: "#d3c5ae", ink: "#261f1a", inkSoft: "#43382f", inkFaint: "#57493d", accent: "#a8221c", accentInk: "#ffffff", accentSoft: "#ecb4a6", liquid: "#c8a24e", foam: "#ffffff", brass: "#a8502c", cherry: "#9c1f1a", sage: "#3f5a3a" },
        espresso: { surface: "#1c191b", raised: "#2b2628", sunken: "#110f10", ink: "#f3ebdf", inkSoft: "#d0c4b6", inkFaint: "#a89c8e", accent: "#f27a68", accentInk: "#2c0804", accentSoft: "#6a2620", liquid: "#d8b25e", foam: "#fff6e6", brass: "#cc6e44", cherry: "#ff8a78", sage: "#a4c49a" } },
    crystalmenu: {
        latte: { surface: "#e8e8f0", raised: "#fbf8ec", sunken: "#d0d0de", ink: "#171c3c", inkSoft: "#333a62", inkFaint: "#474e76", accent: "#2a3a8a", accentInk: "#ffffff", accentSoft: "#b4c0ee", liquid: "#4a68d0", foam: "#fffdf2", brass: "#94690a", cherry: "#8f1f3a", sage: "#24584a" },
        espresso: { surface: "#0e1440", raised: "#1a2260", sunken: "#080c2a", ink: "#f4f2ff", inkSoft: "#c8cbe8", inkFaint: "#a0a5cc", accent: "#f2c82a", accentInk: "#2a1e00", accentSoft: "#54481c", liquid: "#7ab0ff", foam: "#fff6d0", brass: "#d2d2e6", cherry: "#ff8a9a", sage: "#8ad8b8" } },
    huntcamp: {
        latte: { surface: "#ead9ae", raised: "#f7ecce", sunken: "#d2bc88", ink: "#2a1a0e", inkSoft: "#483222", inkFaint: "#5c4430", accent: "#963c0e", accentInk: "#ffffff", accentSoft: "#f0b48a", liquid: "#c8602a", foam: "#fff4da", brass: "#7a5030", cherry: "#8e2414", sage: "#35592a" },
        espresso: { surface: "#1e1710", raised: "#2e2418", sunken: "#120d08", ink: "#f4e8cc", inkSoft: "#d2c2a0", inkFaint: "#aa9a7a", accent: "#f29a58", accentInk: "#301200", accentSoft: "#6a3414", liquid: "#e07838", foam: "#ffeecb", brass: "#b0804e", cherry: "#ff8a70", sage: "#a2c884" } },
    crowbar: {
        latte: { surface: "#d3d8cf", raised: "#e8ebe3", sunken: "#b4bbb0", ink: "#141814", inkSoft: "#2f372f", inkFaint: "#414a41", accent: "#9a4006", accentInk: "#ffffff", accentSoft: "#f0b88c", liquid: "#d8661a", foam: "#f6f4ec", brass: "#566456", cherry: "#96241a", sage: "#2c5a34" },
        espresso: { surface: "#121412", raised: "#1e221e", sunken: "#080a08", ink: "#ece8e0", inkSoft: "#c2c4ba", inkFaint: "#979d93", accent: "#f08a38", accentInk: "#2a1000", accentSoft: "#5e3012", liquid: "#e8782a", foam: "#e8e4dc", brass: "#86968a", cherry: "#ff7a64", sage: "#9ac898" } },
    hungryship: {
        latte: { surface: "#dccfbc", raised: "#ebe1d0", sunken: "#c0b19a", ink: "#1e1712", inkSoft: "#3f332a", inkFaint: "#4e4035", accent: "#6c5000", accentInk: "#ffffff", accentSoft: "#ecd070", liquid: "#d8ac10", foam: "#fff8e0", brass: "#6a4a3a", cherry: "#8a2a1c", sage: "#35523f" },
        espresso: { surface: "#15110e", raised: "#251e19", sunken: "#0a0807", ink: "#ece0cc", inkSoft: "#c8b8a2", inkFaint: "#a09080", accent: "#e8c82a", accentInk: "#2a2000", accentSoft: "#524410", liquid: "#e8c82a", foam: "#fff2c0", brass: "#94705a", cherry: "#ff8a70", sage: "#a0c0a4" } },
    dojo: {
        latte: { surface: "#f0e6d4", raised: "#fbf6ea", sunken: "#dac9ac", ink: "#211f1f", inkSoft: "#3d3936", inkFaint: "#524c46", accent: "#a8241a", accentInk: "#ffffff", accentSoft: "#f0b6a4", liquid: "#c23a28", foam: "#fffdf4", brass: "#2a5296", cherry: "#9a1f18", sage: "#3a5c34" },
        espresso: { surface: "#1b1a1d", raised: "#2a282c", sunken: "#100f11", ink: "#f4eee2", inkSoft: "#d2cabc", inkFaint: "#aaa294", accent: "#f4806a", accentInk: "#300804", accentSoft: "#6c241c", liquid: "#e05a44", foam: "#fff6e2", brass: "#7aa0dc", cherry: "#ff8a78", sage: "#a2c890" } },
    ashfog: {
        latte: { surface: "#d6d7d3", raised: "#ebece8", sunken: "#bcbeb9", ink: "#1d1e1e", inkSoft: "#383a3a", inkFaint: "#4a4d4c", accent: "#86291a", accentInk: "#ffffff", accentSoft: "#e0b0a0", liquid: "#a8492e", foam: "#faf9f4", brass: "#66615a", cherry: "#86241a", sage: "#34563e" },
        espresso: { surface: "#1c1e1f", raised: "#2b2e2f", sunken: "#111213", ink: "#eceae4", inkSoft: "#c6c6c0", inkFaint: "#9fa09b", accent: "#e88a68", accentInk: "#300c02", accentSoft: "#5c2c1e", liquid: "#c0603e", foam: "#f0ece2", brass: "#9a9488", cherry: "#ff8a74", sage: "#9cc0a2" } },
    mineshaft: {
        latte: { surface: "#e6d6b4", raised: "#f5ead0", sunken: "#cdb88c", ink: "#27190c", inkSoft: "#443120", inkFaint: "#584230", accent: "#7a4a00", accentInk: "#ffffff", accentSoft: "#f0cc78", liquid: "#d0940c", foam: "#fff6da", brass: "#7c5530", cherry: "#9a2a1a", sage: "#3a5a2c" },
        espresso: { surface: "#1c140d", raised: "#2c2116", sunken: "#110b06", ink: "#f4e6c8", inkSoft: "#d2c09c", inkFaint: "#ab9a78", accent: "#f0bc3a", accentInk: "#2e1e00", accentSoft: "#5e4210", liquid: "#e8b02a", foam: "#ffeebc", brass: "#a07448", cherry: "#ff8a6c", sage: "#a2c680" } },
    noirsepia: {
        latte: { surface: "#ddd3c4", raised: "#ede6da", sunken: "#c3b6a4", ink: "#201c24", inkSoft: "#3f3841", inkFaint: "#4a424c", accent: "#7c4408", accentInk: "#ffffff", accentSoft: "#ecc48c", liquid: "#c88830", foam: "#fff8e8", brass: "#4c6c7e", cherry: "#8c2c20", sage: "#3c5a40" },
        espresso: { surface: "#1a1720", raised: "#2b2632", sunken: "#100e14", ink: "#ece2d2", inkSoft: "#c8bcae", inkFaint: "#a2968c", accent: "#e8b25a", accentInk: "#2c1a00", accentSoft: "#5c4218", liquid: "#d8a04a", foam: "#fff0d0", brass: "#6c90a4", cherry: "#ff8c74", sage: "#a0c49c" } },
    whiphall: {
        latte: { surface: "#e8dcca", raised: "#f6eee0", sunken: "#cfbea6", ink: "#241218", inkSoft: "#45303a", inkFaint: "#58424c", accent: "#7c1c30", accentInk: "#ffffff", accentSoft: "#eab4b4", liquid: "#b8862a", foam: "#fffaea", brass: "#77706a", cherry: "#8a1c26", sage: "#3a5838" },
        espresso: { surface: "#1c0f15", raised: "#2d1a23", sunken: "#11080c", ink: "#f2e6d4", inkSoft: "#d2bfb4", inkFaint: "#aa978e", accent: "#e8bc58", accentInk: "#2c1a00", accentSoft: "#5c3a1c", liquid: "#d8a848", foam: "#fff0c8", brass: "#a09080", cherry: "#ff8a86", sage: "#a4c494" } },
    generator: {
        latte: { surface: "#d6dae0", raised: "#eceef2", sunken: "#bcc2cc", ink: "#14181e", inkSoft: "#343a44", inkFaint: "#484f5a", accent: "#8a3a00", accentInk: "#ffffff", accentSoft: "#f2c09a", liquid: "#d8641a", foam: "#f4f8fc", brass: "#4e6478", cherry: "#8e2418", sage: "#2e5a50" },
        espresso: { surface: "#14171d", raised: "#22262e", sunken: "#0c0e12", ink: "#e8ebf2", inkSoft: "#c2c8d2", inkFaint: "#98a0ae", accent: "#f08a3c", accentInk: "#2c1200", accentSoft: "#5e3210", liquid: "#e8782a", foam: "#eef4fa", brass: "#7fa6c4", cherry: "#ff8a74", sage: "#9cc4b0" } },
    slugrain: {
        latte: { surface: "#d2d8d6", raised: "#e8ecea", sunken: "#b8c0be", ink: "#141a1c", inkSoft: "#323c3e", inkFaint: "#424d4f", accent: "#8a3418", accentInk: "#ffffff", accentSoft: "#edb8a2", liquid: "#3a7a7c", foam: "#f6f8f4", brass: "#8a5038", cherry: "#8e2a1c", sage: "#34563e" },
        espresso: { surface: "#12181a", raised: "#20292c", sunken: "#0a0e10", ink: "#e8e6de", inkSoft: "#c0c6c2", inkFaint: "#96a09e", accent: "#ee8460", accentInk: "#2e0e02", accentSoft: "#5e2a18", liquid: "#5fa0a0", foam: "#f0eee6", brass: "#a8684a", cherry: "#ff8a78", sage: "#9cc49c" } },
    bonfire: {
        latte: { surface: "#dcd8d0", raised: "#eeebe4", sunken: "#c4beb4", ink: "#1e1a18", inkSoft: "#3e3834", inkFaint: "#524b46", accent: "#84380c", accentInk: "#ffffff", accentSoft: "#ecbc98", liquid: "#c8622a", foam: "#fbf4e6", brass: "#6e675f", cherry: "#8c2a1c", sage: "#485a3a" },
        espresso: { surface: "#171413", raised: "#262120", sunken: "#0e0c0b", ink: "#ece2d0", inkSoft: "#c9bdac", inkFaint: "#a09488", accent: "#ec8c48", accentInk: "#2c1000", accentSoft: "#5c2e12", liquid: "#e07a34", foam: "#f4e6cc", brass: "#8c847a", cherry: "#ff8a72", sage: "#a8bc90" } },
    skygarden: {
        latte: { surface: "#dfeaf2", raised: "#f4f8fa", sunken: "#c2d4e0", ink: "#14282e", inkSoft: "#30484e", inkFaint: "#465e64", accent: "#1c5c94", accentInk: "#ffffff", accentSoft: "#aed2ee", liquid: "#4a90cc", foam: "#fdfcf4", brass: "#8a7a5c", cherry: "#9a3022", sage: "#2e6438" },
        espresso: { surface: "#10202a", raised: "#1c303c", sunken: "#0a161e", ink: "#e8f0f0", inkSoft: "#bfd0d4", inkFaint: "#94a8ae", accent: "#8cc4f0", accentInk: "#04203a", accentSoft: "#1e4a6c", liquid: "#5ea8e0", foam: "#f4f4e8", brass: "#b0a284", cherry: "#ff9080", sage: "#8cc890" } },
    potatofarm: {
        latte: { surface: "#f0d8c6", raised: "#fbeee2", sunken: "#dcbca6", ink: "#2a1610", inkSoft: "#4c3026", inkFaint: "#624438", accent: "#94340f", accentInk: "#ffffff", accentSoft: "#f4b896", liquid: "#c8562a", foam: "#fffaf2", brass: "#7a5a40", cherry: "#962818", sage: "#46602a" },
        espresso: { surface: "#20120d", raised: "#32201a", sunken: "#140a07", ink: "#f6e6d8", inkSoft: "#d6beae", inkFaint: "#ae9484", accent: "#f49468", accentInk: "#300e00", accentSoft: "#642c16", liquid: "#e0703e", foam: "#fff2e2", brass: "#b08a68", cherry: "#ff8a74", sage: "#a8c880" } },
    frostaxe: {
        latte: { surface: "#d6dfe6", raised: "#edf3f7", sunken: "#bac9d3", ink: "#121a20", inkSoft: "#2f3c46", inkFaint: "#45545f", accent: "#1f5676", accentInk: "#ffffff", accentSoft: "#a9d2e8", liquid: "#4e9cc4", foam: "#f6fafc", brass: "#6b5a48", cherry: "#8e2420", sage: "#3c5a48" },
        espresso: { surface: "#10171c", raised: "#1c262d", sunken: "#0a0f13", ink: "#e4ecf2", inkSoft: "#bccad3", inkFaint: "#92a2ad", accent: "#8cc4e4", accentInk: "#06202e", accentSoft: "#1f4a60", liquid: "#5aa8d0", foam: "#eef4f8", brass: "#9a8468", cherry: "#ff8a78", sage: "#9cbca4" } },
    whiterussian: {
        latte: { surface: "#e6dade", raised: "#f8f0f0", sunken: "#cebcc6", ink: "#24142a", inkSoft: "#44304a", inkFaint: "#5a465f", accent: "#8a3c08", accentInk: "#ffffff", accentSoft: "#f4bc8c", liquid: "#d87828", foam: "#fff6e8", brass: "#85603a", cherry: "#962234", sage: "#4e5a2a" },
        espresso: { surface: "#1a1020", raised: "#2a1c32", sunken: "#110a16", ink: "#f2e4da", inkSoft: "#d4c2c4", inkFaint: "#a894a4", accent: "#f2a04c", accentInk: "#2c1400", accentSoft: "#643a14", liquid: "#e08a34", foam: "#fff0dc", brass: "#b88c5c", cherry: "#ff8a80", sage: "#b0b870" } },
    hedgemaze: {
        latte: { surface: "#ecd6c0", raised: "#faeee0", sunken: "#d6ba9e", ink: "#24120c", inkSoft: "#46302a", inkFaint: "#5c443a", accent: "#8a2c0c", accentInk: "#ffffff", accentSoft: "#f6b48c", liquid: "#d4641e", foam: "#fff4e2", brass: "#6a4a2e", cherry: "#8e1c1c", sage: "#2f5a2c" },
        espresso: { surface: "#180d0a", raised: "#291814", sunken: "#0f0705", ink: "#f2dfca", inkSoft: "#d2b8a4", inkFaint: "#a88e7c", accent: "#f4864a", accentInk: "#2e0f00", accentSoft: "#66280e", liquid: "#e06a24", foam: "#fbead2", brass: "#a67c58", cherry: "#ff857a", sage: "#7fae6c" } },
    seabakery: {
        latte: { surface: "#f4ecdf", raised: "#fffaf1", sunken: "#e0d2bc", ink: "#1c2438", inkSoft: "#38425a", inkFaint: "#515b72", accent: "#1f4f8c", accentInk: "#ffffff", accentSoft: "#b6d0f0", liquid: "#3f7cc0", foam: "#fffdf6", brass: "#8a6434", cherry: "#a82c22", sage: "#42683a" },
        espresso: { surface: "#131a2a", raised: "#1f283c", sunken: "#0c111d", ink: "#f2ead9", inkSoft: "#cdc6b8", inkFaint: "#9a9a9c", accent: "#94bff2", accentInk: "#061f42", accentSoft: "#1f4474", liquid: "#6aa0e0", foam: "#fbf2de", brass: "#c49a62", cherry: "#ff8c7e", sage: "#98be8c" } },
    noodledojo: {
        latte: { surface: "#f8e6d2", raised: "#fff6ea", sunken: "#e6ccb0", ink: "#2c1810", inkSoft: "#4e342a", inkFaint: "#654a3e", accent: "#9c2a1c", accentInk: "#ffffff", accentSoft: "#f6b8a4", liquid: "#d8562c", foam: "#fffaf0", brass: "#86602a", cherry: "#94261a", sage: "#2a6444" },
        espresso: { surface: "#1c110c", raised: "#2e1e16", sunken: "#120a06", ink: "#f8e8d4", inkSoft: "#d8c0aa", inkFaint: "#b09680", accent: "#f48a6c", accentInk: "#320a00", accentSoft: "#6a2414", liquid: "#e87040", foam: "#fff2de", brass: "#c49a58", cherry: "#ff8a76", sage: "#84c49c" } },
    nordcrest: {
        latte: { surface: "#dcdfe0", raised: "#f0f1ef", sunken: "#c3c9cc", ink: "#171d22", inkSoft: "#323c44", inkFaint: "#4a565f", accent: "#2b5468", accentInk: "#ffffff", accentSoft: "#b4d2de", liquid: "#4f86a0", foam: "#faf8f2", brass: "#745a40", cherry: "#7e2a22", sage: "#42553e" },
        espresso: { surface: "#151b20", raised: "#212a31", sunken: "#0d1215", ink: "#e8e6de", inkSoft: "#c4c4bd", inkFaint: "#98a0a3", accent: "#9cc6d8", accentInk: "#0a2029", accentSoft: "#274a59", liquid: "#5f9db8", foam: "#f3efe4", brass: "#a38462", cherry: "#e88a78", sage: "#9db48c" } },
    dustbowl: {
        latte: { surface: "#e4dccb", raised: "#f6f0e2", sunken: "#d2c8b2", ink: "#1f1c16", inkSoft: "#403a2e", inkFaint: "#544c3c", accent: "#5a4406", accentInk: "#ffffff", accentSoft: "#e6cf8a", liquid: "#b8861c", foam: "#fffaec", brass: "#7c6236", cherry: "#94361e", sage: "#56602c" },
        espresso: { surface: "#0f1318", raised: "#1a2129", sunken: "#080b0e", ink: "#ece2cc", inkSoft: "#c8bfac", inkFaint: "#9a9484", accent: "#e8c25a", accentInk: "#261a00", accentSoft: "#5a4512", liquid: "#d6a63c", foam: "#f8eed6", brass: "#a88a58", cherry: "#f08a68", sage: "#a8b070" } },
    truthin: {
        latte: { surface: "#dbe0d4", raised: "#eef1e8", sunken: "#c2cab8", ink: "#141c16", inkSoft: "#2f3c32", inkFaint: "#48564a", accent: "#24543a", accentInk: "#ffffff", accentSoft: "#b2d6bc", liquid: "#4c8c62", foam: "#fbf6e4", brass: "#666c68", cherry: "#8e2a20", sage: "#3a5e34" },
        espresso: { surface: "#0e1511", raised: "#18221b", sunken: "#070b09", ink: "#dfe8d8", inkSoft: "#bcc8b6", inkFaint: "#8e9c8c", accent: "#8ed4a4", accentInk: "#04200f", accentSoft: "#1f4a30", liquid: "#4fae74", foam: "#f2e6c4", brass: "#8f9894", cherry: "#f28c7c", sage: "#90bc84" } },
    futurecity: {
        latte: { surface: "#d8eaf0", raised: "#f2fafc", sunken: "#b8d4de", ink: "#10242c", inkSoft: "#2a424c", inkFaint: "#405a64", accent: "#9a3a06", accentInk: "#ffffff", accentSoft: "#f8c4a0", liquid: "#1a8c96", foam: "#fffdf6", brass: "#627884", cherry: "#b0401a", sage: "#2e6a44" },
        espresso: { surface: "#0f1d24", raised: "#1a2c35", sunken: "#0a1418", ink: "#e2f0f2", inkSoft: "#bcd0d4", inkFaint: "#8ea6ac", accent: "#ffa264", accentInk: "#2e1000", accentSoft: "#66300e", liquid: "#2eb0b8", foam: "#fff4e0", brass: "#8ea4ac", cherry: "#ff9070", sage: "#86c49a" } },
    waxon: {
        latte: { surface: "#f2eee0", raised: "#fffdf4", sunken: "#dcd6c2", ink: "#1c211a", inkSoft: "#3a4034", inkFaint: "#535a4a", accent: "#245236", accentInk: "#ffffff", accentSoft: "#b6d8b8", liquid: "#c8322a", foam: "#fffef8", brass: "#6f777e", cherry: "#a01c1c", sage: "#2c5a34" },
        espresso: { surface: "#161a14", raised: "#232920", sunken: "#0d100c", ink: "#f0ecdc", inkSoft: "#cac8b8", inkFaint: "#9c9c8c", accent: "#98d09c", accentInk: "#06220e", accentSoft: "#244e30", liquid: "#e04a3c", foam: "#fbf6e6", brass: "#9aa2a8", cherry: "#ff8a7c", sage: "#8cbf8c" } },
    kombat: {
        latte: { surface: "#e8dac4", raised: "#f8efdf", sunken: "#d6c4a8", ink: "#231410", inkSoft: "#48302a", inkFaint: "#614840", accent: "#8a1c16", accentInk: "#ffffff", accentSoft: "#e8b49a", liquid: "#a87408", foam: "#fffaec", brass: "#7c6030", cherry: "#9a1c1c", sage: "#4c5e2c" },
        espresso: { surface: "#140c0a", raised: "#211512", sunken: "#0c0706", ink: "#f0e2cc", inkSoft: "#ccb8a2", inkFaint: "#a08c7a", accent: "#f0b83a", accentInk: "#241600", accentSoft: "#5c3a10", liquid: "#d8482c", foam: "#f8ecd4", brass: "#b08c50", cherry: "#ff8468", sage: "#a4b070" } },
    heist: {
        latte: { surface: "#dfe6dc", raised: "#f3f7ef", sunken: "#c6d2c4", ink: "#12201a", inkSoft: "#2f4238", inkFaint: "#485c50", accent: "#1c5638", accentInk: "#ffffff", accentSoft: "#b0d8be", liquid: "#9a7414", foam: "#fffcf0", brass: "#7a6224", cherry: "#9c1f2c", sage: "#2c5e38" },
        espresso: { surface: "#0d1512", raised: "#17221d", sunken: "#080e0b", ink: "#e8ece2", inkSoft: "#c0ccc0", inkFaint: "#90a096", accent: "#e2bc5c", accentInk: "#241a00", accentSoft: "#54420e", liquid: "#3a9468", foam: "#f8f0dc", brass: "#b49450", cherry: "#f4827e", sage: "#84c094" } },
    desertblue: {
        latte: { surface: "#f1e3c4", raised: "#fff8e6", sunken: "#dccba4", ink: "#25221a", inkSoft: "#474232", inkFaint: "#58513e", accent: "#0b5a80", accentInk: "#ffffff", accentSoft: "#a8dcf0", liquid: "#1e93c0", foam: "#fffdf2", brass: "#86724a", cherry: "#a5321a", sage: "#5a6420" },
        espresso: { surface: "#17160f", raised: "#232116", sunken: "#0e0d08", ink: "#f4ecd6", inkSoft: "#d0c6a8", inkFaint: "#a09676", accent: "#70cdf4", accentInk: "#04222e", accentSoft: "#1a4c62", liquid: "#2ca0d0", foam: "#fff6dc", brass: "#b49c68", cherry: "#ff8a6a", sage: "#b6bc6a" } },
    precinct: {
        latte: { surface: "#e9ecef", raised: "#fbfcfd", sunken: "#d2d8de", ink: "#141e2a", inkSoft: "#334252", inkFaint: "#4b5a6a", accent: "#1e4a92", accentInk: "#ffffff", accentSoft: "#b6ccf0", liquid: "#d8a400", foam: "#fffdf4", brass: "#66727e", cherry: "#b0262e", sage: "#2e6646" },
        espresso: { surface: "#101720", raised: "#1b2531", sunken: "#0a1017", ink: "#e8eef4", inkSoft: "#bcc8d4", inkFaint: "#8c9aa8", accent: "#f4cc40", accentInk: "#241c00", accentSoft: "#58480c", liquid: "#4a8ae0", foam: "#fbf6e2", brass: "#94a2b0", cherry: "#ff8582", sage: "#84c49c" } },
    flightdeck: {
        latte: { surface: "#e2e8ea", raised: "#f7fafa", sunken: "#c8d2d6", ink: "#17242c", inkSoft: "#364852", inkFaint: "#465862", accent: "#96400a", accentInk: "#ffffff", accentSoft: "#f6c49c", liquid: "#2e7c9c", foam: "#fffbf2", brass: "#687880", cherry: "#ac2c1e", sage: "#35623f" },
        espresso: { surface: "#10181d", raised: "#1b262d", sunken: "#0a1014", ink: "#e6eef0", inkSoft: "#bcc9ce", inkFaint: "#8c9ca4", accent: "#ff9c50", accentInk: "#2c1400", accentSoft: "#66340c", liquid: "#48a8cc", foam: "#fff2e0", brass: "#92a4ac", cherry: "#ff8a78", sage: "#8cc49c" } },
    nat20: {
        latte: { surface: "#e9dcc0", raised: "#f8f0dc", sunken: "#d8c8a6", ink: "#281a12", inkSoft: "#4c382a", inkFaint: "#64503e", accent: "#7e1e26", accentInk: "#ffffff", accentSoft: "#e6b4aa", liquid: "#2e6a44", foam: "#fff8e8", brass: "#7c5e26", cherry: "#9a1c24", sage: "#2e5a36" },
        espresso: { surface: "#150e0c", raised: "#221714", sunken: "#0d0807", ink: "#f0e4cc", inkSoft: "#ccbca2", inkFaint: "#a0907a", accent: "#e2b250", accentInk: "#241800", accentSoft: "#563f10", liquid: "#3c8a5a", foam: "#fbf0d8", brass: "#b4924c", cherry: "#ff8672", sage: "#8cbc80" } },
    towereve: {
        latte: { surface: "#dfe5ea", raised: "#f6f9fb", sunken: "#c8d1d9", ink: "#14202c", inkSoft: "#334454", inkFaint: "#4a5b6c", accent: "#8c1f26", accentInk: "#ffffff", accentSoft: "#eeb6b2", liquid: "#b58618", foam: "#fffaec", brass: "#76622c", cherry: "#a41c26", sage: "#2c5c44" },
        espresso: { surface: "#0c131c", raised: "#17212d", sunken: "#070c13", ink: "#e6ecf2", inkSoft: "#b8c4d0", inkFaint: "#8a98a8", accent: "#f2c650", accentInk: "#241a00", accentSoft: "#58440e", liquid: "#e8b048", foam: "#fdf2dc", brass: "#b0965a", cherry: "#ff8a82", sage: "#80c49c" } },
    weallfloat: {
        latte: { surface: "#dde3e4", raised: "#f4f7f7", sunken: "#c6cfd1", ink: "#17232a", inkSoft: "#36464e", inkFaint: "#43545d", accent: "#a3161e", accentInk: "#ffffff", accentSoft: "#f2b4ae", liquid: "#c89a10", foam: "#fffbec", brass: "#746632", cherry: "#a3161e", sage: "#31604a" },
        espresso: { surface: "#0e1519", raised: "#192328", sunken: "#080d10", ink: "#e4ebec", inkSoft: "#b6c2c6", inkFaint: "#8a989e", accent: "#f6cc3c", accentInk: "#261c00", accentSoft: "#5a460c", liquid: "#c8323a", foam: "#f6eedc", brass: "#a89c6c", cherry: "#ff8880", sage: "#86bc9c" } },
    arena: {
        latte: { surface: "#eddcb8", raised: "#faf1da", sunken: "#dac594", ink: "#2a1a0e", inkSoft: "#503622", inkFaint: "#684c34", accent: "#86261a", accentInk: "#ffffff", accentSoft: "#eab49e", liquid: "#a06a1c", foam: "#fff9e8", brass: "#7e5a20", cherry: "#9a2418", sage: "#56602a" },
        espresso: { surface: "#19110a", raised: "#281c11", sunken: "#0f0a05", ink: "#f4e6c8", inkSoft: "#d2bf9c", inkFaint: "#a6937a", accent: "#e8a84c", accentInk: "#281800", accentSoft: "#5e3e10", liquid: "#c04a30", foam: "#fbeed0", brass: "#b88c48", cherry: "#ff8c70", sage: "#b0b670" } },
    biscuits: {
        latte: { surface: "#e8eef4", raised: "#fbfdff", sunken: "#d2dde8", ink: "#12233a", inkSoft: "#31455e", inkFaint: "#495d76", accent: "#1b4aa0", accentInk: "#ffffff", accentSoft: "#b6cdf4", liquid: "#d43c48", foam: "#fffdf6", brass: "#6e6430", cherry: "#b41f2e", sage: "#2c6440" },
        espresso: { surface: "#0e1726", raised: "#192438", sunken: "#081019", ink: "#e8eff8", inkSoft: "#b8c6d8", inkFaint: "#8a9ab0", accent: "#f8b4c4", accentInk: "#340c1a", accentSoft: "#6a2e44", liquid: "#4c84e0", foam: "#fff6f0", brass: "#b4a466", cherry: "#ff8892", sage: "#84c890" } },
    checkmate: {
        latte: { surface: "#e8d8b8", raised: "#f7ecd4", sunken: "#d6c29a", ink: "#24160c", inkSoft: "#46301e", inkFaint: "#5e4630", accent: "#1f5a40", accentInk: "#ffffff", accentSoft: "#b4d6c2", liquid: "#8a5228", foam: "#fff6e0", brass: "#7a5a1e", cherry: "#98301e", sage: "#2c5c38" },
        espresso: { surface: "#17100b", raised: "#251a12", sunken: "#0e0906", ink: "#f2e4ca", inkSoft: "#cdbb9c", inkFaint: "#a08e72", accent: "#86c4a0", accentInk: "#0a2016", accentSoft: "#24503a", liquid: "#b87a40", foam: "#fbeed4", brass: "#c09a50", cherry: "#ff8c74", sage: "#8cc490" } },
    settlers: {
        latte: { surface: "#f2e2b0", raised: "#fcf4d8", sunken: "#e0cc8e", ink: "#2a1f12", inkSoft: "#4c3a24", inkFaint: "#625036", accent: "#9c3c1c", accentInk: "#ffffff", accentSoft: "#f0bca0", liquid: "#2f6f9c", foam: "#fffbe8", brass: "#7a5c1c", cherry: "#a03020", sage: "#3a6632" },
        espresso: { surface: "#17160e", raised: "#242217", sunken: "#0e0d08", ink: "#f0e8cc", inkSoft: "#cac09c", inkFaint: "#9c9272", accent: "#f0a070", accentInk: "#321204", accentSoft: "#64341c", liquid: "#5aa0cc", foam: "#faf2d4", brass: "#c8a850", cherry: "#ff8c78", sage: "#90c07c" } },
    furyroast: {
        latte: { surface: "#d6dde4", raised: "#f0f4f7", sunken: "#bcc6d0", ink: "#141b22", inkSoft: "#32404c", inkFaint: "#414f5a", accent: "#9a3c0c", accentInk: "#ffffff", accentSoft: "#f2bc9a", liquid: "#c8641c", foam: "#fff4e4", brass: "#5c6670", cherry: "#a02414", sage: "#3c5c34" },
        espresso: { surface: "#0d1319", raised: "#18212a", sunken: "#070b0f", ink: "#e6ecf0", inkSoft: "#b4c0ca", inkFaint: "#86949f", accent: "#ff9a4a", accentInk: "#2a1000", accentSoft: "#60300e", liquid: "#e06a24", foam: "#fff0dc", brass: "#a4b0ba", cherry: "#ff8068", sage: "#9cba80" } },
    byorder: {
        latte: { surface: "#e2d9cf", raised: "#f5efe8", sunken: "#cec2b4", ink: "#1e1a18", inkSoft: "#423a34", inkFaint: "#544a42", accent: "#7c2f22", accentInk: "#ffffff", accentSoft: "#e4b4a4", liquid: "#a8661c", foam: "#fff4e0", brass: "#74592a", cherry: "#94281e", sage: "#44582e" },
        espresso: { surface: "#121110", raised: "#1d1b19", sunken: "#0a0908", ink: "#ece4da", inkSoft: "#c0b6aa", inkFaint: "#928a80", accent: "#dca458", accentInk: "#241600", accentSoft: "#54390f", liquid: "#c47a2c", foam: "#fbeed8", brass: "#b08c50", cherry: "#ff8a78", sage: "#a0b47c" } },
    yellowsuit: {
        latte: { surface: "#ffe68c", raised: "#fff6cc", sunken: "#f2d468", ink: "#1a1712", inkSoft: "#3e3726", inkFaint: "#544b34", accent: "#1c1a16", accentInk: "#ffe68c", accentSoft: "#e2c04a", liquid: "#b4301e", foam: "#fffdf0", brass: "#6c5610", cherry: "#a4281a", sage: "#3e5c2c" },
        espresso: { surface: "#14130f", raised: "#211f18", sunken: "#0b0a08", ink: "#f6efd8", inkSoft: "#c8c0a4", inkFaint: "#989078", accent: "#ffd438", accentInk: "#1e1800", accentSoft: "#564610", liquid: "#d84830", foam: "#fdf8e8", brass: "#bca23c", cherry: "#ff8a72", sage: "#a4c088" } },
    fullhouse: {
        latte: { surface: "#d9e4d6", raised: "#f0f5ec", sunken: "#bccdb8", ink: "#10241a", inkSoft: "#2c4436", inkFaint: "#3d5647", accent: "#8a1420", accentInk: "#ffffff", accentSoft: "#ecb8b4", liquid: "#a8141e", foam: "#fffaf0", brass: "#755416", cherry: "#a01822", sage: "#2a5f3c" },
        espresso: { surface: "#0a1f15", raised: "#112a1d", sunken: "#06150e", ink: "#f2ece0", inkSoft: "#c6c8b4", inkFaint: "#98a28e", accent: "#e0b860", accentInk: "#241800", accentSoft: "#5a430e", liquid: "#c43a3a", foam: "#fbf6ea", brass: "#c8a24a", cherry: "#ff8c80", sage: "#8cc498" } },
    tossacoin: {
        latte: { surface: "#ddd6c6", raised: "#f1ece0", sunken: "#c6bda8", ink: "#1c1710", inkSoft: "#40382a", inkFaint: "#51483a", accent: "#8c1e22", accentInk: "#ffffff", accentSoft: "#e6b4ac", liquid: "#7a5a24", foam: "#fbf6ea", brass: "#6b5418", cherry: "#941f22", sage: "#46592e" },
        espresso: { surface: "#14120e", raised: "#201c16", sunken: "#0c0a07", ink: "#ece5d4", inkSoft: "#beb5a0", inkFaint: "#948b76", accent: "#d8dade", accentInk: "#1a1c20", accentSoft: "#4a4e56", liquid: "#a8792e", foam: "#f6f0e0", brass: "#c8a860", cherry: "#ff8878", sage: "#a0b47a" } },
    podbay: {
        latte: { surface: "#f0f0ed", raised: "#ffffff", sunken: "#dadad6", ink: "#141414", inkSoft: "#3a3a3a", inkFaint: "#505050", accent: "#b3151f", accentInk: "#ffffff", accentSoft: "#f4b8b6", liquid: "#d8661a", foam: "#ffffff", brass: "#6a6a66", cherry: "#b3151f", sage: "#3a6048" },
        espresso: { surface: "#0e0f11", raised: "#191b1e", sunken: "#08090a", ink: "#f2f2f0", inkSoft: "#bcbdbd", inkFaint: "#8c8e90", accent: "#ff7a6c", accentInk: "#300400", accentSoft: "#6a1814", liquid: "#f08a30", foam: "#ffffff", brass: "#b8bcc0", cherry: "#ff8a80", sage: "#90c0a4" } },
    standoff: {
        latte: { surface: "#f2dcb0", raised: "#fcf0d4", sunken: "#dfc48e", ink: "#2c1c10", inkSoft: "#4c3624", inkFaint: "#5e4730", accent: "#97400e", accentInk: "#ffffff", accentSoft: "#f2bc8c", liquid: "#b4561a", foam: "#fff8e6", brass: "#705214", cherry: "#9c2c1a", sage: "#4c5c2a" },
        espresso: { surface: "#1a120b", raised: "#271c12", sunken: "#100a05", ink: "#f6e6c8", inkSoft: "#cdb896", inkFaint: "#a08c6c", accent: "#f09a50", accentInk: "#2c1200", accentSoft: "#64340e", liquid: "#d8702c", foam: "#fdf2dc", brass: "#c8a050", cherry: "#ff8a70", sage: "#a8b878" } },
    labspark: {
        latte: { surface: "#d8e0d0", raised: "#eef3e8", sunken: "#bfcab4", ink: "#121a12", inkSoft: "#303c2e", inkFaint: "#44513f", accent: "#33600e", accentInk: "#ffffff", accentSoft: "#c2e09a", liquid: "#9a5a20", foam: "#fbfdf2", brass: "#6e5424", cherry: "#96281e", sage: "#33600e" },
        espresso: { surface: "#0c110d", raised: "#161d17", sunken: "#070a08", ink: "#e8ecd8", inkSoft: "#b6beaa", inkFaint: "#8a947e", accent: "#a4e04c", accentInk: "#142400", accentSoft: "#3a5610", liquid: "#c8783a", foam: "#f6fae8", brass: "#c8a468", cherry: "#ff8c78", sage: "#94c078" } }
};
list.forEach(t => Object.assign(t, own[t.id] ?? {}));
list.forEach(t => Object.assign(t, { latte: glassOf(t.latte, false, worlds[t.id]?.solid), espresso: glassOf(t.espresso, true, worlds[t.id]?.solid) }));
const byId = {};
list.forEach(t => byId[t.id] = t);
