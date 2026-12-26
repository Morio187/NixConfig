.pragma library

// Great hall's own icons (Themes.js glyphs "nib"), drawn by WorldGlyph: each path is inked with a broad nib held at
// `angle`, so a stroke across the nib is `thick` and one along it `thin`, its ends cut square to the nib. Corners are
// sharp (mitred). One warm candle light from the top left: the lit part is the one gilt fill, under the ink.
// The rule set, one place: the engine (WorldGlyph); angle in degrees; thick and thin on the 24 px grid; at smallAt px and under, smallThick,
// smallThin and a drawing's small variant (s); faint, the alpha of what is not reached (above
// the house's: the nib's thin side fades sooner); gilt for espresso and latte; the
// Material Symbols the look's other glyphs use; the house colour (Themes.js pieces) each kind of app's banner takes
// (Glyphs.appKind; "" for the rest); and how much of the tile the app's icon takes: the banner's full width, the banner
// showing as its rod and tails.
var rule = { engine: "nib", angle: 30, thick: 2.6, thin: 0.8, smallAt: 18, smallThick: 3.3, smallThin: 1.1, faint: 0.5, gilt: ["#e8b850", "#9a6a0c"], font: "Material Symbols Sharp", weight: 500, piece: { terminal: 1, files: 1, editor: 1, settings: 1, browser: 0, chat: 0, music: 3, "": 2 }, app: 0.72 };

// d: the inked strokes; gilt: the lit part, filled; level: what a gauge fills (PropFill), in the gauge's colour
var drawings = {
    // ---- the hall's props (Themes.js props.greathall) ----
    // emblem: a wand, its grip ringed, a spark at its tip
    prop_wand: { d: "M20 20L8 8M17.6 15.2l-2.4 2.4M15.8 13.4l-2.4 2.4", gilt: "M5.6 1.8L6.5 4.7L9.4 5.6L6.5 6.5L5.6 9.4L4.7 6.5L1.8 5.6L4.7 4.7Z",
        s: { d: "M21.5 21.5L9 9M21.5 18.5L18.5 21.5L14.5 17.5L17.5 14.5Z", gilt: "M21.5 18.5L18.5 21.5L14.5 17.5L17.5 14.5ZM5.5 .8L7 4L10.2 5.5L7 7L5.5 10.2L4 7L.8 5.5L4 4Z" } }, // small: a lit grip and a big spark, so it holds its size
    // tool: a broom: a long diagonal handle, a gilt binding band, a fanned head of straw on an arc (a closed head read as a bell)
    prop_broom: { d: "M1.5 1.5L10 10M8 12L12 8M9.3 13.3L13.3 9.3M9.3 13.3L11.5 21A16 16 0 0 0 21 11.5L13.3 9.3M11.8 14.8L14 20M14.8 11.8L20 14", gilt: "M8 12L12 8L13.3 9.3L9.3 13.3Z",
        s: { d: "M1.5 1.5L10 10M8 12L12 8M9.3 13.3L11.5 21.5A16.5 16.5 0 0 0 21.5 11.5L13.3 9.3Z", gilt: "M9.3 13.3L11.5 21.5A16.5 16.5 0 0 0 21.5 11.5L13.3 9.3Z" } }, // small: the head solid
    // the counter (the coffee game): the game's winged ball, gilt
    prop_wingball: { d: "M15.5 13a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0ZM8.6 12L1 8.5L2.5 11L1.5 12.5L4 13L3.5 14.5L8.6 13.5M15.4 12L23 8.5L21.5 11L22.5 12.5L20 13L20.5 14.5L15.4 13.5", gilt: "M15.5 13a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0Z" }, // a small ball, the wings spread level (a big ball under raised wings read as an owl)
    // battery: a goblet on its stem and foot, the wine lit at the left
    prop_goblet: { d: "M5 3.5h14c0 5.2-3 8.8-7 9.5c-4-.7-7-4.3-7-9.5ZM12 13v5.5M7 21c1-2 3-2.8 5-2.8s4 .8 5 2.8Z", level: "M5 3.5h14c0 5.2-3 8.8-7 9.5c-4-.7-7-4.3-7-9.5Z", gilt: "M6.8 5.5h5c-.1 2.8-1.2 4.9-3 5.6C7.8 10 7 8 6.8 5.5Z" },
    // the workspaces: a house banner on its rod, its foot cut in three points (a pointed tail read as a bookmark), a gilt crest
    prop_pennant: { d: "M3 4h18M6 4v15l3-3 3 3 3-3 3 3V4", gilt: "M12 7.5l2.2 2.7L12 13l-2.2-2.8Z" },
    // the tray: a cauldron on three legs, bubbles over the brew
    prop_cauldron: { d: "M3 10h18M4.8 10c-.6 6.4 2.6 10 7.2 10s7.8-3.6 7.2-10M7.5 18.8L6.5 21.5M16.5 18.8l1 2.7", gilt: "M11.4 6.2a1.6 1.6 0 1 1-3.2 0a1.6 1.6 0 1 1 3.2 0ZM15.6 4.2a1.2 1.2 0 1 1-2.4 0a1.2 1.2 0 1 1 2.4 0Z" },
    // money: a galleon, a thick gold coin seen from above
    prop_galleon: { d: "M3.5 10a8.5 5.5 0 1 1 17 0a8.5 5.5 0 1 1-17 0ZM3.5 10v3.5a8.5 5.5 0 0 0 17 0V10M8.5 10.2l3.5-2.4 3.5 2.4", gilt: "M3.5 10a8.5 5.5 0 1 1 17 0a8.5 5.5 0 1 1-17 0Z" },
    // temperature: a candle in its dish, the flame lit
    prop_candle: { d: "M9 20.5V10.5h6v10M15 10.5v3.8M12 10.5V8.8M4.5 20.5h15", level: "M9 20.5V10.5h6v10Z", gilt: "M12 2.2c1.9 2 2.7 3.5 2.7 4.7a2.7 2.7 0 0 1-5.4 0c0-1.2.8-2.7 2.7-4.7Z" },
    // CPU: a seeing glass on a wide stand (a narrow foot read as a light bulb), a glint at the top left
    prop_orb: { d: "M19 9.5a7 7 0 1 1-14 0a7 7 0 1 1 14 0ZM8 16.5h8l1.5 4.5h-11Z", gilt: "M8.2 9.1a3.8 3.8 0 0 1 3.4-3.8c-.4 1.6-1.6 3-3.4 3.8Z" },
    // memory: a square chip, pins on all four sides, the die lit (a long chip read as a capsule)
    prop_memchip: { d: "M6 6h12v12H6ZM8.5 3.5V6M12 3.5V6M15.5 3.5V6M8.5 18v2.5M12 18v2.5M15.5 18v2.5M3.5 8.5H6M3.5 12H6M3.5 15.5H6M18 8.5h2.5M18 12h2.5M18 15.5h2.5", gilt: "M9.5 9.5h5v5h-5Z",
        s: { d: "M6.5 6.5h11v11h-11ZM9.5 3V6.5M14.5 3V6.5M9.5 17.5V21M14.5 17.5V21M3 9.5h3.5M3 14.5h3.5M17.5 9.5H21M17.5 14.5H21", gilt: "M9.5 9.5h5v5h-5Z" } }, // small: two pins a side
    // the club: the bean jar (lid, neck, shoulders, gilt beans) and a café tin (lid, knob, a gilt bean on its label)
    prop_jar: { d: "M7 3h10v3H7ZM8 6v1.5C5.5 8.5 4.5 10.5 4.5 13v8h15v-8c0-2.5-1-4.5-3.5-5.5V6", gilt: "M7 17.8a2.2 1.5 0 1 0 4.4 0a2.2 1.5 0 1 0-4.4 0ZM12.6 17.8a2.2 1.5 0 1 0 4.4 0a2.2 1.5 0 1 0-4.4 0ZM9.8 14.6a2.2 1.5 0 1 0 4.4 0a2.2 1.5 0 1 0-4.4 0Z" },
    prop_tin: { d: "M4.5 6.5h15v3h-15ZM5.5 9.5v11h13v-11M10 6.5V4.5h4v2M12.4 12.9c-1.2 1.4-1.2 4.8 0 6.2", gilt: "M14.4 16a2.4 3.2 0 1 1-4.8 0a2.4 3.2 0 1 1 4.8 0Z" },
    // disk: a chest, its high domed lid and a big gilt lock
    prop_chest: { d: "M2.5 12h19v8h-19ZM2.5 12V10c0-2.5 2-4 4.5-4h10c2.5 0 4.5 1.5 4.5 4v2M7 6.2V20M17 6.2V20", level: "M2.5 12h19v8h-19Z", gilt: "M10.5 10.5h3v4h-3Z" }, // wide and low, strapped (the jar stands tall)

    // ---- Material names the hall draws itself (the "magic" swaps were duplicates or stock) ----
    // a favourite: a five-pointed star, gilt
    star: { d: "M12 3.6L14.29 9.64L20.75 9.96L15.71 14.01L17.41 20.24L12 16.7L6.59 20.24L8.29 14.01L3.25 9.96L9.71 9.64Z", gilt: "M12 3.6L14.29 9.64L20.75 9.96L15.71 14.01L17.41 20.24L12 16.7L6.59 20.24L8.29 14.01L3.25 9.96L9.71 9.64Z" },
    // settings: a six-toothed gear with its hub
    settings: { d: "M9.23 5.79L9.72 3.09L14.28 3.09L14.77 5.79L15.99 6.49L18.58 5.57L20.86 9.51L18.76 11.3L18.76 12.7L20.86 14.49L18.58 18.43L15.99 17.51L14.77 18.21L14.28 20.91L9.72 20.91L9.23 18.21L8.01 17.51L5.42 18.43L3.14 14.49L5.24 12.7L5.24 11.3L3.14 9.51L5.42 5.57L8.01 6.49ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0Z",
        s: { d: "M9.23 5.79L9.72 3.09L14.28 3.09L14.77 5.79L15.99 6.49L18.58 5.57L20.86 9.51L18.76 11.3L18.76 12.7L20.86 14.49L18.58 18.43L15.99 17.51L14.77 18.21L14.28 20.91L9.72 20.91L9.23 18.21L8.01 17.51L5.42 18.43L3.14 14.49L5.24 12.7L5.24 11.3L3.14 9.51L5.42 5.57L8.01 6.49ZM14 12a2 2 0 1 1-4 0a2 2 0 1 1 4 0Z" } },
    // search: a reading glass, the lens lit at the top left
    search: { d: "M16.5 10a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0ZM14.8 14.8L21 21", gilt: "M6 9.6a4 4 0 0 1 3.6-4c-.4 1.8-1.7 3.2-3.6 4Z" },
    // lock: a padlock, the keyhole gilt
    lock: { d: "M4.5 10.5h15v10.5h-15ZM7.5 10.5V7a4.5 4.5 0 0 1 9 0v3.5", gilt: "M13.4 14.2a1.4 1.4 0 0 1-.7 1.2l.6 2.8h-2.6l.6-2.8a1.4 1.4 0 1 1 2.1-1.2Z" },
    // mail: a letter, its flap held by a gilt seal
    mail: { d: "M3 5.5h18v13H3ZM3 5.5l9 7.5 9-7.5", gilt: "M14.4 13.2a2.4 2.4 0 1 1-4.8 0a2.4 2.4 0 1 1 4.8 0Z" },
    // coffee: a tankard, hooped, steaming
    coffee: { d: "M4.5 9h11v12h-11ZM15.5 11.5h2.5a1.5 1.5 0 0 1 1.5 1.5v3.5a1.5 1.5 0 0 1-1.5 1.5h-2.5M10.5 2c-1.6 1.2-1.6 2.4 0 3.5s1.6 2.3 0 3", gilt: "M4.5 12h11v2h-11ZM4.5 17h11v2h-11Z" },

    // the order pad's pen: a quill, its vane lit
    draw: { d: "M3.5 20.5L14.5 9.5M20.5 3C14 3.5 9.5 8 8.5 15.5C15.5 14.5 19.5 10 20.5 3Z", gilt: "M20.5 3C14 3.5 9.5 8 8.5 15.5C15.5 14.5 19.5 10 20.5 3Z" },

    // ---- the power menu and the OSD, as the house decided: plain things, drawn in the hall's hand ----
    mic: { d: "M9 3h6v10.5H9ZM5.5 10.5c0 4 2.9 6.5 6.5 6.5s6.5-2.5 6.5-6.5M12 17v4M8 21h8", gilt: "M9 3h6v5H9Z" },
    mic_off: { d: "M9 3h6v10.5H9ZM5.5 10.5c0 4 2.9 6.5 6.5 6.5s6.5-2.5 6.5-6.5M12 17v4M8 21h8M3.5 3.5l17 17" },
    headphones: { d: "M4 15v-3a8 8 0 0 1 16 0v3M3.5 14.5h4v7h-4ZM16.5 14.5h4v7h-4Z", gilt: "M3.5 14.5h4v7h-4ZM16.5 14.5h4v7h-4Z" },
    power_settings_new: { d: "M7 6a8 8 0 1 0 10 0M12 2.5v9" },
    // widgets: three tiles and a fourth on its corner, apart (the skeleton's touch under the broad nib)
    widgets: { d: "M3 3h7v7H3ZM3 14h7v7H3ZM14 14h7v7h-7ZM17.5 2L22 6.5L17.5 11L13 6.5Z" },
    // a paw, inked solid: the main pad an outline, a loop inside it and a stroke at its heart, each toe an oval with a stroke
    // down its middle (the skeleton's dot toes fell apart under the nib and weighed far less than the gift beside them)
    pets: { d: "M12 11C14.8 11 18.2 14.6 18.2 17.4C18.2 19.8 15.9 21 12 20C8.1 21 5.8 19.8 5.8 17.4C5.8 14.6 9.2 11 12 11ZM12 13.6C13.8 13.6 15.8 15.9 15.8 17.3C15.8 18.4 14.4 18.6 12 18.1C9.6 18.6 8.2 18.4 8.2 17.3C8.2 15.9 10.2 13.6 12 13.6ZM10 16.6H14M6.8 10.3a1.5 1.9 0 1 1-3 0a1.5 1.9 0 1 1 3 0ZM5.3 9.7v1.2M10.5 5.6a1.5 1.9 0 1 1-3 0a1.5 1.9 0 1 1 3 0ZM9 5v1.2M16.5 5.6a1.5 1.9 0 1 1-3 0a1.5 1.9 0 1 1 3 0ZM15 5v1.2M20.2 10.3a1.5 1.9 0 1 1-3 0a1.5 1.9 0 1 1 3 0ZM18.7 9.7v1.2" },
    // suspend: the moon and a z
    bedtime: { d: "M11 3.5A8.5 8.5 0 1 0 20 13.5A7 7 0 0 1 11 3.5ZM15 3h4.5l-4.5 5h4.5", gilt: "M11 3.5A8.5 8.5 0 1 0 20 13.5A7 7 0 0 1 11 3.5Z" },
};
// the same thing gets the same drawing: Material's CPU, RAM and drive glyphs are the gauges' props
drawings.memory = drawings.prop_orb;
drawings.memory_alt = drawings.prop_memchip;
drawings.hard_drive = drawings.prop_chest;
