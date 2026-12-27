.pragma library
.import "House.js" as House
.import "Props.js" as P

// The painted families: looks that keep the house's marks and draw their Props.js props, by their Themes.js glyphs:
// the island family, "pebble" Island life, "facet" Island park, "coral" Reef, "wave" Wayfinder; the tech family,
// "neon" Neon rain, "lab" Test chamber, "flux" Flux time, "scrap" Trash planet; the space family, "twinkle"
// Hyperspace, "saber" Dark side, "stud" Space ranger, "guide" Towel day; the film family, "brush" Bathhouse,
// "droplet" Forest spirit, "flake" Let it snow, "bauble" Balloon house; the mystery family, "bulbs" The other side,
// "puff" Ghost tour, "slime" Who you gonna call, "pane" Police box blue; the run pair, "overworld" Mushroom kingdom,
// "rings" Gotta go roast.
// Their marks are the house's, unchanged (as the house family's: Glyphs.houseMark). Their props are the Props.js
// drawings, each slot a drawing of its own, in their own colours wherever the look shows them in colour
// (Glyphs.paintLayers: paint true); where a prop is drawn in the ink (a gauge part way full, an empty workspace, the
// club) the house pen draws its outline and detail lines, and a gauge fills its silhouette (level). A gauge a look
// leaves out is Props.js's chip, memory, flame or drive, as before.
var rule = { engine: "house", smallAt: House.rule.smallAt };

// a prop as it was, its outline and lines in the house pen, its silhouette the level
function prop(name) {
    var d = P.drawings[name];
    return { d: d.body + (d.line || ""), level: d.body, paint: true };
}
function set(props) {
    var d = {};
    props.concat(["prop_chip", "prop_ram", "prop_flame", "prop_drive"]).forEach(function (p) { d[p] = prop(p); });
    return { rule: rule, drawings: d };
}
var sets = {
    pebble: set(["prop_peach", "prop_shovel", "prop_wateringcan", "prop_bellbag", "prop_tulip", "prop_net", "prop_shell"]),
    facet: set(["prop_volcano", "prop_footprint", "prop_glass", "prop_amber", "prop_egg", "prop_bone", "prop_car"]),
    coral: set(["prop_anemone", "prop_mask", "prop_bag", "prop_shell", "prop_fish", "prop_starfish", "prop_crab"]),
    wave: set(["prop_spiral", "prop_hook", "prop_coconut", "prop_pearl", "prop_wave", "prop_oar", "prop_canoe"]),
    neon: set(["prop_origami", "prop_umbrella", "prop_sake", "prop_coin", "prop_drop", "prop_takeout", "prop_lantern"]),
    lab: set(["prop_portal", "prop_portalgun", "prop_beaker", "prop_ccube", "prop_button", "prop_radio", "prop_cake"]),
    flux: set(["prop_flux", "prop_hoverboard", "prop_gascan", "prop_canister", "prop_bolt", "prop_alarm", "prop_cassette"]),
    scrap: set(["prop_boot", "prop_sprout", "prop_battery", "prop_trashcube", "prop_bottle", "prop_tire", "prop_bulb"]),
    twinkle: set(["prop_saber", "prop_xwing", "prop_powercell", "prop_coin", "prop_station", "prop_star4", "prop_planet", "prop_asteroid"]),
    saber: set(["prop_station", "prop_tie", "prop_redsaber", "prop_coin", "prop_redcrystal", "prop_comet", "prop_moon"]),
    stud: set(["prop_rocket", "prop_laser", "prop_fueltank", "prop_energycell", "prop_star5", "prop_helmet", "prop_ufo"]),
    guide: set(["prop_towel", "prop_fish", "prop_teacup", "prop_coin", "prop_petunia", "prop_tablet", "prop_bag"]),
    brush: set(["prop_token", "prop_train", "prop_kettle", "prop_nugget", "prop_onsen", "prop_washtub", "prop_bun"]),
    droplet: set(["prop_umbrella", "prop_busstop", "prop_corn", "prop_acorn", "prop_leaf", "prop_top", "prop_bento"]),
    flake: set(["prop_tiara", "prop_carrot", "prop_gem", "prop_snow", "prop_icicle", "prop_mitten", "prop_cocoa"]),
    bauble: set(["prop_balloonhouse", "prop_cane", "prop_balloon", "prop_badge", "prop_cloud", "prop_scrapbook", "prop_mailbox"]),
    bulbs: set(["prop_lights", "prop_walkie", "prop_bulb", "prop_waffle", "prop_d20", "prop_flashlight", "prop_cap"]),
    puff: set(["prop_candelabra", "prop_crystal", "prop_urn", "prop_wisp", "prop_candle", "prop_tombstone", "prop_bat", "prop_portrait"]),
    slime: set(["prop_trap", "prop_pke", "prop_ectojar", "prop_slime", "prop_marshmallow", "prop_siren", "prop_deskphone"]),
    pane: set(["prop_policebox", "prop_sonic", "prop_hourglass", "prop_jellybaby", "prop_bowtie", "prop_oldkey", "prop_fobwatch"]),
    overworld: set(["prop_qblock", "prop_shroom", "prop_pipe", "prop_coin", "prop_flower", "prop_brick", "prop_greenshell", "prop_flag"]),
    rings: set(["prop_loop", "prop_shoe", "prop_airbubble", "prop_ring", "prop_sunflower", "prop_itembox", "prop_emerald"])
};
