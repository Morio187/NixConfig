.pragma library
.import "House.js" as House

// The house family: looks that keep the house's own hand (Themes.js glyphs "sprinkle": Donut town, "lattice": Damn
// fine coffee, "round": Second breakfast, "piping": Little chef). Their marks are the house's, unchanged (House.js, and the shared skeletons it draws in its pen:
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
    prop_drive: { d: "M5 5.5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM3 12.5h18M6.5 15.5h5",
        fill: "M18.3 15.5a1.3 1.3 0 1 1-2.6 0a1.3 1.3 0 1 1 2.6 0Z", level: "M5 5.5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z" }
};

// Donut town: a cartoon town's plant, its lunch hour and its couch
var sprinkle = {
    // the workspaces: a donut seen from the side, its icing solid and dripping, the sprinkles cut out of it; empty a
    // plain one, no icing; active bitten
    prop_donut: { d: "M21 12.5a9 7 0 1 1-18 0a9 7 0 1 1 18 0ZM14.8 12a2.8 1.6 0 1 1-5.6 0a2.8 1.6 0 1 1 5.6 0Z", fill: "M18.69 12.1L18.5 12.52L18.3 12.92L18.09 13.31L17.9 13.69L17.72 14.07L17.53 14.46L17.34 14.86L17.12 15.28L16.86 15.69L16.33 15.92L15.77 16.08L15.21 16.21L14.67 16.34L14.15 16.46L13.63 16.59L13.1 16.73L12.56 16.87L12 17L11.41 17.12L10.82 17.05L10.29 16.82L9.79 16.59L9.32 16.35L8.86 16.13L8.4 15.9L7.93 15.69L7.45 15.47L6.95 15.23L6.46 14.97L6.07 14.63L5.96 14.18L5.89 13.74L5.84 13.32L5.8 12.91L5.74 12.5L5.68 12.1L5.62 11.69L5.56 11.26L5.52 10.82L5.52 10.36L5.91 10L6.33 9.68L6.75 9.38L7.16 9.1L7.56 8.82L7.95 8.53L8.34 8.24L8.75 7.94L9.19 7.64L9.66 7.35L10.25 7.27L10.86 7.3L11.44 7.36L12 7.42L12.55 7.47L13.09 7.52L13.64 7.57L14.21 7.61L14.79 7.67L15.4 7.75L15.91 7.97L16.27 8.34L16.58 8.71L16.87 9.08L17.16 9.43L17.44 9.78L17.73 10.12L18.04 10.48L18.34 10.84L18.63 11.24L18.85 11.66ZM14.8 12a2.8 1.6 0 1 1-5.6 0a2.8 1.6 0 1 1 5.6 0ZM7.96 9.27L8.65 9.85L7.24 11.53L6.55 10.95ZM13.68 7.85L14.55 7.62L15.12 9.75L14.25 9.98ZM17.41 12.53L17.79 13.34L15.79 14.27L15.41 13.46ZM8.66 14.27L9.44 13.82L10.54 15.73L9.76 16.18Z",
        s: { d: "M21 12.5a9 7 0 1 1-18 0a9 7 0 1 1 18 0ZM15.4 12a3.4 2 0 1 1-6.8 0a3.4 2 0 1 1 6.8 0Z", fill: "M18.69 12.1L18.5 12.52L18.3 12.92L18.09 13.31L17.9 13.69L17.72 14.07L17.53 14.46L17.34 14.86L17.12 15.28L16.86 15.69L16.33 15.92L15.77 16.08L15.21 16.21L14.67 16.34L14.15 16.46L13.63 16.59L13.1 16.73L12.56 16.87L12 17L11.41 17.12L10.82 17.05L10.29 16.82L9.79 16.59L9.32 16.35L8.86 16.13L8.4 15.9L7.93 15.69L7.45 15.47L6.95 15.23L6.46 14.97L6.07 14.63L5.96 14.18L5.89 13.74L5.84 13.32L5.8 12.91L5.74 12.5L5.68 12.1L5.62 11.69L5.56 11.26L5.52 10.82L5.52 10.36L5.91 10L6.33 9.68L6.75 9.38L7.16 9.1L7.56 8.82L7.95 8.53L8.34 8.24L8.75 7.94L9.19 7.64L9.66 7.35L10.25 7.27L10.86 7.3L11.44 7.36L12 7.42L12.55 7.47L13.09 7.52L13.64 7.57L14.21 7.61L14.79 7.67L15.4 7.75L15.91 7.97L16.27 8.34L16.58 8.71L16.87 9.08L17.16 9.43L17.44 9.78L17.73 10.12L18.04 10.48L18.34 10.84L18.63 11.24L18.85 11.66ZM15.4 12a3.4 2 0 1 1-6.8 0a3.4 2 0 1 1 6.8 0Z" } },
    prop_donut_empty: { d: "M21 12.5a9 7 0 1 1-18 0a9 7 0 1 1 18 0ZM14.8 12a2.8 1.6 0 1 1-5.6 0a2.8 1.6 0 1 1 5.6 0Z", s: { d: "M21 12.5a9 7 0 1 1-18 0a9 7 0 1 1 18 0ZM15.4 12a3.4 2 0 1 1-6.8 0a3.4 2 0 1 1 6.8 0Z" } },
    prop_donut_active: { d: "M20.56 10.34A9 7 0 1 1 14.41 5.75A2.09 2.09 0 0 0 15.85 8.8A3.07 3.07 0 0 0 20.56 10.34ZM14.8 12a2.8 1.6 0 1 1-5.6 0a2.8 1.6 0 1 1 5.6 0Z", fill: "M18.69 12.1L18.5 12.52L18.3 12.92L18.09 13.31L17.9 13.69L17.72 14.07L17.53 14.46L17.34 14.86L17.12 15.28L16.86 15.69L16.33 15.92L15.77 16.08L15.21 16.21L14.67 16.34L14.15 16.46L13.63 16.59L13.1 16.73L12.56 16.87L12 17L11.41 17.12L10.82 17.05L10.29 16.82L9.79 16.59L9.32 16.35L8.86 16.13L8.4 15.9L7.93 15.69L7.45 15.47L6.95 15.23L6.46 14.97L6.07 14.63L5.96 14.18L5.89 13.74L5.84 13.32L5.8 12.91L5.74 12.5L5.68 12.1L5.62 11.69L5.56 11.26L5.52 10.82L5.52 10.36L5.91 10L6.33 9.68L6.75 9.38L7.16 9.1L7.56 8.82L7.95 8.53L8.34 8.24L8.75 7.94L9.19 7.64L9.66 7.35L10.25 7.27L10.86 7.3L11.44 7.36L12 7.42L12.55 7.47L13.09 7.52L13.64 7.57L13.94 7.73L14.09 8.04L14.3 8.42L14.64 8.92L15.09 9.45L15.56 9.9L16.03 10.27L16.5 10.57L16.95 10.81L17.4 11L17.84 11.14L18.25 11.25L18.62 11.32L18.85 11.66ZM14.8 12a2.8 1.6 0 1 1-5.6 0a2.8 1.6 0 1 1 5.6 0ZM7.96 9.27L8.65 9.85L7.24 11.53L6.55 10.95ZM17.41 12.53L17.79 13.34L15.79 14.27L15.41 13.46ZM8.66 14.27L9.44 13.82L10.54 15.73L9.76 16.18Z",
        s: { d: "M20.56 10.34A9 7 0 1 1 14.41 5.75A2.09 2.09 0 0 0 15.85 8.8A3.07 3.07 0 0 0 20.56 10.34ZM15.4 12a3.4 2 0 1 1-6.8 0a3.4 2 0 1 1 6.8 0Z", fill: "M18.69 12.1L18.5 12.52L18.3 12.92L18.09 13.31L17.9 13.69L17.72 14.07L17.53 14.46L17.34 14.86L17.12 15.28L16.86 15.69L16.33 15.92L15.77 16.08L15.21 16.21L14.67 16.34L14.15 16.46L13.63 16.59L13.1 16.73L12.56 16.87L12 17L11.41 17.12L10.82 17.05L10.29 16.82L9.79 16.59L9.32 16.35L8.86 16.13L8.4 15.9L7.93 15.69L7.45 15.47L6.95 15.23L6.46 14.97L6.07 14.63L5.96 14.18L5.89 13.74L5.84 13.32L5.8 12.91L5.74 12.5L5.68 12.1L5.62 11.69L5.56 11.26L5.52 10.82L5.52 10.36L5.91 10L6.33 9.68L6.75 9.38L7.16 9.1L7.56 8.82L7.95 8.53L8.34 8.24L8.75 7.94L9.19 7.64L9.66 7.35L10.25 7.27L10.86 7.3L11.44 7.36L12 7.42L12.55 7.47L13.09 7.52L13.64 7.57L13.94 7.73L14.09 8.04L14.3 8.42L14.64 8.92L15.09 9.45L15.56 9.9L16.03 10.27L16.5 10.57L16.95 10.81L17.4 11L17.84 11.14L18.25 11.25L18.62 11.32L18.85 11.66ZM15.4 12a3.4 2 0 1 1-6.8 0a3.4 2 0 1 1 6.8 0Z" } },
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
    // the workspaces: cherries; empty one cherry on its leaf, with windows the pair, active the pair solid under a leaf
    prop_cherries: { d: "M11 16.4a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0ZM20.4 16.9a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0ZM7.4 12.8C8 9 10.4 6 14 4.5M16.8 13.3C16.5 9.7 15.4 6.7 14 4.5" },
    prop_cherries_empty: { d: "M13.6 16.4a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0ZM10.6 12.9C11 9.4 12.4 6.6 14.5 4.8M14.5 4.8c1.5-1.4 4.3-1.6 6.5-.3c-1.5 1.6-4.4 1.9-6.5.3Z" },
    prop_cherries_active: { d: "M11 16.4a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0ZM20.4 16.9a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0ZM7.4 12.8C8 9 10.4 6 14 4.5M16.8 13.3C16.5 9.7 15.4 6.7 14 4.5M14 4.5c1.5-1.4 4.3-1.6 6.5-.3c-1.5 1.6-4.4 1.9-6.5.3Z",
        fill: "M11 16.4a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0ZM20.4 16.9a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0Z" },
    // the launcher: a slice of cherry pie, its crust crimped, a lattice on top, the filling solid on its cut face
    prop_pie: { d: "M3 15L13.5 4.5Q15.4 3.2 16.6 5Q18.4 4.6 19 6.6Q20.9 7 21 9V13.5L3 19ZM3 15L21 9M7.2 10.8L10.2 12.6M10.35 7.65L15.6 10.8M17.6 6.4L12.5 10M14.5 6.2L8 11.6",
        fill: "M3 15L21 9v2.4L3 17.4Z" },
    // the tool: an owl, its eyes solid
    prop_owl: { d: "M3.5 4.5L7.5 7.5Q12 6.3 16.5 7.5L20.5 4.5V13a8.5 8 0 0 1-17 0ZM11 11.5a2.6 2.6 0 1 1-5.2 0a2.6 2.6 0 1 1 5.2 0ZM18.2 11.5a2.6 2.6 0 1 1-5.2 0a2.6 2.6 0 1 1 5.2 0ZM11 14.8L12 16.3l1-1.5M6.8 16c.8 2 2 3.2 3.7 3.9M17.2 16c-.8 2-2 3.2-3.7 3.9",
        fill: "M9.4 11.5a1 1 0 1 1-2 0a1 1 0 1 1 2 0ZM16.6 11.5a1 1 0 1 1-2 0a1 1 0 1 1 2 0Z" },
    // the battery: a jar of cherry preserves, filling, its label on it and its lid solid
    prop_preserves: { d: "M7.5 7.5h9a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2V9.5a2 2 0 0 1 2-2ZM9 12h6a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z",
        fill: "M7.5 3h9a1 1 0 0 1 1 1v2.5h-11V4a1 1 0 0 1 1-1Z", level: "M7.5 7.5h9a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2V9.5a2 2 0 0 1 2-2Z" },
    // the money: a dime, a cent sign on it
    prop_dime: { d: "M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0ZM14.4 9.6A3.4 3.4 0 1 0 14.4 14.4M12.5 7v10" },
    // the drive: a log, its rings at the cut end, its bark, a twig in leaf (solid); filling
    prop_log: { d: "M7 5h11a3 7 0 0 1 0 14H7M11 12a4 7 0 1 1-8 0a4 7 0 1 1 8 0ZM9 12a2 3.8 0 1 1-4 0a2 3.8 0 1 1 4 0ZM12.5 9.5c1.2-.8 2.4.8 3.6 0M13.5 14.5c1.2-.8 2.4.8 3.6 0M15 5l1.5-2",
        fill: "M16.5 3c1.5-.7 3-.3 3.8.9c-1.5.7-3 .3-3.8-.9Z", level: "M7 5h11a3 7 0 0 1 0 14H7a4 7 0 0 1 0-14Z" },
    // the counter: a milkshake at the counter, a cherry on its cream
    prop_shake: { d: "M6 9h12l-2.2 8.5a2 2 0 0 1-1.9 1.5h-3.8a2 2 0 0 1-1.9-1.5ZM12 19v2M9 21h6M6 9c-.2-2 1.4-3 2.7-2.6C9.2 5 11 4.6 12.3 5.4c1.4-.6 3.2.1 3.5 1.5c1.4 0 2.4 1 2.2 2.1M15 6.2L17 3",
        fill: "M13.3 3.7a1.3 1.3 0 1 1-2.6 0a1.3 1.3 0 1 1 2.6 0Z" },
    // the tray: a picnic basket, cherries in it
    prop_basket: { d: "M3.5 11h17l-1.7 8.4a2 2 0 0 1-2 1.6H7.2a2 2 0 0 1-2-1.6ZM4.3 15h15.4M9 11l.5 10M15 11l-.5 10M6.5 11a5.5 5.5 0 0 1 11 0",
        fill: "M11.6 9.3a1.6 1.6 0 1 1-3.2 0a1.6 1.6 0 1 1 3.2 0ZM15.2 9.3a1.6 1.6 0 1 1-3.2 0a1.6 1.6 0 1 1 3.2 0Z" }
};

// Second breakfast: a round door in a hill
var round = {
    // a round-topped door: its frame, the sill and the brass knob; empty only the frame, active swung open
    prop_door: { d: "M5 19.5V12a7 7 0 0 1 14 0v7.5M3 19.5h18", fill: "M17 13.5a1.5 1.5 0 1 1-3 0a1.5 1.5 0 1 1 3 0Z" },
    prop_door_empty: { d: "M5 19.5V12a7 7 0 0 1 14 0v7.5" },
    prop_door_active: { d: "M8.5 19.5V12a6.25 6.25 0 0 1 12.5 0v7.5M3 19.5h18M8.5 19.5L3.5 18V8.5L8.5 10", fill: "M6.7 14a1.2 1.2 0 1 1-2.4 0a1.2 1.2 0 1 1 2.4 0Z" },
    // a long pipe: the bowl, its open top, the stem and a curl of smoke
    prop_pipe2: { d: "M13.5 8.5v5.5a3.5 3.5 0 0 0 7 0V8.5M13.5 8.5a3.5 1.5 0 1 0 7 0a3.5 1.5 0 1 0-7 0ZM13.6 15.5C9 15 6 13 3 11.5M15.5 5.5c-1-.8.8-1.5-.2-2.5M18.5 5.5c-1-.8.8-1.5-.2-2.5",
        level: "M13.5 8.5v5.5a3.5 3.5 0 0 0 7 0V8.5a3.5 1.5 0 0 1-7 0Z",
        s: { d: "M13.5 8.5v5.5a3.5 3.5 0 0 0 7 0V8.5M13.5 8.5a3.5 1.5 0 1 0 7 0a3.5 1.5 0 1 0-7 0ZM13.6 15.5C9 15 6 13 3 11.5", level: "M13.5 8.5v5.5a3.5 3.5 0 0 0 7 0V8.5a3.5 1.5 0 0 1-7 0Z" } },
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
    // a wedge of cheese: its top and front faces, the holes; empty without its holes, active with a flag stuck in it
    prop_cheese: { d: "M3 11l12.5-5.5L21 11v7.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 11h18M8.9 15.5a.9.9 0 1 1-1.8 0a.9.9 0 1 1 1.8 0ZM16.4 16.5a.9.9 0 1 1-1.8 0a.9.9 0 1 1 1.8 0Z" },
    prop_cheese_empty: { d: "M3 11l12.5-5.5L21 11v7.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 11h18" },
    prop_cheese_active: { d: "M3 11l12.5-5.5L21 11v7.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 11h18M8.9 15.5a.9.9 0 1 1-1.8 0a.9.9 0 1 1 1.8 0ZM16.4 16.5a.9.9 0 1 1-1.8 0a.9.9 0 1 1 1.8 0ZM9 8.5V3", fill: "M9 3l5 2-5 2Z" }
};

for (var g in gauges)
    sprinkle[g] = lattice[g] = round[g] = piping[g] = gauges[g];
var sets = { sprinkle: { rule: rule, drawings: sprinkle }, lattice: { rule: rule, drawings: lattice },
    round: { rule: rule, drawings: round }, piping: { rule: rule, drawings: piping } };
