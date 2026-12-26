.pragma library
.import "Nib.js" as Nib
.import "Props.js" as P

// The nib family: the looks set in old book faces, by their Themes.js glyphs:
//   "bubble" Potions, "leaf" Wilds, "rope" Cursed rum, "lace" Woe.
// Their marks are Great hall's, unchanged (Nib.js: every mark it inks with the broad nib, and the shared skeletons in its
// pen). Their props stay the drawings they had (Props.js), in their own colours wherever the look shows them in colour
// (Glyphs.paintLayers: paint true); where a prop is drawn in the ink (a gauge part way full, an empty workspace, the club)
// the nib inks its outline and its detail lines, and a gauge fills its silhouette (level). A gauge a look leaves out is
// Props.js's chip, memory, flame or drive, as before.
var rule = Nib.rule;

// Great hall's marks: every drawing of Nib.js that is not one of the hall's own things
var marks = {};
for (var n in Nib.drawings)
    if (!/^(prop|app)_/.test(n) && ["memory", "memory_alt", "hard_drive"].indexOf(n) < 0)
        marks[n] = Nib.drawings[n];

// a prop as it was, its outline and lines in the nib, its silhouette the level
function prop(name) {
    var d = P.drawings[name];
    return { d: d.body + (d.line || ""), level: d.body, paint: true };
}
// one set: Great hall's marks and the look's props; Material's CPU, RAM and drive glyphs are the gauges it shows
function set(props) {
    var d = {}, k;
    for (k in marks) d[k] = marks[k];
    props.concat(["prop_chip", "prop_ram", "prop_flame", "prop_drive"]).forEach(function (p) { d[p] = prop(p); });
    d.memory = d.prop_chip;
    d.memory_alt = d.prop_ram;
    d.hard_drive = d.prop_drive;
    return { rule: rule, drawings: d };
}
var sets = {
    bubble: set(["prop_cauldron", "prop_snake", "prop_flask", "prop_coin", "prop_phial", "prop_spellbook", "prop_mortar"]),
    leaf: set(["prop_sword", "prop_shield2", "prop_heart", "prop_rupee", "prop_chest", "prop_claypot", "prop_boomerang"]),
    rope: set(["prop_compass", "prop_cutlass", "prop_rum", "prop_coin", "prop_chest", "prop_anchor", "prop_spyglass"]),
    lace: set(["prop_cello", "prop_typewriter", "prop_candle", "prop_coin", "prop_candelabra", "prop_quill", "prop_letter"])
};
