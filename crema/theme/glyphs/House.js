.pragma library

// The house look's own icons (HouseGlyph): drawn where a Material Symbol or a café metaphor doesn't name its thing at
// 16 px. Other looks keep their Material Symbols and props.
// The rule set, one place: a 24 px grid, drawings inside 2 px of padding (3..21 for a stroke's centre), outer corners
// 2 px, inner 1 px (both baked into the paths below), round caps and joins, outline with at most one solid accent, no
// light. At small sizes (smallAt and under) the stroke is `small` real pixels and a drawing's `s` variant is used.
var rule = { stroke: 2, small: 1.5, smallAt: 18, faint: 0.35 };

// Material names the house draws differently: a clearer Material Symbol, or a house drawing below
var swap = {
    scale: "units", // the launcher's unit conversion: the weighing scale read as an hourglass, the calculator as a calculator
    takeout_dining: "togo" // catering: the to-go cup, no longer the headphones
};

// the shared skeletons (Skeleton.js) the house draws in its pen: the bar's and its popups' marks, and the power menu's
// (Material's were a second hand beside the house's own, and the power and muted mic too light); the rest of the
// panels keep their Material Symbols, as approved
var pen = ["lan", "bluetooth", "bluetooth_connected", "bluetooth_disabled", "bluetooth_searching", "volume_up", "volume_down",
    "volume_mute", "volume_off", "notifications", "notifications_active", "notifications_off", "keyboard", "eject", "music_note",
    "play_arrow", "pause", "skip_next", "skip_previous", "apps", "mic", "mic_off", "power_settings_new"];

// d: the outline (strokes); fill: the one solid accent; faint: strokes at rule.faint (a level not reached);
// s: a simpler drawing for small sizes, with the same keys
var drawings = {
    // signal strength: one fan, the bars not reached faint
    wifi: { d: "M8.8 15.8A4.5 4.5 0 0 1 15.2 15.8M5.8 12.8A8.75 8.75 0 0 1 18.2 12.8M2.8 9.8A13 13 0 0 1 21.2 9.8", fill: "M13.5 19a1.5 1.5 0 1 1-3 0a1.5 1.5 0 1 1 3 0Z" },
    wifi_2_bar: { d: "M8.8 15.8A4.5 4.5 0 0 1 15.2 15.8M5.8 12.8A8.75 8.75 0 0 1 18.2 12.8", faint: "M2.8 9.8A13 13 0 0 1 21.2 9.8", fill: "M13.5 19a1.5 1.5 0 1 1-3 0a1.5 1.5 0 1 1 3 0Z" },
    wifi_1_bar: { d: "M8.8 15.8A4.5 4.5 0 0 1 15.2 15.8", faint: "M5.8 12.8A8.75 8.75 0 0 1 18.2 12.8M2.8 9.8A13 13 0 0 1 21.2 9.8", fill: "M13.5 19a1.5 1.5 0 1 1-3 0a1.5 1.5 0 1 1 3 0Z" },
    // looking for networks: the fan's outer bars over a magnifier
    wifi_find: { d: "M5.8 12.8A8.75 8.75 0 0 1 18.2 12.8M2.8 9.8A13 13 0 0 1 21.2 9.8M14.4 16.4a2.9 2.9 0 1 1-5.8 0a2.9 2.9 0 1 1 5.8 0ZM13.6 18.6l2.4 2.4" },
    smartphone: { d: "M8.5 2.5h7a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2ZM10.5 18.5h3", fill: "M10 4.5h4v1.2h-4Z" },
    // the order pad: a pad and the pencil on it
    draw: { d: "M14 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5M6 13h4M6 17h5M18.5 3.5l2 2L13 13l-3 1 1-3Z" },
    battery_saver: { d: "M9 4.5h6a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2ZM10 2.5h4M12 9.5v7M8.5 13h7",
        s: { d: "M9 4.5h6a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2ZM10 2.5h4M12 10.5v5M9.5 13h5" } },
    // balanced power: a beam balance
    balance: { d: "M12 4.5V20M8 20h8M4.5 7.5h15M4.5 7.5L2.5 14M4.5 7.5l2 6.5M19.5 7.5l-2 6.5M19.5 7.5l2 6.5M2.5 14a2 2 0 0 0 4 0ZM17.5 14a2 2 0 0 0 4 0Z" },
    // night light: the moon and a star (the screen round it named nothing at 16 px)
    nightlight: { d: "M10.5 4A8 8 0 1 0 20 13.5A6.5 6.5 0 0 1 10.5 4Z", fill: "M17.5 2.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9Z" },
    // web search: a magnifier with a globe in the lens
    travel_explore: { d: "M17 10.5a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0ZM15.2 15.2l5.3 5.3M4 10.5h13M10.5 4c-3.2 3.6-3.2 9.4 0 13M10.5 4c3.2 3.6 3.2 9.4 0 13",
        s: { d: "M17 10.5a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0ZM15.2 15.2l5.3 5.3M10.5 4c-3 3.6-3 9.4 0 13M10.5 4c3 3.6 3 9.4 0 13" } },
    // a window: its title bar solid
    web_asset: { d: "M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z", fill: "M5 4h14a2 2 0 0 1 2 2v3H3V6a2 2 0 0 1 2-2Z" },
    // Hyprland's windows: two windows, one over the other, the front one's title bar solid
    select_window: { d: "M8 7.5V6a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-1.5M5 9h9a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z", fill: "M5 9h9a2 2 0 0 1 2 2v1.5H3V11a2 2 0 0 1 2-2Z" },
    // the bar itself: a long pill with its workspace dots and the clock
    view_day: { d: "M6 8h12a3.5 3.5 0 0 1 0 7H6a3.5 3.5 0 0 1 0-7ZM14 11.5h3", fill: "M8.2 11.5a1.2 1.2 0 1 1-2.4 0a1.2 1.2 0 1 1 2.4 0ZM11.7 11.5a1.2 1.2 0 1 1-2.4 0a1.2 1.2 0 1 1 2.4 0Z" },
    // less motion: a ball and its short trail, faint, struck through (off, as everywhere)
    motion_photos_off: { d: "M4 4l16 16", faint: "M19 12a4.5 4.5 0 1 1-9 0a4.5 4.5 0 1 1 9 0ZM3 10h4M3.5 14h3.5" },
    // follow the sun: the sun on the horizon
    wb_twilight: { d: "M2.5 18h19M6.5 18a5.5 5.5 0 0 1 11 0M12 5v3M5 8.5l2 2M19 8.5l-2 2M8 21h8" },
    // an award: a medal on its ribbon
    workspace_premium: { d: "M17.5 9a5.5 5.5 0 1 1-11 0a5.5 5.5 0 1 1 11 0ZM8.6 13.3L7 21l5-2.5 5 2.5-1.6-7.7", fill: "M14.3 9a2.3 2.3 0 1 1-4.6 0a2.3 2.3 0 1 1 4.6 0Z",
        s: { d: "M17.5 9a5.5 5.5 0 1 1-11 0a5.5 5.5 0 1 1 11 0ZM8.6 13.3L7 21l5-2.5 5 2.5-1.6-7.7" } },
    // display scale: the screen's corners round a smaller screen
    aspect_ratio: { d: "M3 8.5V6a2 2 0 0 1 2-2h3.5M15.5 4H19a2 2 0 0 1 2 2v2.5M21 15.5V18a2 2 0 0 1-2 2h-3.5M8.5 20H5a2 2 0 0 1-2-2v-2.5", fill: "M9 9h6a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1Z" },
    // unit conversion: a ruler under a two-way arrow
    units: { d: "M3.5 13.5h17v6h-17ZM8 13.5v3M12 13.5v3M16 13.5v3M4 7h16M7 4l-3 3 3 3M17 4l3 3-3 3" },
    // clear all notifications: three staggered lines
    clear_all: { d: "M4 7h12M6 12h12M8 17h12" },
    // a drive: the box, its seam and the light
    hard_drive: { d: "M5 5.5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM3 12.5h18M6.5 15.5h5", fill: "M18.3 15.5a1.3 1.3 0 1 1-2.6 0a1.3 1.3 0 1 1 2.6 0Z" },
    // a memory stick: chips on a board, the pins split by the notch
    memory_alt: { d: "M4.5 6.5h15a2 2 0 0 1 2 2V16h-19V8.5a2 2 0 0 1 2-2ZM5.5 16v3M9 16v3M15 16v3M18.5 16v3", fill: "M5.5 9.5h3.5v3.5H5.5ZM10.25 9.5h3.5v3.5h-3.5ZM15 9.5h3.5v3.5H15Z",
        s: { d: "M4.5 6.5h15a2 2 0 0 1 2 2V16h-19V8.5a2 2 0 0 1 2-2ZM6 16v3M18 16v3", fill: "M6 9.5h4v3.5H6ZM14 9.5h4v3.5h-4Z" } },
    // a processor: the chip, its pins and the die
    memory: { d: "M8 6h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM10 6V3M14 6V3M10 18v3M14 18v3M6 10H3M6 14H3M18 10h3M18 14h3", fill: "M10 10h4v4h-4Z" },
    // a PDF: the page with its fold, and a solid band with the letters cut out of it
    picture_as_pdf: { d: "M5 11V5a2 2 0 0 1 2-2h7l5 5v3M5 19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2M14 3v5h5", fill: "M2.5 11h19v8h-19ZM4 12h3.2a2.2 2.2 0 0 1 0 4.4H5.6V18H4ZM5.6 13.4h1.6a.8.8 0 0 1 0 1.6H5.6ZM9.6 12h2a3 3 0 0 1 0 6h-2ZM11.2 13.5h.8a1.5 1.5 0 0 1 0 3h-.8ZM15.4 12h4.2v1.5H17v1.2h2.2v1.4H17V18h-1.6Z" },
    // scrolling: one pointing finger and an up and down arrow beside it, no box
    swipe_vertical: { d: "M9 15V5.5a1.75 1.75 0 0 1 3.5 0V11h1a2 2 0 0 1 2 2v3a5 5 0 0 1-5 5h-.5a5 5 0 0 1-4.3-2.5L4.6 16a1.5 1.5 0 0 1 2.4-1.8L9 15ZM19 3.5v9M16.75 5.75L19 3.5l2.25 2.25M16.75 10.25L19 12.5l2.25-2.25" },
    // a name badge: the card on its clip, a head and lines
    badge: { d: "M5 6.5h14a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2ZM10 6.5V3.5h4v3M5.8 17.5a2.8 2.8 0 0 1 5.4 0M14 12h4M14 15.5h3", fill: "M10.3 12a1.8 1.8 0 1 1-3.6 0a1.8 1.8 0 1 1 3.6 0Z" },
    // fishing: a hook with its eye and barb
    phishing: { d: "M17.5 4.5a2 2 0 1 1-4 0a2 2 0 1 1 4 0ZM15.5 6.5v8.5a5.5 5.5 0 0 1-11 0v-4l3.5 3.5" },
    // the Tins tab: a gift box, its ribbon and bow
    redeem: { d: "M5 11h14v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2ZM4 7.5h16a1 1 0 0 1 1 1V11H3V8.5a1 1 0 0 1 1-1ZM12 7.5V21M12 7.5C10.5 4 7 3.5 7 5.5S10 7.5 12 7.5ZM12 7.5c1.5-3.5 5-4 5-2S14 7.5 12 7.5Z",
        s: { d: "M5 11h14v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2ZM3.5 7.5h17V11h-17ZM12 7.5V21M12 7.5L9 4.5M12 7.5l3-3" } },
    // shelves with a jar and a box on them
    shelves: { d: "M4 3v18M20 3v18M4 10h16M4 17h16M7 10V7a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v3M13 17v-3.5h4V17",
        s: { d: "M4 3v18M20 3v18M4 10h16M4 17h16M8 10V6.5h3.5V10" } },
    // the to-go cup, lid and sleeve (catering)
    togo: { d: "M6.6 8.5h10.8l-1.3 11.6a1.6 1.6 0 0 1-1.6 1.4H9.5a1.6 1.6 0 0 1-1.6-1.4ZM5.2 8.5h13.6M6.8 8.5l.9-3.2h8.6l.9 3.2", fill: "M7.7 12.5h8.6l-.45 4H8.15Z" },
    // an espresso machine: housing, group head, the portafilter's handle sticking out, a cup under it
    coffee_maker: { d: "M5 3h14a2 2 0 0 1 2 2v3H3V5a2 2 0 0 1 2-2ZM4.5 8v13M3 21h18M9.5 8v2h5V8M8.5 11h7.5M16 11l4.5 1.5", fill: "M9.5 15h5v2.5a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2Z" },
    // a cat's treat: a fish
    set_meal: { d: "M2.5 12c3-5 9-6.5 13.5-2.5L21.5 6v12L16 14.5C11.5 18.5 5.5 17 2.5 12Z", fill: "M8.6 11a1.1 1.1 0 1 1-2.2 0a1.1 1.1 0 1 1 2.2 0Z" },
    // the cat's toys: a ball of yarn and its loose end
    toys: { d: "M18 11.5a7.5 7.5 0 1 1-15 0a7.5 7.5 0 1 1 15 0ZM5.2 6.5c4.5.6 8.5 4.3 10 10.5M3.6 12c3.8-.4 7.4 1.6 9 6.6M9 4.3c3.6 1.6 6.6 4.8 8.2 9.2M15.8 17.2c1.6 2.6 3.8 3.4 5.7 2.6" },
    // suspend: the moon and a z
    bedtime: { d: "M11 3.5A8.5 8.5 0 1 0 20 13.5A7 7 0 0 1 11 3.5ZM15 4h4l-4 5h4" },
    // reboot into the other system: a window inside the turning arrow
    boot_other: { d: "M5 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM9.5 8v13M3 14.5h13M12 3.5a7 7 0 0 1 8.5 6.5M20.5 10l1-3.3M20.5 10l-3.2-1.3" },
    // headphones (the café's to-go cup named nothing)
    headphones: { d: "M4 15v-3a8 8 0 0 1 16 0v3M4 15h2a1.5 1.5 0 0 1 1.5 1.5v3A1.5 1.5 0 0 1 6 21H5.5A1.5 1.5 0 0 1 4 19.5ZM20 15h-2a1.5 1.5 0 0 0-1.5 1.5v3A1.5 1.5 0 0 0 18 21h.5a1.5 1.5 0 0 0 1.5-1.5Z" }
};

function of(name) {
    return drawings[name] || null;
}
// the drawing at a size: its small variant at rule.smallAt and under
function at(name, size) {
    var d = of(name);
    return !d ? null : size <= rule.smallAt && d.s ? d.s : d;
}
// the stroke in grid units: rule.stroke on the grid, or rule.small real pixels at small sizes
function stroke(size) {
    return size <= rule.smallAt ? rule.small * 24 / size : rule.stroke;
}
