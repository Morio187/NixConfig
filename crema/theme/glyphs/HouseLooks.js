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
    // an upright hard disk: its platter, the arm reading it, the hub solid
    prop_drive: { d: "M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM17 10a5 5 0 1 1-10 0a5 5 0 1 1 10 0ZM16 18.5L12.8 13.2", fill: "M13.3 10a1.3 1.3 0 1 1-2.6 0a1.3 1.3 0 1 1 2.6 0Z", level: "M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" }
};

// Donut town: a cartoon town's plant, its lunch hour and its couch
var sprinkle = {
    // the workspaces: a donut seen from above, its hole open; empty a plain one, with windows iced (a wavy edge, a few
    // sprinkles cut out from 24 px up), active bitten
    prop_donut: { d: "M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0ZM15.6 12a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0Z", fill: "M19.25 12L19.06 12.46L18.76 12.89L18.39 13.27L18.04 13.62L17.74 13.95L17.54 14.3L17.44 14.68L17.42 15.13L17.43 15.63L17.41 16.15L17.32 16.67L17.13 17.13L16.81 17.49L16.39 17.72L15.89 17.83L15.37 17.83L14.85 17.77L14.37 17.72L13.94 17.71L13.55 17.8L13.19 17.99L12.83 18.27L12.43 18.6L12 18.9L11.53 19.13L11.05 19.22L10.58 19.15L10.15 18.92L9.77 18.57L9.46 18.14L9.19 17.7L8.93 17.31L8.66 17L8.33 16.78L7.94 16.63L7.47 16.53L6.96 16.42L6.46 16.25L6.02 16L5.68 15.65L5.49 15.21L5.43 14.72L5.51 14.2L5.66 13.7L5.84 13.23L5.97 12.79L6.01 12.39L5.95 12L5.79 11.59L5.57 11.15L5.35 10.68L5.19 10.18L5.15 9.67L5.26 9.21L5.51 8.8L5.9 8.48L6.37 8.24L6.86 8.06L7.33 7.9L7.72 7.72L8.04 7.49L8.29 7.17L8.5 6.77L8.72 6.31L8.96 5.84L9.28 5.43L9.66 5.12L10.11 4.95L10.6 4.95L11.09 5.09L11.56 5.33L12 5.6L12.4 5.85L12.79 6.03L13.17 6.1L13.59 6.07L14.05 5.97L14.55 5.85L15.07 5.77L15.58 5.79L16.05 5.94L16.43 6.23L16.7 6.64L16.88 7.12L16.96 7.65L17.01 8.15L17.08 8.61L17.2 9L17.41 9.33L17.72 9.63L18.1 9.93L18.51 10.26L18.88 10.63L19.15 11.06L19.28 11.52ZM15.6 12a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0ZM5.61 10.51L7.16 8.95L7.87 9.66L6.31 11.22ZM13.8 6.48L16 6.48L16 7.48L13.8 7.48ZM11.73 18.5L9.82 17.4L10.32 16.53L12.23 17.63ZM17.95 12.88L17.95 15.08L16.95 15.08L16.95 12.88Z", s: { d: "M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0ZM15.9 12a3.9 3.9 0 1 1-7.8 0a3.9 3.9 0 1 1 7.8 0Z", fill: "M19.25 12L19.08 12.46L18.79 12.89L18.45 13.28L18.12 13.64L17.83 13.98L17.64 14.33L17.53 14.73L17.49 15.17L17.48 15.66L17.44 16.18L17.34 16.68L17.13 17.13L16.81 17.49L16.39 17.73L15.91 17.84L15.39 17.87L14.88 17.83L14.4 17.8L13.97 17.81L13.58 17.9L13.21 18.08L12.84 18.35L12.44 18.65L12 18.93L11.53 19.14L11.05 19.22L10.58 19.15L10.14 18.93L9.76 18.59L9.44 18.19L9.16 17.77L8.89 17.39L8.61 17.08L8.27 16.86L7.88 16.7L7.42 16.58L6.93 16.45L6.44 16.26L6.01 16L5.68 15.65L5.48 15.21L5.42 14.73L5.48 14.21L5.61 13.71L5.76 13.24L5.87 12.81L5.91 12.4L5.85 12L5.71 11.59L5.51 11.15L5.31 10.67L5.17 10.17L5.14 9.67L5.26 9.21L5.51 8.8L5.88 8.47L6.34 8.22L6.81 8.02L7.26 7.85L7.66 7.66L7.98 7.41L8.24 7.1L8.46 6.7L8.69 6.26L8.95 5.81L9.27 5.42L9.66 5.12L10.11 4.95L10.6 4.94L11.09 5.06L11.56 5.28L12 5.53L12.41 5.77L12.8 5.93L13.19 6.01L13.61 5.99L14.07 5.9L14.57 5.81L15.08 5.75L15.59 5.78L16.05 5.94L16.43 6.23L16.71 6.63L16.9 7.1L17 7.61L17.07 8.11L17.15 8.56L17.29 8.95L17.5 9.29L17.8 9.6L18.17 9.91L18.55 10.24L18.9 10.63L19.16 11.06L19.28 11.52ZM15.9 12a3.9 3.9 0 1 1-7.8 0a3.9 3.9 0 1 1 7.8 0Z" } },
    prop_donut_empty: { d: "M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0ZM15.6 12a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0Z", s: { d: "M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0ZM15.9 12a3.9 3.9 0 1 1-7.8 0a3.9 3.9 0 1 1 7.8 0Z" } },
    prop_donut_active: { d: "M19.87 7.64A9 9 0 1 1 14.93 3.49A3.6 3.6 0 0 0 19.87 7.64ZM15.6 12a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0Z", fill: "M19.25 12L19.06 12.46L18.76 12.89L18.39 13.27L18.04 13.62L17.74 13.95L17.54 14.3L17.44 14.68L17.42 15.13L17.43 15.63L17.41 16.15L17.32 16.67L17.13 17.13L16.81 17.49L16.39 17.72L15.89 17.83L15.37 17.83L14.85 17.77L14.37 17.72L13.94 17.71L13.55 17.8L13.19 17.99L12.83 18.27L12.43 18.6L12 18.9L11.53 19.13L11.05 19.22L10.58 19.15L10.15 18.92L9.77 18.57L9.46 18.14L9.19 17.7L8.93 17.31L8.66 17L8.33 16.78L7.94 16.63L7.47 16.53L6.96 16.42L6.46 16.25L6.02 16L5.68 15.65L5.49 15.21L5.43 14.72L5.51 14.2L5.66 13.7L5.84 13.23L5.97 12.79L6.01 12.39L5.95 12L5.79 11.59L5.57 11.15L5.35 10.68L5.19 10.18L5.15 9.67L5.26 9.21L5.51 8.8L5.9 8.48L6.37 8.24L6.86 8.06L7.33 7.9L7.72 7.72L8.04 7.49L8.29 7.17L8.5 6.77L8.72 6.31L8.96 5.84L9.28 5.43L9.66 5.12L10.11 4.95L10.6 4.95L11.09 5.09L11.56 5.33L12 5.6L12.4 5.85L12.79 6.03L13.17 6.1L13.53 6.09L13.55 6.15L13.58 6.23L13.65 6.38L13.8 6.7L14.11 7.24L14.65 7.91L15.31 8.5L15.9 8.88L16.32 9.09L16.62 9.22L16.86 9.3L17.1 9.37L17.39 9.44L17.72 9.63L18.1 9.93L18.51 10.26L18.88 10.63L19.15 11.06L19.28 11.52ZM15.6 12a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0ZM5.61 10.51L7.16 8.95L7.87 9.66L6.31 11.22ZM11.73 18.5L9.82 17.4L10.32 16.53L12.23 17.63ZM17.95 12.88L17.95 15.08L16.95 15.08L16.95 12.88Z", s: { d: "M19.87 7.64A9 9 0 1 1 14.93 3.49A3.6 3.6 0 0 0 19.87 7.64ZM15.9 12a3.9 3.9 0 1 1-7.8 0a3.9 3.9 0 1 1 7.8 0Z", fill: "M19.25 12L19.08 12.46L18.79 12.89L18.45 13.28L18.12 13.64L17.83 13.98L17.64 14.33L17.53 14.73L17.49 15.17L17.48 15.66L17.44 16.18L17.34 16.68L17.13 17.13L16.81 17.49L16.39 17.73L15.91 17.84L15.39 17.87L14.88 17.83L14.4 17.8L13.97 17.81L13.58 17.9L13.21 18.08L12.84 18.35L12.44 18.65L12 18.93L11.53 19.14L11.05 19.22L10.58 19.15L10.14 18.93L9.76 18.59L9.44 18.19L9.16 17.77L8.89 17.39L8.61 17.08L8.27 16.86L7.88 16.7L7.42 16.58L6.93 16.45L6.44 16.26L6.01 16L5.68 15.65L5.48 15.21L5.42 14.73L5.48 14.21L5.61 13.71L5.76 13.24L5.87 12.81L5.91 12.4L5.85 12L5.71 11.59L5.51 11.15L5.31 10.67L5.17 10.17L5.14 9.67L5.26 9.21L5.51 8.8L5.88 8.47L6.34 8.22L6.81 8.02L7.26 7.85L7.66 7.66L7.98 7.41L8.24 7.1L8.46 6.7L8.69 6.26L8.95 5.81L9.27 5.42L9.66 5.12L10.11 4.95L10.6 4.94L11.09 5.06L11.56 5.28L12 5.53L12.41 5.77L12.8 5.93L13.19 6.01L13.51 6.02L13.53 6.1L13.57 6.19L13.64 6.36L13.79 6.7L14.11 7.24L14.65 7.91L15.31 8.5L15.91 8.89L16.35 9.11L16.67 9.23L16.92 9.32L17.18 9.39L17.47 9.45L17.8 9.6L18.17 9.91L18.55 10.24L18.9 10.63L19.16 11.06L19.28 11.52ZM15.9 12a3.9 3.9 0 1 1-7.8 0a3.9 3.9 0 1 1 7.8 0Z" } },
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
    // the workspaces: a round door; empty only its frame, with windows shut (its planks, the knob solid), active swung
    // open (the doorway solid)
    prop_door: { d: "M20.5 12a8.5 8.5 0 1 1-17 0a8.5 8.5 0 1 1 17 0ZM9.2 4V20M14.8 4V20", fill: "M13.4 12a1.4 1.4 0 1 1-2.8 0a1.4 1.4 0 1 1 2.8 0Z" },
    prop_door_empty: { d: "M20.5 12a8.5 8.5 0 1 1-17 0a8.5 8.5 0 1 1 17 0Z" },
    prop_door_active: { d: "M21 12a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0ZM8 12a2.5 6.5 0 1 1-5 0a2.5 6.5 0 1 1 5 0Z", fill: "M21 12a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0Z" },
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
    // a balloon whisk, its handle solid
    prop_whisk: { d: "M12 14.5C5.5 11 6.5 3 12 3S18.5 11 12 14.5ZM12 14.5C9 11 9.3 4.5 12 3M12 14.5C15 11 14.7 4.5 12 3", fill: "M11 14h2v6a1 1 0 0 1-2 0Z" },
    // a pepper mill: its knob (solid), the cap, the waist and the base
    prop_mill: { d: "M8.5 20.5h7a1 1 0 0 0 1-1V19c0-2.8-2.5-4.2-2.5-7.5c0-1.4.4-2.4 1.2-3.5H8.8C9.6 9.1 10 10.1 10 11.5C10 14.8 7.5 16.2 7.5 19v.5a1 1 0 0 0 1 1ZM8.8 8C8 5.6 9.8 4.5 12 4.5S16 5.6 15.2 8M7.8 17.5h8.4", fill: "M13.1 3.9a1.1 1.1 0 1 1-2.2 0a1.1 1.1 0 1 1 2.2 0Z" },
    // a wheel of cheese, a wedge cut out of it
    prop_wheel: { d: "M14.2 12.38A8.5 3.5 0 1 1 19.7 10.48L12 9ZM3.5 9v5.5A8.5 3.5 0 0 0 14.2 17.88V12.38M12 9v5.5L14.2 17.88M12 14.5L19.7 15.98V10.48M19.7 15.98A8.5 3.5 0 0 0 20.5 14.5V9" },
    // a wedge of cheese: its top and front faces, the holes; empty without its holes, active with a flag stuck in it
    prop_cheese: { d: "M3 11l12.5-5.5L21 11v7.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 11h18M8.9 15.5a.9.9 0 1 1-1.8 0a.9.9 0 1 1 1.8 0ZM16.4 16.5a.9.9 0 1 1-1.8 0a.9.9 0 1 1 1.8 0Z" },
    prop_cheese_empty: { d: "M3 11l12.5-5.5L21 11v7.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 11h18" },
    prop_cheese_active: { d: "M3 11l12.5-5.5L21 11v7.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 11h18M8.9 15.5a.9.9 0 1 1-1.8 0a.9.9 0 1 1 1.8 0ZM16.4 16.5a.9.9 0 1 1-1.8 0a.9.9 0 1 1 1.8 0ZM9 8.5V3", fill: "M9 3l5 2-5 2Z" }
};

for (var g in gauges)
    sprinkle[g] = lattice[g] = round[g] = piping[g] = gauges[g];
var sets = { sprinkle: { rule: rule, drawings: sprinkle }, lattice: { rule: rule, drawings: lattice },
    round: { rule: rule, drawings: round }, piping: { rule: rule, drawings: piping } };
