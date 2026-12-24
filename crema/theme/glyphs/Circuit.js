.pragma library

// Light cycle's own icons (Themes.js glyphs "circuit"), drawn by WorldGlyph: each is light trails (as few as reads; a
// trail may run back over itself) of straight runs at 0, 45 and 90 degrees, square caps, mitred joins,
// 2 px chamfers where a drawing would round a corner. The light is the line itself: no shading or glow; the colour is
// the role's one neon (the caller's colour). level: a block inside the trail, lit only where the drawing is a gauge
// filling up (PropFill), so its level reads; fill (shared skeletons only): a block lit always, where a thing is full.
// The rule set, one place: the engine (WorldGlyph, Skeleton.js); the trail's width on the 24 px grid and its least width in real pixels (drawn in whole
// pixels, snap below); a drawing's small variant (s) at smallAt px and under; faint, the alpha of what is not reached;
// the Material Symbols the look's other glyphs use; the world piece colour (Themes.js pieces) every app's frame takes;
// how much of the tile the app's icon takes (the plate's opening).
var rule = { engine: "circuit", stroke: 1.5, minPx: 2, smallAt: 18, faint: 0.35, font: "Material Symbols Sharp", weight: 300, piece: { "": 0 }, app: 0.86 };

// the trail's width at a real size, in whole pixels, by a set's rule (another set on this engine passes its own)
function width(size, r) {
    r = r || rule;
    return Math.max(r.minPx, Math.round(r.stroke * size / 24));
}
// a path (absolute M L H V Z only) at a real size with every point on the pixel grid, on pixel centres for an odd
// width: a run is one sharp line at 16 and 24 px, never a grey one between two pixels
function snap(d, size, r) {
    var k = size / 24, half = width(size, r) % 2 ? 0.5 : 0;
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
    // emblem: an identity disc, tilted: its rim and its core joined by one spoke (trails behind it read as a camera)
    prop_disc: { d: "M2 12V10L5 7H19L22 10V14L19 17H5L2 14V12H7V11L8 10H16L17 11V13L16 14H8L7 13V12", // seen tilted, a flat disc, not a target
        s: { d: "M1.5 12V10.5L4.5 7.5H19.5L22.5 10.5V13.5L19.5 16.5H4.5L1.5 13.5V12M9 12H15" } }, // small: the rim and a core bar (the inner ring filled in)
    // tool: a light cycle: two big wheels on one axle line, the body's canopy over both, the handlebar at the front
    // (small wheels under a thin body lost the body)
    prop_cycle: { d: "M5 11H7L9 13V15H15V13L17 11H21L23 13V17L21 19H17L15 17V15H9V17L7 19H3L1 17V13L3 11H5L8 8H16L19 11L16 8V6H18" },
    // the counter (the coffee game): a joystick, its ball on the stick
    prop_joystick: { d: "M4 21V17L6 15H12V9H13L15 7V5L13 3H11L9 5V7L11 9H12V15H18L20 17V21H4" }, // upright (lying over it read as a pipe)
    // battery: a power cell standing on end
    prop_cell: { d: "M10 3H14V5H16L18 7V19L16 21H8L6 19V7L8 5H10V3", level: "M8.75 8H15.25V18.5H8.75Z" },
    // the workspaces: a trail marker
    prop_chevron: { d: "M7 4L15 12L7 20" },
    // the tray: an in-tray, its front dipped where things go in
    prop_recognizer: { d: "M3 13H8L10 15H14L16 13H21V20H3V13V4H21V13" },
    // money: a bit, a cut gem: its table, girdle and facets
    prop_bit: { d: "M3 9L7 5H17L21 9L12 18L3 9H21H17L13 5H11L7 9L12 14L17 9" }, // (a coin with a dollar read as any money)
    // temperature: a thermometer with two marks
    prop_heat: { d: "M16 7H14V5L12 3L10 5V15L8 17V19L10 21H14L16 19V17L14 15V11H16", level: "M11.4 6.5H12.6V16.5H13.4V19.2H10.6V16.5H11.4Z",
        s: { d: "M9 15V4.5L10.5 3H13.5L15 4.5V15L16.5 16.5V19.5L15 21H9L7.5 19.5V16.5L9 15", level: "M9 7.5H15V16.5H9ZM7.5 16.5H16.5V19.5H7.5Z" } }, // small: an open tube and its bulb, no tick (a blob at 16)
    // CPU: a chip with two pins a side
    prop_core: { d: "M9 7H9.5V4H10.5V7H13.5V4H14.5V7H15L17 9V9.5H20V10.5H17V13.5H20V14.5H17V15L15 17H14.5V20H13.5V17H10.5V20H9.5V17H9L7 15V14.5H4V13.5H7V10.5H4V9.5H7V9L9 7",
        s: { d: "M8 6H16L18 8V16L16 18H8L6 16V8ZM9.5 3V6M14.5 3V6M9.5 18V21M14.5 18V21M3 9.5H6M3 14.5H6M18 9.5H21M18 14.5H21" } }, // small: the pins clear of each other at 2 px
    // memory: a memory chip, a wide package with its notch and a row of pins along each side
    prop_ram: { d: "M4 8H6V5V8H10V5V8H14V5V8H18V5V8H20V16H18V19V16H14V19V16H10V19V16H6V19V16H4V13.5H5.5V10.5H4V8",
        s: { d: "M3 7.5H21V16.5H3V7.5M6 7.5V4.5M12 7.5V4.5M18 7.5V4.5M6 16.5V19.5M12 16.5V19.5M18 16.5V19.5" } }, // small: a wide body, three pins a side (two read as a mains plug)
    // disk: a drive: the case, two lines of its platters and the light
    prop_drive: { d: "M3 7H21L22 8V16L21 17H3L2 16V8L3 7M5 12H13", fill: "M16.5 11H19V13.5H16.5Z" },

    // ---- Material names the grid draws itself (the "cyber" swaps were chips, or duplicates) ----
    // a favourite: an eight-pointed star
    star: { d: "M12 2L15 5H19V9L22 12L19 15V19H15L12 22L9 19H5V15L2 12L5 9V5H9L12 2" },
    // settings: a gear with eight teeth and its hub
    settings: { d: "M9.5 6H10.5V3H13.5V6H14.5L15.25 6.75L17.25 4.75L19.25 6.75L17.25 8.75L18 9.5V10.5H21V13.5H18V14.5L17.25 15.25L19.25 17.25L17.25 19.25L15.25 17.25L14.5 18H13.5V21H10.5V18H9.5L8.75 17.25L6.75 19.25L4.75 17.25L6.75 15.25L6 14.5V13.5H3V10.5H6V9.5L6.75 8.75L4.75 6.75L6.75 4.75L8.75 6.75L9.5 6M11 9.5H13L14.5 11V13L13 14.5H11L9.5 13V11Z", // the hub (without it the teeth read as a sun)
        s: { d: "", fill: "M6 1.5H10.5V3H6ZM13.5 1.5H18V3H13.5ZM6 3H10.5V4.5H6ZM13.5 3H18V4.5H13.5ZM6 4.5H18V6H6ZM4.5 6H19.5V7.5H4.5ZM4.5 7.5H19.5V9H4.5ZM1.5 9H9V10.5H1.5ZM15 9H22.5V10.5H15ZM1.5 10.5H9V12H1.5ZM15 10.5H22.5V12H15ZM1.5 12H9V13.5H1.5ZM15 12H22.5V13.5H15ZM1.5 13.5H9V15H1.5ZM15 13.5H22.5V15H15ZM4.5 15H19.5V16.5H4.5ZM4.5 16.5H19.5V18H4.5ZM6 18H18V19.5H6ZM6 19.5H10.5V21H6ZM13.5 19.5H18V21H13.5ZM6 21H10.5V22.5H6ZM13.5 21H18V22.5H13.5Z" } }, // small: drawn at 16 px cell by cell, the gear lit, six wide teeth with deep notches between and an open hub, as big as the house's gear (a trail clogs at 16: eight spokes read as a sun, four as a cross, eight teeth a plus)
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
    // widgets: three tiles barely chamfered (chamfered as the skeleton's they read as four rings, the apps) and a fourth
    // turned on its corner, lit, so it tells from the apps at 16
    widgets: { d: "M2.75 2H7.75L8.5 2.75V7.75L7.75 8.5H2.75L2 7.75V2.75ZM2.75 15.5H7.75L8.5 16.25V21.25L7.75 22H2.75L2 21.25V16.25ZM16.25 15.5H21.25L22 16.25V21.25L21.25 22H16.25L15.5 21.25V16.25Z", fill: "M17.5 1.5L22.5 6.5L17.5 11.5L12.5 6.5Z" },
    // vibrate: a tall phone, barely chamfered (beveled as far as the skeleton's it read as a lantern), a zigzag either side
    vibration: { d: "M8.75 3H15.25L16 3.75V20.25L15.25 21H8.75L8 20.25V3.75ZM5 8L3 10L5 12L3 14L5 16M19 8L21 10L19 12L21 14L19 16",
        s: { d: "M9 3H15V21H9ZM4.5 9L1.5 12L4.5 15M19.5 9L22.5 12L19.5 15" } }, // small: a narrower phone and one chevron a side, a pixel clear of it (the zigzags touched the body: a lantern)
    // power: the ring and the line through its top (on/off)
    power_settings_new: { d: "M12 12V4H8L4 8V16L8 20H16L20 16V8L16 4H12V2" },
    // suspend: the crescent and, apart from it, a z
    bedtime: { d: "M15 4H9L4 9V15L9 20H15L10 15V9L15 4M16.5 3H22L16.5 8.5H22" },
};
// the same thing gets the same drawing: Material's CPU, RAM and drive glyphs are the gauges' props
drawings.memory = drawings.prop_core;
drawings.memory_alt = drawings.prop_ram;
drawings.hard_drive = drawings.prop_drive;
