.pragma library

// Light cycle's own icons (Themes.js glyphs "circuit"), drawn by WorldGlyph: each is light trails (as few as reads; a
// trail may run back over itself) of straight runs at 0, 45 and 90 degrees, square caps, mitred joins,
// 2 px chamfers where a drawing would round a corner. The light is the line itself: no shading or glow; the colour is
// the role's one neon (the caller's colour). level: a block inside the trail, lit only where the drawing is a gauge
// filling up (PropFill), so its level reads; fill (shared skeletons only): a block lit always, where a thing is full.
// The rule set, one place: the trail's width on the 24 px grid and its least width in real pixels (drawn in whole
// pixels, snap below); a drawing's small variant (s) at smallAt px and under; faint, the alpha of what is not reached;
// the Material Symbols the look's other glyphs use; the world piece colour (Themes.js pieces) every app's frame takes;
// how much of the tile the app's icon takes (the plate's opening).
var rule = { stroke: 1.5, minPx: 2, smallAt: 18, faint: 0.35, font: "Material Symbols Sharp", weight: 300, piece: { "": 0 }, app: 0.86 };

// the trail's width at a real size, in whole pixels
function width(size) {
    return Math.max(rule.minPx, Math.round(rule.stroke * size / 24));
}
// a path (absolute M L H V Z only) at a real size with every point on the pixel grid, on pixel centres for an odd
// width: a run is one sharp line at 16 and 24 px, never a grey one between two pixels
function snap(d, size) {
    var k = size / 24, half = width(size) % 2 ? 0.5 : 0;
    var p = function (v) { return Math.round(v * k - half) + half; };
    return (d || "").replace(/([MLHVZ])([^MLHVZ]*)/g, function (m, c, a) {
        var v = a.trim() ? a.trim().split(/[\s,]+/).map(Number) : [];
        return c + v.map(p).join(" ");
    });
}

var drawings = {
    // ---- the grid's props (Themes.js props.lightcycle) ----
    // the club: the bean jar (lid, neck, shoulders; its beans the level) and a café tin (lid, knob, a lit bean on its label)
    prop_jar: { d: "M8 3H16V6H8V3M9 6V8L5 12V19L7 21H17L19 19V12L15 8V6", level: "M8 17L9.5 15.5L11 17L9.5 18.5ZM13 17L14.5 15.5L16 17L14.5 18.5ZM10.5 13.5L12 12L13.5 13.5L12 15Z" },
    prop_tin: { d: "M4 6H20V9H4V6M5 9V20H19V9M10 6V4H14V6M5 12H19M5 17H19", fill: "M12 12.5L14 14.5L12 16.5L10 14.5Z" },
    // emblem: an identity disc in flight: the rim, the centre hole, the trails behind it
    prop_disc: { d: "M11 4H17L22 9V15L17 20H11L6 15V9L11 4M13 11H15V13H13V11M1 9H4M1 15H4" }, // round, its hole, two trails behind: thrown
    // tool: a light cycle from the side: a long low body over two small wheels, rising to the handlebar at the front
    prop_cycle: { d: "M4 14H5.5L7 15.5V18.5L5.5 20H2.5L1 18.5V15.5L2.5 14H4V11H16L19 14H21.5L23 15.5V18.5L21.5 20H18.5L17 18.5V15.5L18.5 14H19L16 11L18 9H20" },
    // the counter (the coffee game): a joystick, its ball on the stick
    prop_joystick: { d: "M3 15H21L22 16V20L21 21H3L2 20V16L3 15M15 15L9.1 9.1M5.75 4H8.25L10 5.75V8.25L8.25 10H5.75L4 8.25V5.75L5.75 4M5 15V13H8V15" },
    // battery: a power cell standing on end
    prop_cell: { d: "M10 3H14V5H16L18 7V19L16 21H8L6 19V7L8 5H10V3", level: "M8.75 8H15.25V18.5H8.75Z" },
    // the workspaces: a trail marker
    prop_chevron: { d: "M7 4L15 12L7 20" },
    // the tray: an in-tray, its front dipped where things go in
    prop_recognizer: { d: "M3 13H8L10 15H14L16 13H21V20H3V13V4H21V13" },
    // money: a bit, a cut gem: its table, girdle and facets
    prop_bit: { d: "M9 3H15L21 9V15L15 21H9L3 15V9L9 3M15 8.5H10.5L9.5 9.5V11.5L10.5 12.5H13.5L14.5 13.5V14.5L13.5 15.5H9M12 6.5V17.5",
        s: { d: "M9 3H15L21 9V15L15 21H9L3 15V9L9 3M12 7.5V16.5M9.5 9.5H14.5M9.5 14.5H14.5" } },
    // temperature: a thermometer with two marks
    prop_heat: { d: "M16 7H14V5L12 3L10 5V15L8 17V19L10 21H14L16 19V17L14 15V11H16", level: "M11.4 6.5H12.6V16.5H13.4V19.2H10.6V16.5H11.4Z" },
    // CPU: a chip with two pins a side
    prop_core: { d: "M9 7H9.5V4H10.5V7H13.5V4H14.5V7H15L17 9V9.5H20V10.5H17V13.5H20V14.5H17V15L15 17H14.5V20H13.5V17H10.5V20H9.5V17H9L7 15V14.5H4V13.5H7V10.5H4V9.5H7V9L9 7",
        s: { d: "M8 6H16L18 8V16L16 18H8L6 16V8ZM9.5 3V6M14.5 3V6M9.5 18V21M14.5 18V21M3 9.5H6M3 14.5H6M18 9.5H21M18 14.5H21" } }, // small: the pins clear of each other at 2 px
    // memory: a memory chip, a wide package with its notch and a row of pins along each side
    prop_ram: { d: "M4 8H6V5V8H10V5V8H14V5V8H18V5V8H20V16H18V19V16H14V19V16H10V19V16H6V19V16H4V13.5H5.5V10.5H4V8",
        s: { d: "M4 8H8V5V8H16V5V8H20V16H16V19V16H8V19V16H4V13.5H5.5V10.5H4V8" } }, // small: two pins a side
    // disk: a drive: the case, two lines of its platters and the light
    prop_drive: { d: "M3 7H21L22 8V16L21 17H3L2 16V8L3 7M5 12H13", fill: "M16.5 11H19V13.5H16.5Z" },

    // ---- Material names the grid draws itself (the "cyber" swaps were chips, or duplicates) ----
    // a favourite: an eight-pointed star
    star: { d: "M12 2L15 5H19V9L22 12L19 15V19H15L12 22L9 19H5V15L2 12L5 9V5H9L12 2" },
    // settings: a gear with eight teeth
    settings: { d: "M9.5 6H10.5V3H13.5V6H14.5L15.25 6.75L17.25 4.75L19.25 6.75L17.25 8.75L18 9.5V10.5H21V13.5H18V14.5L17.25 15.25L19.25 17.25L17.25 19.25L15.25 17.25L14.5 18H13.5V21H10.5V18H9.5L8.75 17.25L6.75 19.25L4.75 17.25L6.75 15.25L6 14.5V13.5H3V10.5H6V9.5L6.75 8.75L4.75 6.75L6.75 4.75L8.75 6.75L9.5 6",
        s: { d: "M10 7H14L17 10V14L14 17H10L7 14V10L10 7M12 3.5V7M12 17V20.5M3.5 12H7M17 12H20.5M15.5 8.5L17.5 6.5M8.5 8.5L6.5 6.5M15.5 15.5L17.5 17.5M8.5 15.5L6.5 17.5" } }, // small: eight even teeth round the hole (six read as a beetle)
    // search: a lens and its handle
    search: { d: "M20 20L14.5 14.5L16 13V7L13 4H7L4 7V13L7 16H13L14.5 14.5" },
    // lock: a padlock
    lock: { d: "M8 10V6L10 4H14L16 6V10H17L19 12V19L17 21H7L5 19V12L7 10H17" },
    // coffee: a cup, its handle and one wisp of steam
    coffee: { d: "M11 2L9 4L11 6V9H5V16L8 19H14L17 16V14H19L20 13V11L19 10H17V9H11" },
    // music: a quaver
    music_note: { d: "M15 11V8L11 4H10V17L8 19H6L4 17L6 15H10" },
    // keep awake ("stay on the grid"): the grid
    grid_on: { d: "M3 3H21V21H3V3V9H21V15H3V21H9V3H15V21" },

    headphones: { d: "M2 13H7V21H2V13H4.5V9L9.5 4H14.5L19.5 9V13H17V21H22V13H19.5" }, // cups wider than the band (an even U read as a magnet)
    // power: the ring and the line through its top (on/off)
    power_settings_new: { d: "M12 12V4H8L4 8V16L8 20H16L20 16V8L16 4H12V2" },
    // suspend: the crescent and, apart from it, a z
    bedtime: { d: "M15 4H9L4 9V15L9 20H15L10 15V9L15 4M16.5 3H22L16.5 8.5H22" },
};
// the same thing gets the same drawing: Material's CPU, RAM and drive glyphs are the gauges' props
drawings.memory = drawings.prop_core;
drawings.memory_alt = drawings.prop_ram;
drawings.hard_drive = drawings.prop_drive;
