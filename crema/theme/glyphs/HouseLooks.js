.pragma library
.import "House.js" as House

// The house family (Second breakfast's "round", Little chef's "piping"): looks that keep the house's own marks and the
// shared skeletons in the house pen, unchanged, and draw only their props anew, in the same pen (House.rule: the 24 px
// grid, 2 px round strokes, outline with at most one solid accent, a simpler `s` at small sizes; HouseGlyph draws them).
// A workspace marker's `_empty` and `_active` forms set its states apart by shape (PropPip). level: a gauge's filled
// part, tinted under the outline so its inner lines stay seen.
var rule = { engine: "house", stroke: House.rule.stroke, small: House.rule.small, smallAt: House.rule.smallAt, faint: House.rule.faint };

var props = {
    round: {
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
    },
    piping: {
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
    }
};

// a look's whole set: the house's own drawings (and its swaps under their Material names), then the look's props
var sets = {};
function set(name) {
    if (!props[name])
        return null;
    if (sets[name])
        return sets[name];
    var d = {};
    for (var k in House.drawings)
        d[k] = House.drawings[k];
    for (var s in House.swap)
        if (House.drawings[House.swap[s]])
            d[s] = House.drawings[House.swap[s]];
    for (var p in props[name])
        d[p] = props[name][p];
    return sets[name] = { rule: rule, drawings: d };
}
