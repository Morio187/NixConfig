.pragma library
.import "House.js" as House

// The house family: looks that keep the house's own hand (Themes.js glyphs "sprinkle": Donut town, "lattice": Damn
// fine coffee, "round": Second breakfast, "piping": Little chef, "grain": Spice harvest, "tuft": Pride rock, "bean": Orange
// couch, "staple": Paper company). Their marks are the house's, unchanged (House.js, and the shared skeletons it draws in its pen:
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
    // sprinkles cut out from 24 px up), active a
    // quarter bitten out, from the edge into the hole, the ring open (no icing)
    prop_donut: { d: "M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0ZM15.6 12a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0Z", fill: "M19.25 12L19.06 12.46L18.76 12.89L18.39 13.27L18.04 13.62L17.74 13.95L17.54 14.3L17.44 14.68L17.42 15.13L17.43 15.63L17.41 16.15L17.32 16.67L17.13 17.13L16.81 17.49L16.39 17.72L15.89 17.83L15.37 17.83L14.85 17.77L14.37 17.72L13.94 17.71L13.55 17.8L13.19 17.99L12.83 18.27L12.43 18.6L12 18.9L11.53 19.13L11.05 19.22L10.58 19.15L10.15 18.92L9.77 18.57L9.46 18.14L9.19 17.7L8.93 17.31L8.66 17L8.33 16.78L7.94 16.63L7.47 16.53L6.96 16.42L6.46 16.25L6.02 16L5.68 15.65L5.49 15.21L5.43 14.72L5.51 14.2L5.66 13.7L5.84 13.23L5.97 12.79L6.01 12.39L5.95 12L5.79 11.59L5.57 11.15L5.35 10.68L5.19 10.18L5.15 9.67L5.26 9.21L5.51 8.8L5.9 8.48L6.37 8.24L6.86 8.06L7.33 7.9L7.72 7.72L8.04 7.49L8.29 7.17L8.5 6.77L8.72 6.31L8.96 5.84L9.28 5.43L9.66 5.12L10.11 4.95L10.6 4.95L11.09 5.09L11.56 5.33L12 5.6L12.4 5.85L12.79 6.03L13.17 6.1L13.59 6.07L14.05 5.97L14.55 5.85L15.07 5.77L15.58 5.79L16.05 5.94L16.43 6.23L16.7 6.64L16.88 7.12L16.96 7.65L17.01 8.15L17.08 8.61L17.2 9L17.41 9.33L17.72 9.63L18.1 9.93L18.51 10.26L18.88 10.63L19.15 11.06L19.28 11.52ZM15.6 12a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0ZM5.61 10.51L7.16 8.95L7.87 9.66L6.31 11.22ZM13.8 6.48L16 6.48L16 7.48L13.8 7.48ZM11.73 18.5L9.82 17.4L10.32 16.53L12.23 17.63ZM17.95 12.88L17.95 15.08L16.95 15.08L16.95 12.88Z", s: { d: "M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0ZM15.9 12a3.9 3.9 0 1 1-7.8 0a3.9 3.9 0 1 1 7.8 0Z", fill: "M19.25 12L19.08 12.46L18.79 12.89L18.45 13.28L18.12 13.64L17.83 13.98L17.64 14.33L17.53 14.73L17.49 15.17L17.48 15.66L17.44 16.18L17.34 16.68L17.13 17.13L16.81 17.49L16.39 17.73L15.91 17.84L15.39 17.87L14.88 17.83L14.4 17.8L13.97 17.81L13.58 17.9L13.21 18.08L12.84 18.35L12.44 18.65L12 18.93L11.53 19.14L11.05 19.22L10.58 19.15L10.14 18.93L9.76 18.59L9.44 18.19L9.16 17.77L8.89 17.39L8.61 17.08L8.27 16.86L7.88 16.7L7.42 16.58L6.93 16.45L6.44 16.26L6.01 16L5.68 15.65L5.48 15.21L5.42 14.73L5.48 14.21L5.61 13.71L5.76 13.24L5.87 12.81L5.91 12.4L5.85 12L5.71 11.59L5.51 11.15L5.31 10.67L5.17 10.17L5.14 9.67L5.26 9.21L5.51 8.8L5.88 8.47L6.34 8.22L6.81 8.02L7.26 7.85L7.66 7.66L7.98 7.41L8.24 7.1L8.46 6.7L8.69 6.26L8.95 5.81L9.27 5.42L9.66 5.12L10.11 4.95L10.6 4.94L11.09 5.06L11.56 5.28L12 5.53L12.41 5.77L12.8 5.93L13.19 6.01L13.61 5.99L14.07 5.9L14.57 5.81L15.08 5.75L15.59 5.78L16.05 5.94L16.43 6.23L16.71 6.63L16.9 7.1L17 7.61L17.07 8.11L17.15 8.56L17.29 8.95L17.5 9.29L17.8 9.6L18.17 9.91L18.55 10.24L18.9 10.63L19.16 11.06L19.28 11.52ZM15.9 12a3.9 3.9 0 1 1-7.8 0a3.9 3.9 0 1 1 7.8 0Z" } },
    prop_donut_empty: { d: "M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0ZM15.6 12a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0Z", s: { d: "M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0ZM15.9 12a3.9 3.9 0 1 1-7.8 0a3.9 3.9 0 1 1 7.8 0Z" } },
    prop_donut_active: { d: "M21 12A9 9 0 1 1 12 3A1.5 1.5 0 0 0 12 5.7A1.5 1.5 0 0 0 12 8.4A3.6 3.6 0 1 0 15.6 12A1.5 1.5 0 0 0 18.3 12A1.5 1.5 0 0 0 21 12Z", fill: "M5.61 10.51L7.16 8.95L7.87 9.66L6.31 11.22ZM11.73 18.5L9.82 17.4L10.32 16.53L12.23 17.63Z", s: { d: "M21 12A9 9 0 1 1 12 3A1.5 1.5 0 0 0 12 5.55A1.5 1.5 0 0 0 12 8.1A3.9 3.9 0 1 0 15.9 12A1.5 1.5 0 0 0 18.45 12A1.5 1.5 0 0 0 21 12Z" } },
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
    // the workspaces: a low wide hill on the ground; empty only the hill, grass at its foot; with windows its big round door
    // (the knob solid from 24 px up) and two round windows; active the hill solid, the door cut out, a chimney smoking
    prop_door: { d: "M3.5 19C3.5 12.6 6.6 9.6 12 9.6S20.5 12.6 20.5 19ZM3 19H21M15 16A3 3 0 1 1 9 16A3 3 0 1 1 15 16ZM7.9 16.6A0.9 0.9 0 1 1 6.1 16.6A0.9 0.9 0 1 1 7.9 16.6ZM17.9 16.6A0.9 0.9 0 1 1 16.1 16.6A0.9 0.9 0 1 1 17.9 16.6Z", fill: "M14.15 16.2A0.55 0.55 0 1 1 13.05 16.2A0.55 0.55 0 1 1 14.15 16.2Z", s: { d: "M3.5 19C3.5 12.6 6.6 9.6 12 9.6S20.5 12.6 20.5 19ZM3 19H21M15 16A3 3 0 1 1 9 16A3 3 0 1 1 15 16ZM7.9 16.6A0.9 0.9 0 1 1 6.1 16.6A0.9 0.9 0 1 1 7.9 16.6ZM17.9 16.6A0.9 0.9 0 1 1 16.1 16.6A0.9 0.9 0 1 1 17.9 16.6Z" } },
    prop_door_empty: { d: "M3.5 19C3.5 12.6 6.6 9.6 12 9.6S20.5 12.6 20.5 19ZM3 19H21M5.6 19L6.2 17.4L6.8 19L7.6 16.8L8.4 19M15.6 19L16.4 16.8L17.2 19L17.8 17.4L18.4 19", s: { d: "M3.5 19C3.5 12.6 6.6 9.6 12 9.6S20.5 12.6 20.5 19ZM3 19H21" } },
    prop_door_active: { d: "M3.5 19C3.5 12.6 6.6 9.6 12 9.6S20.5 12.6 20.5 19ZM3 19H21M15.4 11.6V8.2H17.8V12.6M16.6 6.4C15.7 5.6 17.5 4.6 16.6 3.2", fill: "M3.5 19C3.5 12.6 6.6 9.6 12 9.6S20.5 12.6 20.5 19ZM3 19H21M15 16A3 3 0 1 1 9 16A3 3 0 1 1 15 16Z" },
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
    // the launcher: a sandworm rising out of the sand in a hook, its body ringed, its open maw solid
    prop_worm: { d: "M3 20.5H21M10.62 19.79L10.62 18.24L10.68 16.81L10.82 15.52L11.02 14.36L11.29 13.34L11.62 12.44L12.02 11.66L12.47 10.98L12.99 10.38L13.61 9.85L14.33 9.38L15.18 8.97L16.2 8.62M5.28 19.83L5.33 18.03L5.48 16.32L5.71 14.69L6.05 13.14L6.51 11.68L7.1 10.31L7.83 9.03L8.7 7.87L9.72 6.83L10.87 5.94L12.15 5.2L13.53 4.62L15 4.18M10.82 15.52L5.71 14.69M11.62 12.44L7.1 10.31M12.99 10.38L9.72 6.83M16 20.5Q17.6 18.4 19.6 20.5", fill: "M16.56 9.97A2 3.7 -15.09 1 1 14.64 2.83A2 3.7 -15.09 1 1 16.56 9.97Z" },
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
    // the launcher: the rock (solid), a crag rising to a ledge that juts out over the plain; the low sun behind it
    prop_rock: { d: "M3 20.5L4.6 16.6L6.4 15.4L8.6 11L10.6 9.6L11.4 8.2H19.4A1 1 0 0 1 19.6 10.2L14.6 11.2L13.4 14.4L14.8 17L15.6 20.5ZM3 20.5H21M8.2 6.4A2.4 2.4 0 1 1 3.4 6.4A2.4 2.4 0 1 1 8.2 6.4Z", fill: "M3 20.5L4.6 16.6L6.4 15.4L8.6 11L10.6 9.6L11.4 8.2H19.4A1 1 0 0 1 19.6 10.2L14.6 11.2L13.4 14.4L14.8 17L15.6 20.5Z" },
    // the tool: an acacia, its forked trunk, the flat crown solid
    prop_tree: { d: "M11.6 20.5C12 17.6 12 15.6 11 13.6L7.4 9.4M11 13.6C12.6 12.4 14.6 11 16 9.4M12 16C13.6 14.8 15.4 14 18 13.6M7.5 20.5H16.5M4 9.4C3 9.4 3 7.4 4.6 7.2C5 5.4 7.4 5.2 8.4 6C9.6 4.4 12.6 4.4 13.6 5.6C15 4.6 17.6 5 18 6.6C20.4 6.6 21 9.4 19 9.4Z", fill: "M4 9.4C3 9.4 3 7.4 4.6 7.2C5 5.4 7.4 5.2 8.4 6C9.6 4.4 12.6 4.4 13.6 5.6C15 4.6 17.6 5 18 6.6C20.4 6.6 21 9.4 19 9.4Z" },
    // the battery: a calabash, its round body, the neck bent over, filling; the stopper solid
    prop_gourd: { d: "M9.6 10.2C6.6 11 5 13.2 5 15.4A6.2 5.2 0 0 0 17.4 15.4C17.4 13 15.6 11 13 10.2C13.4 8.6 14.6 7.2 16.6 6.4L15.6 4.6C12.4 5.6 10 7.6 9.6 10.2Z", fill: "M16.6 6.4L18.6 5.4L17.6 3.6L15.6 4.6Z", level: "M9.6 10.2C6.6 11 5 13.2 5 15.4A6.2 5.2 0 0 0 17.4 15.4C17.4 13 15.6 11 13 10.2C13.4 8.6 14.6 7.2 16.6 6.4L15.6 4.6C12.4 5.6 10 7.6 9.6 10.2Z" },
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
    // the money: a tip jar, coins piled in it (solid)
    prop_tipjar: { d: "M7.5 5.5H16.5M8.4 5.5V7.8C6.6 8.8 5.5 10.4 5.5 12.4V18.5A2 2 0 0 0 7.5 20.5H16.5A2 2 0 0 0 18.5 18.5V12.4C18.5 10.4 17.4 8.8 15.6 7.8V5.5", fill: "M11 17.6A1.6 1.6 0 1 1 7.8 17.6A1.6 1.6 0 1 1 11 17.6ZM16.2 17.6A1.6 1.6 0 1 1 13 17.6A1.6 1.6 0 1 1 16.2 17.6ZM13.6 17.9A1.6 1.6 0 1 1 10.4 17.9A1.6 1.6 0 1 1 13.6 17.9ZM12.4 14.9A1.6 1.6 0 1 1 9.2 14.9A1.6 1.6 0 1 1 12.4 14.9ZM15.2 15A1.6 1.6 0 1 1 12 15A1.6 1.6 0 1 1 15.2 15ZM14 12.2A1.6 1.6 0 1 1 10.8 12.2A1.6 1.6 0 1 1 14 12.2Z" },
    // the workspaces: a mug; empty plain, with windows steaming, active solid on its saucer
    prop_mug: { d: "M5.5 10H15.5V17A3 3 0 0 1 12.5 20H8.5A3 3 0 0 1 5.5 17ZM15.5 11.6H17A2.4 2.4 0 0 1 17 16.4H15.5M8.4 7.6C7.4 6.4 9.4 5.2 8.4 3.6M12.6 7.6C11.6 6.4 13.6 5.2 12.6 3.6" },
    prop_mug_empty: { d: "M5.5 10H15.5V17A3 3 0 0 1 12.5 20H8.5A3 3 0 0 1 5.5 17ZM15.5 11.6H17A2.4 2.4 0 0 1 17 16.4H15.5" },
    prop_mug_active: { d: "M5.5 10H15.5V16A3 3 0 0 1 12.5 19H8.5A3 3 0 0 1 5.5 16ZM15.5 11.4H17A2.2 2.2 0 0 1 17 15.8H15.5M8.4 7.6C7.4 6.4 9.4 5.2 8.4 3.6M12.6 7.6C11.6 6.4 13.6 5.2 12.6 3.6M3.5 21H18", fill: "M5.5 10H15.5V16A3 3 0 0 1 12.5 19H8.5A3 3 0 0 1 5.5 16Z" }
};

// Paper company: an open-plan office
var staple = {
    // the launcher: a stapler, its arm solid over the base
    prop_stapler: { d: "M4.6 18.2H19.4A1.2 1.2 0 0 1 19.4 20.6H4.6A1.2 1.2 0 0 1 4.6 18.2ZM4.4 18.2V12.6M17 18.2H19.6", fill: "M3.4 12.4C3.4 9.6 5 8.2 7.6 7.8L18.4 6.6A2.2 2.2 0 0 1 20.8 8.6V10.4A1.2 1.2 0 0 1 19.6 11.6V14.6H18.4V12.4L5.6 13.8A2 2 0 0 1 3.4 12.4Z" },
    // the tool: a block of jelly on its plate, a stapler (solid) stuck in it on the slant
    prop_jelly: { d: "M3 20.5H21M4.4 19V13.4Q4.4 11.6 6.2 11.6Q9.1 10.6 12 11.6T17.8 11.6Q19.6 11.6 19.6 13.4V19M6.4 14V15.6", fill: "M6.33 12.6C5.72 10.73 6.49 9.45 8.13 8.62L15.06 5.49A2.2 2.2 0 0 1 17.09 6.3L17.48 7.5A1.2 1.2 0 0 1 16.94 8.56L17.59 10.56L16.79 10.82L16.31 9.35L8.1 13.05A2 2 0 0 1 6.33 12.6ZM8.3 15.93L18.15 12.73A1 1 0 0 1 18.58 14.06L8.73 17.26A1 1 0 0 1 8.3 15.93ZM7.81 16.24L6.64 12.64L7.44 12.38L8.61 15.98Z" },
    // the battery: a big office mug, filling, its label solid
    prop_officemug: { d: "M6 5H15A1.5 1.5 0 0 1 16.5 6.5V18.5A2 2 0 0 1 14.5 20.5H6.5A2 2 0 0 1 4.5 18.5V6.5A1.5 1.5 0 0 1 6 5ZM16.5 8.5H18A2.6 2.6 0 0 1 20.6 11.1V13.4A2.6 2.6 0 0 1 18 16H16.5", fill: "M8 9.5H13V13H8Z", level: "M6 5H15A1.5 1.5 0 0 1 16.5 6.5V18.5A2 2 0 0 1 14.5 20.5H6.5A2 2 0 0 1 4.5 18.5V6.5A1.5 1.5 0 0 1 6 5Z" },
    // the counter: a desk phone, the handset on top, its keypad solid
    prop_phone: { d: "M5 7.6C5 5.4 7.4 4.4 12 4.4S19 5.4 19 7.6V8.2A1 1 0 0 1 18 9.2H15.6A1 1 0 0 1 14.6 8.2V7.6H9.4V8.2A1 1 0 0 1 8.4 9.2H6A1 1 0 0 1 5 8.2ZM8.4 11H15.6L19.4 18.6A1.4 1.4 0 0 1 18.1 20.5H5.9A1.4 1.4 0 0 1 4.6 18.6Z", fill: "M10 13.6h4v4h-4Z" },
    // the tray: a filing cabinet, three drawers, their pulls solid
    prop_cabinet: { d: "M8 3.5H16A2 2 0 0 1 18 5.5V18.5A2 2 0 0 1 16 20.5H8A2 2 0 0 1 6 18.5V5.5A2 2 0 0 1 8 3.5ZM6 9.2H18M6 14.8H18", fill: "M10.6 5.6h2.8v1.4h-2.8ZM10.6 11.2h2.8v1.4h-2.8ZM10.6 16.8h2.8v1.4h-2.8Z" },
    // the money: a banknote on a stack of them, its oval medallion, a beet (solid) in it
    prop_buck: { d: "M5 5.5H19A2 2 0 0 1 21 7.5V13.5A2 2 0 0 1 19 15.5H5A2 2 0 0 1 3 13.5V7.5A2 2 0 0 1 5 5.5ZM3.4 17.6H20.6M4.4 20H19.6M15.8 10.5A3.8 3.2 0 1 1 8.2 10.5A3.8 3.2 0 1 1 15.8 10.5ZM6.3 8.4A0.3 0.3 0 1 1 5.7 8.4A0.3 0.3 0 1 1 6.3 8.4ZM18.3 12.6A0.3 0.3 0 1 1 17.7 12.6A0.3 0.3 0 1 1 18.3 12.6Z", fill: "M12 13C10.9 12.4 10.3 11.7 10.3 11A1.7 1.7 0 0 1 13.7 11C13.7 11.7 13.1 12.4 12 13ZM11.5 9.6L10.9 8.4L12 9.2L12.4 8L12.6 9.6Z" },
    // the workspaces: a sheet of paper; empty blank, with windows dog-eared and written on, active two sheets, the front one solid
    prop_paper: { d: "M8 3.5H13.5L18 8V18.5A2 2 0 0 1 16 20.5H8A2 2 0 0 1 6 18.5V5.5A2 2 0 0 1 8 3.5ZM13.5 3.5V8H18M9 11.5H15M9 14.5H15M9 17.5H13" },
    prop_paper_empty: { d: "M8 3.5H16A2 2 0 0 1 18 5.5V18.5A2 2 0 0 1 16 20.5H8A2 2 0 0 1 6 18.5V5.5A2 2 0 0 1 8 3.5Z" },
    prop_paper_active: { d: "M9 3.5H16.6A1.9 1.9 0 0 1 18.5 5.4V16.5M5.5 7.5H11.5L15.5 11.5V18.6A1.9 1.9 0 0 1 13.6 20.5H7.4A1.9 1.9 0 0 1 5.5 18.6Z", fill: "M5.5 7.5H11.5L15.5 11.5V18.6A1.9 1.9 0 0 1 13.6 20.5H7.4A1.9 1.9 0 0 1 5.5 18.6Z" }
};

for (var g in gauges)
    sprinkle[g] = lattice[g] = round[g] = piping[g] = grain[g] = tuft[g] = bean[g] = staple[g] = gauges[g];
var sets = { sprinkle: { rule: rule, drawings: sprinkle }, lattice: { rule: rule, drawings: lattice },
    round: { rule: rule, drawings: round }, piping: { rule: rule, drawings: piping },
    grain: { rule: rule, drawings: grain }, tuft: { rule: rule, drawings: tuft },
    bean: { rule: rule, drawings: bean }, staple: { rule: rule, drawings: staple } };
