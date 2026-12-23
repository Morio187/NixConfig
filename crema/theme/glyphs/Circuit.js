.pragma library

// Light cycle's own icons (Themes.js glyphs "circuit"), drawn by WorldGlyph: each is one unbroken light trail (a
// single subpath; it may run back over itself) of straight runs at 0, 45 and 90 degrees, square caps, mitred joins,
// 2 px chamfers where a drawing would round a corner. The light is the line itself: no fill, shading or glow; the
// colour is the role's one neon (the caller's colour). level: a block inside the trail, lit only where the drawing is a gauge
// filling up (PropFill), so its level reads.
// The rule set, one place: the trail's width on the 24 px grid and its least width in real pixels (drawn in whole
// pixels, snap below); a drawing's small variant (s) at smallAt px and under; faint, the alpha of what is not reached;
// the Material Symbols the look's other glyphs use; the world piece colour (Themes.js pieces) every app's frame takes;
// how much of the tile the app's icon takes (the plate's opening).
var rule = { stroke: 1.5, minPx: 1, smallAt: 18, faint: 0.35, font: "Material Symbols Sharp", weight: 300, piece: { "": 0 }, app: 0.86 };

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
    // emblem: an identity disc, its rim and its core joined by one spoke
    prop_disc: { d: "M3 12V8L8 3H16L21 8V16L16 21H8L3 16V12H8V10.5L10.5 8H13.5L16 10.5V13.5L13.5 16H10.5L8 13.5V12" },
    // tool: a light cycle: two wheels, a low wedge of a body between them, rising only at the front to the handlebar
    prop_cycle: { d: "M7 17H17V15L19 13H21L23 15V17L21 19H19L17 17V10H19H17V12L16 11L14 13H9L7 15V17L5 19H3L1 17V15L3 13H5L7 15" },
    // the counter (the coffee game): a joystick, its ball on the stick
    prop_joystick: { d: "M4 21V17L6 15H12V9H13L15 7V5L13 3H11L9 5V7L11 9H12V15H18L20 17V21H4" },
    // battery: a power cell standing on end
    prop_cell: { d: "M10 3H14V5H16L18 7V19L16 21H8L6 19V7L8 5H10V3", level: "M8.75 8H15.25V18.5H8.75Z" },
    // the workspaces: a trail marker
    prop_chevron: { d: "M7 4L15 12L7 20" },
    // the tray: a bay, its shutter rolled half down
    prop_recognizer: { d: "M3 20V9L6 6H18L21 9V20H18V10H6V13H18V16H6V19H18V20H21" },
    // money: a bit, a cut gem: its table, girdle and facets
    prop_bit: { d: "M3 9L7 5H17L21 9L12 18L3 9H21H17L13 5H11L7 9L12 14L17 9" },
    // temperature: a thermometer with two marks
    prop_heat: { d: "M16 7H14V5L12 3L10 5V15L8 17V19L10 21H14L16 19V17L14 15V11H16", level: "M11.4 6.5H12.6V16.5H13.4V19.2H10.6V16.5H11.4Z" },
    // CPU: a chip with two pins a side
    prop_core: { d: "M9 7H9.5V4H10.5V7H13.5V4H14.5V7H15L17 9V9.5H20V10.5H17V13.5H20V14.5H17V15L15 17H14.5V20H13.5V17H10.5V20H9.5V17H9L7 15V14.5H4V13.5H7V10.5H4V9.5H7V9L9 7" },
    // memory: a RAM stick, two chips on it wired down to its edge of contacts, the notch a gap in the contacts
    prop_ram: { d: "M3 9L5 7H19L21 9V17H19V19V17H16V14H18V10H14V14H16V17H14V19V17H10V19V17H8V14H10V10H6V14H8V17H5V19V17H3V9" },
    // disk: a drive, a closed box, its seam and the light under it
    prop_drive: { d: "M3 9L5 7H19L21 9V17L19 19H5L3 17V9V13H21H17V16H19V13" },

    // ---- Material names the grid draws itself (the "cyber" swaps were chips, or duplicates) ----
    // a favourite: an eight-pointed star
    star: { d: "M12 2L15 5H19V9L22 12L19 15V19H15L12 22L9 19H5V15L2 12L5 9V5H9L12 2" },
    // settings: a gear with eight teeth
    settings: { d: "M9.5 6H10.5V3H13.5V6H14.5L15.25 6.75L17.25 4.75L19.25 6.75L17.25 8.75L18 9.5V10.5H21V13.5H18V14.5L17.25 15.25L19.25 17.25L17.25 19.25L15.25 17.25L14.5 18H13.5V21H10.5V18H9.5L8.75 17.25L6.75 19.25L4.75 17.25L6.75 15.25L6 14.5V13.5H3V10.5H6V9.5L6.75 8.75L4.75 6.75L6.75 4.75L8.75 6.75L9.5 6" },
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

    // ---- the power menu and the OSD, as the house decided: plain things, drawn as trails ----
    mic: { d: "M15 11V13L13 15H11L9 13V5L11 3H13L15 5V11H18V13L14 17H12V21H8H16H12V17H10L6 13V11H9" },
    mic_off: { d: "M3 3L9 9V5L11 3H13L15 5V11H18V13L14 17H12V21H8H16H12V17H10L6 13V11H9V9V13L11 15H13L14 14L21 21L14 14L15 13V11" },
    headphones: { d: "M4 14H7V21H4V9L9 4H15L20 9V21H17V14H20" },
    // power: the ring and the line through its top (on/off)
    power_settings_new: { d: "M12 12V4H8L4 8V16L8 20H16L20 16V8L16 4H12V2" },
    // suspend: the moon and a z
    bedtime: { d: "M21 9H16L21 4H9L4 9V15L9 20H16L13 17V7L16 4" },
    // reboot into the other system: a four-paned window and the turning arrow
    boot_other: { d: "M17 11L19 13L21 11L19 13V7L17 5H12L10 7V9H3V21H13V9H8V21V15H3H13" }
};
// the same thing gets the same drawing: Material's CPU, RAM and drive glyphs are the gauges' props
drawings.memory = drawings.prop_core;
drawings.memory_alt = drawings.prop_ram;
drawings.hard_drive = drawings.prop_drive;
