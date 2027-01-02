.pragma library
.import "House.js" as House

// The house family: looks that keep the house's own hand (Themes.js glyphs "sprinkle": Donut town, "lattice": Damn
// fine coffee, "round": Second breakfast, "piping": Little chef, "grain": Spice harvest, "tuft": Pride rock, "bean": Orange
// couch, "staple": Paper company, "patch": Valley farm, "heart": Dream house, "jasmine": Uncle's tea shop, "pass": Yes, chef, "saucer": Cup and saucer, "candy": Dalgona game, "gazebo": Small-town
// refill, "calling": Phantom roast, "hull": Ship's cat, "bins": Macrodata refill, "hearth": Twenty-two minutes, "lumen": Hollow roast, "carved": Temple of crumb, "barrel": Bigger boat, "luggage": Marmalade platform,
// "ribbon": Pastry box pink, "stamp": Border stamp, "gilt": Golden tree, "marble": Underworld espresso, "shelter": Vault brew,
// "visor": Orange power suit, "wetpaint": Ink turf, "inkwash": Sumi-e sunrise, "isles": Impossible pour, "hedge": Garden honk, "deepbrass": Rapture deco, "galley": Kitchen on fire, "scraps": Roll the roast, "icefall": Summit strawberry, "ranger": Fire lookout, "nightwatch": Gaslamp hunt, "crewship": Emergency meeting, "sealab": Deep base, "frontier": Frontier town, "kraft": Cardboard box, "boulevard": Sunset city, "coinop": Invaders, "thicket": Overgrown city, "riddler": Puzzle top hat, "reedwind": Pampas wind, "deckhand": Tavern at sea, "rooftop": Leap of faith, "crystalcave": Crystal menu, "huntgear": Hunt camp, "labgrime": Crowbar, "galleydark": Hungry ship, "sparring": Street dojo, "foghush": Ash fog, "minegear": Mine shaft, "paintwall": Paint on the wall, "castlehall": Whip and candle, "embergear": Heat generator, "drainworks": Industrial rain, "ashkeep": Ash and bonfire, "skyruin": Floating garden ruin, "redfield": Potato farm, "coldhearth": Frost axe, "lanenight": White Russian lane, "wintercare": Hedge maze roast, "harbouroven": Bakery by the sea, "brothhouse": Noodle-shop dojo, "snowinn": Northern crest, "farmcoord": Dust bowl, "basementoffice": The truth is in there, "parceldock": Delivery city, "porchdojo": Wax on, "templeyard": Temple gong, "cashcage": Casino heist, "roadsidelab": Desert blue, "squadroom": Precinct nine, "readyroom": Flight deck, "tavernkit": Natural twenty, "serviceshaft": Tower on Christmas Eve, "oldtown": We all float, "pithall": Arena sand, "bootroom": Biscuits with the boss, "chessclub": Mate in two, "harbourtown": Wood for wheat, "warrigyard": Chrome and coffee, "canalworks": By order of the barista, "snowgarden": Yellow and black, "cardroom": Full house roast, "bogvillage": Toss a coin, "pearlship": Pod bay brew, "dustfort": Three-way standoff, "stormtower": Lab spark). Their marks are the house's, unchanged (House.js, and the shared skeletons it draws in its pen:
// Glyphs.houseMark); their props are their own, drawn here in the house pen and by its rule (House.rule: a 24 px grid,
// strokes centred in 3..21, outer corners 2 px and inner 1 px, round caps and joins, an outline with at most one solid
// accent, the stroke 1.5 real px and the `s` variant at 18 px and under). HouseGlyph draws them.
// d: the outline; fill: the one solid accent; level: a gauge's inside, tinted under the outline as it fills (so no
// line inside it is hidden); a workspace mark has its empty and active forms beside it (name_empty, name_active),
// each a different shape, not only a different colour.
var rule = { engine: "house", smallAt: House.rule.smallAt };

// the gauges neither look names (Theme.prop's fallbacks): the house hand's chip, memory, flame and drive
var gauges = {
    prop_chip: { d: "M8 6h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM10 6V3M14 6V3M10 18v3M14 18v3M6 10H3M6 14H3M18 10h3M18 14h3",
        fill: "M10 10h4v4h-4Z", level: "M8 6h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z" },
    prop_ram: { d: "M4.5 7h15a1.5 1.5 0 0 1 1.5 1.5V15H3V8.5A1.5 1.5 0 0 1 4.5 7ZM6 15v3M9 15v3M15 15v3M18 15v3",
        fill: "M6 9.5h3v3H6ZM10.5 9.5h3v3h-3ZM15 9.5h3v3h-3Z", level: "M4.5 7h15a1.5 1.5 0 0 1 1.5 1.5V15H3V8.5A1.5 1.5 0 0 1 4.5 7Z" },
    prop_flame: { d: "M12 3c1 3.5 6 5.5 6 11a6 6 0 0 1-12 0c0-2.5 1-4.2 2.5-5.5c0 2 1 3 2 3.5C10 8.5 11 5.5 12 3Z",
        fill: "M12 13.5c1 1.2 2.5 2 2.5 3.8a2.5 2.5 0 0 1-5 0c0-1.8 1.5-2.6 2.5-3.8Z",
        level: "M12 3c1 3.5 6 5.5 6 11a6 6 0 0 1-12 0c0-2.5 1-4.2 2.5-5.5c0 2 1 3 2 3.5C10 8.5 11 5.5 12 3Z" },
    // an upright hard disk: its platter, the arm reading it, the hub solid
    prop_drive: { d: "M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM17 10a5 5 0 1 1-10 0a5 5 0 1 1 10 0ZM16 18.5L12.8 13.2", fill: "M13.3 10a1.3 1.3 0 1 1-2.6 0a1.3 1.3 0 1 1 2.6 0Z", level: "M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" }
};

// Donut town: a cartoon town's plant, its lunch hour and its couch
var sprinkle = {
    // the workspaces: a donut seen from above, its hole open; empty a plain one, with windows iced (a wavy edge, a few
    // sprinkles cut out from 24 px up), active iced solid with a big bite out of its top right, three tooth marks (at 18
    // px and under the bitten ring alone)
    prop_donut: { d: "M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0ZM15.6 12a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0Z", fill: "M19.25 12L19.06 12.46L18.76 12.89L18.39 13.27L18.04 13.62L17.74 13.95L17.54 14.3L17.44 14.68L17.42 15.13L17.43 15.63L17.41 16.15L17.32 16.67L17.13 17.13L16.81 17.49L16.39 17.72L15.89 17.83L15.37 17.83L14.85 17.77L14.37 17.72L13.94 17.71L13.55 17.8L13.19 17.99L12.83 18.27L12.43 18.6L12 18.9L11.53 19.13L11.05 19.22L10.58 19.15L10.15 18.92L9.77 18.57L9.46 18.14L9.19 17.7L8.93 17.31L8.66 17L8.33 16.78L7.94 16.63L7.47 16.53L6.96 16.42L6.46 16.25L6.02 16L5.68 15.65L5.49 15.21L5.43 14.72L5.51 14.2L5.66 13.7L5.84 13.23L5.97 12.79L6.01 12.39L5.95 12L5.79 11.59L5.57 11.15L5.35 10.68L5.19 10.18L5.15 9.67L5.26 9.21L5.51 8.8L5.9 8.48L6.37 8.24L6.86 8.06L7.33 7.9L7.72 7.72L8.04 7.49L8.29 7.17L8.5 6.77L8.72 6.31L8.96 5.84L9.28 5.43L9.66 5.12L10.11 4.95L10.6 4.95L11.09 5.09L11.56 5.33L12 5.6L12.4 5.85L12.79 6.03L13.17 6.1L13.59 6.07L14.05 5.97L14.55 5.85L15.07 5.77L15.58 5.79L16.05 5.94L16.43 6.23L16.7 6.64L16.88 7.12L16.96 7.65L17.01 8.15L17.08 8.61L17.2 9L17.41 9.33L17.72 9.63L18.1 9.93L18.51 10.26L18.88 10.63L19.15 11.06L19.28 11.52ZM15.6 12a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0ZM5.61 10.51L7.16 8.95L7.87 9.66L6.31 11.22ZM13.8 6.48L16 6.48L16 7.48L13.8 7.48ZM11.73 18.5L9.82 17.4L10.32 16.53L12.23 17.63ZM17.95 12.88L17.95 15.08L16.95 15.08L16.95 12.88Z", s: { d: "M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0ZM15.9 12a3.9 3.9 0 1 1-7.8 0a3.9 3.9 0 1 1 7.8 0Z", fill: "M19.25 12L19.08 12.46L18.79 12.89L18.45 13.28L18.12 13.64L17.83 13.98L17.64 14.33L17.53 14.73L17.49 15.17L17.48 15.66L17.44 16.18L17.34 16.68L17.13 17.13L16.81 17.49L16.39 17.73L15.91 17.84L15.39 17.87L14.88 17.83L14.4 17.8L13.97 17.81L13.58 17.9L13.21 18.08L12.84 18.35L12.44 18.65L12 18.93L11.53 19.14L11.05 19.22L10.58 19.15L10.14 18.93L9.76 18.59L9.44 18.19L9.16 17.77L8.89 17.39L8.61 17.08L8.27 16.86L7.88 16.7L7.42 16.58L6.93 16.45L6.44 16.26L6.01 16L5.68 15.65L5.48 15.21L5.42 14.73L5.48 14.21L5.61 13.71L5.76 13.24L5.87 12.81L5.91 12.4L5.85 12L5.71 11.59L5.51 11.15L5.31 10.67L5.17 10.17L5.14 9.67L5.26 9.21L5.51 8.8L5.88 8.47L6.34 8.22L6.81 8.02L7.26 7.85L7.66 7.66L7.98 7.41L8.24 7.1L8.46 6.7L8.69 6.26L8.95 5.81L9.27 5.42L9.66 5.12L10.11 4.95L10.6 4.94L11.09 5.06L11.56 5.28L12 5.53L12.41 5.77L12.8 5.93L13.19 6.01L13.61 5.99L14.07 5.9L14.57 5.81L15.08 5.75L15.59 5.78L16.05 5.94L16.43 6.23L16.71 6.63L16.9 7.1L17 7.61L17.07 8.11L17.15 8.56L17.29 8.95L17.5 9.29L17.8 9.6L18.17 9.91L18.55 10.24L18.9 10.63L19.16 11.06L19.28 11.52ZM15.9 12a3.9 3.9 0 1 1-7.8 0a3.9 3.9 0 1 1 7.8 0Z" } },
    prop_donut_empty: { d: "M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0ZM15.6 12a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0Z", s: { d: "M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0ZM15.9 12a3.9 3.9 0 1 1-7.8 0a3.9 3.9 0 1 1 7.8 0Z" } },
    prop_donut_active: { d: "M14.86 3.47A9 9 0 1 0 20.53 9.14A1.81 1.81 0 0 1 17.18 9.2A1.81 1.81 0 0 1 14.8 6.82A1.81 1.81 0 0 1 14.86 3.47ZM15.6 12A3.6 3.6 0 1 1 8.4 12A3.6 3.6 0 1 1 15.6 12Z", fill: "M19.25 12L19.42 12.26L19.55 12.53L19.65 12.8L19.7 13.08L19.68 13.35L19.6 13.62L19.47 13.86L19.28 14.09L19.06 14.29L18.81 14.48L18.56 14.65L18.33 14.82L18.12 14.98L17.94 15.16L17.8 15.35L17.7 15.56L17.64 15.81L17.6 16.07L17.58 16.36L17.55 16.66L17.51 16.96L17.45 17.26L17.35 17.54L17.2 17.78L17.01 17.98L16.79 18.13L16.52 18.23L16.23 18.28L15.93 18.29L15.62 18.28L15.32 18.25L15.04 18.23L14.77 18.22L14.52 18.24L14.29 18.3L14.08 18.4L13.88 18.54L13.68 18.72L13.47 18.93L13.26 19.14L13.03 19.35L12.79 19.53L12.54 19.68L12.27 19.77L12 19.8L11.73 19.77L11.46 19.68L11.21 19.53L10.97 19.35L10.74 19.14L10.53 18.93L10.32 18.72L10.12 18.54L9.92 18.4L9.71 18.3L9.48 18.24L9.23 18.22L8.96 18.23L8.68 18.25L8.38 18.28L8.07 18.29L7.77 18.28L7.48 18.23L7.21 18.13L6.99 17.98L6.8 17.78L6.65 17.54L6.55 17.26L6.49 16.96L6.45 16.66L6.42 16.36L6.4 16.07L6.36 15.81L6.3 15.56L6.2 15.35L6.06 15.16L5.88 14.98L5.67 14.82L5.44 14.65L5.19 14.48L4.94 14.29L4.72 14.09L4.53 13.86L4.4 13.62L4.32 13.35L4.3 13.08L4.35 12.8L4.45 12.53L4.58 12.26L4.75 12L4.92 11.75L5.09 11.52L5.23 11.29L5.34 11.06L5.4 10.84L5.42 10.6L5.4 10.35L5.34 10.09L5.27 9.81L5.19 9.52L5.12 9.22L5.08 8.92L5.08 8.63L5.14 8.35L5.25 8.1L5.41 7.88L5.62 7.7L5.87 7.55L6.15 7.43L6.45 7.34L6.74 7.26L7.02 7.19L7.27 7.1L7.5 7L7.69 6.87L7.86 6.7L8 6.49L8.13 6.26L8.25 6L8.37 5.72L8.52 5.45L8.68 5.19L8.87 4.97L9.09 4.79L9.33 4.67L9.6 4.61L9.88 4.6L10.17 4.65L10.46 4.74L10.74 4.86L11.01 4.99L11.28 5.11L11.53 5.21L11.77 5.28L12 5.3L12.23 5.28L12.47 5.21L12.72 5.11L12.99 4.99L13.26 4.86L13.39 5.45L13.47 6.12L13.56 6.56L13.66 6.9L13.76 7.17L13.86 7.41L13.95 7.61L14.05 7.8L14.14 7.97L14.24 8.12L14.33 8.26L14.43 8.4L14.52 8.53L14.62 8.65L14.72 8.76L14.82 8.87L14.92 8.98L15.02 9.08L15.13 9.18L15.24 9.28L15.35 9.38L15.47 9.48L15.6 9.57L15.74 9.67L15.88 9.76L16.03 9.86L16.2 9.95L16.39 10.05L16.59 10.14L16.83 10.24L17.1 10.34L17.44 10.44L17.88 10.53L18.55 10.61L18.6 10.84L18.66 11.06L18.77 11.29L18.91 11.52L19.08 11.75ZM15.6 12A3.6 3.6 0 1 1 8.4 12A3.6 3.6 0 1 1 15.6 12Z", s: { d: "M14.24 3.28A9 9 0 1 0 20.72 9.76A2.83 2.83 0 0 1 15.68 8.32A2.83 2.83 0 0 1 14.24 3.28ZM15.6 12A3.6 3.6 0 1 1 8.4 12A3.6 3.6 0 1 1 15.6 12Z" } },
    // the launcher: the family's television, rabbit ears, its screen solid
    prop_tv: { d: "M5 7.5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2ZM12 7.5L8 3M12 7.5l4-4.5M6 19.5l-1 1.5M18 19.5l1 1.5M18.75 11.25a1 1 0 1 1-2 0a1 1 0 1 1 2 0ZM16.75 15.5h2",
        fill: "M6.5 10h7a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1Z" },
    // the tool: a hard hat, its ridge solid
    prop_hardhat: { d: "M4.5 16v-1a7.5 7.5 0 0 1 15 0v1M4 16h16a1 1 0 0 1 1 1v.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V17a1 1 0 0 1 1-1Z",
        fill: "M10.5 7.65a7.5 7.5 0 0 1 3 0V16h-3Z" },
    // the battery: a barrel of glowing waste, filling; a drip over its rim
    prop_barrel: { d: "M7 3.5h10c1.2 2.5 1.8 5.3 1.8 8.5s-.6 6-1.8 8.5H7c-1.2-2.5-1.8-5.3-1.8-8.5S5.8 6 7 3.5ZM5.6 8.5h12.8M5.6 15.5h12.8",
        fill: "M9.5 3.5h2.5v3.2a1.25 1.25 0 0 1-2.5 0Z", level: "M7 3.5h10c1.2 2.5 1.8 5.3 1.8 8.5s-.6 6-1.8 8.5H7c-1.2-2.5-1.8-5.3-1.8-8.5S5.8 6 7 3.5Z" },
    // the money: a dollar bill, its portrait solid
    prop_bill: { d: "M5 6.5h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM6 9.5h1.5M16.5 14.5h1.5",
        fill: "M14.6 12a2.6 2.6 0 1 1-5.2 0a2.6 2.6 0 1 1 5.2 0Z" },
    // the counter: a bowling pin and its ball, the stripe and the ball solid
    prop_pin: { d: "M11 21L6 21L5.77 20.68L5.54 20.33L5.31 19.95L5.08 19.54L4.86 19.11L4.66 18.64L4.48 18.14L4.32 17.62L4.19 17.08L4.09 16.51L4.02 15.91L4 15.3L4.06 14.55L4.21 13.85L4.45 13.2L4.75 12.59L5.09 12.02L5.45 11.49L5.81 10.98L6.15 10.51L6.45 10.05L6.69 9.62L6.84 9.2L6.9 8.8L6.88 8.51L6.83 8.24L6.74 7.98L6.64 7.73L6.52 7.48L6.4 7.24L6.28 6.99L6.16 6.74L6.06 6.48L5.97 6.21L5.92 5.91L5.9 5.6L5.92 5.23L5.99 4.89L6.1 4.56L6.24 4.26L6.42 3.98L6.64 3.74L6.88 3.52L7.16 3.34L7.46 3.2L7.79 3.09L8.13 3.02L8.5 3L8.5 3L8.87 3.02L9.21 3.09L9.54 3.2L9.84 3.34L10.12 3.52L10.36 3.74L10.58 3.98L10.76 4.26L10.9 4.56L11.01 4.89L11.08 5.23L11.1 5.6L11.08 5.91L11.03 6.21L10.94 6.48L10.84 6.74L10.72 6.99L10.6 7.24L10.48 7.48L10.36 7.73L10.26 7.98L10.17 8.24L10.12 8.51L10.1 8.8L10.16 9.2L10.31 9.62L10.55 10.05L10.85 10.51L11.19 10.98M20.8 16.2a4.8 4.8 0 1 1-9.6 0a4.8 4.8 0 1 1 9.6 0Z",
        fill: "M6.77 9.4L10.23 9.4L11.49 11.4L5.51 11.4ZM20.8 16.2a4.8 4.8 0 1 1-9.6 0a4.8 4.8 0 1 1 9.6 0ZM15.8 14a.9 .9 0 1 1-1.8 0a.9 .9 0 1 1 1.8 0ZM18.4 14.2a.9 .9 0 1 1-1.8 0a.9 .9 0 1 1 1.8 0ZM17.4 16.7a.9 .9 0 1 1-1.8 0a.9 .9 0 1 1 1.8 0Z" },
    // the tray: the family couch
    prop_couch: { d: "M5.5 11.5V8a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v3.5M3 18V12.5a1.5 1.5 0 0 1 3 0V15h12v-2.5a1.5 1.5 0 0 1 3 0V18ZM5 18v2.5M19 18v2.5M12 6v5" }
};

// Damn fine coffee: a diner in a small town, in the woods
var lattice = {
    // the workspaces: cherries; empty one cherry on a short stem, with windows the pair, active the pair solid under a leaf
    prop_cherries: { d: "M11 16.4a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0ZM20.4 16.9a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0ZM7.4 12.8C8 9 10.4 6 14 4.5M16.8 13.3C16.5 9.7 15.4 6.7 14 4.5" },
    prop_cherries_empty: { d: "M15.6 16.4a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0ZM12 12.8C12.2 10.6 13 8.9 14.4 7.6" },
    prop_cherries_active: { d: "M11 16.4a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0ZM20.4 16.9a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0ZM7.4 12.8C8 9 10.4 6 14 4.5M16.8 13.3C16.5 9.7 15.4 6.7 14 4.5M14 4.5c1.5-1.4 4.3-1.6 6.5-.3c-1.5 1.6-4.4 1.9-6.5.3Z",
        fill: "M11 16.4a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0ZM20.4 16.9a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0Z" },
    // the launcher: a slice of cherry pie, its crust crimped, a lattice on top, the filling solid on its cut face
    prop_pie: { d: "M3 15L13.5 4.5Q15.4 3.2 16.6 5Q18.4 4.6 19 6.6Q20.9 7 21 9V13.5L3 19ZM3 15L21 9M7.2 10.8L10.2 12.6M10.35 7.65L15.6 10.8M17.6 6.4L12.5 10M14.5 6.2L8 11.6",
        fill: "M3 15L21 9v2.4L3 17.4Z" },
    // the tool: an owl on a branch, an egg of a body, big round eyes, its beak solid
    prop_owl: { d: "M12 4C16.4 4 18.5 9.5 18.5 13.2C18.5 16.9 15.6 19 12 19S5.5 16.9 5.5 13.2C5.5 9.5 7.6 4 12 4ZM8.6 5.6L8.1 3.8M15.4 5.6L15.9 3.8M11.6 9.5a2.4 2.4 0 1 1-4.8 0a2.4 2.4 0 1 1 4.8 0ZM17.2 9.5a2.4 2.4 0 1 1-4.8 0a2.4 2.4 0 1 1 4.8 0ZM7.6 13.5c.4 2 1.4 3.3 2.8 4M16.4 13.5c-.4 2-1.4 3.3-2.8 4M3 21H21M10.5 19v2M13.5 19v2", fill: "M10.8 12h2.4L12 14.4Z" },
    // the battery: a jar of cherry preserves, filling, its label on it and its lid solid
    prop_preserves: { d: "M7.5 7.5h9a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2V9.5a2 2 0 0 1 2-2ZM9 12h6a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z",
        fill: "M7.5 3h9a1 1 0 0 1 1 1v2.5h-11V4a1 1 0 0 1 1-1Z", level: "M7.5 7.5h9a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2V9.5a2 2 0 0 1 2-2Z" },
    // the money: a dime, a cent sign on it
    prop_dime: { d: "M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0ZM14.4 9.6A3.4 3.4 0 1 0 14.4 14.4M12.5 7v10" },
    // the counter: a milkshake at the counter, a cherry on its cream
    prop_shake: { d: "M6 9h12l-2.2 8.5a2 2 0 0 1-1.9 1.5h-3.8a2 2 0 0 1-1.9-1.5ZM12 19v2M9 21h6M6 9c-.2-2 1.4-3 2.7-2.6C9.2 5 11 4.6 12.3 5.4c1.4-.6 3.2.1 3.5 1.5c1.4 0 2.4 1 2.2 2.1M15 6.2L17 3",
        fill: "M13.3 3.7a1.3 1.3 0 1 1-2.6 0a1.3 1.3 0 1 1 2.6 0Z" },
    // the tray: a picnic basket, cherries in it
    prop_basket: { d: "M3.5 11h17l-1.7 8.4a2 2 0 0 1-2 1.6H7.2a2 2 0 0 1-2-1.6ZM4.3 15h15.4M9 11l.5 10M15 11l-.5 10M6.5 11a5.5 5.5 0 0 1 11 0",
        fill: "M11.6 9.3a1.6 1.6 0 1 1-3.2 0a1.6 1.6 0 1 1 3.2 0ZM15.2 9.3a1.6 1.6 0 1 1-3.2 0a1.6 1.6 0 1 1 3.2 0Z" }
};

// Second breakfast: a round door in a hill
var round = {
    // the workspaces: an acorn, its cap wider than the nut; empty the acorn alone, with windows a leaf on its stem, active
    // the nut solid under a scaled cap, the leaf
    prop_acorn: { d: "M4 11.89C4 6.8 16 6.8 16 11.89ZM4.9 11.89C4.9 17.55 8.21 20.31 10 21C11.79 20.31 15.1 17.55 15.1 11.89ZM10 7.8L10.7 5.4M10.8 5.6C12.6 3.2 16 2.4 19.8 3.2C18.8 6.4 15 7.6 10.8 5.6ZM10.8 5.6L16.6 4.4", s: { d: "M3.5 11.89C3.5 6.8 16.5 6.8 16.5 11.89ZM5.5 11.89C5.5 17.55 8.43 20.31 10 21C11.57 20.31 14.5 17.55 14.5 11.89ZM10 7.8L10.7 5.4M10.8 5.6C12.6 3.2 16 2.4 19.8 3.2C18.8 6.4 15 7.6 10.8 5.6ZM10.8 5.6L16.6 4.4" } },
    prop_acorn_empty: { d: "M5.8 11.5C5.8 6.2 18.2 6.2 18.2 11.5ZM6.7 11.5C6.7 17.4 10.14 20.28 12 21C13.86 20.28 17.3 17.4 17.3 11.5ZM12 7.2L12.7 4.8", s: { d: "M5.2 11.56C5.2 6.4 18.8 6.4 18.8 11.56ZM7.2 11.56C7.2 17.3 10.32 20.1 12 20.8C13.68 20.1 16.8 17.3 16.8 11.56ZM12 7.4L12.7 5" } },
    prop_acorn_active: { d: "M4 11.89C4 6.8 16 6.8 16 11.89ZM4.9 11.89C4.9 17.55 8.21 20.31 10 21C11.79 20.31 15.1 17.55 15.1 11.89ZM10 7.8L10.7 5.4M7.3 8.1L10.3 11.89M12.7 8.1L9.7 11.89M10.8 5.6C12.6 3.2 16 2.4 19.8 3.2C18.8 6.4 15 7.6 10.8 5.6ZM10.8 5.6L16.6 4.4", fill: "M4.9 11.89C4.9 17.55 8.21 20.31 10 21C11.79 20.31 15.1 17.55 15.1 11.89Z", s: { d: "M5.2 11.56C5.2 6.4 18.8 6.4 18.8 11.56ZM7.2 11.56C7.2 17.3 10.32 20.1 12 20.8C13.68 20.1 16.8 17.3 16.8 11.56ZM12 7.4C12.2 5.4 13.4 4.2 15.4 4", fill: "M7.2 11.56C7.2 17.3 10.32 20.1 12 20.8C13.68 20.1 16.8 17.3 16.8 11.56Z" } },
    // the launcher: a kettle, its spout, the arched handle and the lid's knob (solid)
    prop_kettle: { d: "M6 20h12a1.5 1.5 0 0 0 1.5-1.5C19.5 12.5 16.5 9.5 12 9.5S4.5 12.5 4.5 18.5A1.5 1.5 0 0 0 6 20ZM7.5 11C7 4.5 17 4.5 16.5 11M5.3 14.5L3 10.5M5 17.5L3 10.5", fill: "M13.3 8.2a1.3 1.3 0 1 1-2.6 0a1.3 1.3 0 1 1 2.6 0Z" },
    // the tool: a mushroom, its spots solid
    prop_mushroom: { d: "M4 12C4 7 7.5 4 12 4S20 7 20 12ZM9.5 12v6.5a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2V12", fill: "M9.6 7.8a1.3 1.3 0 1 1-2.6 0a1.3 1.3 0 1 1 2.6 0ZM15.5 8.8a1.5 1.5 0 1 1-3 0a1.5 1.5 0 1 1 3 0Z" },
    // the battery: a mug of ale, filling, its foam solid
    prop_alemug: { d: "M6.5 8h8a1.5 1.5 0 0 1 1.5 1.5V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9.5A1.5 1.5 0 0 1 6.5 8ZM16 10.5h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2M8.5 11.5v6M12.5 11.5v6", fill: "M4.5 8.5C3.6 5.8 5.8 3.6 8 4.4C9 2.8 12.2 2.8 13 4.4C15.2 3.6 17.2 5.6 16.4 8.5Z", level: "M6.5 8h8a1.5 1.5 0 0 1 1.5 1.5V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9.5A1.5 1.5 0 0 1 6.5 8Z" },
    // the counter: a frying pan, an egg in it, the yolk solid
    prop_pan: { d: "M16.5 13a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0ZM16 10.7L21 7.5M13.5 12.4c.3 1.8-.9 3.6-2.8 3.4c-1.4.9-3.5.4-3.9-1.3c-1.3-.9-.8-3 .5-3.5c.4-1.7 2.6-2 3.6-1c1.4-.3 2.8.6 2.6 2.4Z", fill: "M11.3 13a1.5 1.5 0 1 1-3 0a1.5 1.5 0 1 1 3 0Z", s: { d: "M16.5 13a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0ZM16 10.7L21 7.5", fill: "M12 13a2 2 0 1 1-4 0a2 2 0 1 1 4 0Z" } },
    // a stack of silver pennies: the top one and the edges of the rest
    prop_coin: { d: "M20 7a8 3 0 1 1-16 0a8 3 0 1 1 16 0ZM4 7v10a8 3 0 0 0 16 0V7M4 10.5a8 3 0 0 0 16 0M4 14a8 3 0 0 0 16 0" },
    // a ring: the band and the stone set on it
    prop_ring: { d: "M18.5 14.5a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0ZM9.5 3.5h5l1.75 2L12 8.5L7.75 5.5Z", fill: "M9.5 3.5h5l1.75 2L12 8.5L7.75 5.5Z",
        level: "M18.5 14.5a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0Z" }
};

// Little chef: a restaurant kitchen
var piping = {
    // a chef's hat: the puff, its pleats and the band
    prop_toque: { d: "M7 15C4 14.5 2.8 11.5 4.2 9.3C5.2 7.7 7.2 7.3 8.4 7.9C9 5.3 10.4 4 12 4s3 1.3 3.6 3.9c1.2-.6 3.2-.2 4.2 1.4c1.4 2.2.2 5.2-2.8 5.7M7 15v4.5a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V15ZM10 11v4M14 11v4" },
    // a ladle: the bowl and the long handle, hung by its hook
    prop_ladle: { d: "M3.5 13.5h10a5 5 0 0 1-10 0ZM12.5 13.5L18.5 4.5a1.6 1.6 0 0 1 2.8 1.6", fill: "M3.5 13.5h10a5 5 0 0 1-10 0Z" },
    // a stock pot: the body, its handles, the lid and its knob
    prop_pot: { d: "M5 10.5h14v7.5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2ZM3 13h2M19 13h2M4 10.5h16M6.5 10.5a5.5 3 0 0 1 11 0", fill: "M13.5 6a1.5 1.5 0 1 1-3 0a1.5 1.5 0 1 1 3 0Z",
        level: "M5 10.5h14v7.5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Z" },
    // a chef's knife, laid on the diagonal: the broad blade, its short handle solid
    prop_knife: { d: "M8.3 12.91L18.06 3.15Q21.73 7.96 17.49 13.05L13.67 16.87Q12.97 17.57 12.26 16.87Z", fill: "M7.73 13.76L4.34 17.15Q3.21 18.28 4.34 19.41Q5.47 20.54 6.6 19.41L10 16.02Z" },
    // a pepper mill: its knob (solid), the cap, the waist and the base
    prop_mill: { d: "M8.5 20.5h7a1 1 0 0 0 1-1V19c0-2.8-2.5-4.2-2.5-7.5c0-1.4.4-2.4 1.2-3.5H8.8C9.6 9.1 10 10.1 10 11.5C10 14.8 7.5 16.2 7.5 19v.5a1 1 0 0 0 1 1ZM8.8 8C8 5.6 9.8 4.5 12 4.5S16 5.6 15.2 8M7.8 17.5h8.4", fill: "M13.1 3.9a1.1 1.1 0 1 1-2.2 0a1.1 1.1 0 1 1 2.2 0Z" },
    // a wheel of cheese, a wedge cut out of it
    prop_wheel: { d: "M14.2 12.38A8.5 3.5 0 1 1 19.7 10.48L12 9ZM3.5 9v5.5A8.5 3.5 0 0 0 14.2 17.88V12.38M12 9v5.5L14.2 17.88M12 14.5L19.7 15.98V10.48M19.7 15.98A8.5 3.5 0 0 0 20.5 14.5V9" },
    // a wedge of cheese: its top and front faces, the holes; empty without its holes, active with a flag stuck in it
    prop_cheese: { d: "M3 11l12.5-5.5L21 11v7.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 11h18M8.9 15.5a.9.9 0 1 1-1.8 0a.9.9 0 1 1 1.8 0ZM16.4 16.5a.9.9 0 1 1-1.8 0a.9.9 0 1 1 1.8 0Z" },
    prop_cheese_empty: { d: "M3 11l12.5-5.5L21 11v7.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 11h18" },
    prop_cheese_active: { d: "M3 11l12.5-5.5L21 11v7.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 11h18M8.9 15.5a.9.9 0 1 1-1.8 0a.9.9 0 1 1 1.8 0ZM16.4 16.5a.9.9 0 1 1-1.8 0a.9.9 0 1 1 1.8 0ZM9 8.5V3", fill: "M9 3l5 2-5 2Z" }
};

// Spice harvest: a desert under two suns
var grain = {
    // the launcher: a single bold drop of water, its highlight solid
    prop_drop: { d: "M12 3.2C9.4 7 6 10.4 6 14.5A6 6 0 0 0 18 14.5C18 10.4 14.6 7 12 3.2Z", fill: "M11.67 18.29L11.07 18.18L10.49 17.99L9.96 17.7L9.47 17.34L9.05 16.9L8.71 16.4L8.45 15.85L8.28 15.27L8.2 14.67L8.23 14.06L8.34 13.46L8.56 12.89L8.84 13.6L9.22 14.17L9.62 14.6L9.97 14.92L10.25 15.16L10.44 15.4L10.55 15.68L10.63 16.04L10.72 16.51L10.89 17.07L11.2 17.68L11.67 18.29Z" },
    // the tool: a curved dagger, its guard, the handle solid
    prop_crysknife: { d: "M10 14C9.4 9 10.8 5.6 14.2 3C13.2 6.6 13.6 10.2 14.4 14M7.5 14.5H16.5", fill: "M10.8 15.5h2.6v3.6a1.3 1.3 0 0 1-2.6 0Z" },
    // the battery: a water jerrycan, filling, its cap solid
    prop_jug: { d: "M6 8H18A1.5 1.5 0 0 1 19.5 9.5V19A1.5 1.5 0 0 1 18 20.5H6A1.5 1.5 0 0 1 4.5 19V9.5A1.5 1.5 0 0 1 6 8ZM12 8V4.8A1.3 1.3 0 0 1 13.3 3.5H17.7A1.3 1.3 0 0 1 19 4.8V8M8.4 11.6L15.6 17M15.6 11.6L8.4 17", fill: "M6.4 4.4h3.2v3.6H6.4Z", level: "M6 8H18A1.5 1.5 0 0 1 19.5 9.5V19A1.5 1.5 0 0 1 18 20.5H6A1.5 1.5 0 0 1 4.5 19V9.5A1.5 1.5 0 0 1 6 8Z" },
    // the counter: an hourglass, the sand fallen (solid)
    prop_hourglass: { d: "M6 3.5H18M6 20.5H18M8 3.5C8 9 11 10.5 11 12S8 15 8 20.5M16 3.5C16 9 13 10.5 13 12S16 15 16 20.5", fill: "M9.2 20.5C9.6 17.8 11 16.6 12 16.6S14.4 17.8 14.8 20.5Z" },
    // the tray: a drawstring sack, ruffled at the top, its strings hanging, the cinch solid
    prop_pouch: { d: "M9.2 9.8C5.6 11.4 4.4 14.6 4.6 17.2C4.8 19.6 7.4 20.5 12 20.5S19.2 19.6 19.4 17.2C19.6 14.6 18.4 11.4 14.8 9.8M9.4 8.2C8.2 7.2 7 5.4 7.4 4C8.8 4.6 9.6 4 10.4 3.4C11.2 4.2 12.8 4.2 13.6 3.4C14.4 4 15.2 4.6 16.6 4C17 5.4 15.8 7.2 14.6 8.2M15.4 9C17.4 9.6 18.6 10.8 18.8 12.6M15.4 9C16.4 10.6 16.4 12.2 15.8 13.6", fill: "M9 8h6a1 1 0 0 1 0 2H9a1 1 0 0 1 0-2Z" },
    // the money: a bowl heaped with spice, the heap solid, loose grains in it
    prop_spice: { d: "M3.5 14H20.5C20.2 17.8 16.6 20.5 12 20.5S3.8 17.8 3.5 14Z", fill: "M5.4 14C6.4 10.2 8.8 7.6 12 7.6S17.6 10.2 18.6 14ZM10.6 11A0.6 0.6 0 1 1 9.4 11A0.6 0.6 0 1 1 10.6 11ZM14.2 10.2A0.6 0.6 0 1 1 13 10.2A0.6 0.6 0 1 1 14.2 10.2ZM15.2 12.6A0.6 0.6 0 1 1 14 12.6A0.6 0.6 0 1 1 15.2 12.6ZM9 12.8A0.6 0.6 0 1 1 7.8 12.8A0.6 0.6 0 1 1 9 12.8Z" },
    // the workspaces: a sun; empty its disc, with windows its rays, active the two suns, solid
    prop_sun: { d: "M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12ZM18.6 12L20.8 12M16.67 16.67L18.22 18.22M12 18.6L12 20.8M7.33 16.67L5.78 18.22M5.4 12L3.2 12M7.33 7.33L5.78 5.78M12 5.4L12 3.2M16.67 7.33L18.22 5.78" },
    prop_sun_empty: { d: "M17.5 12A5.5 5.5 0 1 1 6.5 12A5.5 5.5 0 1 1 17.5 12Z" },
    prop_sun_active: { d: "M12.6 13.6A4.6 4.6 0 1 1 3.4 13.6A4.6 4.6 0 1 1 12.6 13.6ZM20.4 8A2.4 2.4 0 1 1 15.6 8A2.4 2.4 0 1 1 20.4 8Z", fill: "M12.6 13.6A4.6 4.6 0 1 1 3.4 13.6A4.6 4.6 0 1 1 12.6 13.6ZM20.4 8A2.4 2.4 0 1 1 15.6 8A2.4 2.4 0 1 1 20.4 8Z" }
};

// Pride rock: a savanna at sunset
var tuft = {
    // the launcher: a baobab, its fat bottle trunk solid, short stubby branches spread at the top
    prop_baobab: { d: "M8.4 20.5C7.4 18.4 7.2 15.6 7.8 13.4C8.4 11.6 9.6 10.6 10 9.4H14C14.4 10.6 15.6 11.6 16.2 13.4C16.8 15.6 16.6 18.4 15.6 20.5ZM3.5 20.5H20.5M10.4 9.6L5.6 6.4L3.6 6.8M5.6 6.4L5.4 4M11.4 9.4L9.4 4.4M12.6 9.4L14.6 4.4M13.6 9.6L18.4 6.4L20.4 6.8M18.4 6.4L18.6 4", fill: "M8.4 20.5C7.4 18.4 7.2 15.6 7.8 13.4C8.4 11.6 9.6 10.6 10 9.4H14C14.4 10.6 15.6 11.6 16.2 13.4C16.8 15.6 16.6 18.4 15.6 20.5Z" },
    // the tool: an acacia, its forked trunk, the flat crown solid
    prop_tree: { d: "M11.6 20.5C12 17.6 12 15.6 11 13.6L7.4 9.4M11 13.6C12.6 12.4 14.6 11 16 9.4M12 16C13.6 14.8 15.4 14 18 13.6M7.5 20.5H16.5M4 9.4C3 9.4 3 7.4 4.6 7.2C5 5.4 7.4 5.2 8.4 6C9.6 4.4 12.6 4.4 13.6 5.6C15 4.6 17.6 5 18 6.6C20.4 6.6 21 9.4 19 9.4Z", fill: "M4 9.4C3 9.4 3 7.4 4.6 7.2C5 5.4 7.4 5.2 8.4 6C9.6 4.4 12.6 4.4 13.6 5.6C15 4.6 17.6 5 18 6.6C20.4 6.6 21 9.4 19 9.4Z" },
    // the battery: a squat clay water pot, wider than tall, a short wide neck under its flared rim (solid), a zigzag band; filling
    prop_waterpot: { d: "M9.4 7.4C9.4 8.5 9 9.1 8.1 9.5C5 10.7 3.4 12.7 3.4 15.1C3.4 18.3 6.2 20.3 9 20.5H15C17.8 20.3 20.6 18.3 20.6 15.1C20.6 12.7 19 10.7 15.9 9.5C15 9.1 14.6 8.5 14.6 7.4ZM7.6 5H16.4A1.15 1.15 0 0 1 16.4 7.3H7.6A1.15 1.15 0 0 1 7.6 5ZM5.6 13.2L7.2 14.5L8.8 13.2L10.4 14.5L12 13.2L13.6 14.5L15.2 13.2L16.8 14.5L18.4 13.2", fill: "M7.6 5H16.4A1.15 1.15 0 0 1 16.4 7.3H7.6A1.15 1.15 0 0 1 7.6 5Z", level: "M9.4 7.4C9.4 8.5 9 9.1 8.1 9.5C5 10.7 3.4 12.7 3.4 15.1C3.4 18.3 6.2 20.3 9 20.5H15C17.8 20.3 20.6 18.3 20.6 15.1C20.6 12.7 19 10.7 15.9 9.5C15 9.1 14.6 8.5 14.6 7.4Z" },
    // the counter: a goblet drum, laced, its waist band solid
    prop_drum: { d: "M5.5 6A6.5 2.2 0 1 0 18.5 6A6.5 2.2 0 1 0 5.5 6ZM5.5 6C5.5 10 9 11 9.6 13.6L8.4 20.5H15.6L14.4 13.6C15 11 18.5 10 18.5 6M7 9.4L10 13.4L12 8.4L14 13.4L17 9.4", fill: "M9.4 13.2h5.2v1.8H9.4Z" },
    // the tray: a tuft of grass
    prop_tuft: { d: "M12 20.5C12 14 10.5 9 7 4.5M12 20.5C12.4 13.4 14 8.4 17.6 3.6M11.6 20.5C10.6 16.4 8 13.6 3.8 12.4M12.4 20.5C13.4 16.6 16 14.2 20.2 13.4M5.5 20.5H18.5" },
    // the money: a pawprint, the pad solid
    prop_paw: { d: "M12 11.6C9 11.6 6.4 14.8 6.4 17.4S8.6 20.6 12 19.6S17.6 20 17.6 17.4S15 11.6 12 11.6ZM7.3 9.6A1.7 1.7 0 1 1 3.9 9.6A1.7 1.7 0 1 1 7.3 9.6ZM11.3 5.6A1.7 1.7 0 1 1 7.9 5.6A1.7 1.7 0 1 1 11.3 5.6ZM16.1 5.6A1.7 1.7 0 1 1 12.7 5.6A1.7 1.7 0 1 1 16.1 5.6ZM20.1 9.6A1.7 1.7 0 1 1 16.7 9.6A1.7 1.7 0 1 1 20.1 9.6Z", fill: "M12 11.6C9 11.6 6.4 14.8 6.4 17.4S8.6 20.6 12 19.6S17.6 20 17.6 17.4S15 11.6 12 11.6Z" },
    // the workspaces: the sun on the horizon; empty only its rim, with windows its rays, active risen whole (solid)
    prop_sunrise: { d: "M3 17H21M7.5 17A4.5 4.5 0 0 1 16.5 17M12 9.5V7.4M6.7 11.7L5.2 10.2M17.3 11.7L18.8 10.2" },
    prop_sunrise_empty: { d: "M3 17H21M7.5 17A4.5 4.5 0 0 1 16.5 17" },
    prop_sunrise_active: { d: "M3 20H21M16.5 11.5A4.5 4.5 0 1 1 7.5 11.5A4.5 4.5 0 1 1 16.5 11.5ZM12 3.5V4.6M5.2 6.2L6 7M18.8 6.2L18 7M3.5 11.5H4.8M19.2 11.5H20.5", fill: "M16.5 11.5A4.5 4.5 0 1 1 7.5 11.5A4.5 4.5 0 1 1 16.5 11.5Z" }
};

// Orange couch: a coffee house with a big couch
var bean = {
    // the launcher: the big couch, long and low, rolled arms as high as its back, three seat cushions solid
    prop_sofa: { d: "M5.6 12.4V10.4A1.8 1.8 0 0 1 7.4 8.6H16.6A1.8 1.8 0 0 1 18.4 10.4V12.4M3 17.6V10.4A1.6 1.6 0 0 1 6.2 10.4V17.6M21 17.6V10.4A1.6 1.6 0 0 0 17.8 10.4V17.6M3 17.6H21M4.6 17.6V19.6M19.4 17.6V19.6", fill: "M6.2 12.6H9.5V15.6H6.2ZM10.35 12.6H13.65V15.6H10.35ZM14.5 12.6H17.8V15.6H14.5Z" },
    // the tool: an acoustic guitar on the diagonal, its sound hole solid
    prop_guitar: { d: "M8.06 13.3C5.97 12.65 2.79 17.1 5.68 19.53C8.58 21.96 12.41 18.05 11.41 16.11C12.99 15.79 15.12 12.86 12.86 10.97C10.61 9.08 8.1 11.69 8.06 13.3ZM12.28 10.48L15.96 6.11M13.44 11.46L17.11 7.08M15.63 5.84L17.44 7.35L18.95 5.55Q19.38 5.03 18.87 4.6L18.09 3.95Q17.58 3.52 17.15 4.04ZM6.41 16.3L8.73 18.25", fill: "M11.39 14.56A1.4 1.4 0 1 1 9.59 13.05A1.4 1.4 0 1 1 11.39 14.56Z" },
    // the battery: a coffee pot, filling, its lid solid
    prop_carafe: { d: "M7.6 9C4.6 11 4 20.5 8 20.5H16C20 20.5 19.4 11 16.4 9ZM8.4 9L9 6.4M15.6 9L15 6.4M17.8 11H19A1 1 0 0 1 20 12V17A1 1 0 0 1 19 18H18.2M7.6 9L4.6 7.6", fill: "M8.4 6.4h7.2V4.6a1 1 0 0 0-1-1H9.4a1 1 0 0 0-1 1Z", level: "M7.6 9C4.6 11 4 20.5 8 20.5H16C20 20.5 19.4 11 16.4 9Z" },
    // the counter: a muffin in its pleated cup, the chips solid
    prop_muffin: { d: "M6 12.6H18L16.4 20.5H7.6ZM9.4 13.2L10 20M12 13.2V20.2M14.6 13.2L14 20M5 12.6C4.5 8.2 8 5 12 5S19.5 8.2 19 12.6Z", fill: "M10.3 9.4A0.9 0.9 0 1 1 8.5 9.4A0.9 0.9 0 1 1 10.3 9.4ZM13.9 8A0.9 0.9 0 1 1 12.1 8A0.9 0.9 0 1 1 13.9 8ZM15.9 10.6A0.9 0.9 0 1 1 14.1 10.6A0.9 0.9 0 1 1 15.9 10.6Z" },
    // the tray: a floor lamp, its shade solid
    prop_lamp: { d: "M7.4 9.6H16.6L14.8 3.5H9.2ZM12 9.6V20M8.5 20.5H15.5", fill: "M7.4 9.6H16.6L14.8 3.5H9.2Z" },
    // the money: a piggy bank side on, its snout, ear, legs and coin slot; a coin (solid) dropping in, a dot eye
    prop_piggy: { d: "M11.4 8.4C15.6 8.4 18.4 10.6 18.4 13.4C18.4 16.2 15.6 18.2 11.4 18.2S4.4 16.2 4.4 13.4S7.2 8.4 11.4 8.4ZM18.4 11.6H19.6A1 1 0 0 1 20.6 12.6V14.2A1 1 0 0 1 19.6 15.2H18.2M14 8.8L15.4 6.4L16.6 9.6M9.6 10.8H12.6M7.4 17.4V20.4M15.2 17.4V20.4M4.6 12.4C3.4 12.6 3 11.4 3.6 10.6", fill: "M12.7 4.8A1.6 1.6 0 1 1 9.5 4.8A1.6 1.6 0 1 1 12.7 4.8ZM17 12.1A0.9 0.9 0 1 1 15.2 12.1A0.9 0.9 0 1 1 17 12.1Z" },
    // the workspaces: a mug; empty plain, with windows steaming, active solid on its saucer
    prop_mug: { d: "M5.5 10H15.5V17A3 3 0 0 1 12.5 20H8.5A3 3 0 0 1 5.5 17ZM15.5 11.6H17A2.4 2.4 0 0 1 17 16.4H15.5M8.4 7.6C7.4 6.4 9.4 5.2 8.4 3.6M12.6 7.6C11.6 6.4 13.6 5.2 12.6 3.6" },
    prop_mug_empty: { d: "M5.5 10H15.5V17A3 3 0 0 1 12.5 20H8.5A3 3 0 0 1 5.5 17ZM15.5 11.6H17A2.4 2.4 0 0 1 17 16.4H15.5" },
    prop_mug_active: { d: "M5.5 10H15.5V16A3 3 0 0 1 12.5 19H8.5A3 3 0 0 1 5.5 16ZM15.5 11.4H17A2.2 2.2 0 0 1 17 15.8H15.5M8.4 7.6C7.4 6.4 9.4 5.2 8.4 3.6M12.6 7.6C11.6 6.4 13.6 5.2 12.6 3.6M3.5 21H18", fill: "M5.5 10H15.5V16A3 3 0 0 1 12.5 19H8.5A3 3 0 0 1 5.5 16Z" }
};

// Paper company: an open-plan office
var staple = {
    // the launcher: a stapler, its arm solid over the base
    prop_stapler: { d: "M4.6 18.2H19.4A1.2 1.2 0 0 1 19.4 20.6H4.6A1.2 1.2 0 0 1 4.6 18.2ZM4.4 18.2V12.6M17 18.2H19.6", fill: "M3.4 12.4C3.4 9.6 5 8.2 7.6 7.8L18.4 6.6A2.2 2.2 0 0 1 20.8 8.6V10.4A1.2 1.2 0 0 1 19.6 11.6V14.6H18.4V12.4L5.6 13.8A2 2 0 0 1 3.4 12.4Z" },
    // the tool: a paper clip, upright, its loops nested
    prop_clip: { d: "M9.4 8.6V14.6A2.2 2.2 0 0 0 13.8 14.6V7.6A4.1 4.1 0 0 0 5.6 7.6V14.6A6 6 0 0 0 17.6 14.6V8.2" },
    // the battery: a big office mug, filling, its label solid
    prop_officemug: { d: "M6 5H15A1.5 1.5 0 0 1 16.5 6.5V18.5A2 2 0 0 1 14.5 20.5H6.5A2 2 0 0 1 4.5 18.5V6.5A1.5 1.5 0 0 1 6 5ZM16.5 8.5H18A2.6 2.6 0 0 1 20.6 11.1V13.4A2.6 2.6 0 0 1 18 16H16.5", fill: "M8 9.5H13V13H8Z", level: "M6 5H15A1.5 1.5 0 0 1 16.5 6.5V18.5A2 2 0 0 1 14.5 20.5H6.5A2 2 0 0 1 4.5 18.5V6.5A1.5 1.5 0 0 1 6 5Z" },
    // the counter: a desk phone, the handset on top, its keypad solid
    prop_phone: { d: "M5 7.6C5 5.4 7.4 4.4 12 4.4S19 5.4 19 7.6V8.2A1 1 0 0 1 18 9.2H15.6A1 1 0 0 1 14.6 8.2V7.6H9.4V8.2A1 1 0 0 1 8.4 9.2H6A1 1 0 0 1 5 8.2ZM8.4 11H15.6L19.4 18.6A1.4 1.4 0 0 1 18.1 20.5H5.9A1.4 1.4 0 0 1 4.6 18.6Z", fill: "M10 13.6h4v4h-4Z" },
    // the tray: a filing cabinet, three drawers, their pulls solid
    prop_cabinet: { d: "M8 3.5H16A2 2 0 0 1 18 5.5V18.5A2 2 0 0 1 16 20.5H8A2 2 0 0 1 6 18.5V5.5A2 2 0 0 1 8 3.5ZM6 9.2H18M6 14.8H18", fill: "M10.6 5.6h2.8v1.4h-2.8ZM10.6 11.2h2.8v1.4h-2.8ZM10.6 16.8h2.8v1.4h-2.8Z" },
    // the money: a beet, its round root solid tapering to a tail, three leaves on their stalks
    prop_beet: { d: "M12 11C14.6 11 16.4 12.8 16.4 15.2C16.4 17.4 15 18.8 13.4 19.3C12.4 19.6 11.4 20.2 10.4 21C10.8 20 10.9 19.4 10.6 19.1C8.8 18.5 7.6 17 7.6 15.2C7.6 12.8 9.4 11 12 11ZM12 8.2C10.6 6.8 10.6 4.8 12 3.4C13.4 4.8 13.4 6.8 12 8.2ZM12 8.2L12 11M9.74 9.59C7.91 10.01 6.3 9.01 5.88 7.17C7.71 6.75 9.32 7.76 9.74 9.59ZM9.74 9.59L12 11M14.26 9.59C14.68 7.76 16.29 6.75 18.12 7.17C17.7 9.01 16.09 10.01 14.26 9.59ZM14.26 9.59L12 11", fill: "M12 11C14.6 11 16.4 12.8 16.4 15.2C16.4 17.4 15 18.8 13.4 19.3C12.4 19.6 11.4 20.2 10.4 21C10.8 20 10.9 19.4 10.6 19.1C8.8 18.5 7.6 17 7.6 15.2C7.6 12.8 9.4 11 12 11Z" },
    // the workspaces: a sheet of paper; empty blank, with windows dog-eared and written on, active two sheets, the front one solid
    prop_paper: { d: "M8 3.5H13.5L18 8V18.5A2 2 0 0 1 16 20.5H8A2 2 0 0 1 6 18.5V5.5A2 2 0 0 1 8 3.5ZM13.5 3.5V8H18M9 11.5H15M9 14.5H15M9 17.5H13" },
    prop_paper_empty: { d: "M8 3.5H16A2 2 0 0 1 18 5.5V18.5A2 2 0 0 1 16 20.5H8A2 2 0 0 1 6 18.5V5.5A2 2 0 0 1 8 3.5Z" },
    prop_paper_active: { d: "M9 3.5H16.6A1.9 1.9 0 0 1 18.5 5.4V16.5M5.5 7.5H11.5L15.5 11.5V18.6A1.9 1.9 0 0 1 13.6 20.5H7.4A1.9 1.9 0 0 1 5.5 18.6Z", fill: "M5.5 7.5H11.5L15.5 11.5V18.6A1.9 1.9 0 0 1 13.6 20.5H7.4A1.9 1.9 0 0 1 5.5 18.6Z" }
};

// Valley farm: a farm in the valley, crops in tilled rows
var patch = {
    // the launcher: a parsnip, the long root tapering to its tail, two rings on it, the leaves solid
    prop_parsnip: { d: "M9 9.2C10.6 8.4 13.4 8.4 15 9.2C15.2 13 13.6 17.4 12.4 20.6C12.2 21.1 11.8 21.1 11.6 20.6C10.4 17.4 8.8 13 9 9.2ZM9.6 12.2L11.4 12.6M14.2 15L12.8 15.4M12 8.6C11 6.6 9.2 5.2 6.4 5C6.6 7.2 8.6 8.6 11 8.8ZM12 8.6C12 6.2 12.6 4.4 14 3C15 4.6 14.2 7 12.6 8.6ZM12.6 8.8C14 7.2 16 6.6 18.4 7.2C17.4 8.8 15.2 9.4 13.2 9.2Z", fill: "M12 8.6C11 6.6 9.2 5.2 6.4 5C6.6 7.2 8.6 8.6 11 8.8ZM12 8.6C12 6.2 12.6 4.4 14 3C15 4.6 14.2 7 12.6 8.6ZM12.6 8.8C14 7.2 16 6.6 18.4 7.2C17.4 8.8 15.2 9.4 13.2 9.2Z" },
    // the tool: a watering can side on, the handle over its top, the long spout, the rose solid
    prop_can: { d: "M5.5 10.5H13.5A1 1 0 0 1 14.5 11.5V19.5A1 1 0 0 1 13.5 20.5H5.5A1 1 0 0 1 4.5 19.5V11.5A1 1 0 0 1 5.5 10.5ZM6.5 10.5C6.5 6.4 12.5 6.4 12.5 10.5M14.5 17.5L18.6 9.6M4.5 13.2C3 12.6 3 10.4 4.5 9.8", fill: "M17.2 8.9L20 7.2L21 9L18.4 10.6Z" },
    // the battery: a milk pail, wider at the rim, two hoops and the bail handle, filling; the rim solid
    prop_pail: { d: "M5.5 10H18.5L17 20.5H7ZM5.9 13H18.1M6.6 17.6H17.4M5.5 10C5.5 4.6 18.5 4.6 18.5 10", fill: "M4.8 9.2H19.2A.8 .8 0 0 1 19.2 10.8H4.8A.8 .8 0 0 1 4.8 9.2Z", level: "M5.5 10H18.5L17 20.5H7Z" },
    // the money: a gold coin, its rim, a star struck in it solid
    prop_coin: { d: "M20.6 12A8.6 8.6 0 1 1 3.4 12A8.6 8.6 0 1 1 20.6 12ZM18.4 12A6.4 6.4 0 1 1 5.6 12A6.4 6.4 0 1 1 18.4 12Z", fill: "M12 8.1L13.03 10.88L15.99 11L13.66 12.84L14.47 15.7L12 14.05L9.53 15.7L10.34 12.84L8.01 11L10.97 10.88Z" },
    // the counter: the barn, its gambrel roof, the double door X-braced, the hay loft solid
    prop_barn: { d: "M3.5 20.5V11.2L6.2 6.4L12 3.5L17.8 6.4L20.5 11.2V20.5ZM8.5 20.5V13.5H15.5V20.5M8.5 13.5L15.5 20.5M15.5 13.5L8.5 20.5M2.5 20.5H21.5", fill: "M10.2 7.4H13.8V10.6H10.2Z" },
    // the tray: an ear of corn, the cob and its kernel rows, the husk solid round its foot
    prop_corn: { d: "M12 3.5C14.4 3.5 15.6 6.8 15.6 10.6C15.6 14 14.4 16.4 12 16.4S8.4 14 8.4 10.6C8.4 6.8 9.6 3.5 12 3.5ZM12 4V16M8.6 8.4H15.4M8.5 12H15.5M12 20.6C8.4 19.6 5.2 15.6 5.4 9.4C7.6 11.6 9 14 10.2 17M12 20.6C15.6 19.6 18.8 15.6 18.6 9.4C16.4 11.6 15 14 13.8 17", fill: "M12 20.6C8.4 19.6 5.2 15.6 5.4 9.4C7.6 11.6 9 14 10.2 17L12 18.6L13.8 17C15 14 16.4 11.6 18.6 9.4C18.8 15.6 15.6 19.6 12 20.6Z" },
    // the workspaces: a crop's mound; empty the tilled soil and its seed, with windows a sprout, active the grown crop, its leaves solid
    prop_sprout: { d: "M3 20.5C4 16.8 7.4 15 12 15S20 16.8 21 20.5ZM12 15V10.4M12 11.6C10.8 9.4 8.8 8.8 7 9.4C7.6 11.4 9.8 12.2 12 11.6ZM12 10.4C12.8 8.2 14.8 7.4 16.8 7.8C16.4 10 14.2 10.8 12 10.4Z" },
    prop_sprout_empty: { d: "M3 20.5C4 16.8 7.4 15 12 15S20 16.8 21 20.5ZM11.2 17.8a.8 .8 0 1 0 1.6 0a.8 .8 0 1 0-1.6 0Z" },
    prop_sprout_active: { d: "M3 20.5C4 16.8 7.4 15 12 15S20 16.8 21 20.5ZM12 15V8.4M12 9.6C10.2 7.2 7.4 6.4 4.6 7.4C5.6 10.2 8.8 11.2 12 10.6ZM12 9.6C13.8 7.2 16.6 6.4 19.4 7.4C18.4 10.2 15.2 11.2 12 10.6ZM12 8.4C10.8 6.6 11 4.4 12 3C13 4.4 13.2 6.6 12 8.4Z", fill: "M12 9.6C10.2 7.2 7.4 6.4 4.6 7.4C5.6 10.2 8.8 11.2 12 10.6ZM12 9.6C13.8 7.2 16.6 6.4 19.4 7.4C18.4 10.2 15.2 11.2 12 10.6ZM12 8.4C10.8 6.6 11 4.4 12 3C13 4.4 13.2 6.6 12 8.4Z" }
};

// Dream house: everything pink
var heart = {
    // the launcher: a high heel side on, the toe to the right, the shoe solid on its spike
    prop_heel: { d: "M4.2 8.6C5.6 8.4 6.8 8.8 7.6 9.8C9 11.8 11.4 13.8 14.6 14.8C16.8 15.4 19.6 15.6 20.4 17.4C20.8 18.4 20.2 19.2 19 19.2H14.2C12.6 19.2 11.4 18.4 10.4 17.2C9.6 16.2 8.6 14.8 7.6 14.2L6.8 20.6H5.6L5.4 13.6C4.6 12.4 4 10.6 4.2 8.6Z", fill: "M4.2 8.6C5.6 8.4 6.8 8.8 7.6 9.8C9 11.8 11.4 13.8 14.6 14.8C16.8 15.4 19.6 15.6 20.4 17.4C20.8 18.4 20.2 19.2 19 19.2H14.2C12.6 19.2 11.4 18.4 10.4 17.2C9.6 16.2 8.6 14.8 7.6 14.2L6.8 20.6H5.6L5.4 13.6C4.6 12.4 4 10.6 4.2 8.6Z" },
    // the tool: a convertible side on, long and low, the windscreen raked, its wheels solid
    prop_car: { d: "M3 16.4V14C3 13 3.6 12.4 4.6 12.2L9.4 11.6L15.2 11.6L19.6 12.2C20.6 12.4 21 13 21 14V16.4H19.6A2.6 2.6 0 0 0 14.4 16.4H9.6A2.6 2.6 0 0 0 4.4 16.4ZM10.2 11.6L12 8.4M15.2 11.6V9.6", fill: "M8.8 16.8A1.8 1.8 0 1 1 5.2 16.8A1.8 1.8 0 1 1 8.8 16.8ZM18.8 16.8A1.8 1.8 0 1 1 15.2 16.8A1.8 1.8 0 1 1 18.8 16.8Z" },
    // the battery: a perfume bottle, wide and cut, two facets, its stopper solid; filling
    prop_perfume: { d: "M8 10.5H16A3 3 0 0 1 19 13.5V17.5A3 3 0 0 1 16 20.5H8A3 3 0 0 1 5 17.5V13.5A3 3 0 0 1 8 10.5ZM10.2 10.5V8.6H13.8V10.5M7.8 13.6V15.4", fill: "M12 2.8L14.8 5.6L12 8.4L9.2 5.6Z", level: "M8 10.5H16A3 3 0 0 1 19 13.5V17.5A3 3 0 0 1 16 20.5H8A3 3 0 0 1 5 17.5V13.5A3 3 0 0 1 8 10.5Z" },
    // the money: a heart, solid, its shine cut out
    prop_heart: { d: "M12 20C7 16.6 3.5 13.4 3.5 9.2A4.4 4.4 0 0 1 12 6.8A4.4 4.4 0 0 1 20.5 9.2C20.5 13.4 17 16.6 12 20Z", fill: "M12 20C7 16.6 3.5 13.4 3.5 9.2A4.4 4.4 0 0 1 12 6.8A4.4 4.4 0 0 1 20.5 9.2C20.5 13.4 17 16.6 12 20ZM6.4 9.6C6.4 8.4 7.2 7.6 8.2 7.6a.7 .7 0 0 1 0 1.4C7.9 9 7.8 9.2 7.8 9.6a.7 .7 0 0 1-1.4 0Z" },
    // the counter: a lipstick, its case and collar, the slanted bullet solid
    prop_lipstick: { d: "M8.5 13H15.5V20A.5 .5 0 0 1 15 20.5H9A.5 .5 0 0 1 8.5 20ZM9.5 10.5H14.5V13H9.5Z", fill: "M10.2 10.5V6.6Q10.2 5.8 11 5.4L13.8 3.6V10.5Z" },
    // the tray: a handbag, its handle arched over, the flap, the clasp solid
    prop_purse: { d: "M6 10.5H18A1 1 0 0 1 19 11.4L20 19.4A1 1 0 0 1 19 20.5H5A1 1 0 0 1 4 19.4L5 11.4A1 1 0 0 1 6 10.5ZM8.6 10.5C8.6 5.4 15.4 5.4 15.4 10.5M5.2 10.8L12 15L18.8 10.8", fill: "M10.8 14.2H13.2V16.6H10.8Z" },
    // the workspaces: a ribbon bow; empty its loops and knot, with windows its tails hanging, active solid, the tails longer and notched
    prop_bow: { d: "M12 12C9.6 9 6.4 7.6 4.6 8.6C3.4 9.4 3.4 12.6 4.6 13.4C6.4 14.4 9.6 13 12 12ZM12 12C14.4 9 17.6 7.6 19.4 8.6C20.6 9.4 20.6 12.6 19.4 13.4C17.6 14.4 14.4 13 12 12ZM10.6 10.6H13.4V13.4H10.6ZM11 13.4L8.4 18.6M13 13.4L15.6 18.6" },
    prop_bow_empty: { d: "M12 12C9.6 9 6.4 7.6 4.6 8.6C3.4 9.4 3.4 12.6 4.6 13.4C6.4 14.4 9.6 13 12 12ZM12 12C14.4 9 17.6 7.6 19.4 8.6C20.6 9.4 20.6 12.6 19.4 13.4C17.6 14.4 14.4 13 12 12ZM10.6 10.6H13.4V13.4H10.6Z" },
    prop_bow_active: { d: "M12 12C9.6 9 6.4 7.6 4.6 8.6C3.4 9.4 3.4 12.6 4.6 13.4C6.4 14.4 9.6 13 12 12ZM12 12C14.4 9 17.6 7.6 19.4 8.6C20.6 9.4 20.6 12.6 19.4 13.4C17.6 14.4 14.4 13 12 12ZM10.6 10.6H13.4V13.4H10.6ZM10.8 13.2L7.2 20.4L8.8 19.6L9.6 21L12 14.2ZM13.2 13.2L16.8 20.4L15.2 19.6L14.4 21L12 14.2Z", fill: "M12 12C9.6 9 6.4 7.6 4.6 8.6C3.4 9.4 3.4 12.6 4.6 13.4C6.4 14.4 9.6 13 12 12ZM12 12C14.4 9 17.6 7.6 19.4 8.6C20.6 9.4 20.6 12.6 19.4 13.4C17.6 14.4 14.4 13 12 12ZM10.6 10.6H13.4V13.4H10.6ZM10.8 13.2L7.2 20.4L8.8 19.6L9.6 21L12 14.2ZM13.2 13.2L16.8 20.4L15.2 19.6L14.4 21L12 14.2Z" }
};

// Uncle's tea shop: a tea house over the city walls, jasmine, lotus ponds and a slow afternoon
var jasmine = {
    // the launcher: a round clay teapot, a cane handle arched over its lid, the spout low on its belly; the lid's knob solid
    prop_jasminepot: { d: "M7.2 10.5H16.8C18.6 11.8 19.2 14.2 18.6 16.4C18.1 18.3 16.8 19.5 14.8 19.5H9.2C7.2 19.5 5.9 18.3 5.4 16.4C4.8 14.2 5.4 11.8 7.2 10.5ZM5.4 15C4 14.2 3.4 12.2 3.4 9.6M6.4 11.8C5.4 11.4 4.4 10.6 3.4 9.6M8.6 10.5C8.6 4.8 15.4 4.8 15.4 10.5M10.2 10.5C10.4 9.2 13.6 9.2 13.8 10.5", fill: "M12.9 8.3a0.9 0.9 0 1 1-1.8 0a0.9 0.9 0 1 1 1.8 0Z" },
    // the tool: a tea bowl without a handle on its foot ring, two curls of steam; the glaze band under its rim solid
    prop_teabowl: { d: "M4.5 11H19.5C19.4 15.6 16.6 18.8 12 18.8S4.6 15.6 4.5 11ZM9.5 18.4L9.2 20.5H14.8L14.5 18.4M9.8 8C9 6.9 10.6 6 9.8 4.5M14.2 8C13.4 6.9 15 6 14.2 4.5", fill: "M4.6 12.4H19.4C19.3 13.1 19.1 13.7 18.9 14.2H5.1C4.9 13.7 4.7 13.1 4.6 12.4Z" },
    // the battery: a tea caddy, filling, a leaf on its front; the lid and its knob solid
    prop_caddy: { d: "M7 8.5H17V19A1.5 1.5 0 0 1 15.5 20.5H8.5A1.5 1.5 0 0 1 7 19ZM12 11.5C14.4 12.8 14.6 15.6 12 17.8C9.4 15.6 9.6 12.8 12 11.5ZM12 12.6V17", fill: "M7 5H17A1 1 0 0 1 18 6V8.5H6V6A1 1 0 0 1 7 5ZM10.5 5V3.6H13.5V5Z", level: "M7 8.5H17V19A1.5 1.5 0 0 1 15.5 20.5H8.5A1.5 1.5 0 0 1 7 19Z" },
    // the money: a tea leaf, solid, its midrib cut out, a short stalk
    prop_tealeaf: { d: "M5.5 18.5C5.5 10.8 10.4 5.2 19 4.8C18.8 13.4 13.2 18.5 5.5 18.5ZM5.5 18.5L3.8 20.2", fill: "M5.5 18.5C5.5 10.8 10.4 5.2 19 4.8C18.8 13.4 13.2 18.5 5.5 18.5ZM7.2 17.4L16.6 8L17.1 8.5L7.7 17.9Z" },
    // the workspaces: a lotus on the pond, told apart by outline; with windows half open, the solid bud between two rounded petals, narrow
    prop_lotus: { d: "M12 17.5C9.2 17.4 7.4 14.8 7 10.8Q7 10 7.8 10.3C10 11.2 11.4 13.8 12 17.5ZM12 17.5C14.8 17.4 16.6 14.8 17 10.8Q17 10 16.2 10.3C14 11.2 12.6 13.8 12 17.5ZM12 17.5V19.5M8 20.5H16", fill: "M12 4.5C14.6 7.2 15 11.4 12 16.5C9 11.4 9.4 7.2 12 4.5Z" },
    // empty a closed bud, narrow and solid on its stalk
    prop_lotus_empty: { d: "M12 17.5V19.5M8 20.5H16", fill: "M12 3.5C15.6 7 17 11 15.6 14.6C14.9 16.3 13.6 17.5 12 17.5C10.4 17.5 9.1 16.3 8.4 14.6C7 11 8.4 7 12 3.5Z" },
    // active in full bloom on its pad, wide and cupped: a broad rounded petal solid in the middle, two broad petals cupped up behind it and two lying out on the pad
    prop_lotus_active: { d: "M11.4 16.6C7.8 16.4 5.4 13.8 5.2 10.4Q5.2 9.4 6.2 9.6C8.6 10.2 10.2 11.8 10.8 13.4M12.6 16.6C16.2 16.4 18.6 13.8 18.8 10.4Q18.8 9.4 17.8 9.6C15.4 10.2 13.8 11.8 13.2 13.4M10.6 17.4C7.6 18 4.8 17.2 3.6 15.4Q3.4 14.6 4.2 14.5C6.4 14.3 8.4 14.9 9.8 15.8M13.4 17.4C16.4 18 19.2 17.2 20.4 15.4Q20.6 14.6 19.8 14.5C17.6 14.3 15.6 14.9 14.2 15.8M3 19.8C5.6 21 18.4 21 21 19.8", fill: "M12 17.2C8.8 16 8.2 10.6 10.2 7.8Q12 5.6 13.8 7.8C15.8 10.6 15.2 16 12 17.2Z" },
    // the counter: the shop's abacus, its frame, beam and three rods; the beads solid
    prop_abacus: { d: "M3.5 4.5H20.5V19.5H3.5ZM3.5 9.5H20.5M8 4.5V19.5M12 4.5V19.5M16 4.5V19.5", fill: "M6.4 6H9.6V8H6.4ZM10.4 6H13.6V8H10.4ZM14.4 6H17.6V8H14.4ZM6.4 11H9.6V13H6.4ZM10.4 11H13.6V13H10.4ZM14.4 15.5H17.6V17.5H14.4ZM6.4 15.5H9.6V17.5H6.4ZM14.4 11H17.6V13H14.4ZM10.4 15.5H13.6V17.5H10.4Z" },
    // the tray: a paper lantern on its cord, ribs down its round body; the two end caps and the tassel solid
    prop_lantern: { d: "M12 6.5C17.2 6.5 19.5 9.2 19.5 12S17.2 17.5 12 17.5S4.5 14.8 4.5 12S6.8 6.5 12 6.5ZM12 6.5V17.5M8.8 7C7.4 9.6 7.4 14.4 8.8 17M15.2 7C16.6 9.6 16.6 14.4 15.2 17M12 2.5V4.8", fill: "M8.8 4.8H15.2V6.8H8.8ZM8.8 17.2H15.2V19.2H8.8ZM11.2 19.2H12.8L13.2 21H10.8Z" }
};

// Yes, chef: a restaurant line at service, stainless steel, tickets on the rail
var pass = {
    // the launcher: an order ticket torn off the printer, two lines of order; the band at its head, where the table goes, solid
    prop_slip: { d: "M7 3.5H17A1 1 0 0 1 18 4.5V20L16.5 19L15 20L13.5 19L12 20L10.5 19L9 20L7.5 19L6 20V4.5A1 1 0 0 1 7 3.5ZM8.5 11.5H15.5M8.5 15H13.5", fill: "M7 3.5H17A1 1 0 0 1 18 4.5V8H6V4.5A1 1 0 0 1 7 3.5Z" },
    // the tool: kitchen tongs, the spring bent over at the top, straight arms, the wide scalloped ends solid and facing each other
    prop_tongs: { d: "M9.4 6.6C9.4 3 14.6 3 14.6 6.6M9.4 6.6L7 14M14.6 6.6L17 14", fill: "M5.4 13.4L8.6 13.4L10 15.2L9.2 16.3L10.4 17.3L9.7 18.4L10.6 19.5C10 20.9 7.8 21.3 6.6 20C5 18.2 4.7 15.6 5.4 13.4ZM18.6 13.4L15.4 13.4L14 15.2L14.8 16.3L13.6 17.3L14.3 18.4L13.4 19.5C14 20.9 16.2 21.3 17.4 20C19 18.2 19.3 15.6 18.6 13.4Z" },
    // the battery: a deli quart, filling, a strip of label tape on its side; the snapped-on lid solid
    prop_deli: { d: "M6.2 8.5H17.8L17 19.2A1.4 1.4 0 0 1 15.6 20.5H8.4A1.4 1.4 0 0 1 7 19.2ZM9 11.5H15V14H9Z", fill: "M6 5.5H18A1 1 0 0 1 19 6.5V8.5H5V6.5A1 1 0 0 1 6 5.5Z", level: "M6.2 8.5H17.8L17 19.2A1.4 1.4 0 0 1 15.6 20.5H8.4A1.4 1.4 0 0 1 7 19.2Z" },
    // the money (a cover, the kitchen's count of guests): the dome on its plate, solid, the knob on top
    prop_cloche: { d: "M5 17.5A7 7 0 0 1 19 17.5ZM3.5 19.5H20.5M12 10.5V9.2M13 8.2a1 1 0 1 1-2 0a1 1 0 1 1 2 0Z", fill: "M5 17.5A7 7 0 0 1 19 17.5Z" },
    // the workspaces: a gas burner from the side, the full height of the icon: the hob plate, the grate's two cast fingers reaching in, the burner's cap solid, told apart by the flame's height; with windows a flame half way up
    prop_burner: { d: "M2.5 20.5H21.5M4 20.5V13.5H9.2V15.4M20 20.5V13.5H14.8V15.4", fill: "M8.6 20.5Q8.8 17.8 12 17.8Q15.2 17.8 15.4 20.5ZM12 8.4C14.2 10.4 15 12.8 14.2 15.6C13.8 16.8 13 17.4 12 17.4C11 17.4 10.2 16.8 9.8 15.6C9 12.8 9.8 10.4 12 8.4Z" },
    // empty only the pilot, a small flame on the cap
    prop_burner_empty: { d: "M2.5 20.5H21.5M4 20.5V13.5H9.2V15.4M20 20.5V13.5H14.8V15.4", fill: "M8.6 20.5Q8.8 17.8 12 17.8Q15.2 17.8 15.4 20.5ZM12 13.8C13 14.6 13.4 15.8 12.9 17.3H11.1C10.6 15.8 11 14.6 12 13.8Z" },
    // active a full flame from the cap to the top of the icon, three tongues, solid
    prop_burner_active: { d: "M2.5 20.5H21.5M4 20.5V13.5H9.2V15.4M20 20.5V13.5H14.8V15.4", fill: "M8.6 20.5Q8.8 17.8 12 17.8Q15.2 17.8 15.4 20.5ZM12 2.5C13.6 5 17 7 17 11.2C17 14.2 15.6 16.4 13.4 17.3C14 15.4 13.6 13.6 12.6 12.6C12.4 14 11.6 15 10.6 15.4C10.8 14.2 10.4 13 9.6 12.4C8.6 13.6 8.4 15.4 9.4 17.3C7.6 16.4 7 14.4 7 12.4C7 8.2 10.6 6.4 12 2.5Z" },
    // the counter: a side towel hung over the rail, folded over the top, the back layer's hem showing; its stripe and the rail's ends solid
    prop_sidetowel: { d: "M3 7H7M17 7H21M7 7C7 5.4 8 4.4 9.4 4.4H14.6C16 4.4 17 5.4 17 7V19.5H7ZM7 11H17", fill: "M7 15.4H17V17.2H7ZM3 5.8H4.4V8.2H3ZM19.6 5.8H21V8.2H19.6Z" },
    // the tray: a squeeze bottle, nozzle up; the cap solid
    prop_squeeze: { d: "M8 10H16V19A1.5 1.5 0 0 1 14.5 20.5H9.5A1.5 1.5 0 0 1 8 19ZM12 7V3.5", fill: "M8.6 10L10 7H14L15.4 10Z" }
};

// Cup and saucer: a 1930s cartoon, a teacup with a bendy straw on a saucer
var saucer = {
    // the launcher: a teacup on its saucer, a bendy straw standing in it bent over at the top; the saucer solid
    prop_strawcup: { d: "M4.5 10H16.5C16.5 14.6 14.2 17.6 10.5 17.6S4.5 14.6 4.5 10ZM16.4 11.4H17.8A2 2 0 0 1 17.8 15.4H15.4M12 10V5.6C12 4.4 12.8 3.6 14 3.6H18.5M11.4 6.8H12.6M11.4 8.2H12.6", fill: "M3.5 18.6H17.5C17 20 15 20.6 12.5 20.6H8.5C6 20.6 4 20 3.5 18.6Z" },
    // the tool: a film reel, three windows through it and the film running off its foot; the hub solid
    prop_reel: { d: "M19.5 11.5a7.5 7.5 0 1 1-15 0a7.5 7.5 0 1 1 15 0ZM13.9 7.9a1.9 1.9 0 1 1-3.8 0a1.9 1.9 0 1 1 3.8 0ZM17.02 13.3a1.9 1.9 0 1 1-3.8 0a1.9 1.9 0 1 1 3.8 0ZM10.78 13.3a1.9 1.9 0 1 1-3.8 0a1.9 1.9 0 1 1 3.8 0ZM12 19H20.5", fill: "M13.1 11.5a1.1 1.1 0 1 1-2.2 0a1.1 1.1 0 1 1 2.2 0Z" },
    // the battery: a glass milk bottle, filling; its cap solid
    prop_milkbottle: { d: "M9.5 5H14.5V7C14.5 8.4 17 9.2 17 11.4V19A1.5 1.5 0 0 1 15.5 20.5H8.5A1.5 1.5 0 0 1 7 19V11.4C7 9.2 9.5 8.4 9.5 7Z", fill: "M9 3H15V5.4H9Z", level: "M7 11.4H17V19A1.5 1.5 0 0 1 15.5 20.5H8.5A1.5 1.5 0 0 1 7 19Z" },
    // the money: a sugar cube, its top face solid
    prop_sugarcube: { d: "M12 3.5L19.5 7.5V16.5L12 20.5L4.5 16.5V7.5ZM4.5 7.5L12 11.5L19.5 7.5M12 11.5V20.5", fill: "M12 3.5L19.5 7.5L12 11.5L4.5 7.5Z" },
    // the workspaces: a saucer, told apart by outline; with windows a cup on it
    prop_cuppip: { d: "M3.5 17.5H20.5C19.8 19.4 16.6 20.5 12 20.5S4.2 19.4 3.5 17.5ZM6.5 8.5H16.5C16.5 12.8 14.6 15.8 11.5 15.8S6.5 12.8 6.5 8.5ZM16.4 10H17.6A1.9 1.9 0 0 1 17.6 13.8H15.6" },
    // empty the saucer alone
    prop_cuppip_empty: { d: "M3.5 17.5H20.5C19.8 19.4 16.6 20.5 12 20.5S4.2 19.4 3.5 17.5Z" },
    // active the cup with its bendy straw, the tea in it solid
    prop_cuppip_active: { d: "M3.5 17.5H20.5C19.8 19.4 16.6 20.5 12 20.5S4.2 19.4 3.5 17.5ZM6.5 8.5H16.5C16.5 12.8 14.6 15.8 11.5 15.8S6.5 12.8 6.5 8.5ZM16.4 10H17.6A1.9 1.9 0 0 1 17.6 13.8H15.6M12.5 8.5V4.8C12.5 3.9 13.1 3.3 14 3.3H17", fill: "M7.2 10H15.8C15.4 13 13.8 14.9 11.5 14.9S7.6 13 7.2 10Z" },
    // the counter: a pair of dice, one behind the other; the front one's five pips solid
    prop_dice: { d: "M6 9.5H11.5A2 2 0 0 1 13.5 11.5V17A2 2 0 0 1 11.5 19H6A2 2 0 0 1 4 17V11.5A2 2 0 0 1 6 9.5ZM13.5 13H18A2 2 0 0 0 20 11V6.5A2 2 0 0 0 18 4.5H12.5A2 2 0 0 0 10.5 6.5V9.5", fill: "M7.5 12.1a0.9 0.9 0 1 1-1.8 0a0.9 0.9 0 1 1 1.8 0ZM11.8 12.1a0.9 0.9 0 1 1-1.8 0a0.9 0.9 0 1 1 1.8 0ZM9.65 14.25a0.9 0.9 0 1 1-1.8 0a0.9 0.9 0 1 1 1.8 0ZM7.5 16.4a0.9 0.9 0 1 1-1.8 0a0.9 0.9 0 1 1 1.8 0ZM11.8 16.4a0.9 0.9 0 1 1-1.8 0a0.9 0.9 0 1 1 1.8 0ZM17.5 7.6a0.9 0.9 0 1 1-1.8 0a0.9 0.9 0 1 1 1.8 0Z" },
    // the tray: a sugar bowl with two ear handles and a domed lid; the lid's knob solid
    prop_sugarbowl: { d: "M6 11.5H18C18 16 15.6 19 12 19S6 16 6 11.5ZM5 11.5H19M7 11.5C7 9 9.2 7.8 12 7.8S17 9 17 11.5M6.3 13.2C4.4 13.4 3.6 11.8 4.6 10.8M17.7 13.2C19.6 13.4 20.4 11.8 19.4 10.8M9.6 19L9.2 20.5H14.8L14.4 19", fill: "M13.4 6.2a1.4 1.4 0 1 1-2.8 0a1.4 1.4 0 1 1 2.8 0Z" },
    // the gauges, each filling from its foot: CPU a wind-up alarm clock, two bells on top and the hammer between them solid, on two legs
    prop_alarmclock: { d: "M18.5 13.5a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0ZM4.6 8.4A3.2 3.2 0 0 1 9 4ZM19.4 8.4A3.2 3.2 0 0 0 15 4ZM12 10v3.5l2.4 1.4M7.9 18.6L6.4 20.6M16.1 18.6l1.5 2",
        fill: "M11.2 4.6h1.6v2.4h-1.6Z", level: "M18.5 13.5a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0Z" },
    // memory a strip of film, two frames and the sprocket holes along both edges
    prop_filmstrip: { d: "M5 5h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM6.4 9.5h4.85v5H6.4ZM12.75 9.5h4.85v5h-4.85ZM7.4 7.2h.4M11.8 7.2h.4M16.2 7.2h.4M7.4 16.8h.4M11.8 16.8h.4M16.2 16.8h.4",
        level: "M5 5h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" },
    // temperature a round teapot, spout and handle, its lid's knob solid
    prop_teapot: { d: "M5.5 13.5C5.5 10.3 8.4 8.5 12 8.5S18.5 10.3 18.5 13.5S16 19 12 19S5.5 16.7 5.5 13.5ZM9 8.5C9 7.1 10.3 6.4 12 6.4S15 7.1 15 8.5M5.9 15.2C4.2 14.6 3.6 12.2 3.4 9.4L5.9 11.8M18.3 11C20.9 10.8 21.1 15.6 17.9 15.8M9 19l-.5 1.5h7L15 19",
        fill: "M13.1 4.9a1.1 1.1 0 1 1-2.2 0a1.1 1.1 0 1 1 2.2 0Z", level: "M5.5 13.5C5.5 10.3 8.4 8.5 12 8.5S18.5 10.3 18.5 13.5S16 19 12 19S5.5 16.7 5.5 13.5Z" },
    // disk a steamer trunk, its lid domed, two straps round it; the latch solid
    prop_trunk: { d: "M4 10.5h16v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5ZM4 10.5C4 7 7.5 5 12 5S20 7 20 10.5M8 5.6V20M16 5.6V20",
        fill: "M10.9 9.3h2.2v2.8h-2.2Z", level: "M4 10.5C4 7 7.5 5 12 5S20 7 20 10.5v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5Z" }
};

// Dalgona game: honeycomb candy pressed with a shape, a needle to trace it, a playground's games
var candy = {
    // the launcher: a honeycomb candy, a star pressed into it, solid, and the needle laid across its edge
    prop_dalgona: { d: "M18.5 12.5a7.5 7.5 0 1 1-15 0a7.5 7.5 0 1 1 15 0ZM15.2 20.6L20.8 15M19.8 16.8L19 16", fill: "M11 8.6L12.06 11.34L14.99 11.5L12.71 13.36L13.47 16.2L11 14.6L8.53 16.2L9.29 13.36L7.01 11.5L9.94 11.34Z" },
    // the tool: the ladle the sugar melts in, a long handle off its rim; the melted sugar solid
    prop_ladle: { d: "M3.5 12.5H13.5C13.5 16 11.3 18.5 8.5 18.5S3.5 16 3.5 12.5ZM13.5 12.5L20.5 4.5", fill: "M4.8 13.9H12.2C11.8 16 10.4 17.3 8.5 17.3S5.2 16 4.8 13.9Z" },
    // the battery: a piggy bank, filling, a coin going into its slot; the coin solid
    prop_pigbank: { d: "M5 13C5 9.6 8 7.5 12 7.5S19 9.6 19 13S16 18 12 18S5 16.4 5 13ZM19 11.6H20.5V14.4H19M8 17.4V20M15.5 17.4V20M8.4 8.6L8 6L10.4 7.6M5.1 12.4C3.6 12.4 3.4 10.8 4.4 10.4M10.6 9.4H13.4", fill: "M11 3.5H13V7.6H11Z", level: "M5 13C5 9.6 8 7.5 12 7.5S19 9.6 19 13S16 18 12 18S5 16.4 5 13Z" },
    // the money: a glass marble, the swirl through it solid
    prop_marble: { d: "M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0Z", fill: "M6.4 15.6C8.2 11.4 14.6 12.6 16.6 6.6C18.2 8.4 18.6 11.2 17.4 13.6C15.4 17.4 9.8 18.6 6.4 15.6Z" },
    // the workspaces, a circle, a triangle and a square in turn, told apart by outline: with windows the candy with the shape pressed in
    prop_shapecircle: { d: "M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0ZM15.6 12a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0Z" },
    // empty the shape alone, traced
    prop_shapecircle_empty: { d: "M18 12a6 6 0 1 1-12 0a6 6 0 1 1 12 0Z" },
    // active the shape broken out whole, solid in the candy
    prop_shapecircle_active: { d: "M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0Z", fill: "M16.2 12a4.2 4.2 0 1 1-8.4 0a4.2 4.2 0 1 1 8.4 0Z" },
    prop_shapetri: { d: "M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0ZM12 7.4L16.37 14.85L7.63 14.85Z" },
    prop_shapetri_empty: { d: "M12 4.2L19.6 17.6L4.4 17.6Z" },
    prop_shapetri_active: { d: "M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0Z", fill: "M12 6.8L16.94 15.22L7.06 15.22Z" },
    prop_shapesq: { d: "M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0ZM8.6 8.6H15.4V15.4H8.6Z" },
    prop_shapesq_empty: { d: "M7 5.5H17A1.5 1.5 0 0 1 18.5 7V17A1.5 1.5 0 0 1 17 18.5H7A1.5 1.5 0 0 1 5.5 17V7A1.5 1.5 0 0 1 7 5.5Z" },
    prop_shapesq_active: { d: "M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0Z", fill: "M8.1 8.1H15.9V15.9H8.1Z" },
    // the counter: a folded paper tile for flipping, its two folds crossing; one flap solid
    prop_ddakji: { d: "M6.5 4.5H17.5A2 2 0 0 1 19.5 6.5V17.5A2 2 0 0 1 17.5 19.5H6.5A2 2 0 0 1 4.5 17.5V6.5A2 2 0 0 1 6.5 4.5ZM5 5L19 19M19 5L5 19", fill: "M6.4 5H17.6L12 10.6Z" },
    // the tray: a tin lunch box, a domed lid and a handle on top; the clasp solid
    prop_lunchbox: { d: "M4.5 12H19.5V19A1.5 1.5 0 0 1 18 20.5H6A1.5 1.5 0 0 1 4.5 19ZM4.5 12C4.5 9.4 7 8 12 8S19.5 9.4 19.5 12M9.5 8.2V5.5H14.5V8.2", fill: "M10.8 11H13.2V14.6H10.8Z" },
    // the gauges, each filling from its foot: CPU a spinning top, its peg up, the string's groove round the cone; the rim solid
    prop_paengi: { d: "M7 9.5V7.5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v2M5 9.5h14V11l-7 9.5L5 11ZM12 6.5V3.5M7.8 14h8.4",
        fill: "M5 9.5h14V11H5Z", level: "M7 6.5h10v3h2V11l-7 9.5L5 11V9.5h2Z" },
    // memory the glass bridge seen down its length, two panes a step; one pane solid
    prop_glassbridge: { d: "M8 4h8l4 16.5H4ZM12 4v16.5M6.75 9.2h10.5M5.4 14.6h13.2",
        fill: "M7.7 10.5H10.9V13.3H6.95Z", level: "M8 4h8l4 16.5H4Z" },
    // temperature a charcoal briquette for the sugar's burner, its holes on top solid
    prop_briquette: { d: "M5.5 7.5a6.5 2.5 0 0 1 13 0v11a6.5 2.5 0 0 1-13 0ZM5.5 7.5a6.5 2.5 0 0 0 13 0",
        fill: "M10.2 7.5a.9 .9 0 1 1-1.8 0a.9 .9 0 1 1 1.8 0ZM12.9 6.6a.9 .9 0 1 1-1.8 0a.9 .9 0 1 1 1.8 0ZM15.6 7.5a.9 .9 0 1 1-1.8 0a.9 .9 0 1 1 1.8 0ZM12.9 8.4a.9 .9 0 1 1-1.8 0a.9 .9 0 1 1 1.8 0Z", level: "M5.5 7.5a6.5 2.5 0 0 1 13 0v11a6.5 2.5 0 0 1-13 0Z" },
    // disk the dormitory's bunks, stacked three high; one blanket solid
    prop_bunks: { d: "M5 3.5v17M19 3.5v17M5 8h14M5 13.5h14M5 19h14M6.5 8a1.6 1.3 0 0 1 3.2 0M6.5 13.5a1.6 1.3 0 0 1 3.2 0",
        fill: "M10.8 11.6h7v1.9h-7Z", level: "M5 3.5h14v17H5Z" }
};

// Small-town refill: a gazebo on the town square, an oversized mug, a diner and a bookshop
var gazebo = {
    // the launcher: an oversized mug, a handle wide enough for the whole hand; a band round its rim solid
    prop_bigmug: { d: "M4 5.5H15.5V18A2.5 2.5 0 0 1 13 20.5H6.5A2.5 2.5 0 0 1 4 18ZM15.5 8.5H17.5A3.25 3.25 0 0 1 17.5 15H15.5", fill: "M4.6 7H14.9V9.2H4.6Z" },
    // the tool: a book lying open, a ribbon marking the page; the ribbon solid
    prop_book: { d: "M12 6.5C10 5.2 7 4.8 3.5 5.2V18C7 17.6 10 18 12 19.3C14 18 17 17.6 20.5 18V5.2C17 4.8 14 5.2 12 6.5ZM12 6.5V19.3", fill: "M15 5.2V10.6L16.25 9.5L17.5 10.6V5Z" },
    // the battery: a diner's glass pot on the warmer, filling, its handle off the neck; the collar solid
    prop_dinerpot: { d: "M8.4 4.5H15.6L15.2 9.2C17.6 10.4 18.6 12.6 18.6 15C18.6 18.4 15.8 20.5 12 20.5S5.4 18.4 5.4 15C5.4 12.6 6.4 10.4 8.8 9.2ZM15.4 6H19V13.5L17.9 13.5", fill: "M8.5 5.6H15.5L15.3 8H8.7Z", level: "M8.8 9.2C6.4 10.4 5.4 12.6 5.4 15C5.4 18.4 8.2 20.5 12 20.5S18.6 18.4 18.6 15C18.6 12.6 17.6 10.4 15.2 9.2Z" },
    // the money: a slice of pie, its crust along the back, the filling showing down its side solid
    prop_pieslice: { d: "M3.5 15L18.5 7.5L20.5 13.5ZM3.5 15V17.8L20.5 16.3V13.5M18.5 7.5C19.8 7.6 20.8 9 20.6 10.4", fill: "M4.6 15.6L19.8 14.2V15.7L4.6 17.1Z" },
    // the workspaces: the gazebo on the square, told apart by outline; with windows its rail on and its roof solid
    prop_gazebo: { d: "M3.5 10L12 4.5L20.5 10ZM5.5 10V19.5M18.5 10V19.5M3.5 19.5H20.5M5.5 15H18.5M12 15V19.5", fill: "M6.2 9.3L12 5.5L17.8 9.3Z" },
    // empty its bare frame, roof and posts
    prop_gazebo_empty: { d: "M3.5 10L12 4.5L20.5 10ZM5.5 10V19.5M18.5 10V19.5M3.5 19.5H20.5" },
    // active lit for the evening: a string of lights hung between the posts and a pennant on the roof
    prop_gazebo_active: { d: "M3.5 10L12 4.5L20.5 10ZM5.5 10V19.5M18.5 10V19.5M3.5 19.5H20.5M5.5 15H18.5M12 4.5V3M12 3H14.6L12 4.2M5.5 11.6Q8.75 14 12 11.6Q15.25 14 18.5 11.6", fill: "M6.2 9.3L12 5.5L17.8 9.3Z" },
    // the counter: an A-frame board on the pavement, its header solid
    prop_aframe: { d: "M7.5 4.5H16.5L18.5 17.5H5.5ZM5.5 17.5L5 20.5M18.5 17.5L19 20.5M8.5 12H15.5M8 14.8H13", fill: "M7.4 6H16.6L16.9 8.4H7.1Z" },
    // the tray: a picnic basket for the auction, its handle arched over; a gingham band solid
    prop_basket: { d: "M4 11H20L18 20.5H6ZM7 11C7 5.4 17 5.4 17 11M5 14H19", fill: "M5.2 15.2H18.8L18.5 16.8H5.5Z" },
    // the gauges, each filling from its foot: CPU the diner's jukebox, arched, its grille below; the lit arch solid
    prop_jukebox: { d: "M5 20.5V10a7 7 0 0 1 14 0v10.5ZM8 13V10.4a4 4 0 0 1 8 0V13ZM8 16h8M8 18.5h8",
        fill: "M8.9 12.2V10.5a3.1 3.1 0 0 1 6.2 0v1.7Z", level: "M5 20.5V10a7 7 0 0 1 14 0v10.5Z" },
    // memory the library's card catalogue, four drawers with their pulls; the label plates solid
    prop_catalog: { d: "M4.5 4.5h15a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-14a1 1 0 0 1 1-1ZM3.5 12.5h17M12 4.5v16M7 10.2h2.5M14.5 10.2h2.5M7 18.2h2.5M14.5 18.2h2.5",
        fill: "M6.6 6.9h3.3v1.4H6.6ZM14.1 6.9h3.3v1.4h-3.3ZM6.6 14.9h3.3v1.4H6.6ZM14.1 14.9h3.3v1.4h-3.3Z", level: "M4.5 4.5h15a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-14a1 1 0 0 1 1-1Z" },
    // temperature a thermos, its cup for a cap, a handle down its side; the band round it solid
    prop_thermos: { d: "M8 8h8v11a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 19ZM8.6 8V4.6a1 1 0 0 1 1-1h4.8a1 1 0 0 1 1 1V8M16 10.5h1.25a1.25 1.25 0 0 1 1.25 1.25v4a1.25 1.25 0 0 1-1.25 1.25H16",
        fill: "M8.6 11.4h6.8v2.6H8.6Z", level: "M8 8h8v11a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 19Z" },
    // disk a record from the shop on the square, two grooves catching the light; the label solid
    prop_record: { d: "M20.5 12a8.5 8.5 0 1 1-17 0a8.5 8.5 0 1 1 17 0ZM12 6.4a5.6 5.6 0 0 1 5.6 5.6M12 17.6a5.6 5.6 0 0 1-5.6-5.6",
        fill: "M14.7 12a2.7 2.7 0 1 1-5.4 0a2.7 2.7 0 1 1 5.4 0ZM12.75 12a.75 .75 0 1 0-1.5 0a.75 .75 0 1 0 1.5 0Z", level: "M20.5 12a8.5 8.5 0 1 1-17 0a8.5 8.5 0 1 1 17 0Z" }
};

// Phantom roast: a gentleman thief's calling card, a back-street café's siphon
var calling = {
    // the launcher: a domino mask, its two eye holes cut out, solid
    prop_domino: { d: "M3.5 9C6.5 7.6 9.5 8 12 9.8C14.5 8 17.5 7.6 20.5 9C21 13 19.4 16.4 16.4 16.4C14.4 16.4 13 15.2 12 13.8C11 15.2 9.6 16.4 7.6 16.4C4.6 16.4 3 13 3.5 9Z", fill: "M3.5 9C6.5 7.6 9.5 8 12 9.8C14.5 8 17.5 7.6 20.5 9C21 13 19.4 16.4 16.4 16.4C14.4 16.4 13 15.2 12 13.8C11 15.2 9.6 16.4 7.6 16.4C4.6 16.4 3 13 3.5 9ZM5.6 11.2C7.2 10.4 9.4 10.8 10.4 12.2C9.2 13.8 6.6 13.8 5.6 11.2ZM18.4 11.2C16.8 10.4 14.6 10.8 13.6 12.2C14.8 13.8 17.4 13.8 18.4 11.2Z" },
    // the tool: a grappling hook, three claws, the outer two curled back up, a ring for the rope; the ring solid
    prop_grapple: { d: "M12 6.6V20.5M12 14C8.5 14 6 15.5 5.2 18.4C4.4 17 4 15.2 4.4 13.2M12 14C15.5 14 18 15.5 18.8 18.4C19.6 17 20 15.2 19.6 13.2M13.4 4.2C15.5 3.4 17.5 4.4 20 3.4", fill: "M13.6 5a1.6 1.6 0 1 1-3.2 0a1.6 1.6 0 1 1 3.2 0ZM12.7 5a0.7 0.7 0 1 1-1.4 0a0.7 0.7 0 1 1 1.4 0Z" },
    // the battery: a siphon brewer, the top chamber over the round globe, filling; the top's rim solid
    prop_siphon: { d: "M9 4.6H15V8.8C15 10 13.2 10.6 12.6 11.4V12.6H11.4V11.4C10.8 10.6 9 10 9 8.8ZM12 12.6C15.6 12.6 17.5 14.6 17.5 17C17.5 19.4 15.3 20.5 12 20.5S6.5 19.4 6.5 17C6.5 14.6 8.4 12.6 12 12.6ZM17.2 15.4H19.5V20.5H15.4", fill: "M8.4 3.2H15.6V4.6H8.4Z", level: "M12 12.6C15.6 12.6 17.5 14.6 17.5 17C17.5 19.4 15.3 20.5 12 20.5S6.5 19.4 6.5 17C6.5 14.6 8.4 12.6 12 12.6Z" },
    // the money: a cut jewel, its crown facets drawn, the table solid
    prop_jewel: { d: "M7 5H17L20.5 9.5L12 20L3.5 9.5ZM3.5 9.5H20.5M9.5 5L8 9.5L12 20L16 9.5L14.5 5", fill: "M8 9.5L9.5 5H14.5L16 9.5Z" },
    // the workspaces: a calling card thrown at a slant, told apart by outline; with windows a jagged star on it
    prop_jagcard: { d: "M5.65 6.19L15.44 4.11L18.35 17.81L8.56 19.89ZM11.24 7.67L12.88 10.2L15.11 10.35L13.98 12.28L15.48 15.36L12.35 13.97L10.36 15.36L10.23 12.94L7.86 11.42L10.56 10.61Z" },
    // empty the card alone
    prop_jagcard_empty: { d: "M5.65 6.19L15.44 4.11L18.35 17.81L8.56 19.89Z" },
    // active the star bursting off the card, ragged, its heart solid
    prop_jagcard_active: { d: "M11.06 3.05L13.55 7.67L17 7.07L16.35 10.51L20.49 13.02L15.88 14.48L15.31 17.36L12.48 16.57L8.96 20.47L8.72 15.23L5.02 14.39L7.43 11.45L5.17 7.64L9.58 8.09Z", fill: "M11.37 8.45L12.75 10.47L15.18 10.31L13.68 12.24L14.59 14.5L12.3 13.67L10.42 15.24L10.5 12.8L8.44 11.5L10.78 10.82Z" },
    // the counter: a top hat, its band solid
    prop_tophat: { d: "M9.5 4.5H14.5A2 2 0 0 1 16.5 6.5V16H7.5V6.5A2 2 0 0 1 9.5 4.5ZM3.5 17.2C6 15.6 18 15.6 20.5 17.2C18 18.8 6 18.8 3.5 17.2Z", fill: "M7.5 12.6H16.5V14.8H7.5Z" },
    // the tray: an attaché case, two straps over it; the lock solid
    prop_attache: { d: "M5 8H19A1.5 1.5 0 0 1 20.5 9.5V18.5A1.5 1.5 0 0 1 19 20H5A1.5 1.5 0 0 1 3.5 18.5V9.5A1.5 1.5 0 0 1 5 8ZM9 8V5.6A1 1 0 0 1 10 4.6H14A1 1 0 0 1 15 5.6V8M7.5 8V20M16.5 8V20", fill: "M10.6 11.4H13.4V14.6H10.6Z" },
    // the gauges, each filling from its foot: CPU a pocket watch, its bow and crown on top, the hands at ten past; the crown solid
    prop_pocketwatch: { d: "M18.5 14a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0ZM11 5.5h2v2h-2ZM10 5.5a2 2 0 0 1 4 0M12 10.5V14l2.5 1.5M16.9 14h-.8M12 18.9v-.8M7.1 14h.8",
        fill: "M11 5.5h2v2h-2Z", level: "M18.5 14a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0Z" },
    // memory a wall safe on short feet, its dial on the door and the handle beside it; the dial's hub solid
    prop_safe: { d: "M5 5h14a1.5 1.5 0 0 1 1.5 1.5v11a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 5 5ZM6 19v1.5M18 19v1.5M13.6 12a2.85 2.85 0 1 1-5.7 0a2.85 2.85 0 1 1 5.7 0ZM10.75 7.6v1.55M17.5 10v4",
        fill: "M11.75 12a1 1 0 1 1-2 0a1 1 0 1 1 2 0Z", level: "M5 5h14a1.5 1.5 0 0 1 1.5 1.5v11a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 5 5Z" },
    // temperature the smoke bomb, its fuse lit; the spark solid
    prop_smokebomb: { d: "M17 14.5a6 6 0 1 1-12 0a6 6 0 1 1 12 0ZM9.6 8.8V6.9h2.8v1.9M11 6.9C11 5 12.6 4.1 14.6 4.6M7.7 13.6a3.4 3.4 0 0 1 2.3-2.4",
        fill: "M16.4 3L17 4.2L18.3 4.1L17.6 5.2L18.4 6.2L17.1 6.3L16.8 7.6L16.1 6.5L14.9 6.9L15.3 5.7L14.4 4.8L15.7 4.5Z", level: "M17 14.5a6 6 0 1 1-12 0a6 6 0 1 1 12 0Z" },
    // disk a swag bag, gathered at the neck, a patch sewn on; the tie solid
    prop_swag: { d: "M9.6 9C6 10.4 4.3 13.6 4.6 16.6C4.9 19.4 8 20.5 12 20.5S19.1 19.4 19.4 16.6C19.7 13.6 18 10.4 14.4 9ZM9.6 9L8.4 5.2Q12 3.6 15.6 5.2L14.4 9M14 14.6l2.4-.5.5 2.4-2.4.5Z",
        fill: "M9.1 7.6h5.8l-.4 1.8H9.5Z", level: "M9.6 9C6 10.4 4.3 13.6 4.6 16.6C4.9 19.4 8 20.5 12 20.5S19.1 19.4 19.4 16.6C19.7 13.6 18 10.4 14.4 9Z" }
};

// Ship's cat: a towing ship's corridors, its crew's things and the cat carrier that makes it home
var hull = {
    // the launcher: a cat carrier seen from the front, a handle on top, the barred door and air slots on its side; the latch solid
    prop_carrier: { d: "M5 8.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5V10A1.5 1.5 0 0 1 5 8.5ZM9 8.5V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2.5M6.5 11h7.5v6H6.5ZM9 11v6M11.5 11v6M17.5 11.5v1.5M17.5 15v1.5",
        fill: "M13.4 13.1h1.9v1.8h-1.9Z" },
    // the tool: a handheld motion tracker, two rings of its sweep on the screen and the grip below; the blip solid
    prop_tracker: { d: "M6 4.5h12a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 18 16H6a1.5 1.5 0 0 1-1.5-1.5V6A1.5 1.5 0 0 1 6 4.5ZM9.5 16v4.5h5V16M7 13.5a5 5 0 0 1 10 0M9.5 13.5a2.5 2.5 0 0 1 5 0",
        fill: "M15.2 8.6a1.1 1.1 0 1 1-2.2 0a1.1 1.1 0 1 1 2.2 0Z" },
    // the battery: a hypersleep pod standing, its lid's window over the sleeper's place, filling; the status lamp solid
    prop_pod: { d: "M9 3.5h6a3.5 3.5 0 0 1 3.5 3.5v11a2.5 2.5 0 0 1-2.5 2.5H8A2.5 2.5 0 0 1 5.5 18V7A3.5 3.5 0 0 1 9 3.5ZM8.5 7.5a1.5 1.5 0 0 1 1.5-1.5h4a1.5 1.5 0 0 1 1.5 1.5v5h-7Z",
        fill: "M11 16.2h2v1.8h-2Z", level: "M9 3.5h6a3.5 3.5 0 0 1 3.5 3.5v11a2.5 2.5 0 0 1-2.5 2.5H8A2.5 2.5 0 0 1 5.5 18V7A3.5 3.5 0 0 1 9 3.5Z" },
    // the money: a crew share chit, a punched card with its corner cut; the stripe solid
    prop_sharechit: { d: "M8 4H17.5A1.5 1.5 0 0 1 19 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5V7ZM8.5 9h1M11.5 9h1M14.5 9h1M8.5 12h1M14.5 12h1M11.5 12h1",
        fill: "M8.5 15h7v2h-7Z" },
    // the gauges, each filling from its foot: CPU the ship's computer, a terminal over its keyboard; the cursor solid
    prop_terminal: { d: "M5 4h14a1.5 1.5 0 0 1 1.5 1.5V15h-17V5.5A1.5 1.5 0 0 1 5 4ZM6.5 6.5h11v6h-11ZM4.5 15l-1 5.5h17l-1-5.5M7.5 18h9",
        fill: "M8 8.5h2.2v1.6H8Z", level: "M5 4h14a1.5 1.5 0 0 1 1.5 1.5V15h-17V5.5A1.5 1.5 0 0 1 5 4Z" },
    // memory a tape drive, two reels and the tape running between them; the hubs solid
    prop_tapereels: { d: "M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM11.5 10.5a3 3 0 1 1-6 0a3 3 0 1 1 6 0ZM18.5 10.5a3 3 0 1 1-6 0a3 3 0 1 1 6 0ZM8.5 13.5h7M6 16.5h12",
        fill: "M9.4 10.5a.9 .9 0 1 1-1.8 0a.9 .9 0 1 1 1.8 0ZM16.4 10.5a.9 .9 0 1 1-1.8 0a.9 .9 0 1 1 1.8 0Z", level: "M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" },
    // temperature a steam valve, its wheel on the pipe; the hub solid
    prop_valve: { d: "M18 9.5a6 6 0 1 1-12 0a6 6 0 1 1 12 0ZM12 3.5v12M6 9.5h12M10.5 15.5v5h3v-5M4 20.5h16",
        fill: "M13.4 9.5a1.4 1.4 0 1 1-2.8 0a1.4 1.4 0 1 1 2.8 0Z", level: "M18 9.5a6 6 0 1 1-12 0a6 6 0 1 1 12 0Z" },
    // disk the flight recorder, a carrying handle and a band round it; the plate solid
    prop_blackbox: { d: "M5 8h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 20H5a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 5 8ZM9 8V5h6v3M3.5 12.5h17",
        fill: "M6.5 15h4.5v2.5H6.5Z", level: "M5 8h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 20H5a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 5 8Z" },
    // the workspaces: the motion tracker's round screen, its origin at the foot, told apart by outline; with windows a
    // range ring and a blip on it
    prop_blip: { d: "M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0ZM12 20v-2.5M7.5 14.5a4.5 4.5 0 0 1 9 0", fill: "M14 7a1.3 1.3 0 1 1-2.6 0a1.3 1.3 0 1 1 2.6 0Z" },
    // empty the screen alone
    prop_blip_empty: { d: "M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0ZM12 20v-2.5" },
    // active the blip come close, right by the origin, its pulse round it
    prop_blip_active: { d: "M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0ZM12 20v-2.5M15 13.5a3 3 0 1 1-6 0a3 3 0 1 1 6 0Z",
        fill: "M13.4 13.5a1.4 1.4 0 1 1-2.8 0a1.4 1.4 0 1 1 2.8 0Z" },
    // the counter: the galley's drinking bird dipping into its glass, on its stand; the beak solid
    prop_dipbird: { d: "M10.5 6.5a2 2 0 1 1-4 0a2 2 0 1 1 4 0ZM9.3 8.3L12.6 13.3M15 15a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0ZM7.5 20.5h9M12.5 11L10 20.5M12.5 11L15 20.5M17 12h3v8.5h-3",
        fill: "M6.6 6L4 7.2L6.8 7.4Z" },
    // the tray: a crew helmet, its domed visor on a neck ring; the lamp on top solid
    prop_helmet: { d: "M5.5 15a6.5 6.5 0 0 1 13 0v2h-13ZM4.5 17h15v3.5h-15ZM8.5 15a3.5 3.5 0 0 1 7 0",
        fill: "M11 5.5h2v2.2h-2Z" }
};

// Macrodata refill: a severed office floor, its terminals, its bins and the rewards for a good quarter
var bins = {
    // the launcher: the refiner's terminal, a curved screen in its case over the built-in keys; a group of numbers solid
    prop_mdr: { d: "M6 3.5h12a2 2 0 0 1 2 2V14H4V5.5a2 2 0 0 1 2-2ZM7 6.5Q12 5.8 17 6.5Q17.6 9 17 11.5Q12 12.2 7 11.5Q6.4 9 7 6.5ZM4 14l-.5 3.5h17L20 14M3.5 17.5v1.5a1.5 1.5 0 0 0 1.5 1.5h14a1.5 1.5 0 0 0 1.5-1.5v-1.5",
        fill: "M8.6 8.2h1.5v1.6H8.6ZM11.25 8.2h1.5v1.6h-1.5ZM13.9 8.2h1.5v1.6h-1.5Z" },
    // the tool: a trackball, the ball sunk in its low wedge of a case, two keys before it; the ball solid
    prop_trackball: { d: "M3.5 16.5L5.5 11h13l2 5.5V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19ZM8.5 11a3.5 3.5 0 0 1 7 0M6.5 17.5h3.5M14 17.5h3.5",
        fill: "M9.4 11a2.6 2.6 0 0 1 5.2 0Z" },
    // the battery: a refining bin, its lid open above it, filling; the lid's label solid
    prop_bin: { d: "M5.5 10h13v9a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19ZM4.5 6.5L19 4.2L19.4 6.6L4.9 8.9Z",
        fill: "M10.6 6.1l3-.5.15 1-3 .5Z", level: "M5.5 10h13v9a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19Z" },
    // the money: a finger trap, a woven tube with its weave crossing; one end solid
    prop_fingertrap: { d: "M4.5 9.5h15a2.5 2.5 0 0 1 0 5h-15a2.5 2.5 0 0 1 0-5ZM8 9.5L11 14.5M11 9.5L14 14.5M14 9.5L17 14.5M11 9.5L8 14.5M14 9.5L11 14.5M17 9.5L14 14.5",
        fill: "M4.5 9.5H6v5H4.5a2.5 2.5 0 0 1 0-5Z" },
    // the gauges, each filling from its foot: CPU the four desks of the department, a cross of partitions between them; one desk taken, solid
    prop_deskpod: { d: "M12 3.5v17M3.5 12h17M6 6h3.5v3.5H6ZM14.5 6H18v3.5h-3.5ZM6 14.5h3.5V18H6ZM14.5 14.5H18V18h-3.5Z",
        fill: "M15 15h2.5v2.5H15Z", level: "M3.5 3.5h17v17h-17Z" },
    // memory a key card on its clip, a blank photo square and a line of text; the photo solid
    prop_keycard: { d: "M7 6h10a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 17 20H7a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 7 6ZM10 6V3.5h4V6M8.5 16.5h7",
        fill: "M9.5 9h5v4.5h-5Z", level: "M7 6h10a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 17 20H7a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 7 6Z" },
    // temperature a round wall thermostat, its scale in ticks and the pointer solid
    prop_thermostat: { d: "M19.5 12a7.5 7.5 0 1 1-15 0a7.5 7.5 0 1 1 15 0ZM15.5 12a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0ZM7.4 7.4l1 1M12 6v1.4M16.6 7.4l-1 1",
        fill: "M12.6 12.4L11.4 12.4L12 8.4Z", level: "M19.5 12a7.5 7.5 0 1 1-15 0a7.5 7.5 0 1 1 15 0Z" },
    // disk the lift down to the floor, its two doors shut under the floor light; the light solid
    prop_lift: { d: "M5 3.5h14v17H5ZM5 7.5h14M12 7.5v13M3.5 20.5h17",
        fill: "M10.5 4.8h3v1.4h-3Z", level: "M5 3.5h14v17H5Z" },
    // the workspaces: four refining bins in a row, told apart by outline; with windows a group of numbers over them
    prop_bins: { d: "M3.5 13h3.5v6.5H3.5ZM8 13h3.5v6.5H8ZM12.5 13H16v6.5h-3.5ZM17 13h3.5v6.5H17Z",
        fill: "M9.6 7.4a.9 .9 0 1 1-1.8 0a.9 .9 0 1 1 1.8 0ZM12.9 6.2a.9 .9 0 1 1-1.8 0a.9 .9 0 1 1 1.8 0ZM16.2 7.4a.9 .9 0 1 1-1.8 0a.9 .9 0 1 1 1.8 0ZM11.25 9.9a.9 .9 0 1 1-1.8 0a.9 .9 0 1 1 1.8 0ZM14.55 9.9a.9 .9 0 1 1-1.8 0a.9 .9 0 1 1 1.8 0Z" },
    // empty the bins alone, lids on
    prop_bins_empty: { d: "M3.5 13h3.5v6.5H3.5ZM8 13h3.5v6.5H8ZM12.5 13H16v6.5h-3.5ZM17 13h3.5v6.5H17ZM3 11.5h4.5M7.5 11.5h4.5M12 11.5h4.5M16.5 11.5h4.5" },
    // active one bin's lid thrown open and the numbers falling into it
    prop_bins_active: { d: "M3.5 13h3.5v6.5H3.5ZM8 13h3.5v6.5H8ZM12.5 13H16v6.5h-3.5ZM17 13h3.5v6.5H17ZM12.5 13L14.5 8.5",
        fill: "M8.9 15.2h1.7v1.7H8.9ZM8.9 9.2h1.7v1.7H8.9ZM8.9 5.7h1.7v1.7H8.9Z" },
    // the counter: a melon bar, three wedges standing on a long tray; one wedge solid
    prop_melonbar: { d: "M3.5 17h17l-1.5 3H5ZM4.5 17a3.25 3.25 0 0 1 6.5 0M8.75 17a3.25 3.25 0 0 1 6.5 0M13 17a3.25 3.25 0 0 1 6.5 0",
        fill: "M14.3 17a1.95 1.95 0 0 1 3.9 0Z" },
    // the tray: a square waffle on its plate for the party, its grid; the pat of butter solid
    prop_waffle: { d: "M6 5h12v12H6ZM10 5v12M14 5v12M6 9h12M6 13h12M3.5 19.5h17",
        fill: "M10.6 9.6h2.8v2.8h-2.8Z" }
};

// Twenty-two minutes: a campfire on a tiny wooden planet, a ship held with tape and a sun about to go
var hearth = {
    // the launcher: a marshmallow toasted on a stick, its far end browned solid
    prop_mallowstick: { d: "M4.5 19.5L13.5 10.5M16.1 4.6L19.4 7.9L15.1 12.2L11.8 8.9Z",
        fill: "M16.1 4.6L19.4 7.9L17.9 9.4L14.6 6.1Z" },
    // the tool: a banjo, its round drum, the neck and the head with its pegs; the drum's skin solid
    prop_banjo: { d: "M14.5 15.5a5 5 0 1 1-10 0a5 5 0 1 1 10 0ZM13.1 11.9L18.5 5.5M17.2 3.6L20.4 6.8M17.4 4.6l1 1M8 15.5h3",
        fill: "M12.5 15.5a3 3 0 1 1-6 0a3 3 0 1 1 6 0Z" },
    // the battery: the suit's oxygen tank, a valve on its neck, filling; the band round it solid
    prop_oxtank: { d: "M8 8a4 4 0 0 1 8 0v11a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 19ZM10.5 4.4V3.5h3v.9M15.5 6.5h2",
        fill: "M8 10.5h8v1.8H8Z", level: "M8 8a4 4 0 0 1 8 0v11a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 19Z" },
    // the money: a marshmallow standing, its top toasted solid
    prop_mallow: { d: "M6.5 8a5.5 2 0 0 1 11 0v8.5a5.5 2 0 0 1-11 0ZM6.5 8a5.5 2 0 0 0 11 0",
        fill: "M6.5 8a5.5 2 0 0 1 11 0a5.5 2 0 0 1-11 0Z" },
    // the gauges, each filling from its foot: CPU the scout, a round probe, its lens and the aerial; the lens solid
    prop_scout: { d: "M18.5 13.5a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0ZM12 7V3.5M10.5 3.5h3M5.5 13.5h3M15.5 13.5h3",
        fill: "M14 13.5a2 2 0 1 1-4 0a2 2 0 1 1 4 0Z", level: "M18.5 13.5a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0Z" },
    // memory old writing on a stone tablet, its line running in a spiral; the spiral's heart solid
    prop_spiraltext: { d: "M5 3.5h14a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V5A1.5 1.5 0 0 1 5 3.5ZM12 12a1.3 1.3 0 0 1 1.3 1.3a2.6 2.6 0 0 1-2.6 2.6a3.9 3.9 0 0 1-3.9-3.9a5.2 5.2 0 0 1 5.2-5.2a5.2 5.2 0 0 1 5.2 5.2",
        fill: "M12.9 12.6a.9 .9 0 1 1-1.8 0a.9 .9 0 1 1 1.8 0Z", level: "M5 3.5h14a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V5A1.5 1.5 0 0 1 5 3.5Z" },
    // temperature the campfire, its flame over two crossed logs; the heart of the fire solid
    prop_campfire: { d: "M12 3.5c1.2 3 4.5 4.5 4.5 8.5a4.5 4.5 0 0 1-9 0c0-2 .8-3.3 2-4.3c0 1.5.8 2.4 1.6 2.8C10.6 8 11.2 5.5 12 3.5ZM4.5 20.5L19.5 17M4.5 17L19.5 20.5",
        fill: "M12 11.2c.8 1 2 1.6 2 3a2 2 0 0 1-4 0c0-1.4 1.2-2 2-3Z", level: "M12 3.5c1.2 3 4.5 4.5 4.5 8.5a4.5 4.5 0 0 1-9 0c0-2 .8-3.3 2-4.3c0 1.5.8 2.4 1.6 2.8C10.6 8 11.2 5.5 12 3.5Z" },
    // disk the little wooden ship on its three legs, a round window in its nose; the window solid
    prop_woodship: { d: "M12 3.5c3.6 0 6 3.2 6 7.5V15H6v-4c0-4.3 2.4-7.5 6-7.5ZM6 15l-2 5.5M18 15l2 5.5M12 15v5.5M6.3 11.5h11.4",
        fill: "M13.8 8.2a1.8 1.8 0 1 1-3.6 0a1.8 1.8 0 1 1 3.6 0Z", level: "M12 3.5c3.6 0 6 3.2 6 7.5V15H6v-4c0-4.3 2.4-7.5 6-7.5Z" },
    // the workspaces: a tiny planet, told apart by outline; with windows a tree stands on it
    prop_tinyplanet: { d: "M18 14.5a6 6 0 1 1-12 0a6 6 0 1 1 12 0ZM12 8.5V7M10.2 7L12 3.8L13.8 7Z" },
    // empty the planet bare
    prop_tinyplanet_empty: { d: "M18 14.5a6 6 0 1 1-12 0a6 6 0 1 1 12 0Z" },
    // active a campfire lit beside the tree, its flame solid, and the planet's horizon drawn
    prop_tinyplanet_active: { d: "M18 14.5a6 6 0 1 1-12 0a6 6 0 1 1 12 0ZM12 8.5V7M10.2 7L12 3.8L13.8 7ZM6.6 12h10.8",
        fill: "M16 5.6c.5.8 1.4 1.3 1.4 2.3a1.3 1.3 0 0 1-2.6 0c0-.7.6-1.2 1.2-2.3Z" },
    // the counter: an hourglass, the twin bulbs and the sand piling in the lower one solid
    prop_hourglass: { d: "M6.5 3.5h11M6.5 20.5h11M8 3.5c0 4.5 4 5.5 4 8.5s-4 4-4 8.5M16 3.5c0 4.5-4 5.5-4 8.5s4 4 4 8.5",
        fill: "M9.1 19.6c.5-1.8 2.9-2.5 2.9-3.5c0 1 2.4 1.7 2.9 3.5Z" },
    // the tray: a bag of marshmallows by the fire, rolled at the top; the label solid
    prop_mallowbag: { d: "M7 7.5h10l1.5 13H5.5ZM7 7.5L8 4h8l1 3.5M8.5 5.8h7",
        fill: "M14 13.5a2 2 0 1 1-4 0a2 2 0 1 1 4 0Z" }
};

// Hollow roast: a buried kingdom of bugs in the rain, its lanterns, benches and old roads
var lumen = {
    // the launcher: a lantern jar of glowing bugs, its ring on top; the bug inside solid
    prop_bugjar: { d: "M8 7.5h8v11a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2ZM7 7.5h10M9.5 7.5V5.5h5v2M10.5 5.5a1.5 1.5 0 0 1 3 0M10.4 12.4L9 11.4M13.6 12.4L15 11.4",
        fill: "M13.2 13.8a1.2 1.7 0 1 1-2.4 0a1.2 1.7 0 1 1 2.4 0Z" },
    // the tool: a mapmaker's quill, its vane swept back and the nib down; the nib solid
    prop_quill: { d: "M20 4C14.5 4.5 10 9 8.5 15L7.5 18M8.5 15c3-.2 6.8-2.6 8.8-6M11.4 11.8L13.6 13",
        fill: "M7.5 18L6.4 20.5L8.6 19.3Z" },
    // the battery: a round vessel for the bugs' pale light, its stopper solid, filling
    prop_vessel: { d: "M10 6h4v2.2a6.5 6.5 0 1 1-4 0Z",
        fill: "M9.4 3.5h5.2v2.5H9.4Z", level: "M10 6h4v2.2a6.5 6.5 0 1 1-4 0Z" },
    // the money: a pale shard of shell, its facets cut; the top facet solid
    prop_shard: { d: "M12 3.5L18.5 9.5L16 20H8L5.5 9.5ZM5.5 9.5L12 12L18.5 9.5M12 12V20",
        fill: "M12 3.5L18.5 9.5L12 12L5.5 9.5Z" },
    // the gauges, each filling from its foot: CPU the bell at the travellers' station, hung from its bar; the clapper solid
    prop_stagbell: { d: "M6 17.5C7 16 7 13 7.5 10.5a4.5 4.5 0 0 1 9 0c.5 2.5.5 5.5 1.5 7ZM4.5 17.5h15M12 6V3.5M8.5 3.5h7",
        fill: "M13.3 19.2a1.3 1.3 0 1 1-2.6 0a1.3 1.3 0 1 1 2.6 0Z", level: "M6 17.5C7 16 7 13 7.5 10.5a4.5 4.5 0 0 1 9 0c.5 2.5.5 5.5 1.5 7Z" },
    // memory a folded map of the caverns, a road wandering over it; the pin solid
    prop_foldmap: { d: "M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2ZM9 4.5v13M15 6.5v13M5.5 14c1.5-2 3-1 4.5-3s3-1 4.5-2.5",
        fill: "M18.4 10a1.4 1.4 0 1 1-2.8 0a1.4 1.4 0 1 1 2.8 0Z", level: "M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2Z" },
    // temperature a hot spring, its pool steaming in three wisps; a stone at its edge solid
    prop_hotspring: { d: "M3.5 15h17c-.6 3.3-4.2 5.5-8.5 5.5S4.1 18.3 3.5 15ZM8 12c-1-1.5 1-2.5 0-4M12 12c-1-1.5 1-2.5 0-4M16 12c-1-1.5 1-2.5 0-4",
        fill: "M7.5 17.5h9a6 2 0 0 1-9 0Z", level: "M3.5 15h17c-.6 3.3-4.2 5.5-8.5 5.5S4.1 18.3 3.5 15Z" },
    // disk the bench to rest on, two slats for its back, curled at the ends, on four legs; the seat solid
    prop_bench: { d: "M5.5 5.5h13M5.5 9h13M5.5 5.5C4 5.5 3.5 7.5 5 7.5M18.5 5.5C20 5.5 20.5 7.5 19 7.5M6.5 5.5v7M17.5 5.5v7M3.5 12.5h17M5.5 14.5v6M18.5 14.5v6M8.5 14.5v4M15.5 14.5v4",
        fill: "M3.5 12h17v2.5h-17Z", level: "M3.5 5h17v15.5h-17Z" },
    // the workspaces: a glowing bug, told apart by outline; with windows its feelers up and its tail lit
    prop_lumafly: { d: "M12 9a2 3 0 1 1 0 6a2 3 0 1 1 0-6ZM10.2 10.6C7.6 8.2 4.6 9 5 11.4C5.4 13.2 8 13.1 10 12.6M13.8 10.6C16.4 8.2 19.4 9 19 11.4C18.6 13.2 16 13.1 14 12.6M11.2 9.2L10 6.8M12.8 9.2L14 6.8",
        fill: "M10.2 12.4a1.8 2.4 0 0 0 3.6 0Z" },
    // empty a dim bug, body and wings
    prop_lumafly_empty: { d: "M12 9a2 3 0 1 1 0 6a2 3 0 1 1 0-6ZM10.2 10.6C7.6 8.2 4.6 9 5 11.4C5.4 13.2 8 13.1 10 12.6M13.8 10.6C16.4 8.2 19.4 9 19 11.4C18.6 13.2 16 13.1 14 12.6" },
    // active the bug lit whole, its light thrown out round it
    prop_lumafly_active: { d: "M12 9a2 3 0 1 1 0 6a2 3 0 1 1 0-6ZM10.2 10.6C7.6 8.2 4.6 9 5 11.4C5.4 13.2 8 13.1 10 12.6M13.8 10.6C16.4 8.2 19.4 9 19 11.4C18.6 13.2 16 13.1 14 12.6M11.2 9.2L10 6.8M12.8 9.2L14 6.8M12 17.5v3M7.5 16.5l-1.5 2M16.5 16.5l1.5 2",
        fill: "M12 9a2 3 0 1 1 0 6a2 3 0 1 1 0-6Z" },
    // the counter: a lamp post of the city in the rain, its lantern lit solid
    prop_lamppost: { d: "M12 20.5V10M8.5 20.5h7M8.5 10h7M9.2 10l.8-4.5h4l.8 4.5M12 5.5V3.5",
        fill: "M10.5 6.5h3l.5 2.8h-4Z" },
    // the tray: a pointed gate into the old city, its door dark solid
    prop_gate: { d: "M6 20.5V11c0-3.8 2.7-6.6 6-7.5c3.3.9 6 3.7 6 7.5v9.5ZM4 20.5h16",
        fill: "M9.5 20.5V12.5c0-2 1-3.5 2.5-4.2c1.5.7 2.5 2.2 2.5 4.2v8Z" }
};

// Temple of crumb: a stepped temple in the jungle, its torches, sand and a golden sugar pot
var carved = {
    // the launcher: the golden sugar pot, squat on its foot, a carved band round its belly and a knob on the lid; the band solid
    prop_idolpot: { d: "M7 10h10v6.5a3.5 3.5 0 0 1-3.5 3.5h-3A3.5 3.5 0 0 1 7 16.5ZM6 10h12M8.5 10V8h7v2M11 8V5.5h2V8M9 20.5h6",
        fill: "M7 13h10v2.2H7Z" },
    // the tool: a torch, its flame over a bound shaft; the flame's heart solid
    prop_torch: { d: "M10 11h4l-1 9.5h-2ZM9.5 11h5M12 3c1.6 2.1 3 3.4 3 5.3a3 3 0 0 1-6 0C9 6.4 10.4 5.1 12 3ZM10.4 14h3.2",
        fill: "M12 6.3c.7 1 1.4 1.5 1.4 2.3a1.4 1.4 0 0 1-2.8 0c0-.8.7-1.3 1.4-2.3Z" },
    // the battery: a bag of sand, tied at its neck, filling; the tie solid
    prop_sandbag: { d: "M9 8.5C7 10.5 6 13 6 15.5a5 5 0 0 0 5 5h2a5 5 0 0 0 5-5c0-2.5-1-5-3-7ZM9.5 8.5L8.5 4.5M14.5 8.5L15.5 4.5",
        fill: "M8.6 7.2h6.8v1.8H8.6Z", level: "M9 8.5C7 10.5 6 13 6 15.5a5 5 0 0 0 5 5h2a5 5 0 0 0 5-5c0-2.5-1-5-3-7Z" },
    // the money: a gold coin struck with a stepped temple; its top step solid
    prop_relic: { d: "M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0ZM7.5 16h9M9 16v-2h6v2M10.5 14v-2h3v2",
        fill: "M11.2 9h1.6v3h-1.6Z" },
    // the counter: a carved stone tablet, rows of glyphs cut in it; the glyph in its middle solid
    prop_tablet: { d: "M6.5 4.5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16h-11ZM9 7h6M9 16.5h6M9 19h6",
        fill: "M12 9.2l2.5 2.5L12 14.2L9.5 11.7Z" },
    // the tray: the stepped temple, three tiers and a shrine on top; its doorway dark solid
    prop_temple: { d: "M3.5 20.5h17M5 20.5V17h14v3.5M7 17v-3.5h10V17M9 13.5V10h6v3.5M10.5 10V6.5h3V10",
        fill: "M11 17.5h2v3h-2Z" }
};

// Bigger boat: a white boat on a green sea, its barrels, lines and the day's catch
var barrel = {
    // the launcher: a barrel float, two hoops round it and a ring on top; the middle hoop solid
    prop_barrel: { d: "M7 7.5c0-1.4 2.2-2.5 5-2.5s5 1.1 5 2.5v9c0 1.4-2.2 2.5-5 2.5s-5-1.1-5-2.5ZM7 7.5c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5M10.5 5.2L10.5 3.5h3V5.2",
        fill: "M7 11.4c1.2.8 3 1.2 5 1.2s3.8-.4 5-1.2v2c-1.2.8-3 1.2-5 1.2s-3.8-.4-5-1.2Z" },
    // the tool: a life ring, its four bands; the top band solid
    prop_lifering: { d: "M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0ZM6.4 6.4l2.5 2.5M17.6 6.4l-2.5 2.5M6.4 17.6l2.5-2.5M17.6 17.6l-2.5-2.5",
        fill: "M8.9 4.6a8 8 0 0 1 6.2 0L13.6 9.2a3 3 0 0 0-3.2 0Z" },
    // the battery: a fuel can for the engine, its spout and a cross pressed in its side, filling; the cap solid
    prop_jerrycan: { d: "M6 8h9l3 3v9.5H6ZM8 8V5.5h4V8M9 13l6 5M15 13l-6 5",
        fill: "M7.5 3.5h5v2h-5Z", level: "M6 8h9l3 3v9.5H6Z" },
    // the money: a fish, its tail spread; the eye solid
    prop_catch: { d: "M3.5 12c3.2-4.2 8.8-5 13 0c-4.2 5-9.8 4.2-13 0ZM16.5 12l4-3.5v7ZM11 9.5c.8 1.5.8 3.5 0 5",
        fill: "M7.9 11.3a.9 .9 0 1 1-1.8 0a.9 .9 0 1 1 1.8 0Z" },
    // the counter: a porthole, its rim and the sea outside; the water solid
    prop_porthole: { d: "M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0ZM17 12a5 5 0 1 1-10 0a5 5 0 1 1 10 0ZM12 4v-.5M12 20v.5M4 12h-.5M20 12h.5",
        fill: "M7.2 13.4c1.6-1 3.2-1 4.8 0s3.2 1 4.8 0a5 5 0 0 1-9.6 0Z" },
    // the tray: the boat, a cabin on a hull; the band along the waterline solid
    prop_boat: { d: "M3.5 13h17l-2.5 6.5H6ZM7 13V8.5h6V13M13 10.5h4V13M9 10.5h2",
        fill: "M4.7 16h14.6l-.6 1.7H5.4Z" }
};

// Marmalade platform: a station in the snow, a suitcase, its label and a jar of marmalade
var luggage = {
    // the launcher: a jar of marmalade, its lid and a paper label; the lid solid
    prop_jar: { d: "M7 9h10v9.5a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2ZM9.5 13h5v4h-5Z",
        fill: "M6 5.5h12V9H6Z" },
    // the tool: a luggage label on its string, a hole at its end; the hole's ring solid
    prop_tag: { d: "M4.5 9.5L8.5 5.5h11v8h-11ZM11.5 8.5h5M11.5 11h3M7 9.5C5 12.5 4 15.5 5.5 19",
        fill: "M8.6 9.5a1.1 1.1 0 1 1-2.2 0a1.1 1.1 0 1 1 2.2 0Z" },
    // the battery: the suitcase, two straps round it, filling; the clasp solid
    prop_case: { d: "M4 8h16v11.5H4ZM9.5 8V5.5h5V8M8 8v11.5M16 8v11.5",
        fill: "M11 11h2v2.5h-2Z", level: "M4 8h16v11.5H4Z" },
    // the money: an orange, a leaf at its stalk; the leaf solid
    prop_orange: { d: "M19 13.5a7 7 0 1 1-14 0a7 7 0 1 1 14 0ZM12 6.5V5",
        fill: "M12 5.5c.6-1.6 2.4-2.4 4-1.8c-.6 1.6-2.4 2.4-4 1.8Z" },
    // the counter: the station clock on its post, the hands at ten past; the centre solid
    prop_stationclock: { d: "M18.5 10a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0ZM12 6.5V10l2.5 1.5M12 16.5v4M9 20.5h6",
        fill: "M13 10a1 1 0 1 1-2 0a1 1 0 1 1 2 0Z" },
    // the tray: a bush hat, its brim turned down; the band solid
    prop_hat: { d: "M3.5 16.5c0-1 2-1.6 4-1.6L8.6 9c.3-1.8 1.7-3 3.4-3s3.1 1.2 3.4 3l1.1 5.9c2 0 4 .6 4 1.6s-3.8 2.2-8.5 2.2S3.5 17.5 3.5 16.5Z",
        fill: "M8.2 12.4h7.6l.4 2.1H7.8Z" }
};

// Pastry box pink: a hotel of pink boxes, its desk bell, room keys and the cable car up the hill
var ribbon = {
    // the launcher: two pastry boxes stacked, a ribbon round them both; the bow solid
    prop_boxes: { d: "M5 11.5h14v9H5ZM6.5 6h11v5.5h-11ZM12 6v14.5M5 16h14",
        fill: "M12 6c-1.4-1.9-3.9-2-3.5-.3c.4 1 2.4.8 3.5.3c1.1.5 3.1.7 3.5-.3c.4-1.7-2.1-1.6-3.5.3Z" },
    // the tool: the desk bell on its base, the plunger up; the knob solid
    prop_deskbell: { d: "M4 18.5h16M5.5 18.5a6.5 6.5 0 0 1 13 0M12 12V9.5M4.5 20.5h15",
        fill: "M10.6 7.6h2.8v2h-2.8Z" },
    // the battery: the cable car on its slanting rail, two windows, filling; the roof solid
    prop_cablecar: { d: "M5 10L19 7v9.5L5 19.5ZM8 11.5l3-.6v3l-3 .6ZM13 10.4l3-.6v3l-3 .6ZM3.5 21.5l17-3.6",
        fill: "M5 8.5L19 5.5V7L5 10Z", level: "M5 10L19 7v9.5L5 19.5Z" },
    // the money: a tower of three cream puffs on a plate; the cherry on top solid
    prop_choux: { d: "M5.5 19.5h13M7 19.5a5 3.5 0 0 1 10 0M8.5 15.5a3.5 3 0 0 1 7 0M10 11.5a2 2.3 0 0 1 4 0",
        fill: "M13 8.2a1 1 0 1 1-2 0a1 1 0 1 1 2 0Z" },
    // the counter: a room key on its diamond tag; the tag solid
    prop_roomkey: { d: "M9.5 7a3 3 0 1 1-6 0a3 3 0 1 1 6 0ZM9.5 7h11M17.5 7v3M20.5 7v3M6.5 10v3",
        fill: "M6.5 13l2.5 3.5L6.5 20L4 16.5Z" },
    // the tray: the bellboy's pillbox cap, a band round it and its strap; the band solid
    prop_pillbox: { d: "M5.5 9h13v8h-13ZM5.5 9c0-1.6 2.9-2.6 6.5-2.6s6.5 1 6.5 2.6M5.5 17c1.5 2.5 11.5 2.5 13 0",
        fill: "M5.5 13.5h13v1.8h-13Z" }
};

// Border stamp: a booth at the border, its stamps, papers and ink
var stamp = {
    // the launcher: a rubber stamp, knob, neck and block, its rubber solid
    prop_stamp: { d: "M9 3.5h6v4H9ZM11 7.5h2V12h-2ZM5.5 12h13v4h-13ZM5 20h14",
        fill: "M6 16h12v1.8H6Z" },
    // the tool: a passport, its spine and lines; the crest square solid
    prop_passport: { d: "M6 3.5h11a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H6ZM8 3.5v17M10.5 13h5M10.5 16h3.5",
        fill: "M11.5 6.5h3v3.5h-3Z" },
    // the battery: a bottle of stamp ink, filling; its cap solid
    prop_inkpot: { d: "M7.5 10.5h9v10h-9ZM10 10.5V8h4v2.5",
        fill: "M9.5 5h5v3h-5Z", level: "M7.5 10.5h9v10h-9Z" },
    // the money: a banknote, its seal in the middle; the seal's heart solid
    prop_credit: { d: "M3.5 7h17v10h-17ZM14.5 12a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0ZM6 9.5v5M18 9.5v5",
        fill: "M13.1 12a1.1 1.1 0 1 1-2.2 0a1.1 1.1 0 1 1 2.2 0Z" },
    // the counter: the booth window, its shutter half up; the shutter's bar solid
    prop_booth: { d: "M4 4.5h16v15H4ZM6.5 12.5h11M6.5 15h11M6.5 17.5h11",
        fill: "M4 9h16v1.8H4Z" },
    // the tray: a filing drawer, its two drawers; the lower pull solid
    prop_drawer: { d: "M4.5 4h15v16h-15ZM4.5 12h15M10 7.5h4",
        fill: "M10 15.3h4v1.6h-4Z" }
};

// Golden tree: a vast tree of light over grey plains, ruins under it, a flask, a sword and a chest left behind
var gilt = {
    // the launcher: the tree, a broad crown in three billows on a trunk that parts into roots; the trunk's light solid
    prop_goldtree: { d: "M10.5 14.5H7.5a4 4 0 0 1-1.2-7.8a6 6 0 0 1 11.4 0a4 4 0 0 1-1.2 7.8h-3M10.5 14.5c0 3-1.5 4.8-4.5 6M13.5 14.5c0 3 1.5 4.8 4.5 6",
        fill: "M12 8.5c.9 2 1.2 4 1.2 6c0 2.4.4 4.2 1.3 6h-5c.9-1.8 1.3-3.6 1.3-6c0-2 .3-4 1.2-6Z" },
    // the tool: a sword point down, a straight guard; the round pommel solid
    prop_longsword: { d: "M10.5 9.5v8L12 21l1.5-3.5v-8M6.5 9.5h11M12 9.5V6",
        fill: "M13.6 4.6a1.6 1.6 0 1 1-3.2 0a1.6 1.6 0 1 1 3.2 0Z" },
    // the battery: a traveller's flask, round with a short neck and a ring for its strap, filling; the stopper solid
    prop_flask: { d: "M10 7.5v2.2a6 6 0 1 0 4 0V7.5ZM14 8.5h2.5v3",
        fill: "M9.5 4h5v2.2h-5Z", level: "M10 7.5v2.2a6 6 0 1 0 4 0V7.5Z" },
    // the money: a shard of gold broken off something larger, its facets meeting at one point; the lit facet solid
    prop_goldshard: { d: "M12 3.5L18 9l-2.5 9L10 20.5L6 13ZM12 3.5L11.5 12L18 9M11.5 12L6 13M11.5 12L10 20.5",
        fill: "M12.9 6.6L15.8 9.2L12.6 10.6Z" },
    // the counter: a wayside stone with a map cut in it, set in the grass; the place marked on it solid
    prop_waystone: { d: "M7 20.5V9a5 5 0 0 1 10 0v11.5M4 20.5h16M9.5 17c1.5-1.2 1.5-3 3-3.5s2-1.5 2-3",
        fill: "M12.2 8.8a1.4 1.4 0 1 1-2.8 0a1.4 1.4 0 1 1 2.8 0Z" },
    // the tray: a chest with a round lid, two bands over it; the lock solid
    prop_chest: { d: "M4 11.5a4.5 5 0 0 1 4.5-5h7a4.5 5 0 0 1 4.5 5v8H4ZM4 12h6M14 12h6M7.5 6.6v12.9M16.5 6.6v12.9",
        fill: "M10.5 10.5h3v3.8h-3Z" }
};

// Underworld espresso: marble halls under the ground, a river to cross and the fare for it
var marble = {
    // the launcher: an old bronze helmet in profile, a cheek guard and the slit for the eye; the crest over it solid
    prop_crest: { d: "M7.5 20.5V12.5a5.2 5.2 0 0 1 10.4 0V14H14l2.5 2.5l-1 4ZM14 14v-1.8h3.8",
        fill: "M4.6 14C3.8 7.4 7.8 3.2 12.6 3.2c3.6 0 6.2 1.8 7.2 4.7c-1.9-1.6-4.3-2.4-7-2.4C9.2 5.5 6.4 8.8 6.4 14Z" },
    // the tool: a spear with two prongs; the binding under them solid
    prop_bident: { d: "M12 11v10M8 3.5V7a4 4 0 0 0 8 0V3.5M10 17h4",
        fill: "M10.6 11.6h2.8v2.8h-2.8Z" },
    // the battery: an amphora, two handles from its neck to its shoulders, filling; the lip solid
    prop_amphora: { d: "M9.5 5.5V8C7 9.5 6.5 11.5 6.5 13c0 3.5 2.5 5.5 4 7.5h3c1.5-2 4-4 4-7.5c0-1.5-.5-3.5-3-5V5.5ZM9.5 6.5H7C4.8 6.5 4.6 9 6.7 11.2M14.5 6.5H17c2.2 0 2.4 2.5.3 4.7",
        fill: "M8.8 3.5h6.4v2H8.8Z", level: "M9.5 5.5V8C7 9.5 6.5 11.5 6.5 13c0 3.5 2.5 5.5 4 7.5h3c1.5-2 4-4 4-7.5c0-1.5-.5-3.5-3-5V5.5Z" },
    // the money: the ferryman's fare, a coin struck with a boat; its sail solid
    prop_obol: { d: "M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0ZM7.5 13.5h9l-1.8 2.8H9.3ZM11.5 13.5V7.5",
        fill: "M12.5 7.8l3.3 4.4h-3.3Z" },
    // the counter: a lyre, two curved arms, the bar across and three strings; the bridge solid
    prop_lyre: { d: "M9 20.5h6M9.5 20.5c-4-2-5.4-6-4.8-9.5c.3-2 1.6-3.2 1.3-6.5M14.5 20.5c4-2 5.4-6 4.8-9.5c-.3-2-1.6-3.2-1.3-6.5M5.8 8h12.4M10 8v8.5M12 8v8.5M14 8v8.5",
        fill: "M8.6 16.5h6.8v1.8H8.6Z" },
    // the tray: the ferry, a long hull turned up at both ends, a lantern hung at its bow; the lantern solid
    prop_ferry: { d: "M3.5 13.5c1 4.5 3.5 6 5.5 6h6c2 0 4.5-1.5 5.5-6c-2 1.4-4 1.8-6 1.8H9.5c-2 0-4-.4-6-1.8ZM17.5 14.5V4.5h-4V7",
        fill: "M12.2 7h2.6v3.6h-2.6Z" }
};

// Vault brew: a shelter under a hill, its tools, its tins and what passes for money outside
var shelter = {
    // the launcher: the round warning sign on a shelter's door, three blades and a hub, solid
    prop_shelter: { d: "M20.5 12a8.5 8.5 0 1 1-17 0a8.5 8.5 0 1 1 17 0Z",
        fill: "M9.1 12L5.8 12A6.2 6.2 0 0 1 8.9 6.63L10.55 9.49A2.9 2.9 0 0 0 9.1 12ZM13.45 9.49L15.1 6.63A6.2 6.2 0 0 1 18.2 12L14.9 12A2.9 2.9 0 0 0 13.45 9.49ZM13.45 14.51L15.1 17.37A6.2 6.2 0 0 1 8.9 17.37L10.55 14.51A2.9 2.9 0 0 0 13.45 14.51ZM13.5 12a1.5 1.5 0 1 1-3 0a1.5 1.5 0 1 1 3 0Z" },
    // the tool: a spanner, its jaw open at the top; the hole in its handle solid
    prop_spanner: { d: "M9.5 3.8v3.7L12 9l2.5-1.5V3.8a4.8 4.8 0 0 1-.5 8.3v6.7a2 2 0 0 1-4 0v-6.7a4.8 4.8 0 0 1-.5-8.3Z",
        fill: "M13 18.5a1 1 0 1 1-2 0a1 1 0 1 1 2 0Z" },
    // the battery: a power cell, two bands round it, filling; the contact on top solid
    prop_powercell: { d: "M7 7h10v13.5H7ZM7 10h10M7 17.5h10",
        fill: "M9.5 4h5v3h-5Z", level: "M7 7h10v13.5H7Z" },
    // the money: a bottle cap from above, its crimped edge in fourteen folds; the middle solid
    prop_crimpcap: { d: "M12 3.4Q13.56 5.18 15.73 4.25Q16.36 6.53 18.72 6.64Q18.31 8.96 20.38 10.09Q19 12 20.38 13.91Q18.31 15.04 18.72 17.36Q16.36 17.47 15.73 19.75Q13.56 18.82 12 20.6Q10.44 18.82 8.27 19.75Q7.64 17.47 5.28 17.36Q5.69 15.04 3.62 13.91Q5 12 3.62 10.09Q5.69 8.96 5.28 6.64Q7.64 6.53 8.27 4.25Q10.44 5.18 12 3.4ZM17 12a5 5 0 1 1-10 0a5 5 0 1 1 10 0Z",
        fill: "M13.6 12a1.6 1.6 0 1 1-3.2 0a1.6 1.6 0 1 1 3.2 0Z" },
    // the counter: a wireless, its aerial out, the speaker and the scale; the knob solid
    prop_wireless: { d: "M5.5 9h13a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM7 9l8.5-5.5M11.6 14.5a2.6 2.6 0 1 1-5.2 0a2.6 2.6 0 1 1 5.2 0ZM14 12h4",
        fill: "M17.4 16.3a1.4 1.4 0 1 1-2.8 0a1.4 1.4 0 1 1 2.8 0Z" },
    // the tray: a workman's lunch tin, a domed lid and a handle; the latch solid
    prop_lunchtin: { d: "M4 12.5a8 6 0 0 1 16 0v7H4ZM4 12.5h6M14 12.5h6M9.5 6.6V4.5h5v2.1",
        fill: "M10.5 11h3v3.6h-3Z" }
};

// Orange power suit: a lone diver's gear in a glowing cavern, its tanks, a grapple and a map that fills in
var visor = {
    // the launcher: a tall diving helmet, a ridge over the dome, its jaw drawn in; the visor, narrow in the middle, and a thin vent in each cheek solid
    prop_divehelm: { d: "M4.5 11A7.5 8 0 0 1 19.5 11V17.5L16.5 21H7.5L4.5 17.5ZM12 3V7.5",
        fill: "M4.5 9.5L12 11.2L19.5 9.5V14L12 13L4.5 14ZM8.4 15.8H9.4V18.2H8.4ZM14.6 15.8H15.6V18.2H14.6Z" },
    // the tool: a grapple on its line, three claws open under the hub, the outer two bent in at the tips; the hub solid
    prop_grapple: { d: "M12 7V3M9.5 9C5.5 9.5 4.5 12 4.8 15.5L8.5 20M14.5 9C18.5 9.5 19.5 12 19.2 15.5L15.5 20M12 11V17",
        fill: "M9.5 7h5v4h-5Z" },
    // the battery: a round-ended air tank held at both sides, filling; the valve solid
    prop_airtank: { d: "M10 6.5h4a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3ZM7 13.5H4M17 13.5h3",
        fill: "M10.5 3.5h3v3h-3Z", level: "M10 6.5h4a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3Z" },
    // the money: a spore of the cavern's glowing plants, six threads round it; its heart solid
    prop_spore: { d: "M16 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0ZM12 6.6L12 4M16.68 9.3L18.93 8M16.68 14.7L18.93 16M12 17.4L12 20M7.32 14.7L5.07 16M7.32 9.3L5.07 8",
        fill: "M13.6 12a1.6 1.6 0 1 1-3.2 0a1.6 1.6 0 1 1 3.2 0Z" },
    // the counter: a map screen on its stand, two rooms and the shaft between them; the room it stands in solid
    prop_mapscreen: { d: "M4.5 4.5h15v10h-15ZM12 14.5v3.5M8 20.5L12 18l4 2.5M7 7.7h3.4v3.6H7ZM10.4 9.5h3.2",
        fill: "M13.6 7.4h3.6v4.2h-3.6Z" },
    // the tray: a supply crate, its lid's slant and two bands; the lock solid
    prop_crate: { d: "M4 8.5h16v11H4ZM4 8.5l3-4h10l3 4M8 8.5v11M16 8.5v11",
        fill: "M10.5 12h3v3.6h-3Z" }
};

// Ink turf: wet paint, what spreads it and what holds it
var wetpaint = {
    // the launcher: a paint roller on its bent wire; the grip solid
    prop_paintroller: { d: "M4.5 4H17V9.5H4.5ZM17 6.5H20V12.5H12V15.5",
        fill: "M10.6 15.5h2.8v5.5h-2.8Z" },
    // the tool: a wide wall brush; the metal band solid
    prop_widebrush: { d: "M10 11.5V6a2 2 0 0 1 4 0V11.5M7 14.5V16L8 20.5h8l1-4.5V14.5M10.3 17v3.5M13.7 17v3.5",
        fill: "M6.5 11.5h11v3h-11Z" },
    // the battery: a glass tank of ink, filling; the cap solid
    prop_inktank: { d: "M6.5 8h11v12.5h-11ZM9.5 8V5.5h5V8",
        fill: "M8.5 3h7v2.5h-7Z", level: "M6.5 8h11v12.5h-11Z" },
    // the money: a drop of ink; its light solid
    prop_inkdrop: { d: "M12 3.5C9 8 6 11 6 14.5a6 6 0 0 0 12 0C18 11 15 8 12 3.5Z",
        fill: "M15.7 15.5a1.7 1.7 0 1 1 -3.4 0a1.7 1.7 0 1 1 3.4 0Z" },
    // the counter: a flag on its pole; the blot on it solid
    prop_turfflag: { d: "M6 21V3.5M6 4.5C9 3 11 6 14 4.8C16 4 17.5 4.5 19 5V13.5C17 12.6 16 12.6 14 13.4C11 14.6 9 11.5 6 13",
        fill: "M14.5 9.2a2.1 2.1 0 1 1 -4.2 0a2.1 2.1 0 1 1 4.2 0ZM16.7 7.8a0.9 0.9 0 1 1 -1.8 0a0.9 0.9 0 1 1 1.8 0Z" },
    // the tray: a paint bucket and its wire handle; the paint run over its rim solid
    prop_paintbucket: { d: "M5.5 9h13l-1.3 11.5H6.8ZM5.5 9a6.5 5.5 0 0 1 13 0",
        fill: "M5.5 9h13l-.3 2.6c-.2 1.4-2 1.2-2 0c0-.9-1.6-.9-1.6 0v3.2c0 1.7-2.4 1.7-2.4 0v-2.6c0-1-1.7-1-1.7 0c0 1.4-2 1.4-2 0c0-.8-1.4-1-2.5-.6Z" }
};

// Sumi-e sunrise: a painter's table, one brush, one stone, a branch outside
var inkwash = {
    // the launcher: a pointed brush held at a slant; the wet hairs solid
    prop_inkbrush: { d: "M18.8 3L21 5.2L13.8 12.6L11.4 10.2Z",
        fill: "M10.4 9.4L14.6 13.6C13.6 17.4 8.6 18.8 3 21C5.2 15.4 6.6 10.4 10.4 9.4Z" },
    // the tool: a folding fan, open; the rivet solid
    prop_foldfan: { d: "M12 19L3.5 9.5A12 12 0 0 1 20.5 9.5ZM12 19L7.6 6.9M12 19V6M12 19L16.4 6.9",
        fill: "M13.6 19a1.6 1.6 0 1 1 -3.2 0a1.6 1.6 0 1 1 3.2 0Z" },
    // the battery: a water gourd, filling; the stopper solid
    prop_gourd: { d: "M12 5.5c2 0 3 1.4 3 3c0 1.2-.5 1.8-.5 2.4c2.4.7 4 2.6 4 4.9a6.5 5 0 0 1-13 0c0-2.3 1.6-4.2 4-4.9c0-.6-.5-1.2-.5-2.4c0-1.6 1-3 3-3Z",
        fill: "M10.7 2.8h2.6v2.8h-2.6Z", level: "M12 5.5c2 0 3 1.4 3 3c0 1.2-.5 1.8-.5 2.4c2.4.7 4 2.6 4 4.9a6.5 5 0 0 1-13 0c0-2.3 1.6-4.2 4-4.9c0-.6-.5-1.2-.5-2.4c0-1.6 1-3 3-3Z" },
    // the money: a blossom of five petals; its heart solid
    prop_petalfive: { d: "M15.1 7.5a3.1 3.1 0 1 1 -6.2 0a3.1 3.1 0 1 1 6.2 0ZM19.38 10.61a3.1 3.1 0 1 1 -6.2 0a3.1 3.1 0 1 1 6.2 0ZM17.75 15.64a3.1 3.1 0 1 1 -6.2 0a3.1 3.1 0 1 1 6.2 0ZM12.45 15.64a3.1 3.1 0 1 1 -6.2 0a3.1 3.1 0 1 1 6.2 0ZM10.82 10.61a3.1 3.1 0 1 1 -6.2 0a3.1 3.1 0 1 1 6.2 0Z",
        fill: "M13.6 12a1.6 1.6 0 1 1 -3.2 0a1.6 1.6 0 1 1 3.2 0Z" },
    // the counter: a hanging scroll on its cord; the sun painted on it solid
    prop_hangscroll: { d: "M8 6h8v13.5H8ZM5.8 6h12.4M5.8 19.5h12.4M12 6V3M10 16.5l4-2.2",
        fill: "M13.7 10.3a1.7 1.7 0 1 1 -3.4 0a1.7 1.7 0 1 1 3.4 0Z" },
    // the tray: an ink stone with its well; the ink stick beside it solid
    prop_inkstone: { d: "M3.5 7.5h17v12h-17ZM6 10h7v7H6Z",
        fill: "M15.3 10h2.6v7h-2.6Z" }
};

// Impossible pour: towers, water and blocks that join where they can't
var isles = {
    // the launcher: a tower under an onion dome; its door solid
    prop_onionspire: { d: "M8 20.5V12h8v8.5ZM12 2.5V5M8 12C4.8 9.8 8.6 7.2 12 5C15.4 7.2 19.2 9.8 16 12Z",
        fill: "M10.4 20.5v-3.6a1.6 1.6 0 0 1 3.2 0v3.6Z" },
    // the tool: a crank on its round axle; the knob solid
    prop_handcrank: { d: "M12.5 15.5a4.5 4.5 0 1 1-9 0a4.5 4.5 0 1 1 9 0ZM8 15.5L17.5 10.5V7",
        fill: "M15.7 3h3.6v4.5h-3.6Z" },
    // the battery: a glass lamp under a pointed roof, filling; its finial solid
    prop_glasslamp: { d: "M7.5 8.5h9V19h-9ZM6 8.5L12 4.5l6 4ZM5.5 19h13",
        fill: "M10.9 2h2.2v2.8h-2.2Z", level: "M7.5 8.5h9V19h-9Z" },
    // the money: a cube seen from its corner; the lit top solid
    prop_isocube: { d: "M4.5 7.8V16.2L12 20.5L19.5 16.2V7.8M12 12V20.5",
        fill: "M12 3.5L19.5 7.8L12 12L4.5 7.8Z" },
    // the counter: an arch with a stair in it; the stair solid
    prop_oddgate: { d: "M5 20.5V10a7 7 0 0 1 14 0V20.5ZM8.5 20.5V10.5a3.5 3.5 0 0 1 7 0V20.5",
        fill: "M8.5 20.5v-2.2h2.3v-2.2h2.4v-2.2h2.3v6.6Z" },
    // the tray: a block with two drawers; their pulls solid
    prop_twindrawer: { d: "M5 7.5h11v13H5ZM5 7.5L8.5 4H19.5L16 7.5M19.5 4V17L16 20.5M5 14h11",
        fill: "M9 10h3v1.6H9ZM9 16.6h3v1.6H9Z" }
};

// Garden honk: a tidy garden, before the bird
var hedge = {
    // the launcher: a watering can, spout and two handles; the rose solid
    prop_rosecan: { d: "M7.5 10h8.5v10.5H7.5ZM16 17.5L20 10M9 10V8a3 3 0 0 1 5.5 0V10M7.5 12C3.8 12 3.8 18 7.5 18",
        fill: "M18 6.6L22.4 9.4L21.2 11.4L16.8 8.6Z" },
    // the tool: a hand trowel; the grip solid
    prop_trowel: { d: "M12 21C8.4 17.5 8.4 14 9 10.5h6C15.6 14 15.6 17.5 12 21ZM12 10.5V8",
        fill: "M10.5 2.5h3V8h-3Z" },
    // the battery: a gardener's flask of tea, filling; its cup lid solid
    prop_teaflask: { d: "M7.5 8h9v12.5h-9ZM16.5 11h2.5v5h-2.5",
        fill: "M8.5 3.5h7V8h-7Z", level: "M7.5 8h9v12.5h-9Z" },
    // the money: a carrot; its greens solid
    prop_pulledcarrot: { d: "M13.8 7.8C17 8.8 17.4 11.2 16.2 13L4.5 20.5C5.6 16 8 10 11 7.8C12 7.2 13 7.4 13.8 7.8ZM9.4 12.4l2.2 1.5M7.9 16l1.6 1",
        fill: "M14.6 8.4C13.8 5.6 15.2 3.6 16.8 3C17.2 4.4 17.1 5.4 16.7 6.4C18.2 5.6 20 5.7 21.2 6.8C19.8 8.7 17.2 9.5 14.6 8.4Z" },
    // the counter: a notice on two stakes; the print on it solid
    prop_lawnsign: { d: "M4 5h16v10H4ZM7 15v6M17 15v6",
        fill: "M12 13.6L10.8 11.4L8.2 7.9L10.9 8.4L12 6.4L13.1 8.4L15.8 7.9L13.2 11.4Z" },
    // the tray: a picnic basket under its hoop; the cloth over its rim solid
    prop_picnicbasket: { d: "M4.5 11h15l-1.5 9.5H6ZM6.5 11a5.5 6.8 0 0 1 11 0M5.4 16.5h13.2",
        fill: "M9 11h10.5l-2.2 3.8l-2.4-1.7l-2.6 2.1Z" }
};

// Rapture deco: a proud city under the sea, its brass, its glass and its lamps
var deepbrass = {
    // the launcher: a lighthouse, a beam to each side; its roof solid
    prop_sealight: { d: "M8.8 20.5L10 10.5h4l1.2 10ZM8.5 10.5h7M10 10.5V7h4v3.5M9.4 15.5h5.2M7.5 8.5L4 7.5M16.5 8.5L20 7.5",
        fill: "M8.8 7L12 3l3.2 4Z" },
    // the tool: a diver's torch, ribbed; the lens solid
    prop_handtorch: { d: "M9 10.5h6v10H9ZM6.5 6.5h11L15 10.5H9ZM9 14h6M9 17h6",
        fill: "M6 3.5h12v3H6Z" },
    // the battery: a glass cell between two brass caps, filling; the upper cap solid
    prop_glasscell: { d: "M8 6.5h8v11H8ZM6.5 17.5h11v3h-11Z",
        fill: "M6.5 3.5h11v3h-11Z", level: "M8 6.5h8v11H8Z" },
    // the money: a brass token; the shell struck on it solid
    prop_shelltoken: { d: "M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0Z",
        fill: "M12 16.8L7 11.2Q7 8.8 9 8.8Q9.8 7.2 12 7.2Q14.2 7.2 15 8.8Q17 8.8 17 11.2Z" },
    // the counter: a round-topped radio, its grille in three bars; the two knobs solid
    prop_domeradio: { d: "M5.5 20.5V10.5a6.5 7 0 0 1 13 0V20.5ZM9 9v5M12 7.5V14M15 9v5",
        fill: "M10.8 17.4a1.4 1.4 0 1 1 -2.8 0a1.4 1.4 0 1 1 2.8 0ZM16 17.4a1.4 1.4 0 1 1 -2.8 0a1.4 1.4 0 1 1 2.8 0Z" },
    // the tray: a diving sphere on its cable; the round window solid
    prop_bathysphere: { d: "M19 13a7 7 0 1 1-14 0a7 7 0 1 1 14 0ZM12 6V2.5M9.5 6h5M8 19L6.5 21.5M16 19l1.5 2.5",
        fill: "M15.2 13a3.2 3.2 0 1 1 -6.4 0a3.2 3.2 0 1 1 6.4 0Z" }
};

// Kitchen on fire: a loud kitchen, everything in it in use
var galley = {
    // the launcher: a lidded pot with two ears; the knob solid
    prop_stockpot: { d: "M5 10.5h14V18a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 18ZM5 13.5H2.5M19 13.5h2.5M5 10.5C5.5 7.6 8 6.5 12 6.5s6.5 1.1 7 4",
        fill: "M10.5 3.5h3v3h-3Z" },
    // the tool: a broad kitchen cleaver; the handle solid
    prop_cleaver: { d: "M3.5 6H15.5V16H7Q3.5 16 3.5 12.5ZM6.2 8.7h2",
        fill: "M15.5 6.5h6v3.4h-6Z" },
    // the battery: a fire extinguisher with its hose, filling; the lever and the horn solid
    prop_extinguisher: { d: "M9.5 9h8v11.5h-8ZM13.5 9V5.5M12 5.2C7.5 4.6 5 7 5 11",
        fill: "M12 2.8h6.5v2.8H12ZM3.6 11h2.8l1.2 5H2.4Z", level: "M9.5 9h8v11.5h-8Z" },
    // the money: an onion, two skins showing; its shoot solid
    prop_onionbulb: { d: "M12 6C13 8.5 19.5 9.4 19.5 14.4C19.5 18.2 16 20.3 12 20.3S4.5 18.2 4.5 14.4C4.5 9.4 11 8.5 12 6ZM11.4 9C8.6 11.6 8.4 16.6 10.2 20.1M12.6 9C15.4 11.6 15.6 16.6 13.8 20.1",
        fill: "M10.6 2.5L12 4.2L13.4 2.5V6.6H10.6Z" },
    // the counter: an order slip, torn at the foot; the rail it hangs from solid
    prop_orderslip: { d: "M6.5 5.5h11V20l-1.8-1.6l-1.9 1.6l-1.8-1.6l-1.8 1.6l-1.9-1.6L6.5 20ZM9 9.5h6M9 12.5h6M9 15.5h3",
        fill: "M3.5 3h17v2.5h-17Z" },
    // the tray: a frying pan from above, its handle to the corner; the egg's yolk solid
    prop_fryingpan: { d: "M16.1 14.5a6.6 6.6 0 1 1 -13.2 0a6.6 6.6 0 1 1 13.2 0ZM14.4 9.6L20.5 3.5",
        fill: "M12 14.5a2.5 2.5 0 1 1 -5 0a2.5 2.5 0 1 1 5 0Z" }
};

// Roll the roast: whatever a ball picks up on its way
var scraps = {
    // the launcher: a ball and what lies on it; a box, a button and a toy house on top solid
    prop_stickyball: { d: "M19.3 13.5a7.3 7.3 0 1 1 -14.6 0a7.3 7.3 0 1 1 14.6 0ZM8.9 16.6L9.6 10.6",
        fill: "M12.6 9.6l3 .5l-.5 3l-3-.5ZM15.9 16.6a1.6 1.6 0 1 1 -3.2 0a1.6 1.6 0 1 1 3.2 0ZM10.4 6V3.4L13 1.4L15.6 3.4V6.6Z" },
    // the tool: a stub of a pencil; its rubber solid
    prop_pencilstub: { d: "M7 13.5L15 5.5L18.5 9L10.5 17ZM7 13.5L4.5 19.5L10.5 17",
        fill: "M16.1 4.4L17.6 2.9L21.1 6.4L19.6 7.9Z" },
    // the battery: a jar of sweets, filling; the lid solid
    prop_sweetjar: { d: "M6.5 7.5h11V18.5a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2Z",
        fill: "M6 4h12v3.5H6Z", level: "M6.5 7.5h11V18.5a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2Z" },
    // the money: a glass marble, a ribbon turning in it; its light solid
    prop_glassmarble: { d: "M20 12a8 8 0 1 1 -16 0a8 8 0 1 1 16 0ZM5 15.8C9 16.4 10.4 7.8 18.4 7.4M6.6 18C11.6 18.4 12.6 10.6 19.8 10.4",
        fill: "M10.8 8a1.4 1.4 0 1 1 -2.8 0a1.4 1.4 0 1 1 2.8 0Z" },
    // the counter: a small toy house with a chimney; its door solid
    prop_toyhouse: { d: "M5.5 11.5v9h13v-9M3.5 12.5L12 4.5l8.5 8M16 8.4V4.8h2v5.4",
        fill: "M10.2 14.5h3.6v6h-3.6Z" },
    // the tray: a chest with a round lid; the lock solid
    prop_toychest: { d: "M4 12h16v8.5H4ZM4 12a8 7 0 0 1 16 0",
        fill: "M10.4 10.8h3.2v4h-3.2Z" }
};

// Summit strawberry: what goes up a cold mountain
var icefall = {
    // the launcher: an ice axe; the head solid
    prop_iceaxe: { d: "M11.6 7L13.7 7.7L9.2 21L7.1 20.3Z",
        fill: "M4.5 9.2C7 5 11.5 3 19.5 4L19 6.6C13.6 6 9.6 6.8 4.5 9.2Z" },
    // the tool: a carabiner; the sleeve on its gate solid
    prop_carabiner: { d: "M10 3.5h4a4 4 0 0 1 4 4.6l-1.3 8.6a4.4 4.4 0 0 1-8.7-.7V5.5a2 2 0 0 1 2-2Z",
        fill: "M5.6 8h4.8v5.6H5.6Z" },
    // the battery: a steel flask, filling; the cap solid
    prop_snowflask: { d: "M8 9.5L9.8 7h4.4L16 9.5v11H8Z",
        fill: "M9.8 3h4.4v4H9.8Z", level: "M8 9.5L9.8 7h4.4L16 9.5v11H8Z" },
    // the money: a strawberry with its seeds; the leaves solid
    prop_wildberry: { d: "M5.5 10C5.5 8.2 8 7.5 12 7.5s6.5 .7 6.5 2.5C18.5 14.8 15 18.8 12 20.8C9 18.8 5.5 14.8 5.5 10ZM12 10.6v1.2M8.9 12.4v.8M15.1 12.4v.8M12 15.8v1.2",
        fill: "M5.4 4.6L10 5.4L12 2.6L14 5.4L18.6 4.6L15.6 8.6L12 7.4L8.4 8.6Z" },
    // the counter: a peak and the ridge behind it; the flag on it solid
    prop_peakflag: { d: "M2.8 20.5L10 9.5l3.6 5.4L16 12l5.2 8.5ZM10 9.5V3",
        fill: "M10 3l6.5 2.2L10 7.4Z" },
    // the tray: a tent, its poles crossed; the open flap solid
    prop_basecamp: { d: "M3 20L12.8 4.8M21 20L11.2 4.8M3 20h18",
        fill: "M12 11.6L16 20H8Z" }
};

// Fire lookout: a summer alone above the trees
var ranger = {
    // the launcher: a lookout cabin on its legs; the roof solid
    prop_watchcabin: { d: "M6 8.5h12V14H6ZM10 8.5V14M14 8.5V14M7.5 14L6 21M16.5 14L18 21M6.8 17.5h10.4",
        fill: "M3.5 8.5L12 3.2l8.5 5.3Z" },
    // the tool: a hand radio, its grille in three bars; the aerial solid
    prop_fieldradio: { d: "M7.5 8h9v12.5h-9ZM10 11h4M10 13.5h4M10 16h4",
        fill: "M8 2.5h2.2V8H8Z" },
    // the battery: a round canteen, a ring pressed into it, filling; the cap on its chain solid
    prop_fieldcanteen: { d: "M18.8 14a6.8 6.8 0 1 1 -13.6 0a6.8 6.8 0 1 1 13.6 0ZM15 14a3 3 0 1 1 -6 0a3 3 0 1 1 6 0ZM13.8 4.4C17 3.8 18.6 6 18 9",
        fill: "M9.8 2.8h4.4v4.6H9.8Z", level: "M18.8 14a6.8 6.8 0 1 1 -13.6 0a6.8 6.8 0 1 1 13.6 0Z" },
    // the money: a fir cone, its scales in two rows; the stalk solid
    prop_fircone: { d: "M12 5.5c4 1.6 5.6 5 4.9 8.6C16.2 17.4 14 19.6 12 20.8C10 19.6 7.8 17.4 7.1 14.1C6.4 10.5 8 7.1 12 5.5ZM7.4 10L12 13l4.6-3M7.3 14.6L12 17.6l4.7-3",
        fill: "M10.9 2.5h2.2v3.6h-2.2Z" },
    // the counter: a trail sign on its post, pointing on; the fir on it solid
    prop_trailpost: { d: "M4.5 4.5h12L20 8.2l-3.5 3.7h-12ZM11.5 11.9V21",
        fill: "M10 5.6l2.6 5H7.4Z" },
    // the tray: a rucksack with its front pocket; the rolled blanket on top solid
    prop_rucksack: { d: "M6.5 10a5.5 3.5 0 0 1 11 0v10.5h-11ZM9 14h6v3.8H9ZM6.5 13H4.5v5h2M17.5 13h2v5h-2",
        fill: "M6 3.5h12v3H6Z" }
};

// Gaslamp hunt: a town that keeps its doors shut
var nightwatch = {
    // the launcher: a street lamp on its post; the roof solid
    prop_streetlamp: { d: "M8.3 6h7.4L14.4 12.5H9.6ZM12 12.5v8M9 20.5h6M9.3 15.5h5.4",
        fill: "M7 6l5-3.5L17 6Z" },
    // the tool: a hand bell; its handle solid
    prop_handbell: { d: "M7.4 17.5C9 15 8 10 12 10s3 5 4.6 7.5ZM5.8 17.5h12.4M12 18v2.4",
        fill: "M10.5 2.8h3V10h-3Z" },
    // the battery: a phial of lamp oil, filling; the cork solid
    prop_lampoil: { d: "M10 8.5V6h4v2.5c3.2 1 5 3.4 5 6.2a5.8 5.8 0 0 1-5.8 5.8h-2.4A5.8 5.8 0 0 1 5 14.7C5 11.9 6.8 9.5 10 8.5Z",
        fill: "M9.8 2.8h4.4V6H9.8Z", level: "M10 8.5V6h4v2.5c3.2 1 5 3.4 5 6.2a5.8 5.8 0 0 1-5.8 5.8h-2.4A5.8 5.8 0 0 1 5 14.7C5 11.9 6.8 9.5 10 8.5Z" },
    // the money: a match, alight; the stick solid
    prop_litmatch: { d: "M14.6 2.8c4 4.6 3.4 8-.2 9.4C10.9 10.8 11 7.4 14.6 2.8Z",
        fill: "M12.9 12.2l2.4 1.2l-5.4 8l-2.2-1.4Z" },
    // the counter: an inn's sign hung from its bracket; the moon on it solid
    prop_innsign: { d: "M4.5 3v18M4.5 5h15.5M9 5v4M17 5v4M7.5 9h11v9.5h-11ZM4.5 9.5L8 5",
        fill: "M14.4 10.8A3.2 3.2 0 1 0 14.4 16.6A3.6 3.6 0 0 1 14.4 10.8Z" },
    // the tray: a doctor's bag, a cross on its side; the frame solid
    prop_doctorbag: { d: "M3 11h18l-1 9.5H4ZM9.2 8V6.6a2.8 2 0 0 1 5.6 0V8M12 13.6v4.4M9.8 15.8h4.4",
        fill: "M4.6 8h14.8v3H4.6Z" }
};

// Emergency meeting: a crew's things aboard: what calls them together, what the wires and the reactor need
var crewship = {
    // the launcher: the call button under its lifted glass; the button solid
    prop_callbutton: { d: "M4 16.5h16v4H4ZM5.5 16.5V13a6.5 6.5 0 0 1 13 0v3.5",
        fill: "M8 16.5V15a4 3.6 0 0 1 8 0v1.5Z" },
    // the tool: a wire cutter; its pivot solid
    prop_wirecutter: { d: "M12 3L8.6 8L12 12L15.4 8ZM12 3v5.4M10.8 12.8C7.2 14.6 6.2 17.4 6.4 21M13.2 12.8C16.8 14.6 17.8 17.4 17.6 21",
        fill: "M13.9 12a1.9 1.9 0 1 1-3.8 0a1.9 1.9 0 1 1 3.8 0Z" },
    // the battery: a fuel can, crossed ribs, filling; the cap solid
    prop_fuelcan: { d: "M5.5 9L9 5.5h9.5v15h-13ZM9 11l6 6.5M15 11l-6 6.5",
        fill: "M4.4 3.6h3.4v3H4.4Z", level: "M5.5 9L9 5.5h9.5v15h-13Z" },
    // the money: a vote on its slip; the tick solid
    prop_voteslip: { d: "M6 3.5h12v17H6ZM9 14.2h6M9 17.2h6",
        fill: "M8.2 8.6l1.4-1.4l1.7 1.7l3.5-3.5l1.4 1.4l-4.9 4.9Z" },
    // the counter: the round table they meet at; the button on it solid
    prop_meettable: { d: "M3 10.5h18L18.5 14h-13ZM12 14v6.5M8 20.5h8",
        fill: "M9.3 10.5V9.2a2.7 2.4 0 0 1 5.4 0v1.3Z" },
    // the tray: a floor vent, its slats; the lid lifted, solid
    prop_floorvent: { d: "M4 9h16v11.5H4ZM7 12.5h10M7 14.8h10M7 17h10",
        fill: "M4 6.4L19.4 3l.5 2.3L4.5 8.7Z" }
};

// Deep base: a diver's things on the sea floor, plain and round
var sealab = {
    // the launcher: a small round submarine, its glass bow, its mast, its screw astern; the port in its side solid
    prop_minisub: { d: "M8.5 8.5h6a5 5 0 0 1 0 10h-6a5 5 0 0 1 0-10ZM10.8 13.5a2 2 0 1 1-4 0a2 2 0 1 1 4 0ZM12.5 8.5V5h3.2M20.8 10.6v5.8",
        fill: "M13.2 12h3.6v3h-3.6Z" },
    // the tool: a hand flare, burning; the stick solid
    prop_handflare: { d: "M12 3c2.8 2.4 3.8 4.6 2.6 7H9.4C8.2 7.6 9.2 5.4 12 3ZM5.6 4.6L7 6M18.4 4.6L17 6M3.8 10h2M20.2 10h-2",
        fill: "M9.8 12h4.4v9H9.8Z" },
    // the battery: an air bottle with its valve, filling; the valve solid
    prop_airbottle: { d: "M7.5 11a4.5 4.5 0 0 1 9 0v7.5a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2ZM13.6 4.6h3.6",
        fill: "M10.4 3h3.2v3.6h-3.2Z", level: "M7.5 11a4.5 4.5 0 0 1 9 0v7.5a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2Z" },
    // the money: a crystal broken off the rock; the splinter beside it solid
    prop_seacrystal: { d: "M10.5 3l4 4.2v9.6l-4 3.7l-4-3.7V7.2ZM6.5 7.2l4 3l4-3M10.5 10.2v10.3",
        fill: "M16.8 12.4l3.2 2.4v4l-3.2 1.7Z" },
    // the counter: a float with a lamp, riding the swell; the lamp solid
    prop_floatbeacon: { d: "M5.5 13.5h13L16.4 18H7.6ZM9 13.5l1.4-6.5h3.2l1.4 6.5M3 20.6c2-1.2 4-1.2 6 0s4 1.2 6 0s4-1.2 6 0",
        fill: "M10.4 3h3.2v4h-3.2Z" },
    // the tray: a watertight case, two straps round it; the latch solid
    prop_seacase: { d: "M3.5 9h17v11.5h-17ZM9 9V5.5h6V9M7 9v11.5M17 9v11.5",
        fill: "M10.2 11.6h3.6v3.2h-3.6Z" }
};

// Frontier town: what hangs in a saddler's window and on a saloon wall
var frontier = {
    // the launcher: a wide hat, creased at the crown; the band solid
    prop_widehat: { d: "M8 14.6C8 9 8.4 5 10.2 4.5C11.2 4.3 11.3 5.5 12 5.5s.8-1.2 1.8-1C15.6 5 16 9 16 14.6M3 12.3C4.8 13.9 6.4 14.6 8 14.6h8C17.6 14.6 19.2 13.9 21 12.3C19.6 17.4 16.4 19 12 19S4.4 17.4 3 12.3Z",
        fill: "M8 11.4h8v3.2H8Z" },
    // the tool: a horseshoe; its nails solid
    prop_horseshoe: { d: "M6.4 20.5C4.4 16.4 3.8 12.6 4.6 9.6a7.6 7.6 0 0 1 14.8 0C20.2 12.6 19.6 16.4 17.6 20.5H14C15.6 16.4 15.8 13.4 15.2 11.2a3.3 3.3 0 0 0-6.4 0C8.2 13.4 8.4 16.4 10 20.5Z",
        fill: "M11.1 4.9h1.8v1.8h-1.8ZM5.9 10.4h1.7v1.7H5.9ZM16.4 10.4h1.7v1.7h-1.7Z" },
    // the battery: an oil lamp, its glass filling; the font solid
    prop_oillamp: { d: "M9.6 12.5C7.2 10 8.2 7.8 10 6.2V3.4h4v2.8c1.8 1.6 2.8 3.8 .4 6.3ZM12 17.4v3.1M7.4 20.5h9.2M16.4 14.4h3.2",
        fill: "M6.8 12.5h10.4L14.8 17.6H9.2Z", level: "M9.6 12.5C7.2 10 8.2 7.8 10 6.2V3.4h4v2.8c1.8 1.6 2.8 3.8 .4 6.3Z" },
    // the money: a poker chip; the marks on its rim solid
    prop_pokerchip: { d: "M20.5 12a8.5 8.5 0 1 1-17 0a8.5 8.5 0 1 1 17 0ZM15.4 12a3.4 3.4 0 1 1-6.8 0a3.4 3.4 0 1 1 6.8 0Z",
        fill: "M20.3 10.3L20.3 13.7L17.6 13.5L17.6 10.5ZM17.6 18.4L14.7 20.1L13.5 17.6L16.1 16.1ZM9.3 20.1L6.4 18.4L7.9 16.1L10.5 17.6ZM3.7 13.7L3.7 10.3L6.4 10.5L6.4 13.5ZM6.4 5.6L9.3 3.9L10.5 6.4L7.9 7.9ZM14.7 3.9L17.6 5.6L16.1 7.9L13.5 6.4Z" },
    // the counter: a saloon's swing doors, slatted; the beam over them solid
    prop_swingdoors: { d: "M3.8 5v15.5M20.2 5v15.5M3.8 9.4C7 9.4 9 8 11 8.6V18H3.8M20.2 9.4C17 9.4 15 8 13 8.6V18h7.2M6.4 12h2.4M6.4 15h2.4M15.2 12h2.4M15.2 15h2.4",
        fill: "M3 3h18v2.4H3Z" },
    // the tray: a pair of saddle bags; the yoke between them solid
    prop_saddlebags: { d: "M3.5 8h7.4v12.5H3.5ZM13.1 8h7.4v12.5h-7.4ZM3.5 11.6L7.2 15L10.9 11.6M13.1 11.6L16.8 15L20.5 11.6",
        fill: "M3.5 4.2h17V8h-17Z" }
};

// Cardboard box: a packing room, seen from under a box
var kraft = {
    // the launcher: a box upside down, somebody's peephole in it, solid
    prop_lurkbox: { d: "M4 8h16v12.5H4ZM4 8L7 4h10l3 4M12 4v4",
        fill: "M7.8 11.6h8.4v2.8H7.8Z" },
    // the tool: a tape gun, its roll and its grip; the hub solid
    prop_tapegun: { d: "M14.8 9a5.8 5.8 0 1 1-11.6 0a5.8 5.8 0 1 1 11.6 0ZM9 3.2h10.5v3.4M12.6 13.6l3.8 6.9h3.4L15 10",
        fill: "M11 9a2 2 0 1 1-4 0a2 2 0 1 1 4 0Z" },
    // the battery: a field ration in its tin, filling; the ring to pull solid
    prop_rationtin: { d: "M6 7h12v12a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19ZM6 10.6h12M6 16.9h12",
        fill: "M9.4 3.6h5.2V7H9.4Z", level: "M6 7h12v12a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19Z" },
    // the money: a parcel label; its code solid
    prop_parcellabel: { d: "M3.5 5h17v14h-17ZM6.5 8.3h6M6.5 10.8h4",
        fill: "M6.5 13.4h1.6v3H6.5ZM9.2 13.4h1.2v3H9.2ZM11.6 13.4h2.2v3h-2.2ZM15 13.4h2.4v3H15Z" },
    // the counter: a sack truck with one box on; the wheel solid
    prop_sacktruck: { d: "M4.5 3.5h2.8L8 16M10.4 18.4H20.5M10.4 7h9v8.6h-9ZM14.9 7v3",
        fill: "M10.4 18.4a2.2 2.2 0 1 1-4.4 0a2.2 2.2 0 1 1 4.4 0Z" },
    // the tray: a box standing open, its flaps out; the label solid
    prop_openflaps: { d: "M5 10h14v10.5H5ZM5 10L3 6.4l6.4-1L12 10M19 10l2-3.6l-6.4-1L12 10",
        fill: "M7.4 14h4.4v3.4H7.4Z" }
};

// Sunset city: a hotel strip by the sea at dusk
var boulevard = {
    // the launcher: a palm on the shore; the sun going down behind it solid
    prop_palmdusk: { d: "M13.4 20.5C13 16 13.2 12.6 14 9.5M14 9.5C11.6 7 8.8 7.2 6.8 9.8M14 9.5C12.2 5.4 10 4 7.6 4.6M14 9.5C14.4 5.8 16.2 4 18.6 4.4M14 9.5C16.8 7.6 19.4 8.4 20.8 11.2M3.5 20.5h17",
        fill: "M4 19.6a3.7 3.7 0 0 1 7.4 0Z" },
    // the tool: a car phone, chunky, its display and keys; the aerial solid
    prop_brickphone: { d: "M8 8.2h9v12.3H8ZM10.4 10.8h4.2v2.6h-4.2ZM10.4 16h4.2M10.4 18.2h4.2",
        fill: "M8.2 2.8h2.2v5.4H8.2Z" },
    // the battery: a long drink with a straw, filling; the slice on its rim solid
    prop_sundowner: { d: "M7 8h10l-1.6 7a2 2 0 0 1-2 1.6h-2.8a2 2 0 0 1-2-1.6ZM12 16.6v3.9M8.5 20.5h7M13.8 8L16 3",
        fill: "M9.4 6.2a2.4 2.4 0 1 1-4.8 0a2.4 2.4 0 1 1 4.8 0Z", level: "M7 8h10l-1.6 7a2 2 0 0 1-2 1.6h-2.8a2 2 0 0 1-2-1.6Z" },
    // the money: a tape somebody made; its reels solid
    prop_mixtape: { d: "M3.5 6h17v12.5h-17ZM6.4 9h11.2v4.6H6.4ZM8 18.5l1-2.4h6l1 2.4",
        fill: "M10.4 11.3a1.2 1.2 0 1 1-2.4 0a1.2 1.2 0 1 1 2.4 0ZM16 11.3a1.2 1.2 0 1 1-2.4 0a1.2 1.2 0 1 1 2.4 0Z" },
    // the counter: a motel's sign on two posts; the arrow in solid
    prop_motelsign: { d: "M4.5 3.5h15v7.5h-15ZM8 11v9.5M16 11v9.5M8 13.6h8v3.2H8",
        fill: "M7.4 6.3h5V4.9l4 2.4l-4 2.4V8.3h-5Z" },
    // the tray: an open car, its windscreen raked; the seat solid
    prop_opentop: { d: "M4.4 16.5H3V13l5.4-1.5h9.4A3.2 3.2 0 0 1 21 14.7v1.8h-1.5M9.5 16.5h5M8.4 11.5l2.4-4M9.4 16.8a2.4 2.4 0 1 1-4.8 0a2.4 2.4 0 1 1 4.8 0ZM19.4 16.8a2.4 2.4 0 1 1-4.8 0a2.4 2.4 0 1 1 4.8 0Z",
        fill: "M14.2 8h2.4v3.5h-2.4Z" }
};

// Invaders: an old arcade's things, every edge square
var coinop = {
    // the launcher: my own critter in blocks, one eye, three legs; the eye solid
    prop_blockcritter: { d: "M9 3.4h6v2.2h2.6v2.6H20v4.8h-2.4v2.6H6.4V13H4V8.2h2.4V5.6H9ZM7.6 15.6v4.6M12 15.6v5M16.4 15.6v4.6",
        fill: "M9.8 8.2h4.4v4H9.8Z" },
    // the tool: a stick on its box; the ball and the button solid
    prop_ballstick: { d: "M4 15h16v5.5H4ZM10 15V8.6",
        fill: "M12.7 5.8a2.7 2.7 0 1 1-5.4 0a2.7 2.7 0 1 1 5.4 0ZM14.4 12.4h3.4V15h-3.4Z" },
    // the battery: a cell in three blocks, filling; its pole solid
    prop_blockcell: { d: "M5.5 6.5h13v14h-13ZM5.5 11.2h13M5.5 15.8h13",
        fill: "M9 3.4h6v3.1H9Z", level: "M5.5 6.5h13v14h-13Z" },
    // the money: a token, its edge in steps; the slot through it solid
    prop_arcadetoken: { d: "M8.6 3.5h6.8V6H18v2.6h2.5v6.8H18V18h-2.6v2.5H8.6V18H6v-2.6H3.5V8.6H6V6h2.6Z",
        fill: "M10.2 8.4h3.6v7.2h-3.6Z" },
    // the counter: a machine to stand at, its screen and its shelf; the buttons solid
    prop_arcadebox: { d: "M6 3.5h12v17H6ZM6 6.8h12M8.4 9h7.2v4.4H8.4ZM6 15.6h12",
        fill: "M8.4 17.2h2v1.8h-2ZM11.6 17.2h1.6v1.8h-1.6ZM14.2 17.2h1.6v1.8h-1.6Z" },
    // the tray: the coin door, a slot above, the cup below; the coin in it solid
    prop_coindoor: { d: "M5 3.5h14v17H5ZM12 6v3.4M8 12.4h8v5.2H8Z",
        fill: "M9.4 17.6a2.6 2.6 0 0 1 5.2 0Z" }
};

// Overgrown city: what a traveller carries, what the green took back
var thicket = {
    // the launcher: a moth, its wings open; the body solid
    prop_leafmoth: { d: "M12 9.4C9.6 4.6 4.4 4.2 3.4 7C2.8 10.6 6.6 13.2 11 13C7.6 13.8 6 16.8 7.6 18.8C9.4 20.4 11.6 17.8 12 15M12 9.4C14.4 4.6 19.6 4.2 20.6 7C21.2 10.6 17.4 13.2 13 13C16.4 13.8 18 16.8 16.4 18.8C14.6 20.4 12.4 17.8 12 15M11.4 7.4L9.8 3.6M12.6 7.4L14.2 3.6",
        fill: "M12 7.4Q13.5 7.8 13.3 11.4Q13.1 15 12 16.8Q10.9 15 10.7 11.4Q10.5 7.8 12 7.4Z" },
    // the tool: a torch with its head turned aside, its light; the switch solid
    prop_angletorch: { d: "M6 20.5V7a3 3 0 0 1 3-3h6.4v7H11v9.5ZM18.4 5l2-1M18.6 7.5h2.4M18.4 10l2 1",
        fill: "M7.4 12.6h2.2v3.6H7.4Z" },
    // the battery: a rain barrel, filling; a leaf on it solid
    prop_rainbarrel: { d: "M6.4 6.5h11.2c1.8 4.6 1.8 9.4 0 14H6.4c-1.8-4.6-1.8-9.4 0-14ZM5.4 10.6h13.2M5.4 16.4h13.2",
        fill: "M11.4 6.5C11 3.8 13.6 2.2 17.4 2.8C17.2 5.6 14.6 7 11.4 6.5Z", level: "M6.4 6.5h11.2c1.8 4.6 1.8 9.4 0 14H6.4c-1.8-4.6-1.8-9.4 0-14Z" },
    // the money: a bottle cap; the dent in it solid
    prop_crowncap: { d: "M20.6 12 Q21.85 14.64 19.45 16.3 Q19.21 19.21 16.3 19.45 Q14.64 21.85 12 20.6 Q9.36 21.85 7.7 19.45 Q4.79 19.21 4.55 16.3 Q2.15 14.64 3.4 12 Q2.15 9.36 4.55 7.7 Q4.79 4.79 7.7 4.55 Q9.36 2.15 12 3.4 Q14.64 2.15 16.3 4.55 Q19.21 4.79 19.45 7.7 Q21.85 9.36 20.6 12ZM17.4 12a5.4 5.4 0 1 1-10.8 0a5.4 5.4 0 1 1 10.8 0Z",
        fill: "M9.6 13.6Q10 10.2 14.4 9.8Q14.2 13.8 9.6 13.6Z" },
    // the counter: a shop shutter half up, slats; the ivy over its corner solid
    prop_ivyshutter: { d: "M3.5 4h17v3.2h-17ZM5.5 7.2v13.3M18.5 7.2v13.3M5.5 10.2h13M5.5 13.2h13M5.5 16.2h13",
        fill: "M13.4 3.2h7.6v7.4Q19 10.8 18.6 8.8Q16.4 9.4 16.4 7Q13.6 6.8 13.4 3.2Z" },
    // the tray: a pack with a bedroll on top; the buckle solid
    prop_trailpack: { d: "M6.5 9h11v9.5a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2ZM6.5 13h11M5.4 4h13.2v4.8H5.4ZM8.6 4v4.8M15.4 4v4.8",
        fill: "M10.4 11.6h3.2v3.6h-3.2Z" }
};

// Puzzle top hat: things on a riddle-solver's table
var riddler = {
    // the launcher: a tall hat on its brim; the band solid
    prop_silkhat: { d: "M7 4h10l-.8 12M7.8 16L7 4M3 15.6C5.6 14.8 6.4 16 12 16s6.4-1.2 9-.4C19.6 19 16 20 12 20s-7.6-1-9-4.4Z",
        fill: "M7.5 11.2h9l-.4 4.4Q12 16.4 7.9 15.6Z" },
    // the tool: a reading glass; its handle solid
    prop_readglass: { d: "M16.4 9.6a6.4 6.4 0 1 1-12.8 0a6.4 6.4 0 1 1 12.8 0ZM6.6 9.2A3.6 3.6 0 0 1 9.4 6.2",
        fill: "M14 15.4L15.8 13.6L21 18.8L19 20.8Z" },
    // the battery: a square ink bottle, filling; the stopper solid
    prop_inkvial: { d: "M5 11h14v9.5H5ZM5 11l4-3h6l4 3",
        fill: "M9 3.6h6V8H9Z", level: "M5 11h14v9.5H5Z" },
    // the money: a coin; a piece of a jigsaw on it solid
    prop_riddlecoin: { d: "M20.6 12a8.6 8.6 0 1 1-17.2 0a8.6 8.6 0 1 1 17.2 0Z",
        fill: "M8.4 9.4h2.4a1.7 1.7 0 1 1 2.4 0h2.4v2.2a1.7 1.7 0 1 1 0 2.4v2.2H8.4Z" },
    // the counter: a trunk stood on end, its bands; the lock solid
    prop_standtrunk: { d: "M6 4h12v16.5H6ZM9 4v16.5M15 4v16.5M10 4V2.6h4V4",
        fill: "M10.6 10.6h2.8v3.8h-2.8Z" },
    // the tray: an open box; one piece coming out of it solid
    prop_puzzlebox: { d: "M3.5 12.5h17v8h-17ZM3.5 12.5L5.6 9.6M20.5 12.5l-2.1-2.9M3.5 15.4h17",
        fill: "M8.2 4.6h2.6a1.6 1.6 0 1 1 2.4 0h2.6v6.6H13.2a1.6 1.6 0 1 0-2.4 0H8.2Z" }
};

// Pampas wind: a rider's rest by the grass
var reedwind = {
    // the launcher: a round red sun; one leaf before it solid
    prop_maplesun: { d: "M4.4 15.6A8.6 8.6 0 1 1 19.6 15.6M12 17.4V21",
        fill: "M12.0 15.2L13.6 14.7L15.1 14.9L17.6 14.3L16.2 12.2L15.9 11.7L16.9 10.9L18.1 8.1L15.0 8.0L13.8 8.7L13.9 6.8L12.0 4.0L10.1 6.8L10.2 8.7L9.0 8.0L5.9 8.1L7.1 10.9L8.1 11.7L7.8 12.2L6.4 14.3L8.9 14.9L10.4 14.7Z" },
    // the tool: a glass bell in the wind; its paper strip solid
    prop_glasschime: { d: "M9.6 13.6A5.9 5.9 0 1 1 14.4 13.6M12 1v1.2M10.8 10.4h2.4M12 10.4v6",
        fill: "M9.4 16.4h5.2v6L12 21L9.4 22.4Z" },
    // the battery: a gourd to drink from, filling; the stopper solid
    prop_ricegourd: { d: "M12 5.6a3.4 3.4 0 0 1 2.4 5.8C17.6 12.4 19 14.2 19 16c0 3-3 4.6-7 4.6S5 19 5 16c0-1.8 1.4-3.6 4.6-4.6A3.4 3.4 0 0 1 12 5.6ZM9.2 11.6Q12 12.8 14.8 11.6",
        fill: "M10.6 2.4h2.8v3.2h-2.8Z", level: "M12 5.6a3.4 3.4 0 0 1 2.4 5.8C17.6 12.4 19 14.2 19 16c0 3-3 4.6-7 4.6S5 19 5 16c0-1.8 1.4-3.6 4.6-4.6A3.4 3.4 0 0 1 12 5.6Z" },
    // the money: an old coin on its cord; the hole solid
    prop_holecoin: { d: "M19.6 13a7.6 7.6 0 1 1-15.2 0a7.6 7.6 0 1 1 15.2 0ZM12 9.8V2.6M7.4 13h.1M16.5 13h.1M12 17.6v.1",
        fill: "M9.8 10.8h4.4v4.4H9.8Z" },
    // the counter: a stone lantern by the path; its light solid
    prop_stonelamp: { d: "M12 2.6v2M4 9.4Q9 8.4 12 4.6Q15 8.4 20 9.4ZM8 9.4v5h8v-5M6.6 14.4h10.8M10.4 14.4v3.6M13.6 14.4v3.6M7 20.5h10L15.6 18H8.4Z",
        fill: "M10.4 10.8h3.2v2.4h-3.2Z" },
    // the tray: a box with a drawer line under a deep lid; the knot solid
    prop_lacquerbox: { d: "M4.5 9.5h15v9.5h-15ZM3.5 5h17v4.5h-17ZM6.4 19v1.8M17.6 19v1.8M4.5 16.6h15",
        fill: "M10.4 9.5h3.2v2.7l1.2 3.4h-1.8L12 13.4l-1 2.2H9.2l1.2-3.4Z" }
};

// Tavern at sea: what is lashed down aboard
var deckhand = {
    // the launcher: a small ship; its one full sail solid
    prop_onesail: { d: "M3.6 15.4h16.8L18 20.5H6ZM12 15.4V2.8",
        fill: "M5.8 4.6Q12 6.4 18.2 4.6Q20 9 18.2 13.4Q12 11.4 5.8 13.4Q8 9 5.8 4.6Z" },
    // the tool: a spyglass pulled out; the ring at its eye solid
    prop_brasstube: { d: "M2.01 13.23L8.54 9.76L11.92 16.12L5.39 19.59ZM9.01 10.64L14.31 7.83L16.75 12.42L11.45 15.23Z",
        fill: "M14.78 8.71L19.73 6.08L21.23 8.91L16.28 11.53Z" },
    // the battery: a bottle, filling; the cork solid
    prop_notebottle: { d: "M10 6.6h4v3.2c2.8 1 3.8 2.6 3.8 4.6v6.1H6.2v-6.1c0-2 1-3.6 3.8-4.6ZM9.6 16.4l4.8-1.6",
        fill: "M10 2.8h4v3.8h-4Z", level: "M10 6.6h4v3.2c2.8 1 3.8 2.6 3.8 4.6v6.1H6.2v-6.1c0-2 1-3.6 3.8-4.6Z" },
    // the money: a coin struck by hand; the compass star on it solid
    prop_doubloon: { d: "M20.62 13.75L17.54 18.04L13.01 20.84L7.92 19.23L4.09 15.61L3.28 10.23L6.46 5.96L11 3.26L16.08 4.77L19.91 8.39Z",
        fill: "M12 6.4L13.7 10.3L17.6 12L13.7 13.7L12 17.6L10.3 13.7L6.4 12L10.3 10.3Z" },
    // the counter: a board on two chains; the tankard on it solid
    prop_tavernboard: { d: "M3 3.6h18M7 3.6v4M17 3.6v4M4.5 7.6h15v12.4h-15Z",
        fill: "M8 10.4h6v7H8ZM14 11.4h2.6v4.6H14v-1.4h1.2v-1.8H14Z" },
    // the tray: a chest with its lid up; the coins in it solid
    prop_seachest: { d: "M3.5 12.5h17v8h-17ZM3.5 12.5L5.4 5h13.2l1.9 7.5M7.4 12.5v8M16.6 12.5v8",
        fill: "M6.4 12.5Q7.4 9.4 9.4 10.4Q11 7.4 13 9.6Q15.4 8 17.6 12.5Z" }
};

// Leap of faith: what stands about on the roofs and below them
var rooftop = {
    // the launcher: a cart tipped on its shaft, two wheels; the hay heaped on it solid
    prop_haycart: { d: "M4 13.2H20.4M6 13.2V15.6H10.6M18 13.2V14.4M5 13.4L1.8 20.4M18.3 17A3.7 3.7 0 1 1 10.9 17A3.7 3.7 0 1 1 18.3 17ZM14.6 13.3v7.4M10.9 17h7.4",
        fill: "M2.8 12.4L5 9.8L3.8 8.2L6.8 7.8L7 5.2L9.4 6.2L10.6 3.2L12.6 5.2L15 3.4L15.6 6.2L18.6 5.6L18.2 8.4L21.2 9.2L19.8 10.6L21.8 12.4Z" },
    // the tool: a feather, its edge split twice; the quill solid
    prop_eagleplume: { d: "M5.6 16.6Q4 10 9 6.4Q13.6 3 20.4 3Q20.4 8.8 17.6 12L14 12.4L15.8 14Q12 18 7.4 17.6M8.8 14.6Q12 9.8 16.6 6.6",
        fill: "M7.8 14.6L9.4 16.2L4.4 21.4L2.8 21.2L3 19.6Z" },
    // the battery: a round wine flask in woven straw, filling; its cork solid
    prop_strawflask: { d: "M10.4 6.2v3.4C7 10.6 5.4 13 5.4 15.4c0 3.2 2.8 5.2 6.6 5.2s6.6-2 6.6-5.2c0-2.4-1.6-4.8-5-5.8V6.2ZM5.4 15.4h13.2M8.6 15.4l1.6 4.8M15.4 15.4l-1.6 4.8",
        fill: "M10 2.4h4v3.8h-4Z", level: "M10.4 6.2v3.4C7 10.6 5.4 13 5.4 15.4c0 3.2 2.8 5.2 6.6 5.2s6.6-2 6.6-5.2c0-2.4-1.6-4.8-5-5.8V6.2Z" },
    // the money: a coin; a watch tower struck on it solid
    prop_towercoin: { d: "M20.8 12A8.8 8.8 0 1 1 3.2 12A8.8 8.8 0 1 1 20.8 12Z",
        fill: "M8 7.4h1.8v1.4h1.3V7.4h1.8v1.4h1.3V7.4H16v3.4h-1.2v6H9.2v-6H8Z" },
    // the counter: a tower open at the top, a tiled roof; its bell solid
    prop_belltower: { d: "M4.6 9.4L12 3.4l7.4 6ZM6.6 9.4v11.1h10.8V9.4M4.8 20.5h14.4M12 3.4V1.6M12 9.4v2",
        fill: "M12 11Q14.4 11.2 14.6 14.4L15.8 16.4H8.2L9.4 14.4Q9.6 11.2 12 11Z" },
    // the tray: half-round roof tiles laid by; the one on top solid
    prop_tilestack: { d: "M3 20.5v-2.4a4.4 4.4 0 0 1 8.8 0v2.4H9.2v-2.2a1.8 1.8 0 0 0-3.6 0v2.2ZM12.2 20.5v-2.4a4.4 4.4 0 0 1 8.8 0v2.4h-2.6v-2.2a1.8 1.8 0 0 0-3.6 0v2.2Z",
        fill: "M7 12.2V9.6a5 5 0 0 1 10 0v2.6h-3V9.8a2 2 0 0 0-4 0v2.4Z" }
};

// Crystal menu: what a party of four carries
var crystalcave = {
    // the launcher: one tall crystal with its facets; the small one beside it solid
    prop_crystalspire: { d: "M10 2.4L14.6 7v9.4L10 21.4L5.4 16.4V7ZM5.4 7L10 9.4L14.6 7M10 9.4v12",
        fill: "M18.4 10.4L21 13v5l-2.6 3L16.4 18.8V12.6Z" },
    // the tool: a broad sword; its hilt solid
    prop_partyblade: { d: "M8.89 12.28L17.1 4.08L20.21 3.79L19.92 6.9L11.72 15.11ZM11.6 12.4L18.4 5.6",
        fill: "M6.1 19.8A1.9 1.9 0 1 1 2.3 19.8A1.9 1.9 0 1 1 6.1 19.8ZM3.94 18.64L7.48 15.11L8.89 16.52L5.36 20.06ZM4.23 12.14L6.35 10.86L13.14 17.65L11.86 19.77Z" },
    // the battery: a six-sided bottle, filling; the stopper solid
    prop_etherflask: { d: "M9.6 6.4h4.8v2.8l4.2 3.6v5l-3.4 2.9H8.8L5.4 17.8v-5l4.2-3.6ZM5.4 12.8h13.2",
        fill: "M9 2.4h6l-.8 4H9.8Z", level: "M9.6 6.4h4.8v2.8l4.2 3.6v5l-3.4 2.9H8.8L5.4 17.8v-5l4.2-3.6Z" },
    // the money: an eight-sided coin; the cut stone in it solid
    prop_facetcoin: { d: "M8.4 3.4h7.2l5 5v7.2l-5 5H8.4l-5-5V8.4Z",
        fill: "M12 7l3.4 4L12 17l-3.4-6Z" },
    // the counter: a stone foot with steps; the crystal floating over it solid
    prop_restcrystal: { d: "M4 20.5h16M5.6 20.5v-2.6h12.8v2.6M8 17.9v-2.4h8v2.4M4.6 6.4l1.8 1M19.4 6.4l-1.8 1M4.4 11.4h2M19.6 11.4h-2",
        fill: "M12 1.8L15.8 7.6L12 13.6L8.2 7.6Z" },
    // the tray: a chest with a round lid, shut; the stone in its lock solid
    prop_gemchest: { d: "M3.6 11.4C3.6 7.4 5.4 5 8 5h8c2.6 0 4.4 2.4 4.4 6.4v8.4H3.6ZM3.6 11.4h5.6M14.8 11.4h5.6M7.2 5.2v14.6M16.8 5.2v14.6",
        fill: "M12 8.4L15 11.6L12 15.6L9 11.6Z" }
};

// Hunt camp: what lies ready round the fire
var huntgear = {
    // the launcher: meat turning on a spit between two forks; the meat solid
    prop_roastspit: { d: "M4 6.4l1.6 2.2L7 6.4M5.6 8.6v11.9M17 6.4l1.4 2.2L20 6.4M18.4 8.6v11.9M2 8.6h4.6M17.4 8.6H22M9.4 20.5q-.6-2.6 1.6-4.4q.4 1.8 1.4 2q.4-1.6 1.6-2q1.6 2 .8 4.4",
        fill: "M7.2 8.6Q7.4 5 10.6 4.4Q15.4 4 16.6 7.4Q17.4 11 13.8 12.6Q8.4 13.4 7.2 8.6Z" },
    // the tool: a broad skinning knife; its wrapped grip and guard solid
    prop_fieldknife: { d: "M7.99 11.82L14.98 5.53L16.61 1.36L18.84 4.74L18.47 9.11L15.01 13.03L11.21 15.38ZM3.4 21.6Q1.6 21.4 1.8 19.4",
        fill: "M5.27 12.38L6.91 10.91L11.99 16.56L10.36 18.03ZM2.14 18.17L4.07 16.43L6.21 18.8L4.28 20.54ZM4.52 16.02L6.3 14.42L8.44 16.8L6.66 18.4Z" },
    // the battery: a water skin with a seam, filling; its stopper solid
    prop_waterskin: { d: "M13.6 5.8L17.4 8Q21 13 17.6 18Q13.6 22 8.4 19.6Q3.6 16.4 5.4 11.4Q8 7.4 13.6 5.8ZM7.6 17Q12.6 15.6 15.6 9.6",
        fill: "M14.2 2.2L18.6 4.6L17 7.8L12.8 5.4Z", level: "M13.6 5.8L17.4 8Q21 13 17.6 18Q13.6 22 8.4 19.6Q3.6 16.4 5.4 11.4Q8 7.4 13.6 5.8Z" },
    // the money: a fang on a cord; its bound root solid
    prop_fangcord: { d: "M8.6 10Q8 17 13.8 21.4Q17 16 15.4 10M4 2.6Q6 6.6 11 7M20 2.6Q18 6.6 13 7",
        fill: "M8 6.4h8v4.2H8Z" },
    // the counter: a board on two posts with a roof; the notes on it solid
    prop_huntboard: { d: "M3 7L12 3l9 4M5 6.2v14.3M19 6.2v14.3M5 8.4h14v8H5Z",
        fill: "M7 10.2h3.6v4.4H7ZM12 10.2h5v2h-5ZM12 13h3.4v1.8H12Z" },
    // the tray: a low camp box with a lid ajar; the strap solid
    prop_supplybox: { d: "M3.4 11.6h17.2v8.9H3.4ZM2.6 11.4L20.4 7l.6-2.4L3 9ZM6.6 20.5v-8.9M17.4 20.5v-8.9",
        fill: "M10.4 11.6h3.2v5.8L12 18.8l-1.6-1.4Z" }
};

// Crowbar: what still works down there
var labgrime = {
    // the launcher: a crowbar, its two ends flattened, solid; dust where it struck
    prop_prybar: { d: "M19.8 11.6l1.6 1M17 13l.6 1.8M3.2 14.6l1.4 1",
        fill: "M4.49 23.9L4.79 23.75L5.31 23.49L5.78 22.71L6.48 22.14L7.03 21.55L7.47 20.98L8.02 20.22L8.92 19L10.44 16.95L12.39 14.29L14.35 11.64L15.86 9.59L16.77 8.35L17.28 7.63L17.57 7.25L17.91 6.89L18.38 6.48L18.78 6.18L19.04 6.03L19.07 6.01L19.09 6.03L19.3 6.12L19.51 6.27L19.57 6.32L19.59 6.4L19.63 6.73L19.62 7.21L19.58 7.6L19.49 7.91L19 8.18L18.75 8.62L18.56 8.99L22.12 10.88L22.3 10.54L22.6 9.99L22.64 9.09L22.88 8.24L22.97 7.4L22.98 6.53L22.85 5.58L22.45 4.59L21.76 3.78L20.95 3.2L20.01 2.8L18.91 2.66L17.85 2.89L16.99 3.34L16.26 3.87L15.59 4.47L15.03 5.04L14.57 5.64L14.04 6.39L13.16 7.6L11.64 9.64L9.69 12.3L7.73 14.95L6.22 17L5.31 18.24L4.78 18.97L4.47 19.37L4.18 19.69L3.83 19.98L3.28 19.81L2.91 19.99L2.58 20.16Z" },
    // the tool: a hand wheel on a pipe; the hub and the flanges solid
    prop_wheelvalve: { d: "M18.6 8.8A6.6 6.6 0 1 1 5.4 8.8A6.6 6.6 0 1 1 18.6 8.8ZM12 2.2v4.4M12 11v4.4M5.4 8.8h4.4M14.2 8.8h4.4M12 15.4v2.4M2.6 17.8h18.8M2.6 21h18.8",
        fill: "M14.6 8.8A2.6 2.6 0 1 1 9.4 8.8A2.6 2.6 0 1 1 14.6 8.8ZM2 16.6h3v5.6H2ZM19 16.6h3v5.6h-3Z" },
    // the battery: a cell with a carrying bail, filling; its contacts solid
    prop_wallcharger: { d: "M6 8h12v12.5H6ZM8 8V4.4h8V8M6 12.2h12M6 16.4h12",
        fill: "M8.6 5.8h2v2.2h-2ZM13.4 5.8h2v2.2h-2Z", level: "M6 8h12v12.5H6Z" },
    // the money: a pass on a clip; its stripe and its picture place solid
    prop_clippass: { d: "M5 7.4h14v13H5ZM10 7.4V3.4h4v4",
        fill: "M7.4 10h4.2v5H7.4ZM5 17h14v1.8H5ZM13.4 10.4h3.4v1.4h-3.4ZM13.4 13h2.4v1.4h-2.4Z" },
    // the counter: a machine with its shelves; the slot at the bottom solid
    prop_snackmachine: { d: "M5 3h14v17.5H5ZM7.4 5.6h6.6v9H7.4ZM7.4 8.6h6.6M7.4 11.6h6.6M16.4 6v.1M16.4 8.6v.1M16.4 11.2v.1",
        fill: "M7.4 16.6h7.6v2H7.4Z" },
    // the tray: a slatted crate, its lid prised up at one side; the cross board solid
    prop_slatcrate: { d: "M4 9h16v11.5H4ZM4 13h3M4 16.8h2M20 12.6h-2M20 16.6h-3M3.4 7.4L20.4 3.6",
        fill: "M4.8 9h3.4L19.2 18v2.5h-3.4L4.8 11.4Z" }
};

// Hungry ship: what a very small guest finds in a very big kitchen
var galleydark = {
    // the launcher: a small raincoat with its hood up, two feet under it; the dark in the hood solid
    prop_yellowcoat: { d: "M7 2.4Q11.4 1.6 14.4 3Q18 5 17.6 9Q17.4 10.6 16.6 11.6L19.6 17.8H4.6L8 11.6Q6.2 9 7.4 5.6Q8 3.8 7 2.4ZM12.6 13.8v4M15 15v.1",
        fill: "M12.9 5.2Q15.9 5.4 16 8.4Q15.8 11.6 12.9 11.6Q10 11.6 9.8 8.4Q10 5.4 12.9 5.2ZM7.8 18.6H11V21.8H7.8ZM13 18.6H16.2V21.8H13Z" },
    // the tool: a pocket lighter, its lid open; the flame solid
    prop_flintlighter: { d: "M7 11.4h8.4v9.1H7ZM15.4 11.4l4.6-3.2l-2-3.4l-3.4 2.4M9 11.4V9.6h4.4v1.8",
        fill: "M11 1.8Q14.4 5 13 7.6Q12.4 8.8 11.2 8.8Q9.6 8.8 9 7.4Q8.6 5 11 1.8Z" },
    // the battery: a huge pot, filling; the ladle in it solid
    prop_giantpot: { d: "M4.6 9h14.8v9.4a2.1 2.1 0 0 1-2.1 2.1H6.7a2.1 2.1 0 0 1-2.1-2.1ZM4.6 12H2.6v3h2M19.4 12h2v3h-2",
        fill: "M13.4 9L16.6 2.4L18.4 3.2L15.6 9Z", level: "M4.6 9h14.8v9.4a2.1 2.1 0 0 1-2.1 2.1H6.7a2.1 2.1 0 0 1-2.1-2.1Z" },
    // the money: a long key, its bow round; the bit solid
    prop_cabinkey: { d: "M12.6 8A4.6 4.6 0 1 1 3.4 8A4.6 4.6 0 1 1 12.6 8ZM9.6 8A1.6 1.6 0 1 1 6.4 8A1.6 1.6 0 1 1 9.6 8ZM11.2 11.2L20 20",
        fill: "M16.4 15l1.6 1.6l2-2l1.6 1.6l-2 2L21 19.6L19.6 21L14.8 16.4Z" },
    // the counter: a chair far too tall, rungs up its legs; its seat solid
    prop_highchair: { d: "M8 10V2.6h1.4M8 5.4h7.4M15.4 10V2.6H14M7.4 12L5 21M16.4 12L19 21M6.6 15.4h10.8M5.8 18.4h12.4",
        fill: "M6 9.6h12v2.6H6Z" },
    // the tray: an old suitcase, a rope tied round it; its bow solid
    prop_ropedcase: { d: "M3 8h18v12H3ZM9 8V4.8h6V8M12 8v3.4M12 16v4M3 13.8h4.4M16.6 13.8H21",
        fill: "M12 13.4Q9.6 10 7.4 11.4Q6.2 13.8 7.4 15.8Q9.6 17 12 14.2Q14.4 17 16.6 15.8Q17.8 13.8 16.6 11.4Q14.4 10 12 13.4Z" }
};

// Street dojo: what stands round the mat
var sparring = {
    // the launcher: a training post on its foot, three arms and a leg; the arms solid
    prop_armpost: { d: "M10 3h4v17.5h-4ZM6.4 20.5h11.2",
        fill: "M4.4 6.4H10v2.2H4.4ZM14 6.4h5.6v2.2H14ZM14 11h6v2.2h-6ZM5 14.4h5v2.2H5Z" },
    // the tool: a sparring glove, its thumb folded over; the cuff solid
    prop_sparglove: { d: "M7.4 15.4L6 8.4Q6 3 11.6 3Q18.6 3 18.6 9Q18.6 12.6 16.6 15.4ZM6.6 11.4Q10.4 12.4 12.6 9.4Q13 7.4 10.8 7.2",
        fill: "M7 17H17V20.8H7Z" },
    // the battery: a wooden pail with two hoops, filling; the ladle across it solid
    prop_dipperpail: { d: "M5 9h14l-1.6 11.5H6.6ZM5.4 12.4h13.2M6 16.6h12",
        fill: "M3 5.6L15.4 4.2L15.6 5.8L3.2 7.2ZM15 3h5v4.4h-5Z", level: "M5 9h14l-1.6 11.5H6.6Z" },
    // the money: a round coin, the square hole in it solid
    prop_squarecoin: { d: "M20.8 12A8.8 8.8 0 1 1 3.2 12A8.8 8.8 0 1 1 20.8 12ZM18 12A6 6 0 1 1 6 12A6 6 0 1 1 18 12Z",
        fill: "M9.6 9.6h4.8v4.8H9.6Z" },
    // the counter: a heavy bag on its frame; its two straps solid
    prop_heavybag: { d: "M3 20.5h8M5 20.5V3h11M14.6 3v3M11.6 8a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2ZM5 7.4L9.4 3",
        fill: "M11.6 9.2h6v1.8h-6ZM11.6 14.4h6v1.8h-6Z" },
    // the tray: a training jacket, folded; its belt solid
    prop_foldedgi: { d: "M4 5.4h16v15H4ZM8 5.4l4 6.4l4-6.4M12 11.8v2.4",
        fill: "M4 14h6.2l1.8 1.4L13.8 14H20v2.8h-5.6l.8 3h-2.4L12 17.4l-.8 2.4H8.8l.8-3H4Z" }
};

// Ash fog: what is left standing in an empty town
var foghush = {
    // the launcher: a road sign leaning on its post, bare; the clamp and the foot solid
    prop_roadpost: { d: "M4.4 5.2L18 3l1.4 8.4L5.8 13.6ZM12.8 12.6l1.2 7.9M9.4 20.5h9",
        fill: "M10.6 7.6h2.6v2.6h-2.6Z" },
    // the tool: a hand torch and its light; the grip solid
    prop_pocketlamp: { d: "M9.4 8.6h4.2l4-2.6v10l-4-2.6H9.4ZM20.4 7l1.4-1M20.8 11h1.8M20.4 15l1.4 1",
        fill: "M2 8.6h7.4v4.8H2Z" },
    // the battery: a car battery, filling; its two poles solid
    prop_carbattery: { d: "M3.6 8.4h16.8v11.4H3.6ZM6.6 13.8h3M14.6 13.8h3M16.1 12.3v3",
        fill: "M5.6 5.2h3.6v3.2H5.6ZM14.8 5.2h3.6v3.2h-3.6Z", level: "M3.6 8.4h16.8v11.4H3.6Z" },
    // the money: a room key and its long tag on one ring; the bit of the key solid
    prop_roomtag: { d: "M14.6 5.4A2.6 2.6 0 1 1 9.4 5.4A2.6 2.6 0 1 1 14.6 5.4ZM10.4 7.6L4 11.4L5.4 20.5L11.4 18.4ZM13.6 7.6L16.4 20.5M7.4 14.4l1.6-.6",
        fill: "M15.4 14.4L19.6 13.4L20.2 16L18.4 16.4L18.6 17.4L20.4 17L20.8 19L16.4 20Z" },
    // the counter: a pay phone on its post; the receiver solid
    prop_payphone: { d: "M6 3h12v11.6H6ZM10.6 14.6v5.9M13.4 14.6v5.9M8 20.5h8M13 6h2.6M13 8.6h2.6M13 11.2h2.6",
        fill: "M7.8 4.8h3v2.4h-1v3.2h1v2.4h-3Z" },
    // the tray: a metal first-aid case with a grip; its two catches solid
    prop_firstaid: { d: "M3 8.4h18v11.4H3ZM9 8.4V5h6v3.4M3 12.4h18M12 14.2v3.6M10.2 16h3.6",
        fill: "M5.6 11h2.4v3H5.6ZM16 11h2.4v3H16Z" }
};

// Mine shaft: what goes down the rope and what comes up
var minegear = {
    // the launcher: an ore cart on its rail, heaped; the ore solid
    prop_orecart: { d: "M3.4 9.6h17.2l-2.4 7H5.8ZM2 21h20M10.6 18.7A2.2 2.2 0 1 1 6.2 18.7A2.2 2.2 0 1 1 10.6 18.7ZM17.8 18.7A2.2 2.2 0 1 1 13.4 18.7A2.2 2.2 0 1 1 17.8 18.7Z",
        fill: "M5 9.6L6.6 6.6L9.4 7.2L11.4 4L14.6 5.2L15.6 7.4L18.2 7L19.4 9.6Z" },
    // the tool: a small rock hammer with one pointed end; its head solid
    prop_rockpick: { d: "M13.82 4.44L15.87 6.04L7.01 17.38L4.96 15.78Z",
        fill: "M9.23 0.08L13.6 -0.31L20.85 5.35L18.14 8.82L11.68 3.77Z" },
    // the battery: a miner's lamp with a bail, its glass filling; the cap and the foot solid
    prop_pitlamp: { d: "M8 9.4h8v7.4H8ZM8.4 5.4a3.6 3.6 0 0 1 7.2 0M10.6 9.4v7.4M13.4 9.4v7.4",
        fill: "M7.4 6.4h9.2v3H7.4ZM6.8 16.8h10.4v3.7H6.8Z", level: "M8 9.4h8v7.4H8Z" },
    // the money: a cut stone still half in its rock; the stone solid
    prop_rawgem: { d: "M3.4 20.5l1-5.6l3.4-2.7M20.6 20.5l-1.4-6l-3-2.3M3.4 20.5h17.2M8 17.4h1.4M14.6 18h1.6",
        fill: "M8.6 4h6.8L18.4 8L12 15.4L5.6 8Z" },
    // the counter: a winch over the shaft, its bucket on the rope; the drum solid
    prop_windlass: { d: "M4 20.5L6.6 6M20 20.5L17.4 6M18 8.4h2.6v-3M12 10.8v4.4M9.6 15.2h4.8l-.8 5.3h-3.2ZM2.4 20.5h4.4M17.2 20.5h4.4",
        fill: "M6 6.2h12v4.6H6Z" },
    // the tray: a full sack tied at its neck; the cord solid
    prop_lootsack: { d: "M9 7.4Q3.6 12 4.4 17.4Q5 20.5 8.4 20.5h7.2q3.4 0 4-3.1Q20.4 12 15 7.4M9 5.4L7.4 2.8Q12 4.4 16.6 2.8L15 5.4M9.4 14.6q.4 2.4 2.4 3",
        fill: "M8.2 5.2h7.6v2.4H8.2Z" }
};

// Paint on the wall: the painter's corner and the detective's pockets
var paintwall = {
    // the launcher: a canvas on its easel; the one dark patch painted on it solid
    prop_easel: { d: "M5 5h14v10.4H5ZM12 5V2.6M8 15.4L6 21M16 15.4L18 21M12 15.4v3.4M3.6 15.4h16.8",
        fill: "M7.2 13V10.4L10 7.4L12.4 10L14.2 8.8L16.8 13Z" },
    // the tool: a painter's knife, a flat blade on a bent neck; the handle solid
    prop_paletteknife: { d: "M10.24 8.66L15.9 3.01L20.71 3.29L20.99 8.1L15.34 13.76ZM12.79 11.21L10.67 13.33",
        fill: "M2.68 18.92L9.04 12.55L11.45 14.96L5.08 21.32Z" },
    // the battery: a jar of turpentine, filling, two brushes standing in it; their hair solid
    prop_brushjar: { d: "M6 10.4h12v8a2.1 2.1 0 0 1-2.1 2.1H8.1A2.1 2.1 0 0 1 6 18.4ZM9.6 10.4L9 7.4M14 10.4l.8-3",
        fill: "M7.4 7.4Q6 4.4 8.6 1.6Q11.2 4.4 10.4 7.4ZM13.4 7.2L14.4 2.4L18 3.2L16.6 7.8Z", level: "M6 10.4h12v8a2.1 2.1 0 0 1-2.1 2.1H8.1A2.1 2.1 0 0 1 6 18.4Z" },
    // the money: a tram ticket, its stub to tear off; the punched mark on it solid
    prop_tramticket: { d: "M3 7h18v3.2a1.8 1.8 0 0 0 0 3.6V17H3v-3.2a1.8 1.8 0 0 0 0-3.6ZM15.4 7v1.6M15.4 11.2v1.6M15.4 15.4V17M6.4 14h5.4",
        fill: "M6.4 9.2h3.4v2.4H6.4Z" },
    // the counter: a tape recorder with two reels; its keys solid
    prop_tapedeck: { d: "M3 5h18v15.5H3ZM11 10.4A2.8 2.8 0 1 1 5.4 10.4A2.8 2.8 0 1 1 11 10.4ZM18.6 10.4A2.8 2.8 0 1 1 13 10.4A2.8 2.8 0 1 1 18.6 10.4ZM8.2 13.2h7.6",
        fill: "M6 16h2.8v2.4H6ZM10.6 16h2.8v2.4h-2.8ZM15.2 16H18v2.4h-2.8Z" },
    // the tray: a clipboard with sheets of notes; the clip solid
    prop_clipledger: { d: "M5 4.6h14v15.9H5ZM8 10h8M8 13h8M8 16h4.6",
        fill: "M9 2.6h6v4H9Z" }
};

// Whip and candle: what hangs and stands in a castle hall
var castlehall = {
    // the launcher: a wall bracket with two arms, its candles burning; the flames solid
    prop_sconce: { d: "M12 20.5l-2.4-3V11h4.8v6.5ZM9.6 15.6H5.4V12M14.4 15.6h4.2V12M4 12h2.8V7.6H4ZM17.2 12H20V7.6h-2.8Z",
        fill: "M5.4 1.68Q7.27 3.89 6.85 5.25Q6.25 6.27 5.4 6.27Q4.55 6.27 3.96 5.25Q3.53 3.89 5.4 1.68ZM18.6 1.68Q20.47 3.89 20.05 5.25Q19.45 6.27 18.6 6.27Q17.75 6.27 17.16 5.25Q16.73 3.89 18.6 1.68Z" },
    // the tool: a whip in two coils; its handle solid
    prop_coiledwhip: { d: "M18 8.6A7.4 5.8 0 1 1 3.2 8.6A7.4 5.8 0 1 1 18 8.6ZM14.8 8.6A4.2 2.8 0 1 1 6.4 8.6A4.2 2.8 0 1 1 14.8 8.6ZM7.4 13.8Q3.4 15.4 3.2 20.5",
        fill: "M11.46 13.17L20.59 16.14L19.67 18.99L10.54 16.03Z" },
    // the battery: a tall jug with a thin neck, filling; its lid solid
    prop_silverewer: { d: "M9.4 6.4h5.2l-.8 3.6q4.2 2 3.4 6q-.6 2.4-3.2 3h-4q-2.6-.6-3.2-3q-.8-4 3.4-6ZM14.4 7.4q5 .2 3.4 6.4M8.6 20.5h6.8",
        fill: "M8.6 6.4L12 2.2L15.4 6.4Z", level: "M9.4 6.4h5.2l-.8 3.6q4.2 2 3.4 6q-.6 2.4-3.2 3h-4q-2.6-.6-3.2-3q-.8-4 3.4-6Z" },
    // the money: a crown piece, a small crown struck on it solid
    prop_crownpiece: { d: "M20.8 12A8.8 8.8 0 1 1 3.2 12A8.8 8.8 0 1 1 20.8 12Z",
        fill: "M7.4 15.4V8.8L10 11L12 7.4L14 11L16.6 8.8V15.4Z" },
    // the counter: a tall clock, a dial in its hood, a long case; the pendulum solid
    prop_longclock: { d: "M7 9.6V7a5 4.6 0 0 1 10 0v2.6ZM8.4 9.6v8.2h7.2V9.6M7 17.8h10v2.7H7ZM12 5v1.8h1.4",
        fill: "M11.5 9.6h1v3.4h-1ZM13.8 14.4A1.8 1.8 0 1 1 10.2 14.4A1.8 1.8 0 1 1 13.8 14.4Z" },
    // the tray: a low coffer with iron bands and a flat lid; its lock solid
    prop_ironcoffer: { d: "M3 9.4h18v11.1H3ZM3.8 5.6h16.4L21 9.4H3ZM6.8 5.6v14.9M17.2 5.6v14.9",
        fill: "M10 8.4h4v5.4L12 15.6l-2-1.8Z" }
};

// Heat generator: what keeps the last city warm
var embergear = {
    // the launcher: the great stove of the city, two pipes down to its wide base; the cap and the fire solid
    prop_heatcore: { d: "M9 5.8h6l1 7.2h4v7.5H4V13h4ZM9 8.6H5.6V13M15 8.6h3.4V13",
        fill: "M8 3h8v2.8H8ZM12.31 13.02Q14.62 15.23 14.31 17.54Q13.99 19.32 12 19.32Q9.9 19.32 9.79 17.32Q9.69 15.75 10.53 14.49Q10.84 15.86 11.69 15.96Q12.63 14.7 12.31 13.02Z" },
    // the tool: a coal shovel, its flat blade down; the grip solid
    prop_coalshovel: { d: "M12 6.6v7M7.4 13.6h9.2V18Q14.8 21 12 21Q9.2 21 7.4 18Z",
        fill: "M8.6 2.8h6.8v3.8h-2V4.8h-2.8v1.8h-2Z" },
    // the battery: a coal hopper on legs, filling; the chute under it solid
    prop_coalhopper: { d: "M4 4h16v6.4L15 15H9L4 10.4ZM6 12.4v8.1M18 12.4v8.1M3.4 4h17.2",
        fill: "M10 15h4v3.6h-4Z", level: "M4 4h16v6.4L15 15H9L4 10.4Z" },
    // the money: a ration slip, its stub to tear off, a bowl printed on it; the bowl solid
    prop_rationslip: { d: "M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4ZM16.6 8.4v1.2M16.6 11.4v1.2M16.6 14.4v1.2",
        fill: "M6.4 11.6h7.4q-.4 3.6-2.4 4H8.8q-2-.4-2.4-4ZM8.8 8.2h.9v2.2h-.9ZM10.7 8.2h.9v2.2h-.9Z" },
    // the counter: the horn that calls the shifts, on its pole; the horn's driver solid
    prop_warmhorn: { d: "M8.8 7l9.6-4v10l-9.6-4ZM10.8 9.8v10.7M7 20.5h7.6M20.6 6.4v3.2",
        fill: "M4.4 5.8h4.4v4.4H4.4Z" },
    // the tray: a sled with a crate lashed on; the runner solid
    prop_supplysled: { d: "M5 6h12v9H5ZM5 9h12M9 6v9M13 6v9",
        fill: "M3 16h15.4q2.2 0 2.2-3h1.8q0 5-4 5H3Z" }
};

// Industrial rain: what grows and rusts between two rains
var drainworks = {
    // the launcher: a long fruit that glows, hanging from a bent stalk; the leaf on the stalk solid
    prop_lampfruit: { d: "M12 9Q17.2 12.4 16.8 16Q16.2 20.6 12 20.6Q7.8 20.6 7.2 16Q6.8 12.4 12 9ZM12 9Q12 3.4 4 3.4M10.4 13.2v4.2M13.6 13.2v4.2",
        fill: "M11.8 6.6Q13 2.4 19 3.2Q17.4 7.6 11.8 6.6Z" },
    // the tool: a length of steel bar for a spear; its point solid
    prop_rebarspear: { d: "M5 20.5L15.4 7.4M7.6 14.6l2.4 2M10 11.6l2.4 2",
        fill: "M20.51 0.88L17.95 9.03L14.72 8.29L13.22 5.34Z" },
    // the battery: a tall tank for rain, filling; the tap at its foot solid
    prop_raincistern: { d: "M6 5.4h12v13H6ZM4.6 5.4h14.8M8 18.4v2.1M16 18.4v2.1M9 2.6v2.8M15 2.6v2.8",
        fill: "M18 13.4h3.8v3.4h-1.6v-1.4H18Z", level: "M6 5.4h12v13H6Z" },
    // the money: a dull pearl in half its shell; the pearl solid
    prop_greypearl: { d: "M3 12.6Q4.6 20 12 20Q19.4 20 21 12.6ZM7.4 13l1.8 6M12 13v7M16.6 13l-1.8 6",
        fill: "M16 8.6A4 4 0 1 1 8 8.6A4 4 0 1 1 16 8.6Z" },
    // the counter: a rain gauge, a funnel over a glass with marks; the water in it solid
    prop_raingauge: { d: "M6.6 3h10.8L14.6 7.4v13H9.4v-13ZM11.8 9.6h2.8M11.8 12.4h2.8M6.6 20.4h10.8",
        fill: "M9.4 15.2h5.2v5.2H9.4Z" },
    // the tray: the grate over a drain, four slanted slots in its frame; the hinge solid
    prop_shelterhatch: { d: "M3 5h18v15.5H3ZM8.2 8.6L6.4 17M11.6 8.6L9.8 17M15 8.6L13.2 17M18.4 8.6L16.6 17",
        fill: "M8 2.4h8v2.6H8Z" }
};

// Ash and bonfire: what a traveller lays down by the fire
var ashkeep = {
    // the launcher: a sword in a heap of ash with a low fire round it; the sword and the fire solid
    prop_restfire: { d: "M3 20.5Q5.8 16.6 12 16.6Q18.2 16.6 21 20.5Z",
        fill: "M11.66 6.65L14 7.5L10.44 16.58L8.54 15.89ZM8.35 7.01L9.64 4.54L16.9 7.18L16.3 9.9L15.36 8.19L10.17 6.3ZM13.52 3.02L14.91 3.52L13.9 6.29L12.52 5.78ZM15.7 2.9A1.4 1.4 0 1 1 12.9 2.9A1.4 1.4 0 1 1 15.7 2.9ZM6.34 9.46Q8.88 11.88 8.53 14.4Q8.18 16.36 6 16.36Q3.7 16.36 3.58 14.17Q3.47 12.45 4.39 11.07Q4.74 12.56 5.66 12.68Q6.69 11.3 6.34 9.46ZM16.98 8.7Q19.73 11.32 19.35 14.07Q18.98 16.2 16.6 16.2Q14.1 16.2 13.98 13.82Q13.85 11.95 14.85 10.45Q15.23 12.07 16.23 12.2Q17.35 10.7 16.98 8.7Z" },
    // the tool: a heavy old key; its bit solid
    prop_dungeonkey: { d: "M12 11.6A4.3 4.3 0 1 1 12 3a4.3 4.3 0 0 1 0 8.6ZM12 11.6v8.9M13.4 7.3A1.4 1.4 0 1 1 10.6 7.3A1.4 1.4 0 1 1 13.4 7.3Z",
        fill: "M12 14.6h5.6v2h-2v1.4h2v2H12Z" },
    // the battery: a squat glass flask, filling; the cork solid
    prop_emberflask: { d: "M10 6.4v3Q5 11.4 5 15.6Q5 20.5 12 20.5Q19 20.5 19 15.6Q19 11.4 14 9.4v-3Z",
        fill: "M9.2 2.8h5.6v3.6H9.2Z", level: "M10 6.4v3Q5 11.4 5 15.6Q5 20.5 12 20.5Q19 20.5 19 15.6Q19 11.4 14 9.4v-3Z" },
    // the money: a heavy iron ring with a dull stone; the stone solid
    prop_ironring: { d: "M18 15A6 6 0 1 1 6 15A6 6 0 1 1 18 15ZM15 15A3 3 0 1 1 9 15A3 3 0 1 1 15 15Z",
        fill: "M8.6 3h6.8l2 3L12 9.6L6.6 6Z" },
    // the counter: a bell in a small stone arch; the clapper solid
    prop_wallbell: { d: "M4 20.5V9.4Q4 3 12 3Q20 3 20 9.4v11.1M8 16.4Q9.2 14.6 9.2 11Q9.2 8 12 8Q14.8 8 14.8 11Q14.8 14.6 16 16.4ZM12 3v5M2.6 20.5h4M17.4 20.5h4",
        fill: "M10.4 16.4h3.2v2.8h-3.2Z" },
    // the tray: an armful of firewood; the two straps round it solid
    prop_kindling: { d: "M5 5.6h12.4a2 2 0 0 1 0 4H5a2 2 0 0 1 0-4ZM6.8 10.4h12.4a2 2 0 0 1 0 4H6.8a2 2 0 0 1 0-4ZM4.4 15.2h13.4a2 2 0 0 1 0 4H4.4a2 2 0 0 1 0-4Z",
        fill: "M7.4 4.4h2v16h-2ZM14.2 4.4h2v16h-2Z" }
};

// Floating garden ruin: what the wind carries
var skyruin = {
    // the launcher: a garden island in the air, a tower on it and rock under it; the crown of its tree solid
    prop_skyisle: { d: "M3 13h18L16.4 17L14.6 20.6L12 18.6L9 20.8L7.4 17ZM5.4 13V7h4.8v6M5.4 9.6h4.8M15.6 13v-3",
        fill: "M19.5 6.6A3.7 3.7 0 1 1 12.1 6.6A3.7 3.7 0 1 1 19.5 6.6Z" },
    // the tool: a flyer's goggles; the strap and the vents solid
    prop_flygoggles: { d: "M10.8 12A3.9 3.9 0 1 1 3 12A3.9 3.9 0 1 1 10.8 12ZM21 12A3.9 3.9 0 1 1 13.2 12A3.9 3.9 0 1 1 21 12ZM10.8 11.4q1.2-1 2.4 0",
        fill: "M.8 9.6H3.4V14.4H.8ZM20.6 9.6H23.2V14.4H20.6ZM5.6 6.4H9.4V8.6H5.6ZM14.6 6.4H18.4V8.6H14.6Z" },
    // the battery: a small gas balloon, filling, its basket on two lines; the basket solid
    prop_liftballoon: { d: "M19 9.2Q19 13.6 14.4 16H9.6Q5 13.6 5 9.2A7 6.6 0 0 1 19 9.2ZM10 16l.6 2M14 16l-.6 2",
        fill: "M9.4 18h5.2v3.4H9.4Z", level: "M19 9.2Q19 13.6 14.4 16H9.6Q5 13.6 5 9.2A7 6.6 0 0 1 19 9.2Z" },
    // the money: a coin from an old city, a square hole in it; the hole's rim solid
    prop_oldcoin: { d: "M20.5 12A8.5 8.5 0 1 1 3.5 12A8.5 8.5 0 1 1 20.5 12Z",
        fill: "M8.6 8.6h6.8v6.8H8.6ZM10.6 10.6v2.8h2.8v-2.8Z" },
    // the counter: a weather vane, an arrow over one bar; the arrow's tail solid
    prop_windvane: { d: "M12 7v13.5M8 20.5h8M8.4 14h7.2M7 7h9",
        fill: "M2 2.8h5.6v8.4H2l2.4-4.2ZM15.4 2.6L22 7L15.4 11.4Z" },
    // the tray: a leather bag with a flap and a strap; the buckle solid
    prop_airsatchel: { d: "M4 8.6h16v11.9H4ZM4 8.6L6.4 15h11.2L20 8.6M7 8.6Q7 3 12 3Q17 3 17 8.6",
        fill: "M10.2 13.2h3.6v4h-3.6Z" }
};

// Potato farm: what one person needs for a very long stay
var redfield = {
    // the launcher: a plant in a deep tray, a potato in its earth; the potato solid
    prop_growtray: { d: "M3.6 13.4h16.8L19 20.5H5ZM12 13.4V5M12 11Q7.4 11.4 5.4 8Q9.6 6.4 12 11ZM12 11Q16.6 11.4 18.6 8Q14.4 6.4 12 11ZM12 6.6Q9.4 5 12 2.4Q14.6 5 12 6.6Z",
        fill: "M15 17A3 1.7 0 1 1 9 17A3 1.7 0 1 1 15 17Z" },
    // the tool: a hand trowel; its grip solid
    prop_handtrowel: { d: "M12 9v4M8.4 13h7.2v2.6L12 21l-3.6-5.4Z",
        fill: "M10 2.8h4V9h-4Z" },
    // the battery: a gas bottle, filling, a dial on its valve; the valve solid
    prop_oxycylinder: { d: "M7 11Q7 8 10 8h4q3 0 3 3v9.5H7ZM19.6 5A1.9 1.9 0 1 1 15.8 5A1.9 1.9 0 1 1 19.6 5ZM13.6 5h2.2",
        fill: "M10.4 3h3.2v5h-3.2Z", level: "M7 11Q7 8 10 8h4q3 0 3 3v9.5H7Z" },
    // the money: a potato, not quite even; its three eyes solid
    prop_spud: { d: "M4 13.6Q3.2 8.4 8 6.6Q11 5.8 13.4 4.6Q18.4 3.4 20.4 8Q21.6 13 17.4 16.6Q14 18.4 11.4 19.4Q5.4 20.4 4 13.6Z",
        fill: "M10.1 11A1.1 1.1 0 1 1 7.9 11A1.1 1.1 0 1 1 10.1 11ZM15.9 8.6A1.1 1.1 0 1 1 13.7 8.6A1.1 1.1 0 1 1 15.9 8.6ZM14.1 14.6A1.1 1.1 0 1 1 11.9 14.6A1.1 1.1 0 1 1 14.1 14.6Z" },
    // the counter: a dish on its stand, turned to the sky; the feed solid
    prop_signaldish: { d: "M5 5Q4.4 13.6 12.4 14.8Q15.6 15 17.6 13.6ZM11 15l-3.4 5.5M12.4 14.8l3.4 5.7M5.4 20.5h12.6M11.4 9.2l3.8-3.6",
        fill: "M18.3 4.6A1.9 1.9 0 1 1 14.5 4.6A1.9 1.9 0 1 1 18.3 4.6Z" },
    // the tray: a hard case with ribs and two feet; its latches solid
    prop_samplecase: { d: "M3 6h18v12.5H3ZM3 10.4h18M7.4 13v3M12 13v3M16.6 13v3M5 18.5v2M19 18.5v2M9 6V3.6h6V6",
        fill: "M6 8.8h3.2v3.2H6ZM14.8 8.8H18v3.2h-3.2Z" }
};

// Frost axe: what a winter hall keeps by the door
var coldhearth = {
    // the launcher: a long hearth of set stones with a pot over it on a beam; the pot solid
    prop_warmhearth: { d: "M3 20.5h18M4.4 20.5v-3.4h4v3.4M10 20.5v-3.4h4v3.4M15.6 20.5v-3.4h4v3.4M4 4.4h16M5.6 4.4v10M18.4 4.4v10M12 4.4v3.4",
        fill: "M7.8 8.4h8.4q.4 5.6-2.6 6.2h-3.2q-3-.6-2.6-6.2Z" },
    // the tool: a one-handed axe leaning to the right, its blade drawn out at the lower corner; the handle solid
    prop_frostaxe: { d: "M13.9 6.75L18.53 6.25L21.93 6.91L21.1 11.66L18.05 16.28L13.43 19.63L13.88 14.14L11.89 11.26Z",
        fill: "M12.23 2.66L14.97 3.88L7.4 20.87L4.66 19.65Z" },
    // the battery: a stone jar of lamp fat, filling; its stopper solid
    prop_fatlamp: { d: "M8 7.4Q4.6 10 4.6 14.4Q4.6 20.5 8.4 20.5h7.2Q19.4 20.5 19.4 14.4Q19.4 10 16 7.4Z",
        fill: "M8.6 3h6.8v4.4H8.6Z", level: "M8 7.4Q4.6 10 4.6 14.4Q4.6 20.5 8.4 20.5h7.2Q19.4 20.5 19.4 14.4Q19.4 10 16 7.4Z" },
    // the money: a cut bar of silver and a broken piece of one; the piece solid
    prop_hacksilver: { d: "M3 14.6L15.6 7l3.6 3L6.6 18.4ZM3 14.6v2.6l3.6 3.6v-2.4M6.6 20.8L19.2 12.6V10M8 11.6l3.6 3.4",
        fill: "M3.4 4.4L7.6 2.6L9.8 6L5.4 8.2Z" },
    // the counter: a drinking horn; its rim and the band near the tip solid
    prop_horncup: { d: "M12.4 6.8Q10.4 16 2.6 16.6Q4.6 20 9 19.8Q19.4 18.8 20.6 8.6",
        fill: "M11 3.6L22 5.8L21.4 9L10.4 6.8ZM5.8 15.6L7.8 14.8L10.2 20.4L8 20.8Z" },
    // the tray: a rolled fur tied with two straps; the straps solid
    prop_furpack: { d: "M5 8h14v10.5H5ZM5 8a3 5.2 0 0 0 0 10.5M19 8a3 5.2 0 0 1 0 10.5M11 10.6v1.6M13 13v1.6M11 15.4v1.2M8.8 5.6Q12 3.2 15.2 5.6",
        fill: "M6.6 5.6h2v14h-2ZM15.4 5.6h2v14h-2Z" }
};

// White Russian lane: an evening at the alley
var lanenight = {
    // the launcher: three pins on the deck at the end of a lane; the front pin solid
    prop_lanedeck: { d: "M2.6 20.5h18.8M4.4 20.5Q2.6 15 5 12.4Q3.8 9.2 5.8 9Q7.8 9.2 6.6 12.4Q7.8 14 7.8 17M19.6 20.5Q21.4 15 19 12.4Q20.2 9.2 18.2 9Q16.2 9.2 17.4 12.4Q16.2 14 16.2 17",
        fill: "M10.2 19.4Q7.8 13.4 10.8 9Q9.2 4 12 3.6Q14.8 4 13.2 9Q16.2 13.4 13.8 19.4Z" },
    // the tool: a shoe brush for the rented pairs; its wooden back solid
    prop_shoebrush: { d: "M3.6 13.6h16.8v4.6H3.6ZM7 13.6v4.6M10.3 13.6v4.6M13.7 13.6v4.6M17 13.6v4.6",
        fill: "M2.4 13.6Q2 9.8 5.4 9.4H18.6Q22 9.8 21.6 13.6Z" },
    // the battery: a small jug of cream, filling; its handle solid
    prop_creamjug: { d: "M6 4h9l-.6 4Q17 12 16.6 20.5H5.4Q5 12 7 8ZM6 4L4 6.4",
        fill: "M16.2 9.6h3.6q1.8 4 0 7.8h-3v-2h1.7q.8-1.8 0-3.8h-2Z", level: "M7 8h7.6Q17 12 16.6 20.5H5.4Q5 12 7 8Z" },
    // the money: a league chip with notches round its edge; the pin on it solid
    prop_leaguechip: { d: "M20.5 12A8.5 8.5 0 1 1 3.5 12A8.5 8.5 0 1 1 20.5 12ZM12 3.5v2.6M12 17.9v2.6M3.5 12h2.6M17.9 12h2.6",
        fill: "M11.25 7.7L11.44 7.6L11.72 7.47L12 7.4L12.27 7.44L12.53 7.55L12.75 7.7L12.9 7.9L13 8.14L13.05 8.4L13.02 8.66L12.94 8.94L12.85 9.2L12.76 9.44L12.66 9.66L12.6 9.9L12.6 10.14L12.64 10.39L12.75 10.7L12.97 11.09L13.26 11.54L13.5 12L13.64 12.46L13.72 12.92L13.75 13.4L13.71 13.9L13.62 14.41L13.5 14.9L13.41 15.4L13.29 15.87L13 16.2L12.39 16.34L11.61 16.34L11 16.2L10.71 15.87L10.59 15.4L10.5 14.9L10.38 14.41L10.29 13.9L10.25 13.4L10.28 12.92L10.36 12.46L10.5 12L10.74 11.54L11.03 11.09L11.25 10.7L11.36 10.39L11.4 10.14L11.4 9.9L11.34 9.66L11.24 9.44L11.15 9.2L11.06 8.94L10.98 8.66L10.95 8.4L11.02 8.13L11.15 7.88Z" },
    // the counter: two pairs of shoes in their open shelf; one shoe solid
    prop_shoedesk: { d: "M3 4h18v16.5H3ZM3 12.2h18M6 10.2V7.4h2.6q1 2 4.4 2.4q1.6.4 1.6 2.2",
        fill: "M8 18.6v-3.6h2.6q1 1.6 4.2 1.9q2 .3 2 1.7Z" },
    // the tray: two balls waiting on the rack; the near one solid
    prop_ballreturn: { d: "M2.6 15.2h18.8M5 15.2v5.3M19 15.2v5.3M5 18h14M11.2 11A3.8 3.8 0 1 1 3.6 11A3.8 3.8 0 1 1 11.2 11ZM6.6 9v.2M8.4 8.6v.2",
        fill: "M20.4 10.6A4.2 4.2 0 1 1 12 10.6A4.2 4.2 0 1 1 20.4 10.6Z" }
};

// Hedge maze roast: what the winter caretaker looks after
var wintercare = {
    // the launcher: a wide hotel under a steep roof with snow on it; the door solid
    prop_snowhotel: { d: "M3 20.5V11.6L7.4 6L12 11.6L16.6 6L21 11.6v8.9ZM6 14.4h2.4M15.6 14.4H18M6 17.4h2.4M15.6 17.4H18M10 9.2L12 4l2 5.2",
        fill: "M10 15h4v5.5h-4Z" },
    // the tool: a mallet for the lawn game; its handle and the two bands on its head solid
    prop_lawnmallet: { d: "M4 4h16v7H4Z",
        fill: "M10.9 11h2.2v10h-2.2ZM6.4 4h1.8v7H6.4ZM15.8 4h1.8v7h-1.8Z" },
    // the battery: the hotel's boiler, filling; the dial on it solid
    prop_oldboiler: { d: "M5 7.4Q5 3.4 12 3.4Q19 3.4 19 7.4v10.2H5ZM7.4 17.6v3M16.6 17.6v3M19 9.4h2.4V4.4",
        fill: "M14.5 10.4A2.5 2.5 0 1 1 9.5 10.4A2.5 2.5 0 1 1 14.5 10.4Z", level: "M5 7.4Q5 3.4 12 3.4Q19 3.4 19 7.4v10.2H5Z" },
    // the money: a brass token with a cut edge and a small key on it; the key solid
    prop_hoteltoken: { d: "M8.4 3.4h7.2l5 5v7.2l-5 5H8.4l-5-5V8.4Z",
        fill: "M12.9 11.1L12.9 16.8L9.6 16.8L9.6 15.3L11.1 15.3L11.1 14.2L10 14.2L10 12.7L11.1 12.7L11.1 11.1ZM14.3 8.8A2.3 2.3 0 1 1 9.7 8.8A2.3 2.3 0 1 1 14.3 8.8Z" },
    // the counter: the pigeon holes behind the desk, one key hanging; the key solid
    prop_keyrack: { d: "M3 3.6h18v13.8H3ZM9 3.6v13.8M15 3.6v13.8M3 10.4h18M2 20.5h20",
        fill: "M13.3 12.2A1.3 1.3 0 1 1 10.7 12.2A1.3 1.3 0 1 1 13.3 12.2ZM11.4 13.2L12.6 13.2L12.6 16.6L11.4 16.6ZM5 5.8L7 5.8L7 8.4L5 8.4Z" },
    // the tray: a bush clipped into two cubes, in a tub; the tub and the stem solid
    prop_topiary: { d: "M8 2.8h8v5H8ZM5.4 9.6h13.2v5H5.4ZM11 5.3h1.6M8.6 12.1h1.6M13.4 11.6h1.6",
        fill: "M11.2 7.8h1.6v1.8h-1.6ZM6.4 16h11.2l-1.2 5H7.6ZM11.2 14.6h1.6V16h-1.6Z" }
};

// Bakery by the sea: a small shop over the harbour
var harbouroven = {
    // the launcher: a narrow shop with a bread in its window; the roof solid
    prop_harbourshop: { d: "M5 10v10.5h14V10M8 20.5V13h4v7.5M14 13h3v4h-3Z",
        fill: "M2.6 10.4L6.4 3.6h2V1.8h2.4v1.8h6.8l3.8 6.8Z" },
    // the tool: a broom, its twigs down; the binding solid
    prop_doorbroom: { d: "M12 2.8v8.4M8.8 14.2L6 20.5h12L15.2 14.2M10.6 15.6L9.8 20M13.4 15.6l.8 4.4",
        fill: "M8.6 11.2h6.8v3H8.6Z" },
    // the battery: a glass jar of flour, filling; its lid solid
    prop_flourjar: { d: "M6 7.4h12v13.1H6ZM8.6 7.4V5.8M15.4 7.4V5.8",
        fill: "M6.6 2.8h10.8v3H6.6Z", level: "M6 7.4h12v13.1H6Z" },
    // the money: a scalloped sugar biscuit; the jam in its middle solid
    prop_sugarbiscuit: { d: "M12 3.4q2.4-.9 3.5 1.2q2.4.2 2.5 2.6q2 1.3 1.2 3.5q1.6 1.9 0 3.6q.5 2.4-1.6 3.3q-.3 2.4-2.7 2.4q-1.3 1.9-3.4.8q-2.2 1-3.4-.8q-2.4-.1-2.7-2.5q-2-1-1.5-3.3q-1.5-1.8.1-3.5q-.7-2.3 1.3-3.5q.2-2.4 2.6-2.6q1.1-2 3.6-1.2Z",
        fill: "M15.8 12A3.8 3.8 0 1 1 8.2 12A3.8 3.8 0 1 1 15.8 12Z" },
    // the counter: a shop scale with a pan and a round face; the pan solid
    prop_shopscale: { d: "M7 20.5L9 11h6l2 9.5ZM14.2 15.6A2.2 2.2 0 1 1 9.8 15.6A2.2 2.2 0 1 1 14.2 15.6ZM12 15.6v-1.6M12 8v3",
        fill: "M3.4 4.4h17.2q-1.4 3.8-5.2 3.8H8.6Q4.8 8.2 3.4 4.4Z" },
    // the tray: a parcel tied with string, a slip under the knot; the slip solid
    prop_stringparcel: { d: "M3.6 7h16.8v13.5H3.6ZM12 7v13.5M3.6 12.4h16.8M12 7Q7.6 6.6 8 3.8Q10.8 2.8 12 7ZM12 7Q16.4 6.6 16 3.8Q13.2 2.8 12 7Z",
        fill: "M14 14.6h4.4v3.4H14Z" }
};

// Noodle-shop dojo: a kitchen that is also a training hall
var brothhouse = {
    // the launcher: two steamers stacked, the lid on top; the lid's knob and the bands solid
    prop_steamstack: { d: "M4 11h16v4.2H4ZM3 15.2h18v5.3H3ZM5 11Q5.6 6 12 6Q18.4 6 19 11",
        fill: "M10.4 2.8h3.2V6h-3.2ZM4 12.4h16v1.4H4ZM3 17.2h18v1.4H3Z" },
    // the tool: a long rolling pin; its two grips solid
    prop_rollpin: { d: "M5.92 14.4L14.4 5.92L18.08 9.6L9.6 18.08Z",
        fill: "M3.8 18.51L6.91 15.39L8.61 17.09L5.49 20.2ZM15.39 6.91L18.51 3.8L20.2 5.49L17.09 8.61Z" },
    // the battery: a tall pot of broth, filling; its lid solid
    prop_brothpot: { d: "M5 8h14v12.5H5ZM5 11H2.6v3H5M19 11h2.4v3H19",
        fill: "M4 5.4h6.2V3.2h3.6v2.2H20V8H4Z", level: "M5 8h14v12.5H5Z" },
    // the money: a ripe peach with its leaf; the leaf solid
    prop_goldpeach: { d: "M12 7.6Q3.6 5.6 3.6 13Q4 18.6 12 21Q20 18.6 20.4 13Q20.4 5.6 12 7.6ZM12 7.6Q10.4 12 12.8 15.4",
        fill: "M12 7.2Q12.6 2.6 18.8 2.4Q17.8 7.2 12 7.2Z" },
    // the counter: a round paper lamp over the door; its two caps solid
    prop_papernlamp: { d: "M12 2v2.6M8.6 6.8Q3.6 8.6 3.6 12.2Q3.6 15.8 8.6 17.6H15.4Q20.4 15.8 20.4 12.2Q20.4 8.6 15.4 6.8ZM4 10.4H20M4 14H20M12 19.8V22",
        fill: "M8.4 4.6h7.2v2.2H8.4ZM8.4 17.6h7.2v2.2H8.4Z" },
    // the tray: a full sack of rice tied at the neck; the tie solid
    prop_ricesack: { d: "M9 8.2Q3.6 12 4.4 17.6Q5 20.5 8 20.5H16Q19 20.5 19.6 17.6Q20.4 12 15 8.2M9.2 5.8L7.4 2.8Q12 4.6 16.6 2.8L14.8 5.8M9.4 11.4Q8 14 8.4 16.6M14.4 12Q15.4 14 15.2 15.6",
        fill: "M8 5.8h8v2.4H8Z" }
};

// Northern crest: what hangs and stands in a mountain inn
var snowinn = {
    // the launcher: a log house under a steep roof, two snow peaks behind; the roof solid
    prop_passhouse: { d: "M7 14v6.5h10.4V14M10.6 20.5v-4h3.2v4M1.4 20.5h21M1.4 13L6.6 4.4L8.8 7.8M15.6 7L17.8 3.6L22.8 12.4",
        fill: "M12.2 6.4L20 13.2L18.6 15L12.2 9.8L5.8 15L4.4 13.2Z" },
    // the tool: a smith's hammer, one face square, one drawn to a wedge; the handle solid
    prop_forgehammer: { d: "M3.4 5.4H14.6Q17 5.6 21 8.2L20.4 9.6Q16.6 10.6 14.6 10.6H3.4Z",
        fill: "M8 10.6h2.6L11.4 21.4H7.2Z" },
    // the battery: a round stoppered flask with a wrapped neck, filling; the stopper and the wrap solid
    prop_redbottle: { d: "M9.6 7.4v2.4A6 6 0 1 0 14.4 9.8V7.4",
        fill: "M9.8 2h4.4v2.2H9.8ZM8.8 5.2h6.4v2.2H8.8Z", level: "M9.6 9.2v.6A6 6 0 1 0 14.4 9.8v-.6Z" },
    // the money: a worn coin with a mountain on it; the mountain solid
    prop_septcoin: { d: "M20.8 12A8.8 8.8 0 1 1 3.2 12A8.8 8.8 0 1 1 20.8 12Z",
        fill: "M5.6 15.8L10 8.4L12.2 11.8L14 9.6L18.4 15.8Z" },
    // the counter: a wheel of cheese from above, one wedge pulled out; the wedge solid
    prop_cheesewheel: { d: "M11 12.6L17.6 6.2A9 9 0 1 0 19.8 15.4ZM6.6 10.2v.2M7.4 15.6v.2M11.4 17.6v.2",
        fill: "M14 11.6L20.4 5.2Q23 8.6 22.4 13.8Z" },
    // the tray: a banded chest; the lock and the bands solid
    prop_ironchest: { d: "M3 11.4Q3 5 7.4 5H16.6Q21 5 21 11.4V20H3ZM3 11.4H21",
        fill: "M5.4 5.6h2v14.4h-2ZM16.6 5.6h2v14.4h-2ZM10.2 10h3.6v4.4h-3.6Z" }
};

// Dust bowl: a farmhouse with a rocket scientist upstairs
var farmcoord = {
    // the launcher: a farmhouse with a porch, lines of dust in the wind beside it; the roof solid
    prop_dustfarm: { d: "M6.4 11V20.5H17.6V11M10.4 20.5V15h3.2v5.5M1.6 20.5H22.4M1.4 13h2.8M1.4 16.6h2.8M19.8 14.6h2.8M19.8 11h1.6",
        fill: "M12 3.4L20.6 9.4V11.4H3.4V9.4Z" },
    // the tool: a big spanner for the tractor; its shaft solid
    prop_fieldspanner: { d: "M15.05 1.29L17.04 2.96L14.72 5.72L17.79 8.29L20.1 5.53L22.09 7.2L19.44 10.98L15.37 11.48L12 8.65L11.78 4.56ZM6.22 15.55L9.59 18.38L9.55 21.22L6.68 22.46L2.69 19.12L3.42 16.08Z",
        fill: "M12.38 8.98L14.99 11.16L9.2 18.06L6.6 15.87Z" },
    // the battery: a slatted cell with a handle, filling; its two contacts solid
    prop_fuelcell: { d: "M5 7h14v13.5H5ZM8.6 7V4.4h6.8V7",
        fill: "M2.6 10.4H5v2.4H2.6ZM2.6 15H5v2.4H2.6Z", level: "M5 7h14v13.5H5Z" },
    // the money: a seed packet with one grain on it; the grain solid
    prop_seedpacket: { d: "M5 3h14v18H5ZM5 6.6h14M8 18.2h8",
        fill: "M12 9Q15.4 11 14.8 14Q14 16.6 12 16.8Q10 16.6 9.2 14Q8.6 11 12 9Z" },
    // the counter: three books on a board, one leaning; the leaning one solid
    prop_booklean: { d: "M4 5h4v14.4H4ZM8 7.4h3.4v12H8M2 20.6h20M4 8h4M4 16.4h4M8 10.4h3.4",
        fill: "M16.98 5.59L20.42 6.65L16.44 19.65L13 18.6Z" },
    // the tray: an old wireless set with a round top; its dial and knobs solid
    prop_farmradio: { d: "M4 20.5V11Q4 4 12 4Q20 4 20 11V20.5ZM7.4 10.6h5M7.4 13h5M7.4 8.2h5M4 16.4h16",
        fill: "M17.9 10.4A1.9 1.9 0 1 1 14.1 10.4A1.9 1.9 0 1 1 17.9 10.4ZM9.1 18.4A1.1 1.1 0 1 1 6.9 18.4A1.1 1.1 0 1 1 9.1 18.4ZM17.1 18.4A1.1 1.1 0 1 1 14.9 18.4A1.1 1.1 0 1 1 17.1 18.4Z" }
};

// The truth is in there: a desk in a basement
var basementoffice = {
    // the launcher: a listening dish on its frame; the dish solid
    prop_radiomast: { d: "M12 14.4L7 20.5h10L12 14.4M4 20.5h16M14 8.6L19.6 3M17.2 2.6a4 4 0 0 1 3 3",
        fill: "M4.4 4.6Q3.6 15.6 16.8 16Q14.4 14.6 10.6 10.8Q6.6 6.8 4.4 4.6Z" },
    // the tool: a torch held up, a cone of light; the torch solid
    prop_penlight: { d: "M13.6 7.4L15.2 2.4M16.6 10.4L21.6 8.8M15.6 8.4L20 4",
        fill: "M12.27 7.2L16.8 11.73L15.38 13.14L13.05 13.64L5.56 21.13L2.87 18.44L10.36 10.95L10.86 8.62Z" },
    // the battery: a reel of tape, filling; its hub solid
    prop_taperoll: { d: "M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12ZM13.5 5.9A1.5 1.5 0 1 1 10.5 5.9A1.5 1.5 0 1 1 13.5 5.9ZM8.3 15A1.5 1.5 0 1 1 5.3 15A1.5 1.5 0 1 1 8.3 15ZM18.7 15A1.5 1.5 0 1 1 15.7 15A1.5 1.5 0 1 1 18.7 15Z",
        fill: "M14.1 12A2.1 2.1 0 1 1 9.9 12A2.1 2.1 0 1 1 14.1 12Z", level: "M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12Z" },
    // the money: a coin for the pay phone with a slot cut in; the slot solid
    prop_phonecoin: { d: "M20.8 12A8.8 8.8 0 1 1 3.2 12A8.8 8.8 0 1 1 20.8 12ZM12 3.2v1.8M12 19v1.8M3.2 12H5M19 12h1.8",
        fill: "M10.6 7h2.8v10h-2.8Z" },
    // the counter: an open card box, one card standing up; the card solid
    prop_indexbox: { d: "M3 11.4h18v9.1H3ZM5 11.4V8.4h6M19 11.4V8.4h-1.4M10 15.8h4",
        fill: "M11.6 3.6h6.2v7h-6.2Z" },
    // the tray: a board with three notes joined by a thread; one note solid
    prop_boardpins: { d: "M2.6 4h18.8v15.6H2.6ZM5.2 7h4.4v3.8H5.2ZM13.6 13.4h5v3.6h-5ZM9.6 9L14 8.4M16.4 10.6V13.4",
        fill: "M14 6.4h4.8v4.2H14Z" }
};

// Delivery city: the loading dock of a parcel firm
var parceldock = {
    // the launcher: three round towers, a tube between them; the middle one solid
    prop_domecity: { d: "M2.6 20.5V12.6Q2.6 9.8 5 9.8Q7.4 9.8 7.4 12.6V20.5M16.6 20.5V11Q16.6 8 19 8Q21.4 8 21.4 11V20.5M7.4 14h1.4M15.2 14h1.4M1.6 20.5h20.8",
        fill: "M8.8 20.5V7.4Q8.8 3.6 12 3.6Q15.2 3.6 15.2 7.4V20.5ZM11.4 1h1.2v3h-1.2Z" },
    // the tool: a parcel tape cutter with its roll; the roll's core and the grip solid
    prop_parcelgun: { d: "M15.4 9.4A6 6 0 1 1 3.4 9.4A6 6 0 1 1 15.4 9.4ZM15.2 10.6L21.4 12.4V15.4L12.6 14.8M21.4 12.4l-1.4-1.6",
        fill: "M11.6 9.4A2.2 2.2 0 1 1 7.2 9.4A2.2 2.2 0 1 1 11.6 9.4ZM11.4 15.6h4.2l1.4 6h-4Z" },
    // the battery: a round power cell in two cups, filling; the cups solid
    prop_ionjar: { d: "M6 6.6V17.4M18 6.6V17.4",
        fill: "M8 2.6h8q3 .2 3 4H5q0-3.8 3-4ZM5 17.4h14q0 3.8-3 4H8q-3-.2-3-4Z", level: "M6 6.6h12v10.8H6Z" },
    // the money: a three-sided fare chip with round corners and a hole; the ring round the hole solid
    prop_farechip: { d: "M10 4.6Q12 1.8 14 4.6L21.4 17.2Q22.6 20.4 19.2 20.5H4.8Q1.4 20.4 2.6 17.2Z",
        fill: "M12 9.8A3.9 3.9 0 1 1 12 17.6A3.9 3.9 0 1 1 12 9.8ZM12 11.9A1.8 1.8 0 1 0 12 15.5A1.8 1.8 0 1 0 12 11.9Z" },
    // the counter: a round window in the wall, a slip on the sill; the slip solid
    prop_slipcounter: { d: "M19.4 10A7.4 7.4 0 1 1 4.6 10A7.4 7.4 0 1 1 19.4 10ZM7.4 8.2h9.2M7.4 11.4h9.2M2.4 20.5H21.6",
        fill: "M8 14.6h8v4.6H8Z" },
    // the tray: two parcels on a cart that floats; the lower parcel solid
    prop_parcelcart: { d: "M8.6 3.6h6.8v5.4H8.6ZM2.6 16.4H20.4V6.4H22.4M6 20h3M14 20h3",
        fill: "M5 9.8h12.6v5.4H5Z" }
};

// Wax on: a garage, a porch and a garden
var porchdojo = {
    // the launcher: a low house with a long porch and one pine; the pine solid
    prop_porchhouse: { d: "M2.4 20.5V12.4H13.4V20.5M1.4 12.4L4.4 8.4H12L14.4 12.4M5.2 20.5V15.4h3.4v5.1M1.4 20.5h21M10.6 15.4h.8",
        fill: "M18.6 2.6L22.4 9.6H20.8L23 15H19.6V20.5H17.6V15H14.4L16.6 9.6H15Z" },
    // the tool: a polishing mitt; its cuff solid
    prop_waxmitt: { d: "M7 15.6V7.4Q7 2.8 11.4 2.8Q15.8 2.8 15.8 7.4V10.4Q17.4 7.6 19.4 8.4Q21.2 9.4 20 11.8L16.8 15.6M9.8 7.2Q12.8 5.8 13 9Q12.6 11.6 10 10.6",
        fill: "M6 16.6h11.8v4.6H6Z" },
    // the battery: a flat round tin of wax, filling; its key on the lid solid
    prop_waxtin: { d: "M3.4 8.6V18Q3.4 20.5 12 20.5Q20.6 20.5 20.6 18V8.6M20.6 8.6A8.6 2.9 0 1 1 3.4 8.6A8.6 2.9 0 1 1 20.6 8.6Z",
        fill: "M10.4 1.6h3.2v3h-3.2ZM8.4 7.6h7.2v2H8.4Z", level: "M3.4 8.6V18Q3.4 20.5 12 20.5Q20.6 20.5 20.6 18V8.6Z" },
    // the money: a small cup on a foot; the foot solid
    prop_trophycup: { d: "M7 3.4h10v5.2Q16.6 13.6 12 14Q7.4 13.6 7 8.6ZM7 5H3.8Q3.8 10 7.6 10.4M17 5H20.2Q20.2 10 16.4 10.4M12 14v3",
        fill: "M7.6 17h8.8v4H7.6Z" },
    // the counter: a pail of fence paint with a brush across it; the brush's bristles solid
    prop_paintpail: { d: "M5.4 10H18.6L17.4 20.5H6.6ZM3 7.4H13.4M5.4 10Q8 13.6 10.4 11.6T18.6 10",
        fill: "M13.4 5.2h3.4v4.4h-3.4ZM16.8 5.8L21.4 5V9.8L16.8 9Z" },
    // the tray: a folded training jacket with its belt round it; the belt solid
    prop_beltfold: { d: "M4 4.4H20V20H4ZM8.4 4.4L12 9.6L15.6 4.4M12 9.6V11.6M12 17V20",
        fill: "M3 12h18v2.6H3ZM10 11.4h4v3.8h-4ZM10.2 15.2h1.5L10.4 19H8.6ZM12.3 15.2h1.5L15.4 19h-1.8Z" }
};

// Temple gong: the yard of an old fighting temple
var templeyard = {
    // the launcher: a gate with a wide curved roof on two posts; the roof solid
    prop_templegate: { d: "M5.4 10.6V20.5M18.6 10.6V20.5M5.4 13.8h13.2M1.8 20.5h20.4",
        fill: "M1 8.6Q5 7.6 6.6 4H17.4Q19 7.6 23 8.6V10.6H1Z" },
    // the tool: a training post; its three arms solid
    prop_trainpost: { d: "M9.4 3H14.6V20.5H9.4ZM5.6 20.5h12.8",
        fill: "M14.6 6H21.4V8.4H14.6ZM2.6 9.4H9.4V11.8H2.6ZM14.6 12.8H20.4V15.2H14.6Z" },
    // the battery: a fire bowl on a foot, filling; its flame solid
    prop_brazier: { d: "M4 9.4H20L17.4 14.6H15L16.6 20.5H7.4L9 14.6H6.6Z",
        fill: "M12.4 1.2Q16.2 4.2 15 8H9Q7.8 5.6 10 4.4Q12 3.2 12.4 1.2Z", level: "M4 9.4H20L17.4 14.6H15L16.6 20.5H7.4L9 14.6H6.6Z" },
    // the money: a cast coin with a square hole; the rim of the hole solid
    prop_templecoin: { d: "M20.8 12A8.8 8.8 0 1 1 3.2 12A8.8 8.8 0 1 1 20.8 12Z",
        fill: "M8.2 8.2H15.8V15.8H8.2ZM10.3 10.3V13.7H13.7V10.3Z" },
    // the counter: a big drum on its stand; the patch in its middle solid
    prop_drumstand: { d: "M18.8 9.4A6.8 6.8 0 1 1 5.2 9.4A6.8 6.8 0 1 1 18.8 9.4ZM7.4 14.6L5.2 20.5M16.6 14.6L18.8 20.5M3.4 20.5h17.2",
        fill: "M14.5 9.4A2.5 2.5 0 1 1 9.5 9.4A2.5 2.5 0 1 1 14.5 9.4Z" },
    // the tray: a broken board on a whole one; the two blocks under them solid
    prop_boardstack: { d: "M2.6 5H10.6L9 7L10.8 8.8H2.6ZM21.4 5H13.8L12.4 7L14 8.8H21.4ZM2.6 11.6H21.4V15.4H2.6Z",
        fill: "M4.6 17.2h4.4v4H4.6ZM15 17.2h4.4v4H15Z" }
};

// Casino heist: what stands between the floor and the vault
var cashcage = {
    // the launcher: a casino's front with four columns; the canopy and the sign over it solid
    prop_casinofront: { d: "M3.4 11V20.5M20.6 11V20.5M9.6 20.5V14.6h4.8v5.9M6.6 11v9.5M17.4 11v9.5M1.4 20.5h21.2",
        fill: "M1.8 7.4H22.2V11H1.8ZM7.6 2.6H16.4V6H7.6Z" },
    // the tool: a stethoscope for the dial; its chest piece and ear tips solid
    prop_stethoscope: { d: "M6 4V8.6A4.4 4.4 0 0 0 14.8 8.6V4M10.4 13V15.8A4.4 4.4 0 0 0 19.2 15.8V13",
        fill: "M21.7 10.8A2.5 2.5 0 1 1 16.7 10.8A2.5 2.5 0 1 1 21.7 10.8ZM4.5 1.8h3v2.4h-3ZM13.3 1.8h3v2.4h-3Z" },
    // the battery: a canvas bag, filling; its two straps solid
    prop_duffel: { d: "M3 10.4Q3 8.4 5 8.4H19Q21 8.4 21 10.4V20H3ZM7.5 8.4V6.4Q7.5 4 10 4H14Q16.5 4 16.5 6.4V8.4",
        fill: "M6.4 8.4h2.2V20H6.4ZM15.4 8.4h2.2V20h-2.2Z", level: "M3 10.4Q3 8.4 5 8.4H19Q21 8.4 21 10.4V20H3Z" },
    // the money: a casino chip; the six blocks on its edge solid
    prop_housechip: { d: "M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12ZM17.2 12A5.2 5.2 0 1 1 6.8 12A5.2 5.2 0 1 1 17.2 12ZM9.8 12h4.4",
        fill: "M10.2 2.6L13.8 2.6L13.8 6.2L10.2 6.2ZM19.24 5.74L21.04 8.86L17.92 10.66L16.12 7.54ZM21.04 15.14L19.24 18.26L16.12 16.46L17.92 13.34ZM13.8 21.4L10.2 21.4L10.2 17.8L13.8 17.8ZM4.76 18.26L2.96 15.14L6.08 13.34L7.88 16.46ZM2.96 8.86L4.76 5.74L7.88 7.54L6.08 10.66Z" },
    // the counter: the cashier's barred window; the tray under it solid
    prop_cashwindow: { d: "M4 3.4H20V20.5H4ZM8 3.4V13M12 3.4V13M16 3.4V13M4 13H20",
        fill: "M8.4 15.4h7.2v3H8.4Z" },
    // the tray: two rows of chips standing on edge in a flat rack; the near row solid
    prop_chiprack: { d: "M2.4 4H21.6V20.5H2.4ZM5.4 7V11M8 7V11M10.6 7V11M13.2 7V11M15.8 7V11M18.6 7V11",
        fill: "M5 13.6H6.6V17.8H5ZM7.6 13.6H9.2V17.8H7.6ZM10.2 13.6H11.8V17.8H10.2ZM12.8 13.6H14.4V17.8H12.8Z" }
};

// Desert blue: what fits into an old van
var roadsidelab = {
    // the launcher: two flat hills and a low sun; the sun solid
    prop_desertmesa: { d: "M1.4 20.5L4.6 12.4H10.4L12.8 20.5M11.8 17L13.6 8.6H19.6L22.6 20.5M1.4 20.5h21.2",
        fill: "M10.4 6A3 3 0 1 1 4.4 6A3 3 0 1 1 10.4 6Z" },
    // the tool: a long rubber glove; its cuff solid
    prop_rubberglove: { d: "M8 17V12.6L4.6 9.6Q3.8 7.6 5.4 7Q7 6.8 8.4 9V4.6Q8.6 3.2 9.8 3.2Q11 3.2 11.2 4.6V8.4M11.2 8V3.8Q11.4 2.4 12.6 2.4Q13.8 2.4 14 3.8V8.6M14 8.4V4.8Q14.2 3.6 15.3 3.6Q16.5 3.6 16.7 4.8V17",
        fill: "M6.6 17h11.6v4.4H6.6Z" },
    // the battery: a bottle of cooking gas, filling; its valve solid
    prop_gasbottle: { d: "M5 11Q5 7.6 9 7.6H15Q19 7.6 19 11V20.5H5ZM7.8 7.6V4.2H16.2V7.6",
        fill: "M10.4 2.2h3.2v5.4h-3.2Z", level: "M5 11Q5 7.6 9 7.6H15Q19 7.6 19 11V20.5H5Z" },
    // the money: a roll of notes; the band round it solid
    prop_noteroll: { d: "M5 7.6H18A2.8 4.4 0 1 1 18 16.4H5Q2.6 15 2.6 12Q2.6 9 5 7.6ZM18 7.6A2.8 4.4 0 0 0 18 16.4M18 10.6a1 1.5 0 1 1 0 2.8",
        fill: "M7.6 7h3.8v10H7.6Z" },
    // the counter: a cool box; its lid and handle solid
    prop_coolbox: { d: "M3.4 9.8H20.6V20.5H3.4ZM8.6 14.6h6.8",
        fill: "M2 5.6H22V9.8H2ZM9 2.6h6v1.8H9Z" },
    // the tray: a sheet of glass on a tray, cracked from one corner; the broken-out piece solid
    prop_glasstray: { d: "M4 4H20V16H4ZM20 9.4L13.4 10.4L9.6 16M13.4 10.4L10.6 4M5 18.4L8.4 20.8H4ZM13 18.6h4l1.6 2.2h-4.4Z",
        fill: "M15.4 11.8L18.4 11.4V14.4H13.6Z" }
};

// Precinct nine: a squad room that never closes
var squadroom = {
    // the launcher: a station house with steps and a blank sign over the door; the cornice and the sign solid
    prop_stationhouse: { d: "M4.2 8.4V20.5M19.8 8.4V20.5M9 20.5V14.4h6v6.1M12 14.4v6.1M1.8 20.5h20.4",
        fill: "M2.4 4H21.6V8.4H2.4ZM8 10.4h8v2.4H8Z" },
    // the tool: a metal whistle; its pea and its ring solid
    prop_whistle: { d: "M2.6 8.4H14.6A5.9 5.9 0 1 1 8.8 15.4L8.6 13H2.6Z",
        fill: "M16.7 14.3A2.1 2.1 0 1 1 12.5 14.3A2.1 2.1 0 1 1 16.7 14.3ZM12.6 3.6h4.4v3h-4.4Z" },
    // the battery: a water cooler, its bottle filling; the tap solid
    prop_watercooler: { d: "M7 3H17V9L14.8 11.4H9.2L7 9ZM6 11.4H18V20.5H6Z",
        fill: "M10.4 14h3.2v3.4h-3.2Z", level: "M7 3H17V9L14.8 11.4H9.2L7 9Z" },
    // the money: a coin for the parking meter; the arrow on it solid
    prop_metercoin: { d: "M20.8 12A8.8 8.8 0 1 1 3.2 12A8.8 8.8 0 1 1 20.8 12ZM7 9.4l-1.4-1M17 9.4l1.4-1",
        fill: "M12 5.8L15.6 11H13.3V17.8H10.7V11H8.4Z" },
    // the counter: a board on legs, two photos joined by a line; the photos solid
    prop_caseboard: { d: "M3 3.4H21V15.4H3ZM6.4 15.4L5 21M17.6 15.4L19 21M9.6 8.2L14.4 10.6",
        fill: "M5.2 5.8h4.4v4.4H5.2ZM14.4 8.6h4.4V13h-4.4Z" },
    // the tray: a clear bag with a key in it; its sealed strip solid
    prop_evidencebag: { d: "M5 7.4V20.5H19V7.4M11.3 14.2A2.1 2.1 0 1 1 7.1 14.2A2.1 2.1 0 1 1 11.3 14.2ZM11.3 14.2H16.4M14.6 14.2v2.4",
        fill: "M3.8 3.2H20.2V7.4H3.8Z" }
};

// Flight deck: between the ready room and the catapult
var readyroom = {
    // the launcher: a ship's tower on its flat deck, windows all along it; the deck solid
    prop_deckisland: { d: "M11 14V9H19.6V14M12.6 9V5.6H18V9M14.4 7.3h1.8M16.6 5.6V2.4h3.4",
        fill: "M1.2 14H22.8L20.8 17.6H16.6L15.2 20.4H5.2Z" },
    // the tool: a pair of ear defenders with a microphone; the cups solid
    prop_eardefender: { d: "M4.8 12A7.3 7.3 0 0 1 19.2 12M19 18.4Q18 21 13.6 21",
        fill: "M2.6 11.4H7.2V18.6H4.6Q2.6 18.6 2.6 16.6ZM16.8 11.4H21.4V16.6Q21.4 18.6 19.4 18.6H16.8Z" },
    // the battery: a jet's drop tank, filling; its rack and tail fins solid
    prop_droptank: { d: "M6 7.6Q1.4 9.6 1.4 13Q1.4 16.4 6 18.4H17.4Q22.6 16 22.6 13Q22.6 10 17.4 7.6Z",
        fill: "M8.4 3h8v2.2H15V7.6H10V5.2H8.4Z", level: "M6 7.6Q1.4 9.6 1.4 13Q1.4 16.4 6 18.4H17.4Q22.6 16 22.6 13Q22.6 10 17.4 7.6Z" },
    // the money: a token for the mess, a mug on it; the mug solid
    prop_messtoken: { d: "M20.8 12A8.8 8.8 0 1 1 3.2 12A8.8 8.8 0 1 1 20.8 12Z",
        fill: "M7.4 8H13.8V16.2H7.4ZM13.8 9.4H17.2V14.6H13.8V13H15.6V11H13.8Z" },
    // the counter: the table model of the deck; its two small planes solid
    prop_decktable: { d: "M2.4 15.4L7 6H21.6L18.4 15.4ZM2.4 15.4V19H18.4L21.6 9.6V6M18.4 15.4V19",
        fill: "M8 13.4L9.6 9.4L11.2 13.4ZM13 11.8L14.6 7.8L16.2 11.8Z" },
    // the tray: a locker with two doors; its feet solid
    prop_gearlocker: { d: "M4 3.4H20V20.5H4ZM12 3.4V20.5M6.6 6.4h2.8M6.6 8.8h2.8M14.6 6.4h2.8M14.6 8.8h2.8M10 13v1.8M14 13v1.8",
        fill: "M5 21h3.4v1.4H5ZM15.6 21H19v1.4h-3.4Z" }
};

// Natural twenty: what lies on the table and in the pack
var tavernkit = {
    // the launcher: a round-topped plank door in a stone frame; its hinges and ring solid
    prop_dungeondoor: { d: "M4 20.5V10A8 8 0 0 1 20 10V20.5ZM9.4 3V20.5M14.6 3V20.5M1.8 20.5h20.4",
        fill: "M4 8.4H11.6V10.6H4ZM4 15.4H11.6V17.6H4ZM16 12.4h2.6v3.2H16Z" },
    // the tool: an axe with two blades on a long haft; the blades solid
    prop_twinaxe: { d: "M12 2V22M10 19h4",
        fill: "M10.8 4.6V13.4Q7.4 12.2 4.2 15.4Q1.4 9 4.2 2.6Q7.4 5.8 10.8 4.6ZM13.2 4.6V13.4Q16.6 12.2 19.8 15.4Q22.6 9 19.8 2.6Q16.6 5.8 13.2 4.6Z" },
    // the battery: a round-bellied draught, filling; its cork solid
    prop_healingdraught: { d: "M10 5.6V9.2A6.2 6.2 0 1 0 14 9.2V5.6ZM8.8 5.6H15.2",
        fill: "M10 1.8h4v2.6h-4Z", level: "M10 5.6V9.2A6.2 6.2 0 1 0 14 9.2V5.6Z" },
    // the money: a struck coin with a crown of rays; the crown solid
    prop_goldpiece: { d: "M20.8 12A8.8 8.8 0 1 1 3.2 12A8.8 8.8 0 1 1 20.8 12Z",
        fill: "M7 14.8V8.8L9.6 11.2L12 7L14.4 11.2L17 8.8V14.8Z" },
    // the counter: a standing screen in three leaves; the seal on the middle one solid
    prop_mastersscreen: { d: "M1.8 7.4L8 5V18.6L1.8 21ZM8 5H16V18.6H8ZM16 5L22.2 7.4V21L16 18.6",
        fill: "M14.3 11.6A2.3 2.3 0 1 1 9.7 11.6A2.3 2.3 0 1 1 14.3 11.6Z" },
    // the tray: an iron-bound chest; its lock and bands solid
    prop_lootchest: { d: "M3 11H21V20H3ZM3 11Q3 4.8 8 4.8H16Q21 4.8 21 11",
        fill: "M6 5.4h2V20H6ZM16 5.4h2V20h-2ZM10.4 9.6h3.2V14h-3.2Z" }
};

// Tower on Christmas Eve: behind the walls of an office tower
var serviceshaft = {
    // the launcher: a lift with its doors a hand apart; the two arrows over them solid
    prop_liftdoors: { d: "M4 8.4H20V21H4ZM10.8 8.4V21M13.2 8.4V21M1.8 21h20.4",
        fill: "M8.4 1.8L11 5.8H5.8ZM15.6 5.8L13 1.8H18.2Z" },
    // the tool: a two-way radio; its aerial and speaker solid
    prop_radiohandset: { d: "M6.4 7.4H16.4V21H6.4ZM9 18h4.8",
        fill: "M13 1.4h2.2v6H13ZM8.6 9.8H14.2V11.2H8.6ZM8.6 12.4H14.2V13.8H8.6Z" },
    // the battery: a drum of emergency light fuel, filling; its cap solid
    prop_detonatorcell: { d: "M5 5.6H19V20.5H5ZM5 10.4H19M5 15.6H19",
        fill: "M8 2.6h4.4v3H8Z", level: "M5 5.6H19V20.5H5Z" },
    // the money: a sheaf of papers in a band; the band solid
    prop_bearerbond: { d: "M4 4.4H17.4V18.4H4ZM17.4 7H20V21H6.6V18.4M7 8h3.6",
        fill: "M4 11.4H17.4V14.6H4Z" },
    // the counter: a desk with three screens; the desk solid
    prop_securitydesk: { d: "M3 4H9V9.6H3ZM9 4H15V9.6H9ZM15 4H21V9.6H15ZM12 9.6V13",
        fill: "M1.8 13H22.2V16H20.4V20.8H17.8V16H6.2V20.8H3.6V16H1.8Z" },
    // the tray: a long kit bag with two handles; the bands round it solid
    prop_duffelbag: { d: "M5 9H19Q22 9 22 12V17Q22 20 19 20H5Q2 20 2 17V12Q2 9 5 9ZM7.6 9Q7.6 4.4 12 4.4Q16.4 4.4 16.4 9",
        fill: "M6.2 9h2.8V20H6.2ZM15 9h2.8V20H15Z" }
};

// We all float: a small town in the rain
var oldtown = {
    // the launcher: a narrow old house with a crooked roof; the boards across its door solid
    prop_boardedhouse: { d: "M4.6 20.5V10.4L12 3.4L19.4 10.4V20.5ZM9 20.5V13.6h6v6.9M2.6 20.5h18.8",
        fill: "M7 14.2L17 15.8L16.8 17.6L6.8 16ZM10.6 8h2.8v2.8h-2.8Z" },
    // the tool: a forked stick with its rubber; the leather patch solid
    prop_slingshot: { d: "M12 21V13.6M12 13.6Q6.6 12.4 6.6 6.4M12 13.6Q17.4 12.4 17.4 6.4M6.6 6.4Q8 10 10.4 9.4M17.4 6.4Q16 10 13.6 9.4",
        fill: "M10 8.2h4v2.6h-4ZM5.2 3h2.8v3.4H5.2ZM16 3h2.8v3.4H16Z" },
    // the battery: a hand torch standing on end, its tube filling; the lamp head solid
    prop_pockettorch: { d: "M8.4 9.4H15.6V21.6H8.4Z",
        fill: "M5 2.4H19V5L15.6 9.4H8.4L5 5Z", level: "M8.4 9.4H15.6V21.6H8.4Z" },
    // the money: a fairground token with a balloon on it; the balloon solid
    prop_balloontoken: { d: "M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12ZM12 14.4Q10.6 15.8 12 17.2Q13 18.2 12.2 19",
        fill: "M12 5.6A3.7 3.9 0 0 1 13 13L13.8 14.6H10.2L11 13A3.7 3.9 0 0 1 12 5.6Z" },
    // the counter: a bicycle leant at the shop; its saddle and grips solid
    prop_kidsbike: { d: "M9.2 16A3.8 3.8 0 1 1 1.6 16A3.8 3.8 0 1 1 9.2 16ZM22.4 16A3.8 3.8 0 1 1 14.8 16A3.8 3.8 0 1 1 22.4 16ZM5.4 16L9 9.6H16.4L11.6 16H5.4M8.2 7L11.6 16M18.6 16L15.8 6.4",
        fill: "M5.8 5.4h5V7.6h-5ZM13.4 4.6h5.4v2.2h-5.4Z" },
    // the tray: a wire basket with a folded map in it; the map solid
    prop_bikebasket: { d: "M3.4 9.4H20.6L18.6 20H5.4ZM8 9.4L8.8 20M16 9.4L15.2 20M12 9.4V20M4.4 14.6H19.6",
        fill: "M7 3.4L11 5L15 3.4L17.4 4.6V8H7Z" }
};

// Arena sand: under the stands and out into the light
var pithall = {
    // the launcher: two rows of arches, one corner fallen; the ground under it solid
    prop_arcadewall: { d: "M3 18.6V4H13.4L15.4 7L18 7.6L21 11V18.6M6 18.6V14.4a2 2 0 0 1 4 0v4.2M14 18.6V14.4a2 2 0 0 1 4 0v4.2M6 10.4V8.8a2 2 0 0 1 4 0v1.6",
        fill: "M1.8 18.6H22.2V21H1.8Z" },
    // the tool: a short broad blade, point down; grip and guard solid
    prop_shortblade: { d: "M8.8 10H15.2V17L12 21.6L8.8 17ZM12 10v7",
        fill: "M10.6 2h2.8v5.4h-2.8ZM6.4 7.4H17.6V10H6.4Z" },
    // the battery: a jar with two handles, filling; its mouth solid
    prop_wateramphora: { d: "M9.6 5.4V8.4Q6 10.4 6.4 14.4Q7 18.4 10.4 21H13.6Q17 18.4 17.6 14.4Q18 10.4 14.4 8.4V5.4ZM9.6 6Q5 5.4 6.6 10.4M14.4 6Q19 5.4 17.4 10.4",
        fill: "M8.4 2.6h7.2v2.8H8.4Z", level: "M9.6 5.4V8.4Q6 10.4 6.4 14.4Q7 18.4 10.4 21H13.6Q17 18.4 17.6 14.4Q18 10.4 14.4 8.4V5.4Z" },
    // the money: a way-in token of bone, a flat tag cut to a point, a hole in it for the cord; the tag solid, the hole open
    prop_bonetoken: { d: "M9 5H21.6V19H9L2.4 12Z",
        fill: "M9 5H21.6V19H9L2.4 12ZM11.9 12A2.3 2.3 0 1 1 7.3 12A2.3 2.3 0 1 1 11.9 12Z" },
    // the counter: the seat of honour under a flat roof on two posts; the seat solid
    prop_boxseat: { d: "M4 7.4V20.5M20 7.4V20.5M2.6 7.4H21.4L19.4 3.6H4.6ZM1.8 20.5h20.4",
        fill: "M8.4 10.4h2.2v4.2h5v5.9h-2v-2.6H10.4v2.6h-2Z" },
    // the tray: a rack with a shield and two spears; the shield solid
    prop_weaponrack: { d: "M2.6 9H21.4M2.6 16.4H21.4M4.4 20.8V6M19.6 20.8V6M4.4 6l-1.2-2.4L4.4 1.6L5.6 3.6ZM19.6 6l-1.2-2.4L19.6 1.6L20.8 3.6Z",
        fill: "M17 12.6A5 5 0 1 1 7 12.6A5 5 0 1 1 17 12.6Z" }
};

// Biscuits with the boss: a small club's boot room
var bootroom = {
    // the launcher: a small stand with a pitched roof and three steps; the roof solid
    prop_terracestand: { d: "M4 9V20.5H20V9M4 17h5v-3.4h5V11h6",
        fill: "M1.8 9L4 4.4H20L22.2 9Z" },
    // the tool: a clipboard with a pitch on it; the clip solid
    prop_tacticsboard: { d: "M4.6 4.6H19.4V21H4.6ZM4.6 12.8H19.4M14.6 12.8A2.6 2.6 0 1 1 9.4 12.8A2.6 2.6 0 1 1 14.6 12.8ZM9 21v-2.4h6V21",
        fill: "M8.6 2.2h6.8v4H8.6Z" },
    // the battery: a sports bottle, filling; its cap and spout solid
    prop_drinkscrate: { d: "M7.4 9H16.6V21H7.4ZM7.4 13Q9.4 14.4 7.4 16M16.6 13Q14.6 14.4 16.6 16",
        fill: "M10.6 1.8h2.8v2.8H16V7.6H8V4.6h2.6Z", level: "M7.4 9H16.6V21H7.4Z" },
    // the money: a raffle ticket with a stub; the stub solid
    prop_raffleticket: { d: "M9.4 6.4H22V10.2A1.9 1.9 0 0 0 22 13.8V17.6H9.4M13 10.4h5M13 13.6h3.4",
        fill: "M2 6.4H7.6V17.6H2V13.8A1.9 1.9 0 0 0 2 10.2Z" },
    // the counter: a mug of tea; the tag of its teabag solid
    prop_staffmug: { d: "M4 7H17V17.4Q17 20.6 13.8 20.6H7.2Q4 20.6 4 17.4ZM17 9.6H19Q21.6 9.6 21.6 12.4Q21.6 15.4 19 15.4H17M9.4 7V11M8 4.4V2.4M12.6 4.4V2.4",
        fill: "M7.4 11h4V15.6h-4Z" },
    // the tray: a bench with a peg rail over it; the two shirts on the pegs solid
    prop_kitbench: { d: "M2.6 4H21.4M2.6 15.4H21.4M5 15.4V20.8M19 15.4V20.8",
        fill: "M4 6.4L6 5.4H9L11 6.4V9H9.6V12.6H5.4V9H4ZM13 6.4L15 5.4h3L20 6.4V9h-1.4v3.6h-4.2V9H13Z" }
};

// Mate in two: a chess club's back room
var chessclub = {
    // the launcher: a folding board standing open; its dark squares solid
    prop_foldingboard: { d: "M3 5L12 7V20L3 18ZM21 5L12 7V20L21 18Z",
        fill: "M3 5L7.5 6V12.5L3 11.5ZM7.5 12.5L12 13.5V20L7.5 19ZM12 7L16.5 6V12.5L12 13.5ZM16.5 12.5L21 11.5V18L16.5 19Z" },
    // the tool: a low clock with two plain dials; its two buttons solid
    prop_tourneyclock: { d: "M2.4 8H21.6V19.6H2.4ZM10.9 13.8A3.5 3.5 0 1 1 3.9 13.8A3.5 3.5 0 1 1 10.9 13.8ZM20.1 13.8A3.5 3.5 0 1 1 13.1 13.8A3.5 3.5 0 1 1 20.1 13.8ZM7.4 11.8v2l1.4 1M16.6 11.8v2",
        fill: "M5.4 4.4h4V7.2h-4ZM14.6 5.6h4V7.2h-4Z" },
    // the battery: a round kettle with a tap, filling; its lid and foot solid
    prop_teasamovar: { d: "M7 7.4H17Q19.4 12 16.4 17.4H7.6Q4.6 12 7 7.4ZM17.6 13.6H21.4V16M5.6 9.4L3.4 8.4M18.4 9.4L20.6 8.4",
        fill: "M8.4 4.4h7.2V6.4H8.4ZM11 2h2v2.4h-2ZM7.4 18.4H16.6V21.4H7.4Z", level: "M7 7.4H17Q19.4 12 16.4 17.4H7.6Q4.6 12 7 7.4Z" },
    // the money: a small pawn; its foot and collar solid
    prop_brasspawn: { d: "M15.6 6.4A3.6 3.6 0 1 1 8.4 6.4A3.6 3.6 0 1 1 15.6 6.4ZM10.4 12.4Q10.2 15.4 7.8 17.8H16.2Q13.8 15.4 13.6 12.4",
        fill: "M8.6 10.2h6.8v2.2H8.6ZM6 17.8H18V21.2H6Z" },
    // the counter: a table with two chairs; the board on it solid
    prop_clubtable: { d: "M5.4 11H18.6M12 11V20M8.6 20h6.8M2 8V20M2 14.4H6V20M22 8V20M22 14.4H18V20",
        fill: "M7.4 8.2h9.2V11H7.4Z" },
    // the tray: an open box with a sliding lid; the heads of three pieces solid
    prop_piecebox: { d: "M3 11.4H21V20H3ZM3 15.6H21M10.4 17.8h3.2",
        fill: "M9.2 8.2A2.2 2.2 0 1 1 4.8 8.2A2.2 2.2 0 1 1 9.2 8.2ZM14.2 7.2A2.2 2.2 0 1 1 9.8 7.2A2.2 2.2 0 1 1 14.2 7.2ZM19.2 8.2A2.2 2.2 0 1 1 14.8 8.2A2.2 2.2 0 1 1 19.2 8.2ZM1.8 10.2H22.2V11.8H1.8Z" }
};

// Wood for wheat: a young town by the sea
var harbourtown = {
    // the launcher: a gate between two stake walls; the cross beams solid
    prop_palisadegate: { d: "M3 20.5V8L5 5L7 8V20.5M17 20.5V8L19 5L21 8V20.5M9.4 20.5V11.4H14.6V20.5M1.8 20.5h20.4",
        fill: "M1.8 10.4H8.2V12.6H1.8ZM15.8 10.4H22.2V12.6H15.8ZM7 7.4H17V9.8H7Z" },
    // the tool: a mason's trowel; its handle solid
    prop_claytrowel: { d: "M12 2L17.4 12.4H6.6ZM12 12.4V15.4",
        fill: "M10.4 15.4h3.2V22h-3.2Z" },
    // the battery: a round store with a pointed roof, filling; the roof solid
    prop_grainsilo: { d: "M6 9.4H18V21H6ZM9.6 21V17h4.8v4",
        fill: "M4.4 9.4L12 2.4L19.6 9.4Z", level: "M6 9.4H18V21H6Z" },
    // the money: a sheaf tied in the middle; the tie solid
    prop_sheaftoken: { d: "M9.4 11.4Q5.4 8 5 3.4L8.4 5L10 2.6L12 4.6L14 2.6L15.6 5L19 3.4Q18.6 8 14.6 11.4ZM9.4 14.6L5.6 20.8H18.4L14.6 14.6M12 6.4V11M9.4 7.6L10.4 11M14.6 7.6L13.6 11",
        fill: "M7.8 11.4h8.4v3.2H7.8Z" },
    // the counter: a market stall on two posts; its goods solid
    prop_harbourstall: { d: "M4 20.5V8.4M20 20.5V8.4M2.4 8.4L5 4H19L21.6 8.4ZM4 14.4H20M1.8 20.5h20.4",
        fill: "M6.4 11.4h3.4v3H6.4ZM11 10.4h2.8v4H11ZM15 12h3v2.4h-3Z" },
    // the tray: a wooden harbour crane; the load on its hook solid
    prop_cargocrane: { d: "M7 20.5V4L20 7.4M7 9L14 5.8M7 12.4L11 20.5M7 12.4L3 20.5M1.8 20.5h20.4M18 7V12",
        fill: "M15 12h6v5.4h-6Z" }
};

// Chrome and coffee: a yard of war machines
var warrigyard = {
    // the launcher: a gate of welded sheets, half open; its spikes solid
    prop_scrapgate: { d: "M3 9H11V20.5H3ZM13 9.8L20.6 8.4V21L13 20.5ZM3 14.6H11M13 15h7.6",
        fill: "M3 8L4.4 3.4L5.8 8ZM6.6 8L8 3.4L9.4 8ZM14 8.6L15.4 3.8L16.6 8.2ZM17.6 8L19 3.4L20.2 7.6Z" },
    // the tool: long cutters; the jaws solid
    prop_boltcutter: { d: "M9.6 9L5 21.4M14.4 9L19 21.4M9.6 9H14.4",
        fill: "M11.4 1.8V9H8.4Q7.4 4.4 11.4 1.8ZM12.6 1.8V9H15.6Q16.6 4.4 12.6 1.8Z" },
    // the battery: a ribbed drum, filling; its bung solid
    prop_fueldrum: { d: "M5 4.6H19V21H5ZM5 10H19M5 15.6H19",
        fill: "M7.4 2.2h3.8v2.4H7.4Z", level: "M5 4.6H19V21H5Z" },
    // the money: a bottle cap bent round; the star of dents in it solid
    prop_bulletcap: { d: "M19.8 12L20.69 14.33L18.75 15.9L18.36 18.36L15.9 18.75L14.33 20.69L12 19.8L9.67 20.69L8.1 18.75L5.64 18.36L5.25 15.9L3.31 14.33L4.2 12L3.31 9.67L5.25 8.1L5.64 5.64L8.1 5.25L9.67 3.31L12 4.2L14.33 3.31L15.9 5.25L18.36 5.64L18.75 8.1L20.69 9.67Z",
        fill: "M12 7.4L13.41 10.59L16.6 12L13.41 13.41L12 16.6L10.59 13.41L7.4 12L10.59 10.59Z" },
    // the counter: one broad war drum on its stand with two sticks; the skin solid
    prop_drumrig: { d: "M3.4 10.4H20.6V15.4Q12 20.4 3.4 15.4ZM7.4 17.6L5.4 21.4M16.6 17.6L18.6 21.4M7.6 11.2L10 16.4L12.4 11.4L14.8 16.4L17 11.2M6.4 5.6L11 2.4M17.6 5.6L13 2.4",
        fill: "M2.6 7.2H21.4V10H2.6Z" },
    // the tray: a roll of tools laid open; the spanners in it solid
    prop_toolroll: { d: "M2.4 6H21.6V19.4H2.4ZM2.4 12.4H21.6",
        fill: "M5 8.4h2.4v8.4H5ZM10.8 8.4h2.4v8.4h-2.4ZM16.6 8.4H19v8.4h-2.4Z" }
};

// By order of the barista: a yard by the canal
var canalworks = {
    // the launcher: a brick arch with double doors; the keystone and hinges solid
    prop_yardarch: { d: "M4 20.5V11A8 8 0 0 1 20 11V20.5M7 20.5V11.6A5 5 0 0 1 17 11.6V20.5M12 6.6V20.5M1.8 20.5h20.4",
        fill: "M10.6 1.6h2.8L13 5.4h-2ZM7 13h3v1.8H7ZM14 13h3v1.8h-3Z" },
    // the tool: a smith's hammer; its head solid
    prop_smithhammer: { d: "M12 9V22",
        fill: "M4.6 2.6H15.4L20 5V6.6L15.4 9H4.6Z" },
    // the battery: a hanging gas lamp, its glass filling; its hood and ring solid
    prop_gasmantle: { d: "M7 10H17L15.4 19.4H8.6ZM12 1.6V4.6M12 17.4Q9.8 15.4 12 12.6Q14.2 15.4 12 17.4Z",
        fill: "M4.4 9L8.6 4.6H15.4L19.6 9V10H4.4ZM9.6 20h4.8v1.8H9.6Z", level: "M7 10H17L15.4 19.4H8.6Z" },
    // the money: a paper slip with a torn foot; the stamp on it solid
    prop_racingslip: { d: "M5 3H19V20L16.6 18.4L14.4 20L12 18.4L9.6 20L7.4 18.4L5 20ZM8 7h8M8 10.4h4",
        fill: "M16.8 13.6A2.2 2.2 0 1 1 12.4 13.6A2.2 2.2 0 1 1 16.8 13.6Z" },
    // the counter: a pub's snug, its window hatch open; the shelf solid
    prop_snugbar: { d: "M3.4 3H20.6V20.5H3.4ZM7 6H17V12H7ZM12 6V12M6.4 15.4V20.5M17.6 15.4V20.5M12 15.4V20.5",
        fill: "M4.6 12.4H19.4V15H4.6Z" },
    // the tray: a broad scoop of coal; the coals solid
    prop_coalscoop: { d: "M2.4 11.4H16.4L14.4 19.4H4.4ZM16 13.4L22 10.4",
        fill: "M4.4 10.4L6.4 6.8L9 8L11.6 5.8L14.4 10.4Z" }
};

// Yellow and black: a garden in the snow
var snowgarden = {
    // the launcher: a low garden gate under a roof; the roof solid
    prop_gardengate: { d: "M5 20.5V8.4M19 20.5V8.4M8 20.5V11.4H16V20.5M12 11.4V20.5M1.8 20.5h20.4",
        fill: "M1.8 8.4Q7 7 12 3Q17 7 22.2 8.4V9.6H1.8Z" },
    // the tool: a whetstone on its block; the stone solid
    prop_whetstone: { d: "M4 13.4H20V19H4ZM7 19V21M17 19V21M6 5.6L18 3.4",
        fill: "M5.4 9H18.6V12.4H5.4Z" },
    // the battery: a barrel of rain water, filling; the ladle on it solid
    prop_snowbarrel: { d: "M5.6 8.4H18.4Q20 14 18.4 20.6H5.6Q4 14 5.6 8.4ZM5 12H19M5 17H19",
        fill: "M3 5.4H15V7.2H3ZM15 4.4h4.4v3.8H15Z", level: "M5.6 8.4H18.4Q20 14 18.4 20.6H5.6Q4 14 5.6 8.4Z" },
    // the money: a round coin with a square hole; the hole's rim solid
    prop_piercedcoin: { d: "M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12Z",
        fill: "M7.8 7.8H16.2V16.2H7.8ZM10.2 10.2V13.8H13.8V10.2Z" },
    // the counter: a low table with a pot and a cup; the pot solid
    prop_lowtable: { d: "M2.6 15H21.4M5 15V20M19 15V20M15.4 11.4H19V15H15.4ZM11.8 11L14 9.6",
        fill: "M5.4 10.4Q5.4 8 8.6 8T11.8 10.4V15H5.4ZM7.6 6h2V7.4h-2Z" },
    // the tray: a lacquer tray with two rolled letters; the cords round them solid
    prop_scrolltray: { d: "M2.4 17H21.6L20 20.6H4ZM4.4 9.4H19.6V12.6H4.4ZM5.4 13.4H18.6V16.4H5.4Z",
        fill: "M10.6 9h2.8v4h-2.8ZM8 13h2.4v4H8Z" }
};

// Full house roast: a card room under green lamps
var cardroom = {
    // the launcher: a padded double door; its round handles solid
    prop_paddeddoor: { d: "M4 20.5V3H20V20.5M12 3V20.5M6.4 6L9.6 9.2M9.6 6L6.4 9.2M14.4 6L17.6 9.2M17.6 6L14.4 9.2M6.4 15L9.6 18.2M9.6 15L6.4 18.2M14.4 15L17.6 18.2M17.6 15L14.4 18.2M1.8 20.5h20.4",
        fill: "M11.1 12A1.3 1.3 0 1 1 8.5 12A1.3 1.3 0 1 1 11.1 12ZM15.5 12A1.3 1.3 0 1 1 12.9 12A1.3 1.3 0 1 1 15.5 12Z" },
    // the tool: a dealing shoe, one card half out; that card solid
    prop_dealingshoe: { d: "M9 6H21V18H6ZM12.4 6L9.8 18M15.6 6L13.4 18",
        fill: "M1.6 14.4L8.2 12.6L7 17.6L1.6 19.4Z" },
    // the battery: a wide lamp over the table, its shade filling; the knob solid
    prop_tablelight: { d: "M3 15L7.6 7H16.4L21 15ZM12 1.8V4.6",
        fill: "M10 4.4h4V7h-4ZM9 16h6a3 3 0 0 1 -6 0Z", level: "M3 15L7.6 7H16.4L21 15Z" },
    // the money: a flat plaque with a rim; the diamond in it solid
    prop_tableplaque: { d: "M2.4 6.4H21.6V17.6H2.4Z",
        fill: "M12 8.4L15.6 12L12 15.6L8.4 12ZM4.6 8.6h1.6v6.8H4.6ZM17.8 8.6h1.6v6.8h-1.6Z" },
    // the counter: an oval card table on one foot; its cards solid
    prop_ovaltable: { d: "M2.4 10.4A9.6 3.8 0 0 1 21.6 10.4A9.6 3.8 0 0 1 2.4 10.4ZM12 14.2V20M7.4 20.5h9.2",
        fill: "M8 9L11 8.4L11.6 10.6L8.6 11.2ZM13.4 9.4h3.2v2.2h-3.2Z" },
    // the tray: an open case; the rows of chips in it solid
    prop_chipcase: { d: "M3 11H21V20.5H3ZM4.6 11L6.4 4H17.6L19.4 11",
        fill: "M5.4 13.4h3v5h-3ZM10.5 13.4h3v5h-3ZM15.6 13.4h3v5h-3Z" }
};

// Toss a coin: a village at the edge of a bog
var bogvillage = {
    // the launcher: a hut on two stilts over the water, its door to the front; the roof solid
    prop_stilthut: { d: "M5.6 9.4V16H18.4V9.4M6.6 16V20.6M17.4 16V20.6M10.2 16V11.6h3.6V16M3.4 16H20.6M9.4 20.6q1.3 -1.4 2.6 0t2.6 0",
        fill: "M2.6 9.4L12 2.2L21.4 9.4Z" },
    // the tool: a dagger, point down; its grip solid
    prop_silverdagger: { d: "M9.6 9.4H14.4L12 22ZM6 8.2H18M12 9.4V18",
        fill: "M10.6 2h2.8V7.4h-2.8Z" },
    // the battery: a round bottle, filling; its stopper solid
    prop_herbphial: { d: "M9.8 5.4V9Q5 11 5 15.4Q5 20.8 12 20.8T19 15.4Q19 11 14.2 9V5.4Z",
        fill: "M9.2 2h5.6v2.8H9.2Z", level: "M9.8 5.4V9Q5 11 5 15.4Q5 20.8 12 20.8T19 15.4Q19 11 14.2 9V5.4Z" },
    // the money: four silver coins in a leaning pile; the top one solid
    prop_silvermark: { d: "M4.6 9.4V12.4A7 2.4 0 0 0 18.6 12.4V9.4M5.8 13.4V16.2A7 2.4 0 0 0 19.8 16.2V13.2M4.8 17.2V19.4A7 2.4 0 0 0 18.8 19.4V17.6",
        fill: "M4.6 7.6A7 2.8 0 0 1 18.6 7.6A7 2.8 0 0 1 4.6 7.6Z" },
    // the counter: a drying rack, three bunches hanging; the bunches solid
    prop_herbrack: { d: "M3 20.5V3.4M21 20.5V3.4M1.8 5.4H22.2M7 5.4V8M12 5.4V8M17 5.4V8M1.4 20.5h3.2M19.4 20.5h3.2",
        fill: "M7 8L9 14L7 16L5 14ZM12 8L14.2 15L12 17.4L9.8 15ZM17 8L19 14L17 16L15 14Z" },
    // the tray: two bags joined over a saddle bow; their flaps solid
    prop_pannierpair: { d: "M3 10H10V19.4H3ZM14 10H21V19.4H14ZM6.5 8Q12 1 17.5 8",
        fill: "M2.4 8.4H10.6V12.4L6.5 14.4L2.4 12.4ZM13.4 8.4H21.6V12.4L17.5 14.4L13.4 12.4Z" }
};

// Pod bay brew: a white ship on a long journey
var pearlship = {
    // the launcher: a six-sided corridor, seen along it; the door at its end solid
    prop_sixhatch: { d: "M7 2.6H17L22 12L17 21.4H7L2 12ZM7 2.6L9.4 7M17 2.6L14.6 7M22 12H17.2M2 12H6.8M17 21.4L14.6 17M7 21.4L9.4 17",
        fill: "M9.4 7H14.6L17.2 12L14.6 17H9.4L6.8 12Z" },
    // the tool: a hand lamp on its charging clip, lying ready; its glass solid
    prop_panelkey: { d: "M2.6 8.6H14.6L18 6V18L14.6 15.4H2.6ZM6 15.4V19.4H11V15.4",
        fill: "M19.2 6.4H21.8V17.6H19.2Z" },
    // the battery: a long rounded capsule, filling; its foot solid
    prop_sleeppod: { d: "M7 2.4H17Q19 2.4 19 5V16Q19 18.6 17 18.6H7Q5 18.6 5 16V5Q5 2.4 7 2.4ZM8.4 6.4h7.2",
        fill: "M8 19.6h8V22H8Z", level: "M7 2.4H17Q19 2.4 19 5V16Q19 18.6 17 18.6H7Q5 18.6 5 16V5Q5 2.4 7 2.4Z" },
    // the money: a card with one corner off; its punched holes solid
    prop_punchedcard: { d: "M5.4 5H21.6V19H2.4V8Z",
        fill: "M6 10h1.8v3H6ZM9.6 13h1.8v3H9.6ZM13.2 8h1.8v3h-1.8ZM16.8 12.4h1.8v3h-1.8Z" },
    // the counter: a straight desk under two slanted screens; the screens solid
    prop_ringconsole: { d: "M2 13.4H22V16.6H2ZM5 16.6V21M19 16.6V21M8.4 13.4L8 11M15.6 13.4L16 11",
        fill: "M3.4 4H10.6V10.4H4.4ZM13.4 4H20.6L19.6 10.4H13.4Z" },
    // the tray: a flat tray with four wells and straws; the wells solid
    prop_strawtray: { d: "M2.4 7H21.6V19H2.4ZM6.6 7V3.4L8.6 2.4M15.6 7V3.4L17.6 2.4",
        fill: "M4.8 9.2h6v3.2h-6ZM13.2 9.2h6v3.2h-6ZM4.8 13.8h6V17h-6ZM13.2 13.8h6V17h-6Z" }
};

// Three-way standoff: an old fort in the sun
var dustfort = {
    // the launcher: a wall with an arched gate, a small bell in its gable; the bell solid
    prop_missionarch: { d: "M3 20.5V11H7L12 3L17 11H21V20.5M8.6 20.5V16A3.4 3.4 0 0 1 15.4 16V20.5M1.8 20.5h20.4",
        fill: "M10.4 10.4Q10.6 7.4 12 7.4T13.6 10.4L14.4 11.2H9.6Z" },
    // the tool: a spade stuck in the sand; its blade solid
    prop_diggingspade: { d: "M12 2.4V11M9 2.4h6M2 20.5Q7 17.4 12 19.6T22 20",
        fill: "M7.6 11H16.4V15.4Q15.4 18 12 18.6Q8.6 18 7.6 15.4Z" },
    // the battery: a small keg, filling; its bung solid
    prop_powderkeg: { d: "M7 3.4H17Q20.4 12 17 20.6H7Q3.6 12 7 3.4ZM5.4 8H18.6M5.4 16H18.6",
        fill: "M10.4 10.6h3.2v2.8h-3.2Z", level: "M7 3.4H17Q20.4 12 17 20.6H7Q3.6 12 7 3.4Z" },
    // the money: a tied sack; its knot solid
    prop_goldsack: { d: "M9.6 8.4Q3.4 13 4.6 18.4Q5.2 20.8 8 20.8H16Q18.8 20.8 19.4 18.4Q20.6 13 14.4 8.4M9 5.6L7.4 2.6Q12 4.4 16.6 2.6L15 5.6",
        fill: "M8.4 5.6h7.2v2.8H8.4Z" },
    // the counter: a pot on a stick between two forks; the fire solid
    prop_bivouacfire: { d: "M4 20.5V6L2.4 3.6M4 6L5.6 3.6M20 20.5V6L18.4 3.6M20 6L21.6 3.6M4 6.4H20M12 6.4V8.4M8.4 8.4H15.6V12.4Q12 15 8.4 12.4ZM6.4 20.5H17.6",
        fill: "M12 15.4Q15.4 17.6 14.4 20H9.6Q8.6 17.6 12 15.4Z" },
    // the tray: a rolled blanket, its end showing the turns; the straps solid
    prop_bedroll: { d: "M6.4 6.4H19Q22 6.4 22 12T19 17.6H6.4A4.4 5.6 0 0 1 6.4 6.4A4.4 5.6 0 0 1 6.4 17.6M6.4 14.4A2 2.6 0 1 1 7.8 12",
        fill: "M12 5.6h2.2V18.4H12ZM17 5.6h2.2V18.4H17Z" }
};

// Lab spark: a tower laboratory in a storm
var stormtower = {
    // the launcher: a pointed stone doorway; the door's iron bands solid
    prop_towerdoor: { d: "M5 20.5V10Q5.6 5 12 2.4Q18.4 5 19 10V20.5M12 2.4V20.5M1.8 20.5h20.4",
        fill: "M6.4 10.4H11V12.6H6.4ZM13 10.4h4.6v2.2H13ZM6.4 16H11v2.2H6.4ZM13 16h4.6v2.2H13Z" },
    // the tool: long tongs, a hot cup between their jaws; the cup solid
    prop_crucibletongs: { d: "M5 21.4L10.4 11Q13 7.4 9 4.6M19 21.4L13.6 11Q11 7.4 15 4.6",
        fill: "M9.4 3H14.6L13.8 8H10.2Z" },
    // the battery: a glass jar with a rod and ball, filling; the ball solid
    prop_leydenjar: { d: "M6 8.4H18V20.8H6ZM12 5.4V15M9.4 8.4V6.8h5.2V8.4",
        fill: "M14 3.4A2 2 0 1 1 10 3.4A2 2 0 1 1 14 3.4ZM10 15h4v2h-4Z", level: "M6 8.4H18V20.8H6Z" },
    // the money: a spool of copper wire, standing; the wire solid
    prop_wirespool: { d: "M4 3.4H20V6.4H4ZM4 17.6H20V20.6H4ZM17.4 15.4L21.4 13.4",
        fill: "M6.4 7.4H17.6V9.4H6.4ZM6.4 10.1H17.6V12H6.4ZM6.4 12.7H17.6V14.6H6.4ZM6.4 15.2H17.6V16.8H6.4Z" },
    // the counter: a bench with a burner and a flask on its stand; the flask solid
    prop_apparatusbench: { d: "M2 15.4H22M4.4 15.4V21M19.6 15.4V21M5.6 15.4V12h2.8V15.4M15 15.4V3M15 6.4H9.6",
        fill: "M10.6 3.4h2V7L15 12.6H8.2L10.6 7Z" },
    // the tray: a rack of test tubes; the tubes solid
    prop_tuberack: { d: "M2.4 7.4H21.6M2.4 20.5H21.6M4 7.4V20.5M20 7.4V20.5",
        fill: "M6.4 4h2.8V14.6a1.4 1.4 0 0 1 -2.8 0ZM10.6 4h2.8V14.6a1.4 1.4 0 0 1 -2.8 0ZM14.8 4h2.8V14.6a1.4 1.4 0 0 1 -2.8 0Z" }
};

for (var g in gauges)
    sprinkle[g] = lattice[g] = round[g] = piping[g] = grain[g] = tuft[g] = bean[g] = staple[g] = patch[g] = heart[g] = jasmine[g] = pass[g] =
        saucer[g] = candy[g] = gazebo[g] = calling[g] = hull[g] = bins[g] = hearth[g] = lumen[g] =
        carved[g] = barrel[g] = luggage[g] = ribbon[g] = stamp[g] = gilt[g] = marble[g] = shelter[g] = visor[g] =
        wetpaint[g] = inkwash[g] = isles[g] = hedge[g] = deepbrass[g] =
        galley[g] = scraps[g] = icefall[g] = ranger[g] = nightwatch[g] =
        crewship[g] = sealab[g] = frontier[g] = kraft[g] = boulevard[g] =
        coinop[g] = thicket[g] = riddler[g] = reedwind[g] = deckhand[g] =
        rooftop[g] = crystalcave[g] = huntgear[g] = labgrime[g] = galleydark[g] =
        sparring[g] = foghush[g] = minegear[g] = paintwall[g] = castlehall[g] =
        embergear[g] = drainworks[g] = ashkeep[g] = skyruin[g] = redfield[g] =
        coldhearth[g] = lanenight[g] = wintercare[g] = harbouroven[g] = brothhouse[g] =
        snowinn[g] = farmcoord[g] = basementoffice[g] = parceldock[g] = porchdojo[g] =
        templeyard[g] = cashcage[g] = roadsidelab[g] = squadroom[g] = readyroom[g] =
        tavernkit[g] = serviceshaft[g] = oldtown[g] = pithall[g] = bootroom[g] =
        chessclub[g] = harbourtown[g] = warrigyard[g] = canalworks[g] = snowgarden[g] =
        cardroom[g] = bogvillage[g] = pearlship[g] = dustfort[g] = stormtower[g] = gauges[g];
var sets = { sprinkle: { rule: rule, drawings: sprinkle }, lattice: { rule: rule, drawings: lattice },
    round: { rule: rule, drawings: round }, piping: { rule: rule, drawings: piping },
    grain: { rule: rule, drawings: grain }, tuft: { rule: rule, drawings: tuft },
    bean: { rule: rule, drawings: bean }, staple: { rule: rule, drawings: staple },
    patch: { rule: rule, drawings: patch }, heart: { rule: rule, drawings: heart },
    jasmine: { rule: rule, drawings: jasmine }, pass: { rule: rule, drawings: pass },
    saucer: { rule: rule, drawings: saucer }, candy: { rule: rule, drawings: candy },
    gazebo: { rule: rule, drawings: gazebo }, calling: { rule: rule, drawings: calling },
    hull: { rule: rule, drawings: hull }, bins: { rule: rule, drawings: bins },
    hearth: { rule: rule, drawings: hearth }, lumen: { rule: rule, drawings: lumen },
    carved: { rule: rule, drawings: carved }, barrel: { rule: rule, drawings: barrel }, luggage: { rule: rule, drawings: luggage },
    ribbon: { rule: rule, drawings: ribbon }, stamp: { rule: rule, drawings: stamp },
    gilt: { rule: rule, drawings: gilt }, marble: { rule: rule, drawings: marble },
    shelter: { rule: rule, drawings: shelter }, visor: { rule: rule, drawings: visor },
    wetpaint: { rule: rule, drawings: wetpaint },
    inkwash: { rule: rule, drawings: inkwash },
    isles: { rule: rule, drawings: isles },
    hedge: { rule: rule, drawings: hedge },
    deepbrass: { rule: rule, drawings: deepbrass },
    galley: { rule: rule, drawings: galley },
    scraps: { rule: rule, drawings: scraps },
    icefall: { rule: rule, drawings: icefall },
    ranger: { rule: rule, drawings: ranger },
    nightwatch: { rule: rule, drawings: nightwatch },
    crewship: { rule: rule, drawings: crewship },
    sealab: { rule: rule, drawings: sealab },
    frontier: { rule: rule, drawings: frontier },
    kraft: { rule: rule, drawings: kraft },
    boulevard: { rule: rule, drawings: boulevard },
    coinop: { rule: rule, drawings: coinop },
    thicket: { rule: rule, drawings: thicket },
    riddler: { rule: rule, drawings: riddler },
    reedwind: { rule: rule, drawings: reedwind },
    deckhand: { rule: rule, drawings: deckhand },
    rooftop: { rule: rule, drawings: rooftop },
    crystalcave: { rule: rule, drawings: crystalcave },
    huntgear: { rule: rule, drawings: huntgear },
    labgrime: { rule: rule, drawings: labgrime },
    galleydark: { rule: rule, drawings: galleydark },
    sparring: { rule: rule, drawings: sparring },
    foghush: { rule: rule, drawings: foghush },
    minegear: { rule: rule, drawings: minegear },
    paintwall: { rule: rule, drawings: paintwall },
    castlehall: { rule: rule, drawings: castlehall },
    embergear: { rule: rule, drawings: embergear },
    drainworks: { rule: rule, drawings: drainworks },
    ashkeep: { rule: rule, drawings: ashkeep },
    skyruin: { rule: rule, drawings: skyruin },
    redfield: { rule: rule, drawings: redfield },
    coldhearth: { rule: rule, drawings: coldhearth },
    lanenight: { rule: rule, drawings: lanenight },
    wintercare: { rule: rule, drawings: wintercare },
    harbouroven: { rule: rule, drawings: harbouroven },
    brothhouse: { rule: rule, drawings: brothhouse },
    snowinn: { rule: rule, drawings: snowinn },
    farmcoord: { rule: rule, drawings: farmcoord },
    basementoffice: { rule: rule, drawings: basementoffice },
    parceldock: { rule: rule, drawings: parceldock },
    porchdojo: { rule: rule, drawings: porchdojo },
    templeyard: { rule: rule, drawings: templeyard },
    cashcage: { rule: rule, drawings: cashcage },
    roadsidelab: { rule: rule, drawings: roadsidelab },
    squadroom: { rule: rule, drawings: squadroom },
    readyroom: { rule: rule, drawings: readyroom },
    tavernkit: { rule: rule, drawings: tavernkit },
    serviceshaft: { rule: rule, drawings: serviceshaft },
    oldtown: { rule: rule, drawings: oldtown },
    pithall: { rule: rule, drawings: pithall },
    bootroom: { rule: rule, drawings: bootroom },
    chessclub: { rule: rule, drawings: chessclub },
    harbourtown: { rule: rule, drawings: harbourtown },
    warrigyard: { rule: rule, drawings: warrigyard },
    canalworks: { rule: rule, drawings: canalworks },
    snowgarden: { rule: rule, drawings: snowgarden },
    cardroom: { rule: rule, drawings: cardroom },
    bogvillage: { rule: rule, drawings: bogvillage },
    pearlship: { rule: rule, drawings: pearlship },
    dustfort: { rule: rule, drawings: dustfort },
    stormtower: { rule: rule, drawings: stormtower } };
